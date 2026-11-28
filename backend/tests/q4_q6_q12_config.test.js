// Q-4 (per-client rate limiting behind a proxy), Q-6 (production config fail-fast
// + no stack leak) and Q-12 (safe default host binding).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { app, request } from './helpers.js'

const BACKEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// Run `node server.js` with the given env; resolve the exit code (killing it if
// it stays up, which means it started successfully).
function runServer(extraEnv, { expectBoot = false } = {}) {
  return new Promise((resolve) => {
    const child = spawn('node', ['server.js'], {
      cwd: BACKEND,
      env: { ...process.env, ...extraEnv },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let out = ''
    let settled = false
    const done = (code, booted) => { if (settled) return; settled = true; try { child.kill('SIGKILL') } catch {}; resolve({ code, out, booted }) }
    child.stdout.on('data', (d) => { out += d; if (expectBoot && /running in/.test(out)) done(null, true) })
    child.stderr.on('data', (d) => { out += d })
    child.on('exit', (code) => done(code, false))
    setTimeout(() => done(null, false), 12000)
  })
}

const prodBase = {
  NODE_ENV: 'production',
  DB_HOST: process.env.DB_HOST || 'localhost', DB_PORT: process.env.DB_PORT || '3306',
  DB_USER: process.env.DB_USER || 'cif_test', DB_PASSWORD: process.env.DB_PASSWORD || 'cif_test_pw',
  DB_NAME: process.env.DB_NAME || 'cif_portal_test',
  STORAGE_ROOT: './storage_test', TEMP_DIR: './tmp_uploads_test',
  CORS_ORIGIN: 'https://cif.example', CLIENT_URL: 'https://cif.example',
  MAIL_HOST: 'smtp.example', HOST: '127.0.0.1',
}

test('Q-6: placeholder production JWT secret fails startup (non-zero exit)', async () => {
  const { code, out } = await runServer({ ...prodBase, PORT: '5401', JWT_SECRET: 'change-me-access', JWT_REFRESH_SECRET: 'change-me-refresh' })
  assert.notEqual(code, 0, 'process must exit non-zero')
  assert.match(out, /JWT_SECRET/i)
})

test('Q-6: missing MAIL_HOST in production fails startup (non-zero exit)', async () => {
  const { code, out } = await runServer({ ...prodBase, PORT: '5402', MAIL_HOST: '', JWT_SECRET: 'strong-access-secret-abc123', JWT_REFRESH_SECRET: 'strong-refresh-secret-xyz789' })
  assert.notEqual(code, 0)
  assert.match(out, /MAIL_HOST/i)
})

test('Q-6: a fully-configured production server boots', async () => {
  const { booted } = await runServer({ ...prodBase, PORT: '5403', JWT_SECRET: 'strong-access-secret-abc123', JWT_REFRESH_SECRET: 'strong-refresh-secret-xyz789' }, { expectBoot: true })
  assert.equal(booted, true, 'server reached the listening state with valid prod config')
})

test('Q-6: production error responses hide the stack; development shows it', async () => {
  const prod = execFileSync('node', ['tests/fixtures/run-errorhandler.mjs'], { cwd: BACKEND, env: { ...process.env, NODE_ENV: 'production' } }).toString()
  const prodBody = JSON.parse(prod)
  assert.equal(prodBody.message, 'Internal server error')
  assert.ok(!('stack' in prodBody), 'no stack in production')
  assert.ok(!JSON.stringify(prodBody).includes('secret-internal-detail'), 'no internal detail leaked')

  const dev = execFileSync('node', ['tests/fixtures/run-errorhandler.mjs'], { cwd: BACKEND, env: { ...process.env, NODE_ENV: 'development' } }).toString()
  const devBody = JSON.parse(dev)
  assert.ok('stack' in devBody, 'stack present in development for debugging')
})

test('Q-12: production defaults to binding 127.0.0.1; development to 0.0.0.0', async () => {
  const script = "import('./src/config/env.js').then(m=>process.stdout.write(m.default.server.host))"
  const prodHost = execFileSync('node', ['--input-type=module', '-e', script], { cwd: BACKEND, env: { ...process.env, NODE_ENV: 'production' } }).toString()
  assert.equal(prodHost, '127.0.0.1')
  const devEnv = { ...process.env, NODE_ENV: 'development' }
  delete devEnv.HOST
  const devHost = execFileSync('node', ['--input-type=module', '-e', script], { cwd: BACKEND, env: devEnv }).toString()
  assert.equal(devHost, '0.0.0.0')
})

test('Q-4: rate limiting is per-client-IP behind the proxy (one client cannot lock out others)', async () => {
  const a = await app()
  const env = (await import('../src/config/env.js')).default
  const orig = env.isTest
  env.isTest = false // the limiter is skipped in test mode; exercise it here
  try {
    const hit = (ip) => request(a).post('/api/v1/auth/admin/login').set('X-Forwarded-For', ip).send({ email: 'nobody@x.test', password: 'wrong' })
    let last
    for (let i = 0; i < 12; i++) last = await hit('203.0.113.50')
    assert.equal(last.status, 429, 'client A is rate-limited after exceeding its own bucket')
    const other = await hit('198.51.100.77')
    assert.notEqual(other.status, 429, 'a different client IP is NOT globally locked out')
  } finally {
    env.isTest = orig
  }
})
