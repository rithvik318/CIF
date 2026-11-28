import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { ROUTES, ROLE_HOME } from '@/constants/routes'
import { ROLES } from '@/constants/roles'
import { ACCESS_MESSAGES } from '@/constants/config'

// Route protection based on the authenticated user's role.
// `allow` is a ROLES value. Usage: <Route element={<ProtectedRoute allow={ROLES.ADMIN} />}>…</Route>
export default function ProtectedRoute({ allow }) {
  const { isLoggedIn, isAdmin, loading } = useAuth()
  const location = useLocation()

  // Wait for the session bootstrap before deciding, so a valid session isn't
  // bounced to /login on a hard refresh.
  if (loading) {
    return (
      <div className="grid min-h-[40vh] place-items-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-iitblue" />
      </div>
    )
  }

  if (!isLoggedIn) {
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{ from: location.pathname, message: ACCESS_MESSAGES.loginRequired }}
      />
    )
  }

  const role = isAdmin ? ROLES.ADMIN : ROLES.STUDENT

  if (allow === ROLES.ADMIN && role !== ROLES.ADMIN) {
    return <Navigate to={ROUTES.PROFILE} replace state={{ message: ACCESS_MESSAGES.adminOnly }} />
  }
  if (allow === ROLES.STUDENT && role !== ROLES.STUDENT) {
    return <Navigate to={ROLE_HOME.admin} replace />
  }

  return <Outlet />
}
