import { jobOrderModel } from '../models/jobOrder.model.js'
import { instrumentModel } from '../models/instrument.model.js'
import ApiError from '../utils/ApiError.js'

const OPTION_TYPES = ['dropdown', 'checkbox']

function groupOptions(options) {
  const byField = {}
  for (const o of options) {
    ;(byField[o.field_id] ||= []).push({
      id: o.id,
      label: o.option_label,
      value: o.option_value ?? o.option_label,
      displayOrder: o.display_order,
    })
  }
  return byField
}

export const jobOrderService = {
  // Public form definition for the frontend to render dynamically.
  async getForm(instrumentServiceId) {
    const instrument = await instrumentModel.findById(instrumentServiceId)
    if (!instrument) throw ApiError.notFound('Instrument service not found.')

    const template = await jobOrderModel.getTemplateByInstrument(instrumentServiceId)
    if (!template) {
      return { instrumentServiceId: Number(instrumentServiceId), templateId: null, title: null, fields: [] }
    }
    const fields = await jobOrderModel.getFields(template.id)
    const byField = groupOptions(await jobOrderModel.getOptionsForFields(fields.map((f) => f.id)))

    return {
      instrumentServiceId: Number(instrumentServiceId),
      templateId: template.id,
      title: template.title,
      fields: fields.map((f) => ({
        id: f.id,
        label: f.label,
        fieldType: f.field_type,
        required: !!f.is_required,
        displayOrder: f.display_order,
        ...(OPTION_TYPES.includes(f.field_type) ? { options: byField[f.id] || [] } : {}),
      })),
    }
  },

  // Raw fields + option map, used by the submission validator.
  async loadForValidation(instrumentServiceId) {
    const template = await jobOrderModel.getTemplateByInstrument(instrumentServiceId)
    if (!template) return { template: null, fields: [], optionsByField: {} }
    const fields = await jobOrderModel.getFields(template.id)
    const optionsByField = {}
    for (const o of await jobOrderModel.getOptionsForFields(fields.map((f) => f.id))) {
      ;(optionsByField[o.field_id] ||= []).push(o)
    }
    return { template, fields, optionsByField }
  },
}

export default jobOrderService
