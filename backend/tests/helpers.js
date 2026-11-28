// Shared test helpers. Importing this installs an in-process capture of the dev
// mail transport output so tests can read the OTP / reset link the app "sends".
import request from 'supertest'
import { after } from 'node:test'

// Close the DB pool once this test process finishes so the runner can exit.
after(async () => {
  try { const db = await import('../src/config/database.js'); await db.closeDatabase() } catch { /* ignore */ }
})

// ---- dev-email capture (logger.info prints "[DEV EMAIL] ..." when MAIL_HOST is unset) ----
const emailLog = []
for (const fn of ['log', 'info', 'warn', 'error']) {
  const orig = console[fn].bind(console)
  console[fn] = (...args) => {
    const line = args.map((a) => (typeof a === 'string' ? a : '')).join(' ')
    if (line.includes('[DEV EMAIL]')) emailLog.push(line)
    // stay quiet during tests but keep real errors visible
    if (fn === 'error') orig(...args)
  }
}
export function lastOtpFor(email) {
  for (let i = emailLog.length - 1; i >= 0; i--) {
    if (emailLog[i].includes(`to=${email}`)) {
      const m = emailLog[i].match(/Your OTP is (\d{4,8})/)
      if (m) return m[1]
    }
  }
  return null
}
export function lastResetUrlFor(email) {
  for (let i = emailLog.length - 1; i >= 0; i--) {
    if (emailLog[i].includes(`to=${email}`)) {
      const m = emailLog[i].match(/reset-password\?token=([a-f0-9]+)/)
      if (m) return m[1]
    }
  }
  return null
}

// app + pool are imported lazily so env is already set by the test runner.
let _app, _pool, _hashPassword
export async function app() {
  if (!_app) _app = (await import('../app.js')).default
  return _app
}
export async function pool() {
  if (!_pool) _pool = (await import('../src/config/database.js')).pool
  return _pool
}
export async function sql(q, params = []) {
  const p = await pool()
  const [rows] = await p.query(q, params)
  return rows
}
async function hashPassword(pw) {
  if (!_hashPassword) _hashPassword = (await import('../src/utils/password.js')).hashPassword
  return _hashPassword(pw)
}

export const PASSWORD = 'Repro@123'
export const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010806000000' +
  '1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082', 'hex')
export const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n')
export const GIF = Buffer.from('47494638396101000100800000000000ffffff21f90401000000002c00000000010001000002024401003b', 'hex')

let seq = 0
const uniq = () => `${Date.now().toString(36)}${seq++}`

export async function createVerifiedStudent(over = {}) {
  const a = await app()
  const email = over.email || `stu_${uniq()}@test.local`
  await request(a).post('/api/v1/auth/student/register').send({
    fullName: over.fullName || 'Test Student',
    email,
    institute: 'IIT Guwahati',
    instituteType: 'Educational Institute of North-East',
    academicCategory: 'PhD',
    phone: '+919000000000',
    password: PASSWORD,
    confirmPassword: PASSWORD,
  })
  await sql('UPDATE students SET email_verified_at = NOW() WHERE email = ?', [email])
  const token = await loginStudent(email)
  const id = (await sql('SELECT id FROM students WHERE email = ?', [email]))[0].id
  return { email, password: PASSWORD, token, id }
}

export async function createAdmin(over = {}) {
  const email = over.email || `adm_${uniq()}@test.local`
  const hash = await hashPassword(PASSWORD)
  await sql(
    'INSERT INTO admins (name,email,phone,password_hash,is_active) VALUES (?,?,?,?,1)',
    [over.name || 'Test Admin', email, '+910000000000', hash]
  )
  const token = await loginAdmin(email)
  const id = (await sql('SELECT id FROM admins WHERE email = ?', [email]))[0].id
  return { email, password: PASSWORD, token, id }
}

export async function loginStudent(email, password = PASSWORD) {
  const res = await request(await app()).post('/api/v1/auth/student/login').send({ email, password })
  return res.body?.data?.accessToken
}
export async function loginAdmin(email, password = PASSWORD) {
  const res = await request(await app()).post('/api/v1/auth/admin/login').send({ email, password })
  return res.body?.data?.accessToken
}

export async function createInstrument(adminToken, over = {}) {
  const a = await app()
  const itId = (await sql("SELECT id FROM institute_types WHERE name='Educational Institute of North-East'"))[0].id
  const req = request(a).post('/api/v1/instruments')
    .set('Authorization', `Bearer ${adminToken}`)
    .field('code', over.code || `INS-${uniq()}`)
    .field('name', over.name || 'Test Instrument')
    .field('typeId', String(over.typeId || 1))
    .field('availability', over.availability || 'Available')
    .field('prices', JSON.stringify(over.prices || [{ instituteTypeId: itId, price: 1500 }]))
    .field('jobOrder', JSON.stringify(over.jobOrder || {
      title: 'JO', fields: [
        { label: 'Sample Name', fieldType: 'short_text', required: true },
        { label: 'Sample Image', fieldType: 'image_upload', required: false },
      ],
    }))
  const res = await req
  return res.body?.data
}

// Submit an application. files: [{ field:'file_<id>', buffer, filename, type }]
export async function submitApplication(studentToken, instrumentId, over = {}) {
  const a = await app()
  const fields = (await sql(
    `SELECT f.id, f.field_type FROM job_order_fields f
       JOIN job_order_templates t ON t.id = f.template_id
      WHERE t.instrument_service_id = ? ORDER BY f.id`, [instrumentId]))
  const textField = fields.find((f) => f.field_type === 'short_text')
  const fileField = fields.find((f) => f.field_type === 'image_upload' || f.field_type === 'file_upload')
  let req = request(a).post('/api/v1/applications')
    .set('Authorization', `Bearer ${studentToken}`)
    .field('instrumentServiceId', String(instrumentId))
    .field('responses', JSON.stringify(over.responses || (textField ? [{ fieldId: textField.id, value: 'Sample value' }] : [])))
  if (over.withFile !== false && fileField) {
    req = req.attach(`file_${fileField.id}`, PNG, { filename: 'sample.png', contentType: 'image/png' })
  }
  if (over.extraFiles) for (const f of over.extraFiles) req = req.attach(f.field, f.buffer, { filename: f.filename, contentType: f.type })
  return req
}

export { request }
