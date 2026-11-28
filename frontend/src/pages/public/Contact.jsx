import { MapPin, Phone, Mail, Clock, Send, Navigation, MessageSquare } from 'lucide-react'
import { motion } from 'framer-motion'
import PageHero from '@/components/common/PageHero'
import SectionHeader from '@/components/common/SectionHeader'
import { Field, Input, Textarea } from '@/components/forms/Input'
import Button from '@/components/ui/Button'

const contactCards = [
  { icon: MapPin, title: 'Address', lines: ['Central Instruments Facility', 'IIT Guwahati, Assam – 781039, India'] },
  { icon: Phone, title: 'Phone', lines: ['+91 361 258 2249', '+91 361 258 2250'] },
  { icon: Mail, title: 'Email', lines: ['cifoffice@iitg.ac.in', 'cifhead@iitg.ac.in'] },
  { icon: Clock, title: 'Office Hours', lines: ['Mon – Fri: 9:00 AM – 5:30 PM', 'Sat, Sun & Holidays: Closed'] },
]

export default function Contact() {
  return (
    <>
      <PageHero
        icon={MessageSquare}
        title="Contact Us"
        subtitle="Get in touch with the Central Instruments Facility team — we're happy to help with bookings, services, and queries."
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Contact' }]}
      />

      <section className="py-14 sm:py-18">
        <div className="container-page">
          {/* Contact info cards */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {contactCards.map(({ icon: Icon, title, lines }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.4, delay: i * 0.06 }}
                className="group rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover"
              >
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-iitblue to-iitblue-dark text-white shadow-glow transition group-hover:scale-105">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display font-bold text-navy">{title}</h3>
                {lines.map((l) => (
                  <p key={l} className="mt-1 text-sm text-slate-500">{l}</p>
                ))}
              </motion.div>
            ))}
          </div>

          {/* Form + Map */}
          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-card sm:p-8">
              <SectionHeader align="left" eyebrow="Message" title="Send us a message" />
              <form className="mt-6 space-y-5" onSubmit={(e) => e.preventDefault()}>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Your name" htmlFor="name"><Input id="name" placeholder="Full name" /></Field>
                  <Field label="Email" htmlFor="cemail"><Input id="cemail" type="email" placeholder="you@example.com" /></Field>
                </div>
                <Field label="Subject" htmlFor="subject"><Input id="subject" placeholder="How can we help?" /></Field>
                <Field label="Message" htmlFor="message"><Textarea id="message" rows={5} placeholder="Write your message…" /></Field>
                <Button type="submit" size="lg" className="w-full sm:w-auto">
                  Send Message <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>

            {/* Map placeholder */}
     {/* Google Map */}
<div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">

  <iframe
    title="Central Instruments Facility IIT Guwahati"
    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3580.335142532345!2d91.68788727502272!3d26.18577397708798!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x375a5ac4a8f26947%3A0x7d0cfa655018ee64!2sCentral%20Instruments%20Facility!5e0!3m2!1sen!2sin!4v1785258269431!5m2!1sen!2sin"
    className="h-[430px] w-full"
    style={{ border: 0 }}
    allowFullScreen
    loading="lazy"
    referrerPolicy="strict-origin-when-cross-origin"
  />

  <div className="border-t border-slate-200 bg-white p-5">
    <h3 className="font-display text-lg font-bold text-navy">
      Central Instruments Facility
    </h3>

    <p className="mt-2 text-sm leading-6 text-slate-600">
      Indian Institute of Technology Guwahati
      <br />
      North Guwahati, Assam – 781039
    </p>

    <a
      href="https://maps.google.com/?q=Central+Instruments+Facility+IIT+Guwahati"
      target="_blank"
      rel="noopener noreferrer"
      className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-iitblue hover:text-iitblue-dark"
    >
      <Navigation className="h-4 w-4" />
      Open in Google Maps
    </a>
  </div>

</div>
          </div>
        </div>
      </section>
    </>
  )
}
