// Rebuild the TEST database from the first-install schema, then apply migrations.
// Used by `npm run test:reset` (pretest). Never point this at a production DB:
// it DROPs and recreates the schema. It refuses to run unless NODE_ENV=test.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BACKEND_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(BACKEND_ROOT, '..')

if (process.env.NODE_ENV !== 'test') {
  console.error('reset-db.js refuses to run unless NODE_ENV=test (got:', process.env.NODE_ENV, ')')
  process.exit(1)
}

const cfg = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'cif_portal_test',
}
if (!cfg.database.toLowerCase().includes('test')) {
  console.error('Refusing: DB_NAME must contain "test" for the reset script. Got:', cfg.database)
  process.exit(1)
}

function splitStatements(sql) {
  // Strip line comments and split on ';'. The base schema uses no stored
  // DELIMITER blocks (the sample EVENT is commented out), so this is safe.
  return sql
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n')
    .split(/;\s*$/m)
    .map((s) => s.trim())
    .filter(Boolean)
}

async function run() {
  const admin = await mysql.createConnection({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, multipleStatements: true })
  await admin.query(`DROP DATABASE IF EXISTS \`${cfg.database}\``)
  await admin.query(`CREATE DATABASE \`${cfg.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
  await admin.end()

  const db = await mysql.createConnection({ ...cfg, multipleStatements: true })
  const schema = fs.readFileSync(path.join(REPO_ROOT, 'CIF_Phase3_Schema.sql'), 'utf8')
  for (const stmt of splitStatements(schema)) {
    try { await db.query(stmt) } catch (e) { console.error('schema stmt failed:', e.message, '\n', stmt.slice(0, 120)); throw e }
  }
  // Apply forward migrations on top (idempotent runner).
  const { applyMigrations } = await import('../src/db/migrate.js')
  await applyMigrations(db, { silent: true })
  await db.end()
  console.log(`test DB ${cfg.database} rebuilt (schema + migrations)`)
}

run().catch((e) => { console.error(e); process.exit(1) })
