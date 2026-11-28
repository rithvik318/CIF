import { pool } from '../config/database.js'
import ApiError from '../utils/ApiError.js'

// Instrument Types as centrally-managed master data. The FK
// instrument_services.type_id -> instrument_types(id) is ON DELETE RESTRICT
// ON UPDATE CASCADE, so renames already propagate and the DB blocks unsafe
// deletes; this service adds validation + a friendly affected-instruments guard.
export const instrumentTypeService = {
  async list() {
    const [rows] = await pool.query(
      `SELECT t.id, t.name, t.is_active,
              (SELECT COUNT(*) FROM instrument_services s WHERE s.type_id = t.id AND s.deleted_at IS NULL) AS instrument_count
         FROM instrument_types t
        ORDER BY t.name`
    )
    return rows.map((r) => ({ id: r.id, name: r.name, isActive: !!r.is_active, instrumentCount: Number(r.instrument_count) }))
  },

  async create({ name }) {
    const clean = (name || '').trim()
    if (!clean) throw ApiError.badRequest('Type name is required.')
    if (await this._nameExists(clean)) throw ApiError.conflict('An instrument type with this name already exists.')
    const [res] = await pool.query('INSERT INTO instrument_types (name) VALUES (?)', [clean])
    return { id: res.insertId, name: clean, instrumentCount: 0 }
  },

  async update(id, { name }) {
    const clean = (name || '').trim()
    if (!clean) throw ApiError.badRequest('Type name is required.')
    const existing = await this._find(id)
    if (!existing) throw ApiError.notFound('Instrument type not found.')
    if (await this._nameExists(clean, id)) throw ApiError.conflict('An instrument type with this name already exists.')
    // Renaming here automatically applies to every instrument (they reference by id).
    await pool.query('UPDATE instrument_types SET name = ? WHERE id = ?', [clean, id])
    return { id: Number(id), name: clean }
  },

  async remove(id) {
    const existing = await this._find(id)
    if (!existing) throw ApiError.notFound('Instrument type not found.')
    const affected = await this._affectedInstruments(id)
    if (affected.length > 0) {
      throw ApiError.conflict(
        `This instrument type is currently used by ${affected.length} instrument(s). Please reassign them before deleting.`,
        affected.map((a) => ({ field: 'instrument', message: a.name }))
      )
    }
    await pool.query('DELETE FROM instrument_types WHERE id = ?', [id])
    return { id: Number(id), deleted: true }
  },

  // Names of instruments referencing a type (for the delete-guard message).
  async affected(id) {
    return this._affectedInstruments(id)
  },

  async _find(id) {
    const [rows] = await pool.query('SELECT id, name FROM instrument_types WHERE id = ?', [id])
    return rows[0] || null
  },
  async _nameExists(name, excludeId = null) {
    const [rows] = await pool.query(
      `SELECT id FROM instrument_types WHERE LOWER(name) = LOWER(?) ${excludeId ? 'AND id <> ?' : ''} LIMIT 1`,
      excludeId ? [name, excludeId] : [name]
    )
    return rows.length > 0
  },
  async _affectedInstruments(id) {
    const [rows] = await pool.query(
      'SELECT id, name FROM instrument_services WHERE type_id = ? AND deleted_at IS NULL ORDER BY name',
      [id]
    )
    return rows.map((r) => ({ id: r.id, name: r.name }))
  },
}

export default instrumentTypeService
