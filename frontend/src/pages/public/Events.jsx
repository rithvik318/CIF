import { useState } from 'react'
import { CalendarDays, MapPin } from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import Reveal from '@/components/common/Reveal'
import ImagePlaceholder from '@/components/common/ImagePlaceholder'
import Lightbox from '@/components/common/Lightbox'
import { eventService, fileUrl } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import { formatDate } from '@/utils/format'

export default function Events() {
  const [preview, setPreview] = useState(null)
  const { data, loading, error, refetch } = useApi(() => eventService.list({ limit: 100, sort: 'event_date', order: 'desc' }))
  const events = data?.items ?? []
  return (
    <>
      <PageHero
        title="Events"
        subtitle="Workshops, training programmes, symposia, and open-house sessions hosted by CIF."
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Events' }]}
      />

      <section className="py-12 sm:py-16">
        <div className="container-page">
          {loading ? (
            <LoadingBlock label="Loading events…" />
          ) : error ? (
            <ErrorBlock error={error} onRetry={refetch} />
          ) : events.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">No events available.</p>
          ) : (
            <div className="grid gap-7 md:grid-cols-2">
              {events.map((event, i) => {
                const d = new Date(event.eventDate)
                return (
                  <Reveal key={event.id} delay={(i % 2) * 0.06}>
                    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition hover:shadow-card-hover">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setPreview(event)}
                          className="block w-full cursor-zoom-in"
                          aria-label="Open image preview"
                        >
                          {event.imageUrl ? (
                            <img
                              src={fileUrl(event.imageUrl)}
                              alt={event.title}
                              className="aspect-[21/9] w-full object-cover"
                            />
                          ) : (
                            <ImagePlaceholder
                              seed={event.title}
                              label={event.eventType}
                              icon={CalendarDays}
                              showLabel={false}
                              className="aspect-[21/9] w-full"
                            />
                          )}
                        </button>
                        {/* date chip */}
                        <div className="absolute left-5 top-5 grid h-16 w-16 place-items-center rounded-xl bg-white text-center shadow-md">
                          <span className="text-xl font-extrabold leading-none text-iitblue">
                            {d.getDate()}
                          </span>
                          <span className="text-[10px] font-semibold uppercase text-slate-500">
                            {d.toLocaleString('en-IN', { month: 'short' })} {d.getFullYear()}
                          </span>
                        </div>
                        <span className="absolute right-5 top-5 rounded-full bg-navy/85 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                          {event.eventType}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col p-6">
                        <h3 className="text-lg font-bold text-navy">{event.title}</h3>
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">
                          {event.description}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-sm text-slate-500">
                          <span className="flex items-center gap-1.5">
                            <CalendarDays className="h-4 w-4 text-iitblue" />
                            {formatDate(event.eventDate)}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <MapPin className="h-4 w-4 text-iitblue" />
                            {event.location}
                          </span>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <Lightbox
        open={!!preview}
        onClose={() => setPreview(null)}
        src={preview?.imageUrl ? fileUrl(preview.imageUrl) : undefined}
        seed={preview?.title}
        label={preview?.eventType}
        title={preview?.title}
        description={preview?.description}
        icon={CalendarDays}
      />
    </>
  )
}
