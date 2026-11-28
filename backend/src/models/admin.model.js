import { pool } from '../config/database.js'

const SAFE_COLUMNS = `id, name, email, phone, is_active, created_at, updated_at`

export const adminModel = {
  async findByEmail(email, { withHash = false } = {}) {
    const cols = withHash ? `${SAFE_COLUMNS}, password_hash` : SAFE_COLUMNS
    const [rows] = await pool.query(
      `SELECT ${cols} FROM admins WHERE email = ? AND deleted_at IS NULL AND is_active = 1 LIMIT 1`,
      [email]
    )
    return rows[0] || null
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT ${SAFE_COLUMNS} FROM admins WHERE id = ? AND deleted_at IS NULL AND is_active = 1 LIMIT 1`,
      [id]
    )
    return rows[0] || null
  },

  async updatePassword(id, passwordHash, conn = pool) {
    await conn.query(
      `UPDATE admins SET password_hash = ? WHERE id = ? AND deleted_at IS NULL`,
      [passwordHash, id]
    )
  },
}

export default adminModel
