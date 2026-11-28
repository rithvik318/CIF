# CIF Management Portal — Backend

Node.js + Express + MySQL backend for the CIF Portal. This is the **Phase 4, Step 1 & 2** foundation: project structure, configuration, database connection, storage, utilities, middleware placeholders, and route placeholders. **No business logic, CRUD, or authentication yet** — those arrive in later steps.

## Requirements
- Node.js 18+
- MySQL 8 (schema in `../CIF_Phase3_Schema.sql`)

## Setup
```bash
cd backend
npm install
cp .env.example .env      # then edit DB credentials etc.
# create the database and load the schema:
#   mysql -u root -p -e "CREATE DATABASE cif_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
#   mysql -u root -p cif_portal < ../CIF_Phase3_Schema.sql
npm run dev               # nodemon, or: npm start
```

Verify it's up:
```bash
curl http://localhost:5000/api/v1/health
```

## Structure
```
backend/
├── app.js                 # Express app (middleware, routes, error handling)
├── server.js              # Bootstrap: config check → storage → DB → listen
├── .env.example           # Environment template
├── storage/               # Local file storage (Phase 2 strategy)
│   ├── instruments/ people/ gallery/ events/ forms/ announcements/
│   └── applications/      # one folder per application (APP-YYYY-NNNNNN)
├── temp/                  # scratch space for uploads before they are moved
└── src/
    ├── config/            # env, database (pool), storage, barrel
    ├── controllers/       # thin request handlers (health only for now)
    ├── services/          # business logic (health only for now)
    ├── models/            # data-access layer (added later)
    ├── middleware/         # errorHandler (impl), auth/authorize/validate/upload (placeholders), requestLogger
    ├── routes/            # index + per-module routers (placeholders)
    ├── validations/       # request schemas (added later)
    └── utils/             # ApiError, ApiResponse, asyncHandler, logger, fileHelper, constants
```

## Conventions
- Controllers stay thin; business logic lives in `services/`; SQL lives in `models/` (never in routes).
- All async handlers are wrapped with `asyncHandler`; errors flow to the central `errorHandler`.
- Responses use the `ApiResponse` envelope: `{ success, message, data, meta? }`.
- Config is read once in `src/config/env.js`; nothing reads `process.env` directly elsewhere.

## Time handling (UTC everywhere)
The backend operates in a single UTC time domain, enforced centrally so no module has to think about it:
- The **process** runs in UTC (`process.env.TZ = 'UTC'` in `config/env.js`), so every JS `Date` is UTC.
- Every **DB connection** is pinned to UTC (`SET time_zone = '+00:00'` via the pool's `connection` hook in `config/database.js`), so `NOW()`, `CURRENT_TIMESTAMP`, and `DEFAULT CURRENT_TIMESTAMP` all evaluate in UTC.
- The driver serializes/parses `Date` ↔ `DATETIME/TIMESTAMP` as UTC (`timezone: 'Z'`).

Because of this, the two valid patterns are always safe and interchangeable: compute expiries in JS (`new Date(Date.now() + ...)`) **or** in SQL (`NOW()`, `DATE_ADD`), and compare with `column > NOW()`. **Future modules must not** set a session/connection timezone, use local-time Date methods for storage, or hardcode an offset. The frontend converts UTC to local time for display only.

## Current endpoints
- `GET /` — API info
- `GET /api/v1/health` — process + database health

### Authentication (`/api/v1/auth`)
| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/student/register` | Create inactive student + send registration OTP |
| POST | `/auth/student/verify-otp` | Verify registration OTP → activate account |
| POST | `/auth/student/resend-otp` | Resend register/login OTP (60s cooldown) |
| POST | `/auth/student/login` | Step 1: email + password → send login OTP |
| POST | `/auth/student/verify-login-otp` | Step 2: verify login OTP → issue JWT |
| POST | `/auth/admin/login` | Admin email + password → issue JWT (no OTP) |
| POST | `/auth/forgot-password` | Email a reset link (generic response) |
| POST | `/auth/reset-password` | Reset password with token |
| POST | `/auth/refresh` | Rotate access token using the refresh cookie |
| POST | `/auth/logout` | Revoke the current refresh session |
| GET | `/auth/me` | Current user (requires `Authorization: Bearer <access>`) |

**Tokens:** login returns `accessToken` (short-lived) in the JSON body; the refresh
token is set as an httpOnly cookie (`cif_refresh`) and stored hashed in
`auth_sessions` so it can be rotated/revoked. **Password hashing** uses `bcryptjs`
(drop-in API-compatible with `bcrypt`; swap the import in `utils/password.js` for a
native build if preferred). **Mail** falls back to a dev transport that logs the
OTP/reset link when `MAIL_HOST` is unset, so flows are testable without SMTP.

Protected routes plug into the shared middleware:
`authenticate` → `authorize('admin' | 'student')` (also `requireAdmin`,
`requireStudent`, `requireAuth`), `validate([...chains])`, and the auth rate limiters.

### CRUD modules (Step 5)
Public reads, admin-only writes: `settings`, `announcements`, `forms`, `events`,
`gallery`, `people`, `instruments`. File uploads via Multer (images + PDFs) are
served read-only at `/files/...`. List endpoints support search, pagination, sorting,
and filters. See `docs/API.md` for full details. The `students`, `applications`, and
`payments` routers remain mounted placeholders for later steps.

## Automated tests

Node's built-in test runner + supertest drive the real Express app against a
disposable MySQL database. Configure local test DB credentials in `.env.test`
(copy from `.env.test.example`), then:

```bash
npm test          # rebuilds the test DB (schema + migrations) and runs all suites
```

Regression suites live in `tests/` (`q1_q2_files`, `q3_payment`, `q4_q6_q12_config`,
`q7_results`, `q8_reupload`, `q9`/auth, `q10_migrations`, `q11_upload`, plus smoke).

## Database migrations

Schema changes are forward-only migrations in `migrations/` tracked in
`schema_migrations`:

```bash
npm run migrate   # apply pending migrations (safe to re-run; use on every deploy)
```

`CIF_Phase3_Schema.sql` is the first-install bootstrap only — never run it against
a populated production database.
