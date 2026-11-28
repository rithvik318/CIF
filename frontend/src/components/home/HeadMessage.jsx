import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Quote, X } from 'lucide-react'
import hocImage from '@/assets/images/hoc.jpeg'
export default function HeadMessage() {
  const [open, setOpen] = useState(false)
const scrollRef = useRef(null)

useEffect(() => {
  const container = scrollRef.current
  if (!container) return

  let paused = false

  const interval = setInterval(() => {
    if (paused) return

if (
  container.scrollTop + container.clientHeight >=
  container.scrollHeight - 2
) {
  paused = true

  setTimeout(() => {
    // Fast jump back to top
   container.scrollTo({
  top: 0,
  behavior: 'smooth',
})

    // Small delay so the user notices it restarted
    setTimeout(() => {
      paused = false
    }, 700)
  }, 2500)
} else {
  container.scrollTop += 1
}
  }, 60)

  const enter = () => (paused = true)
  const leave = () => (paused = false)

  container.addEventListener('mouseenter', enter)
  container.addEventListener('mouseleave', leave)

  return () => {
    clearInterval(interval)
    container.removeEventListener('mouseenter', enter)
    container.removeEventListener('mouseleave', leave)
  }
}, [])
  return (
    <>
      <section className="bg-slate-50 pt-14 pb-16 lg:pt-16 lg:pb-20">
        <div className="container-page">
          <div className="grid items-stretch gap-10 lg:grid-cols-[260px_1fr]">
            {/* Portrait */}
          <div className="overflow-hidden rounded-2xl bg-white shadow-card border border-slate-200 h-fit">

  {/* Image */}
  <img
    src={hocImage}
    alt="Head of Centre"
    className="w-full h-[285px] object-cover object-top"
  />

  {/* Blue Text Strip */}
 <div className="bg-navy px-0 py-0 text-center">

   <h3 className="text-lg font-semibold text-white whitespace-nowrap">
  Prof. Subhendu Sekhar Bag
</h3>

    <p className="mt-2 text-sm text-slate-300">
      Head of Centre
    </p>

    <p className="text-sm text-slate-300">
      Central Instruments Facility
    </p>

    <p className="text-sm text-slate-300">
      IIT Guwahati
    </p>

  </div>

</div>


            {/* Message Card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card lg:p-10"
            >
              <Quote className="h-8 w-8 text-gold/40" />

              <span className="mt-3 block text-xs font-semibold uppercase tracking-[0.18em] text-iitblue">
                Message from the Head of Centre
              </span>

              {/* Short Preview */}
             <div
  ref={scrollRef}
  className="mt-5 h-[170px] overflow-hidden pr-2"
>
  <div className="space-y-5 text-[15px] leading-8 text-slate-600">

    <p>
      With great pride and responsibility, I welcome you to the Central
      Instruments Facility (CIF) at IIT Guwahati. Since its establishment,
      CIF has been envisioned not only as a center of front-line analytical
      and characterization instrumentation but also as a catalyst for
      inclusive and sustainable scientific progress.
    </p>

    <p>
      Rooted in the principle of progressive utilization of resources,
      CIF strives to ensure that advanced research infrastructure is
      shared equitably and ethically among all stakeholders—students,
      faculty, researchers and external collaborators alike.
    </p>

    <p>
      Over the years, CIF has expanded its portfolio of sophisticated
      instruments, catering to diverse research needs across disciplines.
      Our commitment extends beyond IIT Guwahati to industries,
      institutions and researchers throughout the region.
    </p>

    <p>
      Guided by global standards and continuous improvement, we remain
      committed to providing advanced facilities, expert technical support,
      training programmes and research excellence.
    </p>

    <p>
      I invite all members of the scientific community to make the best use
      of IIT Guwahati's Central Instruments Facility and work together to
      advance knowledge and innovation.
    </p>

  </div>
</div>
              <button
                onClick={() => setOpen(true)}
                className="mt-6 rounded-lg bg-iitblue px-5 py-2 text-white transition hover:bg-navy"
              >
                Read More
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Popup */}
      {/* Full Message Modal */}
<AnimatePresence>
  {open && (
    <>
      {/* Background */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setOpen(false)}
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-md"
      />

      {/* Modal Wrapper */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      >
        {/* Modal */}
        <motion.div
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.95 }}
          transition={{ duration: 0.25 }}
          onClick={(e) => e.stopPropagation()}
          className="relative flex max-h-[88vh] w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        >
          {/* Close Button */}
          <button
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="absolute right-5 top-5 z-20 rounded-full bg-white/90 p-2 text-slate-600 shadow-sm transition hover:bg-slate-100"
          >
            <X className="h-6 w-6" />
          </button>

          {/* =========================================================
              TWO-COLUMN MODAL
              LEFT = STATIC
              RIGHT = SCROLLABLE
              ========================================================= */}
          <div className="grid min-h-0 w-full lg:grid-cols-[280px_minmax(0,1fr)]">

            {/* =======================================================
                LEFT SIDE — STATIC IMAGE + DETAILS
                ======================================================= */}
            <div className="flex min-h-0 flex-col justify-center border-b border-slate-200 bg-slate-50 p-6 lg:border-b-0 lg:border-r lg:p-8">
              <img
                src={hocImage}
                alt="Head of Centre"
                className="mx-auto h-72 w-full max-w-[240px] rounded-xl object-cover shadow-lg lg:h-80"
              />

              <div className="mt-6 text-center">
                <h3 className="font-display text-xl font-bold text-navy">
                  Prof. Subhendu Sekhar Bag
                </h3>

                <p className="mt-2 text-sm text-slate-600">
                  Head of Centre
                </p>

                <p className="text-sm text-slate-600">
                  Central Instruments Facility
                </p>

                <p className="text-sm text-slate-600">
                  IIT Guwahati
                </p>
              </div>
            </div>

            {/* =======================================================
                RIGHT SIDE — ONLY THIS PART SCROLLS
                ======================================================= */}
            <div className="min-h-0 overflow-y-auto">
              <div className="p-7 sm:p-9 lg:p-10">

                <Quote className="h-10 w-10 text-gold/40" />

                <h2 className="mt-3 pr-10 font-display text-2xl font-bold text-navy sm:text-3xl">
                  Message from the Head of Centre
                </h2>

                <div className="mt-8 space-y-6 text-[16px] leading-8 text-slate-700 text-justify">

                  <p>
                    With great pride and responsibility, I welcome you
                    to the Central Instruments Facility (CIF) at IIT
                    Guwahati. Since its establishment, CIF has been
                    envisioned not only as a center of front-line
                    analytical and characterization instrumentation but
                    also as a catalyst for inclusive and sustainable
                    scientific progress.
                  </p>

                  <p>
                    Rooted in the principle of progressive utilization
                    of resources, CIF strives to ensure that advanced
                    research infrastructure is shared equitably and
                    ethically among all stakeholders—students, faculty,
                    researchers, and external collaborators alike. We
                    believe that the true value of scientific resources
                    is realized when access is broad, collaborations are
                    fostered, and innovation serves the greater good of
                    society.
                  </p>

                  <p>
                    Over the years, CIF has expanded its portfolio of
                    sophisticated instruments, catering to diverse
                    research needs across disciplines. Our commitment
                    extends beyond IIT Guwahati, as we actively support
                    regional institutions, start-ups, and industries,
                    particularly in the North-East, thereby nurturing a
                    resilient and vibrant scientific ecosystem.
                  </p>

                  <p>
                    Guided by global standards and a benevolent spirit
                    of continuous improvement, we pursue providing
                    comprehensive training, maintaining operational
                    excellence, and upgrading our facilities to meet
                    emerging scientific challenges. Our mission aligns
                    with a vision where scientific advancement and
                    social welfare progress hand in hand, building a
                    future that is inclusive, ethical, and sustainable.
                  </p>

                  <p>
                    I invite all members of the scientific community to
                    engage deeply with IITG-CIF&apos;s resources and
                    expertise. Together, let us advance knowledge,
                    inspire innovation, and contribute meaningfully to
                    the collective well-being of society.
                  </p>

                </div>

                {/* Signature */}
                <div className="mt-10 border-t border-slate-200 pt-6">
                  <p className="font-display text-lg font-bold text-navy">
                    Prof. Subhendu Sekhar Bag
                  </p>

                  <p className="mt-1 text-sm text-slate-600">
                    Head of Centre
                  </p>

                  <p className="text-sm text-slate-600">
                    Central Instruments Facility
                  </p>

                  <p className="text-sm text-slate-600">
                    IIT Guwahati
                  </p>
                </div>

              </div>
            </div>

          </div>
        </motion.div>
      </motion.div>
    </>
  )}
</AnimatePresence>
    </>
  )
}