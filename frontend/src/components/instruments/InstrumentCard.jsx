import { Link } from 'react-router-dom'
import { ArrowRight, Hash, Tag, Microscope } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import ImagePlaceholder from '@/components/common/ImagePlaceholder'
import { availabilityStyles } from '@/utils/format'
import { fileUrl } from '@/services'
import ClickableImage from '@/components/common/ClickableImage'
import { motion } from 'framer-motion'
export default function InstrumentCard({ instrument }) {
  const { id, name, code, type, availability, primaryImageUrl } = instrument

  return (
    <Link
      to={`/instruments/${id}`}
      className="
group
relative
overflow-hidden
flex
h-full
flex-col
rounded-2xl
border
border-slate-200
bg-white
shadow-card
transition-all
duration-500
hover:-translate-y-3
hover:border-gold
hover:shadow-[0_20px_50px_rgba(8,26,56,.18)]
"
    >
      {/* Preview image + availability */}
      <div className="relative overflow-hidden">
 <motion.div
  animate={{
    left: ["-120%", "150%", "150%"]
  }}
  transition={{
    duration: 5,
    repeat: Infinity,
    ease: "linear"
  }}
  className="
absolute
top-0
z-20
h-full
w-1/2
bg-gradient-to-r
from-transparent
via-white/20
to-transparent
skew-x-[-20deg]
"
/>
        {primaryImageUrl ? (
  <ClickableImage
    src={fileUrl(primaryImageUrl)}
    alt={name}
    title={name}
  >
  <motion.img
  src={fileUrl(primaryImageUrl)}
  alt={name}
  loading="lazy"
  className="aspect-[4/3] w-full object-cover"
  whileHover={{
    scale: 1.1,
    rotate: 0.5
  }}
  transition={{
    duration: 0.45,
    ease: "easeOut"
  }}
/>
  </ClickableImage>
) : (
          <ImagePlaceholder
            seed={name}
            label={code}
            icon={Microscope}
            showLabel={false}
            className="aspect-[4/3] w-full transition duration-500 group-hover:scale-110
group-hover:rotate-[0.5deg]"
          />
        )}
        <span className="
absolute
inset-0
bg-gradient-to-t
from-[#081A38]/70
via-[#081A38]/15
to-transparent
opacity-0
transition-all
duration-500
group-hover:opacity-100
" />
      <motion.div
  whileHover={{
    scale: 1.08
  }}
  transition={{
    type: "spring",
    stiffness: 300
  }}
  className="absolute left-3 top-3"
>
  <Badge className={availabilityStyles[availability]}>
    <span className="h-1.5 w-1.5 rounded-full bg-current" />
    {availability}
  </Badge>
</motion.div>
        <span className="absolute right-3 top-3 grid h-9 w-9 translate-y-1 place-items-center rounded-full bg-white/90 text-iitblue opacity-0 shadow-sm backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-iitblue">
          <Tag className="h-3.5 w-3.5" /> {type}
        </span>
        <h3 className="mt-1.5 line-clamp-2 min-h-[2.75rem] font-display text-base font-bold leading-snug text-navy">
          {name}
        </h3>
        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <Hash className="h-3.5 w-3.5" />
          <span className="font-medium text-slate-600">{code}</span>
        </div>

        <span className="mt-auto inline-flex items-center gap-1.5 border-t border-slate-100 pt-4 text-sm font-semibold text-iitblue">
          View Details
        <motion.div
  animate={{
    x: [0, 4, 0]
  }}
  transition={{
    duration: 0.8,
    repeat: Infinity,
    repeatDelay: 2
  }}
>
  <ArrowRight className="h-4 w-4" />
</motion.div>
        </span>
      </div>
    </Link>
  )
}
