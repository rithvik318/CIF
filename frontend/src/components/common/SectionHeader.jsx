import { motion } from 'framer-motion'

// Consistent premium section header: eyebrow · title · optional description.
export default function SectionHeader({ eyebrow, title, description, align = 'center', icon: Icon, className = '' }) {
  const centered = align === 'center'
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.5 }}
      className={`${centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'} ${className}`}
    >
      {eyebrow && (
        <span className="eyebrow">
          {Icon && <Icon className="h-3.5 w-3.5" />} {eyebrow}
        </span>
      )}
      <h2 className="mt-3 font-display text-display-sm font-bold text-navy">{title}</h2>
      <span className={`mt-4 block h-1 w-16 rounded-full bg-gold ${centered ? 'mx-auto' : ''}`} />
      {description && <p className="mt-5 text-[15px] leading-relaxed text-slate-600">{description}</p>}
    </motion.div>
  )
}
