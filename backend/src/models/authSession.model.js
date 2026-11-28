import { pool } from '../config/database.js'

export const authSessionModel = {
  async create({ user_type, user_id, refresh_token_hash, user_agent, ip_address, expires_at }) {
    const [result] = await pool.query(
      `INSERT INTO auth_sessions
        (user_type, user_id, refresh_token_hash, user_agent, ip_address, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user_type, user_id, refresh_token_hash, user_agent ?? null, ip_address ?? null, expires_at]
    )
    return result.insertId
  },

  async findActiveByHash(refresh_token_hash) {
    const [rows] = await pool.query(
      `SELECT * FROM auth_sessions
        WHERE refresh_token_hash = ? AND revoked_at IS NULL AND expires_at > NOW()
        LIMIT 1`,
      [refresh_token_hash]
    )
    return rows[0] || null
  },

  async revoke(id) {
    await pool.query(`UPDATE auth_sessions SET revoked_at = NOW() WHERE id = ?`, [id])
  },

  async revokeByHash(refresh_token_hash) {
    await pool.query(
      `UPDATE auth_sessions SET revoked_at = NOW()
        WHERE refresh_token_hash = ? AND revoked_at IS NULL`,
      [refresh_token_hash]
    )
  },

  async revokeAllForUser({ user_type, user_id }, conn = pool) {
    await conn.query(
      `UPDATE auth_sessions SET revoked_at = NOW()
        WHERE user_type = ? AND user_id = ? AND revoked_at IS NULL`,
      [user_type, user_id]
    )
  },
}

export default authSessionModel
