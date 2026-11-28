import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import Button from '@/components/ui/Button'
import heroImage from '@/assets/images/cif-building.jpg'
import heroImage1 from '@/assets/images/cif-building.png'

// Institutional image slider — elegant, academic, moderate height (not a
// full-screen startup landing page). Real CIF imagery drops into each slide.
const slides = [
  {
    image: heroImage,
    position: '100% 85%',
    label: 'CIF Building',
    title: 'Central Instruments Facility',
    text: 'A centralised research facility at IIT Guwahati offering advanced analytical instrumentation.',
  },
  {
    image: heroImage1,
    position: '80% 50%',
    label: 'Laboratory',
    title: 'Advanced Instrumentation',
    text: 'State-of-the-art instruments supported by experienced technical staff.',
  },
]

export default function Hero() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 6000)
    return () => clearInterval(t)
  }, [])
  const go = (d) => setI((n) => (n + d + slides.length) % slides.length)
  const s = slides[i]

  return (
    <section className="relative overflow-hidden bg-slate-900">
    <div className="relative h-[280px] sm:h-[330px] lg:h-[380px] overflow-hidden">
  <AnimatePresence mode="sync">
   <motion.div
      key={i}
      initial={{
        opacity: 0,
        scale: 1.08
      }}
      animate={{
        opacity: 1,
        scale: 1
      }}
      exit={{
        opacity: 0,
        scale: 0.98
      }}
     transition={{
    duration:1.2
}}
      className="absolute inset-0"
    >
      {/* Hero Image */}
 <motion.img
  src={s.image}
  alt={s.label}
  className="absolute inset-0 h-full w-full object-cover blur-[1.2px]"
  style={{ objectPosition: s.position }}
  animate={{
    scale: [1, 1.06, 1],
  }}
  transition={{
    duration: 18,
    repeat: Infinity,
    ease: "easeInOut",
  }}
/>
<div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-black/35" />

      {/* Overlay — subtle, only for text legibility (no heavy blue mask). */}
   <div className="absolute inset-0 overflow-hidden">

  {/* Gentle bottom-up scrim so the centered text stays readable without
      darkening or tinting the whole image. */}
  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent" />

</div>

      {/* Center Content */}
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
        <span className="text-2xl font-bold uppercase tracking-[0.25em] text-gold-light [text-shadow:2px_2px_4px_rgba(0,0,0,0.85)] sm:text-3xl lg:text-4xl">
  IIT GUWAHATI
</span>

       <motion.h1
  initial={{
    opacity: 0,
    y: 30
  }}
  animate={{
    opacity: 1,
    y: 0
  }}
  transition={{
    delay: 0.3,
    duration: 0.8
  }} className="mt-4 font-display text-2xl font-bold text-white [text-shadow:2px_2px_4px_rgba(0,0,0,0.9)] sm:text-3xl lg:text-4xl">
          {s.title}
       </motion.h1>

<motion.p
  initial={{
    opacity: 0,
    y: 25
  }}
  animate={{
    opacity: 1,
    y: 0
  }}
  transition={{
    delay: 0.45,
    duration: 0.7
  }}
  className="mt-5 max-w-3xl text-base font-semibold text-white [text-shadow:1px_1px_3px_rgba(0,0,0,0.9)] sm:text-lg"
>
  {s.text}
</motion.p>



       <motion.div
  initial={{
    opacity: 0,
    y: 25
  }}
  animate={{
    opacity: 1,
    y: 0
  }}
  transition={{
    delay: 0.6,
    duration: 0.7
  }}
  className="mt-8 flex flex-wrap justify-center gap-4"
>
          <Button to="/instruments" size="lg">
            Book Instrument <ArrowRight className="h-5 w-5" />
          </Button>

          <Button
            to="/instrument-booking-guidance"
            variant="outlineLight"
            size="lg"
          >
            Booking Guidance
          </Button>
        </motion.div>
      </div>
    </motion.div>
  </AnimatePresence>

  {/* Slider Controls */}
  <div className="absolute bottom-6 left-0 right-0 z-20">
    <div className="container-page flex items-center">
      <div className="flex gap-2">
        {slides.map((_, n) => (
          <button
            key={n}
            onClick={() => setI(n)}
            aria-label={`Slide ${n + 1}`}
            className={`h-2 rounded-full transition-all ${
              n === i
                ? 'w-8 bg-gold'
                : 'w-3 bg-white/50 hover:bg-white'
            }`}
          />
        ))}
      </div>

      <div className="ml-auto flex gap-2">
        <button
          onClick={() => go(-1)}
          className="grid h-10 w-10 place-items-center rounded-full border border-white/40 bg-black/20 text-white backdrop-blur-sm hover:bg-black/40"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          onClick={() => go(1)}
          className="grid h-10 w-10 place-items-center rounded-full border border-white/40 bg-black/20 text-white backdrop-blur-sm hover:bg-black/40"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  </div>
</div>
     <motion.div
  animate={{
    backgroundPosition: [
      "0% 50%",
      "100% 50%",
      "0% 50%"
    ]
  }}
  transition={{
    duration: 6,
    repeat: Infinity,
    ease: "linear"
  }}
  className="h-1 bg-[length:200%_100%] bg-gradient-to-r from-iitblue via-gold to-iitblue"
/>
    </section>
  )
}
