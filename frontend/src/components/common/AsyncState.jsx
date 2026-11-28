import { AlertCircle } from 'lucide-react'

export function LoadingBlock({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-400">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-iitblue" />
      <p className="text-sm">{label}</p>
    </div>
  )
}

export function ErrorBlock({ error, onRetry }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-50 text-red-500">
        <AlertCircle className="h-6 w-6" />
      </span>
      <p className="mt-4 text-sm text-slate-600">{error?.message || 'Something went wrong.'}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 rounded-lg bg-iitblue px-4 py-2 text-sm font-semibold text-white hover:bg-iitblue-dark"
        >
          Try again
        </button>
      )}
    </div>
  )
}
