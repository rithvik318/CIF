import path from 'node:path'
import env from './env.js'

// Absolute storage paths derived from env. These folders mirror the Phase 2
// file-storage strategy. Application files live under applications/<APP-CODE>/.
const resolveFromRoot = (p) => (path.isAbsolute(p) ? p : path.join(env.root, p))

export const STORAGE_ROOT = resolveFromRoot(env.storage.root)
export const TEMP_DIR = resolveFromRoot(env.storage.tempDir)

// Sub-directories, keyed by domain, used by the upload/file helpers later.
export const STORAGE_DIRS = {
  instruments: path.join(STORAGE_ROOT, 'instruments'),
  people: path.join(STORAGE_ROOT, 'people'),
  gallery: path.join(STORAGE_ROOT, 'gallery'),
  events: path.join(STORAGE_ROOT, 'events'),
  forms: path.join(STORAGE_ROOT, 'forms'),
  announcements: path.join(STORAGE_ROOT, 'announcements'),
  applications: path.join(STORAGE_ROOT, 'applications'),
}

// Only these domains hold non-sensitive public assets and may be served
// statically. applications/ (and the results-store/ + temp dirs, which are not
// even listed here) are PRIVATE and must only be delivered through the
// authenticated download routes. Keep this list in sync with app.js.
export const PUBLIC_STORAGE_DIRS = ['instruments', 'people', 'gallery', 'events', 'forms', 'announcements']

export const storageConfig = {
  root: STORAGE_ROOT,
  temp: TEMP_DIR,
  dirs: STORAGE_DIRS,
  publicDirs: PUBLIC_STORAGE_DIRS,
  maxUploadBytes: env.storage.maxUploadMb * 1024 * 1024,
}

export default storageConfig
