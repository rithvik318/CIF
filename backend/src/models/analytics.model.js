import { pool } from '../config/database.js'

// ---------------------------------------------------------------------------
// Analytics aggregation — read-only, server-side. Every query accepts the same
// filter object and returns compact aggregates (never raw rows), so the API
// stays fast and the frontend just renders.
//
// filter = { from, to, instrumentId, instrumentTypeId, instituteTypeId }
// A WHERE fragment + params are built once and reused across queries.
// Revenue is defined as VERIFIED payments (authoritative) with a fallback to
// charge_amount of Completed applications for legacy rows.
// ---------------------------------------------------------------------------

function buildWhere(filter = {}, alias = 'a') {
  const clauses = [`${alias}.deleted_at IS NULL`]
  const params = []
  if (filter.from) { clauses.push(`${alias}.applied_at >= ?`); params.push(filter.from) }
  if (filter.to) { clauses.push(`${alias}.applied_at < DATE_ADD(?, INTERVAL 1 DAY)`); params.push(filter.to) }
  if (filter.instrumentId) { clauses.push(`${alias}.instrument_service_id = ?`); params.push(filter.instrumentId) }
  if (filter.instituteTypeId) {
    clauses.push(
      `${alias}.student_id IN (SELECT id FROM students WHERE institute_type_id = ?)`
    )
    params.push(filter.instituteTypeId)
  }
  if (filter.instrumentTypeId) {
    clauses.push(`${alias}.instrument_service_id IN (SELECT id FROM instrument_services WHERE type_id = ?)`)
    params.push(filter.instrumentTypeId)
  }
  return { where: clauses.join(' AND '), params }
}

// GROUP BY expression for a time bucket.
function bucketExpr(granularity, col = 'a.applied_at') {
  switch (granularity) {
    case 'daily': return `DATE(${col})`
    case 'weekly': return `DATE_FORMAT(${col}, '%x-W%v')`
    case 'quarterly': return `CONCAT(YEAR(${col}), '-Q', QUARTER(${col}))`
    case 'yearly': return `DATE_FORMAT(${col}, '%Y')`
    case 'monthly':
    default: return `DATE_FORMAT(${col}, '%Y-%m')`
  }
}

export const analyticsModel = {
  // ---- Summary counts (status distribution + totals) ----
  async statusCounts(filter) {
    const { where, params } = buildWhere(filter)
    const [rows] = await pool.query(
      `SELECT app_status AS status, COUNT(*) AS count FROM applications a WHERE ${where} GROUP BY app_status`, params
    )
    return rows
  },

  // Independent payment-status distribution.
  async paymentStatusCounts(filter) {
    const { where, params } = buildWhere(filter)
    const [rows] = await pool.query(
      `SELECT payment_status, COUNT(*) AS count FROM applications a WHERE ${where} GROUP BY payment_status`, params
    )
    return rows
  },

  async totals(filter) {
    const { where, params } = buildWhere(filter)
    const [rowsAgg] = await pool.query(
      `SELECT
         COUNT(*) AS total_applications,
         COALESCE(AVG(CASE WHEN a.completed_at IS NOT NULL
                           THEN TIMESTAMPDIFF(HOUR, a.applied_at, a.completed_at) END), 0) AS avg_processing_hours
       FROM applications a WHERE ${where}`, params
    )
    const row = rowsAgg[0] || {}
    return row
  },

  // Verified-payment revenue within the filter window (joined to applications).
  async revenueTotal(filter) {
    const { where, params } = buildWhere(filter)
    const [rowsAgg] = await pool.query(
      `SELECT COALESCE(SUM(p.amount), 0) AS revenue
         FROM payments p
         JOIN applications a ON a.id = p.application_id
        WHERE a.payment_status = 'Completed' AND p.deleted_at IS NULL AND ${where}`, params
    )
    const row = rowsAgg[0] || {}
    return Number(row.revenue) || 0
  },

  // Average testing duration (Testing Started -> Testing Completed) from history.
  async avgTestingHours(filter) {
    const { where, params } = buildWhere(filter)
    const [rowsAgg] = await pool.query(
      `SELECT COALESCE(AVG(TIMESTAMPDIFF(HOUR, hs.created_at, hc.created_at)), 0) AS avg_hours
         FROM applications a
         JOIN application_status_history hs ON hs.application_id = a.id AND hs.to_status = 'Testing Started'
         JOIN application_status_history hc ON hc.application_id = a.id AND hc.to_status = 'Testing Completed'
        WHERE ${where}`, params
    )
    const row = rowsAgg[0] || {}
    return Number(row.avg_hours) || 0
  },

  // ---- Per-instrument utilization + revenue ----
  async perInstrument(filter) {
    const { where, params } = buildWhere(filter)
    const [rows] = await pool.query(
      `SELECT i.id, i.name, i.code, i.availability, i.type_id,
              COUNT(a.id) AS applications,
              COALESCE(SUM(CASE WHEN a.payment_status = 'Completed' THEN p.amount END), 0) AS revenue,
              MAX(a.applied_at) AS last_application,
              COALESCE(AVG(CASE WHEN a.completed_at IS NOT NULL
                           THEN TIMESTAMPDIFF(HOUR, a.applied_at, a.completed_at) END), 0) AS avg_processing_hours
         FROM instrument_services i
         LEFT JOIN applications a ON a.instrument_service_id = i.id AND ${where}
         LEFT JOIN payments p ON p.application_id = a.id AND p.deleted_at IS NULL
        WHERE i.deleted_at IS NULL
        GROUP BY i.id
        ORDER BY applications DESC, i.name ASC`, params
    )
    return rows
  },

  // ---- Time series (applications + verified revenue per bucket) ----
  async timeSeries(filter, granularity) {
    const { where, params } = buildWhere(filter)
    const bucket = bucketExpr(granularity)
    const [apps] = await pool.query(
      `SELECT ${bucket} AS bucket, COUNT(*) AS applications
         FROM applications a WHERE ${where} GROUP BY bucket ORDER BY bucket`, params
    )
    const [rev] = await pool.query(
      `SELECT ${bucket} AS bucket, COALESCE(SUM(p.amount), 0) AS revenue
         FROM applications a
         JOIN payments p ON p.application_id = a.id AND a.payment_status = 'Completed' AND p.deleted_at IS NULL
        WHERE ${where} GROUP BY bucket ORDER BY bucket`, params
    )
    return { apps, rev }
  },

  // Maintenance inputs: completed count + availability/restoration signals.
  async maintenanceInputs() {
    const [rows] = await pool.query(
      `SELECT i.id, i.name, i.availability, i.restoration_date, i.usage_counter,
              COUNT(CASE WHEN a.app_status = 'Completed' THEN 1 END) AS completed,
              MAX(a.completed_at) AS last_completed
         FROM instrument_services i
         LEFT JOIN applications a ON a.instrument_service_id = i.id AND a.deleted_at IS NULL
        WHERE i.deleted_at IS NULL
        GROUP BY i.id
        ORDER BY completed DESC`
    )
    return rows
  },
}

export default analyticsModel
