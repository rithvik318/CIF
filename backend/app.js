import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import compression from 'compression'
import cookieParser from 'cookie-parser'

import env from './src/config/env.js'
import { STORAGE_DIRS, PUBLIC_STORAGE_DIRS } from './src/config/storage.js'
import { requestLogger } from './src/middleware/requestLogger.js'
import { notFound, errorHandler } from './src/middleware/errorHandler.js'
import apiRoutes from './src/routes/index.js'

const app = express()

// Q-4: trust exactly the configured number of reverse-proxy hops so req.ip is
// the real client IP (correct rate limiting, session IPs and logs) without
// trusting spoofed X-Forwarded-For from direct Internet traffic.
app.set('trust proxy', env.server.trustProxy)

// --- Security & platform middleware ---
app.disable('x-powered-by')
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
)
app.use(
  cors({
    origin: env.server.corsOrigins,
    credentials: true,
  })
)
app.use(compression())

// --- Body parsing ---
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

// --- Request logging ---
app.use(requestLogger)

// --- Static serving of uploaded PUBLIC assets only ---
// SECURITY (Q-1/Q-2): never statically serve STORAGE_ROOT. The storage tree
// holds private, user-owned files (applications/, results-store/, temp/) that
// must only be delivered through authenticated, ownership- and payment-checked
// download routes. We therefore mount express.static on each explicitly public
// subdirectory, so there is no code path that exposes a private directory — a
// prefix-string block in front of a whole-root mount was bypassable with a
// percent-encoded path. Anything else under /files is a hard 404.
for (const name of PUBLIC_STORAGE_DIRS) {
  app.use(
    `/files/${name}`,
    express.static(STORAGE_DIRS[name], { fallthrough: true, index: false, dotfiles: 'ignore' })
  )
}
app.use('/files', (req, res) => res.status(404).json({ success: false, message: 'Not found.' }))

// --- Root info ---
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'CIF Management Portal API',
    version: '1.0.0',
    docs: `${env.server.apiPrefix}/health`,
  })
})

// --- API routes ---
app.use(env.server.apiPrefix, apiRoutes)

// --- 404 + centralized error handling (must be last) ---
app.use(notFound)
app.use(errorHandler)

export default app
