import rateLimit from 'express-rate-limit'
import env from '../config/env.js'
import { HTTP_STATUS } from '../utils/constants.js'

// Shared JSON handler so rate-limit responses match our response envelope.
const handler = (req, res) =>
  res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
    success: false,
    message: 'Too many requests. Please try again later.',
  })

const common = {
  standardHeaders: true,
  legacyHeaders: false,
  handler,
  // Disable limiting in tests so automated checks aren't throttled.
  skip: () => env.isTest,
}

// General limiter for all /auth routes.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100,
  ...common,
})

// Stricter limiter for sensitive actions (login, OTP, forgot/reset password).
export const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  ...common,
})

export default authLimiter
