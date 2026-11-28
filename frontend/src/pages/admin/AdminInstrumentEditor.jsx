import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, Plus, Trash2, GripVertical, Save, Info, Image as ImageIcon,
  ListChecks, IndianRupee, Users, FileText, ClipboardList, X,
} from 'lucide-react'
import { Field, Input, Textarea, Select } from '@/components/forms/Input'
import Button from '@/components/ui/Button'
import { instrumentService, lookupService, peopleService, fileUrl } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import ChargeCategoryBuilder from '@/components/admin/ChargeCategoryBuilder'

// Q-7: canonical availability values — must match the backend exactly.
const availabilities = ['Available', 'Under Maintenance', 'Temporarily Unavailable', 'Permanently Unavailable']
const JOB_ORDER_FIELD_TYPES = [
  { value: 'short_text', label: 'Short text' },
  { value: 'long_text', label: 'Long text' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'image_upload', label: 'Image upload' },
  { value: 'file_upload', label: 'File upload' },
]
const OPTION_TYPES = ['dropdown', 'checkbox']

let uid = 1000
const nextId = () => `new-${uid++}`

export default function AdminInstrumentEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id

  // Bootstrap: reference data comes straight from the seeded lookup tables
  // (instrument types + institute types), independent of existing instruments,
  // so both the type dropdown and the pricing grid are always complete. On edit
  // we also load the instrument to preload its saved values (including prices).
  const { data: boot, loading, error, refetch } = useApi(async () => {
    const [typeOptions, instituteTypes] = await Promise.all([
      lookupService.getInstrumentTypes(),
      lookupService.getInstituteTypes(),
    ])
    const staffRes = await peopleService.list({ category: 'Technical Staff', limit: 100 })
    const instrument = isEdit ? await instrumentService.get(id) : null
    return { instrument, typeOptions, instituteTypes, staffOptions: staffRes.items || [] }
  }, [id])

  const [basic, setBasic] = useState({ code: '', name: '', typeId: '', availability: 'Available', description: '', restorationDate: '', boundaryDays: 15, reason: '' })
  const [existingImages, setExistingImages] = useState([])
  const [newImages, setNewImages] = useState([])
  const [specs, setSpecs] = useState([])
  const [prices, setPrices] = useState({}) // { [instituteTypeId]: value }
  const [technicalStaffId, setTechnicalStaffId] = useState('')
  const [chargeCategories, setChargeCategories] = useState([])
  const [fields, setFields] = useState([])
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const seeded = useRef(false)

  useEffect(() => {
    if (!boot || seeded.current) return
    seeded.current = true
    const inst = boot.instrument
    if (inst) {
      setBasic({ code: inst.code || '', name: inst.name || '', typeId: inst.typeId || '', availability: inst.availability || 'Available', description: inst.description || '', restorationDate: inst.restorationDate ? String(inst.restorationDate).slice(0, 10) : '', boundaryDays: inst.holdBoundaryDays ?? 15, reason: inst.unavailableReason || '' })
      setExistingImages(inst.images || [])
      setSpecs((inst.specifications || []).map((s) => ({ id: nextId(), key: s.key, value: s.value })))
      setTechnicalStaffId(inst.technicalStaffId || '')
      setFields((inst.jobOrder?.fields || []).map((f) => ({
        id: nextId(), label: f.label, type: f.fieldType, required: f.required,
        options: (f.options || []).map((o) => o.label ?? o.value),
      })))
    } else if (boot.typeOptions[0]) {
      setBasic((b) => ({ ...b, typeId: boot.typeOptions[0].id }))
    }
    // preload prices from the instrument's saved matrix (edit); empty otherwise
    const pr = {}
    for (const row of inst?.prices || []) pr[row.instituteTypeId] = row.price ?? ''
    setPrices(pr)
    // preload charge categories (edit) into the builder's shape
    setChargeCategories(
      (inst?.chargeCategories || []).map((cat) => ({
        name: cat.name,
        selectionType: cat.selectionType,
        isRequired: cat.isRequired,
        options: (cat.options || []).map((o) => ({
          name: o.name,
          prices: Object.fromEntries((o.prices || []).map((pp) => [pp.instituteTypeId, pp.price ?? ''])),
        })),
      }))
    )
  }, [boot])

  if (loading) return <div className="mx-auto max-w-4xl py-10"><LoadingBlock label="Loading editor…" /></div>
  if (error) return <div className="mx-auto max-w-4xl py-10"><ErrorBlock error={error} onRetry={refetch} /></div>

  const setB = (k) => (e) => setBasic({ ...basic, [k]: e.target.value })
  const setPriceFor = (tid) => (e) => setPrices({ ...prices, [tid]: e.target.value })

  const addFileImages = (e) => {
    const files = Array.from(e.target.files || [])
    setNewImages([...newImages, ...files.map((file) => ({ id: nextId(), file }))])
    e.target.value = ''
  }
  const removeExisting = async (imageId) => {
    try {
      await instrumentService.removeImage(id, imageId)
      setExistingImages(existingImages.filter((im) => im.id !== imageId))
    } catch (err) {
      alert(err.message || 'Could not remove image.')
    }
  }

  const addField = () => setFields([...fields, { id: nextId(), label: '', type: 'short_text', required: false, options: [] }])
  const updateField = (fid, patch) => setFields(fields.map((f) => (f.id === fid ? { ...f, ...patch } : f)))
  const removeField = (fid) => setFields(fields.filter((f) => f.id !== fid))

  const save = async () => {
    setFormError('')
    // Maintenance config is mandatory when the instrument is not Available.
    if (basic.availability !== 'Available') {
      if (!basic.restorationDate) { setFormError('Please select an estimated resolution date for maintenance.'); return }
      if (basic.boundaryDays === '' || Number(basic.boundaryDays) < 0 || Number.isNaN(Number(basic.boundaryDays))) {
        setFormError('Please enter the application status boundary (days).'); return
      }
    }
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('code', basic.code)
      fd.append('name', basic.name)
      fd.append('typeId', basic.typeId)
      fd.append('availability', basic.availability)
      if (basic.description) fd.append('description', basic.description)
      // Maintenance fields — persisted onto the instrument entity.
      if (basic.availability !== 'Available') {
        fd.append('restorationDate', basic.restorationDate)
        fd.append('boundaryDays', String(Number(basic.boundaryDays)))
        if (basic.reason) fd.append('reason', basic.reason)
      }
      fd.append('specifications', JSON.stringify(specs.filter((s) => s.key).map((s) => ({ key: s.key, value: s.value }))))
      fd.append(
        'prices',
        JSON.stringify(
          Object.entries(prices)
            .filter(([, v]) => v !== '' && v !== null && v !== undefined)
            .map(([instituteTypeId, price]) => ({ instituteTypeId: Number(instituteTypeId), price: Number(price) }))
        )
      )
      fd.append(
        'jobOrder',
        JSON.stringify({
          title: `${basic.name} Job Order`,
          fields: fields
            .filter((f) => f.label)
            .map((f) => ({
              label: f.label,
              fieldType: f.type,
              required: !!f.required,
              options: OPTION_TYPES.includes(f.type) ? (f.options || []).map((o) => ({ label: o, value: o })) : [],
            })),
        })
      )
      fd.append(
        'chargeCategories',
        JSON.stringify(
          chargeCategories
            .filter((c) => c.name.trim())
            .map((c) => ({
              name: c.name.trim(),
              selectionType: c.selectionType,
              isRequired: c.isRequired,
              options: (c.options || [])
                .filter((o) => o.name.trim())
                .map((o) => ({
                  name: o.name.trim(),
                  prices: Object.entries(o.prices || {})
                    .filter(([, v]) => v !== '' && v !== null && v !== undefined)
                    .map(([tid, price]) => ({ instituteTypeId: Number(tid), price: Number(price) })),
                })),
            }))
        )
      )
      fd.append('technicalStaffId', technicalStaffId)
      for (const im of newImages) fd.append('images', im.file)

      if (isEdit) await instrumentService.update(id, fd)
      else await instrumentService.create(fd)
      navigate('/admin/instruments')
    } catch (err) {
      setFormError(err.details?.[0]?.message || err.message || 'Save failed.')
    } finally {
      setBusy(false)
    }
  }


  return (
    <div className="mx-auto max-w-4xl">
      <button onClick={() => navigate('/admin/instruments')} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy">
        <ArrowLeft className="h-4 w-4" /> Back to instruments
      </button>

      <h1 className="text-2xl font-bold text-navy">{isEdit ? 'Edit Instrument Service' : 'Add Instrument Service'}</h1>
      <p className="mb-6 text-sm text-slate-500">One workflow: basic info, images, specifications, pricing, in-charge, and the job order.</p>

      <div className="space-y-6">
        {/* 1. Basic */}
        <Section step={1} icon={FileText} title="Basic Information">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Service code" required><Input value={basic.code} onChange={setB('code')} placeholder="e.g. FESEM-IMG" /></Field>
            <Field label="Full name" required><Input value={basic.name} onChange={setB('name')} placeholder="Full instrument service name" /></Field>
            <Field label="Type" required>
              <Select value={basic.typeId} onChange={setB('typeId')}>
                <option value="" disabled>Select a type…</option>
                {boot.typeOptions.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </Field>
            <Field label="Availability" required>
              <Select value={basic.availability} onChange={setB('availability')}>
                {availabilities.map((a) => <option key={a}>{a}</option>)}
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Description"><Textarea value={basic.description} onChange={setB('description')} rows={3} /></Field>
            </div>
          </div>

          {/* Maintenance Configuration — appears in-form when not Available.
              Part of the instrument entity; saved with the instrument. */}
          {basic.availability !== 'Available' && (
            <div className="mt-4 space-y-4 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Maintenance Configuration</p>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Estimated Resolution Date" required>
                  <Input type="date" value={basic.restorationDate} onChange={setB('restorationDate')} />
                </Field>
                <Field label="Application Status Boundary (Days)" required>
                  <Input type="number" min="0" value={basic.boundaryDays} onChange={setB('boundaryDays')} placeholder="15" />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Maintenance Reason (optional)">
                    <Textarea value={basic.reason} onChange={setB('reason')} rows={2} placeholder="e.g. Vacuum pump failure; vendor service scheduled" />
                  </Field>
                </div>
              </div>
              <p className="flex items-start gap-2 text-xs text-amber-700">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                On save, every active application on this instrument is automatically set to <b>On Hold</b> (remaining days ≤ boundary) or <b>Unable to Process</b> (remaining days &gt; boundary), and the applicants are notified.
              </p>
            </div>
          )}
          {boot.typeOptions.length === 0 && (
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0" /> No instrument types are available yet. Seed the instrument_types table to enable type selection.
            </p>
          )}
        </Section>

        {/* 2. Images */}
        <Section step={2} icon={ImageIcon} title="Images" hint="Upload images; the site shows the first three.">
          {existingImages.length > 0 && (
            <div className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
              {existingImages.map((im) => (
                <div key={im.id} className="relative overflow-hidden rounded-lg border border-slate-200">
                  <img src={fileUrl(im.url)} alt="" className="aspect-[4/3] w-full object-cover" />
                  <button onClick={() => removeExisting(im.id)} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-rose-600 shadow hover:bg-white" aria-label="Remove">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
          {newImages.length > 0 && (
            <ul className="mb-3 space-y-1 text-sm text-slate-600">
              {newImages.map((im) => (
                <li key={im.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="truncate">{im.file.name}</span>
                  <button onClick={() => setNewImages(newImages.filter((x) => x.id !== im.id))} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          )}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-iitblue/40 px-3.5 py-2 text-sm font-semibold text-iitblue transition hover:bg-iitblue-light">
            <Plus className="h-4 w-4" /> Add Images
            <input type="file" accept="image/*" multiple className="hidden" onChange={addFileImages} />
          </label>
        </Section>

        {/* 3. Specifications */}
        <Section step={3} icon={ListChecks} title="Specifications" hint="Key/value pairs; add as many as needed.">
          <Repeatable
            items={specs}
            onAdd={() => setSpecs([...specs, { id: nextId(), key: '', value: '' }])}
            onRemove={(sid) => setSpecs(specs.filter((x) => x.id !== sid))}
            addLabel="Add Specification"
            render={(s) => (
              <div className="grid flex-1 gap-3 sm:grid-cols-2">
                <Input value={s.key} onChange={(e) => setSpecs(specs.map((x) => (x.id === s.id ? { ...x, key: e.target.value } : x)))} placeholder="Key (e.g. Resolution)" />
                <Input value={s.value} onChange={(e) => setSpecs(specs.map((x) => (x.id === s.id ? { ...x, value: e.target.value } : x)))} placeholder="Value (e.g. 1 nm)" />
              </div>
            )}
          />
        </Section>

        {/* 4. Pricing */}
        <Section step={4} icon={IndianRupee} title="Pricing" hint="Set a charge for each institute type (frozen onto each application).">
          {boot.instituteTypes.length === 0 ? (
            <p className="text-sm text-slate-400">No institute types available to price.</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {boot.instituteTypes.map((row) => (
                <Field key={row.id} label={`${row.name} (₹)`}>
                  <Input type="number" value={prices[row.id] ?? ''} onChange={setPriceFor(row.id)} placeholder="e.g. 1000" />
                </Field>
              ))}
            </div>
          )}
        </Section>

        {/* 5. Assigned Technical Staff (single source of truth on the instrument) */}
        <Section step={5} icon={Users} title="Assigned Technical Staff" hint="Select the Technical Staff member responsible for this instrument.">
          {boot.staffOptions.length === 0 ? (
            <p className="text-sm text-slate-400">
              No Technical Staff found. Add people with category “Technical Staff” in the People admin first.
            </p>
          ) : (
            <div className="sm:max-w-sm">
              <Field label="Assigned Technical Staff">
                <Select value={technicalStaffId} onChange={(e) => setTechnicalStaffId(e.target.value)}>
                  <option value="">— None —</option>
                  {boot.staffOptions.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}{person.designation ? ` — ${person.designation}` : ''}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          )}
        </Section>

        {/* 6. Job Order Builder */}
        <Section step={6} icon={ClipboardList} title="Job Order Builder" hint="Build the form students fill for this instrument.">
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0" /> Add fields in order. Dropdown and checkbox fields let you configure their options.
          </div>

          <div className="space-y-3">
            {fields.map((f, i) => (
              <div key={f.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-2 hidden text-slate-300 sm:block"><GripVertical className="h-4 w-4" /></span>
                  <div className="grid flex-1 gap-3 sm:grid-cols-2">
                    <Field label={`Field ${i + 1} label`}>
                      <Input value={f.label} onChange={(e) => updateField(f.id, { label: e.target.value })} placeholder="e.g. Number of samples" />
                    </Field>
                    <Field label="Field type">
                      <Select value={f.type} onChange={(e) => updateField(f.id, { type: e.target.value })}>
                        {JOB_ORDER_FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </Select>
                    </Field>
                    {OPTION_TYPES.includes(f.type) && (
                      <div className="sm:col-span-2">
                        <Field label="Options (comma-separated)">
                          <Input
                            value={(f.options || []).join(', ')}
                            onChange={(e) => updateField(f.id, { options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                            placeholder="e.g. Powder, Liquid, Thin film"
                          />
                        </Field>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <button onClick={() => removeField(f.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove field">
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <label className="flex items-center gap-1.5 text-xs text-slate-600">
                      <input type="checkbox" checked={f.required} onChange={(e) => updateField(f.id, { required: e.target.checked })} className="h-3.5 w-3.5 rounded border-slate-300 text-iitblue focus:ring-iitblue" />
                      Required
                    </label>
                  </div>
                </div>
              </div>
            ))}
            {fields.length === 0 && (
              <p className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
                No job order fields yet. Add the first field below.
              </p>
            )}
          </div>

          <button onClick={addField} className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-iitblue/40 px-3.5 py-2 text-sm font-semibold text-iitblue transition hover:bg-iitblue-light">
            <Plus className="h-4 w-4" /> Add Field
          </button>
        </Section>

        {/* 7. Charge Categories (optional configurable pricing) */}
        <Section step={7} icon={IndianRupee} title="Charge Categories" hint="Optional. If set, selectable options drive the price instead of the base price above.">
          <ChargeCategoryBuilder value={chargeCategories} onChange={setChargeCategories} instituteTypes={boot.instituteTypes} />
        </Section>

        {formError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{formError}</p>}

        <div className="flex items-center justify-end gap-3 pb-4">
          <Button variant="secondary" onClick={() => navigate('/admin/instruments')}>Cancel</Button>
          <Button onClick={save} disabled={busy}>
            <Save className="h-4 w-4" /> {busy ? 'Saving…' : isEdit ? 'Save Instrument' : 'Create Instrument'}
          </Button>
        </div>
      </div>
    </div>
  )
}

function Section({ step, icon: Icon, title, hint, children }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-iitblue-light text-iitblue"><Icon className="h-4 w-4" /></span>
        <div>
          <h3 className="font-semibold text-navy"><span className="text-slate-400">Step {step} · </span>{title}</h3>
          {hint && <p className="text-xs text-slate-500">{hint}</p>}
        </div>
      </div>
      <div className="p-6">{children}</div>
    </div>
  )
}

function Repeatable({ items, onAdd, onRemove, render, addLabel }) {
  return (
    <div>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex items-start gap-2">
            {render(item)}
            <button onClick={() => onRemove(item.id)} className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {items.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-200 py-6 text-center text-sm text-slate-400">Nothing added yet.</p>
        )}
      </div>
      <button onClick={onAdd} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-iitblue/40 px-3.5 py-2 text-sm font-semibold text-iitblue transition hover:bg-iitblue-light">
        <Plus className="h-4 w-4" /> {addLabel}
      </button>
    </div>
  )
}
