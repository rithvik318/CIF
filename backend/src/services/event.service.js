import { eventModel } from '../models/event.model.js'
import { parseListQuery, buildMeta } from '../utils/pagination.js'
import { toCamel } from '../utils/case.js'
import { fileUrl, removeFile } from '../utils/fileHelper.js'
import { relPathFor } from '../middleware/upload.js'
import ApiError from '../utils/ApiError.js'

const SORTABLE = ['id', 'title', 'event_date', 'published_date', 'created_at']

const shape = (row) => {
  if (!row) return null
  const dto = toCamel(row)
  dto.imageUrl = fileUrl(row.image_path)
  return dto
}

export const eventService = {
  async list(query) {
    const { page, limit, offset, sort, order, search } = parseListQuery(query, {
      sortable: SORTABLE,
      defaultSort: 'event_date',
    })
    const filters = { search, eventType: query.eventType?.trim() || null }
    const [rows, total] = await Promise.all([
      eventModel.list({ ...filters, sort, order, limit, offset }),
      eventModel.count(filters),
    ])
    return { data: rows.map(shape), meta: buildMeta(page, limit, total) }
  },

  async get(id) {
    const row = await eventModel.findById(id)
    if (!row) throw ApiError.notFound('Event not found.')
    return shape(row)
  },

  async create(body, file) {
    const id = await eventModel.create({
      title: body.title,
      description: body.description,
      image_path: relPathFor('events', file),
      published_date: body.publishedDate,
      event_date: body.eventDate,
      location: body.location,
      event_type: body.eventType,
    })
    return this.get(id)
  },

  async update(id, body, file) {
    const existing = await eventModel.findById(id)
    if (!existing) throw ApiError.notFound('Event not found.')
    const fields = {}
    if (body.title !== undefined) fields.title = body.title
    if (body.description !== undefined) fields.description = body.description
    if (body.publishedDate !== undefined) fields.published_date = body.publishedDate
    if (body.eventDate !== undefined) fields.event_date = body.eventDate
    if (body.location !== undefined) fields.location = body.location
    if (body.eventType !== undefined) fields.event_type = body.eventType
    if (file) fields.image_path = relPathFor('events', file)
    await eventModel.update(id, fields)
    if (file && existing.image_path) await removeFile(existing.image_path)
    return this.get(id)
  },

  async remove(id) {
    const existing = await eventModel.findById(id)
    if (!existing) throw ApiError.notFound('Event not found.')
    await eventModel.remove(id)
    if (existing.image_path) await removeFile(existing.image_path)
    return { id: Number(id) }
  },
}

export default eventService
