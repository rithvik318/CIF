import { Router } from 'express'
import { authController } from '../controllers/auth.controller.js'
import { authValidators } from '../validations/auth.validation.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/authenticate.js'
import { authLimiter, sensitiveLimiter } from '../middleware/rateLimiter.js'

const router = Router()

// General limiter for the whole auth surface; sensitive actions add a stricter one.
router.use(authLimiter)

// --- Student registration + activation ---
router.post('/student/register', sensitiveLimiter, validate(authValidators.registerStudent), authController.registerStudent)
router.post('/student/verify-otp', sensitiveLimiter, validate(authValidators.verifyOtp), authController.verifyRegistrationOtp)
router.post('/student/resend-otp', sensitiveLimiter, validate(authValidators.resendOtp), authController.resendOtp)

// --- Student login (password -> OTP -> JWT) ---
router.post('/student/login', sensitiveLimiter, validate(authValidators.studentLogin), authController.studentLogin)

// --- Admin login (password -> JWT) ---
router.post('/admin/login', sensitiveLimiter, validate(authValidators.adminLogin), authController.adminLogin)

// --- Password reset (both roles) ---
router.post('/forgot-password', sensitiveLimiter, validate(authValidators.forgotPassword), authController.forgotPassword)
router.post('/reset-password', sensitiveLimiter, validate(authValidators.resetPassword), authController.resetPassword)

// --- Session management ---
router.post('/refresh', authController.refresh)
router.post('/logout', authController.logout)
router.get('/me', authenticate, authController.me)

export default router
