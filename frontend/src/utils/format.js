// Small formatting helpers used across the UI.

export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)

export const formatDate = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

// Date + time (for detail views that need the submission timestamp).
export const formatDateTime = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

// Application status → tailwind classes. Finalized architecture: only two states.
// Application status (app_status) — the operational lifecycle.
export const statusStyles = {
  Submitted: 'bg-slate-100 text-slate-600 ring-slate-200',
  'Sample Received': 'bg-sky-50 text-sky-700 ring-sky-200',
  'Testing Started': 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  'Testing Completed': 'bg-blue-50 text-blue-700 ring-blue-200',
  'Results Ready': 'bg-gold-50 text-gold-dark ring-gold-light',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'On Hold': 'bg-amber-50 text-amber-700 ring-amber-200',
  'Unable to Process': 'bg-rose-50 text-rose-700 ring-rose-200',
}

// Payment status (payment_status) — tracked INDEPENDENTLY of application status.
export const paymentStatusStyles = {
  'Not Requested': 'bg-slate-100 text-slate-500 ring-slate-200',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}

// Result status (result_status) — tracked INDEPENDENTLY of application status.
export const resultStatusStyles = {
  'Not Uploaded': 'bg-slate-100 text-slate-500 ring-slate-200',
  Uploaded: 'bg-sky-50 text-sky-700 ring-sky-200',
  Locked: 'bg-amber-50 text-amber-700 ring-amber-200',
  Available: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}

export const availabilityStyles = {
  Available: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'Under Maintenance': 'bg-amber-50 text-amber-700 ring-amber-200',
  Unavailable: 'bg-rose-50 text-rose-700 ring-rose-200',
}

// Deterministic gradient for image placeholders, derived from a seed string.
export const gradientFromSeed = (seed = '') => {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  const h1 = Math.abs(hash) % 360
  const h2 = (h1 + 40) % 360
  return `linear-gradient(135deg, hsl(${h1} 55% 32%), hsl(${h2} 60% 22%))`
}
