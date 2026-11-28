import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  User, Mail, Building2, GraduationCap, Phone, Lock, ArrowRight, CheckCircle2, ShieldCheck, ArrowLeft,
} from 'lucide-react'
import Logo from '@/components/common/Logo'
import AuthBrandPanel from '@/components/auth/AuthBrandPanel'
import { Field, Input, Select } from '@/components/forms/Input'
import Button from '@/components/ui/Button'
import { INSTITUTE_TYPES } from '@/constants/config'
import { lookupService } from '@/services'
import { useAuth } from '@/contexts/AuthContext'

// Fallbacks only — the real values are fetched live from the backend lookup
// endpoints so the DB remains the single source of truth (no drift).
const FALLBACK_INSTITUTE_TYPES = INSTITUTE_TYPES
const FALLBACK_ACADEMIC_CATEGORIES = [
  'BTech', 'MTech', 'MSc', 'PhD', 'Post-Doctoral', 'Faculty', 'Project Staff', 'Industry Personnel',
]

export default function Register() {
  const navigate = useNavigate()
  const { register, verifyRegisterOtp, resendOtp } = useAuth()
  const [step, setStep] = useState('form') // 'form' | 'otp'
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [otp, setOtp] = useState('')
  // Institute types + academic categories come from the backend (DB) so the
  // exact names/IDs always match what registration validates against.
  const [institutionTypes, setInstitutionTypes] = useState(FALLBACK_INSTITUTE_TYPES)
  const [academicCategories, setAcademicCategories] = useState(FALLBACK_ACADEMIC_CATEGORIES)
  const [form, setForm] = useState({
    name: '', email: '', institution: '', institutionType: FALLBACK_INSTITUTE_TYPES[0],
    department: '', academicCategory: FALLBACK_ACADEMIC_CATEGORIES[0], phone: '', password: '', confirm: '',
  })

  useEffect(() => {
    let active = true
    Promise.all([
      lookupService.getInstituteTypes().catch(() => null),
      lookupService.getAcademicCategories().catch(() => null),
    ]).then(([its, acs]) => {
      if (!active) return
      const itNames = Array.isArray(its) && its.length ? its.map((t) => t.name) : null
      const acNames = Array.isArray(acs) && acs.length ? acs.map((c) => c.name) : null
      if (itNames) {
        setInstitutionTypes(itNames)
        setForm((f) => (itNames.includes(f.institutionType) ? f : { ...f, institutionType: itNames[0] }))
      }
      if (acNames) {
        setAcademicCategories(acNames)
        setForm((f) => (acNames.includes(f.academicCategory) ? f : { ...f, academicCategory: acNames[0] }))
      }
    })
    return () => { active = false }
  }, [])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password && form.confirm && form.password !== form.confirm) {
      setError('Passwords do not match.')
      return
    }
    setError('')
    setBusy(true)
    try {
      await register({
        fullName: form.name,
        email: form.email,
        institute: form.institution,
        instituteType: form.institutionType,
        department: form.department,
        academicCategory: form.academicCategory,
        phone: form.phone,
        password: form.password,
        confirmPassword: form.confirm,
      })
      setOtp('')
      setStep('otp')
    } catch (err) {
      setError(err.details?.[0]?.message || err.message || 'Registration failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const handleVerify = async () => {
    setError('')
    setBusy(true)
    try {
      await verifyRegisterOtp({ email: form.email, code: otp })
      navigate('/login', { state: { message: 'Email verified — please sign in.' } })
    } catch (err) {
      setError(err.message || 'Verification failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    setError('')
    try {
      await resendOtp({ email: form.email, purpose: 'register' })
    } catch (err) {
      setError(err.message || 'Could not resend the code.')
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left brand panel */}
      <AuthBrandPanel
        title="Create your account"
        bullets={['Apply for any CIF instrument', 'Track your job orders', 'Download results and PDFs']}
      />

      {/* Form */}
      <div className="flex items-center justify-center bg-slate-50 p-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg">
          <div className="mb-8 lg:hidden">
            <Logo tone="dark" />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
            {step === 'form' ? (
              <>
                <h1 className="text-2xl font-bold text-navy">Register</h1>
                <p className="mt-1 text-sm text-slate-500">Fill in your details to create a CIF portal account.</p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Full name" required htmlFor="name">
                      <IconInput icon={User} id="name" value={form.name} onChange={set('name')} placeholder="Your full name" required />
                    </Field>
                    <Field label="Email" required htmlFor="email">
                      <IconInput icon={Mail} id="email" type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" required />
                    </Field>
                    <Field label="Institution" required htmlFor="institution">
                      <IconInput icon={Building2} id="institution" value={form.institution} onChange={set('institution')} placeholder="e.g. IIT Guwahati" required />
                    </Field>
                    <Field label="Institution type" htmlFor="itype">
                      <Select id="itype" value={form.institutionType} onChange={set('institutionType')}>
                        {institutionTypes.map((t) => (<option key={t}>{t}</option>))}
                      </Select>
                    </Field>
                    <Field label="Department" htmlFor="department">
                      <IconInput icon={GraduationCap} id="department" value={form.department} onChange={set('department')} placeholder="e.g. Chemistry" />
                    </Field>
                    <Field label="Academic category" required htmlFor="acadcat">
                      <Select id="acadcat" value={form.academicCategory} onChange={set('academicCategory')}>
                        {academicCategories.map((c) => (<option key={c}>{c}</option>))}
                      </Select>
                    </Field>
                    <Field label="Phone" htmlFor="phone">
                      <IconInput icon={Phone} id="phone" value={form.phone} onChange={set('phone')} placeholder="+91 …" />
                    </Field>
                    <Field label="Password" required htmlFor="password">
                      <IconInput icon={Lock} id="password" type="password" value={form.password} onChange={set('password')} placeholder="••••••••" required />
                    </Field>
                    <Field label="Confirm password" required htmlFor="confirm">
                      <IconInput icon={Lock} id="confirm" type="password" value={form.confirm} onChange={set('confirm')} placeholder="••••••••" required />
                    </Field>
                  </div>

                  {error && (
                    <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{error}</p>
                  )}

                  <Button type="submit" size="lg" className="w-full" disabled={busy}>
                    {busy ? 'Creating…' : 'Create Account'} {!busy && <ArrowRight className="h-5 w-5" />}
                  </Button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-500">
                  Already have an account?{' '}
                  <Link to="/login" className="font-semibold text-iitblue hover:underline">Sign in</Link>
                </p>
              </>
            ) : (
              <>
                <button
                  onClick={() => setStep('form')}
                  className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy"
                >
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="h-6 w-6" />
                </span>
                <h1 className="mt-4 text-2xl font-bold text-navy">Verify your email</h1>
                <p className="mt-1 text-sm text-slate-500">
                  We sent a 6-digit code to <span className="font-medium text-navy">{form.email}</span>. Enter it to activate your account.
                </p>
                <Input
                  className="mt-6 text-center text-lg font-bold tracking-[0.4em]"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="------"
                />
                {error && (
                  <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{error}</p>
                )}
                <Button onClick={handleVerify} size="lg" className="mt-6 w-full" disabled={busy || otp.length < 4}>
                  {busy ? 'Verifying…' : 'Verify & Continue'}
                </Button>
                <p className="mt-5 text-center text-sm text-slate-500">
                  Didn't get the code?{' '}
                  <button onClick={resend} className="font-semibold text-iitblue hover:underline">Resend</button>
                </p>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function IconInput({ icon: Icon, className = '', ...props }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <Input className={`pl-10 ${className}`} {...props} />
    </div>
  )
}
