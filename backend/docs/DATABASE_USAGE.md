# Database Usage (Authentication)

How the backend currently **uses** the authentication-related tables. This is not the schema definition (see `CIF_Phase3_Schema.sql`); it describes purpose, the columns the code touches, relationships, and the CRUD operations performed by the current implementation.

> Time handling: the backend process and every DB connection run in **UTC** (`process.env.TZ='UTC'` and `SET time_zone='+00:00'`), so all `NOW()`, `CURRENT_TIMESTAMP`, and `expires_at > NOW()` comparisons are consistent.

---

## `students`

- **Purpose:** Student identity, credentials, and activation state.
- **Important columns used:** `id`, `full_name`, `email`, `institute`, `institute_type_id` (→ `institute_types`), `department`, `academic_category_id` (→ `academic_categories`), `phone`, `password_hash`, `email_verified_at` (NULL = inactive), `created_at`, `updated_at`, `deleted_at` (soft delete).
- **Relationships:** FK → `institute_types.id`, `academic_categories.id`. Referenced by `otp_verifications`, `password_resets`, `auth_sessions` via `(user_type='student', user_id)`.
- **CRUD performed (`student.model.js`):**
  - **Create:** `INSERT` on registration (with `email_verified_at = NULL`).
  - **Read:** `findByEmail` (optionally with `password_hash`) filtered by `deleted_at IS NULL`; `findById` (joins institute type + academic category names); `emailExists`.
  - **Update:** `markEmailVerified` (`email_verified_at = NOW()`); `updatePassword` (`password_hash`, used by reset).
  - **Delete:** none (soft-delete column exists but auth never deletes).

## `admins`

- **Purpose:** Administrator identity and credentials (provisioned manually; no self-registration).
- **Important columns used:** `id`, `name`, `email`, `phone`, `password_hash`, `is_active`, `created_at`, `updated_at`, `deleted_at`.
- **Relationships:** Referenced by `otp_verifications`/`password_resets`/`auth_sessions` via `(user_type='admin', user_id)` (only `password_resets` and `auth_sessions` are used for admins in practice).
- **CRUD performed (`admin.model.js`):**
  - **Read:** `findByEmail` (optionally with `password_hash`) filtered by `deleted_at IS NULL AND is_active = 1`; `findById` (same filter).
  - **Update:** `updatePassword` (used by reset).
  - **Create/Delete:** none (admins are seeded in the DB).

## `institute_types`

- **Purpose:** Reference list of institute categories; validates and resolves the `instituteType` sent at registration; also used for per-institute-type pricing elsewhere.
- **Important columns used:** `id`, `name`, `is_active`.
- **Relationships:** Referenced by `students.institute_type_id`.
- **CRUD performed (`lookup.model.js`):** **Read only** — `instituteTypeByName` (active rows), `instituteTypes` (list). Registration fails with `400` if the name doesn't resolve.

## `academic_categories`

- **Purpose:** Reference list of academic categories (BTech, PhD, …); validates/resolves the `academicCategory` at registration.
- **Important columns used:** `id`, `name`, `is_active`.
- **Relationships:** Referenced by `students.academic_category_id`.
- **CRUD performed (`lookup.model.js`):** **Read only** — `academicCategoryByName`, `academicCategories`.

## `otp_verifications`

- **Purpose:** Store one-time codes (hashed) for student email verification and login.
- **Important columns used:** `id`, `user_type` (`student`/`admin`), `user_id`, `purpose` (`register`/`login`/`password_reset`), `code_hash` (bcrypt), `expires_at`, `consumed_at` (single-use), `attempts` (max 5), `created_at` (cooldown).
- **Relationships:** Logical link to `students` via `(user_type, user_id)` (no hard FK; polymorphic by `user_type`).
- **CRUD performed (`otp.model.js`):**
  - **Create:** `create` (new OTP, may run inside the registration transaction).
  - **Read:** `findActive` (`consumed_at IS NULL AND expires_at > NOW()`, newest first); `findLatest` (cooldown check).
  - **Update:** `markConsumed` (`consumed_at = NOW()`); `incrementAttempts`; `invalidateActive` (consume all active of a purpose before issuing a new one).
  - **Delete:** none (rows are consumed, not deleted).

## `password_resets`

- **Purpose:** Store password-reset tokens (hashed) for both students and admins.
- **Important columns used:** `id`, `user_type`, `user_id`, `token_hash` (sha256), `expires_at` (30 min), `consumed_at`, `created_at`.
- **Relationships:** Logical link to `students`/`admins` via `(user_type, user_id)`.
- **CRUD performed (`passwordReset.model.js`):**
  - **Create:** `create` (on forgot-password, only if account exists).
  - **Read:** `findActiveByHash` (`consumed_at IS NULL AND expires_at > NOW()`).
  - **Update:** `markConsumed`; `invalidateActiveForUser` (consume prior resets when issuing a new one, and again on successful reset).
  - **Delete:** none.

## `auth_sessions`

- **Purpose:** Track refresh-token sessions (hashed) to enable rotation and revocation.
- **Important columns used:** `id`, `user_type`, `user_id`, `refresh_token_hash` (sha256), `user_agent`, `ip_address`, `expires_at` (~7 days), `revoked_at`, `created_at`.
- **Relationships:** Logical link to `students`/`admins` via `(user_type, user_id)`.
- **CRUD performed (`authSession.model.js`):**
  - **Create:** `create` (on every successful login and on each refresh rotation).
  - **Read:** `findActiveByHash` (`revoked_at IS NULL AND expires_at > NOW()`).
  - **Update:** `revoke` (by id), `revokeByHash` (logout), `revokeAllForUser` (on password reset).
  - **Delete:** none (sessions are revoked, not deleted).

---

## Interaction map (per operation)

| Operation | Reads | Writes |
|---|---|---|
| Register | `students`, `institute_types`, `academic_categories` | `students` (insert), `otp_verifications` (insert) |
| Verify register OTP | `students`, `otp_verifications` | `students` (verify), `otp_verifications` (consume) |
| Resend OTP | `students`, `otp_verifications` | `otp_verifications` (consume old, insert new) |
| Student login (step 1) | `students` | `otp_verifications` (insert) |
| Verify login OTP (step 2) | `students`, `otp_verifications` | `otp_verifications` (consume), `auth_sessions` (insert) |
| Admin login | `admins` | `auth_sessions` (insert) |
| Forgot password | `students`, `admins` | `password_resets` (consume old, insert new) |
| Reset password | `password_resets` | `students`/`admins` (password), `password_resets` (consume), `auth_sessions` (revoke all) |
| Refresh | `auth_sessions` | `auth_sessions` (revoke old, insert new) |
| Logout | `auth_sessions` | `auth_sessions` (revoke) |
| `/me` | `students`/`admins` | — |

Transactions are used where multiple writes must be atomic: registration (student + OTP) and password reset (password + reset consume + session revocation).

---

## Application workflow tables (Final Step)

- **`applications`** — admin updates `status` (`Pending`/`Completed`) and `completed_at`, and may set `admin_remarks`; reads join students/instruments/institute types for listing and detail. Soft-deleted rows (`deleted_at`) are excluded everywhere.
- **`payments`** — admin verification updates `verification_status` (`Verified`/`Rejected`/`Pending Verification`), `verified_by`, `verified_at`, `remarks`. `receipt_path` is read for downloads.
- **`application_documents`** — one row per `(application_id, doc_type)` (`job_order_pdf`, `payment_summary_pdf`, `result_file`). PDFs are inserted once (get-or-create); result rows are inserted or updated on (re-)upload. Read for document listing/downloads.
- **`instrument_services.usage_counter`** — read for the "most used instruments" dashboard metric (incremented at submission in Step 6).
- Aggregates for the dashboard read `applications`, `payments`, and `instrument_services` with grouped counts and sums; no schema changes were made.
