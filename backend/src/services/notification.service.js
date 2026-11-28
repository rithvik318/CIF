import { sendMail } from './mail.service.js'
import logger from '../utils/logger.js'

// All notifications are best-effort: a mail failure must never break the action
// that triggered it. In dev (no SMTP) mail.service logs instead of sending.
async function safeSend(opts, attempts = 2) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await sendMail(opts)
      return
    } catch (err) {
      if (attempt === attempts) {
        logger.warn(`Notification email failed after ${attempts} attempts (${opts.subject}): ${err.message}`)
      } else {
        // brief backoff before retrying transient SMTP failures
        await new Promise((r) => setTimeout(r, 500 * attempt))
      }
    }
  }
}

const wrap = (title, bodyLines) =>
  `<div style="font-family:Arial,sans-serif;color:#222">
     <h2 style="color:#0B3D91">${title}</h2>
     ${bodyLines.map((l) => `<p>${l}</p>`).join('')}
     <p style="color:#888;font-size:12px">Central Instruments Facility, IIT Guwahati</p>
   </div>`

export const notificationService = {
  // Notify the assigned Technical Staff on a new application, with PDFs attached.
  // Info-only notification for a normal workflow step (Approved, Sample Received,
  // Testing Started/Completed, Payment Requested/Verified, Results Available, ...).
  // Automatic status change caused by instrument unavailability (On Hold / Not Possible).
  // A new admin remark was added to an application. Notify only — the remark
  // content stays in the portal.
  async remarkAdded(student, app) {
    const lines = [
      `Dear ${student.name},`,
      `A new remark has been added to your application <b>${app.applicationCode}</b>.`,
      'Please log in to the CIF Portal to view it.',
    ]
    await safeSend({
      to: student.email,
      subject: `CIF application ${app.applicationCode}: new remark`,
      text: lines.join('\n\n').replace(/<[^>]+>/g, ''),
      html: wrap('New remark added', lines),
    })
  },

  // "Results Uploaded – Payment Required" — sent when the admin uploads results.
  // The Google Drive link is NEVER included.
  async resultsReadyPayment(student, app) {
    const lines = [
      `Dear ${student.name},`,
      `Testing for your application <b>${app.applicationCode}</b> has been completed and your results have been uploaded.`,
      'Payment is now required. Your results can be accessed only after payment is completed.',
      'Please log in to the CIF Portal to complete the payment and unlock your results.',
    ]
    await safeSend({
      to: student.email,
      subject: 'Your Results Are Ready – Payment Required',
      text: lines.join('\n\n').replace(/<[^>]+>/g, ''),
      html: wrap('Your results are ready', lines),
    })
  },

  // Application placed On Hold because the instrument is under maintenance (<=15 days).
  async applicationOnHold(student, app) {
    const lines = [
      `Dear ${student.name},`,
      `The instrument for your application <b>${app.applicationCode}</b> is temporarily under maintenance, so your application has been placed <b>On Hold</b>.`,
    ]
    if (app.reason) lines.push(`Reason: ${app.reason}`)
    if (app.restorationDate) lines.push(`Estimated resolution: ${app.restorationDate}`)
    lines.push('No action is required from you. We will resume processing once the instrument is back in service.')
    await safeSend({
      to: student.email,
      subject: 'Application On Hold',
      text: lines.join('\n\n').replace(/<[^>]+>/g, ''),
      html: wrap('Application On Hold', lines),
    })
  },

  // Application cannot be processed (instrument unavailable for an extended period, >15 days).
  async applicationUnableToProcess(student, app) {
    const lines = [
      `Dear ${student.name},`,
      `We are sorry to inform you that the instrument for your application <b>${app.applicationCode}</b> is unavailable for an extended period due to technical reasons.`,
    ]
    if (app.reason) lines.push(`Reason: ${app.reason}`)
    lines.push('Unfortunately, this application cannot be completed at this time. Your application record is retained in the portal.')
    await safeSend({
      to: student.email,
      subject: 'Unable to Process Your Application',
      text: lines.join('\n\n').replace(/<[^>]+>/g, ''),
      html: wrap('Unable to Process Your Application', lines),
    })
  },

  async applicationToStaff(staff, app, attachments) {
    await safeSend({
      to: staff.email,
      subject: 'New Instrument Application Received',
      text: `Dear ${staff.name},\n\nA new application (${app.applicationCode}) has been submitted for your assigned instrument "${app.instrumentName}" by ${app.studentName}. The Job Order PDF is attached.\n\nCIF, IIT Guwahati`,
      html: wrap('New Instrument Application Received', [`Dear ${staff.name},`, `A new application <b>${app.applicationCode}</b> has been submitted for your assigned instrument <b>${app.instrumentName}</b> by ${app.studentName}.`, `The Job Order PDF is attached for your reference.`]),
      attachments,
    })
  },


}

export default notificationService
