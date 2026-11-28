import { Mail, Phone, User, Users, MapPin, Globe } from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import ImagePlaceholder from '@/components/common/ImagePlaceholder'
import { peopleService, fileUrl } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import ClickableImage from '@/components/common/ClickableImage'
// Single-page institutional directory, ordered by category.
const ORDER = ['Head', 'Technical Staff', 'Office Staff', 'Instrument Operators']
const SECTION_TITLE = {
  Head: 'Head of Centre',
  'Technical Staff': 'Technical Staff',
  'Office Staff': 'Office Staff',
  'Instrument Operators': 'Instrument Operators',
}

function Avatar({ person, className }) {
  return person.photoUrl ? (
    <img
      src={fileUrl(person.photoUrl)}
      alt={person.name}
      loading="lazy"
      className={`${className} object-cover`}
    />
  ) : (
    <ImagePlaceholder
      seed={person.name}
      label={person.name}
      icon={User}
      showLabel={false}
      className={className}
    />
  )
}

function SectionHeading({ children }) {
  return (
    <div className="mb-8 border-b border-slate-200 pb-3">
      <h2 className="font-display text-xl font-bold text-navy sm:text-2xl">{children}</h2>
      <span className="mt-2 block h-0.5 w-12 bg-gold" />
    </div>
  )
}

// Emphasised profile for the Head of Centre.
function HeadProfile({ person }) {
  return (
    <div className="grid gap-8 rounded-xl border border-slate-200 bg-white p-6 sm:grid-cols-[220px_1fr] sm:p-8">
      <Avatar person={person} className="aspect-[3/4] w-full rounded-lg" />
      <div className="self-center">
        <h3 className="font-display text-2xl font-bold text-navy">{person.name}</h3>
        <p className="mt-1 text-[15px] font-semibold text-iitblue">{person.designation}</p>
        <span className="mt-4 block h-0.5 w-12 bg-gold" />
        <dl className="mt-5 space-y-2.5 text-sm text-slate-600">
          {person.email && (
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-slate-400" />
              <a href={`mailto:${person.email}`} className="hover:text-iitblue">{person.email}</a>
            </div>
          )}
          {person.officePhone && (
            <div className="flex items-center gap-2.5"><Phone className="h-4 w-4 shrink-0 text-slate-400" /> {person.officePhone}</div>
          )}
          {person.officeAddress && (
            <div className="flex items-start gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /> {person.officeAddress}</div>
          )}
          {person.website && (
            <div className="flex items-center gap-2.5">
              <Globe className="h-4 w-4 shrink-0 text-slate-400" />
              <a href={person.website} target="_blank" rel="noreferrer" className="hover:text-iitblue">Website</a>
            </div>
          )}
        </dl>
      </div>
    </div>
  )
}

// Institutional staff entry: large image, highlighted name, designation, contact.
function StaffCard({ person }) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white text-center transition hover:shadow-card">
      <Avatar person={person} className="aspect-square w-full" />
      <div className="p-4">
        <h3 className="font-display text-[15px] font-bold text-navy">{person.name}</h3>
        <p className="mt-0.5 text-sm text-iitblue">{person.designation}</p>
        <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
          {person.email && (
            <a href={`mailto:${person.email}`} className="flex items-center justify-center gap-1.5 hover:text-iitblue">
              <Mail className="h-3.5 w-3.5" /> <span className="truncate">{person.email}</span>
            </a>
          )}
          {person.officePhone && (
            <p className="flex items-center justify-center gap-1.5"><Phone className="h-3.5 w-3.5" /> {person.officePhone}</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default function People() {
  const { data, loading, error, refetch } = useApi(() => peopleService.list({ limit: 100 }))
  const all = data?.items ?? []
  const byCat = (cat) => all.filter((p) => p.category === cat)

  return (
    <>
      <PageHero
        icon={Users}
        title="People"
        subtitle="The team behind the Central Instruments Facility."
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'People' }]}
      />

      <section className="py-14 sm:py-18">
        <div className="container-page">
          {loading ? (
            <LoadingBlock label="Loading people…" />
          ) : error ? (
            <ErrorBlock error={error} onRetry={refetch} />
          ) : all.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">No people listed yet.</p>
          ) : (
          <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
            <aside className="hidden lg:block">
  <div className="sticky top-28 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
    <nav className="space-y-2">
      <a
        href="#head"
        className="block rounded-lg px-4 py-3 font-medium text-slate-700 transition hover:bg-iitblue hover:text-white"
      >
        Head of Centre
      </a>

      <a
        href="#technical-staff"
        className="block rounded-lg px-4 py-3 font-medium text-slate-700 transition hover:bg-iitblue hover:text-white"
      >
        Technical Staff
      </a>

      <a
        href="#office-staff"
        className="block rounded-lg px-4 py-3 font-medium text-slate-700 transition hover:bg-iitblue hover:text-white"
      >
        Office Staff
      </a>

      <a
        href="#instrument-operators"
        className="block rounded-lg px-4 py-3 font-medium text-slate-700 transition hover:bg-iitblue hover:text-white"
      >
        Instrument Operators
      </a>
    </nav>
  </div>
</aside>
<div className="space-y-16">
  {ORDER.map((cat) => {
    const members = byCat(cat)

    if (members.length === 0) return null

    return (
      <div
        key={cat}
        id={cat.replace(/\s+/g, '-').toLowerCase()}
      >
        <SectionHeading>{SECTION_TITLE[cat]}</SectionHeading>

        {cat === 'Head' ? (
          <div className="space-y-6">
            {members.map((p) => (
              <HeadProfile key={p.id} person={p} />
            ))}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {members.map((p) => (
              <StaffCard key={p.id} person={p} />
            ))}
          </div>
        )}
      </div>
    )
  })}
</div>

          </div>
        )}
      </div>
    </section>
  </>
)
}