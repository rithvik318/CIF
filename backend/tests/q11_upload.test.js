// Q-11: upload hygiene — trust bytes not the client MIME, reject empty/oversized,
// cap field count, clean temp on success and failure.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { app, request, sql, createAdmin, createVerifiedStudent, createInstrument, PNG, PDF } from './helpers.js'

const tempDir = () => path.resolve(process.cwd(), process.env.TEMP_DIR || 'tmp/uploads')
const tempCount = () => (fs.existsSync(tempDir()) ? fs.readdirSync(tempDir()).filter((f) => f !== '.gitkeep').length : 0)

function newInstrument(adminToken) {
  return request(global.__app).post('/api/v1/instruments').set('Authorization', `Bearer ${adminToken}`)
}

test('Q-11: valid image upload succeeds', async () => {
  const a = await app(); const admin = await createAdmin()
  const res = await request(a).post('/api/v1/instruments').set('Authorization', `Bearer ${admin.token}`)
    .field('code', `OK-${Date.now()}`).field('name', 'ok').field('typeId', '1').field('availability', 'Available')
    .attach('images', PNG, { filename: 'a.png', contentType: 'image/png' })
  assert.equal(res.status, 201)
})

test('Q-11: wrong MIME header is rejected', async () => {
  const a = await app(); const admin = await createAdmin()
  const res = await request(a).post('/api/v1/instruments').set('Authorization', `Bearer ${admin.token}`)
    .field('code', `W-${Date.now()}`).field('name', 'w').field('typeId', '1').field('availability', 'Available')
    .attach('images', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' })
  assert.equal(res.status, 400)
})

test('Q-11: spoofed content (HTML as image/png) is rejected and temp/dest cleaned', async () => {
  const a = await app(); const admin = await createAdmin()
  const before = tempCount()
  const res = await request(a).post('/api/v1/instruments').set('Authorization', `Bearer ${admin.token}`)
    .field('code', `SP-${Date.now()}`).field('name', 'sp').field('typeId', '1').field('availability', 'Available')
    .attach('images', Buffer.from('<script>alert(1)</script>'), { filename: 'evil.png', contentType: 'image/png' })
  assert.equal(res.status, 400, 'spoofed upload rejected by content check')
  assert.match(res.body.message, /does not match an accepted type/i)
  assert.equal(tempCount(), before, 'no temp leftover after rejection')
})

test('Q-11: zero-byte file is rejected', async () => {
  const a = await app(); const admin = await createAdmin()
  const res = await request(a).post('/api/v1/instruments').set('Authorization', `Bearer ${admin.token}`)
    .field('code', `Z-${Date.now()}`).field('name', 'z').field('typeId', '1').field('availability', 'Available')
    .attach('images', Buffer.alloc(0), { filename: 'empty.png', contentType: 'image/png' })
  assert.equal(res.status, 400)
  assert.match(res.body.message, /empty file/i)
})

test('Q-11: oversized file is rejected by the app limit', async () => {
  const a = await app(); const admin = await createAdmin()
  const big = Buffer.concat([PNG, Buffer.alloc(11 * 1024 * 1024)])
  const res = await request(a).post('/api/v1/instruments').set('Authorization', `Bearer ${admin.token}`)
    .field('code', `B-${Date.now()}`).field('name', 'b').field('typeId', '1').field('availability', 'Available')
    .attach('images', big, { filename: 'big.png', contentType: 'image/png' })
  assert.equal(res.status, 400)
  assert.match(res.body.message, /too large/i)
})

test('Q-11: excessive file count on application submit is rejected', async () => {
  const a = await app(); const admin = await createAdmin(); const student = await createVerifiedStudent()
  const ins = await createInstrument(admin.token)
  const fileField = (await sql(
    `SELECT f.id FROM job_order_fields f JOIN job_order_templates t ON t.id=f.template_id
      WHERE t.instrument_service_id=? AND f.field_type IN ('image_upload','file_upload') LIMIT 1`, [ins.id]))[0]
  let req = request(a).post('/api/v1/applications').set('Authorization', `Bearer ${student.token}`)
    .field('instrumentServiceId', String(ins.id)).field('responses', JSON.stringify([]))
  for (let i = 0; i < 25; i++) req = req.attach(`file_${fileField.id}`, PNG, { filename: `f${i}.png`, contentType: 'image/png' })
  const res = await req
  assert.equal(res.status, 400, 'over-count upload rejected')
})

test('Q-11: unexpected field name on application submit is rejected', async () => {
  const a = await app(); const admin = await createAdmin(); const student = await createVerifiedStudent()
  const ins = await createInstrument(admin.token)
  const res = await request(a).post('/api/v1/applications').set('Authorization', `Bearer ${student.token}`)
    .field('instrumentServiceId', String(ins.id)).field('responses', JSON.stringify([]))
    .attach('evil_field', PNG, { filename: 'x.png', contentType: 'image/png' })
  assert.equal(res.status, 400)
  assert.match(res.body.message, /unexpected file field/i)
})

test('Q-11: valid PDF document upload (forms) succeeds and temp stays clean', async () => {
  const a = await app(); const admin = await createAdmin()
  const before = tempCount()
  const res = await request(a).post('/api/v1/forms').set('Authorization', `Bearer ${admin.token}`)
    .field('title', `Form ${Date.now()}`).field('uploadDate', '2026-01-01')
    .attach('pdf', PDF, { filename: 'f.pdf', contentType: 'application/pdf' })
  assert.equal(res.status, 201)
  assert.equal(tempCount(), before, 'forms upload does not use temp')
})
