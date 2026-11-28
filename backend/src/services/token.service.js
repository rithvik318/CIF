import jwt from 'jsonwebtoken'
import env from '../config/env.js'
import { sha256, generateToken } from '../utils/crypto.js'
import { authSessionModel } from '../models/authSession.model.js'
import { adminModel } from '../models/admin.model.js'
import { studentModel } from '../models/student.model.js'
import { TOKEN_TYPE, USER_TYPE } from '../utils/constants.js'

// Parse a JWT-style duration string ("7d", "15m") into milliseconds for the
// refresh-session DB expiry. Falls back to 7 days.
function durationToMs(str, fallbackMs = 7 * 24 * 60 * 60 * 1000) {
  const m = /^(\d+)([smhd])$/.exec(String(str).trim())
  if (!m) return fallbackMs
  const n = Number(m[1])
  const unit = { s: 1e3, m: 60e3, h: 3600e3, d: 86400e3 }[m[2]]
  return n * unit
}

function signAccessToken({ id, role }) {
  return jwt.sign({ sub: String(id), role, type: TOKEN_TYPE.ACCESS }, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpiresIn,
  })
}

function signRefreshToken({ id, role, jti }) {
  return jwt.sign({ sub: String(id), role, type: TOKEN_TYPE.REFRESH, jti }, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpiresIn,
  })
}

export const tokenService = {
  verifyAccessToken(token) {
    const payload = jwt.verify(token, env.jwt.accessSecret)
    if (payload.type !== TOKEN_TYPE.ACCESS) throw new Error('Invalid token type')
    return payload
  },

  verifyRefreshToken(token) {
    const payload = jwt.verify(token, env.jwt.refreshSecret)
    if (payload.type !== TOKEN_TYPE.REFRESH) throw new Error('Invalid token type')
    return payload
  },

  // Issue an access token + a refresh token, persisting the refresh session
  // (hashed) so it can be revoked. Returns tokens + access lifetime.
  async issueSession({ userType, userId, role, userAgent, ip }) {
    const accessToken = signAccessToken({ id: userId, role })
    const jti = generateToken(16)
    const refreshToken = signRefreshToken({ id: userId, role, jti })
    const expiresAt = new Date(Date.now() + durationToMs(env.jwt.refreshExpiresIn))

    await authSessionModel.create({
      user_type: userType,
      user_id: userId,
      refresh_token_hash: sha256(refreshToken),
      user_agent: userAgent?.slice(0, 255),
      ip_address: ip,
      expires_at: expiresAt,
    })

    return { accessToken, refreshToken, accessExpiresIn: env.jwt.accessExpiresIn }
  },

  // Validate a refresh token (signature + active DB session) and rotate it.
  async rotateSession({ refreshToken, userAgent, ip }) {
    const payload = this.verifyRefreshToken(refreshToken) // throws if invalid/expired
    const session = await authSessionModel.findActiveByHash(sha256(refreshToken))
    if (!session) throw new Error('Session not found or revoked')

    // H-auth: the account must still be active. adminModel.findById returns only
    // active admins; studentModel.findById excludes soft-deleted students. If the
    // account is gone/deactivated, kill every session for it and refuse refresh.
    const account = session.user_type === USER_TYPE.ADMIN
      ? await adminModel.findById(session.user_id)
      : await studentModel.findById(session.user_id)
    if (!account) {
      await authSessionModel.revokeAllForUser({ user_type: session.user_type, user_id: session.user_id })
      throw new Error('Account is no longer active')
    }

    // Revoke the old session and issue a fresh pair (rotation).
    await authSessionModel.revoke(session.id)
    return this.issueSession({
      userType: session.user_type,
      userId: session.user_id,
      role: payload.role,
      userAgent,
      ip,
    })
  },

  async revokeSession(refreshToken) {
    if (!refreshToken) return
    await authSessionModel.revokeByHash(sha256(refreshToken))
  },
}

export default tokenService
