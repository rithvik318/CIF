import { pool } from '../config/database.js'

// Anonymous suggestions. student_id is stored for abuse prevention only and is
// deliberately NEVER selected by the admin-facing queries.
export const suggestionModel = {
  async create({ studentId, title, body }, conn = pool) {
    const [res] = await conn.query(
      'INSERT INTO suggestions (student_id, title, body) VALUES (?, ?, ?)',
      [studentId ?? null, title || null, body]
    )
    return res.insertId
  },

  // Rapid-duplicate guard: same student, same body, within a short window.
  async recentDuplicate(studentId, body, seconds = 60) {
    const [rows] = await pool.query(
      `SELECT id FROM suggestions
        WHERE student_id = ? AND body = ? AND created_at > (NOW() - INTERVAL ? SECOND)
        LIMIT 1`,
      [studentId, body, seconds]
    )
    return rows.length > 0
  },

  // ADMIN view — no student_id / identity ever selected. Unread first, then newest.
  async listForAdmin({ status } = {}) {
    const clauses = []
    const params = []
    if (status) { clauses.push('status = ?'); params.push(status) }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const [rows] = await pool.query(
      `SELECT id, title, body, status, created_at, updated_at
         FROM suggestions ${where}
        ORDER BY (status = 'Unread') DESC, created_at DESC`,
      params
    )
    return rows
  },

  async findForAdmin(id) {
    const [rows] = await pool.query(
      'SELECT id, title, body, status, created_at, updated_at FROM suggestions WHERE id = ?',
      [id]
    )
    return rows[0] || null
  },

  async setStatus(id, status, conn = pool) {
    await conn.query('UPDATE suggestions SET status = ? WHERE id = ?', [status, id])
  },

  async unreadCount() {
    const [rows] = await pool.query("SELECT COUNT(*) AS n FROM suggestions WHERE status = 'Unread'")
    return rows[0].n
  },

  async recent(limit = 5) {
    const [rows] = await pool.query(
      `SELECT id, title, body, status, created_at FROM suggestions ORDER BY created_at DESC LIMIT ?`,
      [limit]
    )
    return rows
  },
}

export default suggestionModel
