// Q-3: a student-declared payment is Pending and unlocks nothing until an admin
// verifies it; rejection keeps results locked and preserves the submission.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { app, request, sql, createAdmin, createVerifiedStudent, createInstrument, submitApplication, PNG, PDF } from './helpers.js'

async function advance(adminToken, id, status) {
  return request(await app()).patch(`/api/v1/admin/applications/${id}/status`).set('Authorization', `Bearer ${adminToken}`).send({ status })
}
// Drive one application to "results uploaded, payment pending/locked".
async function readyForPayment(admin, student) {
  const ins = await createInstrument(admin.token)
  const sub = await submitApplication(student.token, ins.id)
  const id = sub.body.data.id
  for (const s of ['Sample Received', 'Testing Started', 'Testing Completed']) await advance(admin.token, id, s)
  const up = await request(await app()).post(`/api/v1/admin/applications/${id}/result`).set('Authorization', `Bearer ${admin.token}`)
    .attach('result', PDF, { filename: 'r.pdf', contentType: 'application/pdf' })
  assert.equal(up.status, 200)
  return { id, charge: Number(sub.body.data.chargeAmount) }
}
const declare = (token, id, utr) => request(global.__a).post(`/api/v1/applications/${id}/pay`).set('Authorization', `Bearer ${token}`)
  .field('paymentDate', '2026-01-01').field('utrNumber', utr).attach('receipt', PNG, { filename: 'rc.png', contentType: 'image/png' })
const resultDl = (token, id) => request(global.__a).get(`/api/v1/applications/${id}/documents/result_file/download`).set('Authorization', `Bearer ${token}`)

test('Q-3: declaration stays Pending and does not unlock; admin verify unlocks; revenue only when verified', async () => {
  const a = global.__a = await app()
  const admin = await createAdmin(); const student = await createVerifiedStudent()
  const { id, charge } = await readyForPayment(admin, student)

  const revBefore = (await request(a).get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${admin.token}`)).body.data.revenue.verifiedPayments

  // (1)(2)(12) declare with a syntactically valid UTR + attempts to manipulate state via body
  const pay = await request(a).post(`/api/v1/applications/${id}/pay`).set('Authorization', `Bearer ${admin.token ? admin.token : ''}`)
  // use student token properly:
  const payRes = await request(a).post(`/api/v1/applications/${id}/pay`).set('Authorization', `Bearer ${student.token}`)
    .field('paymentDate', '2026-01-01').field('utrNumber', 'VALIDUTR123')
    .field('status', 'Completed').field('payment_status', 'Completed').field('amount', '1')
    .attach('receipt', PNG, { filename: 'rc.png', contentType: 'image/png' })
  assert.equal(payRes.status, 200)
  assert.equal(payRes.body.data.resultUnlocked, false, 'declaration does not unlock')

  let row = (await sql('SELECT app_status, payment_status, result_status FROM applications WHERE id=?', [id]))[0]
  assert.equal(row.payment_status, 'Pending')
  assert.equal(row.result_status, 'Locked', 'result stays locked after declaration')
  const prow = (await sql('SELECT amount, status FROM payments WHERE application_id=?', [id]))[0]
  assert.equal(prow.status, 'Pending')
  assert.equal(Number(prow.amount), charge, 'amount comes from charge, not body.amount')

  // (1) owner cannot download the result while pending
  assert.equal((await resultDl(student.token, id)).status, 403, 'result locked while pending')

  // (7) pending payment is NOT counted as verified revenue
  const dash1 = (await request(a).get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${admin.token}`)).body.data
  assert.equal(dash1.revenue.verifiedPayments, revBefore, 'pending not counted as revenue')
  assert.ok(dash1.payments.awaitingVerification >= 1, 'declaration shown as awaiting verification')

  // (3) student cannot call the admin verify endpoint
  assert.equal((await request(a).post(`/api/v1/admin/applications/${id}/payment/verify`).set('Authorization', `Bearer ${student.token}`)).status, 403)

  // (4)(5) admin verifies -> unlocks
  const ver = await request(a).post(`/api/v1/admin/applications/${id}/payment/verify`).set('Authorization', `Bearer ${admin.token}`)
  assert.equal(ver.status, 200)
  row = (await sql('SELECT app_status, payment_status, result_status FROM applications WHERE id=?', [id]))[0]
  assert.equal(row.payment_status, 'Completed')
  assert.equal(row.result_status, 'Available')
  assert.equal(row.app_status, 'Completed')
  assert.equal((await resultDl(student.token, id)).status, 200, 'owner downloads after verification')

  // (6) verified payment now counts as revenue
  const dash2 = (await request(a).get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${admin.token}`)).body.data
  assert.equal(dash2.revenue.verifiedPayments, revBefore + charge, 'verified payment counted as revenue')

  // (10) another student still cannot download
  const other = await createVerifiedStudent()
  assert.equal((await resultDl(other.token, id)).status, 403)

  void pay
})

test('Q-3: fake UTR declaration cannot be self-verified; admin reject keeps it locked and preserved', async () => {
  const a = global.__a = await app()
  const admin = await createAdmin(); const student = await createVerifiedStudent()
  const { id } = await readyForPayment(admin, student)

  // fake-but-valid-format UTR
  const payRes = await declare(student.token, id, 'FAKEUTR0001')
  assert.equal(payRes.status, 200)
  assert.equal((await resultDl(student.token, id)).status, 403, 'fake declaration does not unlock')

  // (8) admin rejects -> locked, info preserved
  const rej = await request(a).post(`/api/v1/admin/applications/${id}/payment/reject`).set('Authorization', `Bearer ${admin.token}`).send({ reason: 'UTR not found in bank statement' })
  assert.equal(rej.status, 200)
  const row = (await sql('SELECT payment_status, result_status FROM applications WHERE id=?', [id]))[0]
  assert.equal(row.result_status, 'Locked', 'result still locked after rejection')
  assert.equal(row.payment_status, 'Rejected')
  const prow = (await sql('SELECT status, utr_number, rejection_reason FROM payments WHERE application_id=?', [id]))[0]
  assert.equal(prow.status, 'Rejected')
  assert.equal(prow.utr_number, 'FAKEUTR0001', 'submitted info preserved')
  assert.match(prow.rejection_reason, /bank statement/)
  assert.equal((await resultDl(student.token, id)).status, 403)

  // reject requires a reason
  const { id: id2 } = await readyForPayment(admin, student)
  await declare(student.token, id2, 'UTR2222AAAA')
  assert.equal((await request(a).post(`/api/v1/admin/applications/${id2}/payment/reject`).set('Authorization', `Bearer ${admin.token}`).send({})).status, 400)

  // student may re-declare after rejection
  const re = await declare(student.token, id, 'NEWUTR55555')
  assert.equal(re.status, 200)
  assert.equal((await sql('SELECT status FROM payments WHERE application_id=?', [id]))[0].status, 'Pending')
})

test('Q-3: double declaration and duplicate UTR are safe (409, never 500)', async () => {
  const a = global.__a = await app()
  const admin = await createAdmin(); const s1 = await createVerifiedStudent(); const s2 = await createVerifiedStudent()
  const r1 = await readyForPayment(admin, s1)
  const r2 = await readyForPayment(admin, s2)

  assert.equal((await declare(s1.token, r1.id, 'SHAREDUTR01')).status, 200)
  // same student declaring again while Pending -> 409
  assert.equal((await declare(s1.token, r1.id, 'SHAREDUTR01')).status, 409)
  // another application reusing the same UTR -> 409 (not 500)
  assert.equal((await declare(s2.token, r2.id, 'SHAREDUTR01')).status, 409)
  // verify then re-pay -> 409
  await request(a).post(`/api/v1/admin/applications/${r1.id}/payment/verify`).set('Authorization', `Bearer ${admin.token}`)
  assert.equal((await declare(s1.token, r1.id, 'ANOTHERUTR9')).status, 409)
})
