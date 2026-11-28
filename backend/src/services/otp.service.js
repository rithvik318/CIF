import env from '../config/env.js'
import { otpModel } from '../models/otp.model.js'
import { mailService } from './mail.service.js'
import { hashPassword, comparePassword } from '../utils/password.js'
import { generateNumericOtp } from '../utils/crypto.js'
import ApiError from '../utils/ApiError.js'

const RESEND_COOLDOWN_SECONDS = 60
const MAX_ATTEMPTS = 5

export const otpService = {
  // Create and email a fresh OTP. Enforces a resend cooldown and invalidates any
  // previous active OTP for the same purpose. Runs inside `conn` if provided.
  async generateAndSend({ userType, userId, purpose, email, name }, conn) {
    const latest = await otpModel.findLatest({ user_type: userType, user_id: userId, purpose })
    if (latest) {
      const ageMs = Date.now() - new Date(latest.created_at).getTime()
      if (ageMs < RESEND_COOLDOWN_SECONDS * 1000) {
        const wait = Math.ceil((RESEND_COOLDOWN_SECONDS * 1000 - ageMs) / 1000)
        throw ApiError.badRequest(`Please wait ${wait}s before requesting another code.`)
      }
    }

    await otpModel.invalidateActive({ user_type: userType, user_id: userId, purpose }, conn)

    const code = generateNumericOtp(env.otp.length)
    const code_hash = await hashPassword(code)
    const expires_at = new Date(Date.now() + env.otp.expMinutes * 60 * 1000)

    await otpModel.create(
      { user_type: userType, user_id: userId, purpose, code_hash, expires_at },
      conn
    )
    await mailService.sendOtpEmail(email, name, code, env.otp.expMinutes)
  },

  // Verify a submitted code. Throws ApiError on any failure; consumes on success.
  async verify({ userType, userId, purpose, code }) {
    const otp = await otpModel.findActive({ user_type: userType, user_id: userId, purpose })
    if (!otp) throw ApiError.badRequest('Invalid or expired code.')

    if (otp.attempts >= MAX_ATTEMPTS) {
      await otpModel.markConsumed(otp.id)
      throw ApiError.badRequest('Too many attempts. Please request a new code.')
    }

    const ok = await comparePassword(code, otp.code_hash)
    if (!ok) {
      await otpModel.incrementAttempts(otp.id)
      throw ApiError.badRequest('Invalid or expired code.')
    }

    await otpModel.markConsumed(otp.id)
    return true
  },
}

export default otpService
