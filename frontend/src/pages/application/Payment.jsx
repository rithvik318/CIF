import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { ArrowRight, ClipboardCheck, Info, AlertCircle } from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import ApplyStepper from '@/components/common/ApplyStepper'
import Button from '@/components/ui/Button'
import { formatINR } from '@/utils/format'
import { useApply } from '@/contexts/ApplyContext'

// Final wizard step: REVIEW & SUBMIT. Payment is NOT collected here — it is
// requested only after testing is complete and results are uploaded.
export default function Review() {
  const navigate = useNavigate()
  const { instrumentId, instrument, price, ready, submit } = useApply()

  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Must complete the job-order step first (in-memory wizard state).
  if (!ready) return <Navigate to={`/apply/${instrumentId}`} replace />

  const handleSubmit = async () => {
    setError('')
    setBusy(true)
    try {
      await submit()
      navigate(`/apply/${instrumentId}/confirmation`)
    } catch (err) {
      setError(err.details?.[0]?.message || err.message || 'Submission failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHero
        title="Review & Submit"
        subtitle="Confirm your application. No payment is required at this stage."
        breadcrumb={[
          { label: 'Home', to: '/' },
          { label: instrument?.code || 'Instrument', to: `/instruments/${instrumentId}` },
          { label: 'Review' },
        ]}
      />

      <section className="bg-slate-50 py-12 sm:py-16">
        <div className="container-page max-w-3xl">
          <ApplyStepper current={2} />

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-iitblue" />
              <h3 className="font-bold text-navy">Confirm your application</h3>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between border-b border-slate-100 pb-3">
                <dt className="text-slate-500">Instrument</dt>
                <dd className="font-semibold text-navy">{instrument?.name}</dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-3">
                <dt className="text-slate-500">Estimated charges</dt>
                <dd className="font-semibold text-navy">{price?.calculatedPrice != null ? formatINR(price.calculatedPrice) : '—'}</dd>
              </div>
            </dl>

            {/* How the deferred-payment workflow works */}
            <div className="mt-5 rounded-xl bg-iitblue-light/60 p-4 text-sm text-iitblue">
              <div className="flex items-center gap-2 font-semibold">
                <Info className="h-4 w-4" /> What happens next
              </div>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-iitblue/90">
                <li>Your Job Order PDF is generated and emailed to the assigned Technical Staff.</li>
                <li>Your sample is tested. You are not charged yet.</li>
                <li>Once results are uploaded, you receive an email asking you to pay.</li>
                <li>After payment, your results unlock automatically in your profile.</li>
              </ol>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <Button variant="secondary" onClick={() => navigate(`/apply/${instrumentId}/pricing`)}>Back</Button>
              <Button onClick={handleSubmit} disabled={busy}>
                {busy ? 'Submitting…' : 'Submit Application'} <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
