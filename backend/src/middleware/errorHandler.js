import env from '../config/env.js'
import logger from '../utils/logger.js'
import ApiError from '../utils/ApiError.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { removeUploadedFiles } from '../utils/fileHelper.js'

// 404 for any unmatched route — forwards a NotFound error to the handler below.
export function notFound(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`))
}

// Central error handler. Must be registered LAST, after all routes.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // A file may already have been written to disk by Multer before this failure.
  removeUploadedFiles(req)

  let statusCode = err.statusCode || HTTP_STATUS.INTERNAL
  let message = err.message || 'Internal server error'
  let details = err.details || null

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    statusCode = HTTP_STATUS.BAD_REQUEST
    message = 'Invalid JSON payload'
  }

  // Unexpected (non-operational) errors: log full detail, hide internals.
  if (!err.isOperational && statusCode >= 500) {
    logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, err)
    if (env.isProd) message = 'Internal server error'
  } else {
    logger.warn(`${statusCode} ${req.method} ${req.originalUrl} — ${message}`)
  }

  const body = { success: false, message }
  if (details) body.details = details
  if (!env.isProd && statusCode >= 500) body.stack = err.stack

  res.status(statusCode).json(body)
}

export default errorHandler
