import { test } from 'node:test'
import assert from 'node:assert/strict'
import { app, request, createVerifiedStudent, createAdmin, createInstrument, submitApplication } from './helpers.js'

test('smoke: health is up and harness can drive the real app', async () => {
  const res = await request(await app()).get('/api/v1/health')
  assert.equal(res.status, 200)
  assert.equal(res.body.data.database, 'up')
})

test('smoke: factories create a student, admin, instrument and application', async () => {
  const admin = await createAdmin()
  assert.ok(admin.token, 'admin logged in')
  const student = await createVerifiedStudent()
  assert.ok(student.token, 'student logged in')
  const ins = await createInstrument(admin.token)
  assert.ok(ins?.id, 'instrument created')
  const res = await submitApplication(student.token, ins.id)
  assert.equal(res.status, 201)
  assert.match(res.body.data.applicationCode, /^APP-\d{4}-\d{6}$/)
})
