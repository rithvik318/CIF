import ApiError from '../utils/ApiError.js'
import { tokenService } from '../services/token.service.js'

// Verifies the Bearer access token and attaches req.user = { id, role }.
// Role protection is handled separately by authorize().
export function authenticate(req, res, next) {
  const header = req.headers.authorization || ''
  const [scheme, token] = header.split(' ')

  if (scheme !== 'Bearer' || !token) {
    return next(ApiError.unauthorized('Authentication required.'))
  }

  try {
    const payload = tokenService.verifyAccessToken(token)
    req.user = { id: Number(payload.sub), role: payload.role }
    return next()
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError' ? 'Session expired. Please log in again.' : 'Invalid token.'
    return next(ApiError.unauthorized(message))
  }
}

export default authenticate
