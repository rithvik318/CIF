// H-auth: a deactivated admin must not be able to refresh a session; all of the
// account's sessions are revoked, and reactivation restores login.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { app, request, sql, createAdmin, PASSWORD } from './helpers.js'

test('H-auth: deactivated admin cannot refresh; sessions revoked; reactivation restores', async () => {
  const a = await app()
  const admin = await createAdmin()

  const login = await request(a).post('/api/v1/auth/admin/login').send({ email: admin.email, password: PASSWORD })
  assert.equal(login.status, 200)
  const cookie = login.headers['set-cookie']
  assert.ok(cookie && cookie.length, 'refresh cookie issued')

  // (1)(2) active admin can refresh
  const r1 = await request(a).post('/api/v1/auth/refresh').set('Cookie', cookie)
  assert.equal(r1.status, 200, 'refresh works while active')
  const cookie2 = r1.headers['set-cookie'] || cookie

  // (3) deactivate the admin
  await sql('UPDATE admins SET is_active = 0 WHERE id = ?', [admin.id])

  // (4) refresh now fails
  const r2 = await request(a).post('/api/v1/auth/refresh').set('Cookie', cookie2)
  assert.equal(r2.status, 401, 'deactivated admin cannot refresh (was 200 before the fix)')

  // (7) every session for the account is revoked
  const [{ n }] = await sql(
    "SELECT COUNT(*) AS n FROM auth_sessions WHERE user_type='admin' AND user_id=? AND revoked_at IS NULL AND expires_at > NOW()",
    [admin.id])
  assert.equal(Number(n), 0, 'all active sessions revoked on deactivation')

  // (8) reactivation allows a fresh login again
  await sql('UPDATE admins SET is_active = 1 WHERE id = ?', [admin.id])
  const relogin = await request(a).post('/api/v1/auth/admin/login').send({ email: admin.email, password: PASSWORD })
  assert.equal(relogin.status, 200, 'reactivated admin can log in')
  const r3 = await request(a).post('/api/v1/auth/refresh').set('Cookie', relogin.headers['set-cookie'])
  assert.equal(r3.status, 200, 'refresh works again after reactivation')
})
