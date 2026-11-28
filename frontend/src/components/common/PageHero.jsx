import { Link } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'
import { motion } from 'framer-motion'

export default function PageHero({
  title,
  subtitle,
  breadcrumb = [],
  icon: Icon,
}) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50 border-b border-slate-200">

      {/* Decorative blobs */}
      <div className="absolute -left-32 -top-24 h-72 w-72 rounded-full bg-iitblue/10 blur-3xl" />
      <div className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />

      <div className="container-page relative py-6 sm:py-7">

        <div className="grid items-center gap-8 lg:grid-cols-[1fr_260px]">

          {/* LEFT CONTENT */}

          <div>

            {breadcrumb.length > 0 && (
              <motion.nav
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="mb-3 flex flex-wrap items-center gap-2 text-sm text-slate-500"
              >
                {breadcrumb.map((crumb, i) => (
                  <span key={i} className="flex items-center gap-2">

                    {i === 0 && <Home className="h-4 w-4" />}

                    {i > 0 && (
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    )}

                    {crumb.to ? (
                      <Link
                        to={crumb.to}
                        className="hover:text-iitblue transition"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="font-semibold text-iitblue">
                        {crumb.label}
                      </span>
                    )}

                  </span>
                ))}
              </motion.nav>
            )}

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
            >

             <h1 className="font-display text-3xl font-bold text-navy lg:text-4xl">
                {title}
              </h1>

              {subtitle && (
                <p className="mt-3 max-w-none whitespace-nowrap text-lg leading-7 text-slate-600">
                  {subtitle}
                </p>
              )}

            </motion.div>

          </div>

          {/* RIGHT ICON CARD */}

          {Icon && (
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45 }}
              className="hidden lg:flex justify-end"
            >
             <div className="flex h-36 w-36 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-lg">

                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-iitblue-light">

                  <Icon className="h-9 w-9 text-iitblue" />

                </div>

              </div>
            </motion.div>
          )}

        </div>

      </div>

    </section>
  )
}