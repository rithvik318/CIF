// Q-7: canonical availability states + multiple result files (no result_file_N),
// individually downloadable, with filesystem/DB consistency and orphan cleanup.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { app, request, sql, createAdmin, createVerifiedStudent, createInstrument, submitApplication, PDF } from './helpers.js'

async function advance(adminToken, id, status) {
  return request(await app()).patch(`/api/v1/admin/applications/${id}/status`).set('Authorization', `Bearer ${adminToken}`).send({ status })
}
async function toTestingComplete(admin, student) {
  const ins = await createInstrument(admin.token)
  const sub = await submitApplication(student.token, ins.id)
  const id = sub.body.data.id
  for (const s of ['Sample Received', 'Testing Started', 'Testing Completed']) await advance(admin.token, id, s)
  return id
}

test('Q-7: every canonical availability value is accepted; legacy "Unavailable" is rejected', async () => {
  const a = await app(); const admin = await createAdmin()
  const ins = await createInstrument(admin.token)
  const put = (availability, extra = {}) => {
    let r = request(a).put(`/api/v1/instruments/${ins.id}`).set('Authorization', `Bearer ${admin.token}`).field('availability', availability)
    if (extra.restorationDate) r = r.field('restorationDate', extra.restorationDate)
    if (extra.boundaryDays != null) r = r.field('boundaryDays', String(extra.boundaryDays))
    return r
  }
  assert.equal((await put('Available')).status, 200)
  assert.equal((await put('Under Maintenance', { restorationDate: '2026-12-01', boundaryDays: 10 })).status, 200)
  assert.equal((await put('Temporarily Unavailable', { restorationDate: '2026-12-01', boundaryDays: 10 })).status, 200)
  assert.equal((await put('Permanently Unavailable', { restorationDate: '2026-12-01', boundaryDays: 10 })).status, 200)
  // The value the old UI offered but the service rejected is now refused at validation.
  assert.equal((await put('Unavailable', { restorationDate: '2026-12-01', boundaryDays: 10 })).status, 422)
})

test('Q-7: multiple result files — first, second, batch; each downloadable by id', async () => {
  const a = await app(); const admin = await createAdmin(); const student = await createVerifiedStudent()
  const id = await toTestingComplete(admin, student)

  // First result (single)
  assert.equal((await request(a).post(`/api/v1/admin/applications/${id}/result`).set('Authorization', `Bearer ${admin.token}`)
    .attach('result', PDF, { filename: 'r1.pdf', contentType: 'application/pdf' })).status, 200)
  // Two more in ONE request (previously threw 500 on the ENUM)
  assert.equal((await request(a).post(`/api/v1/admin/applications/${id}/result`).set('Authorization', `Bearer ${admin.token}`)
    .attach('result', PDF, { filename: 'r2.pdf', contentType: 'application/pdf' })
    .attach('result', PDF, { filename: 'r3.pdf', contentType: 'application/pdf' })).status, 200)

  const rows = await sql("SELECT doc_type FROM application_documents WHERE application_id=? AND doc_type='result_file'", [id])
  assert.equal(rows.length, 3, 'three result_file rows, all same doc_type')
  assert.equal(rows.filter((r) => r.doc_type === 'result_file').length, 3)

  // Verify payment so the owner may download.
  await request(a).post(`/api/v1/applications/${id}/pay`).set('Authorization', `Bearer ${student.token}`)
    .field('paymentDate', '2026-01-01').field('utrNumber', 'RESMULTI001').attach('receipt', PDF, { filename: 'rc.pdf', contentType: 'application/pdf' })
  await request(a).post(`/api/v1/admin/applications/${id}/payment/verify`).set('Authorization', `Bearer ${admin.token}`)

  const docs = (await request(a).get(`/api/v1/applications/${id}/documents`).set('Authorization', `Bearer ${student.token}`)).body.data
  const resultDocs = docs.filter((d) => d.docType === 'result_file')
  assert.equal(resultDocs.length, 3, 'three result documents listed')
  for (const d of resultDocs) {
    assert.match(d.downloadUrl, /\/documents\/result\/\d+\/download$/)
    const dl = await request(a).get(d.downloadUrl.replace('/api/v1', '/api/v1')).set('Authorization', `Bearer ${student.token}`)
    assert.equal(dl.status, 200, `owner downloads result ${d.id}`)
  }
  // Another student cannot download any of them
  const other = await createVerifiedStudent()
  assert.equal((await request(a).get(resultDocs[0].downloadUrl).set('Authorization', `Bearer ${other.token}`)).status, 403)
})

test('Q-7: a failed DB transaction leaves no orphaned result files on disk', async () => {
  const admin = await createAdmin(); const student = await createVerifiedStudent()
  const id = await toTestingComplete(admin, student)
  const code = (await sql('SELECT application_code FROM applications WHERE id=?', [id]))[0].application_code

  const svc = (await import('../src/services/adminApplication.service.js')).adminApplicationService
  const model = (await import('../src/models/applicationDocument.model.js')).applicationDocumentModel
  const origInsert = model.insert
  model.insert = async () => { throw new Error('forced failure after file copy') }
  let threw = false
  try {
    await svc.uploadResult(id, [{ path: writeTmp(), originalname: 'x.pdf', mimetype: 'application/pdf', size: PDF.length }], admin.id, {})
  } catch { threw = true } finally { model.insert = origInsert }
  assert.ok(threw, 'uploadResult rejected on DB failure')

  const dir = path.resolve(process.cwd(), process.env.STORAGE_ROOT || 'storage', 'results-store', code)
  const files = fs.existsSync(dir) ? fs.readdirSync(dir) : []
  assert.equal(files.length, 0, `no orphaned result files, found: ${files.join(',')}`)
})

// write a throwaway temp file to stand in for a multer upload
function writeTmp() {
  const dir = path.resolve(process.cwd(), process.env.TEMP_DIR || 'tmp/uploads')
  fs.mkdirSync(dir, { recursive: true })
  const p = path.join(dir, `stub_${Date.now()}_${Math.random().toString(16).slice(2)}.pdf`)
  fs.writeFileSync(p, PDF)
  return p
}
