import { pool } from '../config/database.js'

const LIST_BASE = `
  a.id, a.application_code, a.instrument_service_id, a.charge_amount,
  a.app_status, a.payment_status, a.result_status,
  a.applied_at, a.completed_at, a.result_drive_link, a.status_reason,
  i.name AS instrument_name, i.code AS instrument_code
`

function whereClause({ studentId, search, status, paymentStatus }) {
  const clauses = ['a.student_id = ?', 'a.deleted_at IS NULL']
  const params = [studentId]
  if (search) {
    clauses.push('(a.application_code LIKE ? OR i.name LIKE ?)')
    params.push(`%${search}%`, `%${search}%`)
  }
  if (status) {
    clauses.push('a.app_status = ?')
    params.push(status)
  }
  if (paymentStatus) {
    clauses.push('a.payment_status = ?')
    params.push(paymentStatus)
  }
  return { sql: `WHERE ${clauses.join(' AND ')}`, params }
}

export const applicationModel = {
  async codeExists(code) {
    const [rows] = await pool.query(`SELECT id FROM applications WHERE application_code = ? LIMIT 1`, [code])
    return rows.length > 0
  },

  async createInitial(data, conn = pool) {
    const [result] = await conn.query(
      `INSERT INTO applications (application_code, student_id, instrument_service_id, charge_amount)
       VALUES (?, ?, ?, ?)`,
      [data.application_code, data.student_id, data.instrument_service_id, data.charge_amount]
    )
    return result.insertId
  },

  async updateCode(id, code, conn = pool) {
    await conn.query(`UPDATE applications SET application_code = ? WHERE id = ?`, [code, id])
  },

  async insertResponse(data, conn = pool) {
    await conn.query(
      `INSERT INTO student_job_order_responses
        (application_id, field_id, field_label, field_type, response_value, file_path)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.application_id, data.field_id, data.field_label, data.field_type, data.response_value ?? null, data.file_path ?? null]
    )
  },

  async incrementInstrumentUsage(instrumentServiceId, conn = pool) {
    await conn.query(
      `UPDATE instrument_services SET usage_counter = usage_counter + 1 WHERE id = ?`,
      [instrumentServiceId]
    )
  },

  async list({ studentId, search, status, paymentStatus, sort, order, limit, offset }) {
    const { sql, params } = whereClause({ studentId, search, status, paymentStatus })
    const [rows] = await pool.query(
      `SELECT ${LIST_BASE}
         FROM applications a
         JOIN instrument_services i ON i.id = a.instrument_service_id
         LEFT JOIN payments p ON p.application_id = a.id AND p.deleted_at IS NULL
         ${sql}
        ORDER BY a.${sort} ${order} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    )
    return rows
  },

  async count({ studentId, search, status, paymentStatus }) {
    const { sql, params } = whereClause({ studentId, search, status, paymentStatus })
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total
         FROM applications a
         JOIN instrument_services i ON i.id = a.instrument_service_id
         LEFT JOIN payments p ON p.application_id = a.id AND p.deleted_at IS NULL
         ${sql}`,
      params
    )
    return total
  },

  // Full application row for a specific student (ownership enforced in query).
  async findForStudent(id, studentId) {
    const [rows] = await pool.query(
      `SELECT a.id, a.application_code, a.student_id, a.instrument_service_id, a.charge_amount,
              a.app_status, a.payment_status, a.result_status, a.admin_remarks, a.applied_at, a.completed_at, a.created_at,
              i.name AS instrument_name, i.code AS instrument_code
         FROM applications a
         JOIN instrument_services i ON i.id = a.instrument_service_id
        WHERE a.id = ? AND a.student_id = ? AND a.deleted_at IS NULL
        LIMIT 1`,
      [id, studentId]
    )
    return rows[0] || null
  },

  async getResponses(applicationId) {
    const [rows] = await pool.query(
      `SELECT id, field_id, field_label, field_type, response_value, file_path
         FROM student_job_order_responses WHERE application_id = ? ORDER BY id`,
      [applicationId]
    )
    return rows
  },

  async getResultDoc(applicationId) {
    const [rows] = await pool.query(
      `SELECT id, file_path, original_name, mime_type, generated_at
         FROM application_documents
        WHERE application_id = ? AND doc_type = 'result_file' LIMIT 1`,
      [applicationId]
    )
    return rows[0] || null
  },

  // All uploaded result documents (result_file, result_file_2, …).
  async getResultDocs(applicationId) {
    const [rows] = await pool.query(
      `SELECT id, doc_type, file_path, original_name, mime_type, generated_at
         FROM application_documents
        WHERE application_id = ? AND (doc_type = 'result_file' OR doc_type LIKE 'result\\_file\\_%')
        ORDER BY id`,
      [applicationId]
    )
    return rows
  },
}

export default applicationModel
