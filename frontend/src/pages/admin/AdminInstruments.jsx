import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'
import { AdminPageHeader } from '@/components/dashboard/AdminWidgets'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { instrumentService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import { availabilityStyles, formatDate } from '@/utils/format'

export default function AdminInstruments() {
  const navigate = useNavigate()
  const { data, loading, error, refetch } = useApi(() => instrumentService.list({ limit: 100 }), [])
  const rows = data?.items ?? []
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [busy, setBusy] = useState(false)

  const typeOptions = ['All', ...Array.from(new Set(rows.map((r) => r.type).filter(Boolean)))]
  const statusOptions = ['All', 'Available', 'Under Maintenance', 'Unavailable']

  const q = query.trim().toLowerCase()
  const visible = rows.filter((r) => {
    const matchesQuery =
      !q ||
      (r.name || '').toLowerCase().includes(q) ||
      (r.code || '').toLowerCase().includes(q) ||
      (r.type || '').toLowerCase().includes(q)
    const matchesType = typeFilter === 'All' || r.type === typeFilter
    const matchesStatus =
      statusFilter === 'All' ||
      r.availability === statusFilter ||
      (statusFilter === 'Unavailable' && /unavailable/i.test(r.availability || ''))
    return matchesQuery && matchesType && matchesStatus
  })

  const remove = async () => {
    setBusy(true)
    try {
      await instrumentService.remove(confirmDelete.id)
      setConfirmDelete(null)
      await refetch()
    } catch (err) {
      alert(err.message || 'Delete failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <AdminPageHeader title="Instrument Services" subtitle="Manage the instrument catalogue, pricing, and job orders." />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, code, or type…"
              className="w-full rounded-lg border border-slate-200 py-2 pl-10 pr-3 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 py-2 px-3 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20"
          >
            {typeOptions.map((t) => (<option key={t} value={t}>{t === 'All' ? 'All types' : t}</option>))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 py-2 px-3 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20"
          >
            {statusOptions.map((s) => (<option key={s} value={s}>{s === 'All' ? 'All status' : s}</option>))}
          </select>
        </div>
        <button
          onClick={() => navigate('/admin/instruments/new')}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-iitblue px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-iitblue-dark"
        >
          <Plus className="h-4 w-4" /> Add Instrument
        </button>
      </div>

      {loading ? (
        <LoadingBlock label="Loading instruments…" />
      ) : error ? (
        <ErrorBlock error={error} onRetry={refetch} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3 font-semibold">Instrument</th>
                  <th className="px-5 py-3 font-semibold">Code</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Usages</th>
                  <th className="px-5 py-3 font-semibold">Availability</th>
                  <th className="px-5 py-3 font-semibold">Updated</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy">{r.name}</p>
                      <p className="text-xs text-slate-400">{r.code}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{r.code}</td>
                    <td className="px-5 py-3.5 text-slate-600">{r.type}</td>
                    <td className="px-5 py-3.5 text-slate-600">{r.usageCounter ?? 0}</td>
                    <td className="px-5 py-3.5">
                      <Badge className={availabilityStyles[r.availability]}>{r.availability}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">{formatDate(r.updatedAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => navigate(`/admin/instruments/${r.id}/edit`)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-iitblue-light hover:text-iitblue"
                          aria-label="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setConfirmDelete(r)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {visible.length === 0 && (
              <p className="py-12 text-center text-sm text-slate-400">
                {(q || typeFilter !== 'All' || statusFilter !== 'All') ? 'No instruments match your filters.' : 'No instruments yet.'}
              </p>
            )}
          </div>
        </div>
      )}

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete instrument?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button variant="danger" onClick={remove} disabled={busy}>{busy ? 'Deleting…' : 'Delete'}</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          This will remove <span className="font-semibold text-navy">{confirmDelete?.name}</span> from the catalogue.
        </p>
      </Modal>
    </div>

  )
}
