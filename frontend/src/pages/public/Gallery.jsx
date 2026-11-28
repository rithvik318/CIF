import { useState, useEffect } from 'react'
import { ImageIcon, Maximize2 } from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import ImagePlaceholder from '@/components/common/ImagePlaceholder'
import Lightbox from '@/components/common/Lightbox'
import { galleryService, fileUrl } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'

export default function Gallery() {
  const { data, loading, error, refetch } = useApi(() => galleryService.list({ limit: 100 }))
  const images = data?.items ?? []

 const [activeId, setActiveId] = useState(null)
const [zoom, setZoom] = useState(false)
const [paused, setPaused] = useState(false)

  // default the featured image to the first once loaded
  useEffect(() => {
    if (images.length && activeId == null) setActiveId(images[0].id)
  }, [images, activeId])
useEffect(() => {
    if (!images.length || paused) return

    const timer = setInterval(() => {
        setActiveId((current) => {
            const index = images.findIndex((img) => img.id === current)
            const next = (index + 1) % images.length
            return images[next].id
        })
    }, 5000)

    return () => clearInterval(timer)
}, [images, activeId, paused])
  const active = images.find((i) => i.id === activeId) || images[0] || null

  return (
    <>
      <PageHero
        icon={ImageIcon}
        title="Gallery"
        subtitle="Glimpses of the facility, instruments, events, and training programmes."
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Gallery' }]}
      />

      <section className="py-14 sm:py-18">
        <div className="container-page">
          {loading ? (
            <LoadingBlock label="Loading gallery…" />
          ) : error ? (
            <ErrorBlock error={error} onRetry={refetch} />
          ) : images.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">No gallery images available.</p>
          ) : (
           <div className="space-y-8">
              {/* Featured preview */}
              <div>
              <button
    onMouseEnter={() => setPaused(true)}
    onMouseLeave={() => setPaused(false)}
                  onClick={() => active?.imageUrl && setZoom(true)}
                className="group relative block w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-card"
                >
                  {active?.imageUrl ? (
                    <img
                      src={fileUrl(active.imageUrl)}
                      alt={active.title}
                     className="aspect-[16/7] w-full object-cover"
                    />
                  ) : (
                    <ImagePlaceholder seed={active?.title} label={active?.title} icon={ImageIcon} showLabel={false} className="aspect-[16/10] w-full" />
                  )}
                  {active?.imageUrl && (
                    <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-navy opacity-0 shadow-sm backdrop-blur transition group-hover:opacity-100">
                      <Maximize2 className="h-4 w-4" />
                    </span>
                  )}
                </button>
                {active && (
                  <div className="mt-4">
                    <h2 className="font-display text-lg font-bold text-navy">{active.title}</h2>
                    {active.description && <p className="mt-1 text-sm leading-relaxed text-slate-600">{active.description}</p>}
                  </div>
                )}
              </div>

              {/* Thumbnail strip */}
             <div className="mt-8">
    <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
        {images.length} Images
    </p>

    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {images.map((img) => (
            <button
                key={img.id}
                onClick={() => setActiveId(img.id)}
                className={`overflow-hidden rounded-xl ring-2 transition ${
                    img.id === active?.id
                        ? 'ring-iitblue'
                        : 'ring-transparent hover:ring-slate-300'
                }`}
            >
                {img.imageUrl ? (
                    <img
                        src={fileUrl(img.imageUrl)}
                        alt={img.title}
                        loading="lazy"
                        className="aspect-video w-full object-cover"
                    />
                ) : (
                    <ImagePlaceholder
                        seed={img.title}
                        label={img.title}
                        icon={ImageIcon}
                        showLabel={false}
                        className="aspect-video"
                    />
                )}
            </button>
        ))}
    </div>
</div>
              </div>
          )}
        </div>
      </section>

      <Lightbox
        open={zoom}
        onClose={() => setZoom(false)}
        src={active?.imageUrl ? fileUrl(active.imageUrl) : undefined}
        seed={active?.title}
        label={active?.title}
        title={active?.title}
        description={active?.description}
        icon={ImageIcon}
      />
    </>
  )
}
