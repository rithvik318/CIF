import { useState } from 'react'
import { useParams, useNavigate, Navigate } from 'react-router-dom'
import { Building2, Upload, CheckCircle2, AlertCircle, IndianRupee } from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import { Field, Input } from '@/components/forms/Input'
import Button from '@/components/ui/Button'
import { applicationService, settingsService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import { formatINR } from '@/utils/format'

const BANK_KEYS = ['bank', 'account', 'ifsc', 'branch', 'upi', 'beneficiary']
const prettify = (k) => k.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

// Deferred payment: reached from the profile once an application's results are
// ready (app_status = 'Results Ready', payment_status = 'Pending'). Completing
// payment unlocks the result automatically.
export default function DeferredPayment() {
  const { id } = useParams()
  const navigate = useNavigate()

  const { data: app, loading, error, refetch } = useApi(() => applicationService.getMine(id), [id])
  const { data: settings } = useApi(() => settingsService.list(), [])

  const [utr, setUtr] = useState('')
  const [date, setDate] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const bankRows = (settings ?? []).filter((s) => BANK_KEYS.some((k) => s.key.toLowerCase().includes(k)))

  if (loading) return <LoadingBlock label="Loading application…" />
  if (error) return <ErrorBlock error={error} onRetry={refetch} />
  if (!app) return <Navigate to="/profile" replace />

  // A payment can be submitted when results are ready and nothing is already
  // awaiting verification or verified. A previously rejected payment can be
  // resubmitted (Q-3).
  const awaitingVerification = app.payment && app.payment.status === 'Pending'
  const payable = app.status === 'Results Ready' && !awaitingVerification && app.paymentStatus !== 'Completed'
  if (app.paymentStatus === 'Completed') return <Navigate to="/profile" replace />

  const handleSubmit = async () => {
    setFormError('')
    if (!receipt) { setFormError('Please upload your payment receipt.'); return }
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('paymentDate', date)
      fd.append('utrNumber', utr)
      fd.append('receipt', receipt)
      await applicationService.payForApplication(id, fd)
      navigate('/profile')
    } catch (err) {
      setFormError(err.details?.[0]?.message || err.message || 'Payment failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHero
        title="Complete Payment"
        subtitle="Your results are ready. Complete payment to unlock them."
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'My Applications', to: '/profile' }, { label: 'Payment' }]}
      />
      <section className="bg-slate-50 py-12 sm:py-16">
        <div className="container-page max-w-4xl">
          {!payable ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card">
              <p className="text-sm text-slate-500">
                {awaitingVerification
                  ? 'Your payment has been submitted and is awaiting verification by the CIF office. Your results will unlock once it is verified.'
                  : 'This application is not currently awaiting payment.'}
              </p>
              <Button className="mt-4" onClick={() => navigate('/profile')}>Back to My Applications</Button>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="h-5 w-5 text-iitblue" />
                    <h3 className="font-bold text-navy">Amount Payable</h3>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold text-navy">{formatINR(app.chargeAmount)}</p>
                  <p className="mt-1 text-xs text-slate-500">{app.applicationCode} · {app.instrument?.name}</p>

                  <div className="mt-5 flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-iitblue" />
                    <h4 className="text-sm font-bold text-navy">IITG Bank Details</h4>
                  </div>
                  {bankRows.length > 0 ? (
                    <dl className="mt-3 space-y-2">
                      {bankRows.map((s) => (
                        <div key={s.key}>
                          <dt className="text-xs uppercase tracking-wide text-slate-400">{s.description || prettify(s.key)}</dt>
                          <dd className="text-sm font-semibold text-navy">{s.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">Please contact the CIF office for bank transfer details.</p>
                  )}
                  <div className="mt-5 rounded-lg bg-iitblue-light p-3 text-xs text-iitblue">
                    Transfer the exact payable amount, then enter the transaction reference and upload proof. Your results will unlock once the CIF office verifies your payment.
                  </div>
                </div>
              </div>

              <div className="lg:col-span-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                  <h3 className="font-bold text-navy">Enter Payment Details</h3>
                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    <Field
                      label="Transaction / UTR ID"
                      required
                      htmlFor="txn"
                      hint="Enter the UTR / transaction reference exactly as shown by your bank."
                    >
                      <Input
                        id="txn"
                        required
                        value={utr}
                        onChange={(e) => setUtr(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                        placeholder="e.g. SBIN123456789012"
                        minLength={8}
                        maxLength={30}
                        pattern="[A-Z0-9]{8,30}"
                        title="Enter a valid bank transaction reference (8–30 letters/numbers, no spaces or special characters)."
                      />
                    </Field>
                    <div className="rounded-lg border border-iitblue/20 bg-iitblue-light/50 p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-iitblue">
                        Amount Payable
                      </p>
                      <p className="mt-1 text-xl font-extrabold text-navy">
                        {formatINR(app.chargeAmount)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        This amount is fixed by CIF and cannot be modified.
                      </p>
                    </div>
                    <Field label="Payment date" required htmlFor="date">
                      <Input id="date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
                    </Field>
                  </div>
                  <div className="mt-5">
                    <Field label="Upload payment proof" required htmlFor="proof">
                      <label htmlFor="proof" className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition hover:border-iitblue hover:bg-iitblue-light/40">
                        {receipt ? (
                          <>
                            <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                            <span className="text-sm font-medium text-navy">{receipt.name}</span>
                            <span className="text-xs text-slate-400">Click to replace</span>
                          </>
                        ) : (
                          <>
                            <Upload className="h-6 w-6 text-slate-400" />
                            <span className="text-sm font-medium text-slate-600">Click to upload or drag and drop</span>
                            <span className="text-xs text-slate-400">PDF, JPG, or PNG up to 10 MB</span>
                          </>
                        )}
                        <input id="proof" type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => setReceipt(e.target.files?.[0] || null)} />
                      </label>
                    </Field>
                  </div>
                  {formError && (
                    <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
                    </div>
                  )}
                  <div className="mt-6 flex justify-end">
                    <Button onClick={handleSubmit} disabled={busy}>{busy ? 'Submitting…' : 'Complete Payment'}</Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
