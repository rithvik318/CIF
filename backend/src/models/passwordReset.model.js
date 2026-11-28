import { pool } from '../config/database.js'

export const passwordResetModel = {
  async create({ user_type, user_id, token_hash, expires_at }, conn = pool) {
    const [result] = await conn.query(
      `INSERT INTO password_resets (user_type, user_id, token_hash, expires_at)
       VALUES (?, ?, ?, ?)`,
      [user_type, user_id, token_hash, expires_at]
    )
    return result.insertId
  },

  // Look up by deterministic token hash (sha256), still valid.
  async findActiveByHash(token_hash) {
    const [rows] = await pool.query(
      `SELECT * FROM password_resets
        WHERE token_hash = ? AND consumed_at IS NULL AND expires_at > NOW()
        ORDER BY id DESC LIMIT 1`,
      [token_hash]
    )
    return rows[0] || null
  },

  async markConsumed(id, conn = pool) {
    await conn.query(`UPDATE password_resets SET consumed_at = NOW() WHERE id = ?`, [id])
  },

  async invalidateActiveForUser({ user_type, user_id }, conn = pool) {
    await conn.query(
      `UPDATE password_resets SET consumed_at = NOW()
        WHERE user_type = ? AND user_id = ? AND consumed_at IS NULL`,
      [user_type, user_id]
    )
  },
}

export default passwordResetModel
