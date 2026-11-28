import { applicationRemarkModel } from '../models/applicationRemark.model.js'
import { adminApplicationModel } from '../models/adminApplication.model.js'
import { applicationModel } from '../models/application.model.js'
import { notificationService } from './notification.service.js'
import ApiError from '../utils/ApiError.js'

const MAX_BODY = 2000

function shape(r) {
  return {
    id: r.id,
    body: r.body,
    admin: r.admin_name || 'CIF Administrator',
    readAt: r.read_at,
    archived: !!r.archived,
    createdAt: r.created_at,
  }
}

export const applicationRemarkService = {
  // Admin adds a remark; the applicant is notified by email (content NOT included).
  async add(applicationId, adminId, body) {
    const app = await adminApplicationModel.findById(applicationId)
    if (!app) throw ApiError.notFound('Application not found.')
    const text = (body || '').trim()
    if (!text) throw ApiError.badRequest('Remark text is required.')
    if (text.length > MAX_BODY) throw ApiError.badRequest(`Remarks are limited to ${MAX_BODY} characters.`)

    await applicationRemarkModel.create({ applicationId, adminId, body: text })

    // Notify only — no confidential content in the email.
    await notificationService.remarkAdded(
      { name: app.student_name, email: app.student_email },
      { applicationCode: app.application_code }
    )
    return { applicationId: Number(applicationId), added: true }
  },

  // Admin view of an application's remarks (operational, non-archived).
  async listForAdmin(applicationId) {
    const rows = await applicationRemarkModel.listByApplication(applicationId, { includeArchived: false })
    return rows.map(shape)
  },

  // Student view — opening the remarks auto-marks them read.
  async listForStudent(studentId, applicationId) {
    const app = await applicationModel.findForStudent(applicationId, studentId)
    if (!app) throw ApiError.notFound('Application not found.')
    const rows = await applicationRemarkModel.listByApplication(applicationId, { includeArchived: false })
    await applicationRemarkModel.markReadForApplication(applicationId)
    return rows.map((r) => ({ ...shape(r), readAt: r.read_at || new Date() }))
  },

  unreadForStudent: (studentId) => applicationRemarkModel.unreadCountForStudent(studentId),
}

export default applicationRemarkService
