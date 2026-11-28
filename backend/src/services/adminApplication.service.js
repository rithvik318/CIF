import { pool } from '../config/database.js'
import { adminApplicationModel } from '../models/adminApplication.model.js'
import { applicationModel } from '../models/application.model.js'
import { chargeCategoryModel } from '../models/chargeCategory.model.js'
import { suggestionModel } from '../models/suggestion.model.js'
import { applicationRemarkModel } from '../models/applicationRemark.model.js'
import { instrumentTypeService } from './instrumentType.service.js'
import { applicationStatusService } from './applicationStatus.service.js'
import { resultStorage } from './resultStorage.service.js'
import { paymentModel } from '../models/payment.model.js'
import { applicationDocumentModel } from '../models/applicationDocument.model.js'
import { documentService } from './document.service.js'
import { notificationService } from './notification.service.js'
import { parseListQuery, buildMeta } from '../utils/pagination.js'
import { moveUploadToApplication, removeFile, absolutePath } from '../utils/fileHelper.js'
import ApiError from '../utils/ApiError.js'
import { APP_STATUSES, PAYMENT_STATUSES, APP_STATUS, RESULT_STATUS, PAYMENT_STATUS, ROLES } from '../utils/constants.js'

const SORTABLE = ['id', 'applied_at', 'status', 'charge_amount', 'application_code']
const ADMIN = { role: ROLES.ADMIN }

export const adminApplicationService = {
  async list(query) {
    const { page, limit, offset, sort, order, search } = parseListQuery(query, {
      sortable: SORTABLE,
      defaultSort: 'applied_at',
    })
    const f = {
      search,
      status: APP_STATUSES.includes(query.status) ? query.status : null,
      paymentStatus: PAYMENT_STATUSES.includes(query.paymentStatus) ? query.paymentStatus : null,
      instrumentId: query.instrumentId ? Number(query.instrumentId) : null,
      instituteTypeId: query.instituteTypeId ? Number(query.instituteTypeId) : null,
      studentId: query.studentId ? Number(query.studentId) : null,
      dateFrom: query.dateFrom || null,
      dateTo: query.dateTo || null,
      sort,
      order,
      limit,
      offset,
    }
    const [rows, total] = await Promise.all([adminApplicationModel.list(f), adminApplicationModel.count(f)])
    return {
      data: rows.map((r) => ({
        id: r.id,
        applicationCode: r.application_code,
        student: { id: r.student_id, name: r.student_name, email: r.student_email },
        instituteType: r.institute_type,
        instrument: { id: r.instrument_service_id, name: r.instrument_name, code: r.instrument_code },
        chargeAmount: Number(r.charge_amount),
        status: r.app_status,
        paymentStatus: r.payment_status,
        paymentAmount: r.payment_amount == null ? null : Number(r.payment_amount),
        appliedAt: r.applied_at,
        completedAt: r.completed_at,
      })),
      meta: buildMeta(page, limit, total),
    }
  },

  async detail(id) {
    const app = await adminApplicationModel.findById(id)
    if (!app) throw ApiError.notFound('Application not found.')

    const [responses, payment, documents, chargeSelections] = await Promise.all([
      applicationModel.getResponses(id),
      paymentModel.getByApplication(id),
      documentService.listForApplication(id, ADMIN),
      chargeCategoryModel.getSelectionsByApplication(id),
    ])
    const base = `/api/v1/admin/applications/${id}/documents`

    return {
      id: app.id,
      applicationCode: app.application_code,
      status: app.app_status,
      paymentStatus: app.payment_status,
      resultStatus: app.result_status,
      statusReason: app.status_reason,
      previousStatus: app.previous_status,
      resultDriveLink: app.result_drive_link || null,
      adminRemarks: app.admin_remarks,
      appliedAt: app.applied_at,
      completedAt: app.completed_at,
      student: {
        id: app.student_id,
        name: app.student_name,
        email: app.student_email,
        phone: app.student_phone,
        institute: app.student_institute,
        department: app.student_department,
        instituteType: app.institute_type,
        academicCategory: app.academic_category,
      },
      instrument: {
        id: app.instrument_service_id,
        name: app.instrument_name,
        code: app.instrument_code,
        type: app.instrument_type,
        availability: app.instrument_availability,
      },
      pricing: { chargeAmount: Number(app.charge_amount), instituteType: app.institute_type, chargeSelections },
      jobOrderResponses: responses.map((r) => ({
        id: r.id,
        fieldId: r.field_id,
        label: r.field_label,
        fieldType: r.field_type,
        value: r.response_value,
        downloadUrl: r.file_path ? `${base}/response_${r.id}/download` : null,
      })),
      payment: payment && {
        amount: Number(payment.amount),
        status: payment.status,
        verifiedAt: payment.verified_at,
        rejectionReason: payment.rejection_reason,
        paymentDate: payment.payment_date,
        utrNumber: payment.utr_number,
        remarks: payment.remarks,
        receiptDownloadUrl: payment.receipt_path ? `${base}/payment_receipt/download` : null,
      },
      documents,
    }
  },

  async updateStatus(id, body, adminId) {
    const app = await adminApplicationModel.findById(id)
    if (!app) throw ApiError.notFound('Application not found.')

    const status = body.status
    // Admins may only advance the operational stages up to Testing Completed.
    // 'Results Ready' is reached via result upload; 'Completed' via payment;
    // 'On Hold'/'Unable to Process' via the maintenance engine.
    const ADMIN_SETTABLE = ['Sample Received', 'Testing Started', 'Testing Completed']
    if (!ADMIN_SETTABLE.includes(status)) {
      throw ApiError.unprocessable('Invalid status.', [{ field: 'status', message: `status must be one of: ${ADMIN_SETTABLE.join(', ')}` }])
    }

    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      await applicationStatusService.transition(id, status, {
        reason: body.adminRemarks || null,
        changedBy: adminId,
        fromStatus: app.app_status,
        conn,
      })
      if (body.adminRemarks !== undefined) {
        await adminApplicationModel.updateStatus(id, { status, completed_at: null, admin_remarks: body.adminRemarks }, conn)
      }
      await conn.commit()
    } catch (err) {
      await conn.rollback()
      throw err
    } finally {
      conn.release()
    }

    return { id: Number(id), status }
  },

  async uploadResult(id, files, adminId, body = {}) {
    const app = await adminApplicationModel.findById(id)
    if (!app) throw ApiError.notFound('Application not found.')

    const driveLink = (body.driveLink || '').trim()
    const list = Array.isArray(files) ? files.filter(Boolean) : files ? [files] : []
    // The workflow requires a Google Drive Result Link. Files remain optional
    // (kept via the pluggable provider) but the link is the primary result.
    if (!driveLink && list.length === 0) {
      throw ApiError.badRequest('Provide a Google Drive result link and/or upload at least one result document.')
    }
    if (driveLink && !/^https?:\/\//i.test(driveLink)) {
      throw ApiError.badRequest('Please enter a valid Google Drive link (starting with http).')
    }
    // Results can only be uploaded once testing is complete, and never for a
    // maintenance-terminated application.
    if (['On Hold', 'Unable to Process'].includes(app.app_status)) {
      throw ApiError.badRequest('Results cannot be uploaded while the application is on hold or unable to be processed.')
    }

    // Q-8: if payment is already verified/completed, adding another result must
    // NOT downgrade the application. Otherwise this is the first result upload,
    // which requests payment.
    const alreadyPaid = app.payment_status === PAYMENT_STATUS.COMPLETED

    // Copy files through the provider (outside the DB txn). Track the written
    // paths so a DB rollback can remove them — a transaction cannot roll back a
    // filesystem copy (Q-7).
    let folderRef = app.result_folder_ref || null
    let uploaded = []
    if (list.length > 0) {
      try {
        folderRef = folderRef || (await resultStorage.ensureFolder(app.application_code))
        uploaded = await resultStorage.uploadFiles(folderRef, list)
      } catch (err) {
        throw ApiError.badRequest(`Result upload to storage failed: ${err.message}`)
      }
    }
    const copiedRel = uploaded.map((u) => u?.relPath).filter(Boolean)

    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      // Q-7: one row per file, ALL with doc_type = 'result_file'. Multiple rows
      // coexist; each is retrieved individually by its document id.
      for (let i = 0; i < list.length; i++) {
        const f = list[i]
        await applicationDocumentModel.insert({
          application_id: id,
          doc_type: 'result_file',
          file_path: uploaded[i]?.relPath ?? null,
          original_name: f.originalname,
          mime_type: f.mimetype,
          file_size: f.size,
        }, conn)
      }

      await conn.query(
        'UPDATE applications SET result_folder_ref = ?, result_drive_link = ? WHERE id = ?',
        [folderRef, driveLink || app.result_drive_link || null, id]
      )

      if (alreadyPaid) {
        // Keep the verified/paid state; results remain Available for the student.
        await applicationStatusService.setResultStatus(id, RESULT_STATUS.AVAILABLE, conn)
      } else {
        // First result: lock it and request payment.
        await applicationStatusService.setResultStatus(id, RESULT_STATUS.LOCKED, conn)
        await applicationStatusService.setPaymentStatus(id, PAYMENT_STATUS.PENDING, conn)
        await applicationStatusService.transition(id, APP_STATUS.RESULTS_READY, {
          reason: 'Results uploaded; payment requested', changedBy: adminId, fromStatus: app.app_status, conn,
        })
      }
      await conn.commit()
    } catch (err) {
      await conn.rollback()
      // Remove files copied to results-store since the DB row did not persist.
      for (const rel of copiedRel) await removeFile(rel)
      throw err
    } finally {
      conn.release()
    }

    if (!alreadyPaid) {
      const student = { name: app.student_name, email: app.student_email }
      // "Results Uploaded – Payment Required" email — never contains the Drive link.
      await notificationService.resultsReadyPayment(student, { applicationCode: app.application_code })
      return { id: Number(id), status: APP_STATUS.RESULTS_READY, paymentStatus: PAYMENT_STATUS.PENDING, resultStatus: RESULT_STATUS.LOCKED, resultsAdded: list.length }
    }
    return { id: Number(id), status: app.app_status, paymentStatus: app.payment_status, resultStatus: RESULT_STATUS.AVAILABLE, resultsAdded: list.length }
  },

  // Q-3: admin verifies a declared payment -> unlock results and complete.
  async verifyPayment(id, adminId) {
    const app = await adminApplicationModel.findById(id)
    if (!app) throw ApiError.notFound('Application not found.')
    const payment = await paymentModel.getByApplication(id)
    if (!payment || payment.status !== 'Pending') {
      throw ApiError.badRequest('No payment is awaiting verification for this application.')
    }
    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      await paymentModel.setVerification(id, { status: 'Verified', adminId }, conn)
      await applicationStatusService.setPaymentStatus(id, PAYMENT_STATUS.COMPLETED, conn)
      await applicationStatusService.setResultStatus(id, RESULT_STATUS.AVAILABLE, conn)
      await applicationStatusService.transition(id, APP_STATUS.COMPLETED, {
        reason: 'Payment verified by admin; results unlocked', changedBy: adminId, fromStatus: app.app_status, conn,
      })
      await conn.query('UPDATE applications SET completed_at = NOW() WHERE id = ?', [id])
      await conn.commit()
    } catch (err) {
      await conn.rollback()
      throw err
    } finally {
      conn.release()
    }
    return { id: Number(id), paymentStatus: PAYMENT_STATUS.COMPLETED, resultStatus: RESULT_STATUS.AVAILABLE, status: APP_STATUS.COMPLETED }
  },

  // Q-3: admin rejects a declared payment -> results stay locked, submission
  // information is preserved, and the student may re-declare.
  async rejectPayment(id, adminId, reason) {
    const app = await adminApplicationModel.findById(id)
    if (!app) throw ApiError.notFound('Application not found.')
    const payment = await paymentModel.getByApplication(id)
    if (!payment || payment.status !== 'Pending') {
      throw ApiError.badRequest('No payment is awaiting verification for this application.')
    }
    const clean = (reason || '').trim()
    if (!clean) throw ApiError.badRequest('A rejection reason is required.')
    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      await paymentModel.setVerification(id, { status: 'Rejected', adminId, reason: clean }, conn)
      // Coarse state 'Rejected'; result stays Locked and app stays Results Ready
      // so the student can submit a corrected payment.
      await applicationStatusService.setPaymentStatus(id, PAYMENT_STATUS.REJECTED, conn)
      await conn.query('UPDATE applications SET status_reason = ? WHERE id = ?', [`Payment rejected: ${clean}`, id])
      await conn.commit()
    } catch (err) {
      await conn.rollback()
      throw err
    } finally {
      conn.release()
    }
    return { id: Number(id), paymentStatus: PAYMENT_STATUS.REJECTED, resultStatus: app.result_status, rejectionReason: clean }
  },

  async dashboardStats() {
    const [statusRows, payRows, revenue, mostUsed, recent, availabilityRows, unreadSuggestions, recentSuggestions, recentRemarks, instrumentTypes, pendingPayments] = await Promise.all([
      adminApplicationModel.statusCounts(),
      adminApplicationModel.paymentStatusCounts(),
      adminApplicationModel.revenue(),
      adminApplicationModel.mostUsedInstruments(5),
      adminApplicationModel.recentApplications(5),
      adminApplicationModel.instrumentAvailabilityCounts(),
      suggestionModel.unreadCount(),
      suggestionModel.recent(5),
      applicationRemarkModel.recentActivity(5),
      instrumentTypeService.list(),
      adminApplicationModel.pendingPaymentCount(),
    ])
    const availMap = Object.fromEntries((availabilityRows || []).map((r) => [r.availability, r.count]))
    const statusMap = Object.fromEntries(statusRows.map((r) => [r.status, r.count]))
    const payMap = Object.fromEntries(payRows.map((r) => [r.payment_status, r.count]))

    return {
      applications: {
        total: statusRows.reduce((s, r) => s + r.count, 0),
        completed: statusMap.Completed || 0,
        inProgress: (statusMap.Submitted || 0) + (statusMap['Sample Received'] || 0) +
          (statusMap['Testing Started'] || 0) + (statusMap['Testing Completed'] || 0),
      },
      // Application-status queues (the single app_status lifecycle).
      workflow: {
        submitted: statusMap.Submitted || 0,
        sampleReceived: statusMap['Sample Received'] || 0,
        testingStarted: statusMap['Testing Started'] || 0,
        testingCompleted: statusMap['Testing Completed'] || 0,
        pendingTesting: (statusMap['Sample Received'] || 0) + (statusMap['Testing Started'] || 0),
        resultsReady: statusMap['Results Ready'] || 0,
        completed: statusMap.Completed || 0,
        onHold: statusMap['On Hold'] || 0,
        unableToProcess: statusMap['Unable to Process'] || 0,
        // Independent payment lifecycle.
        paymentPending: payMap.Pending || 0,
        paymentCompleted: payMap.Completed || 0,
      },
      instruments: {
        available: availMap.Available || 0,
        underMaintenance: availMap['Under Maintenance'] || 0,
        temporarilyUnavailable: availMap['Temporarily Unavailable'] || 0,
        permanentlyUnavailable: availMap['Permanently Unavailable'] || 0,
        unavailableTotal:
          (availMap['Under Maintenance'] || 0) + (availMap['Temporarily Unavailable'] || 0) +
          (availMap['Permanently Unavailable'] || 0) + (availMap.Unavailable || 0),
      },
      // Phase 8 widgets
      suggestions: {
        unread: unreadSuggestions,
        recent: (recentSuggestions || []).map((r) => ({ id: r.id, title: r.title, body: r.body, status: r.app_status, createdAt: r.created_at })),
      },
      remarksActivity: (recentRemarks || []).map((r) => ({ id: r.id, applicationCode: r.application_code, body: r.body, createdAt: r.created_at })),
      instrumentTypes: (instrumentTypes || []).map((t) => ({ id: t.id, name: t.name, instrumentCount: t.instrumentCount })),
      payments: {
        notRequested: payMap['Not Requested'] || 0,
        pending: payMap.Pending || 0,
        rejected: payMap.Rejected || 0,
        completed: payMap.Completed || 0,
        // Declarations awaiting admin verification (distinct from verified revenue).
        awaitingVerification: pendingPayments,
      },
      revenue: {
        completed: Number(revenue.completed_revenue),
        // Verified-only; student declarations are NOT counted here.
        verifiedPayments: Number(revenue.verified_payments),
      },
      mostUsedInstruments: mostUsed.map((i) => ({ id: i.id, code: i.code, name: i.name, usageCounter: i.usage_counter })),
      recentApplications: recent.map((r) => ({
        id: r.id,
        applicationCode: r.application_code,
        status: r.app_status,
        appliedAt: r.applied_at,
        chargeAmount: Number(r.charge_amount),
        studentName: r.student_name,
        instrumentName: r.instrument_name,
      })),
    }
  },
}

export default adminApplicationService
