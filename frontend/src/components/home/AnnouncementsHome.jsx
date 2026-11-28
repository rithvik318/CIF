import { useState, useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

import {
  Megaphone,
  FileText,
  ChevronRight,
  X
} from 'lucide-react'
import { announcementService, fileUrl } from '@/services'
import { useApi } from '@/hooks/useApi'
import { formatDate } from '@/utils/format'

export default function AnnouncementsHome() {
  const { data, loading } = useApi(() => announcementService.list({ limit: 6 }))
  const items = data?.items ?? []
const [selected, setSelected] = useState(null)
const listRef = useRef(null)
useEffect(() => {
  const list = listRef.current
  if (!list) return

  let animationId
  let paused = false

  const start = () => {
    const step = () => {
      if (!paused && !selected) {
        list.scrollTop += 0.5

        if (list.scrollTop >= list.scrollHeight - list.clientHeight) {
          list.scrollTop = 0
        }
      }

      animationId = requestAnimationFrame(step)
    }

    animationId = requestAnimationFrame(step)
  }

  const enter = () => {
    paused = true
  }

  const leave = () => {
    paused = false
  }

  list.addEventListener('mouseenter', enter)
  list.addEventListener('mouseleave', leave)

  start()

  return () => {
    cancelAnimationFrame(animationId)
    list.removeEventListener('mouseenter', enter)
    list.removeEventListener('mouseleave', leave)
  }
}, [selected])
  return (
  <section className="h-full">
  <div className="h-full rounded-2xl border border-slate-200 bg-slate-50 p-8 shadow-sm">
        <div className="mb-8 flex items-end justify-between border-b border-slate-200 pb-4">
          <div>
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-iitblue">
              <Megaphone className="h-3.5 w-3.5" /> Notices
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold text-navy">Announcements</h2>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-16 rounded-lg skeleton" />)}</div>
        ) : items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-white py-12 text-center text-sm text-slate-400">No announcements.</p>
        ) : (
        <div className="ticker h-[170px] overflow-hidden rounded-xl border border-slate-200 bg-white">
  <div className="ticker-track">
    {[...items, ...items].map((a, index) => {
      const d = new Date(a.publicationDate)

      return (
        <div
          key={`${a.id}-${index}`}
          onClick={() => setSelected(a)}
          className="cursor-pointer border-b border-slate-200"
        >
          <div className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-iitblue-light text-center">
              <span className="text-base font-bold leading-none text-iitblue">
                {d.getDate()}
              </span>
              <span className="text-[9px] uppercase text-slate-500">
                {d.toLocaleString('en-IN', { month: 'short' })}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-navy">
                {a.title}
              </p>

              {a.description && (
                <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">
                  {a.description}
                </p>
              )}

              <p className="mt-1 text-xs text-slate-400">
                {formatDate(a.publicationDate)}
              </p>
            </div>

            {a.pdfUrl ? (
              <span className="hidden shrink-0 items-center gap-1 rounded-md bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 sm:flex">
                <FileText className="h-3.5 w-3.5" />
                PDF
              </span>
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
            )}
          </div>
        </div>
      )
    })}
  </div>
</div>
        )}
      </div>
      <AnimatePresence>
  {selected && (
    <>
      <motion.div
        className="fixed inset-0 z-50 bg-black/50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setSelected(null)}
      />

    <motion.div
  className="fixed inset-0 z-50 flex items-center justify-center p-6"
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  exit={{ opacity: 0 }}
>
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.95 }}
    transition={{ duration: 0.2 }}
    className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl"
  >
        <div className="flex items-center justify-between border-b px-6 py-4">

          <h2 className="text-2xl font-bold text-navy">
            {selected.title}
          </h2>

          <button
            onClick={() => setSelected(null)}
            className="rounded-full p-2 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>

        </div>

        <div className="max-h-[70vh] overflow-y-auto p-6">

          <p className="mb-4 text-sm text-slate-500">
            {formatDate(selected.publicationDate)}
          </p>

          <div className="whitespace-pre-wrap leading-7 text-slate-700">
            {selected.description}
          </div>

          {selected.pdfUrl && (
            <a
              href={fileUrl(selected.pdfUrl)}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center rounded-lg bg-iitblue px-4 py-2 font-medium text-white hover:bg-navy"
            >
              <FileText className="mr-2 h-4 w-4" />
              View PDF
            </a>
          )}

        </div>
      </motion.div>
      </motion.div>
    </>
  )}
</AnimatePresence>
    </section>
  )
}
