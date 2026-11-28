import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { ROLES } from '@/constants/roles'
import { authService } from '@/services/authService'
import { getAccessToken, setAccessToken } from '@/services/_client'

// Real authentication provider. Persists the access token (localStorage) and
// relies on the httpOnly refresh cookie for silent session restore. Exposes the
// same surface the app already uses (user, isLoggedIn, isAdmin, logout) plus the
// auth actions the login/register/reset screens call.

const AuthContext = createContext(null)

// Backend /me returns { role, fullName | name, email, ... }. Normalize to the
// shape the header/profile render (firstName, lastName, name, role, email).
function normalizeUser(u) {
  if (!u) return null
  const display = (u.fullName || u.name || '').trim()
  const parts = display.split(/\s+/).filter(Boolean)
  return {
    ...u,
    name: display,
    firstName: parts[0] || display,
    lastName: parts.slice(1).join(' '),
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Bootstrap: restore the session from a stored token or the refresh cookie.
  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        if (!getAccessToken()) {
          try {
            await authService.refresh()
          } catch {
            /* no active session */
          }
        }
        if (getAccessToken()) {
          const me = await authService.me()
          if (alive) setUser(normalizeUser(me))
        }
      } catch {
        setAccessToken(null)
        if (alive) setUser(null)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const refreshUser = useCallback(async () => {
    const me = await authService.me()
    setUser(normalizeUser(me))
    return me
  }, [])

  // --- auth actions (return backend data; set user where a session is created) ---
  const adminLogin = useCallback(async (creds) => {
    const data = await authService.adminLogin(creds)
    setUser(normalizeUser(data.user))
    return data
  }, [])

  const studentLogin = useCallback(async (creds) => {
    const data = await authService.login(creds)
    setUser(normalizeUser(data.user))
    return data
  }, [])

  const register = useCallback((payload) => authService.register(payload), [])
  const verifyRegisterOtp = useCallback((payload) => authService.verifyOtp(payload), [])
  const resendOtp = useCallback((payload) => authService.resendOtp(payload), [])
  const forgotPassword = useCallback((payload) => authService.forgotPassword(payload), [])
  const resetPassword = useCallback((payload) => authService.resetPassword(payload), [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const value = {
    user,
    loading,
    isLoggedIn: !!user,
    isAdmin: user?.role === ROLES.ADMIN,
    refreshUser,
    adminLogin,
    studentLogin,
    register,
    verifyRegisterOtp,
    resendOtp,
    forgotPassword,
    resetPassword,
    logout,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
