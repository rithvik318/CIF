import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, ChevronDown, User, LogOut, LayoutDashboard } from 'lucide-react'
import Logo from '@/components/common/Logo'
import { publicNavItems as navItems } from '@/constants/navigation'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/contexts/AuthContext'
import { TypeAnimation } from "react-type-animation";
export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openGroup, setOpenGroup] = useState(null)
  const { isLoggedIn, user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    setMobileOpen(false)
    navigate(ROUTES.HOME)
  }

  return (
    <>
      {/* Brand bar — solid dark navy, NOT sticky (scrolls away on scroll down) */}
      <div className="bg-[#081A38]">
        <div className="container-page flex items-center justify-between py-3.5">
          <Logo tone="light" size="lg" />

          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <UserMenu user={user} onLogout={handleLogout} />
            ) : (
              <Link
                to={ROUTES.LOGIN}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/90 transition hover:bg-white/10"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10">
                  <User className="h-4 w-4" />
                </span>
                Login
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Navigation bar — the ONLY sticky element */}
      <header className="sticky top-0 z-40">
        {/* Desktop nav */}
        <nav className="hidden border-b border-slate-200 bg-white shadow-sm lg:block">
          <div className="container-page flex items-center justify-center gap-1">
            {navItems.map((item) =>
              item.children ? (
                <div key={item.label} className="group relative">
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-1 px-4 py-4 text-sm font-semibold transition ${
                        isActive ? 'text-iitblue' : 'text-slate-600 hover:text-iitblue'
                      }`
                    }
                  >
                    {item.label}
                    <ChevronDown className="h-4 w-4 transition group-hover:rotate-180" />
                  </NavLink>
                  <div className="invisible absolute left-1/2 top-full z-50 w-56 -translate-x-1/2 translate-y-1 rounded-xl border border-slate-100 bg-white p-2 opacity-0 shadow-card-hover transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                    {item.children.map((child) => (
                      <Link
                        key={child.label}
                        to={child.to}
                        className="block rounded-lg px-3 py-2 text-sm text-slate-600 transition hover:bg-iitblue-light hover:text-iitblue"
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `relative px-4 py-4 text-sm font-semibold transition after:absolute after:bottom-0 after:left-1/2 after:h-0.5 after:-translate-x-1/2 after:bg-gold after:transition-all ${
                      isActive
                        ? 'text-iitblue after:w-2/3'
                        : 'text-slate-600 hover:text-iitblue after:w-0 hover:after:w-2/3'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </div>
        </nav>

        {/* Mobile slim bar (keeps the menu reachable after the brand bar scrolls away) */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 shadow-sm lg:hidden">
          <Logo tone="dark" size="md" compact />
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="grid h-10 w-10 place-items-center rounded-lg text-navy"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden border-b border-slate-200 bg-white shadow-sm lg:hidden"
            >
              <div className="container-page space-y-1 py-3">
                {navItems.map((item) =>
                  item.children ? (
                    <div key={item.label}>
                      <button
                        onClick={() =>
                          setOpenGroup(openGroup === item.label ? null : item.label)
                        }
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {item.label}
                        <ChevronDown
                          className={`h-4 w-4 transition ${
                            openGroup === item.label ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {openGroup === item.label && (
                        <div className="ml-3 border-l border-slate-100 pl-3">
                          {item.children.map((child) => (
                            <Link
                              key={child.label}
                              to={child.to}
                              onClick={() => setMobileOpen(false)}
                              className="block rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                            >
                              {child.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <NavLink
                      key={item.label}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-2.5 text-sm font-semibold ${
                          isActive
                            ? 'bg-iitblue-light text-iitblue'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  )
                )}

                <div className="mt-2 border-t border-slate-100 pt-2">
                  {isLoggedIn ? (
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" /> Logout
                    </button>
                  ) : (
                    <Link
                      to={ROUTES.LOGIN}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 rounded-lg bg-iitblue px-3 py-2.5 text-sm font-semibold text-white"
                    >
                      <User className="h-4 w-4" /> Login / Register
                    </Link>
                  )}
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
    </>
  )
}

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-white transition hover:bg-white/10"
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-gold text-xs font-bold text-navy">
          {user.firstName[0]}
          {user.lastName?.[0]}
        </span>
        <span className="hidden sm:inline">{user.firstName}</span>
        <ChevronDown className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Backdrop to close on outside click */}
      {open && <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-[calc(100%+0.5rem)] z-[70] w-56 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl"
          >
            <div className="border-b border-slate-100 px-3 py-2.5">
              <p className="text-sm font-semibold text-navy">
                {user.firstName} {user.lastName}
              </p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
            {user.role === 'admin' ? (
              <Link
                to={ROUTES.ADMIN_APPLICATIONS}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              >
                <LayoutDashboard className="h-4 w-4" /> Admin Panel
              </Link>
            ) : (
              <Link
                to={ROUTES.PROFILE}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              >
                <User className="h-4 w-4" /> My Profile
              </Link>
            )}
            <button
              onClick={onLogout}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
