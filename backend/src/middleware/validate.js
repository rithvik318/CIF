import { validationResult } from 'express-validator'
import { HTTP_STATUS } from '../utils/constants.js'
import { removeUploadedFiles } from '../utils/fileHelper.js'

// Runs a set of express-validator chains, then returns a 422 with field-level
// details if any failed. Usage: router.post('/x', validate(chains), controller)
export function validate(validations = []) {
  return async (req, res, next) => {
    await Promise.all(validations.map((v) => v.run(req)))

    const result = validationResult(req)
    if (result.isEmpty()) return next()

    // Validation short-circuits before the controller/error handler, so remove
    // any file Multer already saved for this (now-rejected) request.
    removeUploadedFiles(req)

    const details = result.array().map((e) => ({ field: e.path, message: e.msg }))
    return res.status(HTTP_STATUS.UNPROCESSABLE).json({
      success: false,
      message: 'Validation failed',
      details,
    })
  }
}

export default validate
