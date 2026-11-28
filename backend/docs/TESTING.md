# Testing & Verification

The exact procedure to verify the backend foundation and authentication system as implemented today.

## 1. Project setup

```bash
cd cif-portal/backend
npm install
cp .env.example .env       # then edit values (see §2)
```

Requirements: Node.js 18+, MySQL 8 running locally, and a REST client (Postman/Insomnia/curl).

## 2. Environment variables

Edit `backend/.env`. The important ones for verification:

- `NODE_ENV=development`, `PORT=5000`, `API_PREFIX=/api/v1`
- `CORS_ORIGIN=http://localhost:5173`, `CLIENT_URL=http://localhost:5173`
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=cif_portal`, `DB_TIMEZONE=+00:00`
- `JWT_SECRET`, `JWT_REFRESH_SECRET` (any non-placeholder values in dev), `JWT_EXPIRES_IN=15m`, `JWT_REFRESH_EXPIRES_IN=7d`
- `OTP_EXP_MINUTES=10`, `OTP_LENGTH=6`
- `MAIL_*` may be left empty in dev — OTP/reset links are then printed to the server console.

## 3. Database setup

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS cif_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p cif_portal < ../CIF_Phase3_Schema.sql
```

## 4. Seed data

- **Already seeded by the schema:** `institute_types` (4 rows) and `academic_categories` (8 rows). Registration validates against these, so send exact names (e.g. `Educational Institute of North-East`, `PhD`).
- **Must add manually — admins are NOT seeded.** Generate a bcrypt hash and insert one admin:

```bash
node -e "console.log(require('bcryptjs').hashSync('Admin@12345', 12))"
mysql -u root -p cif_portal -e "INSERT INTO admins (name,email,phone,password_hash) VALUES ('CIF Administrator','cifadmin@iitg.ac.in','+91 361 258 2249','<PASTE_HASH>');"
```

Verify seed state:
```sql
SELECT name FROM institute_types;        -- 4 rows
SELECT name FROM academic_categories;    -- 8 rows
SELECT id, email, is_active FROM admins; -- >= 1 row
```

## 5. Backend startup

```bash
npm run dev        # nodemon, or: npm start
```

Expected console output:
```
INFO  Storage ready → .../backend/storage
INFO  MySQL connected → localhost:3306/cif_portal
INFO  MySQL session timezone: +00:00 (NOW=...Z)
INFO  CIF Portal API running in development on http://localhost:5000
INFO  Base path: /api/v1
WARN  MAIL_HOST not set — using dev mail transport (emails are logged, not sent).
```

Smoke test:
```bash
curl http://localhost:5000/                # API info
curl http://localhost:5000/api/v1/health   # data.database should be "up"
```

## 6. Authentication verification order

Run in this order (base `http://localhost:5000/api/v1`). Read OTPs/reset links from the **server console** in dev.

1. `POST /auth/student/register` → **201**
2. `POST /auth/student/verify-otp` (OTP from console) → **200**
3. `POST /auth/student/login` → **200** `otpRequired:true`
4. `POST /auth/student/verify-login-otp` (login OTP) → **200** + `accessToken` + `cif_refresh` cookie
5. `GET /auth/me` with `Authorization: Bearer <accessToken>` → **200**
6. `POST /auth/refresh` (cookie) → **200** new access token (session rotated)
7. `POST /auth/logout` (cookie) → **200**; reusing the old cookie on `/refresh` → **401**
8. `POST /auth/forgot-password` → **200** generic (link in console)
9. `POST /auth/reset-password` (token from link) → **200**
10. Login again with the new password (steps 3–4) → **200**
11. `POST /auth/admin/login` → **200** + token + cookie
12. `GET /auth/me` with the admin token → **200**, `role:"admin"`

Cookie-jar example with curl:
```bash
curl -c cookies.txt -X POST http://localhost:5000/api/v1/auth/student/verify-login-otp \
  -H "Content-Type: application/json" -d '{"email":"aarav@example.com","code":"654321"}'
curl -b cookies.txt -c cookies.txt -X POST http://localhost:5000/api/v1/auth/refresh
curl http://localhost:5000/api/v1/auth/me -H "Authorization: Bearer <accessToken>"
curl -b cookies.txt -X POST http://localhost:5000/api/v1/auth/logout
```

## 7. Expected results (DB changes)

| Step | Table changes |
|---|---|
| Register | `students` insert (unverified) + `otp_verifications` insert (register) |
| Verify OTP | `students.email_verified_at` set; OTP consumed |
| Login step 1 | `otp_verifications` insert (login) |
| Verify login OTP | login OTP consumed; `auth_sessions` insert |
| `/me` | none |
| Refresh | old `auth_sessions` revoked; new inserted |
| Logout | `auth_sessions` revoked |
| Forgot password | `password_resets` insert (if account exists) |
| Reset password | password updated; reset consumed; all sessions revoked |
| Admin login | `auth_sessions` insert (no OTP) |

Inspection queries:
```sql
SELECT id, email, email_verified_at FROM students ORDER BY id DESC LIMIT 3;
SELECT id, user_type, purpose, attempts, expires_at, consumed_at FROM otp_verifications ORDER BY id DESC LIMIT 3;
SELECT id, user_type, user_id, revoked_at, expires_at FROM auth_sessions ORDER BY id DESC LIMIT 3;
SELECT id, user_type, user_id, expires_at, consumed_at FROM password_resets ORDER BY id DESC LIMIT 3;
```

## 8. Common issues & troubleshooting

- **`404 Route not found` on OTP verify** — student OTP routes are namespaced: use `/api/v1/auth/student/verify-otp` (not `/auth/verify-otp`).
- **`400 Invalid or expired code` on a fresh OTP** — timezone drift between backend (UTC) and MySQL session. Confirm `SELECT NOW(), UTC_TIMESTAMP();` are equal and the boot log shows `session timezone: +00:00`. `DB_TIMEZONE` must be `+00:00`.
- **`400 Invalid institute type / academic category`** — the name doesn't match a seeded lookup row, or the schema seed wasn't loaded.
- **Admin login always `401`** — the `admins` table is empty; insert an admin (see §4).
- **`422 Validation failed`** — check `details[]`: weak password (needs ≥8 chars, a letter and a number), bad email/phone, or `confirmPassword` mismatch.
- **`401` on `/refresh` or `/logout`** — the `cif_refresh` cookie wasn't sent; enable cookie storage (Postman) or use `-c/-b` (curl).
- **`401 "Session expired…"` on `/me`** — access token older than 15m; call `/refresh`.
- **`429 Too Many Requests`** — sensitive endpoints allow ~10/15 min; wait or restart to reset the in-memory counter.
- **No OTP email** — expected in dev with `MAIL_HOST` empty; read it from the server console (`[DEV EMAIL] …`).
- **DB connection failure at boot** — verify MySQL is running and `.env` DB credentials/`DB_NAME`; in development the server continues without a DB (auth calls will then error).
- **CORS errors from the browser** — add the frontend origin to `CORS_ORIGIN` and send credentialed requests.

## 9. Verification checklist

- [ ] Server boots; logs `MySQL connected` and `session timezone: +00:00`.
- [ ] `GET /api/v1/health` → 200, `database:"up"`.
- [ ] Lookups seeded; at least one admin exists.
- [ ] Register → 201; student + register OTP rows created.
- [ ] Verify OTP → 200; `email_verified_at` set.
- [ ] Duplicate register → 409; weak password → 422.
- [ ] Student login step 1 → 200; login OTP created.
- [ ] Verify login OTP → 200; access token + cookie + session row.
- [ ] `/me` with token → 200; without token → 401.
- [ ] Refresh → 200; old session revoked, new inserted; reused old cookie → 401 after logout.
- [ ] Forgot password → 200 generic (both known/unknown emails); reset row for known email.
- [ ] Reset password → 200; password updated; sessions revoked.
- [ ] Login with new password → 200.
- [ ] Admin login → 200 (no OTP); admin `/me` → 200 `role:"admin"`.

When all boxes pass, the authentication system is verified and ready for Phase 4, Step 5 (CRUD modules).

---

## Full lifecycle test (Final Step)

Prerequisites: an instrument with a **price row** for the student's institute type and a **job-order template**; a verified student; an admin.

1. **Student** logs in → `GET /applications/instruments/:id/price` and `.../job-order`.
2. **Student** `POST /applications` (multipart) → `201` with `applicationCode`. Verify rows in `applications`, `student_job_order_responses`, `payments`; files under `storage/applications/<code>/`.
3. **Student** `GET /applications/:id/documents` → job-order & payment-summary PDFs generated (files appear under `generated/`, rows in `application_documents`); `GET .../:docType/download` streams them. Confirm `/files/applications/...` returns **403**.
4. **Admin** `GET /admin/applications` (filters/search/pagination) and `GET /admin/applications/:id` (full detail).
5. **Admin** `PATCH /admin/applications/:id/payment` `{verificationStatus:"Verified"}` → payment row updated (`verified_by`,`verified_at`). Console shows the email (dev).
6. **Admin** `POST /admin/applications/:id/result` (multipart `result`) → `application_documents.result_file` created, application auto-set `Completed` (`completed_at`), emails logged.
7. **Student** `GET /applications/:id/documents` now includes `result_file`; download works. `GET /admin/dashboard` reflects the new completed/verified counts and revenue.
8. **Negatives:** foreign student download → `403`; invalid `status`/`verificationStatus` → `422`; missing price at submission → `400`; duplicate UTR → `409`.
