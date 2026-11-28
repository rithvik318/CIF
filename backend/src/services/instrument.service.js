import { pool } from '../config/database.js'
import { instrumentModel } from '../models/instrument.model.js'
import { peopleModel } from '../models/people.model.js'
import { chargeCategoryModel } from '../models/chargeCategory.model.js'
import { jobOrderService } from './jobOrder.service.js'
import { parseListQuery, buildMeta } from '../utils/pagination.js'
import { fileUrl, removeFile } from '../utils/fileHelper.js'
import { relPathFor } from '../middleware/upload.js'
import ApiError from '../utils/ApiError.js'
import { JOB_ORDER_FIELD_TYPES } from '../utils/constants.js'
import { instrumentAvailabilityService } from './instrumentAvailability.service.js'

const OPTION_FIELD_TYPES = ['dropdown', 'checkbox']

// Resolve/validate the assigned Technical Staff id (must be an existing Technical Staff member).
async function resolveStaffId(raw) {
  if (raw === undefined || raw === null || raw === '') return null
  const id = Number(raw)
  if (!id) return null
  const person = await peopleModel.findById(id)
  if (!person || person.category !== 'Technical Staff') {
    throw ApiError.badRequest('Assigned Technical Staff must be a valid Technical Staff member.')
  }
  return id
}

const SORTABLE = ['id', 'code', 'name', 'usage_counter', 'updated_at', 'created_at']

const shapeList = (row) => ({
  id: row.id,
  code: row.code,
  name: row.name,
  typeId: row.type_id,
  type: row.type_name,
  availability: row.availability,
  restorationDate: row.restoration_date,
  holdBoundaryDays: row.hold_boundary_days,
  unavailableReason: row.unavailable_reason,
  availabilityRemarks: row.availability_remarks,
  usageCounter: row.usage_counter,
  updatedAt: row.updated_at,
  primaryImageUrl: fileUrl(row.primary_image),
})

const shapeDetail = (row, images, specs, staff) => ({
  id: row.id,
  code: row.code,
  name: row.name,
  typeId: row.type_id,
  type: row.type_name,
  description: row.description,
  availability: row.availability,
  restorationDate: row.restoration_date,
  holdBoundaryDays: row.hold_boundary_days,
  unavailableReason: row.unavailable_reason,
  availabilityRemarks: row.availability_remarks,
  usageCounter: row.usage_counter,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  images: images.map((i) => ({ id: i.id, url: fileUrl(i.image_path), displayOrder: i.display_order })),
  specifications: specs.map((s) => ({ id: s.id, key: s.spec_key, value: s.spec_value, displayOrder: s.display_order })),
  technicalStaffId: row.incharge_person_id,
  technicalStaff: staff
    ? {
        id: staff.id,
        name: staff.name,
        designation: staff.designation,
        email: staff.email,
        officePhone: staff.office_phone,
        photoUrl: fileUrl(staff.photo_path),
      }
    : null,
})

// Specifications may arrive as a JSON string (multipart) or an array.
function parseSpecs(raw) {
  if (raw === undefined) return undefined
  let arr = raw
  if (typeof raw === 'string') {
    try {
      arr = JSON.parse(raw)
    } catch {
      throw ApiError.badRequest('specifications must be valid JSON.')
    }
  }
  if (!Array.isArray(arr)) throw ApiError.badRequest('specifications must be an array.')
  return arr
    .filter((s) => s && s.key)
    .map((s) => ({ key: String(s.key).slice(0, 150), value: String(s.value ?? '').slice(0, 255) }))
}

// Pricing per institute type: [{ instituteTypeId, price }]. JSON string or array.
function parsePrices(raw) {
  if (raw === undefined) return undefined
  let arr = raw
  if (typeof raw === 'string') {
    try {
      arr = JSON.parse(raw)
    } catch {
      throw ApiError.badRequest('prices must be valid JSON.')
    }
  }
  if (!Array.isArray(arr)) throw ApiError.badRequest('prices must be an array.')
  return arr.map((p) => {
    const instituteTypeId = Number(p.instituteTypeId)
    const price = Number(p.price)
    if (!instituteTypeId || Number.isNaN(price) || price < 0) {
      throw ApiError.badRequest('Each price needs a valid instituteTypeId and a non-negative price.')
    }
    return { instituteTypeId, price }
  })
}

// Job order builder: { title?, fields: [{ label, fieldType, required?, options? }] }.
function parseJobOrder(raw) {
  if (raw === undefined) return undefined
  let obj = raw
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw)
    } catch {
      throw ApiError.badRequest('jobOrder must be valid JSON.')
    }
  }
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.fields)) {
    throw ApiError.badRequest('jobOrder must be an object with a fields array.')
  }
  const fields = obj.fields.map((f) => {
    if (!f || !f.label) throw ApiError.badRequest('Each job order field needs a label.')
    if (!JOB_ORDER_FIELD_TYPES.includes(f.fieldType)) throw ApiError.badRequest(`Invalid field type: ${f.fieldType}`)
    let options = []
    if (OPTION_FIELD_TYPES.includes(f.fieldType)) {
      if (!Array.isArray(f.options) || f.options.length === 0) throw ApiError.badRequest(`Field "${f.label}" requires options.`)
      options = f.options.map((o) => ({
        label: String(o.label ?? o.value ?? '').slice(0, 150),
        value: o.value == null ? null : String(o.value).slice(0, 150),
      }))
      if (options.some((o) => !o.label)) throw ApiError.badRequest(`Field "${f.label}" has an option without a label.`)
    }
    return { label: String(f.label).slice(0, 200), fieldType: f.fieldType, required: !!f.required, options }
  })
  return { title: obj.title ? String(obj.title).slice(0, 150) : null, fields }
}

// Persist pricing + job-order template within an open transaction.

// ---- Charge categories (optional configurable pricing) ----
function parseChargeCategories(raw) {
  if (raw === undefined) return undefined
  if (raw === null || raw === '') return []
  let val = raw
  if (typeof raw === 'string') {
    try { val = JSON.parse(raw) } catch { throw ApiError.badRequest('Invalid chargeCategories payload.') }
  }
  if (!Array.isArray(val)) throw ApiError.badRequest('chargeCategories must be an array.')
  return val
}

function validateChargeCategories(cats) {
  const catNames = new Set()
  for (const cat of cats) {
    const name = (cat.name || '').trim()
    if (!name) throw ApiError.badRequest('Each charge category needs a name.')
    if (catNames.has(name.toLowerCase())) throw ApiError.badRequest(`Duplicate charge category name: "${name}".`)
    catNames.add(name.toLowerCase())
    if (cat.selectionType && !['single', 'multiple'].includes(cat.selectionType)) {
      throw ApiError.badRequest(`Invalid selection type for "${name}".`)
    }
    const options = Array.isArray(cat.options) ? cat.options : []
    if (options.length === 0) throw ApiError.badRequest(`Charge category "${name}" must have at least one option.`)
    const optNames = new Set()
    for (const opt of options) {
      const on = (opt.name || '').trim()
      if (!on) throw ApiError.badRequest(`An option in "${name}" is missing a name.`)
      if (optNames.has(on.toLowerCase())) throw ApiError.badRequest(`Duplicate option "${on}" in "${name}".`)
      optNames.add(on.toLowerCase())
    }
  }
  return cats
}

async function persistPricing(instrumentId, prices, conn) {
  if (!prices) return
  for (const p of prices) {
    if (!(await instrumentModel.instituteTypeExists(p.instituteTypeId))) {
      throw ApiError.badRequest(`Invalid institute type: ${p.instituteTypeId}`)
    }
    await instrumentModel.upsertPrice({ instrument_service_id: instrumentId, institute_type_id: p.instituteTypeId, price: p.price }, conn)
  }
}

async function persistJobOrder(instrumentId, jobOrder, conn) {
  if (!jobOrder) return
  const templateId = await instrumentModel.upsertTemplate(instrumentId, jobOrder.title, conn)
  await instrumentModel.clearTemplateFields(templateId, conn)
  for (let i = 0; i < jobOrder.fields.length; i++) {
    const f = jobOrder.fields[i]
    const fieldId = await instrumentModel.insertField(
      { template_id: templateId, label: f.label, field_type: f.fieldType, is_required: f.required, display_order: i },
      conn
    )
    for (let j = 0; j < f.options.length; j++) {
      await instrumentModel.insertOption({ field_id: fieldId, option_label: f.options[j].label, option_value: f.options[j].value, display_order: j }, conn)
    }
  }
}

export const instrumentService = {
  async list(query) {
    const { page, limit, offset, sort, order, search } = parseListQuery(query, {
      sortable: SORTABLE,
      defaultSort: 'name',
      defaultOrder: 'asc',
    })
    const filters = {
      search,
      typeId: query.typeId ? Number(query.typeId) : null,
      availability: query.availability || null,
    }
    const [rows, total] = await Promise.all([
      instrumentModel.list({ ...filters, sort, order, limit, offset }),
      instrumentModel.count(filters),
    ])
    return { data: rows.map(shapeList), meta: buildMeta(page, limit, total) }
  },

  async get(id) {
    const row = await instrumentModel.findById(id)
    if (!row) throw ApiError.notFound('Instrument service not found.')
    const [images, specs, staff, priceMatrix, jobOrder, chargeCategories] = await Promise.all([
      instrumentModel.getImages(id),
      instrumentModel.getSpecifications(id),
      instrumentModel.getAssignedStaff(id),
      instrumentModel.getPriceMatrix(id),
      jobOrderService.getForm(id),
      chargeCategoryModel.getConfig(id),
    ])
    const dto = shapeDetail(row, images, specs, staff)
    dto.prices = priceMatrix.map((p) => ({
      instituteTypeId: p.institute_type_id,
      instituteType: p.institute_type,
      price: p.price == null ? null : Number(p.price),
    }))
    dto.jobOrder = jobOrder
    dto.chargeCategories = chargeCategories
    return dto
  },

  async create(body, files = []) {
    if (!(await instrumentModel.typeExists(Number(body.typeId)))) {
      throw ApiError.badRequest('Invalid instrument type.')
    }
    if (await instrumentModel.codeExists(body.code)) {
      throw ApiError.conflict('An instrument with this code already exists.')
    }
    const specs = parseSpecs(body.specifications) || []
    const prices = parsePrices(body.prices)
    const jobOrder = parseJobOrder(body.jobOrder)
    const technicalStaffId = await resolveStaffId(body.technicalStaffId)
    const chargeCategories = parseChargeCategories(body.chargeCategories)
    if (chargeCategories) validateChargeCategories(chargeCategories)

    // Validate maintenance inputs before opening the transaction.
    instrumentAvailabilityService.validateAndCompute({
      availability: body.availability, restorationDate: body.restorationDate, boundaryDays: body.boundaryDays,
    })

    const conn = await pool.getConnection()
    let id
    let maintenance = { affected: [] }
    try {
      await conn.beginTransaction()
      id = await instrumentModel.create(
        {
          code: body.code,
          name: body.name,
          type_id: Number(body.typeId),
          description: body.description,
          availability: body.availability,
          incharge_person_id: technicalStaffId,
        },
        conn
      )
      for (let i = 0; i < files.length; i++) {
        await instrumentModel.addImage(
          { instrument_service_id: id, image_path: relPathFor('instruments', files[i]), display_order: i },
          conn
        )
      }
      if (specs.length) await instrumentModel.replaceSpecifications(id, specs, conn)
      await persistPricing(id, prices, conn)
      await persistJobOrder(id, jobOrder, conn)
      if (chargeCategories) await chargeCategoryModel.replaceConfig(id, chargeCategories, conn)
      // Persist maintenance fields + auto-evaluate applications (none on a brand-new instrument).
      maintenance = await instrumentAvailabilityService.applyMaintenance(id, body, conn)
      await conn.commit()
    } catch (err) {
      await conn.rollback()
      // A code that belongs to a soft-deleted instrument still trips the DB
      // UNIQUE constraint; surface it as a clean 409 rather than a 500.
      if (err && err.code === 'ER_DUP_ENTRY') {
        throw ApiError.conflict('An instrument with this code already exists.')
      }
      throw err
    } finally {
      conn.release()
    }
    if (maintenance.affected.length) {
      await instrumentAvailabilityService.notifyAffected(maintenance.affected, { restorationDate: body.restorationDate, reason: body.reason })
    }
    return this.get(id)
  },

  async update(id, body, files = []) {
    const existing = await instrumentModel.findById(id)
    if (!existing) throw ApiError.notFound('Instrument service not found.')

    if (body.typeId !== undefined && !(await instrumentModel.typeExists(Number(body.typeId)))) {
      throw ApiError.badRequest('Invalid instrument type.')
    }
    if (body.code !== undefined && (await instrumentModel.codeExists(body.code, id))) {
      throw ApiError.conflict('An instrument with this code already exists.')
    }
    const specs = parseSpecs(body.specifications)
    const prices = parsePrices(body.prices)
    const jobOrder = parseJobOrder(body.jobOrder)
    const chargeCategories = parseChargeCategories(body.chargeCategories)
    if (chargeCategories) validateChargeCategories(chargeCategories)

    const fields = {}
    if (body.code !== undefined) fields.code = body.code
    if (body.name !== undefined) fields.name = body.name
    if (body.typeId !== undefined) fields.type_id = Number(body.typeId)
    if (body.description !== undefined) fields.description = body.description
    // availability + maintenance fields are owned by applyMaintenance (below).
    if (body.technicalStaffId !== undefined) fields.incharge_person_id = await resolveStaffId(body.technicalStaffId)

    // Validate maintenance inputs before opening the transaction.
    const runMaintenance = body.availability !== undefined
    if (runMaintenance) {
      instrumentAvailabilityService.validateAndCompute({
        availability: body.availability, restorationDate: body.restorationDate, boundaryDays: body.boundaryDays,
      })
    }

    const baseOrder = (await instrumentModel.getImages(id)).length
    const conn = await pool.getConnection()
    let maintenance = { affected: [] }
    try {
      await conn.beginTransaction()
      if (Object.keys(fields).length) await instrumentModel.update(id, fields, conn)
      if (specs !== undefined) await instrumentModel.replaceSpecifications(id, specs, conn)
      for (let i = 0; i < files.length; i++) {
        await instrumentModel.addImage(
          { instrument_service_id: id, image_path: relPathFor('instruments', files[i]), display_order: baseOrder + i },
          conn
        )
      }
      await persistPricing(id, prices, conn)
      await persistJobOrder(id, jobOrder, conn)
      if (chargeCategories !== undefined) await chargeCategoryModel.replaceConfig(id, chargeCategories, conn)
      // Persist maintenance fields on the instrument + auto-evaluate every active
      // application on it (On Hold / Unable to Process).
      if (runMaintenance) maintenance = await instrumentAvailabilityService.applyMaintenance(id, body, conn)
      await conn.commit()
    } catch (err) {
      await conn.rollback()
      // A code that belongs to a soft-deleted instrument still trips the DB
      // UNIQUE constraint; surface it as a clean 409 rather than a 500.
      if (err && err.code === 'ER_DUP_ENTRY') {
        throw ApiError.conflict('An instrument with this code already exists.')
      }
      throw err
    } finally {
      conn.release()
    }
    if (maintenance.affected.length) {
      await instrumentAvailabilityService.notifyAffected(maintenance.affected, { restorationDate: body.restorationDate, reason: body.reason })
    }
    return this.get(id)
  },

  async removeImage(id, imageId) {
    const img = await instrumentModel.getImageById(imageId, id)
    if (!img) throw ApiError.notFound('Image not found.')
    await instrumentModel.removeImage(imageId, id)
    await removeFile(img.image_path)
    return { id: Number(id), imageId: Number(imageId) }
  },

  async remove(id) {
    const ok = await instrumentModel.softDelete(id)
    if (!ok) throw ApiError.notFound('Instrument service not found.')
    return { id: Number(id) }
  },
}

export default instrumentService
