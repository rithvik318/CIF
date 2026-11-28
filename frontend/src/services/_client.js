// Centralized HTTP client for the CIF backend.
// - Attaches the Bearer access token, sends the refresh cookie (credentials).
// - Transparently refreshes the access token once on 401, then retries.
// - Normalizes errors to ApiError { status, message, details }.
// - Supports JSON and multipart (FormData) bodies, plus authenticated downloads.

const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '')
const ORIGIN = BASE.replace(/\/api\/v1$/, '')
const TOKEN_KEY = 'cif_access_token'

let accessToken = (typeof localStorage !== 'undefined' && localStorage.getItem(TOKEN_KEY)) || null

export function setAccessToken(token) {
  accessToken = token || null
  if (typeof localStorage === 'undefined') return
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}
export function getAccessToken() {
  return accessToken
}

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

// Single-flight refresh so concurrent 401s share one refresh call.
let refreshPromise = null
async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${BASE}/auth/refresh`, { method: 'POST', credentials: 'include' })
      .then(async (r) => {
        if (!r.ok) throw new ApiError('Session expired.', r.status)
        const j = await r.json()
        setAccessToken(j?.data?.accessToken || null)
        return j?.data?.accessToken || null
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

function buildQuery(params = {}) {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') q.append(k, v)
  }
  const s = q.toString()
  return s ? `?${s}` : ''
}

async function request(path, { method = 'GET', body, headers = {}, auth = true, _retry = false } = {}) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  const opts = { method, credentials: 'include', headers: { ...headers } }
  if (auth && accessToken) opts.headers.Authorization = `Bearer ${accessToken}`
  if (body !== undefined) {
    if (isForm) opts.body = body
    else {
      opts.headers['Content-Type'] = 'application/json'
      opts.body = JSON.stringify(body)
    }
  }

  let res
  try {
    res = await fetch(`${BASE}${path}`, opts)
  } catch {
    throw new ApiError('Network error. Please check your connection and try again.', 0)
  }

  // Auto-refresh once on 401 (except the refresh endpoint itself).
  if (res.status === 401 && auth && !_retry && !path.startsWith('/auth/refresh')) {
    try {
      await refreshAccessToken()
      return request(path, { method, body, headers, auth, _retry: true })
    } catch {
      setAccessToken(null)
      throw new ApiError('Your session has expired. Please log in again.', 401)
    }
  }

  let json = null
  const text = await res.text()
  if (text) {
    try {
      json = JSON.parse(text)
    } catch {
      json = null
    }
  }

  if (!res.ok) {
    throw new ApiError(json?.message || `Request failed (${res.status}).`, res.status, json?.details)
  }
  return json
}

export const api = {
  get: (path, params) => request(`${path}${buildQuery(params)}`),
  getPublic: (path, params) => request(`${path}${buildQuery(params)}`, { auth: false }),
  post: (path, body, opts) => request(path, { method: 'POST', body, ...opts }),
  put: (path, body, opts) => request(path, { method: 'PUT', body, ...opts }),
  patch: (path, body, opts) => request(path, { method: 'PATCH', body, ...opts }),
  del: (path) => request(path, { method: 'DELETE' }),
  buildQuery,
}

// Authenticated file download → triggers a browser save dialog.
export async function downloadFile(path, filename, _retry = false) {
  const headers = {}
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  const res = await fetch(`${BASE}${path}`, { credentials: 'include', headers })
  if (res.status === 401 && !_retry) {
    await refreshAccessToken()
    return downloadFile(path, filename, true)
  }
  if (!res.ok) throw new ApiError('Download failed.', res.status)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename || 'download'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

// Absolute URL for public static assets served by the backend at /files/...
export function fileUrl(path) {
  if (!path) return null
  if (path.startsWith('http')) return path
  if (path.startsWith('/files/')) return `${ORIGIN}${path}`
  return path
}

export { BASE, ORIGIN }
