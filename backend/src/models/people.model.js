import { pool } from '../config/database.js'

const SEARCHABLE = ['p.name', 'p.designation', 'p.email']
const BASE = `
  p.id, p.name, p.designation, p.category, p.email, p.office_phone, p.photo_path,
  p.office_address, p.website, p.linked_instrument_service_id, p.display_order,
  p.created_at, p.updated_at
`

function whereClause({ search, category }) {
  const clauses = ['p.deleted_at IS NULL']
  const params = []
  if (search) {
    clauses.push(`(${SEARCHABLE.map((c) => `${c} LIKE ?`).join(' OR ')})`)
    SEARCHABLE.forEach(() => params.push(`%${search}%`))
  }
  if (category) {
    clauses.push('p.category = ?')
    params.push(category)
  }
  return { sql: `WHERE ${clauses.join(' AND ')}`, params }
}

export const peopleModel = {
  async list({ search, category, sort, order, limit, offset }) {
    const { sql, params } = whereClause({ search, category })
    const [rows] = await pool.query(
      `SELECT ${BASE}, i.name AS instrument_name, i.code AS instrument_code
         FROM people p
         LEFT JOIN instrument_services i ON i.id = p.linked_instrument_service_id
         ${sql}
        ORDER BY p.${sort} ${order} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    )
    return rows
  },

  async count({ search, category }) {
    const { sql, params } = whereClause({ search, category })
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM people p ${sql}`, params)
    return total
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT ${BASE}, i.name AS instrument_name, i.code AS instrument_code
         FROM people p
         LEFT JOIN instrument_services i ON i.id = p.linked_instrument_service_id
        WHERE p.id = ? AND p.deleted_at IS NULL LIMIT 1`,
      [id]
    )
    return rows[0] || null
  },

  async create(data) {
    const [result] = await pool.query(
      `INSERT INTO people
        (name, designation, category, email, office_phone, photo_path,
         office_address, website, linked_instrument_service_id, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.name, data.designation, data.category, data.email ?? null, data.office_phone ?? null,
        data.photo_path ?? null, data.office_address ?? null, data.website ?? null,
        data.linked_instrument_service_id ?? null, data.display_order ?? 0,
      ]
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
    await pool.query(`UPDATE people SET ${cols.join(', ')} WHERE id = ? AND deleted_at IS NULL`, params)
  },

  async softDelete(id) {
    const [result] = await pool.query(
      `UPDATE people SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
      [id]
    )
    return result.affectedRows > 0
  },
}

export default peopleModel
