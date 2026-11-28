import { NavLink, Link, useNavigate } from 'react-router-dom'
import { LogOut, X } from 'lucide-react'
import Logo from '@/components/common/Logo'
import { useAuth } from '@/contexts/AuthContext'
import { adminNavItems } from '@/constants/navigation'
import { adminService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { ROUTES } from '@/constants/routes'

// Small live badge counts for admin nav (unread suggestions).
export default function AdminSidebar({ open, onClose }) {
  const { data: dash } = useApi(() => adminService.dashboard(), [])
  const badges = { suggestions: dash?.suggestions?.unread || 0 }
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate(ROUTES.HOME)
  }

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-navy/50 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy text-slate-300 transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
          <Logo tone="light" compact />
          <span className="ml-2 hidden text-sm font-semibold !text-white lg:block">
            CIF Admin
          </span>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {adminNavItems.map(({ label, to, icon: Icon, badgeKey }) => (
            <NavLink
              key={label}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-iitblue text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="flex-1">{label}</span>
              {badgeKey && badges[badgeKey] > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-navy">
                  {badges[badgeKey]}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/10"
          >
            <LogOut className="h-4.5 w-4.5" /> Logout
          </button>
          <Link
            to="/"
            className="mt-1 block rounded-lg px-3 py-2 text-center text-xs text-slate-400 hover:text-gold-light"
          >
            ← Back to website
          </Link>
        </div>
      </aside>
    </>
  )
}
