# Security

Security features currently implemented in the authentication layer, plus known limitations and future improvements.

## Implemented controls

### Password hashing
Passwords are hashed with **bcryptjs at 12 salt rounds** (`utils/password.js`) before storage in `password_hash`. Plaintext passwords are never stored or logged. Verification uses `bcrypt.compare`, which is constant-time with respect to the hash.

### OTP hashing
OTP codes are **bcrypt-hashed** before storage (`code_hash` in `otp_verifications`). The plaintext code is only emailed (or dev-logged) and never persisted. Verification is via `bcrypt.compare`.

### JWT
Stateless access tokens signed with `JWT_SECRET`, carrying `{ sub, role, type:'access' }` and a configurable short expiry (`JWT_EXPIRES_IN`, default 15m). The `type` claim is verified so a refresh token cannot be presented as an access token. Secrets come from environment variables; production boot **fails** if they are left at placeholder values (`assertProductionConfig`).

### Refresh tokens
Separate longer-lived tokens signed with a **distinct** secret (`JWT_REFRESH_SECRET`). The raw refresh token is never returned in a response body — only set as an httpOnly cookie — and only its **sha256 hash** is stored server-side in `auth_sessions`, so a database read cannot recover a usable token.

### Refresh token rotation
Every `/refresh` revokes the presented session and issues a new refresh token (`token.service.rotateSession`). A previously used refresh token cannot be reused, which limits the window for replay of a leaked token.

### Session revocation
`auth_sessions` makes refresh sessions revocable: individually on logout, the old one on each rotation, and **all** of a user's sessions on password reset. Revoked or expired sessions fail the `revoked_at IS NULL AND expires_at > NOW()` check.

### Secure cookies
The refresh cookie (`cif_refresh`) is `httpOnly` (invisible to JS, mitigating XSS token theft), `sameSite=lax` (mitigates CSRF on cross-site navigations), scoped to `path=/`, and `secure` in production (HTTPS only).

### SQL injection prevention / parameterized queries
All database access is confined to `models/` and uses **parameterized queries** (`?` placeholders via mysql2). No user input is concatenated into SQL. This is the primary defense against SQL injection.

### Input validation
Every auth endpoint runs **express-validator** chains (`validations/auth.validation.js`) via the `validate` middleware before the controller executes: email format, password strength (≥8 chars incl. a letter and a number), phone format, required fields, OTP code length, reset-token presence, and confirm-password matching. Invalid requests are rejected with `422` and field-level details.

### Rate limiting
`express-rate-limit` throttles the auth surface (`middleware/rateLimiter.js`): a general limiter (~100/15 min) on all `/auth` routes and a stricter limiter (~10/15 min) on sensitive actions (register, OTP, login, forgot/reset). This blunts brute-force and enumeration attempts. Exceeded → `429`.

### Password reset security
Reset tokens are random 32-byte values, stored only as **sha256 hashes**, single-use, and expire in 30 minutes. Issuing a new reset consumes prior ones; a successful reset consumes the token and revokes all sessions for the account.

### Generic authentication responses
Login returns the same `401 "Invalid email or password."` whether the email is unknown or the password is wrong — no distinction that would confirm account existence.

### Email enumeration prevention
`forgot-password` always returns the same generic success message regardless of whether the email belongs to an account. OTP resend for an unknown email also returns a generic success.

### Other platform hardening
`helmet` sets secure HTTP headers; `cors` is restricted to configured origins with `credentials: true`; `x-powered-by` is disabled; JSON body size is limited; the central error handler hides internal details (and stack traces) in production.

---

## Current limitations

- **OTP delivery in dev:** with `MAIL_HOST` unset, OTPs and reset links are logged to the server console (development convenience). Real SMTP must be configured for any shared/production environment.
- **Rate-limit store is in-memory:** counters reset on restart and are per-process; a multi-instance deployment needs a shared store (e.g. Redis).
- **Rate limiting is IP-based only:** no per-account lockout after repeated failures beyond the OTP attempt cap.
- **No refresh-token reuse detection:** rotation invalidates the old token, but a replayed old token is simply rejected rather than triggering full-session-family revocation.
- **`ip_address`/`user_agent`** are recorded on sessions but not yet used for anomaly checks.
- **No CSRF token** for cookie-based endpoints; reliance is on `sameSite=lax` + CORS. Acceptable for the current API-first design but worth revisiting if cookies are used for state-changing GETs.
- **No account-level audit log** yet (beyond session rows and timestamps).

## Future improvements

- Configure production SMTP and, optionally, signed/expiring email links with per-message rate limits.
- Move rate limiting (and optionally sessions) to a shared store for horizontal scaling.
- Add refresh-token **reuse detection** (revoke the whole session family on replay).
- Add optional account lockout / progressive delays after repeated failed logins.
- Add CSRF protection if cookie-authenticated, state-changing requests are introduced for browser sessions.
- Introduce an audit/event log for security-relevant actions (login, reset, revocation).
- Consider shorter reset-token lifetimes and device/session listing + "log out everywhere" UX.
