import { Link } from 'react-router-dom'
import { MapPin, Phone, Mail } from 'lucide-react'
import Logo from '@/components/common/Logo'
import { settingsService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { ChevronRight } from 'lucide-react'
const quickLinks = [
  { label: 'Home', to: '/' },
  { label: 'Instruments', to: '/instruments' },
  { label: 'Booking Guidance', to: '/instrument-booking-guidance' },
  { label: 'Forms', to: '/forms' },
  { label: 'Events', to: '/events' },
  { label: 'People', to: '/people' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Contact Us', to: '/contact' },
]

const importantLinks = [
  { label: 'IIT Guwahati Website', href: 'https://www.iitg.ac.in/' },
  { label: 'CIF Website', href: 'https://www.iitg.ac.in/cif/' },
]



function ColHeading({ children }) {
  return (
    <>
      <h4 className="font-display text-base font-semibold uppercase tracking-wider !text-white">{children}</h4>
      <span className="mt-3 block h-0.5 w-8 rounded-full bg-gold" />
    </>
  )
}

export default function Footer() {
  const { data } = useApi(() => settingsService.list(), [])
  const map = Object.fromEntries((data || []).map((s) => [s.key, s.value]))
  const settings = {
    contact: {
      address: map.contact_address || 'IIT Guwahati, Assam 781039, India',
      phone: map.contact_phone || '+91 361 258 2000',
      email: map.contact_email || 'cif@iitg.ac.in',
    },
    footer: { text: map.footer_text || '© 2026 Central Instruments Facility, IIT Guwahati' },
  }

  return (
    <footer className="relative overflow-hidden bg-navy-900 text-slate-300">
      {/* top hairline + texture */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B1F3A] via-[#08172D] to-[#061222]" />
      <div className="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-iitblue/8 blur-[140px]" />
<div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-sky-500/6 blur-[150px]" />

      <div className="container-page relative grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo tone="light" />
<div className="mt-4 h-px w-20 bg-gradient-to-r from-gold to-transparent" />
         <p className="mt-5 max-w-xs text-[15px] leading-7 text-slate-300">
  The Central Instruments Facility (CIF), IIT Guwahati provides state-of-the-art analytical instruments and expert technical support for researchers, academic institutions and industries.
</p>
          
        </div>

        <div>
          <ColHeading>Quick Links</ColHeading>
          <ul className="mt-4 space-y-2.5 text-sm">
            {quickLinks.map((l) => (
              <li key={l.label}>
               <Link
  to={l.to}
  className="group inline-flex items-center gap-2 text-slate-400 transition-all duration-300 hover:text-white"
>
  <ChevronRight className="h-3.5 w-3.5 text-gold transition-transform duration-300 group-hover:translate-x-1" />
  {l.label}
</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <ColHeading>Important Links</ColHeading>
          <ul className="mt-4 space-y-2.5 text-sm">
           <ul className="mt-4 space-y-2.5 text-sm">
  {importantLinks.map((l) => (
    <li key={l.label}>
      <a
        href={l.href}
        target="_blank"
        rel="noopener noreferrer"
        className="group inline-flex items-center gap-2 text-slate-400 transition-all duration-300 hover:text-white"
      >
        <ChevronRight className="h-3.5 w-3.5 text-gold transition-transform duration-300 group-hover:translate-x-1" />
        {l.label}
      </a>
    </li>
  ))}
</ul>
          </ul>
        </div>

        <div>
          <ColHeading>Contact Us</ColHeading>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li className="flex gap-3">
              <MapPin className="h-5 w-5 shrink-0 text-gold" />
              <span>{settings.contact.address}</span>
            </li>
            <li className="flex items-center gap-3">
              <Phone className="h-5 w-5 shrink-0 text-gold" />
              <span>{settings.contact.phone}</span>
            </li>
            <li className="flex items-center gap-3">
              <Mail className="h-5 w-5 shrink-0 text-gold" />
              <span>{settings.contact.email}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="relative border-t border-white/10">
      <div  className="container-page flex items-center justify-center py-6 text-sm text-slate-400">
          <p>{settings.footer.text}</p>
          
        </div>
      </div>
    </footer>
  )
}
