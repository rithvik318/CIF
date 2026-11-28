import { Link } from 'react-router-dom'
import { BookOpen, FlaskConical, FileDown } from 'lucide-react'

// Per the SRS, "Apply for an Instrument" replaces the mockup's "Book/Reserve"
// wording, since booking remains a manual staff process (no reservations).
const links = [
  {
    icon: BookOpen,
    title: 'Instrument Booking Guidance',
    text: 'Read the steps and guidelines for using CIF.',
    to: '/instrument-booking-guidance',
  },
  {
    icon: FlaskConical,
    title: 'Apply for an Instrument',
    text: 'Submit a job order for your research work.',
    to: '/instruments',
  },
  {
    icon: FileDown,
    title: 'Download Forms',
    text: 'Get the required forms and documents.',
    to: '/forms',
  },
]

export default function QuickLinks() {
  return (
    <section className="border-b border-slate-100 bg-white">
      <div className="container-page grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
        {links.map(({ icon: Icon, title, text, to }) => (
          <Link
            key={title}
            to={to}
            className="group flex items-start gap-4 px-2 py-6 transition sm:px-6"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-iitblue-light text-iitblue transition group-hover:bg-iitblue group-hover:text-white">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-navy">{title}</h3>
              <p className="mt-1 text-sm text-slate-500">{text}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
