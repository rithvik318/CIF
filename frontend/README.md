# CIF Management Portal — Frontend (Feature Complete)

Frontend prototype for the **Central Instruments Facility (CIF), IIT Guwahati** web portal. Fully navigable, production-quality UI built with dummy data. There is **no backend, API, database, or real authentication** — that is Phase 2.

---

## Tech stack

- **React 18** (Vite) · **React Router DOM** (routing)
- **Tailwind CSS** (custom navy / IIT-blue / gold theme)
- **Framer Motion** (animation) · **Lucide React** (icons) · **Recharts** (charts)

Path alias: **`@` → `src`** (in `vite.config.js` + `jsconfig.json`), so imports read like `@/components/ui/Button`.

---

## Getting started

Requires **Node.js 18+**.

```bash
npm install      # install dependencies
npm run dev      # start dev server (http://localhost:5173)
npm run build    # production build
npm run preview  # preview the build
```

---

## Project structure

```
src/
├── assets/                  # logos/ images/ icons/ placeholders/ illustrations/
├── components/
│   ├── common/ layout/ forms/ instruments/ dashboard/ home/ ui/
├── pages/
│   ├── public/              # Home, About, UserGuidance, Instruments, Forms, Events, People, Gallery, Contact, NotFound
│   ├── auth/                # Login, Register
│   ├── application/         # InstrumentDetail, JobOrder, Pricing, Payment, Confirmation  (workflow)
│   ├── student/             # StudentProfile
│   └── admin/               # Instruments, Announcements, Forms, Events, Gallery, People, Pricing, JobOrders
├── routes/                  # AppRoutes + ProtectedRoute (role guard)
├── services/                # feature-wise API layer (authService, instrumentService, … ) — dummy for now
├── contexts/                # AuthContext (UI-only role state)
├── constants/               # roles, routes, navigation, theme, config
├── hooks/  utils/  data/  styles/
```

---

## Routing & access (frontend-only simulation)

- **Public** routes are open to everyone.
- **Instrument detail** (`/instruments/:slug`) requires login (any role); logged-out users are redirected to `/login` with a friendly message.
- **Student area** (`/profile`, `/apply/:slug/*`) is guarded by `ProtectedRoute allow="student"`. An admin hitting these is redirected to the admin workspace.
- **Admin area** (`/admin/*`) is guarded by `ProtectedRoute allow="admin"`. A student hitting these is redirected to their profile with an **"Access denied"** notice. `/admin` redirects straight to **Instrument Management** (there is no dashboard).
- The header account menu shows **only** role-appropriate links (students never see admin options).

Role is chosen on the login screen and stored in `AuthContext` — no real authentication.

---

## Phase 1.2 changes (architecture & access control)

- **Services** reorganised feature-wise (`authService`, `instrumentService`, `announcementService`, `eventService`, `pricingService`, `galleryService`, `peopleService`, `formService`, `jobOrderService`) with dummy async implementations ready for backend swap.
- **Constants** split into `roles`, `routes`, `navigation`, `theme`, `config`; route paths and reusable copy are no longer hardcoded across components.
- **Assets** organised into `logos/ images/ icons/ placeholders/ illustrations/`.
- **Pages** regrouped — the instrument **application workflow** now lives in `pages/application/`.
- **Admin Dashboard removed** (page, route, and sidebar item); admins land directly on Instrument Management.
- **Role-based navigation + frontend route protection** added (see above).
- Admin CRUD was intentionally **left as one shared `CrudManager`** (to be split after the SQL schema is finalised).

---

## Notes for Phase 2

- Swap each `services/*` function's dummy `simulate(...)` for a real HTTP call; call sites already look async.
- Replace `AuthContext` with real auth/session; the role gate and `ProtectedRoute` stay.
- Drop real media into `assets/*` and replace the gradient `ImagePlaceholder`.
- Pricing follows the agreed engine: `base price × institution multiplier × sample count`.



## Final frontend freeze (synced to the DB field spec)

The frontend is now feature-complete and aligned to the finalized architecture and `CIF_Phase2_Database_Field_Specification.pdf`:

- **Announcements**: title / description / publication date / expiry date / optional PDF (click opens the PDF; expired items are filtered out).
- **Instruments**: cards show preview image, availability, name, **code**, **type**, and last-updated (department removed). Detail page shows gallery, description, specs, info card, and **operator information** (no applications section, no department, no pricing).
- **People**: descriptions removed; Head shows office address + website; operators show the instrument service they manage.
- **Gallery**: title overlay always visible; description on hover; lightbox shows both.
- **Events**: "View details" removed; spec fields (image, published/event date, location, type).
- **Dynamic Job Order**: the lower form renders dynamically from a per-instrument Job Order template (all 10 spec field types). Student Information distinguishes read-only vs editable fields.
- **Payment**: bank details load from the Settings module.
- **Auth**: role choice → Student (login, create account, forgot password, OTP) / Admin (login, forgot password, no OTP, no registration).
- **Admin**: consistent CRUD layout (title → search → add → table → actions), professional empty states, and CRUD forms matching the field spec. Instrument management is a single workflow (Basic Info → Images → Specifications → Pricing → Operators → **Job Order Builder** → Save). New **Settings** page (bank, contact, footer, general). Admin lands on **Applications**.

All dynamic content lives in `src/data/*` (dummy) and the feature services in `src/services/*`, shaped so the backend can connect without another frontend restructure.

© 2026 Central Instruments Facility, IIT Guwahati.
