import crypto from 'node:crypto'
import { pool } from '../config/database.js'
import { applicationModel } from '../models/application.model.js'
import { paymentModel } from '../models/payment.model.js'
import { applicationStatusService } from './applicationStatus.service.js'
import { resultStorage } from './resultStorage.service.js'
import { instrumentModel } from '../models/instrument.model.js'
import { pricingService } from './pricing.service.js'
import { chargeCategoryModel } from '../models/chargeCategory.model.js'
import { jobOrderService } from './jobOrder.service.js'
import { parseListQuery, buildMeta } from '../utils/pagination.js'
import {
  fileUrl,
  removeFile,
  moveUploadToApplication,
  absolutePath,
} from '../utils/fileHelper.js'
import { documentService } from './document.service.js'
import { notificationService } from './notification.service.js'
import { adminApplicationModel } from '../models/adminApplication.model.js'
import logger from '../utils/logger.js'
import ApiError from '../utils/ApiError.js'
import {
  APP_STATUSES,
  PAYMENT_STATUSES,
  RESULT_STATUS,
} from '../utils/constants.js'

const FILE_TYPES = ['image_upload', 'file_upload']

// Parse selected charge-option ids from a query string ("1,2,3"),
// a JSON array string, or an array.
// Returns a clean list of positive integers.
function parseChargeOptionIds(raw) {
  if (raw === undefined || raw === null || raw === '') return []

  let val = raw

  if (typeof raw === 'string') {
    const t = raw.trim()

    if (t.startsWith('[')) {
      try {
        val = JSON.parse(t)
      } catch {
        val = []
      }
    } else {
      val = t.split(',')
    }
  }

  if (!Array.isArray(val)) return []

  return val
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
}

const SORTABLE = [
  'id',
  'applied_at',
  'status',
  'charge_amount',
  'application_code',
]

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^[+]?[\d][\d\s-]{6,19}$/

// ---- helpers ---------------------------------------------------------------

function parseResponses(raw) {
  if (raw === undefined || raw === null || raw === '') return []

  let arr = raw

  if (typeof raw === 'string') {
    try {
      arr = JSON.parse(raw)
    } catch {
      throw ApiError.badRequest('responses must be valid JSON.')
    }
  }

  if (!Array.isArray(arr)) {
    throw ApiError.badRequest('responses must be an array.')
  }

  return arr
}

// Map dynamic job-order file fields (fieldname convention "file_<fieldId>")
// and the payment receipt from Multer's req.files.
function indexFiles(files = []) {
  const byField = {}
  let receipt = null

  for (const f of files) {
    if (f.fieldname === 'receipt') {
      receipt = f
    } else if (/^file_\d+$/.test(f.fieldname)) {
      byField[Number(f.fieldname.slice(5))] = f
    }
  }

  return { byField, receipt }
}

// Validate submitted responses against the template;
// returns descriptors to insert, or throws 422 with per-field details.
// Does not touch the filesystem.
function buildResponseDescriptors(
  fields,
  optionsByField,
  responsesMap,
  filesByField
) {
  const details = []
  const descriptors = []
  const fieldIds = new Set(fields.map((f) => f.id))

  for (const key of Object.keys(responsesMap)) {
    if (!fieldIds.has(Number(key))) {
      details.push({
        field: key,
        message: 'Unknown field.',
      })
    }
  }

  for (const f of fields) {
    const label = f.label

    if (FILE_TYPES.includes(f.field_type)) {
      const file = filesByField[f.id]

      if (f.is_required && !file) {
        details.push({
          field: `file_${f.id}`,
          message: `${label} is required.`,
        })
      }

      if (file) {
        descriptors.push({
          field: f,
          fileRef: file,
        })
      }

      continue
    }

    let value = responsesMap[f.id]

    const present =
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ''

    if (!present) {
      if (f.is_required) {
        details.push({
          field: String(f.id),
          message: `${label} is required.`,
        })
      }

      continue
    }

    const opts = optionsByField[f.id] || []

    const allowed = new Set(
      opts.flatMap((o) =>
        [o.option_label, o.option_value].filter(Boolean)
      )
    )

    switch (f.field_type) {
      case 'number':
        if (Number.isNaN(Number(value))) {
          details.push({
            field: String(f.id),
            message: `${label} must be a number.`,
          })
        }
        break

      case 'email':
        if (!EMAIL_RE.test(String(value))) {
          details.push({
            field: String(f.id),
            message: `${label} must be a valid email.`,
          })
        }
        break

      case 'phone':
        if (!PHONE_RE.test(String(value))) {
          details.push({
            field: String(f.id),
            message: `${label} must be a valid phone number.`,
          })
        }
        break

      case 'date':
        if (Number.isNaN(Date.parse(String(value)))) {
          details.push({
            field: String(f.id),
            message: `${label} must be a valid date.`,
          })
        }
        break

      case 'dropdown':
        if (!allowed.has(String(value))) {
          details.push({
            field: String(f.id),
            message: `${label} has an invalid selection.`,
          })
        }
        break

      case 'checkbox': {
        const selected = Array.isArray(value)
          ? value
          : String(value)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)

        if (!selected.every((s) => allowed.has(s))) {
          details.push({
            field: String(f.id),
            message: `${label} has an invalid selection.`,
          })
        }

        value = selected.join(', ')
        break
      }

      default:
        break
    }

    descriptors.push({
      field: f,
      value: Array.isArray(value)
        ? value.join(', ')
        : String(value),
    })
  }

  if (details.length) {
    throw ApiError.unprocessable(
      'Job order validation failed',
      details
    )
  }

  return descriptors
}

// ---- service ---------------------------------------------------------------

export const applicationService = {

  // A student pays for an application whose results are ready
  // (app_status = 'Results Ready', payment_status = 'Pending').
  //
  // IMPORTANT:
  // The payable amount is NEVER accepted from the student.
  // It is always taken from the frozen charge_amount stored
  // against the application when the application was submitted.
  async payForApplication(studentId, id, body, files = []) {
    const app = await applicationModel.findForStudent(id, studentId)

    if (!app) {
      throw ApiError.notFound('Application not found.')
    }

    // Guard against double submission / paying an already-verified application.
    // Checked BEFORE the stage gate so these return a precise 409 even once the
    // application has moved to 'Completed' after verification.
    const existingPayment = await paymentModel.getByApplication(id)
    if (existingPayment && existingPayment.status === 'Verified') {
      throw ApiError.conflict('Payment for this application has already been verified.')
    }
    if (existingPayment && existingPayment.status === 'Pending') {
      throw ApiError.conflict('A payment has already been submitted and is awaiting verification.')
    }
    // A previously 'Rejected' row is allowed to be re-declared below.

    // A payment may be DECLARED only once results are ready. It does NOT unlock
    // anything by itself — an admin must verify it first (Q-3).
    if (app.app_status !== 'Results Ready') {
      throw ApiError.badRequest(
        'This application is not awaiting payment.'
      )
    }

    const { receipt } = indexFiles(files)

    // -----------------------------------------------------------------------
    // IMPORTANT SECURITY RULE:
    //
    // Never use body.amount here.
    //
    // The student must NOT be able to modify the payable amount through
    // DevTools, Postman, or a manually crafted HTTP request.
    //
    // The authoritative amount is the frozen charge_amount stored in the
    // application record.
    // -----------------------------------------------------------------------

    const amount = Number(app.charge_amount)

    const paymentDate = body.paymentDate

    // Normalize the bank transaction / UTR reference.
    const utrNumber = String(body.utrNumber || '')
      .trim()
      .toUpperCase()

    // Validate the frozen application charge.
    if (!Number.isFinite(amount) || amount <= 0) {
      throw ApiError.badRequest(
        'Invalid application charge amount.'
      )
    }

    // Validate payment date.
    if (
      !paymentDate ||
      Number.isNaN(Date.parse(paymentDate))
    ) {
      throw ApiError.badRequest(
        'A valid payment date is required.'
      )
    }

    // -----------------------------------------------------------------------
    // UTR / bank transaction reference validation.
    //
    // Only alphanumeric characters are accepted.
    // Length is restricted to a reasonable transaction-reference range.
    //
    // The frontend also performs this validation, but backend validation
    // is mandatory because frontend validation can be bypassed.
    // -----------------------------------------------------------------------

    if (!/^[A-Z0-9]{8,30}$/.test(utrNumber)) {
      throw ApiError.badRequest(
        'Please enter a valid bank transaction / UTR reference.'
      )
    }

    // Receipt is mandatory.
    if (!receipt) {
      throw ApiError.badRequest(
        'Payment receipt is required.'
      )
    }

    // The same UTR may not be reused by a DIFFERENT application.
    if (await paymentModel.utrExists(utrNumber, id)) {
      throw ApiError.conflict(
        'This UTR number has already been used.'
      )
    }

    const conn = await pool.getConnection()
    const moved = []

    try {
      await conn.beginTransaction()

      const receiptPath = await moveUploadToApplication(
        receipt,
        app.application_code
      )

      if (receiptPath) {
        moved.push(receiptPath)
      }

      // ---------------------------------------------------------------------
      // amount comes from app.charge_amount, never from req.body.amount.
      // The declaration is stored as Pending; no result is unlocked here.
      // ---------------------------------------------------------------------
      const payload = {
        application_id: id,
        amount: amount,
        payment_date: paymentDate,
        utr_number: utrNumber,
        receipt_path: receiptPath,
      }
      if (existingPayment) {
        await paymentModel.resubmit(payload, conn)
      } else {
        await paymentModel.create(payload, conn)
      }

      // Coarse lifecycle: payment Pending (awaiting admin verification).
      // result_status stays Locked and app_status stays 'Results Ready'.
      await applicationStatusService.setPaymentStatus(id, 'Pending', conn)

      await conn.commit()
    } catch (err) {
      await conn.rollback()

      for (const rel of moved) {
        await removeFile(rel)
      }
      // A racing duplicate UTR insert surfaces as a clean 409, not a 500.
      if (err && err.code === 'ER_DUP_ENTRY') {
        throw ApiError.conflict('This UTR number has already been used.')
      }
      throw err
    } finally {
      conn.release()
    }

    return {
      id: Number(id),
      paymentStatus: 'Pending',
      resultUnlocked: false,
      message:
        'Payment submitted. Your results will be available once an administrator verifies the payment.',
    }
  },

  getPrice: (
    instrumentServiceId,
    studentId,
    selectedOptionIds
  ) =>
    pricingService.getForStudent(
      instrumentServiceId,
      studentId,
      parseChargeOptionIds(selectedOptionIds)
    ),

  getJobOrder: (instrumentServiceId) =>
    jobOrderService.getForm(instrumentServiceId),

  async submit(studentId, body, files = []) {
    const instrumentServiceId = Number(
      body.instrumentServiceId
    )

    if (!instrumentServiceId) {
      throw ApiError.badRequest(
        'instrumentServiceId is required.'
      )
    }

    const instrument =
      await instrumentModel.findById(instrumentServiceId)

    if (!instrument) {
      throw ApiError.notFound(
        'Instrument service not found.'
      )
    }

    if (instrument.availability !== 'Available') {
      throw ApiError.badRequest(
        'This instrument is not currently available for applications.'
      )
    }

    // Pricing is calculated authoritatively by the backend.
    // The calculated price is frozen into applications.charge_amount.
    const chargeOptionIds = parseChargeOptionIds(
      body.chargeOptionIds
    )

    const pricing =
      await pricingService.getForStudent(
        instrumentServiceId,
        studentId,
        chargeOptionIds,
        { validate: true }
      )

    // Payment NEVER occurs at submission.
    // Only job-order files + responses are handled here.
    const { byField } = indexFiles(files)

    // Job order responses.
    const {
      fields,
      optionsByField,
    } =
      await jobOrderService.loadForValidation(
        instrumentServiceId
      )

    const responsesMap = {}

    for (const r of parseResponses(body.responses)) {
      if (
        r &&
        r.fieldId !== undefined
      ) {
        responsesMap[Number(r.fieldId)] = r.value
      }
    }

    const descriptors =
      buildResponseDescriptors(
        fields,
        optionsByField,
        responsesMap,
        byField
      )

    // Transaction:
    // application -> code -> files -> responses -> usage
    const conn = await pool.getConnection()
    const movedPaths = []

    let applicationCode
    let applicationId

    try {
      await conn.beginTransaction()

      const tempCode =
        `T${Date.now().toString(36)}${crypto
          .randomBytes(3)
          .toString('hex')}`.slice(0, 20)

      applicationId =
        await applicationModel.createInitial(
          {
            application_code: tempCode,
            student_id: studentId,
            instrument_service_id:
              instrumentServiceId,

            // IMPORTANT:
            // Freeze the backend-calculated price into the application.
            charge_amount:
              pricing.calculatedPrice,
          },
          conn
        )

      applicationCode =
        `APP-${new Date().getUTCFullYear()}-${String(
          applicationId
        ).padStart(6, '0')}`

      await applicationModel.updateCode(
        applicationId,
        applicationCode,
        conn
      )

      // Historical snapshot of the chosen charge options.
      if (pricing.selections.length) {
        await chargeCategoryModel.insertSelections(
          applicationId,
          pricing.selections,
          conn
        )
      }

      for (const d of descriptors) {
        if (d.fileRef) {
          const rel =
            await moveUploadToApplication(
              d.fileRef,
              applicationCode
            )

          movedPaths.push(rel)

          await applicationModel.insertResponse(
            {
              application_id: applicationId,
              field_id: d.field.id,
              field_label: d.field.label,
              field_type: d.field.field_type,
              response_value: null,
              file_path: rel,
            },
            conn
          )
        } else {
          await applicationModel.insertResponse(
            {
              application_id: applicationId,
              field_id: d.field.id,
              field_label: d.field.label,
              field_type: d.field.field_type,
              response_value: d.value,
              file_path: null,
            },
            conn
          )
        }
      }

      // Initial state:
      // app_status = Submitted
      // payment_status = Not Requested
      // result_status = Not Uploaded
      await applicationStatusService.transition(
        applicationId,
        'Submitted',
        {
          fromStatus: null,
          reason: 'Application submitted',
          conn,
        }
      )

      await applicationModel.incrementInstrumentUsage(
        instrumentServiceId,
        conn
      )

      await conn.commit()
    } catch (err) {
      await conn.rollback()

      for (const rel of movedPaths) {
        await removeFile(rel)
      }

      throw err
    } finally {
      conn.release()
    }

    // Generate the Job Order PDF and email it to the assigned
    // Technical Staff.
    try {
      const fullApp =
        await adminApplicationModel.findById(
          applicationId
        )

      const staff =
        await instrumentModel.getAssignedStaff(
          instrumentServiceId
        )

      if (fullApp && staff?.email) {
        const jobOrderDoc =
          await documentService.ensurePdf(
            fullApp,
            'job_order_pdf'
          )

        await notificationService.applicationToStaff(
          staff,
          {
            applicationCode,
            instrumentName: instrument.name,
            studentName: fullApp.student_name,
          },
          [
            {
              filename:
                jobOrderDoc.original_name,
              path: absolutePath(
                jobOrderDoc.file_path
              ),
            },
          ]
        )
      }
    } catch (err) {
      logger.warn(
        `Technical Staff application email failed: ${err.message}`
      )
    }

    return {
      id: applicationId,
      applicationCode,
      chargeAmount:
        pricing.calculatedPrice,
      status: 'Submitted',
    }
  },

  async listForStudent(studentId, query) {
    const {
      page,
      limit,
      offset,
      sort,
      order,
      search,
    } = parseListQuery(query, {
      sortable: SORTABLE,
      defaultSort: 'applied_at',
    })

    const status =
      APP_STATUSES.includes(query.status)
        ? query.status
        : null

    const paymentStatus =
      PAYMENT_STATUSES.includes(
        query.paymentStatus
      )
        ? query.paymentStatus
        : null

    const filters = {
      studentId,
      search,
      status,
      paymentStatus,
    }

    const [rows, total] =
      await Promise.all([
        applicationModel.list({
          ...filters,
          sort,
          order,
          limit,
          offset,
        }),

        applicationModel.count(filters),
      ])

    return {
      data: rows.map((r) => ({
        id: r.id,

        applicationCode:
          r.application_code,

        instrument: {
          id: r.instrument_service_id,
          name: r.instrument_name,
          code: r.instrument_code,
        },

        chargeAmount:
          Number(r.charge_amount),

        status: r.app_status,

        statusReason:
          r.status_reason,

        paymentStatus:
          r.payment_status,

        resultStatus:
          r.result_status,

        // The Drive link is exposed in the list
        // ONLY when result_status = Available.
        result:
          r.result_status === 'Available'
            ? {
                available: true,
                driveLink:
                  r.result_drive_link ||
                  null,
              }
            : {
                available: false,
              },

        appliedAt: r.applied_at,
        completedAt: r.completed_at,
      })),

      meta: buildMeta(
        page,
        limit,
        total
      ),
    }
  },

  async getDetailForStudent(
    studentId,
    id
  ) {
    const app =
      await applicationModel.findForStudent(
        id,
        studentId
      )

    if (!app) {
      throw ApiError.notFound(
        'Application not found.'
      )
    }

    const [
      responses,
      payment,
      resultDocs,
      staff,
      chargeSelections,
      statusHistory,
    ] = await Promise.all([
      applicationModel.getResponses(id),

      paymentModel.getByApplication(id),

      applicationModel.getResultDocs(id),

      instrumentModel.getAssignedStaff(
        app.instrument_service_id
      ),

      chargeCategoryModel.getSelectionsByApplication(
        id
      ),

      applicationStatusService.history(
        id
      ),
    ])

    // The Google Drive result link is exposed ONLY
    // when result_status = Available.
    const resultAvailable =
      app.result_status === 'Available'

    const docBase =
      `/api/v1/applications/${id}/documents`

    return {
      id: app.id,

      applicationCode:
        app.application_code,

      instrument: {
        id: app.instrument_service_id,
        name: app.instrument_name,
        code: app.instrument_code,
      },

      // Frozen payable amount.
      chargeAmount:
        Number(app.charge_amount),

      chargeSelections,

      status:
        app.app_status,

      paymentStatus:
        app.payment_status,

      resultStatus:
        app.result_status,

      adminRemarks:
        app.admin_remarks,

      appliedAt:
        app.applied_at,

      completedAt:
        app.completed_at,

      jobOrderResponses:
        responses.map((r) => ({
          fieldId: r.field_id,
          label: r.field_label,
          fieldType: r.field_type,
          value: r.response_value,

          fileUrl: r.file_path
            ? `${docBase}/response_${r.id}/download`
            : null,
        })),

      payment:
        payment && {
          amount:
            Number(payment.amount),

          status:
            payment.status,

          rejectionReason:
            payment.rejection_reason,

          verifiedAt:
            payment.verified_at,

          paymentDate:
            payment.payment_date,

          utrNumber:
            payment.utr_number,

          receiptUrl:
            payment.receipt_path
              ? `${docBase}/payment_receipt/download`
              : null,

          remarks:
            payment.remarks,
        },

      // Workflow visibility for the dashboard.
      previousStatus:
        app.previous_status,

      statusReason:
        app.status_reason,

      statusUpdatedAt:
        app.status_updated_at,

      statusHistory,

      result: resultAvailable
        ? {
            available: true,

            // Google Drive link.
            driveLink:
              app.result_drive_link ||
              null,

            // Every uploaded result document (addressed by id — Q-7).
            documents:
              resultDocs.map((d) => ({
                docType: 'result_file',
                id: d.id,
                fileName:
                  d.original_name,
                downloadUrl:
                  `${docBase}/result/${d.id}/download`,
              })),

            hasDocuments:
              resultDocs.length > 0,
          }
        : {
            available: false,

            // Only surface pending-payment hint
            // once results have actually been uploaded.
            pendingReason:
              app.result_status === 'Uploaded' ||
              app.result_status === 'Locked'
                ? 'Your results have been uploaded. Please complete the payment to access them.'
                : null,
          },

      documents: [
        {
          docType: 'job_order_pdf',
          downloadUrl:
            `${docBase}/job_order_pdf/download`,
        },

        // Payment summary is available only
        // once a payment exists.
        ...(payment
          ? [
              {
                docType:
                  'payment_summary_pdf',
                downloadUrl:
                  `${docBase}/payment_summary_pdf/download`,
              },
            ]
          : []),
      ],

      technicalStaff: staff
        ? {
            id: staff.id,
            name: staff.name,
            designation:
              staff.designation,
            email: staff.email,
            officePhone:
              staff.office_phone,
            photoUrl:
              fileUrl(
                staff.photo_path
              ),
          }
        : null,
    }
  },
}

export default applicationService