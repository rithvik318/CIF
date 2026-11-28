import { pool } from '../config/database.js'

export const applicationRemarkModel = {
  async create({ applicationId, adminId, body }, conn = pool) {
    const [res] = await conn.query(
      'INSERT INTO application_remarks (application_id, admin_id, body) VALUES (?, ?, ?)',
      [applicationId, adminId ?? null, body]
    )
    return res.insertId
  },

  // Chronological remark history for an application. `includeArchived` gates the
  // operational vs audit view.
  async listByApplication(applicationId, { includeArchived = false } = {}) {
    const [rows] = await pool.query(
      `SELECT r.id, r.body, r.read_at, r.archived, r.created_at, a.name AS admin_name
         FROM application_remarks r
         LEFT JOIN admins a ON a.id = r.admin_id
        WHERE r.application_id = ? ${includeArchived ? '' : 'AND r.archived = 0'}
        ORDER BY r.created_at ASC, r.id ASC`,
      [applicationId]
    )
    return rows
  },

  async unreadCount(applicationId) {
    const [rows] = await pool.query(
      'SELECT COUNT(*) AS n FROM application_remarks WHERE application_id = ? AND read_at IS NULL AND archived = 0',
      [applicationId]
    )
    return rows[0].n
  },

  // Total unread across all of a student's applications (for the dashboard badge).
  async unreadCountForStudent(studentId) {
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS n
         FROM application_remarks r
         JOIN applications app ON app.id = r.application_id
        WHERE app.student_id = ? AND r.read_at IS NULL AND r.archived = 0`,
      [studentId]
    )
    return rows[0].n
  },

  async markReadForApplication(applicationId, conn = pool) {
    await conn.query(
      'UPDATE application_remarks SET read_at = NOW() WHERE application_id = ? AND read_at IS NULL',
      [applicationId]
    )
  },

  // Archive remarks of completed/released applications (institutional records).
  async archiveCompleted(olderThanDays = 0, conn = pool) {
    const [res] = await conn.query(
      `UPDATE application_remarks r
         JOIN applications app ON app.id = r.application_id
          SET r.archived = 1
        WHERE r.archived = 0
          AND app.app_status = 'Completed'
          AND app.completed_at IS NOT NULL
          AND app.completed_at < (NOW() - INTERVAL ? DAY)`,
      [olderThanDays]
    )
    return res.affectedRows
  },

  async recentActivity(limit = 5) {
    const [rows] = await pool.query(
      `SELECT r.id, r.body, r.created_at, app.application_code
         FROM application_remarks r
         JOIN applications app ON app.id = r.application_id
        ORDER BY r.created_at DESC LIMIT ?`,
      [limit]
    )
    return rows
  },
}

export default applicationRemarkModel
