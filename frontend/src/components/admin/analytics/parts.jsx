import { TrendingUp, TrendingDown } from 'lucide-react'
import { formatINR } from '@/utils/format'

// Shared palette (institutional).
export const PALETTE = ['#1A56DB', '#0B2349', '#C9A227', '#3B82F6', '#16407C', '#A8851A', '#6366F1', '#0EA5E9', '#14B8A6', '#F59E0B', '#EC4899', '#64748B']

export function hoursLabel(h) {
  if (h == null || h === 0) return '—'
  if (h < 24) return `${h} h`
  return `${Math.round((h / 24) * 10) / 10} d`
}

// Static accent styles (dynamic class strings would be purged by Tailwind).
const ACCENTS = {
  iitblue: 'bg-iitblue-50 text-iitblue',
  navy: 'bg-slate-100 text-navy',
  gold: 'bg-gold-50 text-gold-dark',
}

// Summary metric card with optional trend + click-through.
export function StatCard({ icon: Icon, label, value, trend, onClick, accent = 'iitblue' }) {
  const clickable = typeof onClick === 'function'
  return (
    <button
      onClick={onClick}
      disabled={!clickable}
      className={`flex flex-col items-start rounded-xl border border-slate-200 bg-white p-4 text-left shadow-card transition ${clickable ? 'hover:-translate-y-0.5 hover:shadow-float' : 'cursor-default'}`}
    >
      <span className={`grid h-9 w-9 place-items-center rounded-lg ${ACCENTS[accent] || ACCENTS.iitblue}`}>
        <Icon className="h-4.5 w-4.5" />
      </span>
      <span className="mt-3 text-2xl font-extrabold text-navy">{value}</span>
      <span className="mt-0.5 text-xs font-medium text-slate-500">{label}</span>
      {trend != null && (
        <span className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold ${trend >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
          {trend >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
          {Math.abs(trend)}% vs prev.
        </span>
      )}
    </button>
  )
}

// Card wrapper for a chart with a title.
export function ChartCard({ title, subtitle, children, className = '' }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-card ${className}`}>
      <div className="mb-4">
        <h3 className="font-display text-base font-bold text-navy">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

export function EmptyChart({ label = 'No data for the selected filters.' }) {
  return <div className="grid h-64 place-items-center text-sm text-slate-400">{label}</div>
}

// Ranked list widget (top revenue / utilized / fastest).
export function RankedList({ items, valueFor, empty = 'No data.' }) {
  if (!items?.length) return <EmptyChart label={empty} />
  return (
    <ol className="space-y-2">
      {items.map((it, i) => (
        <li key={it.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50">
          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${i === 0 ? 'bg-gold text-navy' : 'bg-slate-100 text-slate-500'}`}>{i + 1}</span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-navy">{it.name}</span>
          <span className="text-sm font-semibold text-slate-600">{valueFor(it)}</span>
        </li>
      ))}
    </ol>
  )
}

export const money = (v) => formatINR(v)
