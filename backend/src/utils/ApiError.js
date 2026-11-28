import { HTTP_STATUS } from './constants.js'

// Operational error carrying an HTTP status. Thrown by services/controllers and
// translated to a JSON response by the central error handler.
export class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.details = details // e.g. field-level validation errors
    this.isOperational = true
    Error.captureStackTrace?.(this, this.constructor)
  }

  static badRequest(msg = 'Bad request', details) {
    return new ApiError(HTTP_STATUS.BAD_REQUEST, msg, details)
  }
  static unauthorized(msg = 'Unauthorized') {
    return new ApiError(HTTP_STATUS.UNAUTHORIZED, msg)
  }
  static forbidden(msg = 'Forbidden') {
    return new ApiError(HTTP_STATUS.FORBIDDEN, msg)
  }
  static notFound(msg = 'Resource not found') {
    return new ApiError(HTTP_STATUS.NOT_FOUND, msg)
  }
  static conflict(msg = 'Conflict', details) {
    return new ApiError(HTTP_STATUS.CONFLICT, msg, details)
  }
  static unprocessable(msg = 'Validation failed', details) {
    return new ApiError(HTTP_STATUS.UNPROCESSABLE, msg, details)
  }
  static internal(msg = 'Internal server error') {
    return new ApiError(HTTP_STATUS.INTERNAL, msg)
  }
}

export default ApiError
