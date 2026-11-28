import { galleryModel } from '../models/gallery.model.js'
import { parseListQuery, buildMeta } from '../utils/pagination.js'
import { toCamel } from '../utils/case.js'
import { fileUrl, removeFile } from '../utils/fileHelper.js'
import { relPathFor } from '../middleware/upload.js'
import ApiError from '../utils/ApiError.js'

const SORTABLE = ['id', 'title', 'display_order', 'created_at']

const shape = (row) => {
  if (!row) return null
  const dto = toCamel(row)
  dto.imageUrl = fileUrl(row.image_path)
  return dto
}

export const galleryService = {
  async list(query) {
    const { page, limit, offset, sort, order, search } = parseListQuery(query, {
      sortable: SORTABLE,
      defaultSort: 'display_order',
      defaultOrder: 'asc',
    })
    const [rows, total] = await Promise.all([
      galleryModel.list({ search, sort, order, limit, offset }),
      galleryModel.count({ search }),
    ])
    return { data: rows.map(shape), meta: buildMeta(page, limit, total) }
  },

  async get(id) {
    const row = await galleryModel.findById(id)
    if (!row) throw ApiError.notFound('Image not found.')
    return shape(row)
  },

  async create(body, file) {
    if (!file) throw ApiError.badRequest('An image file is required.')
    const id = await galleryModel.create({
      title: body.title,
      image_path: relPathFor('gallery', file),
      description: body.description,
      display_order: body.displayOrder,
    })
    return this.get(id)
  },

  async update(id, body, file) {
    const existing = await galleryModel.findById(id)
    if (!existing) throw ApiError.notFound('Image not found.')
    const fields = {}
    if (body.title !== undefined) fields.title = body.title
    if (body.description !== undefined) fields.description = body.description
    if (body.displayOrder !== undefined) fields.display_order = body.displayOrder
    if (file) fields.image_path = relPathFor('gallery', file)
    await galleryModel.update(id, fields)
    if (file && existing.image_path) await removeFile(existing.image_path)
    return this.get(id)
  },

  async remove(id) {
    const existing = await galleryModel.findById(id)
    if (!existing) throw ApiError.notFound('Image not found.')
    await galleryModel.remove(id)
    if (existing.image_path) await removeFile(existing.image_path)
    return { id: Number(id) }
  },
}

export default galleryService
