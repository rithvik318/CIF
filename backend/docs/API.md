# API Reference — Authentication

All authentication endpoints implemented in Phase 4, Step 3 & 4. This reflects the current implementation exactly.

- **Base URL:** `http://<host>:<PORT>` (default `PORT=5000`)
- **API prefix:** `/api/v1` (env `API_PREFIX`)
- **Auth router mount:** `/auth` → every path below is `/api/v1/auth/...`
- **Content type:** `application/json` for all POST bodies

## Standard response envelope

Every endpoint returns the same shape.

**Success**
```json
{ "success": true, "message": "…", "data": { … } }
```

**Failure (generic / operational)**
```json
{ "success": false, "message": "…" }
```

**Validation failure (HTTP 422)**
```json
{ "success": false, "message": "Validation failed", "details": [ { "field": "email", "message": "A valid email is required." } ] }
```

## Rate limiting (applies to all auth routes)

- **General limiter:** ~100 requests / 15 min per IP across all `/auth` routes.
- **Sensitive limiter (additional):** ~10 requests / 15 min per IP on register, verify-otp, resend-otp, login, verify-login-otp, admin/login, forgot-password, reset-password.
- Exceeding a limit → **429** `{ "success": false, "message": "Too many requests. Please try again later." }`

## Tokens & cookies

- **Access token** (JWT, ~15 min) is returned in the response **body** as `accessToken`; send it as `Authorization: Bearer <accessToken>` on protected routes.
- **Refresh token** is set as an **httpOnly cookie** named `cif_refresh` (not returned in the body). It is required by `/refresh` and `/logout`.

---

## 1. Student Register

- **Method:** POST
- **URL:** `/api/v1/auth/student/register`
- **Purpose:** Create an inactive student account and send a registration OTP by email.
- **Authentication required:** No
- **Authorization:** None
- **Request headers:** `Content-Type: application/json`
- **Request body:**
```json
{
  "fullName": "Aarav Sharma",
  "email": "aarav@example.com",
  "institute": "IIT Guwahati",
  "instituteType": "Educational Institute of North-East",
  "department": "Chemistry",
  "academicCategory": "PhD",
  "phone": "+91 9864011223",
  "password": "Test@1234",
  "confirmPassword": "Test@1234"
}
```
  - `fullName` required (≤150). `email` valid email. `institute` required (≤200). `instituteType` must match a row in `institute_types`. `department` optional (≤150). `academicCategory` must match a row in `academic_categories`. `phone` valid phone. `password` ≥8 chars incl. a letter and a number. `confirmPassword` must equal `password`.
- **Example request:**
```bash
curl -X POST http://localhost:5000/api/v1/auth/student/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Aarav Sharma","email":"aarav@example.com","institute":"IIT Guwahati","instituteType":"Educational Institute of North-East","department":"Chemistry","academicCategory":"PhD","phone":"+91 9864011223","password":"Test@1234","confirmPassword":"Test@1234"}'
```
- **Success response (201):**
```json
{ "success": true, "message": "Registration successful. Please verify the OTP sent to your email.",
  "data": { "email": "aarav@example.com", "message": "Registration successful. Please verify the OTP sent to your email." } }
```
- **Error responses:**
  - `409` `{ "success": false, "message": "An account with this email already exists." }`
  - `400` `{ "success": false, "message": "Invalid institute type." }` / `"Invalid academic category."`
  - `422` validation errors (see envelope).
  - `429` rate limited.
- **HTTP status codes:** 201, 400, 409, 422, 429
- **Database tables affected:** `students` (INSERT, `email_verified_at = NULL`), `otp_verifications` (INSERT, `purpose='register'`). Reads `institute_types`, `academic_categories`.
- **Notes:** Account creation + OTP issuance run in one transaction; if the OTP email fails, the account is rolled back. In dev (no `MAIL_HOST`) the OTP is printed to the server console.

---

## 2. Verify Registration OTP

- **Method:** POST
- **URL:** `/api/v1/auth/student/verify-otp`
- **Purpose:** Verify the registration OTP and activate the account.
- **Authentication required:** No
- **Authorization:** None
- **Request headers:** `Content-Type: application/json`
- **Request body:**
```json
{ "email": "aarav@example.com", "code": "123456" }
```
  - `code` is a string, length 4–8.
- **Example request:**
```bash
curl -X POST http://localhost:5000/api/v1/auth/student/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"aarav@example.com","code":"123456"}'
```
- **Success response (200):**
```json
{ "success": true, "message": "Email verified. You can now log in.", "data": { "verified": true } }
```
- **Error responses:**
  - `400` `"Invalid or expired code."` / `"Too many attempts. Please request a new code."` / `"Account already verified. Please log in."`
  - `422` validation errors. `429` rate limited.
- **HTTP status codes:** 200, 400, 422, 429
- **Database tables affected:** `students` (UPDATE `email_verified_at = NOW()`), `otp_verifications` (UPDATE `consumed_at`/`attempts`).
- **Notes:** After 5 failed attempts the OTP row is invalidated. A verified account cannot be re-verified.

---

## 3. Resend OTP

- **Method:** POST
- **URL:** `/api/v1/auth/student/resend-otp`
- **Purpose:** Re-issue a `register` or `login` OTP.
- **Authentication required:** No
- **Authorization:** None
- **Request headers:** `Content-Type: application/json`
- **Request body:**
```json
{ "email": "aarav@example.com", "purpose": "register" }
```
  - `purpose` optional; one of `register` (default) or `login`.
- **Success response (200):**
```json
{ "success": true, "message": "A new code has been sent.", "data": { "message": "A new code has been sent." } }
```
  - For an unknown email, a generic success is returned: `"If the account exists, a new code has been sent."`
- **Error responses:**
  - `400` `"Please wait Ns before requesting another code."` (60-second cooldown) / `"Account already verified. Please log in."` / `"Please verify your email first."`
  - `422`, `429`.
- **HTTP status codes:** 200, 400, 422, 429
- **Database tables affected:** `otp_verifications` (UPDATE prior active → consumed; INSERT new). Reads `students`.
- **Notes:** Cooldown is 60 seconds since the last OTP of any purpose for that user.

---

## 4. Student Login (Step 1 — password → OTP)

- **Method:** POST
- **URL:** `/api/v1/auth/student/login`
- **Purpose:** Validate email + password for a verified student and send a login OTP. No tokens issued here.
- **Authentication required:** No
- **Authorization:** None
- **Request headers:** `Content-Type: application/json`
- **Request body:**
```json
{ "email": "aarav@example.com", "password": "Test@1234" }
```
- **Success response (200):**
```json
{ "success": true, "message": "OTP sent to your email.",
  "data": { "email": "aarav@example.com", "otpRequired": true, "message": "OTP sent to your email." } }
```
- **Error responses:**
  - `401` `"Invalid email or password."` (wrong email or password — generic)
  - `403` `"Email not verified. A verification code has been sent to your email."` (unverified account; a `register` OTP is sent)
  - `422`, `429`.
- **HTTP status codes:** 200, 401, 403, 422, 429
- **Database tables affected:** `otp_verifications` (INSERT `purpose='login'`, or `purpose='register'` if unverified). Reads `students`.
- **Notes:** Two-step login. Proceed to Step 2 with the login OTP.

---

## 5. Verify Login OTP (Step 2 — OTP → JWT)

- **Method:** POST
- **URL:** `/api/v1/auth/student/verify-login-otp`
- **Purpose:** Verify the login OTP and issue a JWT session.
- **Authentication required:** No
- **Authorization:** None
- **Request headers:** `Content-Type: application/json`
- **Request body:**
```json
{ "email": "aarav@example.com", "code": "654321" }
```
- **Success response (200):**
```json
{ "success": true, "message": "Login successful.",
  "data": {
    "user": { "id": 1, "role": "student", "fullName": "Aarav Sharma", "email": "aarav@example.com",
              "institute": "IIT Guwahati", "instituteType": "Educational Institute of North-East", "department": "Chemistry",
              "academicCategory": "PhD", "phone": "+91 9864011223", "emailVerified": true },
    "accessToken": "<JWT>", "expiresIn": "15m" } }
```
  - Also sets `Set-Cookie: cif_refresh=<token>; HttpOnly; Path=/; SameSite=Lax`.
- **Error responses:**
  - `400` `"Invalid or expired code."` / attempt or cooldown errors.
  - `401` `"Invalid email or password."` (unknown email) / `403` `"Email not verified."`
  - `422`, `429`.
- **HTTP status codes:** 200, 400, 401, 403, 422, 429
- **Database tables affected:** `otp_verifications` (UPDATE consumed), `auth_sessions` (INSERT). Reads `students`.
- **Notes:** The response body carries the access token; the refresh token lives only in the httpOnly cookie.

---

## 6. Admin Login

- **Method:** POST
- **URL:** `/api/v1/auth/admin/login`
- **Purpose:** Validate admin email + password and issue a JWT session. No OTP.
- **Authentication required:** No
- **Authorization:** None
- **Request headers:** `Content-Type: application/json`
- **Request body:**
```json
{ "email": "cifadmin@iitg.ac.in", "password": "Admin@12345" }
```
- **Success response (200):**
```json
{ "success": true, "message": "Login successful.",
  "data": {
    "user": { "id": 1, "role": "admin", "name": "CIF Administrator", "email": "cifadmin@iitg.ac.in", "phone": "+91 361 258 2249" },
    "accessToken": "<JWT>", "expiresIn": "15m" } }
```
  - Also sets the `cif_refresh` httpOnly cookie.
- **Error responses:**
  - `401` `"Invalid email or password."` (unknown, wrong password, inactive, or soft-deleted admin — generic)
  - `422`, `429`.
- **HTTP status codes:** 200, 401, 422, 429
- **Database tables affected:** `auth_sessions` (INSERT). Reads `admins` (only `is_active = 1` and not soft-deleted).
- **Notes:** No registration endpoint exists for admins; accounts are provisioned directly in the database.

---

## 7. Forgot Password

- **Method:** POST
- **URL:** `/api/v1/auth/forgot-password`
- **Purpose:** Email a password-reset link for a student or admin. Never reveals whether the email exists.
- **Authentication required:** No
- **Authorization:** None
- **Request headers:** `Content-Type: application/json`
- **Request body:**
```json
{ "email": "aarav@example.com" }
```
- **Success response (200):**
```json
{ "success": true, "message": "If an account exists for that email, a reset link has been sent.",
  "data": { "message": "If an account exists for that email, a reset link has been sent." } }
```
- **Error responses:** `422` (invalid email), `429`.
- **HTTP status codes:** 200, 422, 429
- **Database tables affected:** `password_resets` (UPDATE prior active → consumed; INSERT new) — only when the account exists. Reads `students`, then `admins`.
- **Notes:** Response is identical for existing and non-existing emails (enumeration prevention). The reset link (`${CLIENT_URL}/reset-password?token=<rawToken>`, 30-min expiry) is emailed, or printed to the console in dev.

---

## 8. Reset Password

- **Method:** POST
- **URL:** `/api/v1/auth/reset-password`
- **Purpose:** Set a new password using a valid reset token; revoke all sessions.
- **Authentication required:** No (the token authenticates the request)
- **Authorization:** None
- **Request headers:** `Content-Type: application/json`
- **Request body:**
```json
{ "token": "<raw token from the reset link>", "password": "NewPass@123", "confirmPassword": "NewPass@123" }
```
- **Success response (200):**
```json
{ "success": true, "message": "Password reset successful. Please log in with your new password.",
  "data": { "message": "Password reset successful. Please log in with your new password." } }
```
- **Error responses:**
  - `400` `"Invalid or expired reset link."`
  - `422` validation errors. `429`.
- **HTTP status codes:** 200, 400, 422, 429
- **Database tables affected:** `students` **or** `admins` (UPDATE `password_hash`), `password_resets` (UPDATE consumed), `auth_sessions` (UPDATE revoke all for that user). All in one transaction.
- **Notes:** `token` is the raw value from the link (the DB stores only its sha256 hash).

---

## 9. Refresh Token

- **Method:** POST
- **URL:** `/api/v1/auth/refresh`
- **Purpose:** Issue a new access token and rotate the refresh session.
- **Authentication required:** No Bearer token; **requires the `cif_refresh` cookie**.
- **Authorization:** None
- **Request headers:** cookie `cif_refresh` (sent automatically by browsers / cookie-aware clients). No body.
- **Success response (200):**
```json
{ "success": true, "message": "Token refreshed.", "data": { "accessToken": "<newJWT>", "expiresIn": "15m" } }
```
  - Sets a **new** `cif_refresh` cookie (rotation).
- **Error responses:**
  - `401` `"Missing refresh token."` / `"Invalid or expired session."`
  - `429` (general limiter only).
- **HTTP status codes:** 200, 401, 429
- **Database tables affected:** `auth_sessions` (UPDATE old row `revoked_at`; INSERT new row).
- **Notes:** Old refresh token is invalidated on every refresh (rotation).

---

## 10. Logout

- **Method:** POST
- **URL:** `/api/v1/auth/logout`
- **Purpose:** Revoke the current refresh session and clear the cookie.
- **Authentication required:** No Bearer token; uses the `cif_refresh` cookie if present.
- **Authorization:** None
- **Request headers:** cookie `cif_refresh` (optional). No body.
- **Success response (200):**
```json
{ "success": true, "message": "Logged out." }
```
  - Clears the `cif_refresh` cookie.
- **Error responses:** `429` (general limiter only). Always succeeds otherwise (idempotent).
- **HTTP status codes:** 200, 429
- **Database tables affected:** `auth_sessions` (UPDATE `revoked_at` for the matching session).
- **Notes:** Safe to call without a valid cookie; it simply clears client state.

---

## 11. Current User (`/me`)

- **Method:** GET
- **URL:** `/api/v1/auth/me`
- **Purpose:** Return the authenticated user's profile.
- **Authentication required:** **Yes** (Bearer access token)
- **Authorization:** Student or Admin (any authenticated user)
- **Request headers:** `Authorization: Bearer <accessToken>`
- **Example request:**
```bash
curl http://localhost:5000/api/v1/auth/me -H "Authorization: Bearer <accessToken>"
```
- **Success response (200):**
```json
{ "success": true, "message": "Current user.", "data": { "id": 1, "role": "student", "…": "…" } }
```
  - Student payload matches the login `user` shape; admin payload matches the admin login `user` shape.
- **Error responses:**
  - `401` `"Authentication required."` (missing/blank header) / `"Invalid token."` / `"Session expired. Please log in again."`
  - `404` `"User not found."`
  - `429` (general limiter only).
- **HTTP status codes:** 200, 401, 404, 429
- **Database tables affected:** none (reads `students` or `admins`).
- **Notes:** `req.user.role` (from the token) determines whether a student or admin profile is loaded.

---

## Endpoint summary

| # | Method | Path | Auth | Role |
|---|--------|------|:----:|:----:|
| 1 | POST | `/auth/student/register` | No | None |
| 2 | POST | `/auth/student/verify-otp` | No | None |
| 3 | POST | `/auth/student/resend-otp` | No | None |
| 4 | POST | `/auth/student/login` | No | None |
| 5 | POST | `/auth/student/verify-login-otp` | No | None |
| 6 | POST | `/auth/admin/login` | No | None |
| 7 | POST | `/auth/forgot-password` | No | None |
| 8 | POST | `/auth/reset-password` | No | None |
| 9 | POST | `/auth/refresh` | Cookie | None |
| 10 | POST | `/auth/logout` | Cookie | None |
| 11 | GET | `/auth/me` | Bearer | Student/Admin |

> Infrastructure endpoints (outside `/auth`): `GET /` (API info) and `GET /api/v1/health` (process + DB health).

---

# CRUD Modules (Step 5)

Seven independent admin modules. **Reads are public; Create/Update/Delete require an admin JWT** (`Authorization: Bearer <accessToken>` + admin role). Responses use the same `{ success, message, data, meta? }` envelope.

## Shared conventions

**List query params** (all list endpoints): `page` (default 1), `limit` (default 20, max 100), `search` (keyword), `sort` (whitelisted column per module), `order` (`asc`/`desc`), plus module-specific filters. List responses include a `meta` block:
```json
{ "success": true, "message": "…", "data": [ … ], "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 } }
```

**File uploads** use `multipart/form-data` (Multer). Images: jpg/png/webp/gif. PDFs: application/pdf. Max size from `MAX_UPLOAD_MB` (default 10). Stored files are served read-only at `GET /files/<path>`; responses expose ready URLs (`pdfUrl`, `imageUrl`, `photoUrl`, `images[].url`, `primaryImageUrl`).

**Common statuses:** `200` ok, `201` created, `400` bad input/file, `401` no/invalid token, `403` not admin, `404` not found, `409` duplicate, `422` validation, `429` rate-limited.

## 1. Settings (`/api/v1/settings`)
| Method | Path | Auth | Body / Notes |
|---|---|:---:|---|
| GET | `/settings` | Public | List all settings |
| GET | `/settings/:key` | Public | Single setting |
| PUT | `/settings` | Admin | `{ "items": [ { "key", "value", "description?" } ] }` (bulk upsert, transactional) |
| PUT | `/settings/:key` | Admin | `{ "value", "description?" }` (upsert one) |
| DELETE | `/settings/:key` | Admin | Delete a setting |

Table: `settings`.

## 2. Announcements (`/api/v1/announcements`)
| Method | Path | Auth | Body / Notes |
|---|---|:---:|---|
| GET | `/announcements` | Public* | Active only (`publication_date ≤ today ≤ expiry_date`). Admin may pass `?scope=all` (with token) to include expired. Sort: `publication_date,expiry_date,title,created_at` |
| GET | `/announcements/:id` | Public | Single |
| POST | `/announcements` | Admin | multipart: `title, description, publicationDate, expiryDate`, optional `pdf` file |
| PUT | `/announcements/:id` | Admin | multipart: any of the above; new `pdf` replaces old |
| DELETE | `/announcements/:id` | Admin | Hard delete (removes PDF file) |

Table: `announcements`. *optionalAuth on list.

## 3. Forms (`/api/v1/forms`)
| Method | Path | Auth | Body / Notes |
|---|---|:---:|---|
| GET | `/forms` | Public | Sort: `title,upload_date,created_at` |
| GET | `/forms/:id` | Public | Single |
| POST | `/forms` | Admin | multipart: `title, uploadDate, description?`, **required** `pdf` file |
| PUT | `/forms/:id` | Admin | multipart: any field; new `pdf` replaces old |
| DELETE | `/forms/:id` | Admin | Hard delete (removes PDF) |

Table: `forms`. (Per the finalized schema, forms have no category/display-order columns.)

## 4. Events (`/api/v1/events`)
| Method | Path | Auth | Body / Notes |
|---|---|:---:|---|
| GET | `/events` | Public | Filter `?eventType=`. Sort: `title,event_date,published_date,created_at` |
| GET | `/events/:id` | Public | Single |
| POST | `/events` | Admin | multipart: `title, description, publishedDate, eventDate, location?, eventType?`, optional `image` |
| PUT | `/events/:id` | Admin | multipart: any field; new `image` replaces old |
| DELETE | `/events/:id` | Admin | Hard delete (removes image) |

Table: `events`.

## 5. Gallery (`/api/v1/gallery`)
| Method | Path | Auth | Body / Notes |
|---|---|:---:|---|
| GET | `/gallery` | Public | Sort: `title,display_order,created_at` (default `display_order asc`) |
| GET | `/gallery/:id` | Public | Single |
| POST | `/gallery` | Admin | multipart: `title, description?, displayOrder?`, **required** `image` |
| PUT | `/gallery/:id` | Admin | multipart: any field; new `image` replaces old |
| DELETE | `/gallery/:id` | Admin | Hard delete (removes image) |

Table: `gallery`.

## 6. People (`/api/v1/people`)
| Method | Path | Auth | Body / Notes |
|---|---|:---:|---|
| GET | `/people` | Public | Filter `?category=` (Head / Technical Staff / Office Staff / Instrument Operators). Sort: `name,designation,display_order,created_at` |
| GET | `/people/:id` | Public | Single (includes linked instrument if operator) |
| POST | `/people` | Admin | multipart: `name, designation, category, email?, officePhone?, displayOrder?`, optional `photo`; **Head**: `officeAddress, website`; **Operator**: `linkedInstrumentServiceId` |
| PUT | `/people/:id` | Admin | multipart: any field; new `photo` replaces old |
| DELETE | `/people/:id` | Admin | Soft delete (`deleted_at`) |

Table: `people`. Category rules enforced server-side (non-Head office fields nulled; non-Operator link nulled; linked instrument validated).

## 7. Instrument Services (`/api/v1/instruments`)
| Method | Path | Auth | Body / Notes |
|---|---|:---:|---|
| GET | `/instruments` | Public | Filters `?typeId=`, `?availability=`. Sort: `code,name,usage_counter,updated_at,created_at`. Items include `type`, `primaryImageUrl` |
| GET | `/instruments/:id` | Public | Detail: `images[]`, `specifications[]`, `operators[]` (derived from people) |
| POST | `/instruments` | Admin | multipart: `code, name, typeId, description?, availability?`, optional `images[]` (≤10), `specifications` (JSON array `[{key,value}]`) |
| PUT | `/instruments/:id` | Admin | multipart: any field; `images[]` appended; `specifications` (if sent) replaces all |
| DELETE | `/instruments/:id/images/:imageId` | Admin | Remove one image (deletes file) |
| DELETE | `/instruments/:id` | Admin | Soft delete (`deleted_at`) |

Tables: `instrument_services`, `instrument_images`, `instrument_specifications` (+ read `instrument_types`, `people`). `usage_counter` is system-managed (not writable here). Pricing / applications / job orders are intentionally **not** part of this module (Step 6+).

---

# Student Application Workflow (Step 6)

Student-only endpoints (`authenticate → requireStudent`) under `/api/v1/applications`. Admins cannot submit. Reads are scoped to the authenticated student (own data only).

## Pricing & Job Order (pre-submission)
| Method | Path | Purpose |
|---|---|---|
| GET | `/applications/instruments/:instrumentId/price` | Price for this instrument given the **student's** institute type → `{ unitPrice, calculatedPrice, priceRowId, instituteType }`. `400` if no price row configured. |
| GET | `/applications/instruments/:instrumentId/job-order` | Dynamic form definition: `{ templateId, title, fields:[{ id, label, fieldType, required, displayOrder, options? }] }`. Empty `fields` if no template. |

`fieldType` ∈ `short_text, long_text, number, dropdown, date, checkbox, email, phone, image_upload, file_upload`. `options` present for `dropdown`/`checkbox`.

## Submit application  — `POST /applications`
`multipart/form-data`:
- `instrumentServiceId` (int, required)
- `responses` (JSON string): `[{ "fieldId": 12, "value": "..." }, ...]` — for all non-file fields (checkbox `value` may be an array or comma list)
- `file_<fieldId>` (file): one per `image_upload` / `file_upload` field (e.g. `file_15`)
- `amount` (number > 0), `paymentDate` (YYYY-MM-DD), `utrNumber` (string) — payment fields
- `receipt` (file, required): payment proof (pdf/jpg/jpeg/png)

**Behavior:** validates instrument (must be `Available`), freezes price into `charge_amount`, validates job-order responses against the template (required/type/dropdown/checkbox), enforces unique UTR, then in **one transaction** inserts `applications` + `student_job_order_responses` (snapshotting `field_label`/`field_type`) + `payments`, moves uploaded files into `storage/applications/<code>/`, and increments the instrument's `usage_counter`. Any failure rolls back all rows and removes moved files.

- **201:** `{ id, applicationCode: "APP-YYYY-NNNNNN", chargeAmount, status: "Pending" }`
- **Errors:** `400` (instrument unavailable / missing price / bad payment fields / missing receipt), `409` (duplicate UTR), `422` (job-order validation, with `details[]`), `404` (instrument), `401/403` (auth).

## Dashboard  — `GET /applications`
Own applications, with `meta` pagination. Query: `page, limit, search` (code or instrument name), `sort` (`applied_at,status,charge_amount,application_code,id`), `order`, `status` (`Pending`/`Completed`), `paymentStatus` (`Pending Verification`/`Verified`/`Rejected`).
Each item: `{ id, applicationCode, instrument{id,name,code}, chargeAmount, status, paymentStatus, resultAvailable, appliedAt, completedAt }`.

> Note: the finalized `applications.status` enum is only `Pending`/`Completed`; there is no `Rejected`/`Cancelled` application status (rejection lives on the payment's `verificationStatus`).

## Application details  — `GET /applications/:id`
Own application only (`404` otherwise). Read-only. Returns:
`{ id, applicationCode, instrument, chargeAmount, status, adminRemarks, appliedAt, completedAt, jobOrderResponses:[{ fieldId, label, fieldType, value, fileUrl }], payment:{ amount, paymentDate, utrNumber, receiptUrl, verificationStatus, remarks, verifiedAt }, result:{ available, url?, fileName?, generatedAt? }, operators:[{ id, name, designation, email, officePhone, photoUrl }] }`.

_Not in this step (Step 7+): PDF generation, emails/notifications, result upload, admin review/approval, status changes._

---

# Admin Application Workflow & Documents (Phase 4 — Final Step)

Admin endpoints require an **admin JWT** (`authenticate → requireAdmin`) under `/api/v1/admin`. Student document endpoints require a **student JWT** and are ownership-scoped. Application files are **not** publicly served (`/files/applications/*` is blocked); they are downloaded through the authenticated routes below.

## Admin — Application management
| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/applications` | List all applications. Query: `page,limit,search` (code/student/instrument), `sort` (`applied_at,status,charge_amount,application_code,id`), `order`, `status` (`Pending`/`Completed`), `paymentStatus`, `instrumentId`, `instituteTypeId`, `studentId`, `dateFrom`, `dateTo`. Returns `meta`. |
| GET | `/admin/applications/:id` | Full detail: student, institute, instrument, pricing, job-order responses (with per-file `downloadUrl`), payment, and `documents[]` (job-order PDF, payment-summary PDF, result, receipt). |
| PATCH | `/admin/applications/:id/status` | Body `{ status: "Pending"\|"Completed", adminRemarks? }`. Sets/clears `completed_at`. Emails the student on completion. |
| PATCH | `/admin/applications/:id/payment` | Verify/reject payment. Body `{ verificationStatus: "Verified"\|"Rejected"\|"Pending Verification", remarks? }`. Records `verified_by`/`verified_at`; emails the student. |
| POST | `/admin/applications/:id/result` | Upload result file (multipart `result`: pdf/zip/image/excel). Stores under `results/`, records in `application_documents`, auto-sets status `Completed`, emails the student. Re-upload replaces the previous result. |
| GET | `/admin/applications/:id/documents` | List documents with `downloadUrl`s. |
| GET | `/admin/applications/:id/documents/:docType/download` | Stream a document. `docType` ∈ `job_order_pdf, payment_summary_pdf, result_file, payment_receipt, response_<id>`. PDFs are generated on first request and preserved. |

> Application status is `Pending`/`Completed` per the finalized schema. There is no `Rejected`/`Cancelled` **application** status; rejection is expressed on the **payment** (`verificationStatus = Rejected`).

## Admin — Dashboard
| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/dashboard` | `{ applications:{total,pending,completed}, payments:{pendingVerification,verified,rejected}, revenue:{completed,verifiedPayments}, mostUsedInstruments[], recentApplications[] }`. |

## Student — Documents (own applications)
| Method | Path | Purpose |
|---|---|---|
| GET | `/applications/:id/documents` | List the student's own application documents with `downloadUrl`s (generates the two PDFs on first access). |
| GET | `/applications/:id/documents/:docType/download` | Stream own document. Same `docType` values; `404` on a foreign application. |

## PDF generation & documents
- **Job Order PDF** and **Payment Summary PDF** are generated **once** (get-or-create) into `storage/applications/<code>/generated/` and recorded in `application_documents` (`job_order_pdf`, `payment_summary_pdf`); never regenerated.
- **Result files** live in `storage/applications/<code>/results/` (`application_documents.result_file`).
- PDFs carry IIT Guwahati / CIF branding, application code, date, student, instrument, pricing, job-order responses (job-order PDF), and payment (payment-summary PDF).

---

# Instrument administration — Pricing & Job Order (architecture alignment)

Per the finalized architecture, **pricing and the job-order builder are part of Instrument administration**, not separate modules. The existing instrument endpoints now manage them together with the instrument, in the same transaction.

## `POST /instruments` and `PUT /instruments/:id` (admin, multipart) — additional fields
- `prices` (JSON string): `[{ "instituteTypeId": 1, "price": 1500 }, ...]` — upserts `instrument_service_prices` (one row per instrument × institute type). Only the institute types included are set; omit `prices` to leave pricing unchanged.
- `jobOrder` (JSON string): `{ "title": "...", "fields": [ { "label", "fieldType", "required"?, "options"?: [{ "label", "value"? }] } ] }` — creates/updates the instrument's job-order template and replaces its fields/options. `fieldType` ∈ the ten job-order types; `options` required for `dropdown`/`checkbox`. Omit `jobOrder` to leave the template unchanged. Replacing fields is history-safe (student responses keep their label/type snapshots; `field_id` becomes NULL).

## `GET /instruments/:id` — additional response fields
- `prices`: **every** institute type with its price or null — `[{ instituteTypeId, instituteType, price|null }]` (this doubles as the institute-type list for the admin pricing grid, so no separate lookup endpoint is needed).
- `jobOrder`: `{ templateId, title, fields:[{ id, label, fieldType, required, displayOrder, options? }] }` (same shape the student submission form consumes).

_No separate Pricing or Job-Order module exists — this is intentional and matches the Phase 1–3 design._

## Student application detail — download links fixed
`GET /applications/:id` now returns **authenticated download endpoints** for private files instead of blocked `/files/applications/...` URLs: `jobOrderResponses[].fileUrl` → `.../documents/response_<id>/download`, `payment.receiptUrl` → `.../documents/payment_receipt/download`, `result.url` → `.../documents/result_file/download`, plus a `documents[]` array for the generated PDFs. Field names are unchanged (values now point at working authenticated routes).

---

# Phase 4 — Post-Implementation Revisions (authoritative; supersedes older text above)

- **Branding:** "Central Instruments Facility" (CIF). External-user portal only — IIT Guwahati members use a separate internal portal.
- **Institute types:** Educational Institute of North-East; Educational Institute Outside North-East; Government Institution; Private Industry.
- **People terminology:** the `people.category` values are Head / Technical Staff / Office Staff / **Instrument Operators**. People records store only person info (no Linked Instrument / Display Order in the People module).
- **Technical Staff assignment:** each instrument is assigned one **Technical Staff** member via `instrument_services.incharge_person_id` (one staff -> many instruments). Sent on instrument create/update as `technicalStaffId`; instrument detail returns `technicalStaff` (single object). Populate the picker from `GET /people?category=Technical Staff`.
- **Student login is single-step:** `POST /auth/student/login` (email + password) returns JWTs directly; `/auth/student/verify-login-otp` is removed. OTP is used only for registration.
- **No admin payment verification:** `PATCH /admin/applications/:id/payment` and the verify/reject workflow are removed. Payment details are stored exactly as submitted.
- **Automatic emails:** on submission the backend generates the Job Order & Payment Summary PDFs and emails the assigned Technical Staff ("New Instrument Application Received") with both attached; on result upload the student is emailed ("Your Experiment Result Has Been Uploaded") with the result attached.
