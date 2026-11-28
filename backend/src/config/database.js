import mysql from 'mysql2/promise'
import env from './env.js'
import logger from '../utils/logger.js'

// A single shared connection pool for the whole app. Import { pool } wherever a
// query is needed. `timezone: 'Z'` makes the driver serialize/parse JS Dates as
// UTC; the connection hook below pins the MySQL SESSION timezone to UTC so that
// NOW(), CURRENT_TIMESTAMP and DEFAULT CURRENT_TIMESTAMP also evaluate in UTC.
// Together these guarantee a single, consistent UTC time domain end to end.
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  queueLimit: 0,
  namedPlaceholders: true,
  charset: 'utf8mb4_unicode_ci',
  timezone: 'Z',
})

// Force the session timezone to UTC for every new pooled connection. Using a
// fixed offset ('+00:00') avoids any dependency on the server's named-timezone
// tables. This is what makes SQL time comparisons (e.g. `expires_at > NOW()`)
// correct regardless of the MySQL server's system timezone.
pool.on('connection', (connection) => {
  connection.query(`SET time_zone = '${env.db.timezone}'`)
})

// Verify connectivity at boot. Throws if the database is unreachable. Also logs
// the effective session timezone so any UTC misconfiguration is visible on start.
export async function connectDatabase() {
  const connection = await pool.getConnection()
  try {
    await connection.ping()
    const [[tz]] = await connection.query(
      `SELECT @@session.time_zone AS session_tz, NOW() AS db_now, UTC_TIMESTAMP() AS db_utc`
    )
    logger.info(`MySQL connected → ${env.db.host}:${env.db.port}/${env.db.database}`)
    logger.info(`MySQL session timezone: ${tz.session_tz} (NOW=${tz.db_now.toISOString?.() ?? tz.db_now})`)
  } finally {
    connection.release()
  }
}

// Gracefully close the pool on shutdown.
export async function closeDatabase() {
  try {
    await pool.end()
    logger.info('MySQL pool closed')
  } catch (err) {
    logger.error('Error closing MySQL pool', err)
  }
}

export default pool
