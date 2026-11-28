# CIF Portal — Email System Documentation

This document explains how email works in the CIF Portal: the SMTP fundamentals
behind it, how to configure it for development and production, every email the
system sends, how attachments and error handling work, and how to test and
troubleshoot it. No prior email/SMTP experience is assumed.

---

## 1. What email delivery actually involves (SMTP fundamentals)

**SMTP** (Simple Mail Transfer Protocol) is the protocol servers use to *send*
email. Your application does not deliver mail to a recipient's inbox directly —
it hands the message to an **SMTP server** (a "relay"), which then routes it to
the recipient's mail provider.

The flow is:

```
CIF backend  --(SMTP)-->  SMTP server (relay)  --(SMTP)-->  recipient's mail provider  -->  inbox
   (nodemailer)            e.g. Gmail/SendGrid/IITG relay
```

To talk to an SMTP server you need four things:

| Setting | Meaning | Typical value |
|---|---|---|
| **Host** | Address of the SMTP server | `smtp.gmail.com`, `smtp.sendgrid.net`, `smtp.iitg.ac.in` |
| **Port** | Which port to connect on | `587` (STARTTLS), `465` (SSL/TLS), `25` (legacy/plain) |
| **User / Password** | Credentials to authenticate | an account or API key |
| **From** | The address mail is sent "from" | `CIF Portal <no-reply@iitg.ac.in>` |

**Ports and encryption — the part people get wrong:**

- **Port 587 (recommended)** — connection starts plain, then upgrades to
  encrypted with **STARTTLS**. This is `secure: false` in nodemailer (the
  upgrade happens automatically).
- **Port 465** — the connection is encrypted from the first byte (**implicit
  TLS/SSL**). This is `secure: true` in nodemailer.
- **Port 25** — unauthenticated server-to-server relay; usually blocked by cloud
  hosts and not used for app sending.

The CIF mailer derives `secure` automatically: **`secure = (port === 465)`**. So
just set the correct port for your provider and it does the right thing.

**Authentication:** most providers require a username + password (or an API
key used as the password). Consumer providers like Gmail require an **App
Password**, not your normal login password (see §4).

---

## 2. High-level architecture in this project

Two files implement email:

- **`src/services/mail.service.js`** — owns the nodemailer transporter and the
  low-level `sendMail()` plus branded HTML templates. It is the single place
  that talks to SMTP.
- **`src/services/notification.service.js`** — higher-level, best-effort
  notifications (application received, result uploaded, etc.). It composes
  subject/body and calls `sendMail()`, wrapped in `safeSend()` which never lets
  a mail failure break the request that triggered it, and retries transient
  failures.

```
auth.service / otp.service ----> mailService.sendOtpEmail / sendPasswordResetEmail ----\
                                                                                         >-- sendMail() --> nodemailer --> SMTP
application.service / adminApplication.service --> notificationService.* --> safeSend() -/
```

**Transporter creation is lazy and cached** (`getTransporter()`): the first email
builds the transporter; subsequent ones reuse it.

**Development fallback:** if `MAIL_HOST` is **not** set, the mailer uses
nodemailer's **`jsonTransport`** — nothing is sent over the network; instead the
full message (including the OTP or reset link) is written to the server log:

```
[DEV EMAIL] to=student@example.com | Your CIF Portal verification code
Hello Aarav, Your OTP is 483920. It expires in 10 minutes...
```

This lets you develop and test the OTP / reset / notification flows with **no
mail server at all**. Real SMTP kicks in automatically the moment `MAIL_HOST` is
configured.

---

## 3. Configuration (environment variables)

All mail configuration lives in the backend `.env` (template in `.env.example`):

```bash
# --- Mail ---
MAIL_HOST=            # leave EMPTY for dev (emails are logged, not sent)
MAIL_PORT=587         # 587 = STARTTLS, 465 = SSL/TLS
MAIL_USER=            # SMTP username or API-key user
MAIL_PASSWORD=        # SMTP password or API key
MAIL_FROM="CIF Portal <no-reply@iitg.ac.in>"
```

Rules:

- **Dev / testing:** leave `MAIL_HOST` empty. Emails are logged to the console.
- **Production:** set all five. `MAIL_FROM` should be an address your SMTP
  provider is allowed to send as (otherwise mail may be rejected or spam-filed).
- Never commit real credentials. `.env` is git-ignored; only `.env.example`
  (with blanks) is committed.

---

## 4. Configuring real providers

Set `MAIL_HOST/PORT/USER/PASSWORD/FROM` to match your provider.

**Gmail (small volume / testing a real inbox):**
```bash
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=youraccount@gmail.com
MAIL_PASSWORD=<16-char App Password>     # NOT your Gmail password
MAIL_FROM="CIF Portal <youraccount@gmail.com>"
```
Create an App Password at Google Account → Security → 2-Step Verification →
App passwords. Regular passwords will be rejected.

**SendGrid (recommended for production volume):**
```bash
MAIL_HOST=smtp.sendgrid.net
MAIL_PORT=587
MAIL_USER=apikey                          # literally the word "apikey"
MAIL_PASSWORD=<your SendGrid API key>
MAIL_FROM="CIF Portal <no-reply@yourdomain>"
```

**Mailgun:**
```bash
MAIL_HOST=smtp.mailgun.org
MAIL_PORT=587
MAIL_USER=postmaster@yourdomain.mailgun.org
MAIL_PASSWORD=<Mailgun SMTP password>
MAIL_FROM="CIF Portal <no-reply@yourdomain>"
```

**Institutional SMTP (e.g. IIT Guwahati relay):**
```bash
MAIL_HOST=smtp.iitg.ac.in     # confirm host/port with IT
MAIL_PORT=587                 # or 465
MAIL_USER=<provided by IT>
MAIL_PASSWORD=<provided by IT>
MAIL_FROM="CIF Portal <cif@iitg.ac.in>"
```

> **Deliverability tip:** for a custom domain, ask IT to add **SPF** and **DKIM**
> DNS records for the sending domain. Without them, providers like Gmail often
> mark automated mail as spam.

---

## 5. Emails the system sends

| Trigger | Sender | To | Subject | Attachments |
|---|---|---|---|---|
| Student registration | `mailService.sendOtpEmail` | Student | *Your CIF Portal verification code* | — |
| Resend registration OTP | `mailService.sendOtpEmail` | Student | *Your CIF Portal verification code* | — |
| Forgot password | `mailService.sendPasswordResetEmail` | Student | *Reset your CIF Portal password* | — |
| **Application submitted** | `notificationService.applicationToStaff` | Assigned **Technical Staff** | *New Instrument Application Received* | **Job Order PDF + Payment Summary PDF** |
| Application marked completed | `notificationService.applicationCompleted` | Student | *CIF application … completed* | — |
| **Result uploaded** | `notificationService.resultUploaded` | Student | *Your Experiment Result Has Been Uploaded* | **Result file** |

Notes:

- **Login does not send an email** — student login is single-step (email +
  password). OTP is used only for registration and password reset.
- **There is no payment-verification email** — admin payment verification was
  removed; payment details are stored as submitted.
- The two **workflow-critical** emails are the *Technical Staff on submission* and the
  *result to the student* — both carry attachments.

---

## 6. How attachments work

`sendMail()` accepts an optional `attachments` array and forwards it to
nodemailer only when non-empty:

```js
await sendMail({
  to: incharge.email,
  subject: 'New Instrument Application Received',
  text, html,
  attachments: [
    { filename: 'Job-Order-APP-2026-000123.pdf', path: '/abs/path/.../job-order.pdf' },
    { filename: 'Payment-Summary-APP-2026-000123.pdf', path: '/abs/path/.../payment-summary.pdf' },
  ],
})
```

- Each attachment is `{ filename, path }` where `path` is an **absolute** path on
  the server (resolved via `absolutePath(relativePath)` from `fileHelper`).
- On **submission**, the backend first *generates* the two PDFs
  (`documentService.ensurePdf(...)`, get-or-create) and attaches them.
- On **result upload**, the uploaded result file is attached directly.
- Nodemailer streams the file from disk at send time, so the file must still
  exist on the server when the email is sent (it does — these run immediately
  after the file is written/committed).

---

## 7. Error handling and retries

Email must never break the user's action (a student's application still succeeds
even if the Technical Staff email fails). Two layers protect this:

1. **`safeSend()`** (notification.service) wraps `sendMail()`, **retries once**
   on failure with a short backoff, and if it still fails, logs a warning and
   returns normally — the triggering request is unaffected.
2. **Call-site guards** — the submission flow also wraps its
   generate-PDF-and-email block in `try/catch`, so even a PDF-generation error
   can't fail the submission.

Transactional emails that are part of auth (OTP, reset) are **not** silently
swallowed — if SMTP is misconfigured, those `sendMail` calls throw and surface
as an error, because a user who never receives an OTP should see that something
went wrong rather than a false success.

In development (`jsonTransport`), "sending" always succeeds and the message is
logged, so flows are fully testable offline.

---

## 8. Testing the email system

**Offline (default dev):**
1. Leave `MAIL_HOST` empty.
2. Trigger a flow (register a student, submit an application, upload a result).
3. Read the server console — the OTP, reset link, or notification body appears
   under `[DEV EMAIL] …`.

**Against a real inbox (staging):**
1. Set the provider vars (§4) with a real test mailbox.
2. Register with an address you control → confirm the OTP email arrives.
3. Assign a Technical Staff member to an instrument, submit an application as a student →
   confirm the Technical Staff inbox receives the mail **with both PDFs attached**.
4. Upload a result as admin → confirm the student receives the result email
   **with the file attached**.

**Quick SMTP connectivity check (optional):** from the backend directory,
`node -e "require('nodemailer').createTransport({host:process.env.MAIL_HOST,port:+process.env.MAIL_PORT,secure:+process.env.MAIL_PORT===465,auth:{user:process.env.MAIL_USER,pass:process.env.MAIL_PASSWORD}}).verify().then(()=>console.log('SMTP OK')).catch(console.error)"`
(run with your env loaded) will confirm the host/port/credentials before you rely
on them.

---

## 9. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Emails only appear in the console, never in inboxes | `MAIL_HOST` empty → dev transport | Set the provider vars in `.env`, restart |
| `Invalid login` / `535 auth failed` | Wrong user/pass, or using a normal password where an App Password/API key is required | Use an App Password (Gmail) or API key (SendGrid); double-check `MAIL_USER` |
| `Connection timeout` / `ECONNREFUSED` | Wrong host/port, or the host firewall blocks outbound SMTP | Verify host/port; ensure the server allows outbound 587/465 |
| `self signed certificate` / TLS errors | Port/secure mismatch | Use 587 (STARTTLS) or 465 (SSL); don't mix them |
| Mail sends but lands in spam | Missing SPF/DKIM, or `MAIL_FROM` domain not authorized | Add SPF/DKIM; send `from` an address the provider owns |
| Staff/result email missing attachment | File not found at send time | Confirm `storage/` is writable and the file exists; check logs for the warning |
| Student gets no OTP but no error shown | SMTP misconfigured in a way that throws only on send | Check server logs around the request; run the connectivity check in §8 |

---

## 10. Security notes

- Store credentials only in `.env` (git-ignored). Never hard-code or commit them.
- Prefer **App Passwords / API keys** over real account passwords; they can be
  revoked without changing the account.
- Use a **no-reply** `from` address and, for a custom domain, configure SPF/DKIM.
- OTP and reset emails intentionally include expiry wording and a "ignore if you
  didn't request this" line; keep that language.
- Rate limiting on the auth endpoints (already in place) limits OTP/reset email
  abuse.
