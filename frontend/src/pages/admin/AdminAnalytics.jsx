import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Microscope, FileStack, Clock3, CheckCircle2, PauseCircle, XCircle, IndianRupee, Download, Wrench, TrendingDown, AlertTriangle } from 'lucide-react'
import { analyticsService, lookupService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import { formatINR, formatDate } from '@/utils/format'
import { StatCard, ChartCard, RankedList, hoursLabel, money } from '@/components/admin/analytics/parts'
import { UtilizationBar, RevenueBar, ContributionPie, StatusDoughnut, GrowthLine } from '@/components/admin/analytics/charts'
import { exportAnalyticsPdf, exportAnalyticsExcel } from '@/utils/analyticsExport'

const GRANULARITIES = ['daily', 'weekly', 'monthly', 'quarterly', 'yearly']
const sevStyle = {
  high: 'bg-rose-50 text-rose-700', medium: 'bg-amber-50 text-amber-700',
  low: 'bg-slate-100 text-slate-600', info: 'bg-iitblue-50 text-iitblue',
}

export default function AdminAnalytics() {
  const navigate = useNavigate()
  const [filter, setFilter] = useState({ granularity: 'monthly', from: '', to: '', instrumentId: '', instrumentTypeId: '', instituteTypeId: '' })
  const [growthMetric, setGrowthMetric] = useState('applications')

  const params = useMemo(() => {
    const p = { granularity: filter.granularity }
    for (const k of ['from', 'to', 'instrumentId', 'instrumentTypeId', 'instituteTypeId']) if (filter[k]) p[k] = filter[k]
    return p
  }, [filter])

  const { data, loading, error, refetch } = useApi(() => analyticsService.overview(params), [params])
  const { data: lookups } = useApi(async () => ({
    types: await lookupService.getInstrumentTypes(),
    institutes: await lookupService.getInstituteTypes(),
  }), [])

  const set = (k, v) => setFilter((f) => ({ ...f, [k]: v }))
  const toApps = (q = {}) => {
    const sp = new URLSearchParams()
    if (q.status) sp.set('status', q.status)
    if (q.paymentStatus) sp.set('paymentStatus', q.paymentStatus)
    if (q.instrumentId) sp.set('instrument', q.instrumentId)
    navigate(`/admin/applications${sp.toString() ? `?${sp}` : ''}`)
  }

  const s = data?.summary

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy">Analytics & Insights</h1>
          <p className="text-sm text-slate-500">Decision-support view of facility operations. Updates live with your data.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => data && exportAnalyticsExcel(data, lookups)} disabled={!data}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:border-iitblue hover:text-iitblue disabled:opacity-50">
            <Download className="h-4 w-4" /> Excel
          </button>
          <button onClick={() => data && exportAnalyticsPdf(data, lookups)} disabled={!data}
            className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3 py-2 text-sm font-semibold text-white hover:bg-iitblue-dark disabled:opacity-50">
            <Download className="h-4 w-4" /> PDF
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
        <Field label="Period">
          <select value={filter.granularity} onChange={(e) => set('granularity', e.target.value)} className={inputCls}>
            {GRANULARITIES.map((g) => <option key={g} value={g}>{g[0].toUpperCase() + g.slice(1)}</option>)}
          </select>
        </Field>
        <Field label="From"><input type="date" value={filter.from} onChange={(e) => set('from', e.target.value)} className={inputCls} /></Field>
        <Field label="To"><input type="date" value={filter.to} onChange={(e) => set('to', e.target.value)} className={inputCls} /></Field>
        <Field label="Instrument Type">
          <select value={filter.instrumentTypeId} onChange={(e) => set('instrumentTypeId', e.target.value)} className={inputCls}>
            <option value="">All</option>
            {(lookups?.types || []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
        <Field label="Institution Type">
          <select value={filter.instituteTypeId} onChange={(e) => set('instituteTypeId', e.target.value)} className={inputCls}>
            <option value="">All</option>
            {(lookups?.institutes || []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
        {(filter.from || filter.to || filter.instrumentTypeId || filter.instituteTypeId) && (
          <button onClick={() => setFilter({ granularity: filter.granularity, from: '', to: '', instrumentId: '', instrumentTypeId: '', instituteTypeId: '' })}
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:text-navy">Clear</button>
        )}
      </div>

      {loading ? <LoadingBlock label="Crunching the numbers…" /> : error ? <ErrorBlock error={error} onRetry={refetch} /> : !data ? null : (
        <div className="space-y-6">
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard icon={Microscope} label="Instruments" value={s.totalInstruments} onClick={() => navigate('/admin/instruments')} />
            <StatCard icon={FileStack} label="Applications" value={s.totalApplications} trend={s.trends.applications} onClick={() => toApps()} />
            <StatCard icon={Clock3} label="Results Ready" value={s.resultsReady} onClick={() => toApps({ status: 'Results Ready' })} />
            <StatCard icon={CheckCircle2} label="Completed" value={s.completed} accent="iitblue" onClick={() => toApps({ status: 'Completed' })} />
            <StatCard icon={PauseCircle} label="On Hold" value={s.onHold} onClick={() => toApps({ status: 'On Hold' })} />
            <StatCard icon={XCircle} label="Unable to Process" value={s.unableToProcess} onClick={() => toApps({ status: 'Unable to Process' })} />
            <StatCard icon={IndianRupee} label="Payment Pending" value={s.paymentPending} onClick={() => toApps({ paymentStatus: 'Pending' })} />
            <StatCard icon={IndianRupee} label="Payment Completed" value={s.paymentCompleted} onClick={() => toApps({ paymentStatus: 'Completed' })} />
            <StatCard icon={IndianRupee} label="Total Revenue" value={formatINR(s.totalRevenue)} trend={s.trends.revenue} />
          </div>

          {/* Charts row 1 */}
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Instrument Utilization" subtitle="Applications per instrument — click a bar to drill in.">
              <UtilizationBar data={data.utilization} onSelect={(d) => toApps({ instrumentId: d.id })} />
            </ChartCard>
            <ChartCard title="Revenue by Instrument" subtitle="From verified payments — click a bar to drill in.">
              <RevenueBar data={data.revenueByInstrument} onSelect={(d) => toApps({ instrumentId: d.id })} />
            </ChartCard>
          </div>

          {/* Charts row 2 */}
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Revenue Contribution" subtitle="Share of total facility revenue.">
              <ContributionPie data={data.revenueContribution} />
            </ChartCard>
            <ChartCard title="Application Status Distribution" subtitle="Click a segment to view those applications.">
              <StatusDoughnut data={data.statusDistribution} onSelect={(d) => toApps({ status: d.status })} />
            </ChartCard>
          </div>

          {/* Growth */}
          <ChartCard
            title={growthMetric === 'revenue' ? 'Revenue Growth' : 'Application Growth'}
            subtitle={`Trend over time (${filter.granularity}).`}
          >
            <div className="mb-3 flex gap-1.5">
              {['applications', 'revenue'].map((m) => (
                <button key={m} onClick={() => setGrowthMetric(m)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${growthMetric === m ? 'bg-navy text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {m === 'revenue' ? 'Revenue' : 'Applications'}
                </button>
              ))}
            </div>
            <GrowthLine data={data.growth} metric={growthMetric} />
          </ChartCard>

          {/* Ranked widgets */}
          <div className="grid gap-6 lg:grid-cols-3">
            <ChartCard title="Top Revenue Instruments">
              <RankedList items={data.topRevenue} valueFor={(i) => money(i.revenue)} />
            </ChartCard>
            <ChartCard title="Most Utilized Instruments">
              <RankedList items={data.topUtilized} valueFor={(i) => `${i.applications} apps`} />
            </ChartCard>
            <ChartCard title="Fastest Processing">
              <RankedList items={data.fastestProcessing} valueFor={(i) => hoursLabel(i.avgProcessingHours)} empty="No completed applications yet." />
            </ChartCard>
          </div>

          {/* Maintenance recommendations */}
          <ChartCard title="Maintenance Recommendations" subtitle="Heuristic guidance from utilization & service history. You retain full control.">
            {data.maintenance.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">No maintenance recommendations right now.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="py-2 font-semibold">Instrument</th>
                      <th className="py-2 font-semibold">Processed</th>
                      <th className="py-2 font-semibold">Days Since Service</th>
                      <th className="py-2 font-semibold">Recommendation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.maintenance.map((m) => (
                      <tr key={m.id} className="cursor-pointer hover:bg-slate-50" onClick={() => navigate('/admin/instruments')}>
                        <td className="py-2.5 font-medium text-navy">
                          <span className="inline-flex items-center gap-2"><Wrench className="h-4 w-4 text-slate-400" /> {m.name}</span>
                        </td>
                        <td className="py-2.5 text-slate-600">{m.applicationsProcessed}</td>
                        <td className="py-2.5 text-slate-600">{m.daysSinceLastCompleted ?? '—'}</td>
                        <td className="py-2.5">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${sevStyle[m.severity]}`}>
                            {m.severity === 'high' && <AlertTriangle className="h-3 w-3" />} {m.recommendation}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </ChartCard>

          {/* Low utilization */}
          <ChartCard title="Low Utilization Report" subtitle="Instruments receiving significantly fewer applications.">
            {data.lowUtilization.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">All instruments are being utilized well.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="py-2 font-semibold">Instrument</th>
                      <th className="py-2 font-semibold">Applications</th>
                      <th className="py-2 font-semibold">Last Application</th>
                      <th className="py-2 font-semibold">Utilization</th>
                      <th className="py-2 font-semibold">Recommendation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.lowUtilization.map((l) => (
                      <tr key={l.id} className="cursor-pointer hover:bg-slate-50" onClick={() => toApps({ instrumentId: l.id })}>
                        <td className="py-2.5 font-medium text-navy">
                          <span className="inline-flex items-center gap-2"><TrendingDown className="h-4 w-4 text-slate-400" /> {l.name}</span>
                        </td>
                        <td className="py-2.5 text-slate-600">{l.applications}</td>
                        <td className="py-2.5 text-slate-600">{l.lastApplication ? formatDate(l.lastApplication) : 'Never'}</td>
                        <td className="py-2.5 text-slate-600">{l.utilizationPct}%</td>
                        <td className="py-2.5 text-xs text-amber-700">{l.recommendation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </ChartCard>

          <p className="pt-2 text-center text-xs text-slate-400">Generated {formatDate(data.generatedAt)} · figures reflect the selected filters.</p>
        </div>
      )}
    </div>
  )
}

const inputCls = 'rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20'
function Field({ label, children }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-semibold text-slate-500">{label}</span>
      {children}
    </label>
  )
}
