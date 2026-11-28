import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

// A simple, dependency-free horizontal carousel: native overflow-x scrolling
// with snap, plus optional arrow buttons. Works with any real data (no autoplay,
// no duplication). Children are laid out in a horizontal flex row.
export default function HScroll({ children, className = '', ariaLabel = 'carousel' }) {
  const ref = useRef(null)

  const scrollBy = (dir) => {
    const el = ref.current
    if (!el) return
    // Scroll by ~80% of the visible width for a natural paged feel.
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <div className={`relative ${className}`}>
      <div
        ref={ref}
        role="region"
        aria-label={ariaLabel}
        className="flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-3 hscroll-hide"
      >
        {children}
      </div>

      {/* Arrow controls (hidden on very small screens where swipe is natural) */}
      <button
        type="button"
        onClick={() => scrollBy(-1)}
        aria-label="Scroll left"
        className="absolute -left-3 top-1/2 hidden -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white p-2 text-slate-600 shadow-md hover:text-iitblue sm:grid"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => scrollBy(1)}
        aria-label="Scroll right"
        className="absolute -right-3 top-1/2 hidden -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white p-2 text-slate-600 shadow-md hover:text-iitblue sm:grid"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  )
}
