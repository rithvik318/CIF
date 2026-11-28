import { pool } from '../config/database.js'

const SEARCHABLE = ['title', 'description']
const BASE = `id, title, description, publication_date, expiry_date, pdf_path, created_at, updated_at`

function whereClause({ search, activeOnly }) {
  const clauses = []
  const params = []
  if (activeOnly) clauses.push(`publication_date <= CURDATE() AND expiry_date >= CURDATE()`)
  if (search) {
    clauses.push(`(${SEARCHABLE.map((c) => `${c} LIKE ?`).join(' OR ')})`)
    SEARCHABLE.forEach(() => params.push(`%${search}%`))
  }
  return { sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params }
}

export const announcementModel = {
  async list({ search, activeOnly, sort, order, limit, offset }) {
    const { sql, params } = whereClause({ search, activeOnly })
    const [rows] = await pool.query(
      `SELECT ${BASE} FROM announcements ${sql} ORDER BY ${sort} ${order} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    )
    return rows
  },

  async count({ search, activeOnly }) {
    const { sql, params } = whereClause({ search, activeOnly })
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM announcements ${sql}`, params)
    return total
  },

  async findById(id) {
    const [rows] = await pool.query(`SELECT ${BASE} FROM announcements WHERE id = ? LIMIT 1`, [id])
    return rows[0] || null
  },

  async create(data) {
    const [result] = await pool.query(
      `INSERT INTO announcements (title, description, publication_date, expiry_date, pdf_path)
       VALUES (?, ?, ?, ?, ?)`,
      [data.title, data.description, data.publication_date, data.expiry_date, data.pdf_path ?? null]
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
    await pool.query(`UPDATE announcements SET ${cols.join(', ')} WHERE id = ?`, params)
  },

  async remove(id) {
    const [result] = await pool.query(`DELETE FROM announcements WHERE id = ?`, [id])
    return result.affectedRows > 0
  },
}

export default announcementModel
