import { useState, useEffect } from 'react'
import { Save, CheckCircle2, Landmark, Phone, PanelBottom, Globe, AlertCircle } from 'lucide-react'
import { AdminPageHeader } from '@/components/dashboard/AdminWidgets'
import { Field, Input, Textarea } from '@/components/forms/Input'
import Button from '@/components/ui/Button'
import { settingsService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'

// Maps the settings form fields to backend setting keys (key-value store).
const KEYS = {
  accountName: 'bank_account_name',
  accountNumber: 'bank_account_number',
  bankBranch: 'bank_name_branch',
  ifsc: 'bank_ifsc',
  accountType: 'bank_account_type',
  swift: 'bank_swift',
  email: 'contact_email',
  phone: 'contact_phone',
  address: 'contact_address',
  footerText: 'footer_text',
  siteTitle: 'site_title',
  subtitle: 'site_subtitle',
  supportEmail: 'support_email',
}

export default function AdminSettings() {
  const { data, loading, error, refetch } = useApi(() => settingsService.list(), [])
  const [form, setForm] = useState({})
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')

  // Populate the form from the key-value settings once loaded.
  useEffect(() => {
    if (!data) return
    const byKey = Object.fromEntries((data || []).map((s) => [s.key, s.value]))
    const next = {}
    for (const [field, key] of Object.entries(KEYS)) next[field] = byKey[key] ?? ''
    setForm(next)
  }, [data])

  const set = (k) => (e) => {
    setSaved(false)
    setForm({ ...form, [k]: e.target.value })
  }

  const save = async () => {
    setBusy(true)
    setSaveError('')
    try {
      // Upsert each key individually (PUT /settings/:key).
      await Promise.all(
        Object.entries(KEYS).map(([field, key]) => settingsService.upsert(key, { value: form[field] ?? '' }))
      )
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
      await refetch()
    } catch (err) {
      setSaveError(err.message || 'Could not save settings.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div><AdminPageHeader title="Settings" subtitle="Institute-wide configuration." /><LoadingBlock /></div>
  if (error) return <div><AdminPageHeader title="Settings" /><ErrorBlock error={error} onRetry={refetch} /></div>

  return (
    <div>
      <AdminPageHeader title="Settings" subtitle="Institute-wide configuration used across the portal." />

      <div className="max-w-3xl space-y-6">
        <Section icon={Landmark} title="Bank Details" hint="Shown on the payment page.">
          <Field label="Account name"><Input value={form.accountName ?? ''} onChange={set('accountName')} /></Field>
          <Field label="Account number"><Input value={form.accountNumber ?? ''} onChange={set('accountNumber')} /></Field>
          <Field label="Bank & branch"><Input value={form.bankBranch ?? ''} onChange={set('bankBranch')} /></Field>
          <Field label="IFSC code"><Input value={form.ifsc ?? ''} onChange={set('ifsc')} /></Field>
          <Field label="Account type"><Input value={form.accountType ?? ''} onChange={set('accountType')} /></Field>
          <Field label="SWIFT code"><Input value={form.swift ?? ''} onChange={set('swift')} /></Field>
        </Section>

        <Section icon={Phone} title="Contact Information" hint="Displayed on the contact page and footer.">
          <Field label="Email"><Input value={form.email ?? ''} onChange={set('email')} /></Field>
          <Field label="Phone"><Input value={form.phone ?? ''} onChange={set('phone')} /></Field>
          <div className="sm:col-span-2">
            <Field label="Address"><Textarea rows={2} value={form.address ?? ''} onChange={set('address')} /></Field>
          </div>
        </Section>

        <Section icon={PanelBottom} title="Footer Information" hint="Copyright / footer text.">
          <div className="sm:col-span-2">
            <Field label="Footer text"><Input value={form.footerText ?? ''} onChange={set('footerText')} /></Field>
          </div>
        </Section>

        <Section icon={Globe} title="General Website Settings">
          <Field label="Site title"><Input value={form.siteTitle ?? ''} onChange={set('siteTitle')} /></Field>
          <Field label="Subtitle"><Input value={form.subtitle ?? ''} onChange={set('subtitle')} /></Field>
          <div className="sm:col-span-2">
            <Field label="Support email"><Input value={form.supportEmail ?? ''} onChange={set('supportEmail')} /></Field>
          </div>
        </Section>

        <div className="flex items-center justify-end gap-3">
          {saveError && (
            <span className="flex items-center gap-1.5 text-sm font-medium text-rose-600">
              <AlertCircle className="h-4 w-4" /> {saveError}
            </span>
          )}
          {saved && (
            <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-600">
              <CheckCircle2 className="h-4 w-4" /> Saved
            </span>
          )}
          <Button onClick={save} disabled={busy}>
            <Save className="h-4 w-4" /> {busy ? 'Saving…' : 'Save Settings'}
          </Button>
        </div>
      </div>
    </div>
  )
}

function Section({ icon: Icon, title, hint, children }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-iitblue-light text-iitblue">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h3 className="font-semibold text-navy">{title}</h3>
          {hint && <p className="text-xs text-slate-500">{hint}</p>}
        </div>
      </div>
      <div className="grid gap-5 p-6 sm:grid-cols-2">{children}</div>
    </div>
  )
}
