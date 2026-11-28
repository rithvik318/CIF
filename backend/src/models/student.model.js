import { pool } from '../config/database.js'

const SAFE_COLUMNS = `
  s.id, s.full_name, s.email, s.institute, s.institute_type_id, s.department,
  s.academic_category_id, s.phone, s.email_verified_at, s.created_at, s.updated_at
`

export const studentModel = {
  async findByEmail(email, { withHash = false } = {}) {
    const cols = withHash ? `${SAFE_COLUMNS}, s.password_hash` : SAFE_COLUMNS
    const [rows] = await pool.query(
      `SELECT ${cols} FROM students s WHERE s.email = ? AND s.deleted_at IS NULL LIMIT 1`,
      [email]
    )
    return rows[0] || null
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT ${SAFE_COLUMNS},
              it.name AS institute_type,
              ac.name AS academic_category
         FROM students s
         JOIN institute_types it ON it.id = s.institute_type_id
         JOIN academic_categories ac ON ac.id = s.academic_category_id
        WHERE s.id = ? AND s.deleted_at IS NULL
        LIMIT 1`,
      [id]
    )
    return rows[0] || null
  },

  async emailExists(email) {
    const [rows] = await pool.query(
      `SELECT id FROM students WHERE email = ? AND deleted_at IS NULL LIMIT 1`,
      [email]
    )
    return rows.length > 0
  },

  // `conn` allows running inside a transaction; falls back to the pool.
  async create(data, conn = pool) {
    const [result] = await conn.query(
      `INSERT INTO students
        (full_name, email, institute, institute_type_id, department,
         academic_category_id, phone, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.full_name,
        data.email,
        data.institute,
        data.institute_type_id,
        data.department ?? null,
        data.academic_category_id,
        data.phone,
        data.password_hash,
      ]
    )
    return result.insertId
  },

  async markEmailVerified(id, conn = pool) {
    await conn.query(
      `UPDATE students SET email_verified_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
      [id]
    )
  },

  async updatePassword(id, passwordHash, conn = pool) {
    await conn.query(
      `UPDATE students SET password_hash = ? WHERE id = ? AND deleted_at IS NULL`,
      [passwordHash, id]
    )
  },
}

export default studentModel
