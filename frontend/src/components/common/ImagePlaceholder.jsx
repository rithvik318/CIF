import { ImageIcon } from 'lucide-react'
import { gradientFromSeed } from '@/utils/format'

// Phase 1 has no real image assets. This renders a clean, intentional
// gradient placeholder seeded by the label so each item looks distinct.
// In Phase 2, swap this for a real <img src={...} />.
export default function ImagePlaceholder({
  seed = '',
  label,
  icon: Icon = ImageIcon,
  className = '',
  showLabel = true,
}) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ background: gradientFromSeed(seed || label) }}
      role="img"
      aria-label={label || 'image placeholder'}
    >
      {/* subtle grid texture */}
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />
      <div className="relative flex flex-col items-center gap-2 px-4 text-center text-white/90">
        <Icon className="h-8 w-8" strokeWidth={1.5} />
        {showLabel && label && (
          <span className="text-xs font-medium tracking-wide">{label}</span>
        )}
      </div>
    </div>
  )
}
