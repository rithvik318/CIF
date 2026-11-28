import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, IndianRupee, Info, AlertCircle } from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import ApplyStepper from '@/components/common/ApplyStepper'
import Button from '@/components/ui/Button'
import { applicationService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import { formatINR } from '@/utils/format'
import { useApply } from '@/contexts/ApplyContext'

export default function Pricing() {
  const navigate = useNavigate()
  const { instrumentId, instrument, setPrice, setChargeOptionIds } = useApply()
  const { data: price, loading, error, refetch } = useApi(
    () => applicationService.getPrice(instrumentId),
    [instrumentId]
  )

  const hasCC = !!price?.hasChargeCategories
  const [selected, setSelected] = useState({}) // { [categoryId]: number[] }
  const [showError, setShowError] = useState(false)

  // Flattened selected option ids + live total from the config prices.
  const flatIds = useMemo(() => Object.values(selected).flat(), [selected])
  const liveTotal = useMemo(() => {
    if (!hasCC) return price?.calculatedPrice ?? 0
    let sum = 0
    for (const cat of price.chargeCategories) {
      for (const opt of cat.options) {
        if ((selected[cat.id] || []).includes(opt.id) && opt.price != null) sum += opt.price
      }
    }
    return sum
  }, [hasCC, price, selected])

  // Keep the shared context in sync (so Payment shows the right amount and the
  // submit sends the selected option ids; the backend recomputes authoritatively).
  useEffect(() => {
    if (!price) return
    setChargeOptionIds(hasCC ? flatIds : [])
    setPrice(hasCC ? { ...price, calculatedPrice: liveTotal } : price)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [price, flatIds, liveTotal])

  const toggle = (cat, optId) => {
    setShowError(false)
    setSelected((prev) => {
      const cur = prev[cat.id] || []
      if (cat.selectionType === 'single') return { ...prev, [cat.id]: [optId] }
      return { ...prev, [cat.id]: cur.includes(optId) ? cur.filter((x) => x !== optId) : [...cur, optId] }
    })
  }

  const missingRequired = hasCC
    ? price.chargeCategories.filter((c) => c.isRequired && (selected[c.id] || []).length === 0)
    : []

  const proceed = () => {
    if (missingRequired.length) { setShowError(true); return }
    navigate(`/apply/${instrumentId}/payment`)
  }

  const name = instrument?.name || 'this instrument'

  return (
    <>
      <PageHero
        title="Charge Summary"
        subtitle={`Charges for ${name}`}
        breadcrumb={[
          { label: 'Home', to: '/' },
          { label: instrument?.code || 'Instrument', to: `/instruments/${instrumentId}` },
          { label: 'Charges' },
        ]}
      />

      <section className="bg-slate-50 py-12 sm:py-16">
        <div className="container-page max-w-3xl">
          <ApplyStepper current={1} />

          {loading ? (
            <LoadingBlock label="Calculating charges…" />
          ) : error ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
              <ErrorBlock error={error} onRetry={refetch} />
              <div className="mt-4 text-center">
                <Button to={`/apply/${instrumentId}`} variant="ghost">← Back to job order</Button>
              </div>
            </div>
          ) : (
            <>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
                <div className="border-b border-slate-100 bg-navy px-6 py-5">
                  <div className="flex items-center gap-2 text-gold-light">
                    <IndianRupee className="h-5 w-5" />
                    <span className="text-sm font-semibold uppercase tracking-wider">Charge Summary</span>
                  </div>
                  <h2 className="mt-1 text-xl font-bold !text-white">{name}</h2>
                </div>

                <div className="p-6">
                  <dl className="divide-y divide-slate-100">
                    <Row label="Instrument service" value={name} />
                    <Row label="Service code" value={instrument?.code || '—'} />
                    <Row label="Your institute type" value={price?.instituteType} />
                    {!hasCC && <Row label="Service charge" value={formatINR(price?.calculatedPrice)} />}
                  </dl>

                  {/* Dynamic charge categories (only when configured) */}
                  {hasCC && (
                    <div className="mt-5 space-y-5">
                      {price.chargeCategories.map((cat) => {
                        const sel = selected[cat.id] || []
                        const isMissing = showError && cat.isRequired && sel.length === 0
                        return (
                          <fieldset
                            key={cat.id}
                            className={`rounded-xl border p-4 ${isMissing ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200'}`}
                          >
                            <legend className="flex items-center gap-2 px-1 text-sm font-semibold text-navy">
                              {cat.name}
                              {cat.isRequired && <span className="text-rose-500">*</span>}
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                                {cat.selectionType === 'single' ? 'Choose one' : 'Choose any'}
                              </span>
                            </legend>
                            <div className="mt-2 space-y-1.5">
                              {cat.options.map((opt) => {
                                const checked = sel.includes(opt.id)
                                return (
                                  <label
                                    key={opt.id}
                                    className={`flex cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 transition ${
                                      checked ? 'border-iitblue bg-iitblue-50' : 'border-slate-200 hover:border-slate-300'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2.5">
                                      <input
                                        type={cat.selectionType === 'single' ? 'radio' : 'checkbox'}
                                        name={`cat-${cat.id}`}
                                        checked={checked}
                                        onChange={() => toggle(cat, opt.id)}
                                        className="h-4 w-4 text-iitblue"
                                      />
                                      <span className="text-sm text-slate-700">{opt.name}</span>
                                    </span>
                                    <span className="text-sm font-semibold text-navy">
                                      {opt.price != null ? formatINR(opt.price) : '—'}
                                    </span>
                                  </label>
                                )
                              })}
                            </div>
                          </fieldset>
                        )
                      })}
                    </div>
                  )}

                  {showError && missingRequired.length > 0 && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      Please make a selection for: {missingRequired.map((c) => c.name).join(', ')}.
                    </div>
                  )}

                  <div className="mt-5 flex items-center justify-between rounded-xl bg-iitblue-light px-5 py-4">
                    <span className="font-semibold text-navy">Total payable</span>
                    <span className="text-2xl font-extrabold text-iitblue">{formatINR(liveTotal)}</span>
                  </div>

                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                    {hasCC
                      ? 'The total is calculated from your selections for your institute type and is recomputed and frozen onto your application at submission.'
                      : 'The charge is fixed by the instrument service for your institute type and is frozen onto your application at submission.'}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col-reverse items-center justify-between gap-3 sm:flex-row">
                <Button to={`/apply/${instrumentId}`} variant="ghost">← Edit job order</Button>
                <Button onClick={proceed} size="lg" className="w-full sm:w-auto">
                  Review & Submit <ArrowRight className="h-5 w-5" />
                </Button>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between py-3.5">
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="text-sm font-semibold text-navy">{value ?? '—'}</dd>
    </div>
  )
}
