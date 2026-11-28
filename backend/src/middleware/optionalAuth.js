import { tokenService } from '../services/token.service.js'

// Attaches req.user when a valid Bearer access token is present, but never
// rejects the request when it is missing/invalid. Lets public endpoints expose
// extra data to admins (e.g. expired announcements) without a separate route.
export function optionalAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const [scheme, token] = header.split(' ')
  if (scheme === 'Bearer' && token) {
    try {
      const payload = tokenService.verifyAccessToken(token)
      req.user = { id: Number(payload.sub), role: payload.role }
    } catch {
      /* ignore invalid token for optional auth */
    }
  }
  return next()
}

export default optionalAuth
