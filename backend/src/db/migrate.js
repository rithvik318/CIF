// Forward-only migration runner.
//
// - Migrations are .sql files in backend/migrations, named NNN_description.sql
//   and applied in ascending filename order.
// - Applied versions are recorded in `schema_migrations`; a version is never
//   re-run, which makes the runner safe to invoke repeatedly.
// - Each migration's statements run inside a single connection; a failing
//   statement aborts the run and the version is NOT recorded, so the next run
//   retries it. (MySQL auto-commits DDL, so a migration should be written so a
//   partial apply is re-runnable, or kept to a single DDL statement.)
//
// Usage:
//   import { applyMigrations } from './db/migrate.js'; await applyMigrations(conn)
//   or as a script:  node src/db/migrate.js   (uses the app's env/pool)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const MIGRATIONS_DIR = path.resolve(__dirname, '..', '..', 'migrations')

function splitStatements(sql) {
  return sql
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n')
    .split(/;\s*$/m)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function listMigrations() {
  if (!fs.existsSync(MIGRATIONS_DIR)) return []
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d+.*\.sql$/.test(f))
    .sort()
}

export async function applyMigrations(conn, { silent = false } = {}) {
  const log = (...a) => { if (!silent) console.log(...a) }
  await conn.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       version     VARCHAR(255) NOT NULL,
       applied_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
       PRIMARY KEY (version)
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  )
  const [rows] = await conn.query('SELECT version FROM schema_migrations')
  const applied = new Set(rows.map((r) => r.version))
  const files = listMigrations()
  let count = 0
  for (const file of files) {
    const version = file.replace(/\.sql$/, '')
    if (applied.has(version)) continue
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
    for (const stmt of splitStatements(sql)) {
      await conn.query(stmt)
    }
    await conn.query('INSERT INTO schema_migrations (version) VALUES (?)', [version])
    log(`  migrated: ${version}`)
    count++
  }
  log(count ? `${count} migration(s) applied` : 'migrations up to date')
  return { applied: count, total: files.length }
}

// Standalone entry point: `node src/db/migrate.js`
if (import.meta.url === `file://${process.argv[1]}`) {
  const { pool, closeDatabase } = await import('../config/database.js')
  const conn = await pool.getConnection()
  try {
    await applyMigrations(conn)
  } catch (e) {
    console.error('Migration failed:', e.message)
    conn.release()
    await closeDatabase()
    process.exit(1)
  }
  conn.release()
  await closeDatabase()
  process.exit(0)
}

export default { applyMigrations, listMigrations }
