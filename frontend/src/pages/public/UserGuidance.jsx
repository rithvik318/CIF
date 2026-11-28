import * as Icons from 'lucide-react'
import {
  GraduationCap,
  Factory,
  Building2,
} from 'lucide-react'
import { motion } from 'framer-motion'
import PageHero from '@/components/common/PageHero'
import SectionHeading from '@/components/ui/SectionHeading'
import Button from '@/components/ui/Button'
import { guidanceSteps } from '@/data/guidance'

export default function UserGuidance() {
  return (
    <>
      <PageHero
        title="Instrument Booking Guidance"
        subtitle="The complete journey of an instrument application from selection to results."
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Instrument Booking Guidance' }]}
      />

      <section className="py-16 sm:py-20">
        <div className="container-page">

          {/* Eligible External Organizations */}
          <div className="mt-8">
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.6
              }}
            >
              <SectionHeading
                eyebrow="External Access"
                title="Eligible External Organizations"
                align="center"
                className="mx-auto max-w-2xl"
              />
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{
                delay: 0.3,
                duration: 0.7
              }}
              className="mx-auto mt-5 max-w-4xl text-center text-lg leading-8 text-slate-600"
            >
              <span className="font-semibold text-iitblue">
                IIT Guwahati Central Instruments Facility
              </span>
              {' '}extends its advanced scientific testing,
              characterization and analytical services to{' '}
              <span className="font-semibold text-gold-dark">
                universities, industries, government organizations and research laboratories
              </span>
              {' '}across India.
            </motion.p>

            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: '7rem' }}
              viewport={{ once: true }}
              transition={{
                delay: 0.5,
                duration: 0.7
              }}
            />

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">

              <EligibilityCard
                index={0}
                Icon={GraduationCap}
                title="Educational Institute (North-East)"
                badge="North-East Region"
                text="Universities and educational institutes located in the North-Eastern states."
              />

              <EligibilityCard
                index={1}
                Icon={GraduationCap}
                title="Educational Institute (Outside North-East)"
                badge="Rest of India"
                text="Universities and educational institutes located outside the North-Eastern region."
              />

              <EligibilityCard
                index={2}
                Icon={Building2}
                title="Government Institution"
                badge="Government Sector"
                text="Government departments, public sector undertakings and government-funded organizations."
              />

              <EligibilityCard
                index={3}
                Icon={Factory}
                title="Private Industry"
                badge="Industrial Sector"
                text="Private companies, manufacturing industries and commercial organizations."
              />

            </div>

            {/* Application Process Heading */}
            <div className="mt-24">
              <SectionHeading
                eyebrow="How it works"
                title="The Application Process"
                align="center"
                className="mx-auto max-w-xl"
              />

              <p className="mx-auto mt-4 max-w-2xl text-center text-slate-500">
                Booking is handled by CIF staff. This portal digitises every step
                from selection to results. You pay only after your testing is complete
                and your results are ready.
              </p>
            </div>
          </div>

          {/* Vertical timeline */}
          <div className="relative mx-auto mt-14 max-w-3xl">
            {/* the connecting line */}
            <div className="absolute left-6 top-2 h-[calc(100%-1rem)] w-0.5 bg-gradient-to-b from-iitblue via-iitblue/40 to-gold sm:left-1/2 sm:-translate-x-1/2" />

            <ol className="space-y-8">
              {guidanceSteps.map((step, i) => {
                const Icon = Icons[step.icon] || Icons.Circle
                const isLeft = i % 2 === 0

                return (
                  <motion.li
                    key={step.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.4 }}
                    className="relative flex items-center gap-5 sm:gap-0"
                  >
                    {/* node */}
                    <div className="absolute left-6 z-10 -translate-x-1/2 sm:left-1/2">
                      <span className="grid h-12 w-12 place-items-center rounded-full border-4 border-white bg-iitblue text-white shadow-md">
                        <Icon className="h-5 w-5" />
                      </span>
                    </div>

                    {/* card */}
                    <div
                      className={`ml-16 w-full sm:ml-0 sm:w-[calc(50%-3rem)] ${
                        isLeft
                          ? 'sm:mr-auto sm:pr-10 sm:text-right'
                          : 'sm:ml-auto sm:pl-10'
                      }`}
                    >
                      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-card-hover">
                        <span className="text-xs font-bold uppercase tracking-wider text-gold-dark">
                          Step {String(i + 1).padStart(2, '0')}
                        </span>

                        <h3 className="mt-1 text-base font-bold text-navy">
                          {step.title}
                        </h3>

                        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                          {step.text}
                        </p>
                      </div>
                    </div>
                  </motion.li>
                )
              })}
            </ol>
          </div>

          <div className="mt-16 text-center">
            <p className="text-slate-600">Ready to begin?</p>

            <Button to="/instruments" size="lg" className="mt-4">
              Browse Instruments
            </Button>
          </div>

        </div>
      </section>
    </>
  )
}

function EligibilityCard({ Icon, title, badge, text, index }) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 40
      }}
      whileInView={{
        opacity: 1,
        y: 0
      }}
      viewport={{ once: true }}
      transition={{
        duration: 0.5,
        delay: index * 0.15
      }}
      whileHover={{
        y: -10,
        scale: 1.03
      }}
      className="group rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm transition-all duration-300 hover:border-gold hover:shadow-2xl"
    >
      <motion.div
        whileHover={{
          rotate: [0, -8, 8, 0],
          scale: 1.15
        }}
        transition={{
          type: 'spring',
          stiffness: 300
        }}
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-iitblue to-blue-500 text-white shadow-lg"
      >
        <Icon className="h-8 w-8" />
      </motion.div>

      <h3 className="mt-5 text-lg font-bold text-navy">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-relaxed text-slate-500">
        {text}
      </p>
    </motion.div>
  )
}