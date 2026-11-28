import ApiError from '../utils/ApiError.js'
import { ROLES } from '../utils/constants.js'

// Generic role guard — use after authenticate(). authorize('admin'), authorize('student','admin').
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized('Authentication required.'))
    if (allowedRoles.length && !allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden('You do not have permission to access this resource.'))
    }
    return next()
  }
}

// Convenience guards used throughout future modules.
export const requireAuth = authorize()
export const requireStudent = authorize(ROLES.STUDENT)
export const requireAdmin = authorize(ROLES.ADMIN)

export default authorize
