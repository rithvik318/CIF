import { analyticsModel } from '../models/analytics.model.js'

// Workflow status groupings for the summary cards.
// New lifecycle groupings (legacy statuses folded in for old rows).
const IN_PROGRESS = ['Sample Received', 'Testing Started', 'Testing Completed']
const RESULTS_READY = ['Results Ready']
const COMPLETED = ['Completed']

function sumStatuses(map, keys) {
  return keys.reduce((s, k) => s + (map[k] || 0), 0)
}

function pctChange(current, previous) {
  if (!previous) return current > 0 ? 100 : 0
  return Math.round(((current - previous) / previous) * 1000) / 10
}

// Derive the immediately-preceding window of equal length for trend deltas.
function previousWindow(filter) {
  if (!filter.from || !filter.to) return null
  const from = new Date(filter.from)
  const to = new Date(filter.to)
  const ms = to - from
  if (Number.isNaN(ms) || ms < 0) return null
  const prevTo = new Date(from.getTime() - 86400000)
  const prevFrom = new Date(prevTo.getTime() - ms)
  const fmt = (d) => d.toISOString().slice(0, 10)
  return { ...filter, from: fmt(prevFrom), to: fmt(prevTo) }
}

export const analyticsService = {
  async overview(rawFilter = {}) {
    const filter = normalizeFilter(rawFilter)
    const granularity = ['daily', 'weekly', 'monthly', 'quarterly', 'yearly'].includes(rawFilter.granularity)
      ? rawFilter.granularity : 'monthly'

    const [statusRows, payStatusRows, totals, revenue, avgTesting, perInstrument, series, maintenanceInputs] = await Promise.all([
      analyticsModel.statusCounts(filter),
      analyticsModel.paymentStatusCounts(filter),
      analyticsModel.totals(filter),
      analyticsModel.revenueTotal(filter),
      analyticsModel.avgTestingHours(filter),
      analyticsModel.perInstrument(filter),
      analyticsModel.timeSeries(filter, granularity),
      analyticsModel.maintenanceInputs(),
    ])

    const statusMap = Object.fromEntries(statusRows.map((r) => [r.status, r.count]))
    const totalApplications = statusRows.reduce((s, r) => s + r.count, 0)

    // Previous-period comparison (only when a custom window is set).
    const prev = previousWindow(filter)
    let trends = { applications: null, revenue: null }
    if (prev) {
      const [prevTotals, prevRevenue] = await Promise.all([
        analyticsModel.totals(prev),
        analyticsModel.revenueTotal(prev),
      ])
      trends = {
        applications: pctChange(totalApplications, Number(prevTotals.total_applications)),
        revenue: pctChange(revenue, prevRevenue),
      }
    }

    const instruments = perInstrument.map((r) => ({
      id: r.id, name: r.name, code: r.code, availability: r.availability, typeId: r.type_id,
      applications: Number(r.applications), revenue: Number(r.revenue),
      lastApplication: r.last_application,
      avgProcessingHours: Math.round(Number(r.avg_processing_hours) * 10) / 10,
    }))

    const totalRevenue = instruments.reduce((s, i) => s + i.revenue, 0) || revenue

    return {
      generatedAt: new Date().toISOString(),
      filter: { ...rawFilter, granularity },
      summary: {
        totalInstruments: instruments.length,
        totalApplications,
        submitted: statusMap.Submitted || 0,
        inProgress: sumStatuses(statusMap, IN_PROGRESS),
        resultsReady: sumStatuses(statusMap, RESULTS_READY),
        completed: sumStatuses(statusMap, COMPLETED),
        onHold: statusMap['On Hold'] || 0,
        unableToProcess: statusMap['Unable to Process'] || 0,
        paymentPending: (payStatusRows.find((r) => r.payment_status === 'Pending')?.count) || 0,
        paymentCompleted: (payStatusRows.find((r) => r.payment_status === 'Completed')?.count) || 0,
        totalRevenue: Math.round(revenue * 100) / 100,
        avgProcessingHours: Math.round(Number(totals.avg_processing_hours) * 10) / 10,
        avgTestingHours: Math.round(avgTesting * 10) / 10,
        trends,
      },
      statusDistribution: statusRows.map((r) => ({ status: r.status, count: r.count })),
      utilization: instruments.map((i) => ({ id: i.id, name: i.name, applications: i.applications })),
      revenueByInstrument: instruments
        .map((i) => ({ id: i.id, name: i.name, revenue: i.revenue }))
        .sort((a, b) => b.revenue - a.revenue),
      revenueContribution: instruments
        .filter((i) => i.revenue > 0)
        .map((i) => ({ id: i.id, name: i.name, revenue: i.revenue, pct: totalRevenue ? Math.round((i.revenue / totalRevenue) * 1000) / 10 : 0 }))
        .sort((a, b) => b.revenue - a.revenue),
      growth: buildSeries(series),
      topRevenue: [...instruments].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
      topUtilized: [...instruments].sort((a, b) => b.applications - a.applications).slice(0, 5),
      fastestProcessing: instruments.filter((i) => i.avgProcessingHours > 0).sort((a, b) => a.avgProcessingHours - b.avgProcessingHours).slice(0, 5),
      lowUtilization: buildLowUtilization(instruments, totalApplications),
      maintenance: buildMaintenance(maintenanceInputs),
    }
  },
}

function normalizeFilter(f) {
  const out = {}
  if (f.from) out.from = f.from
  if (f.to) out.to = f.to
  if (f.instrumentId) out.instrumentId = Number(f.instrumentId)
  if (f.instrumentTypeId) out.instrumentTypeId = Number(f.instrumentTypeId)
  if (f.instituteTypeId) out.instituteTypeId = Number(f.instituteTypeId)
  return out
}

function buildSeries({ apps, rev }) {
  const revMap = Object.fromEntries(rev.map((r) => [r.bucket, Number(r.revenue)]))
  const appMap = Object.fromEntries(apps.map((r) => [r.bucket, Number(r.applications)]))
  const buckets = [...new Set([...apps.map((r) => r.bucket), ...rev.map((r) => r.bucket)])].sort()
  return buckets.map((b) => ({ bucket: b, applications: appMap[b] || 0, revenue: revMap[b] || 0 }))
}

function buildLowUtilization(instruments, totalApplications) {
  const avg = instruments.length ? totalApplications / instruments.length : 0
  const threshold = Math.max(1, avg * 0.4)
  return instruments
    .filter((i) => i.applications < threshold)
    .map((i) => ({
      id: i.id, name: i.name, applications: i.applications, lastApplication: i.lastApplication,
      utilizationPct: totalApplications ? Math.round((i.applications / totalApplications) * 1000) / 10 : 0,
      recommendation: i.applications === 0 ? 'Verify Instrument Availability' : 'Promote Facility / Review Operational Status',
    }))
    .sort((a, b) => a.applications - b.applications)
}

// Recommendation engine — heuristic, transparent, admin retains control.
function buildMaintenance(rows) {
  const now = Date.now()
  return rows.map((r) => {
    const completed = Number(r.completed)
    const last = r.last_completed ? new Date(r.last_completed).getTime() : null
    const daysSince = last ? Math.floor((now - last) / 86400000) : null
    let recommendation = 'No action needed'
    let severity = 'ok'
    if (['Under Maintenance', 'Temporarily Unavailable', 'Permanently Unavailable', 'Unavailable'].includes(r.availability)) {
      recommendation = 'Currently under maintenance'; severity = 'info'
    } else if (completed >= 100 || (daysSince != null && daysSince > 180)) {
      recommendation = 'Immediate Service Required'; severity = 'high'
    } else if (completed >= 50 || (daysSince != null && daysSince > 90)) {
      recommendation = 'Schedule Preventive Maintenance'; severity = 'medium'
    } else if (completed >= 25) {
      recommendation = 'Inspection Recommended'; severity = 'low'
    }
    return {
      id: r.id, name: r.name, availability: r.availability,
      applicationsProcessed: completed,
      lastServiceDate: r.restoration_date || null,
      daysSinceLastCompleted: daysSince,
      recommendation, severity,
    }
  }).filter((m) => m.severity !== 'ok').sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2, info: 3 }
    return order[a.severity] - order[b.severity]
  })
}

export default analyticsService
