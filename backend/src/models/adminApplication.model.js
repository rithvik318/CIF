import { pool } from '../config/database.js'

const LIST_BASE = `
  a.id, a.application_code, a.instrument_service_id, a.charge_amount,
  a.app_status, a.payment_status, a.result_status,
  a.applied_at, a.completed_at,
  i.name AS instrument_name, i.code AS instrument_code,
  s.id AS student_id, s.full_name AS student_name, s.email AS student_email,
  it.name AS institute_type,
  p.amount AS payment_amount
`

function whereClause(f) {
  const clauses = ['a.deleted_at IS NULL']
  const params = []
  if (f.search) {
    clauses.push('(a.application_code LIKE ? OR s.full_name LIKE ? OR i.name LIKE ?)')
    params.push(`%${f.search}%`, `%${f.search}%`, `%${f.search}%`)
  }
  if (f.status) { clauses.push('a.app_status = ?'); params.push(f.status) }
  if (f.paymentStatus) { clauses.push('a.payment_status = ?'); params.push(f.paymentStatus) }
  if (f.instrumentId) { clauses.push('a.instrument_service_id = ?'); params.push(f.instrumentId) }
  if (f.instituteTypeId) { clauses.push('s.institute_type_id = ?'); params.push(f.instituteTypeId) }
  if (f.studentId) { clauses.push('a.student_id = ?'); params.push(f.studentId) }
  if (f.dateFrom) { clauses.push('a.applied_at >= ?'); params.push(f.dateFrom) }
  if (f.dateTo) { clauses.push('a.applied_at <= ?'); params.push(f.dateTo) }
  return { sql: `WHERE ${clauses.join(' AND ')}`, params }
}

const JOINS = `
  JOIN instrument_services i ON i.id = a.instrument_service_id
  JOIN students s ON s.id = a.student_id
  JOIN institute_types it ON it.id = s.institute_type_id
  LEFT JOIN payments p ON p.application_id = a.id AND p.deleted_at IS NULL
`

export const adminApplicationModel = {
  async list(f) {
    const { sql, params } = whereClause(f)
    const [rows] = await pool.query(
      `SELECT ${LIST_BASE} FROM applications a ${JOINS} ${sql}
        ORDER BY a.${f.sort} ${f.order} LIMIT ? OFFSET ?`,
      [...params, f.limit, f.offset]
    )
    return rows
  },

  async count(f) {
    const { sql, params } = whereClause(f)
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM applications a ${JOINS} ${sql}`,
      params
    )
    return total
  },

  // Full joined row for one application (admin — no ownership filter).
  async findById(id) {
    const [rows] = await pool.query(
      `SELECT a.id, a.application_code, a.student_id, a.instrument_service_id, a.charge_amount,
              a.app_status, a.payment_status, a.result_status, a.result_drive_link,
              a.status_reason, a.previous_status, a.admin_remarks, a.applied_at, a.completed_at, a.created_at,
              i.name AS instrument_name, i.code AS instrument_code,
              i.availability AS instrument_availability, itp.name AS instrument_type,
              s.full_name AS student_name, s.email AS student_email, s.phone AS student_phone,
              s.institute AS student_institute, s.department AS student_department,
              s.institute_type_id, it.name AS institute_type,
              ac.name AS academic_category
         FROM applications a
         JOIN instrument_services i ON i.id = a.instrument_service_id
         JOIN instrument_types itp ON itp.id = i.type_id
         JOIN students s ON s.id = a.student_id
         JOIN institute_types it ON it.id = s.institute_type_id
         LEFT JOIN academic_categories ac ON ac.id = s.academic_category_id
        WHERE a.id = ? AND a.deleted_at IS NULL LIMIT 1`,
      [id]
    )
    return rows[0] || null
  },

  async updateStatus(id, { status, completed_at, admin_remarks }, conn = pool) {
    await conn.query(
      `UPDATE applications SET app_status = ?, completed_at = ?, admin_remarks = COALESCE(?, admin_remarks)
        WHERE id = ? AND deleted_at IS NULL`,
      [status, completed_at, admin_remarks ?? null, id]
    )
  },


  // ---- dashboard aggregates ----
  async instrumentAvailabilityCounts() {
    const [rows] = await pool.query(
      `SELECT availability, COUNT(*) AS count FROM instrument_services WHERE deleted_at IS NULL GROUP BY availability`
    )
    return rows
  },
  async statusCounts() {
    const [rows] = await pool.query(
      `SELECT app_status AS status, COUNT(*) AS count FROM applications WHERE deleted_at IS NULL GROUP BY app_status`
    )
    return rows
  },
  async paymentStatusCounts() {
    const [rows] = await pool.query(
      `SELECT payment_status, COUNT(*) AS count FROM applications WHERE deleted_at IS NULL GROUP BY payment_status`
    )
    return rows
  },
  async revenue() {
    // Revenue counts ONLY admin-verified payments (Q-3). A student-declared but
    // unverified payment is never counted as revenue.
    const [rowsAgg] = await pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN a.app_status = 'Completed' THEN a.charge_amount END), 0) AS completed_revenue,
         COALESCE((SELECT SUM(p.amount) FROM payments p
                    WHERE p.status = 'Verified' AND p.deleted_at IS NULL), 0) AS verified_payments
       FROM applications a WHERE a.deleted_at IS NULL`
    )
    const row = rowsAgg[0] || {}
    return row
  },
  // Count of declared payments still awaiting admin verification (Q-3 dashboard).
  async pendingPaymentCount() {
    const [[{ n }]] = await pool.query(
      "SELECT COUNT(*) AS n FROM payments WHERE status = 'Pending' AND deleted_at IS NULL"
    )
    return n
  },
  async mostUsedInstruments(limit = 5) {
    const [rows] = await pool.query(
      `SELECT id, code, name, usage_counter FROM instrument_services
        WHERE deleted_at IS NULL ORDER BY usage_counter DESC, name ASC LIMIT ?`,
      [limit]
    )
    return rows
  },
  async recentApplications(limit = 5) {
    const [rows] = await pool.query(
      `SELECT a.id, a.application_code, a.app_status AS status, a.applied_at, a.charge_amount,
              s.full_name AS student_name, i.name AS instrument_name
         FROM applications a
         JOIN students s ON s.id = a.student_id
         JOIN instrument_services i ON i.id = a.instrument_service_id
        WHERE a.deleted_at IS NULL
        ORDER BY a.applied_at DESC LIMIT ?`,
      [limit]
    )
    return rows
  },
}

export default adminApplicationModel
