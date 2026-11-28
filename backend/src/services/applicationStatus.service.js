import { pool } from '../config/database.js'
import { APP_STATUS, APP_STATUS_ORDER, PAYMENT_STATUS, RESULT_STATUS } from '../utils/constants.js'
import { logger } from '../utils/logger.js'

// Single chokepoint for the application lifecycle. app_status, payment_status and
// result_status are INDEPENDENT columns; this service transitions app_status
// (recording audit history) and offers explicit setters for the other two.
export const applicationStatusService = {
  // Transition app_status; records previous_status + a history row every time.
  async transition(applicationId, toStatus, { reason = null, changedBy = null, isAutomatic = false, fromStatus = undefined, conn } = {}) {
    const runner = conn || pool
    let current = fromStatus
    if (current === undefined) {
      const [rows] = await runner.query('SELECT app_status FROM applications WHERE id = ?', [applicationId])
      current = rows[0]?.app_status ?? null
    }
    if (current === toStatus) return { changed: false, status: toStatus }

    await runner.query(
      `UPDATE applications
          SET previous_status = ?, app_status = ?, status_reason = ?, status_updated_at = NOW()
        WHERE id = ?`,
      [current, toStatus, reason, applicationId]
    )
    await runner.query(
      `INSERT INTO application_status_history (application_id, from_status, to_status, reason, changed_by, is_automatic)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [applicationId, current, toStatus, reason, changedBy, isAutomatic ? 1 : 0]
    )
    logger.info(`Application ${applicationId}: ${current} -> ${toStatus}${isAutomatic ? ' (auto)' : ''}`)
    return { changed: true, from: current, status: toStatus }
  },

  // Independent setters for the payment and result lifecycles.
  async setPaymentStatus(applicationId, paymentStatus, conn = pool) {
    await conn.query('UPDATE applications SET payment_status = ? WHERE id = ?', [paymentStatus, applicationId])
  },
  async setResultStatus(applicationId, resultStatus, conn = pool) {
    await conn.query('UPDATE applications SET result_status = ? WHERE id = ?', [resultStatus, applicationId])
  },

  async history(applicationId, conn = pool) {
    const [rows] = await conn.query(
      `SELECT from_status, to_status, reason, is_automatic, created_at
         FROM application_status_history WHERE application_id = ? ORDER BY id`,
      [applicationId]
    )
    return rows.map((r) => ({
      fromStatus: r.from_status,
      toStatus: r.to_status,
      reason: r.reason,
      isAutomatic: !!r.is_automatic,
      at: r.created_at,
    }))
  },

  // Active = still processable (not completed, not maintenance-terminated).
  // Used by the instrument-maintenance engine.
  isActive(appStatus) {
    return ![APP_STATUS.COMPLETED, APP_STATUS.UNABLE].includes(appStatus)
  },

  nextStatus(appStatus) {
    const i = APP_STATUS_ORDER.indexOf(appStatus)
    return i >= 0 && i < APP_STATUS_ORDER.length - 1 ? APP_STATUS_ORDER[i + 1] : null
  },
}

export default applicationStatusService
