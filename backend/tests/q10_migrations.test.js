// Q-10: forward-only migrations — version tracking, ordering, idempotency, and
// that the target schema changes are present after migrate.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pool, sql } from './helpers.js'
import { applyMigrations, listMigrations } from '../src/db/migrate.js'

test('Q-10: migrations are recorded, ordered, and idempotent', async () => {
  const p = await pool()
  const conn = await p.getConnection()
  try {
    // The test DB was built as schema + migrations, so re-running applies none.
    const res = await applyMigrations(conn, { silent: true })
    assert.equal(res.applied, 0, 'no migrations re-applied on a current DB')

    const recorded = (await sql('SELECT version FROM schema_migrations ORDER BY version')).map((r) => r.version)
    const onDisk = listMigrations().map((f) => f.replace(/\.sql$/, ''))
    assert.deepEqual(recorded, onDisk, 'every migration file is recorded, in order')
    assert.ok(recorded.includes('001_payment_verification'))
    assert.ok(recorded.includes('002_multiple_result_files'))
  } finally {
    conn.release()
  }
})

test('Q-10: target schema changes are present after migration', async () => {
  // payments.status (payment verification)
  const payCols = (await sql(
    "SELECT COLUMN_NAME FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='payments'"
  )).map((r) => r.COLUMN_NAME)
  for (const c of ['status', 'verified_by', 'verified_at', 'rejection_reason']) assert.ok(payCols.includes(c), `payments.${c} exists`)

  // application_documents: generated singleton_key + unique index that permits
  // many result_file rows but one of each singleton type.
  const docCols = (await sql(
    "SELECT COLUMN_NAME FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='application_documents'"
  )).map((r) => r.COLUMN_NAME)
  assert.ok(docCols.includes('singleton_key'), 'singleton_key column exists')
  const idx = (await sql(
    "SELECT INDEX_NAME FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name='application_documents'"
  )).map((r) => r.INDEX_NAME)
  assert.ok(idx.includes('uq_doc_singleton'), 'singleton unique index exists')
  assert.ok(!idx.includes('uq_doc_app_type'), 'old (application_id, doc_type) unique index removed')
})
