import { peopleModel } from '../models/people.model.js'
import { parseListQuery, buildMeta } from '../utils/pagination.js'
import { fileUrl, removeFile } from '../utils/fileHelper.js'
import { relPathFor } from '../middleware/upload.js'
import ApiError from '../utils/ApiError.js'
import { PEOPLE_CATEGORIES } from '../utils/constants.js'

const SORTABLE = ['id', 'name', 'designation', 'display_order', 'created_at']
const HEAD = 'Head'

const shape = (row) => {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    designation: row.designation,
    category: row.category,
    email: row.email,
    officePhone: row.office_phone,
    photoUrl: fileUrl(row.photo_path),
    officeAddress: row.office_address,
    website: row.website,
    linkedInstrumentServiceId: row.linked_instrument_service_id,
    linkedInstrument: row.instrument_name
      ? { id: row.linked_instrument_service_id, name: row.instrument_name, code: row.instrument_code }
      : null,
    displayOrder: row.display_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

// Category rules: only Head keeps office address/website. People no longer link
// to an instrument here — instrument assignment lives on the instrument itself.
function categoryFields(category, body) {
  if (category === HEAD) {
    return { office_address: body.officeAddress ?? null, website: body.website ?? null, linked_instrument_service_id: null }
  }
  return { office_address: null, website: null, linked_instrument_service_id: null }
}

export const peopleService = {
  async list(query) {
    const { page, limit, offset, sort, order, search } = parseListQuery(query, {
      sortable: SORTABLE,
      defaultSort: 'display_order',
      defaultOrder: 'asc',
    })
    const category = PEOPLE_CATEGORIES.includes(query.category) ? query.category : null
    const [rows, total] = await Promise.all([
      peopleModel.list({ search, category, sort, order, limit, offset }),
      peopleModel.count({ search, category }),
    ])
    return { data: rows.map(shape), meta: buildMeta(page, limit, total) }
  },

  async get(id) {
    const row = await peopleModel.findById(id)
    if (!row) throw ApiError.notFound('Person not found.')
    return shape(row)
  },

  async create(body, file) {
    const extra = await categoryFields(body.category, body)
    const id = await peopleModel.create({
      name: body.name,
      designation: body.designation,
      category: body.category,
      email: body.email,
      office_phone: body.officePhone,
      photo_path: relPathFor('people', file),
      display_order: body.displayOrder ?? 0,
      ...extra,
    })
    return this.get(id)
  },

  async update(id, body, file) {
    const existing = await peopleModel.findById(id)
    if (!existing) throw ApiError.notFound('Person not found.')

    const category = body.category ?? existing.category
    // Effective values (camelCase) so omitted fields keep their current values.
    const effective = {
      officeAddress: body.officeAddress !== undefined ? body.officeAddress : existing.office_address,
      website: body.website !== undefined ? body.website : existing.website,
      linkedInstrumentServiceId:
        body.linkedInstrumentServiceId !== undefined
          ? body.linkedInstrumentServiceId
          : existing.linked_instrument_service_id,
    }
    const fields = { ...(await categoryFields(category, effective)) }
    if (body.name !== undefined) fields.name = body.name
    if (body.designation !== undefined) fields.designation = body.designation
    if (body.category !== undefined) fields.category = body.category
    if (body.email !== undefined) fields.email = body.email
    if (body.officePhone !== undefined) fields.office_phone = body.officePhone
    if (body.displayOrder !== undefined) fields.display_order = body.displayOrder
    if (file) fields.photo_path = relPathFor('people', file)

    await peopleModel.update(id, fields)
    if (file && existing.photo_path) await removeFile(existing.photo_path)
    return this.get(id)
  },

  async remove(id) {
    const ok = await peopleModel.softDelete(id)
    if (!ok) throw ApiError.notFound('Person not found.')
    return { id: Number(id) }
  },
}

export default peopleService
