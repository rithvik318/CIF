# Authentication Architecture

This document explains how authentication and authorization work in the CIF Portal backend as currently implemented (Phase 4, Step 3 & 4).

## Overview

Two distinct identities are supported:

- **Student** — self-registers, must verify email via OTP, and logs in with a two-step flow (password → login OTP → JWT).
- **Admin** — provisioned directly in the database, logs in with password only (no OTP, no registration).

Both share password reset, session refresh, logout, and `/me`. Access is granted via short-lived JWT access tokens; sessions are backed by rotating refresh tokens stored (hashed) in the database.

Key building blocks:

| Concern | Where |
|---|---|
| Orchestration | `services/auth.service.js` |
| JWT + sessions | `services/token.service.js` |
| OTP lifecycle | `services/otp.service.js` |
| Email delivery | `services/mail.service.js` |
| Data access (SQL) | `models/*.model.js` |
| HTTP handlers | `controllers/auth.controller.js` |
| Validation | `validations/auth.validation.js` + `middleware/validate.js` |
| Route protection | `middleware/authenticate.js`, `middleware/authorize.js` |
| Throttling | `middleware/rateLimiter.js` |

---

## Student registration & email verification

Registration creates an **inactive** student (no `email_verified_at`) and issues a `register` OTP. Both happen inside a single DB transaction, so a failed OTP email rolls the account back.

```mermaid
sequenceDiagram
    participant C as Client
    participant API as auth.controller
    participant S as auth.service
    participant DB as MySQL
    participant M as mail.service

    C->>API: POST /auth/student/register
    API->>S: registerStudent(payload)
    S->>DB: emailExists? / resolve institute_type & academic_category
    S->>DB: BEGIN TX
    S->>DB: INSERT students (email_verified_at = NULL)
    S->>DB: INSERT otp_verifications (purpose=register, code_hash)
    S->>M: sendOtpEmail(email, otp)
    M-->>S: sent (or dev-logged)
    S->>DB: COMMIT
    S-->>API: { email }
    API-->>C: 201 "verify the OTP sent to your email"

    C->>API: POST /auth/student/verify-otp { email, code }
    API->>S: verifyRegistrationOtp(email, code)
    S->>DB: find active register OTP
    S->>S: bcrypt.compare(code, code_hash)
    S->>DB: UPDATE otp consumed_at ; UPDATE students email_verified_at = NOW()
    S-->>API: { verified: true }
    API-->>C: 200 "Email verified"
```

Account activation = `students.email_verified_at IS NOT NULL`. There is no separate "is_active" flag for students.

---

## Student login (two-step)

```mermaid
sequenceDiagram
    participant C as Client
    participant S as auth.service
    participant DB as MySQL

    C->>S: POST /auth/student/login { email, password }
    S->>DB: find student (with password_hash)
    S->>S: bcrypt.compare(password)
    alt not verified
        S->>DB: INSERT otp (purpose=register)
        S-->>C: 403 "Email not verified…"
    else verified
        S->>DB: INSERT otp (purpose=login)
        S-->>C: 200 { otpRequired: true }
    end

    C->>S: POST /auth/student/verify-login-otp { email, code }
    S->>DB: find active login OTP → bcrypt.compare → consume
    S->>DB: INSERT auth_sessions (sha256(refresh))
    S-->>C: 200 { user, accessToken } + Set-Cookie cif_refresh
```

Wrong email or wrong password both return the same generic `401 "Invalid email or password."`.

---

## Admin login (one-step)

```mermaid
sequenceDiagram
    participant C as Client
    participant S as auth.service
    participant DB as MySQL

    C->>S: POST /auth/admin/login { email, password }
    S->>DB: find admin (is_active=1, not deleted, with password_hash)
    S->>S: bcrypt.compare(password)
    S->>DB: INSERT auth_sessions
    S-->>C: 200 { user, accessToken } + Set-Cookie cif_refresh
```

No OTP is generated for admins.

---

## JWT strategy

Two token types, signed with **separate secrets** from env:

| | Access token | Refresh token |
|---|---|---|
| Secret | `JWT_SECRET` | `JWT_REFRESH_SECRET` |
| Lifetime | `JWT_EXPIRES_IN` (default 15m) | `JWT_REFRESH_EXPIRES_IN` (default 7d) |
| Payload | `{ sub, role, type:'access' }` | `{ sub, role, type:'refresh', jti }` |
| Transport | response body (`accessToken`) | httpOnly cookie `cif_refresh` |
| Server state | none (stateless) | row in `auth_sessions` (sha256 hash) |

Verification checks both signature **and** the `type` claim, so an access token can't be used where a refresh token is expected, and vice-versa (`token.service.js`).

### Access token lifecycle
Issued on successful login (student step 2, or admin). Sent by the client as `Authorization: Bearer <token>`. `authenticate` middleware verifies it and sets `req.user = { id, role }`. When it expires, `/me` (and future protected routes) return `401 "Session expired…"`; the client calls `/refresh` to obtain a new one.

### Refresh token lifecycle & rotation
On login a refresh token is signed and its **sha256 hash** stored in `auth_sessions` with an expiry. The raw token is placed only in the httpOnly cookie. On `/refresh`:

```mermaid
sequenceDiagram
    participant C as Client
    participant T as token.service
    participant DB as MySQL

    C->>T: POST /auth/refresh (cookie cif_refresh)
    T->>T: verify refresh JWT (signature + type)
    T->>DB: find active session by sha256(token)
    T->>DB: REVOKE old session (revoked_at = NOW())
    T->>DB: INSERT new session (new refresh hash)
    T-->>C: 200 { accessToken } + Set-Cookie cif_refresh (rotated)
```

Rotation means each refresh invalidates the previous refresh token, limiting replay. `/logout` revokes the current session by hash and clears the cookie.

### Session management
`auth_sessions` is the source of truth for active refresh sessions. A session is "active" when `revoked_at IS NULL AND expires_at > NOW()`. Sessions are revoked: (1) individually on refresh (old one) and logout; (2) in bulk for a user on password reset (`revokeAllForUser`).

---

## OTP lifecycle

- **Generation** (`otp.service.generateAndSend`): a cryptographically random numeric code (`OTP_LENGTH`, default 6) is created, **bcrypt-hashed**, and stored in `otp_verifications` with `expires_at = now + OTP_EXP_MINUTES` (default 10). Any prior active OTP for the same purpose is consumed first. The plaintext code is emailed (or dev-logged), never stored.
- **Resend cooldown:** 60 seconds since the most recent OTP for that user/purpose; otherwise `400`.
- **Verification** (`otp.service.verify`): fetch the newest active OTP (`consumed_at IS NULL AND expires_at > NOW()`); if none → `400`. If `attempts >= 5` → consume and `400`. `bcrypt.compare` the code; on mismatch increment `attempts` and `400`; on match set `consumed_at` (single use).
- **Expiration:** enforced in SQL via `expires_at > NOW()`. Because the backend and DB session run in **UTC** (see `docs/BACKEND_STRUCTURE.md` / config), this comparison is always correct.

Purposes: `register` (activation), `login` (step 2 of student login), `password_reset` (reserved; reset currently uses a token link — see below).

---

## Password hashing & OTP hashing

- **Passwords:** hashed with **bcryptjs**, 12 salt rounds (`utils/password.js`). Never stored or logged in plaintext. Comparison via `bcrypt.compare`.
- **OTP codes:** also bcrypt-hashed at rest; verified with `bcrypt.compare`. Only `code_hash` is stored.
- **Reset tokens & refresh tokens:** hashed with **sha256** (`utils/crypto.js`) because they must be looked up by value; bcrypt (salted) can't be queried by value.

---

## Password reset flow

```mermaid
sequenceDiagram
    participant C as Client
    participant S as auth.service
    participant DB as MySQL
    participant M as mail.service

    C->>S: POST /auth/forgot-password { email }
    S->>DB: find student, else admin
    alt found
        S->>DB: consume prior resets ; INSERT password_resets (sha256(token))
        S->>M: email link ${CLIENT_URL}/reset-password?token=raw
    end
    S-->>C: 200 generic "if an account exists…"

    C->>S: POST /auth/reset-password { token, password }
    S->>DB: find active reset by sha256(token)
    S->>DB: BEGIN TX → UPDATE password_hash → consume reset → revoke all sessions → COMMIT
    S-->>C: 200 "Password reset successful"
```

`forgot-password` always returns the same response regardless of whether the account exists. Reset token lifetime is 30 minutes and single-use.

---

## Middleware flow

For a protected request, middleware runs in order:

```mermaid
flowchart LR
    A[Request] --> R[Rate limiter]
    R --> V[validate chains]
    V --> AU[authenticate: Bearer → req.user]
    AU --> AZ[authorize role]
    AZ --> C[Controller]
    C --> S[Service]
    S --> M[Model → DB]
    M --> Resp[ApiResponse]
    V -.invalid.-> E422[422 details]
    AU -.no/invalid token.-> E401[401]
    AZ -.wrong role.-> E403[403]
```

- **`authenticate`** — requires `Authorization: Bearer <access>`, verifies it, sets `req.user = { id, role }`.
- **`authorize(...roles)`** — plus helpers `requireAuth`, `requireStudent`, `requireAdmin`; compares `req.user.role`. (Used by future CRUD modules; among auth routes only `/me` is protected, via `authenticate`.)
- **`validate([chains])`** — runs express-validator chains and returns `422` with field details on failure.
- Any thrown `ApiError` is converted to JSON by the central error handler.

---

## Rate limiting

Implemented in `middleware/rateLimiter.js` using `express-rate-limit`:

- `authLimiter` — applied to the whole `/auth` router (~100 / 15 min per IP).
- `sensitiveLimiter` — added to register, verify-otp, resend-otp, login, verify-login-otp, admin/login, forgot-password, reset-password (~10 / 15 min per IP).
- Skipped when `NODE_ENV=test`. On limit → `429`.

---

## Cookie usage

- Name: **`cif_refresh`**, `httpOnly`, `sameSite=lax`, `path=/`, `secure` in production, `maxAge` ~7 days.
- Holds the refresh token only; never accessible to JavaScript.
- Required by `/refresh` and `/logout`. Parsed via `cookie-parser`. CORS is configured with `credentials: true`, and the frontend must send requests with credentials for the cookie to flow.

---

## Database tables in authentication

| Table | Role in auth |
|---|---|
| `students` | Student identity + credentials; `email_verified_at` = activation |
| `admins` | Admin identity + credentials; `is_active` gate |
| `institute_types`, `academic_categories` | Lookups validated/resolved during registration |
| `otp_verifications` | OTP codes (hashed) for register/login |
| `password_resets` | Reset tokens (hashed) for both roles |
| `auth_sessions` | Refresh sessions (hashed) for rotation/revocation |

Interaction summary: registration writes `students` + `otp_verifications`; verification updates both. Login reads `students`/`admins`, writes `otp_verifications` (student) and `auth_sessions`. Refresh rotates `auth_sessions`. Forgot/reset writes `password_resets` and, on reset, updates `students`/`admins` and revokes `auth_sessions`. See `docs/DATABASE_USAGE.md` for column-level detail.

---

## Admin workflow & document authorization (Final Step)

- **Admin application routes** (`/api/v1/admin/...`) use `authenticate → requireAdmin`. Admins have full access to every application, status changes, payment verification, result upload, and the dashboard.
- **Student document routes** (`/api/v1/applications/:id/documents...`) use `authenticate → requireStudent` and enforce **ownership** in the service (`application.student_id === req.user.id`, else `403`). Admins downloading via `/admin/...` skip the ownership check.
- **Application files are private.** The public static mount explicitly blocks `/files/applications/*`; all application documents (generated PDFs, results, receipts, job-order response files) are served only through the authenticated, ownership-checked download routes.
- **Notification emails** reuse the existing mail transport (`sendMail`) with the same dev fallback; they are best-effort and never block the triggering action.

---

# Phase 4 — Post-Implementation Revisions (authoritative; supersedes older text above)

- **Branding:** "Central Instruments Facility" (CIF). External-user portal only — IIT Guwahati members use a separate internal portal.
- **Institute types:** Educational Institute of North-East; Educational Institute Outside North-East; Government Institution; Private Industry.
- **People terminology:** the `people.category` values are Head / Technical Staff / Office Staff / **Instrument Operators**. People records store only person info (no Linked Instrument / Display Order in the People module).
- **Technical Staff assignment:** each instrument is assigned one **Technical Staff** member via `instrument_services.incharge_person_id` (one staff -> many instruments). Sent on instrument create/update as `technicalStaffId`; instrument detail returns `technicalStaff` (single object). Populate the picker from `GET /people?category=Technical Staff`.
- **Student login is single-step:** `POST /auth/student/login` (email + password) returns JWTs directly; `/auth/student/verify-login-otp` is removed. OTP is used only for registration.
- **No admin payment verification:** `PATCH /admin/applications/:id/payment` and the verify/reject workflow are removed. Payment details are stored exactly as submitted.
- **Automatic emails:** on submission the backend generates the Job Order & Payment Summary PDFs and emails the assigned Technical Staff ("New Instrument Application Received") with both attached; on result upload the student is emailed ("Your Experiment Result Has Been Uploaded") with the result attached.
