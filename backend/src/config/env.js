import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Resolve backend root (two levels up from src/config) and load .env from there.
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BACKEND_ROOT = path.resolve(__dirname, '..', '..')
dotenv.config({ path: path.join(BACKEND_ROOT, '.env') })

// -----------------------------------------------------------------------------
// TIME STRATEGY: the backend operates entirely in UTC.
// Forcing the process timezone to UTC makes every JS Date (and any accidental
// use of local-time methods in future modules) resolve in UTC. The database
// session is independently pinned to UTC in config/database.js so SQL NOW() /
// CURRENT_TIMESTAMP also evaluate in UTC. The frontend converts to local time
// for display only.
// -----------------------------------------------------------------------------
process.env.TZ = 'UTC'

const NODE_ENV = process.env.NODE_ENV || 'development'

// Small typed getters with defaults.
const str = (key, fallback = '') => process.env[key] ?? fallback
const num = (key, fallback) => {
  const v = process.env[key]
  const n = v === undefined ? fallback : Number(v)
  return Number.isNaN(n) ? fallback : n
}
const list = (key, fallback = []) => {
  const v = process.env[key]
  if (!v) return fallback
  return v.split(',').map((s) => s.trim()).filter(Boolean)
}

export const env = {
  root: BACKEND_ROOT,
  nodeEnv: NODE_ENV,
  isDev: NODE_ENV === 'development',
  isProd: NODE_ENV === 'production',
  isTest: NODE_ENV === 'test',

  server: {
    port: num('PORT', 5000),
    // Q-12: bind to loopback by default in production (behind same-host Nginx)
    // so the API is not directly reachable on the public network. Override with
    // HOST only when the app must be reachable from another host.
    host: str('HOST', NODE_ENV === 'production' ? '127.0.0.1' : '0.0.0.0'),
    // Q-4: number of trusted reverse-proxy hops. 1 = a single same-host Nginx.
    // This makes req.ip the real client IP so rate limiting is per-client, while
    // NOT blindly trusting arbitrary X-Forwarded-For from direct traffic.
    trustProxy: num('TRUST_PROXY', 1),
    apiPrefix: str('API_PREFIX', '/api/v1'),
    corsOrigins: list('CORS_ORIGIN', ['http://localhost:5173']),
    clientUrl: str('CLIENT_URL', 'http://localhost:5173'),
  },

  db: {
    host: str('DB_HOST', 'localhost'),
    port: num('DB_PORT', 3306),
    user: str('DB_USER', 'root'),
    password: str('DB_PASSWORD', ''),
    database: str('DB_NAME', 'cif_portal'),
    connectionLimit: num('DB_CONNECTION_LIMIT', 10),
    // Session timezone applied to every pooled connection. UTC by default.
    timezone: str('DB_TIMEZONE', '+00:00'),
  },

  jwt: {
    accessSecret: str('JWT_SECRET', 'dev-access-secret'),
    accessExpiresIn: str('JWT_EXPIRES_IN', '15m'),
    refreshSecret: str('JWT_REFRESH_SECRET', 'dev-refresh-secret'),
    refreshExpiresIn: str('JWT_REFRESH_EXPIRES_IN', '7d'),
  },

  otp: {
    expMinutes: num('OTP_EXP_MINUTES', 10),
    length: num('OTP_LENGTH', 6),
  },

  mail: {
    host: str('MAIL_HOST', ''),
    port: num('MAIL_PORT', 587),
    user: str('MAIL_USER', ''),
    password: str('MAIL_PASSWORD', ''),
    from: str('MAIL_FROM', 'CIF Portal <no-reply@iitg.ac.in>'),
  },

  storage: {
    root: str('STORAGE_ROOT', 'storage'),
    // Temp uploads must live OUTSIDE the storage root so they are never within a
    // statically served tree (Q-1/Q-2). Default is backend/tmp/uploads.
    tempDir: str('TEMP_DIR', 'tmp/uploads'),
    maxUploadMb: num('MAX_UPLOAD_MB', 10),
  },
  // Pluggable result storage. 'local' works out of the box; 'gdrive' activates
  // when the service-account JSON + root folder id are supplied.
  resultStorage: {
    provider: str('RESULT_STORAGE_PROVIDER', 'local'),
  },
  gdrive: {
    serviceAccountJson: str('GOOGLE_SERVICE_ACCOUNT_JSON', ''),
    rootFolderId: str('GDRIVE_RESULTS_ROOT_FOLDER_ID', ''),
  },
}

// In production, refuse to boot with insecure default secrets.
export function assertProductionConfig() {
  if (!env.isProd) return
  const problems = []
  const weak = (s) => !s || s.startsWith('dev-') || s.startsWith('change-me') || s.length < 16
  if (weak(env.jwt.accessSecret)) problems.push('JWT_SECRET must be a strong value (>= 16 chars, not a placeholder)')
  if (weak(env.jwt.refreshSecret)) problems.push('JWT_REFRESH_SECRET must be a strong value (>= 16 chars, not a placeholder)')
  if (env.jwt.accessSecret === env.jwt.refreshSecret) problems.push('JWT_SECRET and JWT_REFRESH_SECRET must differ')
  if (!env.db.database) problems.push('DB_NAME is required')
  if (!env.db.password) problems.push('DB_PASSWORD is required in production')
  // OTP / reset links are only emailed when SMTP is configured; without it they
  // would be written to the logs. Refuse to boot a production server like that.
  if (!env.mail.host) problems.push('MAIL_HOST must be set in production (otherwise OTP/reset emails are logged, not sent)')
  if (problems.length) {
    throw new Error(`Invalid production configuration:\n - ${problems.join('\n - ')}`)
  }
}

export default env
