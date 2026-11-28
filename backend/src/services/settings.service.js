import { pool } from '../config/database.js'
import { settingsModel } from '../models/settings.model.js'
import { toCamel } from '../utils/case.js'
import ApiError from '../utils/ApiError.js'

const shape = (row) =>
  row && {
    key: row.setting_key,
    value: row.setting_value,
    description: row.description,
    updatedAt: row.updated_at,
  }

export const settingsService = {
  async list() {
    const rows = await settingsModel.getAll()
    return rows.map(shape)
  },

  async get(key) {
    const row = await settingsModel.getByKey(key)
    if (!row) throw ApiError.notFound('Setting not found.')
    return shape(row)
  },

  async upsertOne(key, { value, description }) {
    await settingsModel.upsert({ key, value, description })
    return this.get(key)
  },

  // Bulk upsert inside a transaction.
  async upsertMany(items) {
    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      for (const it of items) {
        await settingsModel.upsert({ key: it.key, value: it.value, description: it.description ?? null }, conn)
      }
      await conn.commit()
    } catch (err) {
      await conn.rollback()
      throw err
    } finally {
      conn.release()
    }
    return this.list()
  },

  async remove(key) {
    const ok = await settingsModel.remove(key)
    if (!ok) throw ApiError.notFound('Setting not found.')
    return { key }
  },
}

export default settingsService
