import { pool } from '../config/database.js'
import { UNAVAILABLE_STATUSES } from '../utils/constants.js'
import { applicationStatusService } from './applicationStatus.service.js'
import { notificationService } from './notification.service.js'
import ApiError from '../utils/ApiError.js'

// Instrument maintenance is a property of the Instrument entity. When an
// instrument is saved as Under Maintenance / Unavailable, this service:
//   1. persists resolution date + boundary + reason onto the instrument,
//   2. computes remaining days = resolution date − today (system date),
//   3. re-evaluates every ACTIVE application on the instrument:
//        remaining days <= boundary -> On Hold          (recoverable)
//        remaining days  > boundary -> Unable to Process (cannot be delivered)
//   4. records status history; the caller sends notifications after commit.
// Applications are never deleted.
export const instrumentAvailabilityService = {
  // Validate the maintenance inputs for a save (throws ApiError on failure).
  // Returns { isUnavailable, remainingDays, boundaryDays } for persistence.
  validateAndCompute({ availability, restorationDate, boundaryDays }) {
    const isUnavailable = UNAVAILABLE_STATUSES.includes(availability)
    if (availability !== 'Available' && !isUnavailable) {
      throw ApiError.badRequest('Invalid availability status.')
    }
    if (!isUnavailable) return { isUnavailable: false, remainingDays: null, boundaryDays: null }

    if (!restorationDate) throw ApiError.badRequest('An estimated resolution date is required for maintenance.')
    const resDate = new Date(restorationDate)
    if (Number.isNaN(resDate.getTime())) throw ApiError.badRequest('Estimated resolution date is invalid.')
    if (boundaryDays == null || boundaryDays === '' || Number.isNaN(Number(boundaryDays)) || Number(boundaryDays) < 0) {
      throw ApiError.badRequest('Application status boundary (days) is required and must be zero or more.')
    }
    const b = Number(boundaryDays)
    const today = new Date(); today.setHours(0, 0, 0, 0)
    resDate.setHours(0, 0, 0, 0)
    const remainingDays = Math.round((resDate - today) / 86400000)
    return { isUnavailable: true, remainingDays, boundaryDays: b }
  },

  // Persist maintenance fields on the instrument + auto-evaluate applications.
  // Runs INSIDE the caller's transaction (conn). Returns the affected apps so
  // the caller can email them after the commit.
  async applyMaintenance(instrumentId, body, conn, adminId = null) {
    const { availability, restorationDate, reason } = body
    const { isUnavailable, remainingDays, boundaryDays } = this.validateAndCompute(body)

    await conn.query(
      `UPDATE instrument_services
          SET availability = ?, unavailable_reason = ?, downtime_days = ?,
              restoration_date = ?, hold_boundary_days = ?, availability_remarks = ?
        WHERE id = ?`,
      [
        availability,
        isUnavailable ? (reason?.trim() || null) : null,
        isUnavailable ? remainingDays : null,
        isUnavailable ? restorationDate : null,
        isUnavailable ? boundaryDays : null,
        isUnavailable ? (reason?.trim() || null) : null,
        instrumentId,
      ]
    )

    if (!isUnavailable) return { affected: [], target: null, remainingDays: null }

    const target = remainingDays <= boundaryDays ? 'On Hold' : 'Unable to Process'
    const [apps] = await conn.query(
      `SELECT a.id, a.app_status, a.application_code, s.full_name AS student_name, s.email AS student_email
         FROM applications a JOIN students s ON s.id = a.student_id
        WHERE a.instrument_service_id = ? AND a.deleted_at IS NULL`,
      [instrumentId]
    )

    const affected = []
    const reasonText = target === 'On Hold'
      ? `Instrument under maintenance until ${restorationDate}. Expected back within the ${boundaryDays}-day waiting period.`
      : `Instrument unavailable until ${restorationDate}, which exceeds the ${boundaryDays}-day waiting limit.`

    for (const app of apps) {
      // Only ACTIVE applications are affected (completed/terminated are skipped).
      if (!applicationStatusService.isActive(app.app_status)) continue
      await applicationStatusService.transition(app.id, target, {
        reason: reasonText, changedBy: adminId, isAutomatic: true, fromStatus: app.app_status, conn,
      })
      affected.push({ ...app, target })
    }
    return { affected, target, remainingDays }
  },

  // Fire the notification emails for the affected applications (post-commit).
  async notifyAffected(affected, { restorationDate, reason }) {
    for (const app of affected) {
      const student = { name: app.student_name, email: app.student_email }
      if (app.target === 'On Hold') {
        await notificationService.applicationOnHold(student, { applicationCode: app.application_code, reason, restorationDate })
      } else {
        await notificationService.applicationUnableToProcess(student, { applicationCode: app.application_code, reason })
      }
    }
  },
}

export default instrumentAvailabilityService
