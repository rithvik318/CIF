import { motion } from 'framer-motion'
import { CheckCircle2, Microscope, ShieldCheck, Sparkles } from 'lucide-react'
import Logo from '@/components/common/Logo'
import loginHero from '@/assets/images/login.png'
// Premium split-screen brand panel shared by Login and Register.
export default function AuthBrandPanel({ title, description, bullets }) {
  return (
    <div className="relative hidden overflow-hidden bg-navy-900 lg:block">
     <img
  src={loginHero}
  alt="Central Instruments Facility"
  className="absolute inset-0 h-full w-full object-cover object-right"
/>

<div className="absolute inset-0 bg-black/10" />
      <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-gold/40 to-transparent" />

      <div className="relative flex h-full flex-col justify-between p-12">
        <Logo tone="light" size="lg" />

        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-gold-light">
            <Sparkles className="h-3.5 w-3.5" /> Research Portal
          </span>
          <h2 className="mt-5 font-display text-3xl font-extrabold !text-white">{title}</h2>
          <span className="mt-4 block h-1 w-14 rounded-full bg-gold" />
          {description && <p className="mt-5 max-w-md text-slate-300">{description}</p>}
          {bullets && (
            <ul className="mt-6 space-y-3 text-slate-300">
              {bullets.map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-gold" /> {t}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8 flex flex-wrap gap-2.5">
            {[
              { icon: Microscope, label: '25+ Instruments' },
              { icon: ShieldCheck, label: 'Secure & Verified' },
            ].map(({ icon: Icon, label }) => (
              <span key={label} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200">
                <Icon className="h-3.5 w-3.5 text-gold-light" /> {label}
              </span>
            ))}
          </div>
        </motion.div>

        <p className="text-sm text-slate-400">© 2026 Central Instruments Facility, IIT Guwahati</p>
      </div>
    </div>
  )
}
