import { suggestionModel } from '../models/suggestion.model.js'
import ApiError from '../utils/ApiError.js'

const MAX_TITLE = 150
const MAX_BODY = 2000

function shape(row) {
  // NOTE: intentionally no identity fields — anonymity boundary.
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export const suggestionService = {
  // Submitted by an authenticated student; stored anonymously.
  async submit(studentId, { title, body }) {
    const text = (body || '').trim()
    if (!text) throw ApiError.badRequest('Please enter your suggestion.')
    if (text.length > MAX_BODY) throw ApiError.badRequest(`Suggestions are limited to ${MAX_BODY} characters.`)
    const cleanTitle = (title || '').trim().slice(0, MAX_TITLE) || null

    if (await suggestionModel.recentDuplicate(studentId, text)) {
      throw ApiError.badRequest('You just submitted this suggestion. Please wait a moment before resubmitting.')
    }
    await suggestionModel.create({ studentId, title: cleanTitle, body: text })
    return { message: 'Thank you — your suggestion was submitted anonymously.' }
  },

  // ----- Admin -----
  async list(query = {}) {
    const status = ['Unread', 'Read', 'Resolved'].includes(query.status) ? query.status : undefined
    const rows = await suggestionModel.listForAdmin({ status })
    return rows.map(shape)
  },

  // Opening a suggestion auto-marks Unread -> Read.
  async view(id) {
    const row = await suggestionModel.findForAdmin(id)
    if (!row) throw ApiError.notFound('Suggestion not found.')
    if (row.status === 'Unread') {
      await suggestionModel.setStatus(id, 'Read')
      row.status = 'Read'
    }
    return shape(row)
  },

  async setStatus(id, status) {
    if (!['Read', 'Resolved'].includes(status)) throw ApiError.badRequest('Invalid status.')
    const row = await suggestionModel.findForAdmin(id)
    if (!row) throw ApiError.notFound('Suggestion not found.')
    await suggestionModel.setStatus(id, status)
    return { id: Number(id), status }
  },

  unreadCount: () => suggestionModel.unreadCount(),
}

export default suggestionService
