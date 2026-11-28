import { useState } from 'react'
import { Tags, Plus, Pencil, Trash2, X, AlertTriangle, Check } from 'lucide-react'
import { instrumentTypeService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'

export default function AdminInstrumentTypes() {
  const { data, loading, error, refetch } = useApi(() => instrumentTypeService.list(), [])
  const types = data ?? []

  const [editing, setEditing] = useState(null) // {id?, name}
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [blocked, setBlocked] = useState(null) // { type, instruments: [] }

  const startAdd = () => { setEditing({ name: '' }); setName(''); setFormError('') }
  const startEdit = (t) => { setEditing(t); setName(t.name); setFormError('') }
  const closeForm = () => { setEditing(null); setFormError('') }

  const save = async () => {
    setFormError('')
    if (!name.trim()) return setFormError('Type name is required.')
    setBusy(true)
    try {
      if (editing.id) await instrumentTypeService.update(editing.id, { name: name.trim() })
      else await instrumentTypeService.create({ name: name.trim() })
      closeForm(); refetch()
    } catch (err) {
      setFormError(err.message || 'Could not save.')
    } finally {
      setBusy(false)
    }
  }

  const del = async (t) => {
    if (t.instrumentCount > 0) {
      // Fetch the affected instrument names for the guard dialog.
      try {
        const instruments = await instrumentTypeService.affected(t.id)
        setBlocked({ type: t, instruments })
      } catch {
        setBlocked({ type: t, instruments: [] })
      }
      return
    }
    if (!confirm(`Delete instrument type "${t.name}"?`)) return
    try {
      await instrumentTypeService.remove(t.id)
      refetch()
    } catch (err) {
      alert(err.message || 'Could not delete.')
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy">Instrument Types</h1>
          <p className="text-sm text-slate-500">Centralised master data used across the portal.</p>
        </div>
        <button onClick={startAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-4 py-2 text-sm font-semibold text-white hover:bg-iitblue-dark">
          <Plus className="h-4 w-4" /> Add Type
        </button>
      </div>

      {loading ? <LoadingBlock label="Loading types…" /> : error ? <ErrorBlock error={error} onRetry={refetch} /> : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3 font-semibold">Type Name</th>
                <th className="px-5 py-3 font-semibold">Instruments Using It</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {types.length === 0 && (
                <tr><td colSpan={3} className="px-5 py-12 text-center text-slate-400">No instrument types yet.</td></tr>
              )}
              {types.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5 font-medium text-navy">
                    <span className="inline-flex items-center gap-2"><Tags className="h-4 w-4 text-iitblue" /> {t.name}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${t.instrumentCount > 0 ? 'bg-iitblue-50 text-iitblue' : 'bg-slate-100 text-slate-500'}`}>
                      {t.instrumentCount}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <button onClick={() => startEdit(t)} title="Edit" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:text-iitblue">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => del(t)} title="Delete"
                        className={`grid h-8 w-8 place-items-center rounded-lg border ${t.instrumentCount > 0 ? 'border-slate-200 text-slate-300' : 'border-rose-200 text-rose-500 hover:bg-rose-50'}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit form */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4" onClick={closeForm}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-float" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-navy">{editing.id ? 'Edit' : 'Add'} Instrument Type</h3>
              <button onClick={closeForm} className="text-slate-400 hover:text-navy"><X className="h-5 w-5" /></button>
            </div>
            <input
              autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={100}
              placeholder="e.g. Spectrometer"
              className="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20"
            />
            {editing.id && <p className="mt-2 text-xs text-slate-400">Renaming updates every instrument using this type automatically.</p>}
            {formError && <p className="mt-3 rounded-lg bg-rose-50 p-2.5 text-sm text-rose-600">{formError}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <button onClick={closeForm} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button onClick={save} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-4 py-2 text-sm font-semibold text-white hover:bg-iitblue-dark disabled:opacity-50">
                <Check className="h-4 w-4" /> {busy ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete-blocked dialog */}
      {blocked && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4" onClick={() => setBlocked(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-float" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="font-display text-lg font-bold text-navy">Cannot delete “{blocked.type.name}”</h3>
            </div>
            <p className="mt-3 text-sm text-slate-600">This instrument type is currently used by {blocked.instruments.length} instrument(s):</p>
            <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
              {blocked.instruments.map((i) => <li key={i.id}>• {i.name}</li>)}
            </ul>
            <p className="mt-3 text-sm text-slate-500">Please reassign these instruments before deleting this type.</p>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setBlocked(null)} className="rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-700">Understood</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
