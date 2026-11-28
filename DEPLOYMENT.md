# CIF Portal — Deployment & Setup Guide

Central Instruments Facility (CIF) portal, IIT Guwahati. This guide covers the
full technology stack, local development setup, production deployment, the
end-to-end application workflow, and a deployment checklist.

---

## 1. Architecture & tech stack

The system has three runtime pieces plus file storage and an SMTP relay:

```
                         ┌─────────────────────────┐
   Browser (SPA)  ─────► │  Frontend (React/Vite)   │  static files (built)
                         └─────────────┬────────────┘
                                       │ HTTPS (fetch, JWT + refresh cookie)
                         ┌─────────────▼────────────┐
                         │  Backend API (Node/Express)│─── SMTP ──► mail relay
                         │  /api/v1/...               │
                         └───────┬───────────┬────────┘
                                 │           │
                    ┌────────────▼──┐   ┌────▼─────────────┐
                    │  MySQL (InnoDB)│   │  storage/ (files)│  uploads, PDFs
                    └───────────────┘   └──────────────────┘
```

**Backend:** Node.js ≥18 (ES modules), Express 4, MySQL via `mysql2` (hand-written
SQL, no ORM), JWT auth (access + httpOnly refresh cookie), `bcryptjs`,
`express-validator`, `multer` uploads, `pdfkit` PDF generation, `nodemailer`
email, `helmet`/`cors`/`express-rate-limit`/`compression`.

**Frontend:** React 18 + Vite 5 + Tailwind 3, `react-router-dom` 6,
`framer-motion`, `lucide-react`. HTTP via native `fetch` through a centralized
client (Bearer token + silent refresh, multipart, authenticated downloads).

**Database:** MySQL 8 (InnoDB, `utf8mb4`), 25 tables, schema in
`CIF_Phase3_Schema.sql`.

**Storage:** local `storage/` tree (see §6).

---

## 2. Prerequisites

- **Node.js ≥ 18** and npm (`node -v`, `npm -v`)
- **MySQL ≥ 8** running and reachable
- A terminal, and (for production) a Linux host with a reverse proxy (nginx)

---

## 3. Local development setup

### 3.1 Backend

```bash
cd backend
npm install
cp .env.example .env          # then edit .env (see §5)
```

Create the database and load the schema (the schema also seeds lookup tables:
institute types, academic categories, instrument types, settings):

```bash
mysql -u root -p -e "CREATE DATABASE cif_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p cif_portal < ../CIF_Phase3_Schema.sql
```

Seed an **admin** account (admins are not auto-seeded — insert a bcrypt hash):

```bash
# generate a hash
node -e "console.log(require('bcryptjs').hashSync('Admin@1234', 12))"
# then insert (replace the hash and email)
mysql -u root -p cif_portal -e \
"INSERT INTO admins (name, email, password_hash, is_active) \
 VALUES ('CIF Admin','cifadmin@iitg.ac.in','<paste-hash>',1);"
```

Run it:

```bash
npm run dev        # nodemon, http://localhost:5000
```

Health check: `curl http://localhost:5000/api/v1/health`.

### 3.2 Frontend

```bash
cd frontend
npm install
cp .env.example .env          # ensure VITE_API_URL points at the backend
npm run dev                   # http://localhost:5173
```

`frontend/.env`:
```bash
VITE_API_URL=http://localhost:5000/api/v1
```

### 3.3 Email in dev

Leave `MAIL_HOST` empty in `backend/.env`. All emails (OTP, reset, notifications)
are **logged to the backend console** instead of being sent — read the OTP/reset
link from there. See `backend/docs/EMAIL_SYSTEM.md` for full details.

---

## 4. Complete application workflow (what the system does end-to-end)

**Student journey**
1. **Register** → receive an OTP by email → **verify** to activate the account.
2. **Login** (email + password, single step — no login OTP) → JWT session.
3. **Browse instruments**, open an instrument's details.
4. **Apply**: fill the instrument's **dynamic Job Order** form.
5. **Pricing**: the payable amount is computed automatically from the student's
   **institute type** (frozen onto the application at submission).
6. **Payment**: pay offline using the bank details shown, then enter the
   transaction reference and upload the receipt.
7. **Submit** → the backend, in one step:
   - creates the application and stores the payment details as submitted,
   - **generates** the Job Order PDF and Payment Summary PDF,
   - **emails the assigned Technical Staff** with both PDFs attached.
8. **Track & download** from the profile: Job Order PDF, Payment Summary PDF, and
   the result once available.

**Admin journey**
1. **Login** (single step).
2. **Instruments**: create/edit instruments including images, specifications, the
   **pricing matrix** (one price per institute type), the **Job Order builder**,
   and the **Assigned Technical Staff** (a person with category *Technical Staff*).
3. **People / Content**: manage People (Head / Technical Staff / Office Staff /
   Instrument Operators), Announcements, Forms, Events, Gallery, and Settings.
4. **Applications**: review submissions, view job-order responses and payment,
   and **upload the result** → this marks the application *Completed* and
   **emails the student** the result as an attachment.

**Roles & auth:** student vs admin JWTs; refresh token in an httpOnly cookie
(silent refresh on 401). Application files are private and served only via
authenticated, ownership-checked download routes.

---

## 5. Environment variables reference

### Backend (`backend/.env`)

| Var | Purpose | Example |
|---|---|---|
| `NODE_ENV` | environment | `production` |
| `PORT` | API port | `5000` |
| `HOST` | bind interface (prod default `127.0.0.1`) | `127.0.0.1` |
| `TRUST_PROXY` | trusted reverse-proxy hops | `1` |
| `API_PREFIX` | route prefix | `/api/v1` |
| `CORS_ORIGIN` | allowed frontend origin(s), comma-separated | `https://cif.iitg.ac.in` |
| `CLIENT_URL` | frontend base (used in the reset-password link) | `https://cif.iitg.ac.in` |
| `DB_HOST/PORT/USER/PASSWORD/NAME` | MySQL connection | — |
| `DB_CONNECTION_LIMIT` | pool size | `10` |
| `DB_TIMEZONE` | session tz (keep UTC) | `+00:00` |
| `JWT_SECRET` / `JWT_REFRESH_SECRET` | token secrets (**change these**) | long random strings |
| `JWT_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | token lifetimes | `15m` / `7d` |
| `OTP_EXP_MINUTES` / `OTP_LENGTH` | OTP config | `10` / `6` |
| `MAIL_HOST/PORT/USER/PASSWORD/FROM` | SMTP (**MAIL_HOST required in production**; empty only in dev, where codes are logged) | see EMAIL_SYSTEM.md |
| `STORAGE_ROOT` | storage root path | `storage` (or an absolute path/volume) |
| `TEMP_DIR` | temp upload dir (OUTSIDE the storage root) | `tmp/uploads` |
| `MAX_UPLOAD_MB` | per-file size limit | `10` |

### Frontend (`frontend/.env`)

| Var | Purpose | Example |
|---|---|---|
| `VITE_API_URL` | backend API base URL | `https://cif.iitg.ac.in/api/v1` |

---

## 6. Storage layout

```
storage/
  temp/            # transient multipart uploads (moved out after processing)
  instruments/     # instrument images
  people/          # people photos
  gallery/         # gallery images
  events/          # event images
  forms/           # form PDFs
  announcements/   # announcement PDFs
  applications/
    <APP-CODE>/
      <receipt & job-order response files>
      results/     # uploaded result files
      generated/   # generated Job Order & Payment Summary PDFs
```

- Directories are auto-created at boot (`initStorage()`) and on demand by the
  uploader, so no manual `mkdir` is needed.
- Public files are served at `/files/...`. **`/files/applications/*` is blocked**;
  application files are downloaded only through authenticated routes.
- In production, keep `storage/` on a **persistent volume** (not inside an
  ephemeral container layer) and back it up (§9).

---

## 7. Production deployment

### 7.1 Build the frontend

```bash
cd frontend
# set VITE_API_URL to the production API URL in .env first
npm ci
npm run build          # outputs dist/
```

Serve `frontend/dist/` as static files (via nginx, or any static host / CDN).
It's a single-page app, so route all unknown paths to `index.html`.

### 7.2 Run the backend

```bash
cd backend
npm ci --omit=dev
# create/populate .env with production values (§5), MAIL_* set, strong JWT secrets
npm run migrate          # apply any pending forward migrations (safe to re-run)
```

Run under a process manager so it restarts on crash/reboot — e.g. **PM2**:

```bash
npm i -g pm2
pm2 start server.js --name cif-api
pm2 save && pm2 startup
```

(or a `systemd` unit that runs `node server.js` with the env file).

### 7.3 Reverse proxy (nginx) + HTTPS

Terminate TLS at nginx and proxy the API; serve the SPA statically. Example:

```nginx
server {
  listen 443 ssl;
  server_name cif.iitg.ac.in;
  # ssl_certificate / ssl_certificate_key ...

  # Uploads: the app allows 10 MB/file and up to ~20 files per request. Allow a
  # batch comfortably above a single file but not unbounded. The backend still
  # enforces its own per-file 10 MB limit (MAX_UPLOAD_MB), so the two do not
  # contradict each other.
  client_max_body_size 50m;

  # SPA
  root /var/www/cif/dist;
  location / { try_files $uri /index.html; }

  # API
  location /api/ {
    proxy_pass http://127.0.0.1:5000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    # Result/PDF generation and SMTP run inside the request; allow headroom.
    proxy_read_timeout 120s;
    proxy_send_timeout 120s;
  }

  # Public uploaded assets only (images, form/announcement PDFs). The backend
  # serves these from explicit public subdirectories; private application and
  # result files are NOT under /files and are delivered through authenticated,
  # ownership- and payment-checked routes. Deny the private trees here too, as
  # defence in depth.
  location /files/ { proxy_pass http://127.0.0.1:5000; }
  location ~ ^/files/(applications|results-store|temp)/ { deny all; return 404; }
}
```

> **Proxy / binding notes:**
> - The backend sets `trust proxy` (`TRUST_PROXY`, default 1), so the real client
>   IP from `X-Forwarded-For` is used for rate limiting, session IPs and logs.
> - In production the backend binds `127.0.0.1` by default (`HOST`), so it is not
>   directly reachable from the public network. Also close the port at the
>   firewall as defence in depth: `ufw deny 5000/tcp`.
> - Keep the SPA and API on the **same origin** (as above) so the `SameSite=Lax`
>   refresh cookie works.

**Cross-origin / cookie notes:**
- Set `CORS_ORIGIN` and `CLIENT_URL` to the exact frontend origin (https).
- The refresh token is an httpOnly cookie; serving SPA and API under the **same
  origin** (as above) is simplest. If they're on different origins, the cookie
  must be `SameSite=None; Secure` and CORS must allow credentials — prefer same
  origin to avoid this.
- Always deploy behind **HTTPS** in production.

### 7.4 Database (production)

- Use a dedicated DB user with least privilege; strong password in `.env`.
- **Schema management uses forward-only migrations.** Two cases:
  - **Fresh install:** create the database, import the first-install bootstrap
    `CIF_Phase3_Schema.sql` ONCE, then run `npm run migrate` to apply all
    migrations in `backend/migrations/`, then seed an admin (§3.1).
    ```bash
    mysql -u root -p -e "CREATE DATABASE cif_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    mysql -u root -p cif_portal < ../CIF_Phase3_Schema.sql
    (cd backend && npm run migrate)
    ```
  - **Existing / populated production DB:** run **only** `npm run migrate`.
    Do NOT re-run `CIF_Phase3_Schema.sql` against a populated database — it begins
    with `DROP TABLE` statements and will destroy data. It is a first-install
    bootstrap artifact only.
- Applied migrations are tracked in the `schema_migrations` table, run in order,
  and are never re-applied, so `npm run migrate` is safe to run on every deploy.

---

## 8. Deployment checklist

**Before deploy**
- [ ] Strong, unique `JWT_SECRET` and `JWT_REFRESH_SECRET`.
- [ ] `NODE_ENV=production`.
- [ ] `CORS_ORIGIN` and `CLIENT_URL` = production frontend origin (https).
- [ ] `VITE_API_URL` = production API URL, frontend rebuilt (`npm run build`).
- [ ] MySQL reachable; **first-install schema imported (fresh only)**; **`npm run migrate` run**; **admin account seeded**.
- [ ] Lookup tables seeded (institute types, academic categories, instrument
      types, settings) — included in the schema.
- [ ] `MAIL_HOST/PORT/USER/PASSWORD/FROM` set; SMTP connectivity verified
      (see EMAIL_SYSTEM.md §8); SPF/DKIM configured for the sending domain.
- [ ] `storage/` on a persistent, writable volume; `MAX_UPLOAD_MB` set.
- [ ] HTTPS/TLS configured at the proxy.
- [ ] Process manager (PM2/systemd) configured to auto-restart (fork mode, 1 instance; `ecosystem.config.cjs` provided).
- [ ] App port (5000) closed to the public at the firewall; backend bound to `127.0.0.1`.
- [ ] Nginx `client_max_body_size` set (e.g. 50m) to match upload limits.

**After deploy — smoke test the full workflow**
- [ ] `GET /api/v1/health` returns OK.
- [ ] Register a student → OTP email received → verify → login (single step).
- [ ] Admin login → create an instrument (image, specs, **pricing per institute
      type**, job-order fields, **Assigned Technical Staff**).
- [ ] Student applies → sees the server price → submits with a receipt →
      **Technical Staff receives the two PDFs by email**.
- [ ] Admin uploads a result → **student receives the result email with
      attachment** → student downloads Job Order/Payment/Result PDFs.
- [ ] Public pages (Instruments, People, Events, Gallery, Forms, Announcements)
      render real data and **uploaded images/PDFs display**.
- [ ] Forgot password → reset link email → reset → login.

---

## 9. Backup, maintenance & monitoring

- **Database backups:** schedule `mysqldump` (e.g. nightly) and store off-host.
- **File backups:** back up the `storage/` volume (contains receipts, results,
  and generated PDFs) — these are not reproducible from the DB alone.
- **Logs:** capture backend logs (PM2/systemd/journald). Watch for repeated
  `Notification email failed …` warnings (SMTP issues) and upload errors.
- **Rotation:** the `storage/temp/` directory holds only transient files; safe to
  clear if anything is left behind after a crash.
- **Secrets rotation:** rotating `JWT_*` secrets invalidates existing sessions
  (users must log in again) — do it during a maintenance window.

---

## 10. Related documentation

- `backend/docs/EMAIL_SYSTEM.md` — SMTP setup, providers, flows, attachments,
  troubleshooting.
- `backend/docs/API.md` — endpoint reference (see the Post-Implementation
  Revisions section for the current auth/payment/assignment behavior).
- `backend/docs/AUTH.md`, `DATABASE_USAGE.md`, `SECURITY.md`, `TESTING.md`.
- `CIF_Phase3_Schema.sql` — authoritative database schema and seed data.
