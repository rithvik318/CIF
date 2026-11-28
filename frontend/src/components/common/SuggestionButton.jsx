import { useState, useRef, useEffect } from 'react'
import { MessageSquarePlus, X, Send, Check } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { suggestionService } from '@/services'

const POS_KEY = 'cif_suggestion_btn_pos'

// Floating, draggable suggestion button. Authenticated students only (hidden for
// visitors and admins). Position persists across navigation via in-memory state
// seeded from a module-scope cache (no browser storage used in artifacts).
let cachedPos = null
try {
  // sessionStorage may be unavailable in some embeds; guard it.
  const raw = typeof sessionStorage !== 'undefined' && sessionStorage.getItem(POS_KEY)
  if (raw) cachedPos = JSON.parse(raw)
} catch { /* ignore */ }

export default function SuggestionButton() {
  const { isLoggedIn, isAdmin } = useAuth()
  const [pos, setPos] = useState(cachedPos || { x: null, y: null })
  const [open, setOpen] = useState(false)
  const drag = useRef({ active: false, moved: false, dx: 0, dy: 0 })

  useEffect(() => {
    cachedPos = pos
    try { if (pos.x != null) sessionStorage.setItem(POS_KEY, JSON.stringify(pos)) } catch { /* ignore */ }
  }, [pos])

  const onDown = (e) => {
    const p = e.touches ? e.touches[0] : e
    const rect = e.currentTarget.getBoundingClientRect()
    drag.current = { active: true, moved: false, dx: p.clientX - rect.left, dy: p.clientY - rect.top }
  }
  const onMove = (e) => {
    if (!drag.current.active) return
    const p = e.touches ? e.touches[0] : e
    drag.current.moved = true
    const x = Math.min(window.innerWidth - 60, Math.max(8, p.clientX - drag.current.dx))
    const y = Math.min(window.innerHeight - 60, Math.max(8, p.clientY - drag.current.dy))
    setPos({ x, y })
  }
  const onUp = () => { drag.current.active = false }

  useEffect(() => {
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onUp)
    }
  })

  if (!isLoggedIn || isAdmin) return null

  const style = pos.x == null
    ? { right: '1.5rem', bottom: '1.5rem' }
    : { left: pos.x, top: pos.y }

  return (
    <>
      <button
        onMouseDown={onDown}
        onTouchStart={onDown}
        onClick={() => { if (!drag.current.moved) setOpen(true) }}
        style={{ position: 'fixed', ...style, zIndex: 60 }}
        title="Send a suggestion"
        aria-label="Send a suggestion"
        className="grid h-12 w-12 cursor-grab place-items-center rounded-full bg-iitblue text-white shadow-float transition hover:bg-iitblue-dark active:cursor-grabbing"
      >
        <MessageSquarePlus className="h-5 w-5" />
      </button>
      {open && <SuggestionModal onClose={() => setOpen(false)} />}
    </>
  )
}

function SuggestionModal({ onClose }) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    setError('')
    if (!body.trim()) return setError('Please enter your suggestion.')
    setBusy(true)
    try {
      await suggestionService.submit({ title: title.trim() || undefined, body: body.trim() })
      setDone(true)
    } catch (err) {
      setError(err.message || 'Could not submit. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-navy/40 p-4 sm:items-center" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-float" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-navy">Share a suggestion</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-navy"><X className="h-5 w-5" /></button>
        </div>

        {done ? (
          <div className="py-8 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-emerald-600">
              <Check className="h-6 w-6" />
            </span>
            <p className="mt-4 font-semibold text-navy">Thank you!</p>
            <p className="mt-1 text-sm text-slate-500">Your suggestion was submitted anonymously.</p>
            <button onClick={onClose} className="mt-5 rounded-lg bg-iitblue px-4 py-2 text-sm font-semibold text-white hover:bg-iitblue-dark">Close</button>
          </div>
        ) : (
          <>
            <div className="mt-4 space-y-3">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={150}
                placeholder="Title (optional)"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20"
              />
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={2000}
                rows={4}
                placeholder="Your suggestion, feature request, or feedback…"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20"
              />
              <p className="text-right text-[11px] text-slate-400">{body.length}/2000</p>
            </div>
            <div className="mt-1 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
              <MessageSquarePlus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-iitblue" />
              Your suggestion will be submitted anonymously. Your identity will not be visible to the CIF administration.
            </div>
            {error && <p className="mt-3 rounded-lg bg-rose-50 p-2.5 text-sm text-rose-600">{error}</p>}
            <div className="mt-4 flex justify-end gap-3">
              <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button onClick={submit} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-4 py-2 text-sm font-semibold text-white hover:bg-iitblue-dark disabled:opacity-50">
                <Send className="h-4 w-4" /> {busy ? 'Sending…' : 'Submit'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
