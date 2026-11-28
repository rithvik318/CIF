import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Target, Compass, CheckCircle2, X } from 'lucide-react'

const missionPoints = [
  'To provide state-of-the-art analytical instrumentation and expert technical support for cutting-edge research in science, engineering, and technology.',
  'To serve as a national hub for collaborative research by offering access to premier instrumentation for academic institutions, R&D organizations, and industries.',
  'To strengthen the scientific ecosystem of the North-East by supporting regional universities, colleges, and startups in their pursuit of high-quality research and innovation.',
  'To promote hands-on training, workshops, and skill-building initiatives for researchers, students, and professionals in advanced scientific techniques.',
  'To continuously upgrade and expand facilities in response to emerging research needs and global scientific trends.',
]

export default function VisionMission() {
  const [openVision, setOpenVision] = useState(false)
  const [openMission, setOpenMission] = useState(false)

  return (
    <>
      <section className="border-y border-slate-200 bg-slate-50 py-14 lg:py-16">
        <div className="container-page grid gap-6 lg:grid-cols-2">

          {/* Vision */}
          <div className="rounded-xl border border-slate-200 bg-white p-8">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-lg bg-iitblue-light text-iitblue">
                <Compass className="h-5 w-5" />
              </span>

              <h2 className="font-display text-xl font-bold text-navy">
                Vision
              </h2>
            </div>

            <span className="mt-4 block h-0.5 w-12 bg-gold" />

            <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
             To be a world-class center of excellence in scientific
                    instrumentation and analytical research, fostering
                    innovation, interdisciplinary collaboration, and impactful
                    discoveries that contribute meaningfully to India's
                    scientific growth—with a special focus on empowering the
                    North-East region through advanced research infrastructure
                    and capacity building......
            </p>

            <button
              onClick={() => setOpenVision(true)}
              className="mt-6 rounded-lg bg-iitblue px-5 py-2 text-white transition hover:bg-navy"
            >
              Read More
            </button>
          </div>

          {/* Mission */}
          <div className="rounded-xl border border-slate-200 bg-white p-8">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-lg bg-gold/15 text-gold-dark">
                <Target className="h-5 w-5" />
              </span>

              <h2 className="font-display text-xl font-bold text-navy">
                Mission
              </h2>
            </div>

            <span className="mt-4 block h-0.5 w-12 bg-gold" />

            <ul className="mt-4 space-y-2.5">
              {missionPoints.slice(0, 2).map((p) => (
                <li
                  key={p}
                  className="flex items-start gap-2.5 text-[15px] leading-relaxed text-slate-600"
                >
                  <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-iitblue" />
                  {p}
                </li>
              ))}
            </ul>

            <button
              onClick={() => setOpenMission(true)}
              className="mt-6 rounded-lg bg-iitblue px-5 py-2 text-white transition hover:bg-navy"
            >
              Read More
            </button>
          </div>

        </div>
      </section>

      {/* Vision Popup */}
      <AnimatePresence>
        {openVision && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpenVision(false)}
            />

            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center p-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-10 shadow-2xl"
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
              >
                <button
                  onClick={() => setOpenVision(false)}
                  className="absolute right-6 top-6 rounded-full p-2 hover:bg-slate-100"
                >
                  <X className="h-6 w-6" />
                </button>

                <h2 className="text-3xl font-bold text-navy">
                  Our Vision
                </h2>

                <div className="mt-8 text-[16px] leading-8 text-slate-700 text-justify">
                  <p>
                    To be a world-class center of excellence in scientific
                    instrumentation and analytical research, fostering
                    innovation, interdisciplinary collaboration, and impactful
                    discoveries that contribute meaningfully to India's
                    scientific growth—with a special focus on empowering the
                    North-East region through advanced research infrastructure
                    and capacity building.
                  </p>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Mission Popup */}
      <AnimatePresence>
        {openMission && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpenMission(false)}
            />

            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center p-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-10 shadow-2xl"
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
              >
                <button
                  onClick={() => setOpenMission(false)}
                  className="absolute right-6 top-6 rounded-full p-2 hover:bg-slate-100"
                >
                  <X className="h-6 w-6" />
                </button>

                <h2 className="text-3xl font-bold text-navy">
                  Our Mission
                </h2>

                <ul className="mt-8 space-y-5">
                  {missionPoints.map((p) => (
                    <li
                      key={p}
                      className="flex gap-3 text-[16px] leading-8 text-slate-700"
                    >
                      <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-iitblue" />
                      {p}
                    </li>
                  ))}
                </ul>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}