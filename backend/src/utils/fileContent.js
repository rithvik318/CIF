import fs from 'node:fs'

// Minimal, dependency-free magic-byte sniffing for the fixed set of file types
// this portal accepts. We deliberately do NOT trust the client-supplied MIME
// type or the file extension (Q-11); the real bytes decide the content category.
// Returns a canonical category string or null if unrecognised.
export function sniffCategory(buf) {
  if (!buf || buf.length < 4) return null
  const b = buf
  const starts = (sig, off = 0) => sig.every((v, i) => b[off + i] === v)
  // PNG  89 50 4E 47 0D 0A 1A 0A
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png'
  // JPEG FF D8 FF
  if (starts([0xff, 0xd8, 0xff])) return 'jpg'
  // GIF  47 49 46 38 ("GIF8")
  if (starts([0x47, 0x49, 0x46, 0x38])) return 'gif'
  // WEBP "RIFF"...."WEBP"
  if (starts([0x52, 0x49, 0x46, 0x46]) && b.length >= 12 && starts([0x57, 0x45, 0x42, 0x50], 8)) return 'webp'
  // PDF  25 50 44 46 ("%PDF")
  if (starts([0x25, 0x50, 0x44, 0x46])) return 'pdf'
  // ZIP / OOXML (xlsx) 50 4B 03 04 ("PK..")
  if (starts([0x50, 0x4b, 0x03, 0x04]) || starts([0x50, 0x4b, 0x05, 0x06]) || starts([0x50, 0x4b, 0x07, 0x08])) return 'zip'
  // Legacy MS Office (xls) D0 CF 11 E0 A1 B1 1A E1
  if (starts([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return 'ole'
  return null
}

// Map an accepted MIME type to the content category we expect its bytes to have.
export const MIME_TO_CATEGORY = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'zip',
  'application/vnd.ms-excel': 'ole',
}

// Validate one already-written upload: must be non-empty and its real content
// must match one of the categories allowed for this field. Returns null on
// success, or an error message string.
export function validateUploadedFile(file, allowedMimes) {
  if (!file || !file.path) return null
  let stat
  try { stat = fs.statSync(file.path) } catch { return 'Uploaded file could not be read.' }
  if (!stat.size) return `Empty file not allowed: ${file.originalname || file.fieldname}`
  const allowedCats = new Set(allowedMimes.map((m) => MIME_TO_CATEGORY[m]).filter(Boolean))
  let head
  try {
    const fd = fs.openSync(file.path, 'r')
    head = Buffer.alloc(16)
    fs.readSync(fd, head, 0, 16, 0)
    fs.closeSync(fd)
  } catch { return 'Uploaded file could not be read.' }
  const cat = sniffCategory(head)
  if (!cat || !allowedCats.has(cat)) {
    return `File content does not match an accepted type: ${file.originalname || file.fieldname}`
  }
  return null
}

export default { sniffCategory, validateUploadedFile, MIME_TO_CATEGORY }
