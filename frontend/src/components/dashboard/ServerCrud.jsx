import { useState } from 'react'
import { Search, Plus, Paperclip } from 'lucide-react'
import { AdminPageHeader, DataTable } from '@/components/dashboard/AdminWidgets'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { Field, Input, Textarea, Select } from '@/components/forms/Input'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'

// Server-backed, config-driven CRUD (list + create/update/delete via a service).
// Uploads are sent as multipart FormData; field.name must match the backend field.
// Props: title, subtitle, entityName, addLabel, columns, fields, service,
//        searchKeys, searchPlaceholder, emptyMessage, toDraft(row)
export default function ServerCrud({
  title,
  subtitle,
  entityName = 'Item',
  addLabel = 'Add',
  columns,
  fields,
  service,
  searchKeys,
  searchPlaceholder,
  emptyMessage,
  toDraft,
}) {
  const { data, loading, error, refetch } = useApi(() => service.list({ limit: 100 }), [])
  const rows = data?.items ?? []

  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState({})
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const keys = searchKeys || columns.map((c) => c.key)
  const q = query.trim().toLowerCase()
  const visibleRows = !q ? rows : rows.filter((r) => keys.some((k) => String(r[k] ?? '').toLowerCase().includes(q)))

  const openAdd = () => {
    setEditing(null)
    setDraft({})
    setFormError('')
    setOpen(true)
  }
  const openEdit = (row) => {
    setEditing(row)
    setDraft(toDraft ? toDraft(row) : { ...row })
    setFormError('')
    setOpen(true)
  }
  const setField = (name, isFile) => (e) => setDraft({ ...draft, [name]: isFile ? e.target.files?.[0] || null : e.target.value })

  const save = async () => {
    setFormError('')
    setBusy(true)
    try {
      const fd = new FormData()
      for (const f of fields) {
        const v = draft[f.name]
        if (f.type === 'file') {
          if (v instanceof File) fd.append(f.name, v)
        } else if (v !== undefined && v !== null && v !== '') {
          fd.append(f.name, v)
        }
      }
      if (editing) await service.update(editing.id, fd)
      else await service.create(fd)
      setOpen(false)
      await refetch()
    } catch (err) {
      setFormError(err.details?.[0]?.message || err.message || 'Save failed.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await service.remove(confirmDelete.id)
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
      <AdminPageHeader title={title} subtitle={subtitle} />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder || `Search ${title.toLowerCase()}…`}
            className="w-full rounded-lg border border-slate-200 py-2 pl-10 pr-3 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20"
          />
        </div>
        <button onClick={openAdd} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-iitblue px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-iitblue-dark">
          <Plus className="h-4 w-4" /> {addLabel}
        </button>
      </div>

      {loading ? (
        <LoadingBlock label={`Loading ${title.toLowerCase()}…`} />
      ) : error ? (
        <ErrorBlock error={error} onRetry={refetch} />
      ) : (
        <DataTable
          columns={columns}
          rows={visibleRows}
          onEdit={openEdit}
          onDelete={(row) => setConfirmDelete(row)}
          emptyMessage={q ? `No ${title.toLowerCase()} match your search.` : emptyMessage || `No ${title.toLowerCase()} yet.`}
        />
      )}

      {/* Add / Edit modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${entityName}` : `Add ${entityName}`}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={busy}>{busy ? 'Saving…' : editing ? 'Save Changes' : `Add ${entityName}`}</Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          {fields.map((f) => (
            <div key={f.name} className={f.full || f.type === 'textarea' ? 'sm:col-span-2' : ''}>
              <Field label={f.label} required={f.required && !editing} htmlFor={f.name}>
                {f.type === 'textarea' ? (
                  <Textarea id={f.name} value={draft[f.name] ?? ''} onChange={setField(f.name)} placeholder={f.placeholder} />
                ) : f.type === 'select' ? (
                  <Select id={f.name} value={draft[f.name] ?? ''} onChange={setField(f.name)}>
                    <option value="" disabled>Select…</option>
                    {f.options.map((o) => (
                      <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
                    ))}
                  </Select>
                ) : f.type === 'file' ? (
                  <>
                    <Input id={f.name} type="file" accept={f.accept} onChange={setField(f.name, true)} />
                    {editing && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                        <Paperclip className="h-3 w-3" /> Leave empty to keep the current file.
                      </p>
                    )}
                  </>
                ) : (
                  <Input id={f.name} type={f.type || 'text'} value={draft[f.name] ?? ''} onChange={setField(f.name)} placeholder={f.placeholder} />
                )}
              </Field>
            </div>
          ))}
        </div>
        {formError && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{formError}</p>}
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title={`Delete ${entityName}?`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button variant="danger" onClick={remove} disabled={busy}>{busy ? 'Deleting…' : 'Delete'}</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          This will permanently remove{' '}
          <span className="font-semibold text-navy">{confirmDelete?.name || confirmDelete?.title || `this ${entityName.toLowerCase()}`}</span>.
        </p>
      </Modal>
    </div>
  )
}
