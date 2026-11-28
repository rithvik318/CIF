import { pool } from '../config/database.js'

export const paymentModel = {
  // A UTR may not be reused by a DIFFERENT application. Pass the current
  // application id so a student resubmitting the same reference after a
  // rejection is not falsely blocked by their own earlier row.
  async utrExists(utrNumber, exceptApplicationId = null) {
    const params = [utrNumber]
    let sql = 'SELECT id FROM payments WHERE utr_number = ? AND deleted_at IS NULL'
    if (exceptApplicationId != null) { sql += ' AND application_id <> ?'; params.push(exceptApplicationId) }
    const [rows] = await pool.query(`${sql} LIMIT 1`, params)
    return rows.length > 0
  },

  async create(data, conn = pool) {
    const [result] = await conn.query(
      `INSERT INTO payments (application_id, amount, status, payment_date, utr_number, receipt_path)
       VALUES (?, ?, 'Pending', ?, ?, ?)`,
      [data.application_id, data.amount, data.payment_date, data.utr_number, data.receipt_path ?? null]
    )
    return result.insertId
  },

  // Re-declare after a rejection: overwrite the (rejected) row with the new
  // submission and reset it to Pending. Preserves one row per application.
  async resubmit(data, conn = pool) {
    await conn.query(
      `UPDATE payments
          SET amount = ?, payment_date = ?, utr_number = ?, receipt_path = ?,
              status = 'Pending', verified_by = NULL, verified_at = NULL, rejection_reason = NULL
        WHERE application_id = ? AND deleted_at IS NULL`,
      [data.amount, data.payment_date, data.utr_number, data.receipt_path ?? null, data.application_id]
    )
  },

  // Admin verify / reject. status is 'Verified' or 'Rejected'.
  async setVerification(applicationId, { status, adminId, reason = null }, conn = pool) {
    await conn.query(
      `UPDATE payments
          SET status = ?, verified_by = ?, verified_at = NOW(), rejection_reason = ?
        WHERE application_id = ? AND deleted_at IS NULL`,
      [status, adminId ?? null, reason, applicationId]
    )
  },

  async getByApplication(applicationId) {
    const [rows] = await pool.query(
      `SELECT id, application_id, amount, status, payment_date, utr_number, receipt_path,
              remarks, verified_by, verified_at, rejection_reason, created_at
         FROM payments WHERE application_id = ? AND deleted_at IS NULL LIMIT 1`,
      [applicationId]
    )
    return rows[0] || null
  },
}

export default paymentModel
