// Q-1 / Q-2: private files must never be reachable through the static /files
// mount (directly, percent-encoded, or mixed-case), results must not be public,
// temp must be cleaned, and legitimate public files must still work.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  app, request, sql, createAdmin, createVerifiedStudent, createInstrument, submitApplication, PNG, PDF,
} from './helpers.js'

async function advance(adminToken, id, status) {
  return request(await app()).patch(`/api/v1/admin/applications/${id}/status`)
    .set('Authorization', `Bearer ${adminToken}`).send({ status })
}

test('Q-1/Q-2: private file exposure, public files, temp cleanup', async () => {
  const a = await app()
  const admin = await createAdmin()
  const studentA = await createVerifiedStudent()
  const studentB = await createVerifiedStudent()

  // Public asset: create an instrument WITH an image, confirm it serves.
  const insRes = await request(a).post('/api/v1/instruments')
    .set('Authorization', `Bearer ${admin.token}`)
    .field('code', `PUB-${Date.now()}`).field('name', 'Public Ins').field('typeId', '1').field('availability', 'Available')
    .field('prices', JSON.stringify([{ instituteTypeId: 1, price: 1000 }]))
    .field('jobOrder', JSON.stringify({ title: 'JO', fields: [{ label: 'Sample', fieldType: 'short_text', required: true }] }))
    .attach('images', PNG, { filename: 'pic.png', contentType: 'image/png' })
  const imageUrl = insRes.body.data.images?.[0]?.url // e.g. /files/instruments/xx.png
  assert.ok(imageUrl && imageUrl.startsWith('/files/instruments/'), 'instrument image url present')

  const insId = (await createInstrument(admin.token)).id
  const subRes = await submitApplication(studentA.token, insId)
  assert.equal(subRes.status, 201)
  const appId = subRes.body.data.id
  const code = subRes.body.data.applicationCode

  // Generate the job-order PDF (owner lists own docs → lazy create on disk).
  await request(a).get(`/api/v1/applications/${appId}/documents`).set('Authorization', `Bearer ${studentA.token}`)
  const jo = `/files/applications/${code}/generated/job-order-${code}.pdf`

  // Upload a result so results-store has a private file on disk.
  for (const s of ['Sample Received', 'Testing Started', 'Testing Completed']) await advance(admin.token, appId, s)
  const up = await request(a).post(`/api/v1/admin/applications/${appId}/result`)
    .set('Authorization', `Bearer ${admin.token}`)
    .attach('result', PDF, { filename: 'result.pdf', contentType: 'application/pdf' })
  assert.equal(up.status, 200)
  const resultRel = (await sql("SELECT file_path FROM application_documents WHERE application_id=? AND doc_type='result_file' LIMIT 1", [appId]))[0].file_path

  const get = (p) => request(a).get(p)

  // (9) legitimate public file still works
  assert.equal((await get(imageUrl)).status, 200, 'public instrument image serves')

  // (1) unauthenticated application file via /files fails
  assert.notEqual((await get(jo)).status, 200, 'plain application path not served')
  // (2) percent-encoded path fails
  assert.notEqual((await get(`/files/%61pplications/${code}/generated/job-order-${code}.pdf`)).status, 200, 'encoded path not served')
  // (3) mixed-case path fails
  assert.notEqual((await get(`/files/Applications/${code}/generated/job-order-${code}.pdf`)).status, 200, 'mixed-case path not served')
  // (4) unauthenticated result download via /files fails
  assert.notEqual((await get(`/files/${resultRel}`)).status, 200, 'results-store not served')
  assert.notEqual((await get(`/files/%72esults-store/${code}/x.pdf`)).status, 200, 'encoded results-store not served')
  // (8) temp is never publicly served
  assert.notEqual((await get('/files/temp/whatever.pdf')).status, 200, 'temp not served')
  assert.notEqual((await get('/files/tmp/whatever.pdf')).status, 200, 'tmp not served')

  // (7) another student cannot download via the authenticated route
  const bDoc = await get(`/api/v1/applications/${appId}/documents/job_order_pdf/download`).set('Authorization', `Bearer ${studentB.token}`)
  assert.equal(bDoc.status, 403, 'cross-user document download forbidden')

  // Q-2 temp cleanup: no temp files left after the result upload
  const tempDir = path.resolve(process.cwd(), process.env.TEMP_DIR || 'tmp/uploads')
  const leftovers = fs.existsSync(tempDir) ? fs.readdirSync(tempDir).filter((f) => f !== '.gitkeep') : []
  assert.equal(leftovers.length, 0, `temp dir should be empty, found: ${leftovers.join(',')}`)
})
