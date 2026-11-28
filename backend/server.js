import app from './app.js'
import env, { assertProductionConfig } from './src/config/env.js'
import { connectDatabase, closeDatabase } from './src/config/database.js'
import { initStorage } from './src/utils/fileHelper.js'
import logger from './src/utils/logger.js'

let server

async function start() {
  // Fail fast on insecure production configuration.
  assertProductionConfig()

  // Ensure the storage tree exists.
  initStorage()

  // Verify the database connection. In development we still boot if the DB is
  // unreachable (so the API can be inspected); in production we abort.
  try {
    await connectDatabase()
  } catch (err) {
    logger.error('Database connection failed:', err.message)
    if (env.isProd) {
      process.exit(1)
    } else {
      logger.warn('Continuing without a database connection (development only).')
    }
  }

  // Q-12: bind the configured host (loopback by default in production).
  server = app.listen(env.server.port, env.server.host, () => {
    logger.info(`CIF Portal API running in ${env.nodeEnv} on http://${env.server.host}:${env.server.port}`)
    logger.info(`Base path: ${env.server.apiPrefix}`)
  })
}

// --- Graceful shutdown ---
async function shutdown(signal) {
  logger.info(`${signal} received — shutting down gracefully...`)
  if (server) {
    await new Promise((resolve) => server.close(resolve))
  }
  await closeDatabase()
  process.exit(0)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection:', reason)
})
process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception:', err)
  process.exit(1)
})

// Q-6: a startup failure (e.g. invalid production configuration) must surface as
// a NON-ZERO exit so PM2/systemd see a real failure instead of a clean exit.
start().catch((err) => {
  logger.error('Fatal startup error:', err?.message || err)
  process.exit(1)
})
