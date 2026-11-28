import { useState } from 'react'
import { Eye, Check, Circle } from 'lucide-react'
import { suggestionService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import { formatDate, formatDateTime } from '@/utils/format'

const statusStyle = {
  Unread: 'bg-iitblue-50 text-iitblue',
  Read: 'bg-slate-100 text-slate-600',
  Resolved: 'bg-emerald-50 text-emerald-700',
}

// Anonymous — no identifying information is ever returned by the API.
export default function AdminSuggestions() {
  const [filter, setFilter] = useState('All')
  const { data, loading, error, refetch } = useApi(
    () => suggestionService.list(filter === 'All' ? undefined : { status: filter }),
    [filter]
  )
  const items = data ?? []
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)

  const open = async (s) => {
    // Opening auto-marks Unread -> Read.
    const full = await suggestionService.view(s.id)
    setSelected(full)
    if (s.status === 'Unread') refetch()
  }
  const setStatus = async (status) => {
    setBusy(true)
    try {
      await suggestionService.setStatus(selected.id, status)
      setSelected({ ...selected, status })
      refetch()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy">Suggestions</h1>
          <p className="text-sm text-slate-500">Anonymous feedback from portal users.</p>
        </div>
        <div className="flex gap-1.5">
          {['All', 'Unread', 'Read', 'Resolved'].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${filter === f ? 'bg-navy text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? <LoadingBlock label="Loading suggestions…" /> : error ? <ErrorBlock error={error} onRetry={refetch} /> : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
          {items.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">No suggestions.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((s) => (
                <li key={s.id}>
                  <button onClick={() => open(s)} className="flex w-full items-start gap-3 px-5 py-4 text-left transition hover:bg-slate-50">
                    {s.status === 'Unread'
                      ? <Circle className="mt-1 h-2.5 w-2.5 shrink-0 fill-iitblue text-iitblue" />
                      : <span className="mt-1 h-2.5 w-2.5 shrink-0" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`truncate ${s.status === 'Unread' ? 'font-bold text-navy' : 'font-medium text-slate-700'}`}>
                          {s.title || 'Untitled suggestion'}
                        </p>
                        <Badge className={statusStyle[s.status]}>{s.status}</Badge>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">{s.body}</p>
                      <p className="mt-1 text-xs text-slate-400">{formatDate(s.createdAt)}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Detail modal — opens on click, shows the complete suggestion. */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.title || 'Untitled suggestion'}
        subtitle={selected ? `Submitted ${formatDateTime(selected.createdAt)}` : ''}
      >
        {selected && (
          <div>
            <div className="flex items-center gap-2">
              <Badge className={statusStyle[selected.status]}>{selected.status}</Badge>
              <span className="text-xs text-slate-400">{formatDateTime(selected.createdAt)}</span>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{selected.body}</p>
            <p className="mt-5 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-400">
              This suggestion is anonymous. No submitter information is stored or available.
            </p>
            <div className="mt-6 flex gap-2 border-t border-slate-100 pt-4">
              {selected.status !== 'Read' && selected.status !== 'Resolved' && (
                <button onClick={() => setStatus('Read')} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-iitblue hover:text-iitblue disabled:opacity-50">
                  <Eye className="h-3.5 w-3.5" /> Mark as read
                </button>
              )}
              {selected.status !== 'Resolved' && (
                <button onClick={() => setStatus('Resolved')} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                  <Check className="h-3.5 w-3.5" /> Mark as resolved
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
