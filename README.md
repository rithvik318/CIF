# CIF Management Portal — IIT Guwahati

Workflow management portal for the Central Instruments Facility (CIF), IIT Guwahati.

## Repository layout
```
.
├── frontend/                         # React + Vite + Tailwind app (Phases 1–3, finalized)
├── backend/                          # Node.js + Express + MySQL API (Phase 4, in progress)
├── CIF_Phase3_Schema.sql             # Finalized MySQL schema (authoritative)
└── CIF_Phase3_Database_Design.md     # Database design & rationale
```

## Frontend
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

## Backend
```bash
cd backend
npm install
cp .env.example .env     # configure DB, etc.
npm run dev              # http://localhost:5000  (GET /api/v1/health)
```
See `backend/README.md` for details.

## Phase status
- **Phase 1 — Frontend:** complete and locked.
- **Phase 2 — Architecture:** complete and locked.
- **Phase 3 — Database:** complete and locked (`CIF_Phase3_Schema.sql`).
- **Phase 4 — Backend:** in progress. Step 1 & 2 (foundation, config, DB connection, storage, utilities, middleware/route placeholders) done; authentication next.

---

# Phase 4 — Post-Implementation Revisions (authoritative; supersedes older text above)

- **Branding:** "Central Instruments Facility" (CIF). External-user portal only — IIT Guwahati members use a separate internal portal.
- **Institute types:** Educational Institute of North-East; Educational Institute Outside North-East; Government Institution; Private Industry.
- **People terminology:** the `people.category` values are Head / Technical Staff / Office Staff / **Instrument Operators**. People records store only person info (no Linked Instrument / Display Order in the People module).
- **Technical Staff assignment:** each instrument is assigned one **Technical Staff** member via `instrument_services.incharge_person_id` (one staff -> many instruments). Sent on instrument create/update as `technicalStaffId`; instrument detail returns `technicalStaff` (single object). Populate the picker from `GET /people?category=Technical Staff`.
- **Student login is single-step:** `POST /auth/student/login` (email + password) returns JWTs directly; `/auth/student/verify-login-otp` is removed. OTP is used only for registration.
- **No admin payment verification:** `PATCH /admin/applications/:id/payment` and the verify/reject workflow are removed. Payment details are stored exactly as submitted.
- **Automatic emails:** on submission the backend generates the Job Order & Payment Summary PDFs and emails the assigned Technical Staff ("New Instrument Application Received") with both attached; on result upload the student is emailed ("Your Experiment Result Has Been Uploaded") with the result attached.
