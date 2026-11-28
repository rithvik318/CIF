import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Image as ImageFallback } from 'lucide-react'
import ImagePlaceholder from '@/components/common/ImagePlaceholder'
import { fileUrl } from '@/services/_client'

// Full-screen image preview. Pass a real `src` when available; otherwise it
// shows the deterministic ImagePlaceholder (seed/label/icon) enlarged.
export default function Lightbox({ open, onClose, src, seed, label, title, description, icon = ImageFallback }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 p-6 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <button
            onClick={onClose}
           className="absolute right-6 top-6 z-20 grid h-12 w-12 place-items-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
            aria-label="Close preview"
          >
            <X className="h-5 w-5" />
          </button>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[92vh] w-[95vw] max-w-7xl items-center justify-center overflow-hidden rounded-2xl bg-slate-950"
          >
            {src ? (
  <img
    src={fileUrl(src)}
    alt={title || ''}
    className="max-h-[90vh] max-w-full object-contain select-none"
    draggable={false}
    onError={(e) => {
      console.error('Lightbox image failed to load:', src)
      console.error('Resolved URL:', fileUrl(src))
      e.currentTarget.style.display = 'none'
    }}
  />
) : (
              <ImagePlaceholder seed={seed || title} label={label || title} icon={icon} className="aspect-video w-full" />
            )}
            {(title || description) && (
             <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-8 py-6 text-white">
  {title && (
    <h3 className="text-xl font-semibold">
      {title}
    </h3>
  )}

  {description && (
    <p className="mt-2 text-sm text-slate-300">
      {description}
    </p>
  )}
</div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
