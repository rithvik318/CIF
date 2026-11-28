import { pool } from '../config/database.js'

export const applicationDocumentModel = {
  // Fetch one document row by its id, scoped to an application (Q-7 multi-result
  // downloads are addressed individually by document id).
  async getById(id, applicationId) {
    const [rows] = await pool.query(
      `SELECT id, application_id, doc_type, file_path, original_name, mime_type, file_size, generated_at
         FROM application_documents WHERE id = ? AND application_id = ? LIMIT 1`,
      [id, applicationId]
    )
    return rows[0] || null
  },

  async get(applicationId, docType) {
    const [rows] = await pool.query(
      `SELECT id, application_id, doc_type, file_path, original_name, mime_type, file_size, generated_at
         FROM application_documents WHERE application_id = ? AND doc_type = ? LIMIT 1`,
      [applicationId, docType]
    )
    return rows[0] || null
  },

  async listForApplication(applicationId) {
    const [rows] = await pool.query(
      `SELECT id, doc_type, file_path, original_name, mime_type, file_size, generated_at
         FROM application_documents WHERE application_id = ? ORDER BY id`,
      [applicationId]
    )
    return rows
  },

  // All documents of a family (e.g. every result_file*) for an application.
  async listByPrefix(applicationId, prefix, conn = pool) {
    const [rows] = await conn.query(
      `SELECT id, doc_type, file_path, original_name, mime_type, file_size, generated_at
         FROM application_documents
        WHERE application_id = ? AND (doc_type = ? OR doc_type LIKE ?)
        ORDER BY id`,
      [applicationId, prefix, `${prefix}\_%`]
    )
    return rows
  },

  async insert(data, conn = pool) {
    const [result] = await conn.query(
      `INSERT INTO application_documents
        (application_id, doc_type, file_path, original_name, mime_type, file_size)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.application_id, data.doc_type, data.file_path, data.original_name ?? null, data.mime_type ?? null, data.file_size ?? null]
    )
    return result.insertId
  },

  // Replace an existing document row (used when a result file is re-uploaded).
  async updateFile(applicationId, docType, data, conn = pool) {
    await conn.query(
      `UPDATE application_documents
          SET file_path = ?, original_name = ?, mime_type = ?, file_size = ?, generated_at = NOW()
        WHERE application_id = ? AND doc_type = ?`,
      [data.file_path, data.original_name ?? null, data.mime_type ?? null, data.file_size ?? null, applicationId, docType]
    )
  },
}

export default applicationDocumentModel
