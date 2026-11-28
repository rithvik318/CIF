import { pool } from '../config/database.js'

export const pricingModel = {
  // Price for a given instrument service + institute type (per finalized schema).
  async getPrice(instrumentServiceId, instituteTypeId) {
    const [rows] = await pool.query(
      `SELECT id, price FROM instrument_service_prices
        WHERE instrument_service_id = ? AND institute_type_id = ? LIMIT 1`,
      [instrumentServiceId, instituteTypeId]
    )
    return rows[0] || null
  },
}

export default pricingModel
