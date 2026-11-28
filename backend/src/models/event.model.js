import { pool } from '../config/database.js'

const SEARCHABLE = ['title', 'description', 'location']
const BASE = `id, title, description, image_path, published_date, event_date, location, event_type, created_at, updated_at`

function whereClause({ search, eventType }) {
  const clauses = []
  const params = []
  if (search) {
    clauses.push(`(${SEARCHABLE.map((c) => `${c} LIKE ?`).join(' OR ')})`)
    SEARCHABLE.forEach(() => params.push(`%${search}%`))
  }
  if (eventType) {
    clauses.push(`event_type = ?`)
    params.push(eventType)
  }
  return { sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params }
}

export const eventModel = {
  async list({ search, eventType, sort, order, limit, offset }) {
    const { sql, params } = whereClause({ search, eventType })
    const [rows] = await pool.query(
      `SELECT ${BASE} FROM events ${sql} ORDER BY ${sort} ${order} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    )
    return rows
  },
  async count({ search, eventType }) {
    const { sql, params } = whereClause({ search, eventType })
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM events ${sql}`, params)
    return total
  },
  async findById(id) {
    const [rows] = await pool.query(`SELECT ${BASE} FROM events WHERE id = ? LIMIT 1`, [id])
    return rows[0] || null
  },
  async create(data) {
    const [result] = await pool.query(
      `INSERT INTO events (title, description, image_path, published_date, event_date, location, event_type)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [data.title, data.description, data.image_path ?? null, data.published_date, data.event_date, data.location ?? null, data.event_type ?? null]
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
    await pool.query(`UPDATE events SET ${cols.join(', ')} WHERE id = ?`, params)
  },
  async remove(id) {
    const [result] = await pool.query(`DELETE FROM events WHERE id = ?`, [id])
    return result.affectedRows > 0
  },
}

export default eventModel
