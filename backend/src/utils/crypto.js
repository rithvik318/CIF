import crypto from 'node:crypto'

// Numeric OTP of the given length (default 6), zero-padded, cryptographically random.
export function generateNumericOtp(length = 6) {
  const max = 10 ** length
  const n = crypto.randomInt(0, max)
  return String(n).padStart(length, '0')
}

// Opaque URL-safe token for password resets / refresh tokens.
export function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex')
}

// Deterministic hash for values we must look up by (reset tokens, refresh tokens).
// (OTPs are looked up by user+purpose then compared, so those use bcrypt instead.)
export function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex')
}

export default { generateNumericOtp, generateToken, sha256 }
