import { pool } from '../config/database.js'

export const settingsModel = {
  async getAll() {
    const [rows] = await pool.query(
      `SELECT setting_key, setting_value, description, updated_at FROM settings ORDER BY setting_key`
    )
    return rows
  },

  async getByKey(key) {
    const [rows] = await pool.query(
      `SELECT setting_key, setting_value, description, updated_at FROM settings WHERE setting_key = ? LIMIT 1`,
      [key]
    )
    return rows[0] || null
  },

  async upsert({ key, value, description = null }, conn = pool) {
    await conn.query(
      `INSERT INTO settings (setting_key, setting_value, description)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         setting_value = VALUES(setting_value),
         description   = COALESCE(VALUES(description), description)`,
      [key, value, description]
    )
  },

  async remove(key) {
    const [result] = await pool.query(`DELETE FROM settings WHERE setting_key = ?`, [key])
    return result.affectedRows > 0
  },
}

export default settingsModel
