import { pool } from '../config/database.js'
import env from '../config/env.js'
import { USER_TYPE, OTP_PURPOSE, ROLES } from '../utils/constants.js'
import ApiError from '../utils/ApiError.js'
import { hashPassword, comparePassword } from '../utils/password.js'
import { generateToken, sha256 } from '../utils/crypto.js'
import { studentModel } from '../models/student.model.js'
import { adminModel } from '../models/admin.model.js'
import { lookupModel } from '../models/lookup.model.js'
import { passwordResetModel } from '../models/passwordReset.model.js'
import { authSessionModel } from '../models/authSession.model.js'
import { otpService } from './otp.service.js'
import { tokenService } from './token.service.js'
import { mailService } from './mail.service.js'

const GENERIC_LOGIN_ERROR = 'Invalid email or password.'
const RESET_TOKEN_MINUTES = 30

function shapeStudent(s) {
  return {
    id: s.id,
    role: ROLES.STUDENT,
    fullName: s.full_name,
    email: s.email,
    institute: s.institute,
    instituteType: s.institute_type,
    department: s.department,
    academicCategory: s.academic_category,
    phone: s.phone,
    emailVerified: !!s.email_verified_at,
  }
}

function shapeAdmin(a) {
  return { id: a.id, role: ROLES.ADMIN, name: a.name, email: a.email, phone: a.phone }
}

export const authService = {
  // ---- Student registration -------------------------------------------------
  async registerStudent(payload) {
    const email = payload.email.toLowerCase().trim()

    if (await studentModel.emailExists(email)) {
      throw ApiError.conflict('An account with this email already exists.')
    }

    const instituteType = await lookupModel.instituteTypeByName(payload.instituteType)
    if (!instituteType) throw ApiError.badRequest('Invalid institute type.')

    const academicCategory = await lookupModel.academicCategoryByName(payload.academicCategory)
    if (!academicCategory) throw ApiError.badRequest('Invalid academic category.')

    const password_hash = await hashPassword(payload.password)

    // Create the (inactive) student and issue the registration OTP atomically.
    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      const studentId = await studentModel.create(
        {
          full_name: payload.fullName,
          email,
          institute: payload.institute,
          institute_type_id: instituteType.id,
          department: payload.department,
          academic_category_id: academicCategory.id,
          phone: payload.phone,
          password_hash,
        },
        conn
      )
      await otpService.generateAndSend(
        {
          userType: USER_TYPE.STUDENT,
          userId: studentId,
          purpose: OTP_PURPOSE.REGISTER,
          email,
          name: payload.fullName,
        },
        conn
      )
      await conn.commit()
      return { email, message: 'Registration successful. Please verify the OTP sent to your email.' }
    } catch (err) {
      await conn.rollback()
      throw err
    } finally {
      conn.release()
    }
  },

  // ---- Registration OTP verification / resend -------------------------------
  async verifyRegistrationOtp(email, code) {
    const student = await studentModel.findByEmail(email.toLowerCase().trim())
    if (!student) throw ApiError.badRequest('Invalid or expired code.')
    if (student.email_verified_at) {
      throw ApiError.badRequest('Account already verified. Please log in.')
    }
    await otpService.verify({
      userType: USER_TYPE.STUDENT,
      userId: student.id,
      purpose: OTP_PURPOSE.REGISTER,
      code,
    })
    await studentModel.markEmailVerified(student.id)
    return { verified: true }
  },

  // Resend a registration OTP. Silent (generic) if the email is unknown.
  async resendOtp(email, purpose) {
    const student = await studentModel.findByEmail(email.toLowerCase().trim())
    if (!student) return { message: 'If the account exists, a new code has been sent.' }

    if (purpose === OTP_PURPOSE.REGISTER && student.email_verified_at) {
      throw ApiError.badRequest('Account already verified. Please log in.')
    }
    await otpService.generateAndSend({
      userType: USER_TYPE.STUDENT,
      userId: student.id,
      purpose,
      email: student.email,
      name: student.full_name,
    })
    return { message: 'A new code has been sent.' }
  },

  // ---- Student login (password only; OTP is for registration) ---------------
  async studentLogin(email, password, ctx = {}) {
    const student = await studentModel.findByEmail(email.toLowerCase().trim(), { withHash: true })
    if (!student) throw ApiError.unauthorized(GENERIC_LOGIN_ERROR)

    const ok = await comparePassword(password, student.password_hash)
    if (!ok) throw ApiError.unauthorized(GENERIC_LOGIN_ERROR)

    if (!student.email_verified_at) {
      // Not activated yet — send a registration OTP and ask them to verify first.
      await otpService.generateAndSend({
        userType: USER_TYPE.STUDENT,
        userId: student.id,
        purpose: OTP_PURPOSE.REGISTER,
        email: student.email,
        name: student.full_name,
      })
      throw ApiError.forbidden('Email not verified. A verification code has been sent to your email.')
    }

    const tokens = await tokenService.issueSession({
      userType: USER_TYPE.STUDENT,
      userId: student.id,
      role: ROLES.STUDENT,
      userAgent: ctx.userAgent,
      ip: ctx.ip,
    })
    const profile = await studentModel.findById(student.id)
    return { user: shapeStudent(profile), tokens }
  },

  // ---- Admin login (password only) ------------------------------------------
  async adminLogin(email, password, ctx = {}) {
    const admin = await adminModel.findByEmail(email.toLowerCase().trim(), { withHash: true })
    if (!admin) throw ApiError.unauthorized(GENERIC_LOGIN_ERROR)

    const ok = await comparePassword(password, admin.password_hash)
    if (!ok) throw ApiError.unauthorized(GENERIC_LOGIN_ERROR)

    const tokens = await tokenService.issueSession({
      userType: USER_TYPE.ADMIN,
      userId: admin.id,
      role: ROLES.ADMIN,
      userAgent: ctx.userAgent,
      ip: ctx.ip,
    })
    return { user: shapeAdmin(admin), tokens }
  },

  // ---- Forgot / reset password (both roles) ---------------------------------
  // Always returns the same generic response — never reveals whether an account exists.
  async forgotPassword(email) {
    const normalized = email.toLowerCase().trim()
    const student = await studentModel.findByEmail(normalized)
    const admin = student ? null : await adminModel.findByEmail(normalized)

    const target = student
      ? { userType: USER_TYPE.STUDENT, id: student.id, name: student.full_name, email: student.email }
      : admin
        ? { userType: USER_TYPE.ADMIN, id: admin.id, name: admin.name, email: admin.email }
        : null

    if (target) {
      await passwordResetModel.invalidateActiveForUser({
        user_type: target.userType,
        user_id: target.id,
      })
      const rawToken = generateToken(32)
      const expires_at = new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000)
      await passwordResetModel.create({
        user_type: target.userType,
        user_id: target.id,
        token_hash: sha256(rawToken),
        expires_at,
      })
      const resetUrl = `${env.server.clientUrl}/reset-password?token=${rawToken}`
      await mailService.sendPasswordResetEmail(target.email, target.name, resetUrl, RESET_TOKEN_MINUTES)
    }

    return { message: 'If an account exists for that email, a reset link has been sent.' }
  },

  async resetPassword(token, newPassword) {
    const record = await passwordResetModel.findActiveByHash(sha256(token))
    if (!record) throw ApiError.badRequest('Invalid or expired reset link.')

    const passwordHash = await hashPassword(newPassword)
    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      if (record.user_type === USER_TYPE.STUDENT) {
        await studentModel.updatePassword(record.user_id, passwordHash, conn)
      } else {
        await adminModel.updatePassword(record.user_id, passwordHash, conn)
      }
      await passwordResetModel.markConsumed(record.id, conn)
      await passwordResetModel.invalidateActiveForUser(
        { user_type: record.user_type, user_id: record.user_id },
        conn
      )
      // Force re-login everywhere after a password change.
      await authSessionModel.revokeAllForUser(
        { user_type: record.user_type, user_id: record.user_id },
        conn
      )
      await conn.commit()
    } catch (err) {
      await conn.rollback()
      throw err
    } finally {
      conn.release()
    }
    return { message: 'Password reset successful. Please log in with your new password.' }
  },

  // ---- Session refresh / logout ---------------------------------------------
  async refresh(refreshToken, ctx = {}) {
    if (!refreshToken) throw ApiError.unauthorized('Missing refresh token.')
    try {
      return await tokenService.rotateSession({
        refreshToken,
        userAgent: ctx.userAgent,
        ip: ctx.ip,
      })
    } catch {
      throw ApiError.unauthorized('Invalid or expired session.')
    }
  },

  async logout(refreshToken) {
    await tokenService.revokeSession(refreshToken)
    return { message: 'Logged out.' }
  },

  // ---- Current user ---------------------------------------------------------
  async me(userType, userId) {
    if (userType === USER_TYPE.STUDENT) {
      const s = await studentModel.findById(userId)
      if (!s) throw ApiError.notFound('User not found.')
      return shapeStudent(s)
    }
    const a = await adminModel.findById(userId)
    if (!a) throw ApiError.notFound('User not found.')
    return shapeAdmin(a)
  },
}

export default authService
