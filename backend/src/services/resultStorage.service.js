import fs from 'node:fs/promises'
import path from 'node:path'
import { env } from '../config/env.js'
import { STORAGE_ROOT } from '../config/storage.js'
import { ensureDirSync, absolutePath } from '../utils/fileHelper.js'
import { logger } from '../utils/logger.js'

// ---------------------------------------------------------------------------
// Pluggable result storage.
//
// The portal owns workflow, access control, status and payment verification.
// The storage provider owns ONLY where the result files physically live.
//
// Interface (every driver implements it):
//   ensureFolder(applicationCode) -> ref            (create or reuse the app's folder)
//   uploadFiles(ref, files)       -> [{ name }]     (upload one or more files)
//   folderUrl(ref)                -> string|null    (backend-generated access URL)
//
// `ref` is what we persist in applications.result_folder_ref — a Drive folder
// id for the drive driver, or a relative local path for the local driver.
//
// Selection is by env: RESULT_STORAGE_PROVIDER = 'local' (default) | 'gdrive'.
// The Google Drive driver activates only when googleapis + a service account +
// GDRIVE_RESULTS_ROOT_FOLDER_ID are configured; otherwise we fall back to local
// so the portal always works.
// ---------------------------------------------------------------------------

// ---- Local disk driver (works out of the box) ----
const RESULTS_SUBDIR = 'results-store'
const localDriver = {
  name: 'local',
  async ensureFolder(applicationCode) {
    const rel = path.posix.join(RESULTS_SUBDIR, applicationCode)
    ensureDirSync(path.join(STORAGE_ROOT, rel))
    return rel // stored as result_folder_ref
  },
  async uploadFiles(ref, files) {
    const destDir = path.join(STORAGE_ROOT, ref)
    ensureDirSync(destDir)
    const saved = []
    for (const f of files) {
      const safe = `${Date.now()}_${Math.random().toString(16).slice(2, 10)}_${(f.originalname || 'result').replace(/[^\w.\-]+/g, '_')}`
      await fs.copyFile(f.path, path.join(destDir, safe))
      // Q-2: remove the temp source once copied so no private file is left in
      // the temp dir (best-effort; errorHandler also cleans req files on failure).
      await fs.unlink(f.path).catch(() => {})
      // relPath lets the app serve/download each file individually.
      saved.push({ name: f.originalname || safe, relPath: path.posix.join(ref, safe) })
    }
    return saved
  },
  // Local ref: results are PRIVATE and are NOT publicly served. Downloads go
  // through the authenticated, payment-checked document route, so there is no
  // public folder URL for the local driver.
  folderUrl() {
    return null
  },
}

// ---- Google Drive driver (activates via env; no-op import when unused) ----
function makeDriveDriver() {
  let drive = null
  async function client() {
    if (drive) return drive
    // Imported lazily so the app runs without googleapis installed.
    const { google } = await import('googleapis')
    const creds = JSON.parse(env.gdrive.serviceAccountJson)
    const auth = new google.auth.GoogleAuth({
      credentials: creds,
      scopes: ['https://www.googleapis.com/auth/drive'],
    })
    drive = google.drive({ version: 'v3', auth: await auth.getClient() })
    return drive
  }
  return {
    name: 'gdrive',
    async ensureFolder(applicationCode) {
      const d = await client()
      const root = env.gdrive.rootFolderId
      // Reuse an existing per-application folder if present.
      const q = `name='${applicationCode}' and '${root}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`
      const found = await d.files.list({ q, fields: 'files(id)', pageSize: 1 })
      if (found.data.files?.length) return found.data.files[0].id
      const created = await d.files.create({
        requestBody: { name: applicationCode, mimeType: 'application/vnd.google-apps.folder', parents: [root] },
        fields: 'id',
      })
      return created.data.id
    },
    async uploadFiles(ref, files) {
      const d = await client()
      const fsNode = await import('node:fs')
      const saved = []
      for (const f of files) {
        await d.files.create({
          requestBody: { name: f.originalname, parents: [ref] },
          media: { mimeType: f.mimetype, body: fsNode.createReadStream(f.path) },
          fields: 'id',
        })
        // Q-2: clean the temp source after streaming it to Drive.
        await fsNode.promises.unlink(f.path).catch(() => {})
        saved.push({ name: f.originalname })
      }
      return saved
    },
    folderUrl(ref) {
      return ref ? `https://drive.google.com/drive/folders/${ref}` : null
    },
  }
}

function pickDriver() {
  const wanted = env.resultStorage.provider
  if (wanted === 'gdrive') {
    if (env.gdrive.serviceAccountJson && env.gdrive.rootFolderId) return makeDriveDriver()
    logger.warn('RESULT_STORAGE_PROVIDER=gdrive but credentials are missing; falling back to local storage.')
  }
  return localDriver
}

const driver = pickDriver()

export const resultStorage = {
  driver: driver.name,
  ensureFolder: (applicationCode) => driver.ensureFolder(applicationCode),
  uploadFiles: (ref, files) => driver.uploadFiles(ref, files),
  folderUrl: (ref) => driver.folderUrl(ref),
  // Convenience: absolute local path for a ref (local driver only) if needed.
  localAbsolute: (ref) => absolutePath(ref),
}

export default resultStorage
