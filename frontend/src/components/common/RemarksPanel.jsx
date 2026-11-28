import { useState } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import { remarkService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { formatDate } from '@/utils/format'

// Application remarks thread. Admin mode allows adding remarks (each triggers an
// email notification to the applicant, content stays in-portal). Student mode is
// read-only and marks remarks read on load.
export default function RemarksPanel({ applicationId, mode = 'admin' }) {
  const loader = mode === 'admin'
    ? () => remarkService.listForAdmin(applicationId)
    : () => remarkService.listForStudent(applicationId)
  const { data, loading, refetch } = useApi(loader, [applicationId])
  const remarks = data ?? []

  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const add = async () => {
    setError('')
    if (!text.trim()) return
    setBusy(true)
    try {
      await remarkService.add(applicationId, text.trim())
      setText('')
      refetch()
    } catch (err) {
      setError(err.message || 'Could not add remark.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-center gap-2">
        <MessageCircle className="h-4 w-4 text-iitblue" />
        <h4 className="text-sm font-semibold text-navy">Remarks</h4>
        {remarks.length > 0 && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] text-slate-600">{remarks.length}</span>}
      </div>

      <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
        {loading ? (
          <p className="text-xs text-slate-400">Loading…</p>
        ) : remarks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 bg-white px-3 py-4 text-center text-xs text-slate-400">No remarks yet.</p>
        ) : (
          remarks.map((r) => (
            <div key={r.id} className="rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-100">
              <p className="whitespace-pre-wrap text-sm text-slate-700">{r.body}</p>
              <p className="mt-1.5 text-[11px] text-slate-400">
                {r.admin} · {formatDate(r.createdAt)}
                {mode === 'admin' && !r.readAt && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-amber-700">Unread by user</span>}
              </p>
            </div>
          ))
        )}
      </div>

      {mode === 'admin' && (
        <div className="mt-3">
          <textarea
            value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={2000}
            placeholder="Add a remark (the applicant is notified by email)…"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20"
          />
          {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
          <div className="mt-2 flex justify-end">
            <button onClick={add} disabled={busy || !text.trim()} className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3 py-1.5 text-xs font-semibold text-white hover:bg-iitblue-dark disabled:opacity-50">
              <Send className="h-3.5 w-3.5" /> {busy ? 'Adding…' : 'Add remark'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
