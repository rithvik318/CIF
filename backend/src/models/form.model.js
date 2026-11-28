import { pool } from '../config/database.js'

const SEARCHABLE = ['title', 'description']
const BASE = `id, title, description, upload_date, pdf_path, created_at, updated_at`

function whereClause(search) {
  if (!search) return { sql: '', params: [] }
  return {
    sql: `WHERE (${SEARCHABLE.map((c) => `${c} LIKE ?`).join(' OR ')})`,
    params: SEARCHABLE.map(() => `%${search}%`),
  }
}

export const formModel = {
  async list({ search, sort, order, limit, offset }) {
    const { sql, params } = whereClause(search)
    const [rows] = await pool.query(
      `SELECT ${BASE} FROM forms ${sql} ORDER BY ${sort} ${order} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    )
    return rows
  },
  async count({ search }) {
    const { sql, params } = whereClause(search)
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM forms ${sql}`, params)
    return total
  },
  async findById(id) {
    const [rows] = await pool.query(`SELECT ${BASE} FROM forms WHERE id = ? LIMIT 1`, [id])
    return rows[0] || null
  },
  async create(data) {
    const [result] = await pool.query(
      `INSERT INTO forms (title, description, upload_date, pdf_path) VALUES (?, ?, ?, ?)`,
      [data.title, data.description ?? null, data.upload_date, data.pdf_path]
    )
    return result.insertId
  },
  async update(id, fields) {
    const cols = []
    const params = []
    for (const [k, v] of Object.entries(fields)) {
      cols.push(`${k} = ?`)
      params.push(v)
    }
    if (!cols.length) return
    params.push(id)
    await pool.query(`UPDATE forms SET ${cols.join(', ')} WHERE id = ?`, params)
  },
  async remove(id) {
    const [result] = await pool.query(`DELETE FROM forms WHERE id = ?`, [id])
    return result.affectedRows > 0
  },
}

export default formModel
