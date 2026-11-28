import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, ArrowRight } from 'lucide-react'
import { eventService, fileUrl } from '@/services'
import { useApi } from '@/hooks/useApi'
import { formatDate } from '@/utils/format'

export default function EventsHome() {
  const { data, loading } = useApi(() =>
    eventService.list({
      limit: 10,
      sort: 'event_date',
      order: 'desc',
    })
  )

  const events = data?.items ?? []

  return (
    <section className="h-full">
      <div className="h-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">

        <div className="mb-8 flex items-end justify-between border-b border-slate-200 pb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-iitblue">
              What's on
            </span>

            <h2 className="mt-1 font-display text-2xl font-bold text-navy">
              Events
            </h2>
          </div>

          <Link
            to="/events"
            className="flex items-center gap-1 text-sm font-semibold text-iitblue hover:text-iitblue-dark"
          >
            View All
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="flex gap-6 overflow-hidden pb-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-64 w-[220px] shrink-0 rounded-xl skeleton"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-400">
            No events to show.
          </p>
        ) : (
          <div
            className="relative overflow-hidden"
            onMouseEnter={(e) => {
              e.currentTarget
                .querySelector('.events-marquee')
                ?.style.setProperty('animation-play-state', 'paused')
            }}
            onMouseLeave={(e) => {
              e.currentTarget
                .querySelector('.events-marquee')
                ?.style.setProperty('animation-play-state', 'running')
            }}
          >
            <div className="events-marquee flex w-max gap-6">

              {/* =====================================================
                  FIRST SET OF EVENTS
                  ===================================================== */}
              {events.map((event) => {
                const d = new Date(event.eventDate)

                return (
                  <Link
                    key={`first-${event.id}`}
                    to="/events"
                    className="
                      group
                      flex
                      w-[220px]
                      shrink-0
                      flex-col
                      overflow-hidden
                      rounded-xl
                      border
                      border-slate-200
                      bg-white
                      shadow-sm
                      transition
                      hover:-translate-y-1
                      hover:shadow-card-hover
                    "
                  >
                    <div className="relative">
                      {event.imageUrl ? (
                        <img
                          src={fileUrl(event.imageUrl)}
                          alt={event.title}
                          className="h-24 w-full object-cover"
                        />
                      ) : (
                        <div className="grid h-24 w-full place-items-center bg-iitblue-light text-iitblue">
                          <CalendarDays className="h-9 w-9" />
                        </div>
                      )}

                      <span className="absolute left-3 top-3 grid place-items-center rounded-lg bg-white px-2.5 py-1 text-center shadow-sm">
                        <span className="text-base font-extrabold leading-none text-iitblue">
                          {d.getDate()}
                        </span>

                        <span className="text-[10px] font-semibold uppercase text-slate-500">
                          {d.toLocaleString('en-IN', {
                            month: 'short',
                          })}
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-3">
                      {event.eventType && (
                        <span className="text-xs font-semibold uppercase tracking-wider text-gold-dark">
                          {event.eventType}
                        </span>
                      )}

                      <h3 className="mt-1 line-clamp-2 font-display font-bold text-navy group-hover:text-iitblue">
                        {event.title}
                      </h3>

                      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5 text-iitblue" />
                          {formatDate(event.eventDate)}
                        </span>

                        {event.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-iitblue" />
                            {event.location}
                          </span>
                        )}
                      </p>
                    </div>
                  </Link>
                )
              })}

              {/* =====================================================
                  SECOND IDENTICAL SET
                  This makes the marquee seamless.
                  ===================================================== */}
              {events.map((event) => {
                const d = new Date(event.eventDate)

                return (
                  <Link
                    key={`second-${event.id}`}
                    to="/events"
                    className="
                      group
                      flex
                      w-[220px]
                      shrink-0
                      flex-col
                      overflow-hidden
                      rounded-xl
                      border
                      border-slate-200
                      bg-white
                      shadow-sm
                      transition
                      hover:-translate-y-1
                      hover:shadow-card-hover
                    "
                  >
                    <div className="relative">
                      {event.imageUrl ? (
                        <img
                          src={fileUrl(event.imageUrl)}
                          alt={event.title}
                          className="h-24 w-full object-cover"
                        />
                      ) : (
                        <div className="grid h-24 w-full place-items-center bg-iitblue-light text-iitblue">
                          <CalendarDays className="h-9 w-9" />
                        </div>
                      )}

                      <span className="absolute left-3 top-3 grid place-items-center rounded-lg bg-white px-2.5 py-1 text-center shadow-sm">
                        <span className="text-base font-extrabold leading-none text-iitblue">
                          {d.getDate()}
                        </span>

                        <span className="text-[10px] font-semibold uppercase text-slate-500">
                          {d.toLocaleString('en-IN', {
                            month: 'short',
                          })}
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-3">
                      {event.eventType && (
                        <span className="text-xs font-semibold uppercase tracking-wider text-gold-dark">
                          {event.eventType}
                        </span>
                      )}

                      <h3 className="mt-1 line-clamp-2 font-display font-bold text-navy group-hover:text-iitblue">
                        {event.title}
                      </h3>

                      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5 text-iitblue" />
                          {formatDate(event.eventDate)}
                        </span>

                        {event.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-iitblue" />
                            {event.location}
                          </span>
                        )}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* =========================================================
          CONTINUOUS EVENT MARQUEE
          ========================================================= */}
      <style>{`
        .events-marquee {
          animation: events-marquee-scroll 8s linear infinite;
          will-change: transform;
        }

        @keyframes events-marquee-scroll {
          from {
            transform: translateX(0);
          }

          to {
            transform: translateX(calc(-50% - 12px));
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .events-marquee {
            animation: none;
          }
        }
      `}</style>
    </section>
  )
}