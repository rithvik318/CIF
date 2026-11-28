import { useState } from 'react'
import { useParams, Navigate, useLocation } from 'react-router-dom'
import { ArrowRight, Hash, Tag, Microscope } from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import ImagePlaceholder from '@/components/common/ImagePlaceholder'
import Lightbox from '@/components/common/Lightbox'
import SectionHeading from '@/components/ui/SectionHeading'
import { instrumentService, fileUrl } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import { availabilityStyles } from '@/utils/format'
import { useAuth } from '@/contexts/AuthContext'

export default function InstrumentDetail() {
  const { slug: id } = useParams() // route param carries the numeric instrument id
  const location = useLocation()
  const { isLoggedIn } = useAuth()
  const [activeImage, setActiveImage] = useState(0)
  const [lightbox, setLightbox] = useState(false)

  const { data: instrument, loading, error, refetch } = useApi(() => instrumentService.get(id), [id])

  // Login gate: instrument details are only visible to logged-in users.
  if (!isLoggedIn) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          message: 'Please log in to view instrument details and apply for analysis.',
        }}
      />
    )
  }

  if (loading) {
    return (
      <div className="container-page py-24">
        <LoadingBlock label="Loading instrument…" />
      </div>
    )
  }
  if (error || !instrument) {
    const notFound = error?.status === 404 || !instrument
    return (
      <div className="container-page py-32 text-center">
        {notFound ? (
          <>
            <h1 className="text-2xl font-bold text-navy">Instrument not found</h1>
            <Button to="/instruments" className="mt-6">Back to Instruments</Button>
          </>
        ) : (
          <ErrorBlock error={error} onRetry={refetch} />
        )}
      </div>
    )
  }

  const { name, code, type, availability, description, specifications = [], images = [], technicalStaff = null } = instrument
  const title = code || name

  return (
    <>
      <PageHero
        title={title}
        subtitle={name}
        breadcrumb={[
          { label: 'Home', to: '/' },
          { label: 'Instruments', to: '/instruments' },
          { label: title },
        ]}
      />

      <section className="py-12 sm:py-16">
        <div className="container-page grid gap-10 lg:grid-cols-5">
          {/* Left: gallery + content */}
          <div className="lg:col-span-3">
            <button
              type="button"
              onClick={() => setLightbox(true)}
              className="block w-full cursor-zoom-in"
              aria-label="Open image preview"
            >
              {images[activeImage]?.url ? (
                <img src={fileUrl(images[activeImage].url)} alt={title} className="aspect-[16/10] w-full rounded-2xl object-cover shadow-card" />
              ) : (
                <ImagePlaceholder
                  seed={name + activeImage}
                  label={title}
                  icon={Microscope}
                  className="aspect-[16/10] w-full rounded-2xl shadow-card"
                />
              )}
            </button>
            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-3 gap-3">
                {images.slice(0, 3).map((img, i) => (
                  <button
                    key={img.id ?? i}
                    onClick={() => setActiveImage(i)}
                    className={`overflow-hidden rounded-lg ring-2 transition ${
                      i === activeImage ? 'ring-iitblue' : 'ring-transparent'
                    }`}
                  >
                    {img.url ? (
                      <img src={fileUrl(img.url)} alt={title} className="aspect-[4/3] w-full object-cover" />
                    ) : (
                      <ImagePlaceholder
                        seed={name + i}
                        label={title}
                        icon={Microscope}
                        showLabel={false}
                        className="aspect-[4/3] w-full"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Description */}
            <div className="mt-10">
              <SectionHeading title="Description" />
              <p className="mt-5 leading-relaxed text-slate-600">{description || 'No description provided.'}</p>
            </div>

            {/* Specifications */}
            {specifications.length > 0 && (
              <div className="mt-10">
                <SectionHeading title="Specifications" />
                <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-slate-100">
                      {specifications.map((s) => (
                        <tr key={s.id} className="even:bg-slate-50/60">
                          <td className="w-1/2 px-4 py-3 font-medium text-navy">{s.key}</td>
                          <td className="px-4 py-3 text-slate-600">{s.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Right: sticky sidebar (no pricing — shown later in the apply flow) */}
          <aside className="lg:col-span-2">
            <div className="sticky top-24 space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-iitblue">{type}</span>
                  <Badge className={availabilityStyles[availability]}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {availability}
                  </Badge>
                </div>
                <h3 className="mt-3 text-lg font-bold text-navy">{name}</h3>

                <dl className="mt-5 space-y-3 text-sm">
                  <div className="flex items-center gap-3 text-slate-600">
                    <Hash className="h-4 w-4 text-slate-400" />
                    {code}
                  </div>
                  <div className="flex items-center gap-3 text-slate-600">
                    <Tag className="h-4 w-4 text-slate-400" />
                    {type}
                  </div>
                </dl>

                {/* Technical Staff information */}
                <div className="mt-5 border-t border-slate-100 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Technical Staff</p>
                  {!technicalStaff ? (
                    <p className="mt-2 text-sm text-slate-400">No technical staff assigned.</p>
                  ) : (
                    <div className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy text-[10px] font-bold text-white">
                        {technicalStaff.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-navy">{technicalStaff.name}</span>
                        <a href={`mailto:${technicalStaff.email}`} className="block truncate text-xs text-slate-500 hover:text-iitblue">
                          {technicalStaff.email}
                        </a>
                      </span>
                    </div>
                  )}
                </div>

                <Button
                  to={`/apply/${id}`}
                  size="lg"
                  className="mt-6 w-full"
                  disabled={availability !== 'Available'}
                >
                  Apply for this Instrument <ArrowRight className="h-5 w-5" />
                </Button>
                {availability !== 'Available' && (
                  <p className="mt-2 text-center text-xs text-amber-600">
                    Currently {availability.toLowerCase()} — applications paused.
                  </p>
                )}
                <p className="mt-3 text-center text-xs text-slate-400">
                  Charges are calculated during the application process.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

<Lightbox
  open={lightbox}
  onClose={() => setLightbox(false)}
  src={images[activeImage]?.url}
  seed={name + activeImage}
  label={title}
  title={name}
  description={description}
  icon={Microscope}
/>
    </>
  )
}
