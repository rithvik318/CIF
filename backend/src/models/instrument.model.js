import { pool } from '../config/database.js'

const BASE = `
  s.id, s.code, s.name, s.type_id, s.description, s.availability,
  s.unavailable_reason, s.restoration_date, s.hold_boundary_days, s.availability_remarks,
  s.usage_counter, s.incharge_person_id, s.created_at, s.updated_at
`
const PRIMARY_IMAGE = `(SELECT image_path FROM instrument_images
   WHERE instrument_service_id = s.id ORDER BY display_order, id LIMIT 1) AS primary_image`

function whereClause({ search, typeId, availability }) {
  const clauses = ['s.deleted_at IS NULL']
  const params = []
  if (search) {
    clauses.push('(s.code LIKE ? OR s.name LIKE ?)')
    params.push(`%${search}%`, `%${search}%`)
  }
  if (typeId) {
    clauses.push('s.type_id = ?')
    params.push(typeId)
  }
  if (availability) {
    clauses.push('s.availability = ?')
    params.push(availability)
  }
  return { sql: `WHERE ${clauses.join(' AND ')}`, params }
}

export const instrumentModel = {
  async list({ search, typeId, availability, sort, order, limit, offset }) {
    const { sql, params } = whereClause({ search, typeId, availability })
    const [rows] = await pool.query(
      `SELECT ${BASE}, t.name AS type_name, ${PRIMARY_IMAGE}
         FROM instrument_services s
         JOIN instrument_types t ON t.id = s.type_id
         ${sql}
        ORDER BY s.${sort} ${order} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    )
    return rows
  },

  async count({ search, typeId, availability }) {
    const { sql, params } = whereClause({ search, typeId, availability })
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM instrument_services s ${sql}`,
      params
    )
    return total
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT ${BASE}, t.name AS type_name
         FROM instrument_services s
         JOIN instrument_types t ON t.id = s.type_id
        WHERE s.id = ? AND s.deleted_at IS NULL LIMIT 1`,
      [id]
    )
    return rows[0] || null
  },

  async getImages(id) {
    const [rows] = await pool.query(
      `SELECT id, image_path, display_order FROM instrument_images
        WHERE instrument_service_id = ? ORDER BY display_order, id`,
      [id]
    )
    return rows
  },

  async getSpecifications(id) {
    const [rows] = await pool.query(
      `SELECT id, spec_key, spec_value, display_order FROM instrument_specifications
        WHERE instrument_service_id = ? ORDER BY display_order, id`,
      [id]
    )
    return rows
  },

  // The Technical Staff member assigned to this instrument (one staff -> many instruments).
  async getAssignedStaff(instrumentId) {
    const [rows] = await pool.query(
      `SELECT p.id, p.name, p.designation, p.email, p.office_phone, p.photo_path
         FROM instrument_services s
         JOIN people p ON p.id = s.incharge_person_id AND p.deleted_at IS NULL
        WHERE s.id = ? LIMIT 1`,
      [instrumentId]
    )
    return rows[0] || null
  },

  async codeExists(code, exceptId = null) {
    const [rows] = await pool.query(
      `SELECT id FROM instrument_services WHERE code = ? AND deleted_at IS NULL ${exceptId ? 'AND id <> ?' : ''} LIMIT 1`,
      exceptId ? [code, exceptId] : [code]
    )
    return rows.length > 0
  },

  async typeExists(typeId) {
    const [rows] = await pool.query(`SELECT id FROM instrument_types WHERE id = ? LIMIT 1`, [typeId])
    return rows.length > 0
  },

  async create(data, conn = pool) {
    const [result] = await conn.query(
      `INSERT INTO instrument_services (code, name, type_id, description, availability, incharge_person_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.code, data.name, data.type_id, data.description ?? null, data.availability ?? 'Available', data.incharge_person_id ?? null]
    )
    return result.insertId
  },

  async update(id, fields, conn = pool) {
    const cols = []
    const params = []
    for (const [k, v] of Object.entries(fields)) {
      cols.push(`${k} = ?`)
      params.push(v)
    }
    if (!cols.length) return
    params.push(id)
    await conn.query(`UPDATE instrument_services SET ${cols.join(', ')} WHERE id = ? AND deleted_at IS NULL`, params)
  },

  async addImage({ instrument_service_id, image_path, display_order = 0 }, conn = pool) {
    const [result] = await conn.query(
      `INSERT INTO instrument_images (instrument_service_id, image_path, display_order) VALUES (?, ?, ?)`,
      [instrument_service_id, image_path, display_order]
    )
    return result.insertId
  },

  async getImageById(imageId, instrumentId) {
    const [rows] = await pool.query(
      `SELECT id, image_path FROM instrument_images WHERE id = ? AND instrument_service_id = ? LIMIT 1`,
      [imageId, instrumentId]
    )
    return rows[0] || null
  },

  async removeImage(imageId, instrumentId) {
    const [result] = await pool.query(
      `DELETE FROM instrument_images WHERE id = ? AND instrument_service_id = ?`,
      [imageId, instrumentId]
    )
    return result.affectedRows > 0
  },

  async replaceSpecifications(id, specs, conn = pool) {
    await conn.query(`DELETE FROM instrument_specifications WHERE instrument_service_id = ?`, [id])
    for (let i = 0; i < specs.length; i++) {
      await conn.query(
        `INSERT INTO instrument_specifications (instrument_service_id, spec_key, spec_value, display_order)
         VALUES (?, ?, ?, ?)`,
        [id, specs[i].key, specs[i].value, i]
      )
    }
  },

  async softDelete(id) {
    const [result] = await pool.query(
      `UPDATE instrument_services SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
      [id]
    )
    return result.affectedRows > 0
  },

  // ---- pricing per institute type (instrument_service_prices) ----
  async instituteTypeExists(instituteTypeId) {
    const [rows] = await pool.query(`SELECT id FROM institute_types WHERE id = ? LIMIT 1`, [instituteTypeId])
    return rows.length > 0
  },

  // All institute types with this instrument's price (or NULL) — powers the admin
  // pricing grid without needing a separate institute-type lookup endpoint.
  async getPriceMatrix(instrumentId) {
    const [rows] = await pool.query(
      `SELECT it.id AS institute_type_id, it.name AS institute_type, p.id AS price_id, p.price
         FROM institute_types it
         LEFT JOIN instrument_service_prices p
           ON p.institute_type_id = it.id AND p.instrument_service_id = ?
        ORDER BY it.id`,
      [instrumentId]
    )
    return rows
  },

  async upsertPrice({ instrument_service_id, institute_type_id, price }, conn = pool) {
    await conn.query(
      `INSERT INTO instrument_service_prices (instrument_service_id, institute_type_id, price)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE price = VALUES(price)`,
      [instrument_service_id, institute_type_id, price]
    )
  },

  // ---- job order template (1:1 with instrument) ----
  async getTemplateId(instrumentId, conn = pool) {
    const [rows] = await conn.query(
      `SELECT id FROM job_order_templates WHERE instrument_service_id = ? LIMIT 1`,
      [instrumentId]
    )
    return rows[0]?.id || null
  },

  async upsertTemplate(instrumentId, title, conn = pool) {
    const existingId = await this.getTemplateId(instrumentId, conn)
    if (existingId) {
      await conn.query(`UPDATE job_order_templates SET title = ? WHERE id = ?`, [title ?? null, existingId])
      return existingId
    }
    const [result] = await conn.query(
      `INSERT INTO job_order_templates (instrument_service_id, title) VALUES (?, ?)`,
      [instrumentId, title ?? null]
    )
    return result.insertId
  },

  // Replacing fields is safe for history: student responses snapshot label/type
  // and their field_id FK is ON DELETE SET NULL. Options cascade-delete.
  async clearTemplateFields(templateId, conn = pool) {
    await conn.query(`DELETE FROM job_order_fields WHERE template_id = ?`, [templateId])
  },

  async insertField({ template_id, label, field_type, is_required, display_order }, conn = pool) {
    const [result] = await conn.query(
      `INSERT INTO job_order_fields (template_id, label, field_type, is_required, display_order)
       VALUES (?, ?, ?, ?, ?)`,
      [template_id, label, field_type, is_required ? 1 : 0, display_order]
    )
    return result.insertId
  },

  async insertOption({ field_id, option_label, option_value, display_order }, conn = pool) {
    await conn.query(
      `INSERT INTO job_order_field_options (field_id, option_label, option_value, display_order)
       VALUES (?, ?, ?, ?)`,
      [field_id, option_label, option_value ?? null, display_order]
    )
  },
}

export default instrumentModel
