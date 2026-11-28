import { useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Lock, ArrowLeft, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react'
import Logo from '@/components/common/Logo'
import { Field, Input } from '@/components/forms/Input'
import Button from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'

export default function ResetPassword() {
  const { resetPassword } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') || ''

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async () => {
    setError('')
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    try {
      await resetPassword({ token, password, confirmPassword: confirm })
      setDone(true)
      setTimeout(() => navigate('/login', { state: { message: 'Password reset — please sign in.' } }), 1200)
    } catch (err) {
      setError(err.details?.[0]?.message || err.message || 'Reset failed. The link may have expired.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo tone="dark" />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
          <Link to="/login" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy">
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </Link>

          {done ? (
            <div className="text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <h1 className="mt-4 text-2xl font-bold text-navy">Password updated</h1>
              <p className="mt-1 text-sm text-slate-500">Redirecting you to sign in…</p>
            </div>
          ) : !token ? (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              This reset link is invalid or missing its token. Please request a new one.
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-navy">Set a new password</h1>
              <p className="mt-1 text-sm text-slate-500">Choose a strong password for your account.</p>
              <div className="mt-6 space-y-5">
                <Field label="New password" htmlFor="password">
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input id="password" type="password" className="pl-10" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
                  </div>
                </Field>
                <Field label="Confirm password" htmlFor="confirm">
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input id="confirm" type="password" className="pl-10" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                  </div>
                </Field>
                {error && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{error}</p>
                )}
                <Button onClick={submit} size="lg" className="w-full" disabled={busy || !password || !confirm}>
                  {busy ? 'Updating…' : 'Reset password'} {!busy && <ArrowRight className="h-5 w-5" />}
                </Button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}
