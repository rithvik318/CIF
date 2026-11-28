# CIF Management Portal — Phase 3: Database Architecture (for approval)

> **Update (final freeze):** pricing is now **per institute type** — the single `instrument_services.price` column is replaced by an `instrument_service_prices` table (one row per instrument × institute type, `UNIQUE(instrument_service_id, institute_type_id)`). `applications.charge_amount` still freezes the applicable price at submission.


**Status:** Design for review. No SQL is generated yet — that is Step 9, after your approval.
**Engine:** MySQL 8.x, InnoDB, `utf8mb4`. All tables use `BIGINT UNSIGNED AUTO_INCREMENT` surrogate PKs unless noted.
**Conventions:** `snake_case`; every table has `created_at`/`updated_at` (except pure children where noted); soft-deletable tables add `deleted_at NULL`; ENUMs used for small, stable value sets; lookup tables used where the admin may add values.

---

## 1. Design principles (how this maps to the finalized architecture)

- **Applications are the hub.** A new row in `applications` is created per request, always independent, even for the same student + instrument.
- **Instruments *are* services.** One table, `instrument_services`; there is no separate services entity.
- **Everything dynamic is relational, not text.** Specifications, job-order fields, dropdown options, and student responses are all normalized rows — no paragraphs, no hardcoding, no JSON blobs.
- **Two application states only:** `Pending`, `Completed`. Payment verification (`Pending Verification` / `Verified` / `Rejected`) is a *separate* concern on the payment, not an application state.
- **Pricing is a per-instrument charge** (`instrument_services.price`). There are no institution multipliers or tiers (that older model was removed in the Step-1 frontend pass). The charge is **frozen onto the application** at submission so later price edits never rewrite history.
- **Files:** parent-owned. Multi-file relationships get child tables (`instrument_images`, `application_documents`); single-file attributes are `*_path` columns on their owner.
- **Delete policy honored exactly:** soft delete (`deleted_at`) for students, admins, instrument_services, applications, payments; hard delete for gallery, events, forms, announcements.

---

## 2. Entity groups

1. **Identity & auth:** `students`, `admins`, `institute_types`, `academic_categories`, `otp_verifications`, `password_resets`, `auth_sessions`
2. **Instruments:** `instrument_services`, `instrument_types`, `instrument_images`, `instrument_specifications`
3. **Dynamic job order:** `job_order_templates`, `job_order_fields`, `job_order_field_options`
4. **Applications (central):** `applications`, `student_job_order_responses`, `payments`, `application_documents`
5. **People:** `people`, `person_head_details`, `person_operator_details`
6. **Content:** `announcements`, `forms`, `events`, `gallery`
7. **Configuration:** `settings` (e.g. official IITG bank details shown on the payment page)

---

## 3. Logical ER diagram

```mermaid
erDiagram
    institute_types ||--o{ students : classifies
    academic_categories ||--o{ students : classifies
    students ||--o{ applications : submits
    instrument_services ||--o{ applications : "requested in"

    instrument_types ||--o{ instrument_services : categorizes
    instrument_services ||--o{ instrument_images : has
    instrument_services ||--o{ instrument_specifications : has
    instrument_services ||--|| job_order_templates : defines
    job_order_templates ||--o{ job_order_fields : contains
    job_order_fields ||--o{ job_order_field_options : offers

    applications ||--|| payments : "paid by"
    applications ||--o{ application_documents : generates
    applications ||--o{ student_job_order_responses : captures
    job_order_fields ||--o{ student_job_order_responses : "answered as"
    admins ||--o{ payments : verifies

    people ||--o| person_head_details : "extends (Head)"
    people ||--o| person_operator_details : "extends (Operator)"
    instrument_services ||--o{ person_operator_details : "operated by"

    students ||--o{ otp_verifications : ""
    admins ||--o{ otp_verifications : ""
    students ||--o{ password_resets : ""
    admins ||--o{ password_resets : ""
```

*(Content tables — `announcements`, `forms`, `events`, `gallery` — and `settings` are standalone with no foreign keys, so they are omitted from the diagram for clarity.)*

---

## 4. Table-by-table schema

Notation: **PK** primary key, **FK** foreign key, **U** unique, **IX** indexed, `?` nullable.

### 4.1 Identity & auth

**`institute_types`** (lookup, seeded; admin-extendable)
| column | type | notes |
|---|---|---|
| id | BIGINT U | PK |
| name | VARCHAR(100) | U (e.g. Educational Institute of North-East, Govt/Academic, Private, Industry) |
| is_active | TINYINT(1) | default 1 |
| created_at, updated_at | TIMESTAMP | |

**`academic_categories`** (lookup, seeded; admin-extendable) — same shape (`BTech, MTech, PhD, Faculty, …`).

**`students`** (soft delete)
| column | type | notes |
|---|---|---|
| id | BIGINT U | PK |
| full_name | VARCHAR(150) | |
| email | VARCHAR(190) | U |
| institute | VARCHAR(200) | free text (name of the institution) |
| institute_type_id | BIGINT U | FK → institute_types |
| department | VARCHAR(150) | ? |
| academic_category_id | BIGINT U | FK → academic_categories |
| phone | VARCHAR(20) | |
| password_hash | VARCHAR(255) | bcrypt |
| created_at, updated_at, deleted_at | TIMESTAMP | deleted_at ? |

**`admins`** (soft delete) — `id`, `name`, `email` (U, IITG address), `phone`, `password_hash`, timestamps, `deleted_at`. No public registration.

**`otp_verifications`** — login OTP for both roles.
| column | type | notes |
|---|---|---|
| id | BIGINT U | PK |
| user_type | ENUM('student','admin') | IX with user_id |
| user_id | BIGINT U | (polymorphic; no FK — see 8) |
| purpose | ENUM('login','register','password_reset') | |
| code_hash | VARCHAR(255) | OTP stored hashed |
| expires_at | DATETIME | IX |
| consumed_at | DATETIME | ? |
| created_at | TIMESTAMP | |

**`password_resets`** — `id`, `user_type`, `user_id`, `token_hash`, `expires_at`, `consumed_at?`, `created_at`. Forgot-password for both roles.

**`auth_sessions`** (JWT refresh/rotation support) — `id`, `user_type`, `user_id`, `refresh_token_hash`, `user_agent?`, `ip_address?`, `expires_at`, `revoked_at?`, `created_at`.

### 4.2 Instruments

**`instrument_types`** (lookup) — `id`, `name` U, `is_active`, timestamps (e.g. Microscopy, Spectroscopy, XRD).

**`instrument_services`** (soft delete)
| column | type | notes |
|---|---|---|
| id | BIGINT U | PK |
| code | VARCHAR(50) | U (e.g. FESEM-IMG) |
| name | VARCHAR(200) | e.g. FESEM Imaging |
| type_id | BIGINT U | FK → instrument_types |
| description | TEXT | ? |
| price | DECIMAL(10,2) | per-service charge |
| availability | ENUM('Available','Under Maintenance','Unavailable') | default 'Available' |
| usage_counter | INT U | default 0 — drives Popular Instruments |
| created_at, updated_at, deleted_at | | |

**`instrument_images`** — `id`, `instrument_service_id` FK, `image_path` VARCHAR(255), `display_order` INT default 0, `created_at`. IX (instrument_service_id, display_order). Unlimited rows; frontend shows first 3.

**`instrument_specifications`** — `id`, `instrument_service_id` FK, `spec_key` VARCHAR(150), `spec_value` VARCHAR(255), `display_order` INT. IX (instrument_service_id, display_order). Unlimited key/value rows.

### 4.3 Dynamic job-order builder

**`job_order_templates`** — `id`, `instrument_service_id` FK **U** (1:1 with instrument), `title?`, timestamps. One template per instrument.

**`job_order_fields`**
| column | type | notes |
|---|---|---|
| id | BIGINT U | PK |
| template_id | BIGINT U | FK → job_order_templates |
| label | VARCHAR(200) | |
| field_type | ENUM('short_text','long_text','number','dropdown','date','checkbox','email','phone','image_upload','file_upload') | |
| is_required | TINYINT(1) | default 0 |
| display_order | INT | default 0 |
| timestamps | | |

**`job_order_field_options`** (only for `dropdown` fields) — `id`, `field_id` FK, `option_label` VARCHAR(150), `option_value?`, `display_order`. IX (field_id, display_order).

### 4.4 Applications (central)

**`applications`** (soft delete)
| column | type | notes |
|---|---|---|
| id | BIGINT U | PK |
| application_code | VARCHAR(20) | U — `APP-YYYY-NNNNNN` |
| student_id | BIGINT U | FK → students, IX |
| instrument_service_id | BIGINT U | FK → instrument_services, IX |
| charge_amount | DECIMAL(10,2) | **frozen** system-calculated charge at submission |
| status | ENUM('Pending','Completed') | default 'Pending', IX |
| admin_remarks | TEXT | ? |
| applied_at | DATETIME | application date |
| completed_at | DATETIME | ? set when status → Completed |
| created_at, updated_at, deleted_at | | |

**`student_job_order_responses`** — one row per answered field (fully normalized).
| column | type | notes |
|---|---|---|
| id | BIGINT U | PK |
| application_id | BIGINT U | FK → applications, IX |
| field_id | BIGINT U | FK → job_order_fields |
| response_value | TEXT | ? text/number/date/checkbox/email/phone/dropdown selection |
| file_path | VARCHAR(255) | ? for image_upload / file_upload |
| — | | U (application_id, field_id) |

**`payments`** (soft delete; effectively never deleted)
| column | type | notes |
|---|---|---|
| id | BIGINT U | PK |
| application_id | BIGINT U | FK → applications, **U** (1:1) |
| amount | DECIMAL(10,2) | student-declared amount paid |
| payment_date | DATE | |
| utr_number | VARCHAR(50) | U |
| receipt_path | VARCHAR(255) | ? uploaded receipt |
| verification_status | ENUM('Pending Verification','Verified','Rejected') | default 'Pending Verification', IX |
| remarks | TEXT | ? admin note |
| verified_by | BIGINT U | FK → admins ?, set on verify |
| verified_at | DATETIME | ? |
| created_at, updated_at, deleted_at | | |

**`application_documents`** — generated PDFs + result file.
| column | type | notes |
|---|---|---|
| id | BIGINT U | PK |
| application_id | BIGINT U | FK → applications, IX |
| doc_type | ENUM('job_order_pdf','payment_summary_pdf','result_file') | |
| file_path | VARCHAR(255) | under `storage/applications/APP-YYYY-NNNNNN/` |
| original_name, mime_type? | VARCHAR | ? |
| file_size | INT U | ? |
| generated_at | DATETIME | |
| — | | U (application_id, doc_type) — one of each type per application |

### 4.5 People

**`people`** (soft delete) — `id`, `name`, `designation`, `category` ENUM('Head','Technical Staff','Office Staff','Instrument Operators'), `email?`, `office_phone?`, `photo_path?`, `display_order`, timestamps, `deleted_at`. IX (category).

**`person_head_details`** (1:1, Head only) — `person_id` PK/FK, `office_address?`, `website?`.

**`person_operator_details`** (1:1, Operator only) — `person_id` PK/FK, `instrument_service_id` FK → instrument_services. An instrument thus has many operators; each operator links to one instrument (per the field spec's single "Linked Instrument Service ID").

### 4.6 Content (hard delete)

**`announcements`** — `id`, `title`, `description` TEXT, `publication_date` DATE, `expiry_date` DATE (IX), `pdf_path?`, timestamps. Expired rows are filtered on read and purged by a scheduled cleanup (hard delete).

**`forms`** — `id`, `title`, `description?`, `upload_date` DATE, `pdf_path`, timestamps.

**`events`** — `id`, `title`, `description` TEXT, `image_path?`, `published_date` DATE, `event_date` DATE (IX), `location?`, `event_type?`, timestamps.

**`gallery`** — `id`, `title`, `image_path`, `description?` (one-line), `display_order`, timestamps.

### 4.7 Configuration

**`settings`** — `key` VARCHAR(100) PK, `value` TEXT, `updated_at`. Holds admin-editable site values (official IITG bank details, contact info) so no code change is needed.

---

## 5. Why each table exists (rationale)

- **institute_types / academic_categories / instrument_types** — remove repeated free-text strings, keep dropdowns admin-manageable, and let the admin add values without a developer.
- **students / admins** — the two roles; split because their fields, auth rules (no public admin registration), and lifecycles differ.
- **otp_verifications / password_resets / auth_sessions** — support OTP login, forgot-password, and JWT refresh/rotation for both roles without bloating the user tables.
- **instrument_services** — the single "instrument = service" entity holding code, type, price, availability, and the usage counter.
- **instrument_images / instrument_specifications** — one-to-many children so images and key/value specs are unlimited and ordered.
- **job_order_templates / job_order_fields / job_order_field_options** — the dynamic per-instrument form: a template per instrument, its ordered typed fields, and options for dropdowns. Fully data-driven.
- **applications** — the central record tying student, instrument, frozen charge, status, remarks, and dates together; a new row per request.
- **student_job_order_responses** — normalized answers, one row per field, with a `file_path` for upload-type fields.
- **payments** — offline payment capture with its own verification lifecycle, editable while pending, never deleted.
- **application_documents** — the once-generated Job Order PDF, Payment Summary PDF, and uploaded result, each stored in the application's folder.
- **people (+ head/operator detail tables)** — four fixed categories in the base table; category-specific attributes isolated in 1:1 extension tables to avoid null-heavy columns.
- **announcements / forms / events / gallery** — independent content modules, hard-deletable.
- **settings** — database-driven configuration.

---

## 6. Relationships (cardinality)

- `students (1) — (∞) applications`; `instrument_services (1) — (∞) applications`.
- `applications (1) — (1) payments`; `applications (1) — (∞) application_documents` (max one per `doc_type`).
- `applications (1) — (∞) student_job_order_responses (∞) — (1) job_order_fields`.
- `instrument_services (1) — (1) job_order_templates (1) — (∞) job_order_fields (1) — (∞) job_order_field_options`.
- `instrument_services (1) — (∞) instrument_images`, `(1) — (∞) instrument_specifications`.
- `instrument_services (1) — (∞) person_operator_details` (an instrument has many operators; each operator → one instrument).
- `people (1) — (0..1) person_head_details`, `people (1) — (0..1) person_operator_details`.
- Lookups: `institute_types/academic_categories (1) — (∞) students`; `instrument_types (1) — (∞) instrument_services`.
- `admins (1) — (∞) payments` via `verified_by`.
- Auth tables reference `(user_type, user_id)` polymorphically (see §8).

**Referential actions (proposed):** child rows under an instrument (images, specs, template/fields/options) `ON DELETE CASCADE`; but because instruments/applications/payments are *soft*-deleted, cascades rarely fire in practice — soft delete is enforced at the application layer and via `deleted_at` filters. Hard-delete content tables have no dependents. `person_operator_details.instrument_service_id` `ON DELETE RESTRICT` (can't drop an instrument still linked to an operator without reassigning).

---

## 7. Indexing & search readiness

- **Unique keys:** `students.email`, `admins.email`, `instrument_services.code`, `applications.application_code`, `payments.utr_number`, `payments.application_id`, `job_order_templates.instrument_service_id`, `student_job_order_responses (application_id, field_id)`, `application_documents (application_id, doc_type)`.
- **Search indexes** (admin search per the spec):
  - Applications → `application_code`, `student_id`, `instrument_service_id`, `status` (+ join to `students.full_name`).
  - People → `name`, `designation`, `category`.
  - Forms / Events / Announcements / Gallery → `title` (B-tree for prefix search; optional `FULLTEXT` if you want ranked search — flag for approval).
- **Composite/order indexes:** `(instrument_service_id, display_order)` on images & specs; `(template_id, display_order)` on fields; `(field_id, display_order)` on options; `announcements.expiry_date`; `events.event_date`.

---

## 8. Redundancy & normalization review

1. **Polymorphic auth tables (`user_type,user_id`)** — deliberately *not* FK-constrained because they reference two parent tables. Trade-off accepted for a clean single OTP/reset/session mechanism; integrity enforced in code. Alternative (separate `student_otps`/`admin_otps`) rejected as duplicative.
2. **`applications.charge_amount` vs `payments.amount`** — *not* redundant. `charge_amount` is the system-calculated due, frozen from `instrument_services.price` at submission (protects history if the price later changes). `payments.amount` is what the student declares they paid; the admin verifies one against the other. Both are required.
3. **Instrument price stored once** on `instrument_services.price`; only ever copied to `applications.charge_amount` as an intentional historical freeze — no other duplication.
4. **People extension tables** — chosen over nullable category-specific columns to keep `people` free of columns that apply to only one category (3NF-friendly). If you prefer fewer tables, these three can collapse into `people` with nullable `office_address`, `website`, `linked_instrument_service_id` — **your call**.
5. **Operator → instrument is one-to-many** (single FK), matching the field spec. If operators may manage several instruments, we'd swap `person_operator_details` for a many-to-many `instrument_operators` join — **flag for approval**.
6. **Single-file attributes as `*_path` columns** (people photo, gallery/event image, form/announcement/receipt PDF) rather than a global polymorphic `files` table — avoids polymorphic FKs and keeps 1:1 files with their owner. Multi-file cases correctly use child tables.
7. **Lookups vs ENUMs** — stable, code-driven sets (availability, statuses, field types, doc types, person category) are ENUMs; admin-growable sets (institute type, academic category, instrument type) are lookup tables. No value strings are repeated across rows.
8. **No storage of derived/aggregate data** except `usage_counter` (an intentional denormalized counter for cheap Popular-Instruments reads, incremented on application submission).

---

## 9. Open questions before Step 9 (SQL generation)

Please confirm or correct:

1. **Operator ↔ instrument:** keep one-to-many (single FK, per the field spec), or switch to many-to-many?
2. **People extension tables** (Head/Operator) vs nullable columns on `people` — which do you prefer?
3. **Title search:** plain index (LIKE prefix) is fine, or do you want `FULLTEXT` on titles?
4. **Charge freeze:** confirm `applications.charge_amount` (frozen instrument price at submission) is wanted alongside `payments.amount`.
5. **`settings` table** for admin-editable bank/contact details — keep it, or hardcode those values?

Once you approve (with any changes to the above), I'll generate the complete, production-ready MySQL SQL file — all tables, keys, FKs, indexes, ENUMs, constraints, and seed data for the lookups — in Step 9.

---

# Phase 4 — Post-Implementation Revisions (authoritative; supersedes older text above)

- **Branding:** "Central Instruments Facility" (CIF). External-user portal only — IIT Guwahati members use a separate internal portal.
- **Institute types:** Educational Institute of North-East; Educational Institute Outside North-East; Government Institution; Private Industry.
- **People terminology:** the `people.category` values are Head / Technical Staff / Office Staff / **Instrument Operators**. People records store only person info (no Linked Instrument / Display Order in the People module).
- **Technical Staff assignment:** each instrument is assigned one **Technical Staff** member via `instrument_services.incharge_person_id` (one staff -> many instruments). Sent on instrument create/update as `technicalStaffId`; instrument detail returns `technicalStaff` (single object). Populate the picker from `GET /people?category=Technical Staff`.
- **Student login is single-step:** `POST /auth/student/login` (email + password) returns JWTs directly; `/auth/student/verify-login-otp` is removed. OTP is used only for registration.
- **No admin payment verification:** `PATCH /admin/applications/:id/payment` and the verify/reject workflow are removed. Payment details are stored exactly as submitted.
- **Automatic emails:** on submission the backend generates the Job Order & Payment Summary PDFs and emails the assigned Technical Staff ("New Instrument Application Received") with both attached; on result upload the student is emailed ("Your Experiment Result Has Been Uploaded") with the result attached.
