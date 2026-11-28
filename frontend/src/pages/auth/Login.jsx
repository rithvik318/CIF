import { useState, useRef } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Mail,
  Lock,
  ArrowRight,
  ShieldCheck,
  ArrowLeft,
  GraduationCap,
  Settings,
  Info,
  AlertCircle,
} from 'lucide-react'
import Logo from '@/components/common/Logo'
import AuthBrandPanel from '@/components/auth/AuthBrandPanel'
import { Field, Input } from '@/components/forms/Input'
import Button from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { ROLES } from '@/constants/roles'
import { ROUTES, ROLE_HOME } from '@/constants/routes'

// Flow: role → credentials → redirect (single-step; OTP is only for registration).
export default function Login() {
  const [step, setStep] = useState('role')
  const [role, setRole] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const navigate = useNavigate()
  const location = useLocation()
  const { adminLogin, studentLogin } = useAuth()

  const redirectMessage = location.state?.message
  const from = location.state?.from

  const chooseRole = (r) => {
    setRole(r)
    setError('')
    setEmail('')
    setPassword('')
    setStep('credentials')
  }

  const afterCredentials = async () => {
    setError('')
    setBusy(true)
    try {
      if (role === ROLES.ADMIN) {
        await adminLogin({ email, password })
        navigate(ROLE_HOME.admin)
      } else {
        await studentLogin({ email, password })
        navigate(from || ROUTES.PROFILE)
      }
    } catch (err) {
      setError(err.message || 'Sign in failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }


  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left brand panel */}
      <AuthBrandPanel
        title="Welcome to the CIF Portal"
        description="Access instruments, submit job orders, track applications, and download your results — all in one place."
      />

      {/* Right form panel */}
      <div className="flex items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo tone="dark" />
          </div>

          {redirectMessage && step === 'role' && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              {redirectMessage}
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
            {error && (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <AnimatePresence mode="wait">
              {step === 'role' && (
                <StepShell key="role">
                  <h1 className="text-2xl font-bold text-navy">Sign in</h1>
                  <p className="mt-1 text-sm text-slate-500">Choose how you want to continue.</p>
                  <div className="mt-6 space-y-3">
                    <RoleButton
                      icon={GraduationCap}
                      title="Student / User Login"
                      text="Apply for instruments and track your job orders."
                      onClick={() => chooseRole(ROLES.STUDENT)}
                    />
                    <RoleButton
                      icon={Settings}
                      title="Admin Login"
                      text="Manage instruments, content, and job orders."
                      onClick={() => chooseRole(ROLES.ADMIN)}
                    />
                  </div>
                </StepShell>
              )}

              {step === 'credentials' && (
                <StepShell key="credentials">
                  <div className="mb-4 flex items-center gap-3">
  <button
    onClick={() => setStep('role')}
    className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy"
  >
    <ArrowLeft className="h-4 w-4" />
    Back
  </button>

  <span
    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
      role === ROLES.ADMIN
        ? 'bg-navy text-white'
        : 'bg-iitblue-light text-iitblue'
    }`}
  >
    {role === ROLES.ADMIN ? 'Admin' : 'Student'} sign in
  </span>
</div>
                  <h1 className="mt-3 text-2xl font-bold text-navy">Enter your details</h1>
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
                    <Field label="Password" htmlFor="password">
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          id="password"
                          type="password"
                          placeholder="••••••••"
                          className="pl-10"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                    </Field>
                    <Button onClick={afterCredentials} size="lg" className="w-full" disabled={busy}>
                      {busy ? 'Please wait…' : role === ROLES.ADMIN ? 'Sign in as Admin' : 'Sign in'}
                      {!busy && <ArrowRight className="h-5 w-5" />}
                    </Button>
                  </div>
                  <div className="mt-6 space-y-2 text-center text-sm">
                    <p>
                      <Link to="/forgot-password" className="font-medium text-iitblue hover:underline">
                        Forgot password?
                      </Link>
                    </p>
                    {role === ROLES.STUDENT && (
                      <p className="text-slate-500">
                        New student?{' '}
                        <Link to="/register" className="font-semibold text-iitblue hover:underline">
                          Create an account
                        </Link>
                      </p>
                    )}
                  </div>
                </StepShell>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}

function RoleButton({ icon: Icon, title, text, onClick }) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-4 rounded-xl border border-slate-200 p-4 text-left transition hover:border-iitblue hover:bg-iitblue-light/40"
    >
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-iitblue-light text-iitblue transition group-hover:bg-iitblue group-hover:text-white">
        <Icon className="h-6 w-6" />
      </span>
      <span className="min-w-0">
        <span className="block font-semibold text-navy">{title}</span>
        <span className="block text-sm text-slate-500">{text}</span>
      </span>
      <ArrowRight className="ml-auto h-5 w-5 shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-iitblue" />
    </button>
  )
}

function StepShell({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.25 }}
    >
      {children}
    </motion.div>
  )
}
