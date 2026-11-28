import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Info, Lock } from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import ApplyStepper from '@/components/common/ApplyStepper'
import { Field, Input, Textarea, Select } from '@/components/forms/Input'
import Button from '@/components/ui/Button'
import { instrumentService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import { useAuth } from '@/contexts/AuthContext'
import { useApply } from '@/contexts/ApplyContext'

// Renders one dynamic Job Order field from its backend field metadata.
function DynamicField({ field, value, onChange, onFile }) {
  const { id, label, fieldType, required, options = [] } = field
  const wide = fieldType === 'long_text'
  let control

  switch (fieldType) {
    case 'long_text':
      control = <Textarea id={String(id)} required={required} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="Enter details…" />
      break
    case 'dropdown':
      control = (
        <Select id={String(id)} required={required} value={value || ''} onChange={(e) => onChange(e.target.value)}>
          <option value="" disabled>Select…</option>
          {options.map((o) => (
            <option key={o.id ?? o.value ?? o.label} value={o.value ?? o.label}>{o.label}</option>
          ))}
        </Select>
      )
      break
    case 'checkbox':
      if (options.length) {
        const sel = Array.isArray(value) ? value : []
        control = (
          <div className="mt-1 space-y-2">
            {options.map((o) => {
              const v = o.value ?? o.label
              const checked = sel.includes(v)
              return (
                <label key={o.id ?? v} className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onChange(e.target.checked ? [...sel, v] : sel.filter((x) => x !== v))}
                    className="h-4 w-4 rounded border-slate-300 text-iitblue focus:ring-iitblue"
                  />
                  {o.label}
                </label>
              )
            })}
          </div>
        )
      } else {
        control = (
          <label className="mt-1 inline-flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={value === 'Yes'} onChange={(e) => onChange(e.target.checked ? 'Yes' : '')} className="h-4 w-4 rounded border-slate-300 text-iitblue focus:ring-iitblue" />
            Yes
          </label>
        )
      }
      break
    case 'number':
      control = <Input id={String(id)} type="number" required={required} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="e.g. 3" />
      break
    case 'date':
      control = <Input id={String(id)} type="date" required={required} value={value || ''} onChange={(e) => onChange(e.target.value)} />
      break
    case 'email':
      control = <Input id={String(id)} type="email" required={required} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="name@example.com" />
      break
    case 'phone':
      control = <Input id={String(id)} type="tel" required={required} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="+91 …" />
      break
    case 'image_upload':
      control = <Input id={String(id)} type="file" accept="image/*" required={required} onChange={(e) => onFile(e.target.files?.[0] || null)} />
      break
    case 'file_upload':
      control = <Input id={String(id)} type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" required={required} onChange={(e) => onFile(e.target.files?.[0] || null)} />
      break
    default:
      control = <Input id={String(id)} type="text" required={required} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="Enter value" />
  }

  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <Field label={label} required={required} htmlFor={String(id)}>
        {control}
      </Field>
    </div>
  )
}

function ReadOnlyField({ label, value }) {
  return (
    <Field label={label}>
      <div className="relative">
        <Input value={value || ''} readOnly className="bg-slate-100 pr-9 text-slate-600" />
        <Lock className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      </div>
    </Field>
  )
}

export default function JobOrder() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { instrumentId, setInstrument, responses, setResponse, setFile, setReady } = useApply()

  const { data: instrument, loading, error, refetch } = useApi(
    () => instrumentService.get(instrumentId),
    [instrumentId]
  )

  useEffect(() => {
    if (instrument) setInstrument({ id: instrument.id, name: instrument.name, code: instrument.code, availability: instrument.availability })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instrument])

  if (loading) return <div className="container-page py-24"><LoadingBlock label="Loading job order…" /></div>
  if (error || !instrument) {
    return (
      <div className="container-page py-32 text-center">
        <h1 className="text-2xl font-bold text-navy">Instrument not found</h1>
        <Button to="/instruments" className="mt-6">Back to Instruments</Button>
      </div>
    )
  }

  const fields = instrument.jobOrder?.fields ?? []

  const handleSubmit = (e) => {
    e.preventDefault()
    // Client-side required check (backend re-validates authoritatively).
    for (const f of fields) {
      if (!f.required) continue
      if (['image_upload', 'file_upload'].includes(f.fieldType)) continue // file presence handled by input `required`
      const v = responses[f.id]
      if (v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) {
        alert(`Please fill in: ${f.label}`)
        return
      }
    }
    setReady(true)
    navigate(`/apply/${instrumentId}/pricing`)
  }

  return (
    <>
      <PageHero
        title="Job Order Form"
        subtitle={`Application for ${instrument.name}`}
        breadcrumb={[
          { label: 'Home', to: '/' },
          { label: 'Instruments', to: '/instruments' },
          { label: instrument.code, to: `/instruments/${instrumentId}` },
          { label: 'Apply' },
        ]}
      />

      <section className="bg-slate-50 py-12 sm:py-16">
        <div className="container-page max-w-4xl">
          <ApplyStepper current={0} />

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Student Information — read-only from profile */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-bold text-navy">Student Information</h3>
              <div className="mt-4 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
                  <Lock className="h-3 w-3" /> Read-only (from your profile)
                </span>
              </div>
              <div className="mt-3 grid gap-5 sm:grid-cols-2">
                <ReadOnlyField label="Full name" value={user?.name} />
                <ReadOnlyField label="Email" value={user?.email} />
                <ReadOnlyField label="Institute" value={user?.institute} />
                <ReadOnlyField label="Institute type" value={user?.instituteType} />
                <ReadOnlyField label="Department" value={user?.department} />
                <ReadOnlyField label="Academic category" value={user?.academicCategory} />
              </div>
            </div>

            {/* Dynamic instrument-specific Job Order */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-navy">Job Order Details</h3>
                <span className="rounded-full bg-iitblue-light px-2.5 py-1 text-xs font-semibold text-iitblue">
                  {instrument.code}
                </span>
              </div>

              {fields.length === 0 ? (
                <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  No additional job-order fields are configured for this instrument.
                </div>
              ) : (
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  {fields.map((f) => (
                    <DynamicField
                      key={f.id}
                      field={f}
                      value={responses[f.id]}
                      onChange={(v) => setResponse(f.id, v)}
                      onFile={(file) => setFile(f.id, file)}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse items-center justify-between gap-3 sm:flex-row">
              <Button to={`/instruments/${instrumentId}`} variant="ghost">← Back to instrument</Button>
              <Button type="submit" size="lg" className="w-full sm:w-auto">
                Calculate Charges <ArrowRight className="h-5 w-5" />
              </Button>
            </div>
          </form>
        </div>
      </section>
    </>
  )
}
