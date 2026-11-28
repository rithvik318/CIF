import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { STORAGE_ROOT, TEMP_DIR, STORAGE_DIRS } from '../config/storage.js'
import logger from './logger.js'

// Ensure a directory exists (recursive, idempotent).
export async function ensureDir(dir) {
  await fsp.mkdir(dir, { recursive: true })
  return dir
}
export function ensureDirSync(dir) {
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

// Create the full storage tree at boot. Safe to call repeatedly.
export function initStorage() {
  ensureDirSync(STORAGE_ROOT)
  ensureDirSync(TEMP_DIR)
  for (const dir of Object.values(STORAGE_DIRS)) ensureDirSync(dir)
  logger.info(`Storage ready → ${STORAGE_ROOT}`)
}

// Resolve (and create) the folder for a single application, e.g.
// storage/applications/APP-2026-000001/
export async function ensureApplicationDir(applicationCode) {
  const dir = path.join(STORAGE_DIRS.applications, applicationCode)
  await ensureDir(dir)
  return dir
}

// Guard against path traversal when joining user-supplied names.
export function safeJoin(base, ...segments) {
  const target = path.resolve(base, ...segments)
  const root = path.resolve(base)
  if (target !== root && !target.startsWith(root + path.sep)) {
    throw new Error('Resolved path escapes the base directory')
  }
  return target
}

// Public URL for a stored relative path (e.g. "people/abc.jpg" → "/files/people/abc.jpg").
export function fileUrl(relPath) {
  return relPath ? `/files/${relPath}` : null
}

// Best-effort delete of a stored file by its relative path. Never throws.
export async function removeFile(relPath) {
  if (!relPath) return
  try {
    const target = safeJoin(STORAGE_ROOT, relPath)
    await fsp.unlink(target)
  } catch (err) {
    if (err?.code !== 'ENOENT') logger.warn(`Could not remove file ${relPath}: ${err.message}`)
  }
}

// Best-effort cleanup of files Multer already wrote to disk for a request that
// then failed (validation error, duplicate, rollback, etc). Prevents orphans.
export function removeUploadedFiles(req) {
  const files = []
  if (req?.file) files.push(req.file)
  if (Array.isArray(req?.files)) files.push(...req.files)
  else if (req?.files && typeof req.files === 'object') {
    for (const arr of Object.values(req.files)) if (Array.isArray(arr)) files.push(...arr)
  }
  for (const f of files) {
    if (f?.path) fsp.unlink(f.path).catch(() => {})
  }
}

// Resolve (and create) a subfolder within an application, e.g.
// storage/applications/APP-2026-000001/generated/
export async function ensureApplicationSubdir(applicationCode, sub) {
  const base = await ensureApplicationDir(applicationCode)
  const dir = sub ? path.join(base, sub) : base
  if (sub) await ensureDir(dir)
  return dir
}

// Absolute path on disk for a stored relative path (for streaming downloads).
export function absolutePath(relPath) {
  return relPath ? safeJoin(STORAGE_ROOT, relPath) : null
}

// Move a temp-uploaded file into an application's folder (optionally a subfolder
// such as "results"); returns the stored relative path. Backward compatible:
// called without `sub` it behaves exactly as before (flat in the app folder).
export async function moveUploadToApplication(file, applicationCode, sub = null) {
  if (!file) return null
  const dir = await ensureApplicationSubdir(applicationCode, sub)
  const dest = path.join(dir, file.filename)
  await fsp.rename(file.path, dest)
  const prefix = `applications/${applicationCode}${sub ? `/${sub}` : ''}`
  return `${prefix}/${file.filename}`
}

export default { ensureDir, ensureDirSync, initStorage, ensureApplicationDir, ensureApplicationSubdir, absolutePath, safeJoin, fileUrl, removeFile, removeUploadedFiles, moveUploadToApplication }
