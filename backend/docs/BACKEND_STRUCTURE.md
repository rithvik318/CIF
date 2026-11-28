# Backend Structure

How the CIF Portal backend is organized and why, as currently implemented.

## Folder structure

```
backend/
├── app.js                 # Express app: middleware pipeline, route mounting, error handling
├── server.js              # Bootstrap: config check → storage → DB connect → listen + graceful shutdown
├── package.json
├── .env.example           # Environment template
├── docs/                  # This documentation
├── storage/               # Local file storage (Phase 2 strategy)
│   ├── instruments/ people/ gallery/ events/ forms/ announcements/
│   └── applications/      # one folder per application (created later)
├── temp/                  # scratch space for uploads before they are moved
└── src/
    ├── config/            # env, database (pool), storage, barrel (index.js)
    ├── controllers/       # thin HTTP handlers (health, auth)
    ├── services/          # business logic (health, auth, token, otp, mail)
    ├── models/            # data-access layer, parameterized SQL (student, admin, lookup, otp, passwordReset, authSession)
    ├── middleware/        # authenticate, authorize, validate, rateLimiter, errorHandler, requestLogger, upload(placeholder)
    ├── routes/            # index (mounts modules) + per-module routers (auth implemented; others placeholders)
    ├── validations/       # express-validator chains (auth.validation)
    └── utils/             # ApiError, ApiResponse, asyncHandler, logger, fileHelper, constants, password, crypto
```

## Layer responsibilities

- **routes/** — Declare endpoints and attach middleware (rate limiter → validators → auth/authorize → controller). No logic. `routes/index.js` mounts every module router under the API prefix; `auth.routes.js` is fully implemented, the rest are mounted placeholders for later steps.
- **controllers/** — Thin orchestration only: read `req`, call a service, shape the HTTP response via `sendResponse`/`ApiResponse`, set/clear cookies. No SQL, no business rules. All wrapped with `asyncHandler` so errors reach the central handler.
- **services/** — All business logic and workflow orchestration (e.g. `auth.service` coordinates models, `otp.service`, `token.service`, `mail.service`, and transactions). Services are transport-agnostic (no `req`/`res`).
- **models/** — The only place raw SQL lives. Each model wraps one table with small, parameterized query methods and can run inside a transaction (`conn` parameter). No business rules.
- **middleware/** — Cross-cutting request concerns: `authenticate` (JWT), `authorize`/`requireStudent`/`requireAdmin` (roles), `validate` (express-validator runner), `rateLimiter`, `requestLogger` (morgan), and the central `errorHandler`/`notFound`.
- **utils/** — Reusable, dependency-light helpers: `ApiError` (typed operational errors), `ApiResponse`/`sendResponse` (uniform envelope), `asyncHandler`, `logger`, `fileHelper`, `constants` (enums/status codes), `password` (bcrypt), `crypto` (OTP/token/sha256).
- **config/** — Environment loading (`env.js`, the single source of truth for `process.env`), the MySQL pool (`database.js`), and storage paths (`storage.js`), re-exported via `config/index.js`.
- **validators (validations/)** — Declarative express-validator chains per endpoint, executed by the `validate` middleware before controllers run.

## Request lifecycle

```
Incoming Request
      ↓
app.js pipeline: helmet → cors(credentials) → compression → json/urlencoded → cookieParser → requestLogger
      ↓
Route match (routes/index.js → module router)
      ↓
Rate limiter (authLimiter / sensitiveLimiter)
      ↓
Validation (validate([...chains]))  ──invalid──► 422 { details }
      ↓
[Protected routes] authenticate → authorize(role)  ──fail──► 401 / 403
      ↓
Controller (thin; asyncHandler-wrapped)
      ↓
Service (business logic, transactions)
      ↓
Model (parameterized SQL)
      ↓
Database (MySQL, UTC session)
      ↓
Service returns data → Controller → sendResponse(ApiResponse)
      ↓
Response { success, message, data }

Any thrown ApiError / unexpected error
      ↓
notFound (unmatched) / errorHandler (last middleware) → JSON error envelope
```

Concretely, `POST /auth/student/verify-login-otp` flows: `auth.routes` → `sensitiveLimiter` → `validate(studentVerifyLoginOtp)` → `authController.studentVerifyLoginOtp` → `authService.studentLoginStep2` → (`otpService.verify` → `otp.model`; `tokenService.issueSession` → `authSession.model`; `student.model.findById`) → controller sets `cif_refresh` cookie and returns `{ user, accessToken }`.

## Why this architecture

- **Separation of concerns / thin controllers.** Routes wire, controllers translate HTTP, services decide, models persist. Each layer is independently testable and swappable (e.g., swapping the mail transport or the SQL driver touches one layer).
- **SQL isolated in models.** All queries are parameterized and centralized, which is the backbone of SQL-injection prevention and makes schema changes localized.
- **Uniform responses & centralized errors.** `ApiResponse` + `ApiError` + one error handler mean every endpoint behaves consistently and internal details never leak.
- **Single config source.** `config/env.js` reads `process.env` once (with defaults and a production-secret guard), so configuration is predictable and testable.
- **Reusable middleware.** `authenticate`/`authorize`/`validate`/rate limiting are written once and simply attached by future CRUD modules — no repeated logic.
- **Scalability.** The module-per-domain routing tree and the transaction-aware model layer let Phase 4's later steps (instruments, applications, payments, etc.) plug in without reworking the foundation.
