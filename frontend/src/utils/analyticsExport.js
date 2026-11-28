import { formatINR, formatDate } from './format'

// Dependency-free exports.
//  - Excel: CSV (opens natively in Excel) with all analytics tables.
//  - PDF: a print-optimised HTML report opened in a new window; the admin uses
//    the browser's "Save as PDF". Includes filters, summary, tables, date, admin.

function filtersText(filter = {}, lookups) {
  const parts = [`Period: ${filter.granularity || 'monthly'}`]
  if (filter.from || filter.to) parts.push(`Range: ${filter.from || '…'} to ${filter.to || '…'}`)
  const typeName = lookups?.types?.find((t) => String(t.id) === String(filter.instrumentTypeId))?.name
  const instName = lookups?.institutes?.find((t) => String(t.id) === String(filter.instituteTypeId))?.name
  if (typeName) parts.push(`Instrument Type: ${typeName}`)
  if (instName) parts.push(`Institution Type: ${instName}`)
  return parts.join(' · ')
}

function download(filename, content, mime) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function csvRow(cells) {
  return cells.map((c) => {
    const v = c == null ? '' : String(c)
    return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  }).join(',')
}

export function exportAnalyticsExcel(data, lookups) {
  const s = data.summary
  const lines = []
  lines.push(csvRow(['CIF Management Portal — Analytics Report']))
  lines.push(csvRow([filtersText(data.filter, lookups)]))
  lines.push(csvRow([`Generated: ${formatDate(data.generatedAt)}`]))
  lines.push('')
  lines.push(csvRow(['Summary']))
  lines.push(csvRow(['Metric', 'Value']))
  lines.push(csvRow(['Total Instruments', s.totalInstruments]))
  lines.push(csvRow(['Total Applications', s.totalApplications]))
  lines.push(csvRow(['Submitted', s.submitted]))
  lines.push(csvRow(['In Progress', s.inProgress]))
  lines.push(csvRow(['Results Ready', s.resultsReady]))
  lines.push(csvRow(['Completed', s.completed]))
  lines.push(csvRow(['On Hold', s.onHold]))
  lines.push(csvRow(['Unable to Process', s.unableToProcess]))
  lines.push(csvRow(['Payment Pending', s.paymentPending]))
  lines.push(csvRow(['Payment Completed', s.paymentCompleted]))
  lines.push(csvRow(['Total Revenue (INR)', s.totalRevenue]))
  lines.push(csvRow(['Avg Processing (hours)', s.avgProcessingHours]))
  lines.push(csvRow(['Avg Testing (hours)', s.avgTestingHours]))
  lines.push('')
  lines.push(csvRow(['Revenue by Instrument']))
  lines.push(csvRow(['Instrument', 'Revenue (INR)']))
  data.revenueByInstrument.forEach((r) => lines.push(csvRow([r.name, r.revenue])))
  lines.push('')
  lines.push(csvRow(['Utilization']))
  lines.push(csvRow(['Instrument', 'Applications']))
  data.utilization.forEach((r) => lines.push(csvRow([r.name, r.applications])))
  lines.push('')
  lines.push(csvRow(['Application Status Distribution']))
  lines.push(csvRow(['Status', 'Count']))
  data.statusDistribution.forEach((r) => lines.push(csvRow([r.status, r.count])))
  lines.push('')
  lines.push(csvRow(['Low Utilization']))
  lines.push(csvRow(['Instrument', 'Applications', 'Last Application', 'Utilization %', 'Recommendation']))
  data.lowUtilization.forEach((r) => lines.push(csvRow([r.name, r.applications, r.lastApplication ? formatDate(r.lastApplication) : 'Never', r.utilizationPct, r.recommendation])))
  lines.push('')
  lines.push(csvRow(['Maintenance Recommendations']))
  lines.push(csvRow(['Instrument', 'Processed', 'Days Since Service', 'Recommendation']))
  data.maintenance.forEach((r) => lines.push(csvRow([r.name, r.applicationsProcessed, r.daysSinceLastCompleted ?? '', r.recommendation])))

  download(`CIF-Analytics-${new Date().toISOString().slice(0, 10)}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8;')
}

export function exportAnalyticsPdf(data, lookups) {
  const s = data.summary
  const adminName = (() => {
    try { return JSON.parse(localStorage.getItem('cif_user') || '{}')?.name } catch { return '' }
  })() || 'CIF Administrator'

  const table = (title, head, rows) => `
    <h3>${title}</h3>
    <table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>CIF Analytics Report</title>
    <style>
      *{font-family:Arial,Helvetica,sans-serif;color:#0B2349}
      body{padding:32px;max-width:900px;margin:auto}
      h1{font-size:22px;margin:0 0 4px} h2{font-size:13px;color:#64748B;font-weight:normal;margin:0 0 16px}
      h3{font-size:14px;margin:22px 0 8px;border-bottom:2px solid #C9A227;padding-bottom:4px}
      table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:8px}
      th,td{border:1px solid #E2E8F0;padding:6px 8px;text-align:left}
      th{background:#F1F5F9}
      .cards{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
      .card{border:1px solid #E2E8F0;border-radius:8px;padding:8px 12px;min-width:120px}
      .card b{display:block;font-size:18px} .card span{font-size:11px;color:#64748B}
      .meta{font-size:11px;color:#64748B;margin-top:24px;border-top:1px solid #E2E8F0;padding-top:8px}
      @media print{body{padding:0}}
    </style></head><body>
    <h1>CIF Management Portal — Analytics Report</h1>
    <h2>${filtersText(data.filter, lookups)}</h2>
    <div class="cards">
      <div class="card"><b>${s.totalInstruments}</b><span>Instruments</span></div>
      <div class="card"><b>${s.totalApplications}</b><span>Applications</span></div>
      <div class="card"><b>${s.completed}</b><span>Completed</span></div>
      <div class="card"><b>${formatINR(s.totalRevenue)}</b><span>Total Revenue</span></div>
      <div class="card"><b>${s.onHold}</b><span>On Hold</span></div>
      <div class="card"><b>${s.unableToProcess}</b><span>Unable to Process</span></div>
    </div>
    ${table('Revenue by Instrument', ['Instrument', 'Revenue'], data.revenueByInstrument.map((r) => [r.name, formatINR(r.revenue)]))}
    ${table('Instrument Utilization', ['Instrument', 'Applications'], data.utilization.map((r) => [r.name, r.applications]))}
    ${table('Application Status', ['Status', 'Count'], data.statusDistribution.map((r) => [r.status, r.count]))}
    ${table('Low Utilization', ['Instrument', 'Applications', 'Utilization %', 'Recommendation'], data.lowUtilization.map((r) => [r.name, r.applications, r.utilizationPct + '%', r.recommendation]))}
    ${table('Maintenance Recommendations', ['Instrument', 'Processed', 'Recommendation'], data.maintenance.map((r) => [r.name, r.applicationsProcessed, r.recommendation]))}
    <div class="meta">Generated ${formatDate(data.generatedAt)} · Prepared by ${adminName} · CIF, IIT Guwahati</div>
    <script>window.onload=()=>window.print()</script>
    </body></html>`

  const w = window.open('', '_blank')
  if (w) { w.document.write(html); w.document.close() }
}
