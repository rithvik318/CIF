import nodemailer from 'nodemailer'
import env from '../config/env.js'
import logger from '../utils/logger.js'

let transporter = null

// Lazily build the transporter. When SMTP is not configured (e.g. local dev),
// fall back to a JSON transport and log the message so OTP/reset flows are
// testable without a mail server. Real SMTP is used once MAIL_* env is set.
function getTransporter() {
  if (transporter) return transporter
  if (env.mail.host) {
    transporter = nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.port === 465,
      auth: env.mail.user ? { user: env.mail.user, pass: env.mail.password } : undefined,
    })
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true })
    logger.warn('MAIL_HOST not set — using dev mail transport (emails are logged, not sent).')
  }
  return transporter
}

async function sendMail({ to, subject, html, text, attachments }) {
  const info = await getTransporter().sendMail({
    from: env.mail.from,
    to,
    subject,
    text,
    html,
    ...(attachments && attachments.length ? { attachments } : {}),
  })
  // In dev (jsonTransport) surface the content so testers can read the OTP/link.
  if (!env.mail.host) {
    logger.info(`[DEV EMAIL] to=${to} | ${subject}\n${text}`)
  }
  return info
}

function baseTemplate(title, bodyHtml) {
  return `
  <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
    <div style="background:#081A38;padding:20px 24px">
      <h1 style="color:#fff;font-size:16px;margin:0">Central Instruments Facility</h1>
      <p style="color:#94a3b8;font-size:12px;margin:4px 0 0">Indian Institute of Technology Guwahati</p>
    </div>
    <div style="padding:24px">
      <h2 style="color:#0B2349;font-size:18px;margin:0 0 12px">${title}</h2>
      ${bodyHtml}
    </div>
    <div style="padding:16px 24px;background:#f8fafc;color:#94a3b8;font-size:12px">
      This is an automated message from the CIF Portal. Please do not reply.
    </div>
  </div>`
}

export const mailService = {
  async sendOtpEmail(to, name, otp, minutes) {
    const subject = 'Your CIF Portal verification code'
    const text = `Hello ${name || ''},\n\nYour OTP is ${otp}. It expires in ${minutes} minutes.\n\nIf you did not request this, please ignore this email.`
    const html = baseTemplate(
      'Verify your email',
      `<p style="color:#475569">Hello ${name || 'there'},</p>
       <p style="color:#475569">Use the following one-time code to continue:</p>
       <p style="font-size:28px;font-weight:800;letter-spacing:6px;color:#1A56DB;margin:16px 0">${otp}</p>
       <p style="color:#64748b;font-size:13px">This code expires in ${minutes} minutes and can be used once.</p>`
    )
    return sendMail({ to, subject, html, text })
  },

  async sendPasswordResetEmail(to, name, resetUrl, minutes) {
    const subject = 'Reset your CIF Portal password'
    const text = `Hello ${name || ''},\n\nReset your password using this link (valid ${minutes} minutes):\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`
    const html = baseTemplate(
      'Reset your password',
      `<p style="color:#475569">Hello ${name || 'there'},</p>
       <p style="color:#475569">We received a request to reset your password. Click below to continue:</p>
       <p style="margin:18px 0">
         <a href="${resetUrl}" style="background:#1A56DB;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600;font-size:14px">Reset Password</a>
       </p>
       <p style="color:#64748b;font-size:13px">This link expires in ${minutes} minutes. If you didn't request it, ignore this email.</p>`
    )
    return sendMail({ to, subject, html, text })
  },
}

export default mailService

// Exposed so non-auth notification emails can reuse the same dev-fallback transport.
export { sendMail }
