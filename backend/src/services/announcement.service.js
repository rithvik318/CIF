import { announcementModel } from '../models/announcement.model.js'
import { parseListQuery, buildMeta } from '../utils/pagination.js'
import { toCamel } from '../utils/case.js'
import { fileUrl, removeFile } from '../utils/fileHelper.js'
import { relPathFor } from '../middleware/upload.js'
import ApiError from '../utils/ApiError.js'

const SORTABLE = ['id', 'title', 'publication_date', 'expiry_date', 'created_at']

const shape = (row) => {
  if (!row) return null
  const dto = toCamel(row)
  dto.pdfUrl = fileUrl(row.pdf_path)
  return dto
}

export const announcementService = {
  async list(query, { activeOnly = true } = {}) {
    const { page, limit, offset, sort, order, search } = parseListQuery(query, {
      sortable: SORTABLE,
      defaultSort: 'publication_date',
    })
    const [rows, total] = await Promise.all([
      announcementModel.list({ search, activeOnly, sort, order, limit, offset }),
      announcementModel.count({ search, activeOnly }),
    ])
    return { data: rows.map(shape), meta: buildMeta(page, limit, total) }
  },

  async get(id) {
    const row = await announcementModel.findById(id)
    if (!row) throw ApiError.notFound('Announcement not found.')
    return shape(row)
  },

  async create(body, file) {
    const id = await announcementModel.create({
      title: body.title,
      description: body.description,
      publication_date: body.publicationDate,
      expiry_date: body.expiryDate,
      pdf_path: relPathFor('announcements', file),
    })
    return this.get(id)
  },

  async update(id, body, file) {
    const existing = await announcementModel.findById(id)
    if (!existing) throw ApiError.notFound('Announcement not found.')

    const fields = {}
    if (body.title !== undefined) fields.title = body.title
    if (body.description !== undefined) fields.description = body.description
    if (body.publicationDate !== undefined) fields.publication_date = body.publicationDate
    if (body.expiryDate !== undefined) fields.expiry_date = body.expiryDate
    if (file) fields.pdf_path = relPathFor('announcements', file)

    await announcementModel.update(id, fields)
    if (file && existing.pdf_path) await removeFile(existing.pdf_path)
    return this.get(id)
  },

  async remove(id) {
    const existing = await announcementModel.findById(id)
    if (!existing) throw ApiError.notFound('Announcement not found.')
    await announcementModel.remove(id)
    if (existing.pdf_path) await removeFile(existing.pdf_path)
    return { id: Number(id) }
  },
}

export default announcementService
