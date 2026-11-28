import { pricingModel } from '../models/pricing.model.js'
import { instrumentModel } from '../models/instrument.model.js'
import { studentModel } from '../models/student.model.js'
import { chargeCategoryModel } from '../models/chargeCategory.model.js'
import ApiError from '../utils/ApiError.js'

// Resolve the student's institute type once.
async function resolveContext(instrumentServiceId, studentId) {
  const instrument = await instrumentModel.findById(instrumentServiceId)
  if (!instrument) throw ApiError.notFound('Instrument service not found.')
  const student = await studentModel.findById(studentId)
  if (!student) throw ApiError.notFound('Student not found.')
  return { instrument, student, instituteTypeId: Number(student.institute_type_id), instituteType: student.institute_type }
}

// Shape the instrument's charge-category config with the price for ONE institute
// type (what the apply UI needs to render selectors and preview).
function shapeConfigForInstitute(config, instituteTypeId) {
  return config.map((cat) => ({
    id: cat.id,
    name: cat.name,
    selectionType: cat.selectionType,
    isRequired: cat.isRequired,
    options: cat.options.map((o) => {
      const pr = o.prices.find((p) => p.instituteTypeId === instituteTypeId)
      return { id: o.id, name: o.name, price: pr ? pr.price : null }
    }),
  }))
}

export const pricingService = {
  /**
   * Price for an instrument given the student's institute type and, when the
   * instrument uses charge categories, the selected option ids.
   *  - No charge categories  -> base price (unchanged, fully backward compatible).
   *  - Charge categories      -> sum of selected options' institution-wise prices.
   * `opts.validate` (true at submission) enforces required categories and
   * single/multiple selection rules; preview calls leave it false.
   */
  async getForStudent(instrumentServiceId, studentId, selectedOptionIds = [], opts = {}) {
    const { instituteTypeId, instituteType } = await resolveContext(instrumentServiceId, studentId)
    const config = await chargeCategoryModel.getConfig(instrumentServiceId)

    // ---- Backward-compatible base-price path ----
    if (config.length === 0) {
      const priceRow = await pricingModel.getPrice(instrumentServiceId, instituteTypeId)
      if (!priceRow) {
        throw ApiError.badRequest('Pricing is not configured for your institute type. Please contact the CIF office.')
      }
      const unitPrice = Number(priceRow.price)
      return {
        instrumentServiceId: Number(instrumentServiceId),
        instituteTypeId,
        instituteType,
        hasChargeCategories: false,
        chargeCategories: [],
        selections: [],
        priceRowId: priceRow.id,
        unitPrice,
        calculatedPrice: unitPrice,
      }
    }

    // ---- Charge-category path ----
    const selectedSet = new Set((selectedOptionIds || []).map(Number).filter(Boolean))
    const optionIndex = new Map() // optionId -> { cat, opt }
    for (const cat of config) for (const opt of cat.options) optionIndex.set(opt.id, { cat, opt })

    // invalid option ids
    for (const id of selectedSet) {
      if (!optionIndex.has(id)) throw ApiError.badRequest('An invalid charge option was selected.')
    }

    // per-category required + selection-type rules (only when validating)
    if (opts.validate) {
      const countByCat = {}
      for (const id of selectedSet) {
        const { cat } = optionIndex.get(id)
        countByCat[cat.id] = (countByCat[cat.id] || 0) + 1
      }
      for (const cat of config) {
        const n = countByCat[cat.id] || 0
        if (cat.isRequired && n === 0) throw ApiError.badRequest(`Please select an option for "${cat.name}".`)
        if (cat.selectionType === 'single' && n > 1) {
          throw ApiError.badRequest(`Only one option may be selected for "${cat.name}".`)
        }
      }
    }

    // total + snapshot (iterate config for stable ordering)
    let total = 0
    const selections = []
    for (const cat of config) {
      for (const opt of cat.options) {
        if (!selectedSet.has(opt.id)) continue
        const pr = opt.prices.find((p) => p.instituteTypeId === instituteTypeId)
        if (!pr) {
          throw ApiError.badRequest(`Pricing is not configured for "${opt.name}" (${cat.name}) for your institute type.`)
        }
        total += pr.price
        selections.push({ categoryId: cat.id, categoryName: cat.name, optionId: opt.id, optionName: opt.name, unitPrice: pr.price })
      }
    }

    return {
      instrumentServiceId: Number(instrumentServiceId),
      instituteTypeId,
      instituteType,
      hasChargeCategories: true,
      chargeCategories: shapeConfigForInstitute(config, instituteTypeId),
      selections,
      unitPrice: null,
      calculatedPrice: Number(total.toFixed(2)),
    }
  },
}

export default pricingService
