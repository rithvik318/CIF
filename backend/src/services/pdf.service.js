import PDFDocument from 'pdfkit'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { ensureApplicationSubdir } from '../utils/fileHelper.js'

const BLUE = '#0B3D91'
const GOLD = '#C9A227'
const money = (n) => `INR ${Number(n || 0).toFixed(2)}`
const dateOnly = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '-')

function brandHeader(doc, subtitle) {
  doc.fillColor(BLUE).fontSize(18).font('Helvetica-Bold').text('Indian Institute of Technology Guwahati', { align: 'center' })
  doc.fillColor(GOLD).fontSize(13).text('Central Instruments Facility (CIF)', { align: 'center' })
  doc.moveDown(0.3)
  doc.fillColor('#333').fontSize(11).font('Helvetica').text(subtitle, { align: 'center' })
  doc.moveDown(0.5)
  doc.strokeColor(GOLD).lineWidth(1.5).moveTo(50, doc.y).lineTo(545, doc.y).stroke()
  doc.moveDown(0.8)
}

function sectionTitle(doc, title) {
  doc.moveDown(0.5).fillColor(BLUE).fontSize(12).font('Helvetica-Bold').text(title)
  doc.moveDown(0.2).fillColor('#000').font('Helvetica').fontSize(10)
}

function row(doc, label, value) {
  const y = doc.y
  doc.font('Helvetica-Bold').fillColor('#444').text(`${label}:`, 55, y, { width: 160, continued: false })
  doc.font('Helvetica').fillColor('#000').text(value == null || value === '' ? '-' : String(value), 220, y, { width: 320 })
  doc.moveDown(0.2)
}

function footer(doc) {
  doc.moveDown(1.5)
  doc.strokeColor('#ddd').lineWidth(1).moveTo(50, doc.y).lineTo(545, doc.y).stroke()
  doc.moveDown(0.3)
  doc.fillColor('#888').fontSize(8).font('Helvetica')
    .text('This is a system-generated document from the CIF Portal, IIT Guwahati.', { align: 'center' })
}

function meta(doc, d) {
  row(doc, 'Application Code', d.applicationCode)
  row(doc, 'Date', dateOnly(d.appliedAt))
  row(doc, 'Status', d.status)
}

function studentBlock(doc, d) {
  sectionTitle(doc, 'Student Details')
  row(doc, 'Name', d.student.name)
  row(doc, 'Email', d.student.email)
  row(doc, 'Phone', d.student.phone)
  row(doc, 'Institute', d.student.institute)
  row(doc, 'Department', d.student.department)
  row(doc, 'Institute Type', d.student.instituteType)
  row(doc, 'Academic Category', d.student.academicCategory)
}

function instrumentBlock(doc, d) {
  sectionTitle(doc, 'Instrument / Service')
  row(doc, 'Service', d.instrument.name)
  row(doc, 'Code', d.instrument.code)
  row(doc, 'Type', d.instrument.type)
}

function drawChargeBreakdown(doc, d) {
  const sels = d.pricing.chargeSelections
  if (!sels || !sels.length) return false
  let lastCat = null
  for (const s of sels) {
    if (s.categoryName !== lastCat) {
      doc.moveDown(0.15)
      doc.font('Helvetica-Bold').fillColor(BLUE).fontSize(10).text(s.categoryName, 55, doc.y)
      doc.fillColor('#000').font('Helvetica')
      lastCat = s.categoryName
    }
    const y = doc.y
    doc.font('Helvetica').fillColor('#000').fontSize(10).text(`  \u2022 ${s.optionName}`, 65, y, { width: 340 })
    doc.text(money(s.unitPrice), 420, y, { width: 120, align: 'right' })
    doc.moveDown(0.15)
  }
  doc.moveDown(0.2)
  doc.strokeColor('#ddd').lineWidth(1).moveTo(55, doc.y).lineTo(540, doc.y).stroke()
  doc.moveDown(0.25)
  const y = doc.y
  doc.font('Helvetica-Bold').fillColor('#000').fontSize(10).text('Grand Total', 65, y, { width: 340 })
  doc.text(money(d.pricing.chargeAmount), 420, y, { width: 120, align: 'right' })
  doc.moveDown(0.3)
  return true
}

function drawJobOrder(doc, d) {
  brandHeader(doc, 'Job Order')
  sectionTitle(doc, 'Application')
  meta(doc, d)
  studentBlock(doc, d)
  instrumentBlock(doc, d)
  sectionTitle(doc, 'Job Order Responses')
  if (!d.responses.length) doc.text('No responses recorded.')
  for (const r of d.responses) {
    row(doc, r.label, r.hasFile ? '[file attached]' : r.value)
  }
  sectionTitle(doc, 'Charge')
  if (!drawChargeBreakdown(doc, d)) row(doc, 'Amount', money(d.pricing.chargeAmount))
  footer(doc)
}

function drawPaymentSummary(doc, d) {
  brandHeader(doc, 'Payment Summary')
  sectionTitle(doc, 'Application')
  meta(doc, d)
  studentBlock(doc, d)
  instrumentBlock(doc, d)
  sectionTitle(doc, 'Pricing')
  row(doc, 'Institute Type', d.pricing.instituteType)
  drawChargeBreakdown(doc, d)
  row(doc, 'Charge Amount', money(d.pricing.chargeAmount))
  sectionTitle(doc, 'Payment')
  if (d.payment) {
    row(doc, 'Amount Paid', money(d.payment.amount))
    row(doc, 'Payment Date', dateOnly(d.payment.paymentDate))
    row(doc, 'UTR Number', d.payment.utrNumber)
  } else {
    doc.text('No payment recorded.')
  }
  footer(doc)
}

async function buildPdf(applicationCode, filename, draw) {
  const dir = await ensureApplicationSubdir(applicationCode, 'generated')
  const absPath = path.join(dir, filename)
  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 })
    const stream = fs.createWriteStream(absPath)
    stream.on('finish', resolve)
    stream.on('error', reject)
    doc.on('error', reject)
    doc.pipe(stream)
    draw(doc)
    doc.end()
  })
  const { size } = await fsp.stat(absPath)
  return {
    relPath: `applications/${applicationCode}/generated/${filename}`,
    absPath,
    size,
    mime: 'application/pdf',
    originalName: filename,
  }
}

export const pdfService = {
  generateJobOrder: (d) => buildPdf(d.applicationCode, `job-order-${d.applicationCode}.pdf`, (doc) => drawJobOrder(doc, d)),
  generatePaymentSummary: (d) => buildPdf(d.applicationCode, `payment-summary-${d.applicationCode}.pdf`, (doc) => drawPaymentSummary(doc, d)),
}

export default pdfService
