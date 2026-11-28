import { api, setAccessToken } from './_client'

// Maps 1:1 to the backend auth endpoints (Phase 4, Step 3&4).
export const authService = {
  register: async (payload) => (await api.post('/auth/student/register', payload)).data,
  verifyOtp: async ({ email, code }) => (await api.post('/auth/student/verify-otp', { email, code })).data,
  resendOtp: async ({ email, purpose = 'register' }) =>
    (await api.post('/auth/student/resend-otp', { email, purpose })).data,

  // Student login is single-step: password → tokens (OTP is only for registration).
  login: async ({ email, password }) => {
    const data = (await api.post('/auth/student/login', { email, password })).data
    setAccessToken(data.accessToken)
    return data
  },

  adminLogin: async ({ email, password }) => {
    const data = (await api.post('/auth/admin/login', { email, password })).data
    setAccessToken(data.accessToken)
    return data
  },

  forgotPassword: async ({ email }) => (await api.post('/auth/forgot-password', { email })).data,
  resetPassword: async ({ token, password, confirmPassword }) =>
    (await api.post('/auth/reset-password', { token, password, confirmPassword })).data,

  me: async () => (await api.get('/auth/me')).data,
  refresh: async () => {
    const data = (await api.post('/auth/refresh')).data
    setAccessToken(data.accessToken)
    return data
  },
  logout: async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      setAccessToken(null)
    }
  },
}
