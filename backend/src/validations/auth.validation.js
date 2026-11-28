import { body } from 'express-validator'
import { OTP_PURPOSE } from '../utils/constants.js'

const email = () =>
  body('email').trim().toLowerCase().isEmail().withMessage('A valid email is required.')

// Password policy: at least 8 chars, containing a letter and a number.
const strongPassword = (field = 'password') =>
  body(field)
    .isString()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter.')
    .matches(/\d/)
    .withMessage('Password must contain a number.')

const confirmMatches = (field = 'confirmPassword', ref = 'password') =>
  body(field).custom((value, { req }) => {
    if (value !== req.body[ref]) throw new Error('Passwords do not match.')
    return true
  })

const otpCode = () =>
  body('code').isString().trim().isLength({ min: 4, max: 8 }).withMessage('Enter the code sent to your email.')

export const authValidators = {
  registerStudent: [
    body('fullName').trim().notEmpty().withMessage('Full name is required.').isLength({ max: 150 }),
    email(),
    body('institute').trim().notEmpty().withMessage('Institute is required.').isLength({ max: 200 }),
    body('instituteType').trim().notEmpty().withMessage('Institute type is required.'),
    body('department').optional({ nullable: true }).trim().isLength({ max: 150 }),
    body('academicCategory').trim().notEmpty().withMessage('Academic category is required.'),
    body('phone')
      .trim()
      .matches(/^[+]?[\d][\d\s-]{6,19}$/)
      .withMessage('A valid phone number is required.'),
    strongPassword('password'),
    confirmMatches('confirmPassword', 'password'),
  ],

  verifyOtp: [email(), otpCode()],

  resendOtp: [
    email(),
    body('purpose')
      .optional()
      .isIn([OTP_PURPOSE.REGISTER])
      .withMessage('Invalid OTP purpose.'),
  ],

  studentLogin: [email(), body('password').notEmpty().withMessage('Password is required.')],

  studentVerifyLoginOtp: [email(), otpCode()],

  adminLogin: [email(), body('password').notEmpty().withMessage('Password is required.')],

  forgotPassword: [email()],

  resetPassword: [
    body('token').isString().notEmpty().withMessage('Reset token is required.'),
    strongPassword('password'),
    confirmMatches('confirmPassword', 'password'),
  ],
}

export default authValidators
