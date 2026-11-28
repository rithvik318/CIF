import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, Microscope } from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import InstrumentCard from '@/components/instruments/InstrumentCard'
import Reveal from '@/components/common/Reveal'
import { instrumentService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'

const availabilityOptions = ['All', 'Available', 'Under Maintenance', 'Unavailable']

export default function Instruments() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [availability, setAvailability] = useState('All')

  const { data, loading, error, refetch } = useApi(() => instrumentService.list({ limit: 100 }))
  const instruments = data?.items ?? []
  const instrumentCategories = ['All', ...Array.from(new Set(instruments.map((i) => i.type).filter(Boolean)))]

  const filtered = useMemo(() => {
    return instruments.filter((inst) => {
      const q = query.trim().toLowerCase()
      const matchesQuery =
        (inst.name || '').toLowerCase().includes(q) ||
        (inst.code || '').toLowerCase().includes(q) ||
        (inst.type || '').toLowerCase().includes(q)
      const matchesCategory = category === 'All' || inst.type === category
      // Backend availability has four values (Available, Under Maintenance,
      // Temporarily/Permanently Unavailable). "Unavailable" should match either
      // unavailable variant, not require an exact string equality.
      const matchesAvailability =
        availability === 'All' ||
        inst.availability === availability ||
        (availability === 'Unavailable' && /unavailable/i.test(inst.availability || ''))
      return matchesQuery && matchesCategory && matchesAvailability
    })
  }, [instruments, query, category, availability])

  return (
    <>
      <PageHero
        icon={Microscope}
        title="Instruments"
        subtitle="Browse the complete catalogue of analytical and characterisation instruments available at CIF."
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Instruments' }]}
      />

      <section className="py-12 sm:py-16">
        <div className="container-page">
          {/* Toolbar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="flex flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5">
                <Search className="h-4.5 w-4.5 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name, code, or type…"
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-slate-400" />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-iitblue"
                  >
                    {instrumentCategories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-iitblue"
                >
                  {availabilityOptions.map((a) => (
                    <option key={a}>{a === 'All' ? 'All status' : a}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <LoadingBlock label="Loading instruments…" />
          ) : error ? (
            <ErrorBlock error={error} onRetry={refetch} />
          ) : (
          <>
          {/* Result count */}
          <p className="mt-6 text-sm text-slate-500">
            Showing <span className="font-semibold text-navy">{filtered.length}</span>{' '}
            of {instruments.length} instruments
          </p>

          {/* Grid */}
          {filtered.length > 0 ? (
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((inst, i) => (
                <Reveal key={inst.id} delay={(i % 4) * 0.05} className="h-full">
                  <InstrumentCard instrument={inst} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-20 text-center">
              <Microscope className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-4 font-semibold text-navy">No instruments found</p>
              <p className="mt-1 text-sm text-slate-500">
                Try adjusting your search or filters.
              </p>
            </div>
          )}
          </>
          )}
        </div>
      </section>
    </>
  )
}
