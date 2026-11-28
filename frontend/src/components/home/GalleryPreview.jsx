import { Link } from 'react-router-dom'
import { ImageIcon, ArrowRight } from 'lucide-react'
import { galleryService, fileUrl } from '@/services'
import { useApi } from '@/hooks/useApi'

export default function GalleryPreview() {
  const { data, loading } = useApi(() => galleryService.list({ limit: 4 }))
  const images = (data?.items ?? []).filter((g) => g.imageUrl).slice(0, 4)

  return (
    <section className="bg-white py-14 lg:py-16">
      <div className="container-page">
        <div className="mb-8 flex items-end justify-between border-b border-slate-200 pb-4">
          <div>
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-iitblue">
              <ImageIcon className="h-3.5 w-3.5" /> Gallery
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold text-navy">Glimpses of the Facility</h2>
          </div>
          <Link to="/gallery" className="flex items-center gap-1 text-sm font-semibold text-iitblue hover:text-iitblue-dark">
            View Gallery <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <div key={i} className="aspect-square rounded-lg skeleton" />)}
          </div>
        ) : images.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-400">No gallery images yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((img) => (
              <Link key={img.id} to="/gallery" className="group relative aspect-square overflow-hidden rounded-lg ring-1 ring-slate-200">
                <img src={fileUrl(img.imageUrl)} alt={img.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-navy/0 transition group-hover:bg-navy/20" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
