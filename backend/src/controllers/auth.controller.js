import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS } from '../utils/constants.js'
import env from '../config/env.js'
import { authService } from '../services/auth.service.js'

const REFRESH_COOKIE = 'cif_refresh'

// httpOnly refresh cookie options. `secure` in production (HTTPS).
const refreshCookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.isProd,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
}

const ctxFrom = (req) => ({ userAgent: req.headers['user-agent'], ip: req.ip })

function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, refreshCookieOptions)
}

// Send access token in the body; keep refresh token in an httpOnly cookie.
function authPayload(res, { user, tokens }) {
  setRefreshCookie(res, tokens.refreshToken)
  return { user, accessToken: tokens.accessToken, expiresIn: tokens.accessExpiresIn }
}

export const authController = {
  registerStudent: asyncHandler(async (req, res) => {
    const data = await authService.registerStudent(req.body)
    return sendResponse(res, { data, message: data.message, status: HTTP_STATUS.CREATED })
  }),

  verifyRegistrationOtp: asyncHandler(async (req, res) => {
    const data = await authService.verifyRegistrationOtp(req.body.email, req.body.code)
    return sendResponse(res, { data, message: 'Email verified. You can now log in.' })
  }),

  resendOtp: asyncHandler(async (req, res) => {
    const data = await authService.resendOtp(req.body.email, req.body.purpose || 'register')
    return sendResponse(res, { data, message: data.message })
  }),

  studentLogin: asyncHandler(async (req, res) => {
    const result = await authService.studentLogin(req.body.email, req.body.password, ctxFrom(req))
    return sendResponse(res, { data: authPayload(res, result), message: 'Login successful.' })
  }),


  adminLogin: asyncHandler(async (req, res) => {
    const result = await authService.adminLogin(req.body.email, req.body.password, ctxFrom(req))
    return sendResponse(res, { data: authPayload(res, result), message: 'Login successful.' })
  }),

  forgotPassword: asyncHandler(async (req, res) => {
    const data = await authService.forgotPassword(req.body.email)
    return sendResponse(res, { data, message: data.message })
  }),

  resetPassword: asyncHandler(async (req, res) => {
    const data = await authService.resetPassword(req.body.token, req.body.password)
    return sendResponse(res, { data, message: data.message })
  }),

  refresh: asyncHandler(async (req, res) => {
    const refreshToken = req.cookies?.[REFRESH_COOKIE]
    const tokens = await authService.refresh(refreshToken, ctxFrom(req))
    setRefreshCookie(res, tokens.refreshToken)
    return sendResponse(res, {
      data: { accessToken: tokens.accessToken, expiresIn: tokens.accessExpiresIn },
      message: 'Token refreshed.',
    })
  }),

  logout: asyncHandler(async (req, res) => {
    await authService.logout(req.cookies?.[REFRESH_COOKIE])
    res.clearCookie(REFRESH_COOKIE, { ...refreshCookieOptions, maxAge: undefined })
    return sendResponse(res, { message: 'Logged out.' })
  }),

  me: asyncHandler(async (req, res) => {
    // req.user.role is the user_type for auth records (student/admin).
    const data = await authService.me(req.user.role, req.user.id)
    return sendResponse(res, { data, message: 'Current user.' })
  }),
}

export default authController
