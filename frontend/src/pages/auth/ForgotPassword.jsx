import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react'
import Logo from '@/components/common/Logo'
import { Field, Input } from '@/components/forms/Input'
import Button from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'

export default function ForgotPassword() {
  const { forgotPassword } = useAuth()
  const [sent, setSent] = useState(false)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    setError('')
    setBusy(true)
    try {
      await forgotPassword({ email })
      setSent(true) // backend always responds generically (no account enumeration)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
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

          {sent ? (
            <div className="text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <h1 className="mt-4 text-2xl font-bold text-navy">Check your email</h1>
              <p className="mt-1 text-sm text-slate-500">
                If an account exists for that address, we've sent a password-reset link.
              </p>
              <Button to="/login" className="mt-6 w-full">Return to sign in</Button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-navy">Forgot password</h1>
              <p className="mt-1 text-sm text-slate-500">
                Enter your registered email and we'll send you a reset link.
              </p>
              <div className="mt-6 space-y-5">
                <Field label="Email address" htmlFor="email">
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@iitg.ac.in"
                      className="pl-10"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </Field>
                {error && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{error}</p>
                )}
                <Button onClick={submit} size="lg" className="w-full" disabled={busy || !email}>
                  {busy ? 'Sending…' : 'Send reset link'} {!busy && <ArrowRight className="h-5 w-5" />}
                </Button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}
