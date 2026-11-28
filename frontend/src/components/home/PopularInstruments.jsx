import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import SectionHeading from '@/components/ui/SectionHeading'
import InstrumentCard from '@/components/instruments/InstrumentCard'
import { instrumentService } from '@/services'
import { useApi } from '@/hooks/useApi'

export default function PopularInstruments() {
  const { data, loading } = useApi(() =>
    instrumentService.list({
      limit: 12,
      sort: 'usage_counter',
      order: 'desc',
    })
  )

  const popular = data?.items ?? []
  const scrollRef = useRef(null)

  useEffect(() => {
    const container = scrollRef.current

    if (!container || popular.length <= 4) return

    let animationFrame
    let paused = false

    const speed = 0.6

    const scroll = () => {
      if (!paused) {
        container.scrollLeft += speed

        /*
         * We render the instruments twice.
         *
         * When the first complete set has been scrolled,
         * move back by exactly one set width.
         *
         * Since the second set is identical to the first,
         * the user sees a continuous loop.
         */
        const halfWidth = container.scrollWidth / 2

        if (container.scrollLeft >= halfWidth) {
          container.scrollLeft -= halfWidth
        }
      }

      animationFrame = requestAnimationFrame(scroll)
    }

    const pause = () => {
      paused = true
    }

    const resume = () => {
      paused = false
    }

    container.addEventListener('mouseenter', pause)
    container.addEventListener('mouseleave', resume)
    container.addEventListener('touchstart', pause, { passive: true })
    container.addEventListener('touchend', resume)

    animationFrame = requestAnimationFrame(scroll)

    return () => {
      cancelAnimationFrame(animationFrame)

      container.removeEventListener('mouseenter', pause)
      container.removeEventListener('mouseleave', resume)
      container.removeEventListener('touchstart', pause)
      container.removeEventListener('touchend', resume)
    }
  }, [popular.length])

  return (
    <section className="py-16">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">

        <SectionHeading
          title="Popular Instruments"
          subtitle="Explore some of the most frequently used instruments at CIF."
        />

        <div className="mt-10 flex justify-end">
          <Link
            to="/instruments"
            className="text-sm font-semibold text-iitblue hover:text-iitblue-dark"
          >
            View All Instruments →
          </Link>
        </div>

        {loading ? (
          <div className="mt-10 grid place-items-center py-16">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-iitblue" />
          </div>
        ) : popular.length === 0 ? (
          <p className="mt-10 py-10 text-center text-sm text-slate-400">
            No instruments to show yet.
          </p>
        ) : (
          <div
            ref={scrollRef}
            className="
              mt-10
              flex
              gap-6
              overflow-x-hidden
              pb-4
              [scrollbar-width:none]
              [-ms-overflow-style:none]
              [&::-webkit-scrollbar]:hidden
            "
          >
            {/* First set */}
            {popular.map((instrument) => (
              <div
                key={`first-${instrument.id}`}
                className="
                  w-[calc((100%-72px)/4)]
                  min-w-[260px]
                  shrink-0
                "
              >
                <InstrumentCard instrument={instrument} />
              </div>
            ))}

            {/* Duplicate set for seamless infinite scrolling */}
            {popular.map((instrument) => (
              <div
                key={`second-${instrument.id}`}
                className="
                  w-[calc((100%-72px)/4)]
                  min-w-[260px]
                  shrink-0
                "
              >
                <InstrumentCard instrument={instrument} />
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 text-center sm:hidden">
          <Link
            to="/instruments"
            className="text-sm font-semibold text-iitblue hover:text-iitblue-dark"
          >
            View All Instruments →
          </Link>
        </div>

      </div>
    </section>
  )
}