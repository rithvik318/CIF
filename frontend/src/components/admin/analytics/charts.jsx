import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
  PieChart, Pie, Legend, LineChart, Line,
} from 'recharts'
import { PALETTE, EmptyChart, money } from './parts'

const axisStyle = { fontSize: 11, fill: '#64748B' }

export function UtilizationBar({ data, onSelect }) {
  if (!data?.length) return <EmptyChart />
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 40, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
        <XAxis dataKey="name" tick={axisStyle} angle={-30} textAnchor="end" interval={0} height={60} />
        <YAxis tick={axisStyle} allowDecimals={false} />
        <Tooltip cursor={{ fill: '#F1F5F9' }} />
        <Bar dataKey="applications" radius={[4, 4, 0, 0]} onClick={(d) => onSelect?.(d)} cursor="pointer">
          {data.map((e, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function RevenueBar({ data, onSelect }) {
  if (!data?.length) return <EmptyChart />
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 40, left: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
        <XAxis dataKey="name" tick={axisStyle} angle={-30} textAnchor="end" interval={0} height={60} />
        <YAxis tick={axisStyle} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
        <Tooltip formatter={(v) => money(v)} cursor={{ fill: '#F1F5F9' }} />
        <Bar dataKey="revenue" radius={[4, 4, 0, 0]} fill="#C9A227" onClick={(d) => onSelect?.(d)} cursor="pointer" />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function ContributionPie({ data }) {
  if (!data?.length) return <EmptyChart />
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={data} dataKey="revenue" nameKey="name" cx="50%" cy="50%" outerRadius={95} label={(e) => `${e.pct}%`}>
          {data.map((e, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
        </Pie>
        <Tooltip formatter={(v, n, p) => [`${money(v)} (${p.payload.pct}%)`, p.payload.name]} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function StatusDoughnut({ data, onSelect }) {
  if (!data?.length) return <EmptyChart />
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={data} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={55} outerRadius={95}
             onClick={(d) => onSelect?.(d)} cursor="pointer">
          {data.map((e, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
        </Pie>
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function GrowthLine({ data, metric = 'applications' }) {
  if (!data?.length) return <EmptyChart />
  const isRev = metric === 'revenue'
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
        <XAxis dataKey="bucket" tick={axisStyle} />
        <YAxis tick={axisStyle} tickFormatter={(v) => (isRev && v >= 1000 ? `${v / 1000}k` : v)} allowDecimals={false} />
        <Tooltip formatter={(v) => (isRev ? money(v) : v)} />
        <Line type="monotone" dataKey={metric} stroke={isRev ? '#C9A227' : '#1A56DB'} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}
