import { pool } from '../config/database.js'

export const otpModel = {
  async create({ user_type, user_id, purpose, code_hash, expires_at }, conn = pool) {
    const [result] = await conn.query(
      `INSERT INTO otp_verifications (user_type, user_id, purpose, code_hash, expires_at)
       VALUES (?, ?, ?, ?, ?)`,
      [user_type, user_id, purpose, code_hash, expires_at]
    )
    return result.insertId
  },

  // Latest usable OTP (not consumed, not expired) for a user+purpose.
  async findActive({ user_type, user_id, purpose }) {
    const [rows] = await pool.query(
      `SELECT * FROM otp_verifications
        WHERE user_type = ? AND user_id = ? AND purpose = ?
          AND consumed_at IS NULL AND expires_at > NOW()
        ORDER BY id DESC LIMIT 1`,
      [user_type, user_id, purpose]
    )
    return rows[0] || null
  },

  // Most recent OTP regardless of state — used for resend cooldown.
  async findLatest({ user_type, user_id, purpose }) {
    const [rows] = await pool.query(
      `SELECT * FROM otp_verifications
        WHERE user_type = ? AND user_id = ? AND purpose = ?
        ORDER BY id DESC LIMIT 1`,
      [user_type, user_id, purpose]
    )
    return rows[0] || null
  },

  async markConsumed(id, conn = pool) {
    await conn.query(`UPDATE otp_verifications SET consumed_at = NOW() WHERE id = ?`, [id])
  },

  async incrementAttempts(id) {
    await pool.query(`UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = ?`, [id])
  },

  // Consume all outstanding OTPs of a purpose (called before issuing a new one).
  async invalidateActive({ user_type, user_id, purpose }, conn = pool) {
    await conn.query(
      `UPDATE otp_verifications SET consumed_at = NOW()
        WHERE user_type = ? AND user_id = ? AND purpose = ? AND consumed_at IS NULL`,
      [user_type, user_id, purpose]
    )
  },
}

export default otpModel
