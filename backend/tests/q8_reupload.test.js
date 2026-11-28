// Q-8: adding/replacing a result on an already-verified application must not
// downgrade payment/result state or lock the student out.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { app, request, sql, createAdmin, createVerifiedStudent, createInstrument, submitApplication, PDF } from './helpers.js'

async function advance(adminToken, id, status) {
  return request(await app()).patch(`/api/v1/admin/applications/${id}/status`).set('Authorization', `Bearer ${adminToken}`).send({ status })
}

test('Q-8: re-upload after verification keeps it paid/available and adds a result', async () => {
  const a = await app(); const admin = await createAdmin(); const student = await createVerifiedStudent()
  const ins = await createInstrument(admin.token)
  const id = (await submitApplication(student.token, ins.id)).body.data.id
  for (const s of ['Sample Received', 'Testing Started', 'Testing Completed']) await advance(admin.token, id, s)
  await request(a).post(`/api/v1/admin/applications/${id}/result`).set('Authorization', `Bearer ${admin.token}`)
    .attach('result', PDF, { filename: 'r1.pdf', contentType: 'application/pdf' })
  // declare + verify
  await request(a).post(`/api/v1/applications/${id}/pay`).set('Authorization', `Bearer ${student.token}`)
    .field('paymentDate', '2026-01-01').field('utrNumber', 'REUP0001AAA').attach('receipt', PDF, { filename: 'rc.pdf', contentType: 'application/pdf' })
  await request(a).post(`/api/v1/admin/applications/${id}/payment/verify`).set('Authorization', `Bearer ${admin.token}`)

  let row = (await sql('SELECT app_status, payment_status, result_status FROM applications WHERE id=?', [id]))[0]
  assert.deepEqual([row.app_status, row.payment_status, row.result_status], ['Completed', 'Completed', 'Available'])

  // Admin adds ANOTHER result on the completed application.
  const re = await request(a).post(`/api/v1/admin/applications/${id}/result`).set('Authorization', `Bearer ${admin.token}`)
    .attach('result', PDF, { filename: 'r2.pdf', contentType: 'application/pdf' })
  assert.equal(re.status, 200)

  // Must NOT downgrade.
  row = (await sql('SELECT app_status, payment_status, result_status FROM applications WHERE id=?', [id]))[0]
  assert.deepEqual([row.app_status, row.payment_status, row.result_status], ['Completed', 'Completed', 'Available'], 'state preserved after re-upload')

  // Both results exist and the student can still download.
  const docs = (await request(a).get(`/api/v1/applications/${id}/documents`).set('Authorization', `Bearer ${student.token}`)).body.data
  const resultDocs = docs.filter((d) => d.docType === 'result_file')
  assert.equal(resultDocs.length, 2, 'both result documents present')
  for (const d of resultDocs) assert.equal((await request(a).get(d.downloadUrl).set('Authorization', `Bearer ${student.token}`)).status, 200)

  // A second payment attempt is a clean 409, never a 500.
  const rePay = await request(a).post(`/api/v1/applications/${id}/pay`).set('Authorization', `Bearer ${student.token}`)
    .field('paymentDate', '2026-01-02').field('utrNumber', 'REUP0002BBB').attach('receipt', PDF, { filename: 'rc.pdf', contentType: 'application/pdf' })
  assert.equal(rePay.status, 409)
})
