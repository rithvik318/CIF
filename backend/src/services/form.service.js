import { formModel } from '../models/form.model.js'
import { parseListQuery, buildMeta } from '../utils/pagination.js'
import { toCamel } from '../utils/case.js'
import { fileUrl, removeFile } from '../utils/fileHelper.js'
import { relPathFor } from '../middleware/upload.js'
import ApiError from '../utils/ApiError.js'

const SORTABLE = ['id', 'title', 'upload_date', 'created_at']

const shape = (row) => {
  if (!row) return null
  const dto = toCamel(row)
  dto.pdfUrl = fileUrl(row.pdf_path)
  return dto
}

export const formService = {
  async list(query) {
    const { page, limit, offset, sort, order, search } = parseListQuery(query, {
      sortable: SORTABLE,
      defaultSort: 'upload_date',
    })
    const [rows, total] = await Promise.all([
      formModel.list({ search, sort, order, limit, offset }),
      formModel.count({ search }),
    ])
    return { data: rows.map(shape), meta: buildMeta(page, limit, total) }
  },

  async get(id) {
    const row = await formModel.findById(id)
    if (!row) throw ApiError.notFound('Form not found.')
    return shape(row)
  },

  async create(body, file) {
    if (!file) throw ApiError.badRequest('A PDF file is required.')
    const id = await formModel.create({
      title: body.title,
      description: body.description,
      upload_date: body.uploadDate,
      pdf_path: relPathFor('forms', file),
    })
    return this.get(id)
  },

  async update(id, body, file) {
    const existing = await formModel.findById(id)
    if (!existing) throw ApiError.notFound('Form not found.')
    const fields = {}
    if (body.title !== undefined) fields.title = body.title
    if (body.description !== undefined) fields.description = body.description
    if (body.uploadDate !== undefined) fields.upload_date = body.uploadDate
    if (file) fields.pdf_path = relPathFor('forms', file)
    await formModel.update(id, fields)
    if (file && existing.pdf_path) await removeFile(existing.pdf_path)
    return this.get(id)
  },

  async remove(id) {
    const existing = await formModel.findById(id)
    if (!existing) throw ApiError.notFound('Form not found.')
    await formModel.remove(id)
    if (existing.pdf_path) await removeFile(existing.pdf_path)
    return { id: Number(id) }
  },
}

export default formService
