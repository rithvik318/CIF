import { pool } from '../config/database.js'
import env from '../config/env.js'

// Infrastructure-level health probe. Reports process uptime and whether the
// database is reachable. No domain/business logic.
export async function getHealth() {
  let database = 'up'
  try {
    const conn = await pool.getConnection()
    try {
      await conn.ping()
    } finally {
      conn.release()
    }
  } catch {
    database = 'down'
  }

  return {
    status: database === 'up' ? 'ok' : 'degraded',
    environment: env.nodeEnv,
    uptimeSeconds: Math.round(process.uptime()),
    database,
    timestamp: new Date().toISOString(),
  }
}

export default { getHealth }
