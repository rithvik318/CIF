import path from 'node:path'
import { pool } from '../config/database.js'
import { adminApplicationModel } from '../models/adminApplication.model.js'
import { applicationModel } from '../models/application.model.js'
import { paymentModel } from '../models/payment.model.js'
import { applicationDocumentModel } from '../models/applicationDocument.model.js'
import { pdfService } from './pdf.service.js'
import { chargeCategoryModel } from '../models/chargeCategory.model.js'
import { absolutePath, removeFile } from '../utils/fileHelper.js'
import ApiError from '../utils/ApiError.js'
import { ROLES } from '../utils/constants.js'

const PDF_TYPES = { job_order_pdf: 'generateJobOrder', payment_summary_pdf: 'generatePaymentSummary' }

// Assemble the data object the PDF templates need.
async function buildPdfData(app) {
  const [responses, payment, chargeSelections] = await Promise.all([
    applicationModel.getResponses(app.id),
    paymentModel.getByApplication(app.id),
    chargeCategoryModel.getSelectionsByApplication(app.id),
  ])
  return {
    applicationCode: app.application_code,
    appliedAt: app.applied_at,
    status: app.app_status,
    student: {
      name: app.student_name,
      email: app.student_email,
      phone: app.student_phone,
      institute: app.student_institute,
      department: app.student_department,
      instituteType: app.institute_type,
      academicCategory: app.academic_category,
    },
    instrument: { name: app.instrument_name, code: app.instrument_code, type: app.instrument_type },
    pricing: { chargeAmount: Number(app.charge_amount), instituteType: app.institute_type, chargeSelections },
    responses: responses.map((r) => ({ label: r.field_label, fieldType: r.field_type, value: r.response_value, hasFile: !!r.file_path })),
    payment: payment && {
      amount: Number(payment.amount),
      paymentDate: payment.payment_date,
      utrNumber: payment.utr_number,
    },
  }
}

function assertOwnership(app, requester) {
  if (!app) throw ApiError.notFound('Application not found.')
  if (requester.role === ROLES.STUDENT && app.student_id !== requester.id) {
    throw ApiError.forbidden('You can only access your own applications.')
  }
}

export const documentService = {
  // Get-or-create a generated PDF: created once, then preserved forever.
  async ensurePdf(app, docType) {
    const existing = await applicationDocumentModel.get(app.id, docType)
    if (existing) return existing

    const data = await buildPdfData(app)
    const gen = await pdfService[PDF_TYPES[docType]](data)
    try {
      await applicationDocumentModel.insert({
        application_id: app.id,
        doc_type: docType,
        file_path: gen.relPath,
        original_name: gen.originalName,
        mime_type: gen.mime,
        file_size: gen.size,
      })
    } catch (err) {
      // Lost a race: another request generated it. Drop our copy, use theirs.
      if (err && err.code === 'ER_DUP_ENTRY') {
        await removeFile(gen.relPath)
        return applicationDocumentModel.get(app.id, docType)
      }
      throw err
    }
    return applicationDocumentModel.get(app.id, docType)
  },

  async listForApplication(applicationId, requester) {
    const app = await adminApplicationModel.findById(applicationId)
    assertOwnership(app, requester)

    // The Job Order PDF exists from submission. A payment document is only
    // relevant once a payment has been made (deferred-payment workflow), so it
    // is not generated during submission.
    const jobOrder = await this.ensurePdf(app, 'job_order_pdf')
    const resultDocs = await applicationDocumentModel.listByPrefix(app.id, 'result_file')
    const payment = await paymentModel.getByApplication(app.id)

    const base = requester.role === ROLES.ADMIN
      ? `/api/v1/admin/applications/${app.id}/documents`
      : `/api/v1/applications/${app.id}/documents`

    const docs = [
      { docType: 'job_order_pdf', fileName: jobOrder.original_name, generatedAt: jobOrder.generated_at, downloadUrl: `${base}/job_order_pdf/download` },
    ]
    if (payment) {
      const paymentSummary = await this.ensurePdf(app, 'payment_summary_pdf')
      docs.push({ docType: 'payment_summary_pdf', fileName: paymentSummary.original_name, generatedAt: paymentSummary.generated_at, downloadUrl: `${base}/payment_summary_pdf/download` })
    }
    // Every uploaded result document. All share doc_type 'result_file' and are
    // addressed individually by document id (Q-7).
    for (const rd of resultDocs) {
      docs.push({ docType: 'result_file', id: rd.id, fileName: rd.original_name, generatedAt: rd.generated_at, downloadUrl: `${base}/result/${rd.id}/download` })
    }
    if (payment?.receipt_path) docs.push({ docType: 'payment_receipt', fileName: path.basename(payment.receipt_path), generatedAt: payment.created_at, downloadUrl: `${base}/payment_receipt/download` })
    return docs
  },

  // Resolve a downloadable file (enforces ownership) → absolute path + name.
  async resolveDownload({ applicationId, docType, requester }) {
    const app = await adminApplicationModel.findById(applicationId)
    assertOwnership(app, requester)

    let relPath
    let downloadName
    if (docType in PDF_TYPES) {
      const doc = await this.ensurePdf(app, docType)
      relPath = doc.file_path
      downloadName = doc.original_name
    } else if (docType === 'result_file' || /^result_file_\d+$/.test(docType)) {
      // Result documents are access-controlled: a student may download them only
      // once results are Available (i.e. after payment). Admins are exempt.
      if (requester.role !== ROLES.ADMIN && app.result_status !== 'Available') {
        throw ApiError.forbidden('Results are locked until payment is completed.')
      }
      const doc = await applicationDocumentModel.get(app.id, docType)
      if (!doc || !doc.file_path) throw ApiError.notFound('Result document is not available.')
      relPath = doc.file_path
      downloadName = doc.original_name || path.basename(doc.file_path)
    } else if (docType === 'payment_receipt') {
      const payment = await paymentModel.getByApplication(app.id)
      if (!payment?.receipt_path) throw ApiError.notFound('Payment receipt not found.')
      relPath = payment.receipt_path
      downloadName = path.basename(payment.receipt_path)
    } else if (/^response_\d+$/.test(docType)) {
      const rid = Number(docType.slice('response_'.length))
      const responses = await applicationModel.getResponses(app.id)
      const r = responses.find((x) => x.id === rid && x.file_path)
      if (!r) throw ApiError.notFound('Response file not found.')
      relPath = r.file_path
      downloadName = path.basename(r.file_path)
    } else {
      throw ApiError.badRequest('Unknown document type.')
    }
    return { absPath: absolutePath(relPath), downloadName }
  },

  // Resolve ONE result document by its id (Q-7 multi-result). Enforces the same
  // ownership + payment lock as the generic resolver.
  async resolveResultById({ applicationId, docId, requester }) {
    const app = await adminApplicationModel.findById(applicationId)
    assertOwnership(app, requester)
    if (requester.role !== ROLES.ADMIN && app.result_status !== 'Available') {
      throw ApiError.forbidden('Results are locked until payment is completed.')
    }
    const doc = await applicationDocumentModel.getById(docId, applicationId)
    if (!doc || doc.doc_type !== 'result_file' || !doc.file_path) {
      throw ApiError.notFound('Result document is not available.')
    }
    return { absPath: absolutePath(doc.file_path), downloadName: doc.original_name || path.basename(doc.file_path) }
  },
}

export default documentService
