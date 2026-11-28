import multer from 'multer'
import path from 'node:path'
import crypto from 'node:crypto'
import { STORAGE_DIRS, storageConfig, TEMP_DIR } from '../config/storage.js'
import { ensureDirSync, removeUploadedFiles } from '../utils/fileHelper.js'
import { validateUploadedFile } from '../utils/fileContent.js'
import ApiError from '../utils/ApiError.js'

const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const PDF_MIME = ['application/pdf']

// Default per-request file-count caps (Q-11). A single image/pdf field is 1;
// batch fields set their own below.
const DEFAULT_MAX_FILES = 10

// Disk storage into the given storage subdir with a unique, unguessable filename.
function diskStorage(subdir) {
  return multer.diskStorage({
    destination(req, file, cb) {
      const dir = STORAGE_DIRS[subdir]
      if (!dir) return cb(ApiError.internal(`Unknown storage subdir: ${subdir}`))
      ensureDirSync(dir)
      cb(null, dir)
    },
    filename(req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase()
      cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`)
    },
  })
}

// Multer fileFilter: enforce the MIME allow-list AND, when given, that the field
// name matches an expected pattern (so `.any()` cannot accept arbitrary fields).
const makeFilter = (allowed, fieldPattern) => (req, file, cb) => {
  if (fieldPattern && !fieldPattern.test(file.fieldname)) {
    return cb(ApiError.badRequest(`Unexpected file field: ${file.fieldname}`))
  }
  return allowed.includes(file.mimetype)
    ? cb(null, true)
    : cb(ApiError.badRequest(`Unsupported file type: ${file.mimetype}`))
}

function build(subdir, allowed) {
  return multer({
    storage: diskStorage(subdir),
    fileFilter: makeFilter(allowed),
    limits: { fileSize: storageConfig.maxUploadBytes, files: DEFAULT_MAX_FILES },
  })
}

// Collect every file multer attached to the request, across .single/.array/.any/.fields.
function collectFiles(req) {
  const files = []
  if (req?.file) files.push(req.file)
  if (Array.isArray(req?.files)) files.push(...req.files)
  else if (req?.files && typeof req.files === 'object') {
    for (const arr of Object.values(req.files)) if (Array.isArray(arr)) files.push(...arr)
  }
  return files
}

// Wrap a multer middleware so: (1) Multer errors become clean ApiErrors, and
// (2) AFTER a successful parse, every written file is content-validated
// (non-empty + magic bytes match an allowed type). On any failure all uploaded
// files for the request are removed so nothing private is left on disk.
function wrap(mw, allowed) {
  return (req, res, next) =>
    mw(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          const msg =
            err.code === 'LIMIT_FILE_SIZE'
              ? `File too large (max ${storageConfig.maxUploadBytes / (1024 * 1024)} MB).`
              : err.code === 'LIMIT_FILE_COUNT'
                ? 'Too many files in one request.'
                : err.code === 'LIMIT_UNEXPECTED_FILE'
                  ? `Unexpected file field: ${err.field}`
                  : err.message
          return next(ApiError.badRequest(msg))
        }
        return next(err)
      }
      // Content validation (Q-11): don't trust the client MIME; verify bytes.
      for (const f of collectFiles(req)) {
        const problem = validateUploadedFile(f, allowed)
        if (problem) {
          removeUploadedFiles(req)
          return next(ApiError.badRequest(problem))
        }
      }
      return next()
    })
}

// Public factories used by routes (unchanged signatures).
export const uploadImage = (subdir, field = 'image') => wrap(build(subdir, IMAGE_MIME).single(field), IMAGE_MIME)
export const uploadPdf = (subdir, field = 'pdf') => wrap(build(subdir, PDF_MIME).single(field), PDF_MIME)
export const uploadImages = (subdir, field = 'images', max = 10) =>
  wrap(build(subdir, IMAGE_MIME).array(field, max), IMAGE_MIME)

// Application submission + deferred payment carry dynamic job-order files
// (file_<id>) and/or a payment receipt. Store to TEMP_DIR (outside the public
// storage root). Field names are restricted to a known pattern and the total
// file count is capped, so `.any()` can no longer accept arbitrary fields (Q-11).
function tempStorage() {
  return multer.diskStorage({
    destination(req, file, cb) {
      ensureDirSync(TEMP_DIR)
      cb(null, TEMP_DIR)
    },
    filename(req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase()
      cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`)
    },
  })
}

const APP_FILE_FIELD = /^(file_\d+|receipt)$/
const APP_ALLOWED = [...IMAGE_MIME, ...PDF_MIME]
const MAX_APP_FILES = 20

export const uploadApplicationFiles = wrap(
  multer({
    storage: tempStorage(),
    fileFilter: makeFilter(APP_ALLOWED, APP_FILE_FIELD),
    limits: { fileSize: storageConfig.maxUploadBytes, files: MAX_APP_FILES },
  }).any(),
  APP_ALLOWED
)

// Result files: pdf / zip / images / excel (per the existing upload policy).
const RESULT_MIME = [
  ...IMAGE_MIME,
  ...PDF_MIME,
  'application/zip',
  'application/x-zip-compressed',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]

export const uploadResultFile = (field = 'result') =>
  wrap(
    multer({
      storage: tempStorage(),
      fileFilter: makeFilter(RESULT_MIME, new RegExp(`^${field}$`)),
      limits: { fileSize: storageConfig.maxUploadBytes, files: 1 },
    }).single(field),
    RESULT_MIME
  )

export const uploadResultFiles = (field = 'result', max = 10) =>
  wrap(
    multer({
      storage: tempStorage(),
      fileFilter: makeFilter(RESULT_MIME, new RegExp(`^${field}$`)),
      limits: { fileSize: storageConfig.maxUploadBytes, files: max },
    }).array(field, max),
    RESULT_MIME
  )

// Relative path (stored in DB) for an uploaded file, e.g. "people/162...-ab.jpg".
export const relPathFor = (subdir, file) => (file ? `${subdir}/${file.filename}` : null)

export default { uploadImage, uploadPdf, uploadImages, relPathFor }
