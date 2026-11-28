import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import iitgLogo from '@/assets/logos/iitg-logo.svg'
import { TypeAnimation } from "react-type-animation";
// Institutional emblem + wordmark. `tone` adapts colour for dark vs light
// backgrounds. This is an original placeholder mark — drop the official
// IIT Guwahati logo asset in place of the <svg> emblem when available.
export default function Logo({ tone = 'light', compact = false, size = 'md' }) {
  const titleColor = tone === 'light' ? 'text-white' : 'text-navy'
  const subColor = tone === 'light' ? 'text-slate-300' : 'text-slate-500'
  const box = size === 'lg' ? 'h-14 w-14' : 'h-11 w-11'
  const emblem = size === 'lg' ? 'h-12 w-12' : 'h-9 w-9'
  const titleText = size === 'lg'
  ? 'text-[16px] sm:text-[22px]'
  : 'text-sm'
 const subText = size === 'lg'
  ? 'text-[12px] sm:text-sm'
  : 'text-xs'

  return (
    <Link to="/" className="group flex items-center gap-4" aria-label="CIF home">
      <span
       className={`flex ${box} shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-gold/50 transition group-hover:ring-gold`}
      >
   <motion.img
  src={iitgLogo}
  alt="IIT Guwahati"
  className={`${emblem} object-contain`}
  initial={{
    opacity: 0,
    scale: 0.85,
    rotate: -8
  }}
  animate={{
    opacity: 1,
    scale: 1,
    rotate: 0
  }}
  transition={{
    duration: 0.7
  }}
/>
      </span>
      {!compact && (
    <span className="leading-[1.2]">

 

<TypeAnimation
  sequence={[
    "Central Instruments Facility",
    2000,      // Wait 1.5 seconds after typing
    "",         // Delete the text
    500        // Wait 0.5 seconds before typing again
  ]}
  speed={3}   // Faster typing
  deletionSpeed={60} // Slower deletion
  repeat={Infinity}
  cursor={true}
  wrapper="span"
  className={`block font-display font-semibold tracking-tight ${titleText} ${titleColor}`}
/>
<motion.span
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  transition={{
    delay: 0.5,
    duration: 0.4
  }}
  className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-gold"
>
  For External Institutions
</motion.span>
  <motion.span
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{
      delay: 0.8,
      duration: 0.5
    }}
    className={`block ${subText} ${subColor}`}
  >
    Indian Institute of Technology Guwahati
  </motion.span>

</span>
      )}
    </Link>
  )
}
