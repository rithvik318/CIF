import { pool } from '../config/database.js'

export const jobOrderModel = {
  async getTemplateByInstrument(instrumentServiceId) {
    const [rows] = await pool.query(
      `SELECT id, instrument_service_id, title FROM job_order_templates
        WHERE instrument_service_id = ? LIMIT 1`,
      [instrumentServiceId]
    )
    return rows[0] || null
  },

  async getFields(templateId) {
    const [rows] = await pool.query(
      `SELECT id, template_id, label, field_type, is_required, display_order
         FROM job_order_fields WHERE template_id = ? ORDER BY display_order, id`,
      [templateId]
    )
    return rows
  },

  async getOptionsForFields(fieldIds) {
    if (!fieldIds.length) return []
    const placeholders = fieldIds.map(() => '?').join(',')
    const [rows] = await pool.query(
      `SELECT id, field_id, option_label, option_value, display_order
         FROM job_order_field_options WHERE field_id IN (${placeholders})
        ORDER BY field_id, display_order, id`,
      fieldIds
    )
    return rows
  },
}

export default jobOrderModel
