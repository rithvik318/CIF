import { pool } from '../config/database.js'

export const lookupModel = {
  async instituteTypeByName(name) {
    const [rows] = await pool.query(
      `SELECT id, name FROM institute_types WHERE name = ? AND is_active = 1 LIMIT 1`,
      [name]
    )
    return rows[0] || null
  },

  async academicCategoryByName(name) {
    const [rows] = await pool.query(
      `SELECT id, name FROM academic_categories WHERE name = ? AND is_active = 1 LIMIT 1`,
      [name]
    )
    return rows[0] || null
  },

  async instituteTypes() {
    const [rows] = await pool.query(
      `SELECT id, name FROM institute_types WHERE is_active = 1 ORDER BY id`
    )
    return rows
  },

  async instrumentTypes() {
    const [rows] = await pool.query(
      `SELECT id, name FROM instrument_types WHERE is_active = 1 ORDER BY id`
    )
    return rows
  },

  async academicCategories() {
    const [rows] = await pool.query(
      `SELECT id, name FROM academic_categories WHERE is_active = 1 ORDER BY id`
    )
    return rows
  },
}

export default lookupModel
