-- =============================================================================
-- CIF Management Portal — Phase 3 Final MySQL Schema
-- Central Instruments Facility, IIT Guwahati
--
-- Engine : MySQL 8.x / InnoDB
-- Charset: utf8mb4 (utf8mb4_unicode_ci)
--
-- Decisions locked in Phase 3:
--   1. Operator -> Instrument is one-to-many via people.linked_instrument_service_id
--   2. Single `people` table with nullable Head/Operator fields (no extension tables)
--   3. Normal indexed LIKE search (no FULLTEXT)
--   4. applications.charge_amount frozen at submission; payments stored separately
--   5. `settings` table for editable institute-wide configuration
--
-- Delete policy:
--   Soft delete (deleted_at): students, admins, instrument_services, applications, payments
--   Hard delete            : gallery, events, forms, announcements
-- =============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET FOREIGN_KEY_CHECKS = 0;

-- Drop in reverse-dependency order for clean re-runs -------------------------
DROP TABLE IF EXISTS application_documents;
DROP TABLE IF EXISTS student_job_order_responses;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS job_order_field_options;
DROP TABLE IF EXISTS job_order_fields;
DROP TABLE IF EXISTS job_order_templates;
DROP TABLE IF EXISTS instrument_specifications;
DROP TABLE IF EXISTS instrument_service_prices;
DROP TABLE IF EXISTS instrument_images;
DROP TABLE IF EXISTS instrument_services;
DROP TABLE IF EXISTS people;
DROP TABLE IF EXISTS gallery;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS forms;
DROP TABLE IF EXISTS announcements;
DROP TABLE IF EXISTS auth_sessions;
DROP TABLE IF EXISTS password_resets;
DROP TABLE IF EXISTS otp_verifications;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS instrument_types;
DROP TABLE IF EXISTS academic_categories;
DROP TABLE IF EXISTS institute_types;
DROP TABLE IF EXISTS settings;

SET FOREIGN_KEY_CHECKS = 1;

-- =============================================================================
-- 1. LOOKUP TABLES (admin-extendable; avoid repeated free-text strings)
-- =============================================================================

CREATE TABLE institute_types (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_institute_types_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE academic_categories (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_academic_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE instrument_types (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_instrument_types_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 2. USERS
-- =============================================================================

CREATE TABLE students (
  id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name             VARCHAR(150) NOT NULL,
  email                 VARCHAR(190) NOT NULL,
  institute             VARCHAR(200) NOT NULL,
  institute_type_id     BIGINT UNSIGNED NOT NULL,
  department            VARCHAR(150) DEFAULT NULL,
  academic_category_id  BIGINT UNSIGNED NOT NULL,
  phone                 VARCHAR(20) NOT NULL,
  password_hash         VARCHAR(255) NOT NULL,          -- bcrypt
  email_verified_at     TIMESTAMP NULL DEFAULT NULL,
  created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at            TIMESTAMP NULL DEFAULT NULL,     -- soft delete
  PRIMARY KEY (id),
  UNIQUE KEY uq_students_email (email),
  KEY idx_students_institute_type (institute_type_id),
  KEY idx_students_academic_category (academic_category_id),
  KEY idx_students_full_name (full_name),
  KEY idx_students_deleted_at (deleted_at),
  CONSTRAINT fk_students_institute_type FOREIGN KEY (institute_type_id)
      REFERENCES institute_types (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_students_academic_category FOREIGN KEY (academic_category_id)
      REFERENCES academic_categories (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE admins (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name           VARCHAR(150) NOT NULL,
  email          VARCHAR(190) NOT NULL,                 -- IITG email
  phone          VARCHAR(20) DEFAULT NULL,
  password_hash  VARCHAR(255) NOT NULL,                 -- bcrypt
  is_active      TINYINT(1) NOT NULL DEFAULT 1,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at     TIMESTAMP NULL DEFAULT NULL,           -- soft delete
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_email (email),
  KEY idx_admins_deleted_at (deleted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 3. AUTH SUPPORT (OTP / password reset / JWT refresh) — polymorphic by role
--    user_id is intentionally NOT FK-constrained (references two parent tables);
--    integrity enforced in the application layer.
-- =============================================================================

CREATE TABLE otp_verifications (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_type   ENUM('student','admin') NOT NULL,
  user_id     BIGINT UNSIGNED NOT NULL,
  purpose     ENUM('login','register','password_reset') NOT NULL,
  code_hash   VARCHAR(255) NOT NULL,                    -- OTP stored hashed
  expires_at  DATETIME NOT NULL,
  consumed_at DATETIME NULL DEFAULT NULL,
  attempts    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_otp_user (user_type, user_id),
  KEY idx_otp_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE password_resets (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_type   ENUM('student','admin') NOT NULL,
  user_id     BIGINT UNSIGNED NOT NULL,
  token_hash  VARCHAR(255) NOT NULL,
  expires_at  DATETIME NOT NULL,
  consumed_at DATETIME NULL DEFAULT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pwreset_user (user_type, user_id),
  KEY idx_pwreset_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE auth_sessions (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_type           ENUM('student','admin') NOT NULL,
  user_id             BIGINT UNSIGNED NOT NULL,
  refresh_token_hash  VARCHAR(255) NOT NULL,
  user_agent          VARCHAR(255) DEFAULT NULL,
  ip_address          VARCHAR(45) DEFAULT NULL,
  expires_at          DATETIME NOT NULL,
  revoked_at          DATETIME NULL DEFAULT NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sessions_token (refresh_token_hash),
  KEY idx_sessions_user (user_type, user_id),
  KEY idx_sessions_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 4. INSTRUMENT SERVICES (instrument == bookable service; no separate services)
-- =============================================================================

CREATE TABLE instrument_services (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code           VARCHAR(50) NOT NULL,                  -- e.g. FESEM-IMG
  name           VARCHAR(200) NOT NULL,                 -- e.g. FESEM Imaging
  type_id        BIGINT UNSIGNED NOT NULL,
  description    TEXT DEFAULT NULL,
  availability   ENUM('Available','Under Maintenance','Unavailable',
                        'Temporarily Unavailable','Permanently Unavailable')
                   NOT NULL DEFAULT 'Available',
  unavailable_reason      TEXT DEFAULT NULL,
  downtime_days           INT DEFAULT NULL,
  restoration_date        DATE DEFAULT NULL,           -- estimated resolution date (admin-picked)
  hold_boundary_days      INT DEFAULT NULL,            -- configurable On Hold vs Unable-to-Process boundary
  availability_remarks     TEXT DEFAULT NULL,
  usage_counter  INT UNSIGNED NOT NULL DEFAULT 0,       -- drives Popular Instruments
  incharge_person_id BIGINT UNSIGNED DEFAULT NULL,       -- assigned Technical Staff (people.id)
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at     TIMESTAMP NULL DEFAULT NULL,           -- soft delete
  PRIMARY KEY (id),
  UNIQUE KEY uq_instrument_code (code),
  KEY idx_instrument_type (type_id),
  KEY idx_instrument_availability (availability),
  KEY idx_instrument_name (name),
  KEY idx_instrument_usage (usage_counter),
  KEY idx_instrument_incharge (incharge_person_id),
  KEY idx_instrument_deleted_at (deleted_at),
  CONSTRAINT fk_instrument_type FOREIGN KEY (type_id)
      REFERENCES instrument_types (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE instrument_images (
  id                     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  instrument_service_id  BIGINT UNSIGNED NOT NULL,
  image_path             VARCHAR(255) NOT NULL,
  display_order          INT NOT NULL DEFAULT 0,
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_images_instrument (instrument_service_id, display_order),
  CONSTRAINT fk_images_instrument FOREIGN KEY (instrument_service_id)
      REFERENCES instrument_services (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE instrument_specifications (
  id                     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  instrument_service_id  BIGINT UNSIGNED NOT NULL,
  spec_key               VARCHAR(150) NOT NULL,
  spec_value             VARCHAR(255) NOT NULL,
  display_order          INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_specs_instrument (instrument_service_id, display_order),
  CONSTRAINT fk_specs_instrument FOREIGN KEY (instrument_service_id)
      REFERENCES instrument_services (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Pricing per institute type (one price row per instrument x institute type).
CREATE TABLE instrument_service_prices (
  id                     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  instrument_service_id  BIGINT UNSIGNED NOT NULL,
  institute_type_id      BIGINT UNSIGNED NOT NULL,
  price                  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_price_instrument_type (instrument_service_id, institute_type_id),
  KEY idx_price_institute_type (institute_type_id),
  CONSTRAINT fk_price_instrument FOREIGN KEY (instrument_service_id)
      REFERENCES instrument_services (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_price_institute_type FOREIGN KEY (institute_type_id)
      REFERENCES institute_types (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 5. DYNAMIC JOB ORDER BUILDER (per instrument)
-- =============================================================================

CREATE TABLE job_order_templates (
  id                     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  instrument_service_id  BIGINT UNSIGNED NOT NULL,
  title                  VARCHAR(150) DEFAULT NULL,
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_template_instrument (instrument_service_id),  -- 1:1
  CONSTRAINT fk_template_instrument FOREIGN KEY (instrument_service_id)
      REFERENCES instrument_services (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE job_order_fields (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  template_id   BIGINT UNSIGNED NOT NULL,
  label         VARCHAR(200) NOT NULL,
  field_type    ENUM('short_text','long_text','number','dropdown','date',
                     'checkbox','email','phone','image_upload','file_upload') NOT NULL,
  is_required   TINYINT(1) NOT NULL DEFAULT 0,
  display_order INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_fields_template (template_id, display_order),
  CONSTRAINT fk_fields_template FOREIGN KEY (template_id)
      REFERENCES job_order_templates (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE job_order_field_options (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  field_id      BIGINT UNSIGNED NOT NULL,
  option_label  VARCHAR(150) NOT NULL,
  option_value  VARCHAR(150) DEFAULT NULL,
  display_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_options_field (field_id, display_order),
  CONSTRAINT fk_options_field FOREIGN KEY (field_id)
      REFERENCES job_order_fields (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 6. APPLICATIONS (central) + responses + payment + generated documents
-- =============================================================================

CREATE TABLE applications (
  id                     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_code       VARCHAR(20) NOT NULL,          -- APP-YYYY-NNNNNN (app-generated)
  student_id             BIGINT UNSIGNED NOT NULL,
  instrument_service_id  BIGINT UNSIGNED NOT NULL,
  charge_amount          DECIMAL(10,2) NOT NULL,        -- frozen instrument price at submission
  -- Three INDEPENDENT lifecycles (never overloaded into one column).
  app_status             ENUM('Submitted','Sample Received','Testing Started',
                              'Testing Completed','Results Ready','Completed',
                              'On Hold','Unable to Process')
                              NOT NULL DEFAULT 'Submitted',
  payment_status         ENUM('Not Requested','Pending','Completed')
                              NOT NULL DEFAULT 'Not Requested',
  result_status          ENUM('Not Uploaded','Uploaded','Locked','Available')
                              NOT NULL DEFAULT 'Not Uploaded',
  previous_status        VARCHAR(40) DEFAULT NULL,          -- last app_status before the current one
  status_reason          TEXT DEFAULT NULL,                 -- reason for On Hold / Unable to Process / transitions
  status_updated_at      DATETIME NULL DEFAULT NULL,
  result_folder_ref      VARCHAR(255) DEFAULT NULL,         -- Google Drive folder id / secure reference
  result_drive_link      VARCHAR(500) DEFAULT NULL,         -- Google Drive result link (hidden until payment completed)
  admin_remarks          TEXT DEFAULT NULL,
  applied_at             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at           DATETIME NULL DEFAULT NULL,
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at             TIMESTAMP NULL DEFAULT NULL,    -- soft delete
  PRIMARY KEY (id),
  UNIQUE KEY uq_application_code (application_code),
  KEY idx_app_student (student_id),
  KEY idx_app_instrument (instrument_service_id),
  KEY idx_app_status (app_status),
  KEY idx_app_payment (payment_status),
  KEY idx_app_result (result_status),
  KEY idx_app_deleted_at (deleted_at),
  CONSTRAINT fk_app_student FOREIGN KEY (student_id)
      REFERENCES students (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_app_instrument FOREIGN KEY (instrument_service_id)
      REFERENCES instrument_services (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One row per answered job-order field. field_label/field_type are snapshotted at
-- submission so historical applications render even if the template is later edited.
CREATE TABLE student_job_order_responses (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id  BIGINT UNSIGNED NOT NULL,
  field_id        BIGINT UNSIGNED NULL DEFAULT NULL,    -- reference (SET NULL if field removed)
  field_label     VARCHAR(200) NOT NULL,                -- snapshot
  field_type      ENUM('short_text','long_text','number','dropdown','date',
                       'checkbox','email','phone','image_upload','file_upload') NOT NULL, -- snapshot
  response_value  TEXT DEFAULT NULL,                    -- text/number/date/checkbox/email/phone/dropdown
  file_path       VARCHAR(255) DEFAULT NULL,            -- image_upload / file_upload
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_response_app_field (application_id, field_id),
  KEY idx_response_app (application_id),
  CONSTRAINT fk_response_app FOREIGN KEY (application_id)
      REFERENCES applications (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_response_field FOREIGN KEY (field_id)
      REFERENCES job_order_fields (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payments (
  id                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id       BIGINT UNSIGNED NOT NULL,
  amount               DECIMAL(10,2) NOT NULL,          -- student-declared amount paid
  payment_date         DATE NOT NULL,
  utr_number           VARCHAR(50) NOT NULL,
  receipt_path         VARCHAR(255) DEFAULT NULL,       -- uploaded receipt (pdf/jpg/jpeg/png; allow-list enforced at upload)
  remarks              TEXT DEFAULT NULL,               -- admin note
  created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at           TIMESTAMP NULL DEFAULT NULL,     -- soft delete (payments are never removed)
  PRIMARY KEY (id),
  UNIQUE KEY uq_payment_application (application_id),    -- 1:1
  UNIQUE KEY uq_payment_utr (utr_number),
  CONSTRAINT fk_payment_application FOREIGN KEY (application_id)
      REFERENCES applications (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Generated PDFs (once) + uploaded result, one of each type per application.
CREATE TABLE application_documents (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id  BIGINT UNSIGNED NOT NULL,
  doc_type        ENUM('job_order_pdf','payment_summary_pdf','result_file') NOT NULL,
  file_path       VARCHAR(255) NOT NULL,                -- storage/applications/APP-YYYY-NNNNNN/...
  original_name   VARCHAR(255) DEFAULT NULL,
  mime_type       VARCHAR(100) DEFAULT NULL,
  file_size       INT UNSIGNED DEFAULT NULL,
  generated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_doc_app_type (application_id, doc_type),
  CONSTRAINT fk_doc_application FOREIGN KEY (application_id)
      REFERENCES applications (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 7. PEOPLE (single table; nullable Head/Operator fields)
-- =============================================================================

CREATE TABLE people (
  id                          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name                        VARCHAR(150) NOT NULL,
  designation                 VARCHAR(150) NOT NULL,
  category                    ENUM('Head','Technical Staff','Office Staff','Instrument Operators') NOT NULL,
  email                       VARCHAR(190) DEFAULT NULL,
  office_phone                VARCHAR(20) DEFAULT NULL,
  photo_path                  VARCHAR(255) DEFAULT NULL,
  office_address              VARCHAR(255) DEFAULT NULL,   -- Head only
  website                     VARCHAR(255) DEFAULT NULL,   -- Head only
  linked_instrument_service_id BIGINT UNSIGNED NULL DEFAULT NULL, -- Operator only
  display_order               INT NOT NULL DEFAULT 0,
  created_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at                  TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_people_category (category),
  KEY idx_people_name (name),
  KEY idx_people_designation (designation),
  KEY idx_people_instrument (linked_instrument_service_id),
  KEY idx_people_deleted_at (deleted_at),
  CONSTRAINT fk_people_instrument FOREIGN KEY (linked_instrument_service_id)
      REFERENCES instrument_services (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 8. CONTENT MODULES (hard delete)
-- =============================================================================

CREATE TABLE announcements (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title            VARCHAR(200) NOT NULL,
  description      TEXT NOT NULL,
  publication_date DATE NOT NULL,
  expiry_date      DATE NOT NULL,
  pdf_path         VARCHAR(255) DEFAULT NULL,            -- optional
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_ann_title (title),
  KEY idx_ann_expiry (expiry_date),
  KEY idx_ann_publication (publication_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE forms (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title        VARCHAR(200) NOT NULL,
  description  TEXT DEFAULT NULL,
  upload_date  DATE NOT NULL,
  pdf_path     VARCHAR(255) NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_forms_title (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE events (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title          VARCHAR(200) NOT NULL,
  description    TEXT NOT NULL,
  image_path     VARCHAR(255) DEFAULT NULL,
  published_date DATE NOT NULL,
  event_date     DATE NOT NULL,
  location       VARCHAR(200) DEFAULT NULL,
  event_type     VARCHAR(100) DEFAULT NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_events_title (title),
  KEY idx_events_event_date (event_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE gallery (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title         VARCHAR(200) NOT NULL,
  image_path    VARCHAR(255) NOT NULL,
  description   VARCHAR(255) DEFAULT NULL,               -- one-line
  display_order INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_gallery_title (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 9. SETTINGS (editable institute-wide configuration)
-- =============================================================================

CREATE TABLE settings (
  setting_key   VARCHAR(100) NOT NULL,
  setting_value TEXT DEFAULT NULL,
  description   VARCHAR(255) DEFAULT NULL,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 10. SEED DATA
-- =============================================================================

-- One Technical Staff -> many Instruments (assigned on the instrument side).
-- Full audit trail of every application status change (never deleted).
CREATE TABLE application_status_history (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id  BIGINT UNSIGNED NOT NULL,
  from_status     VARCHAR(40) DEFAULT NULL,
  to_status       VARCHAR(40) NOT NULL,
  reason          TEXT DEFAULT NULL,
  changed_by      BIGINT UNSIGNED DEFAULT NULL,      -- admin id, or NULL for automatic/system changes
  is_automatic    TINYINT(1) NOT NULL DEFAULT 0,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_ash_application (application_id),
  KEY idx_ash_to_status (to_status),
  CONSTRAINT fk_ash_application FOREIGN KEY (application_id)
      REFERENCES applications (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Phase 8: Anonymous suggestions + application remarks
-- ============================================================================

-- Anonymous feedback. student_id is kept ONLY for abuse prevention/moderation
-- and is NEVER exposed through any admin API or UI.
CREATE TABLE suggestions (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id   BIGINT UNSIGNED DEFAULT NULL,       -- hidden moderation ref; never shown to admins
  title        VARCHAR(150) DEFAULT NULL,
  body         TEXT NOT NULL,
  status       ENUM('Unread','Read','Resolved') NOT NULL DEFAULT 'Unread',
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_suggestions_status (status),
  KEY idx_suggestions_created (created_at),
  CONSTRAINT fk_suggestions_student FOREIGN KEY (student_id)
      REFERENCES students (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Application-centric remarks (admin -> applicant). Email only notifies; content
-- stays in the portal. Archived (not deleted) after completion for audit.
CREATE TABLE application_remarks (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id  BIGINT UNSIGNED NOT NULL,
  admin_id        BIGINT UNSIGNED DEFAULT NULL,
  body            TEXT NOT NULL,
  read_at         DATETIME NULL DEFAULT NULL,        -- when the applicant first read it
  archived        TINYINT(1) NOT NULL DEFAULT 0,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_remarks_application (application_id),
  KEY idx_remarks_unread (application_id, read_at),
  CONSTRAINT fk_remarks_application FOREIGN KEY (application_id)
      REFERENCES applications (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_remarks_admin FOREIGN KEY (admin_id)
      REFERENCES admins (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE instrument_services
  ADD CONSTRAINT fk_instrument_incharge FOREIGN KEY (incharge_person_id)
  REFERENCES people (id) ON DELETE SET NULL;

-- ============================================================================
-- OPTIONAL CONFIGURABLE PRICING (Charge Categories)
-- An instrument uses EITHER its base price (instrument_service_prices) OR a set
-- of charge categories. Instruments with no charge_categories behave exactly as
-- before (full backward compatibility).
-- ============================================================================

CREATE TABLE charge_categories (
  id                     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  instrument_service_id  BIGINT UNSIGNED NOT NULL,
  name                   VARCHAR(150) NOT NULL,
  selection_type         ENUM('single','multiple') NOT NULL DEFAULT 'single',
  is_required            TINYINT(1) NOT NULL DEFAULT 1,
  display_order          INT NOT NULL DEFAULT 0,
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_category_name (instrument_service_id, name),
  KEY idx_category_instrument (instrument_service_id),
  CONSTRAINT fk_category_instrument FOREIGN KEY (instrument_service_id)
      REFERENCES instrument_services (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE charge_options (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  charge_category_id  BIGINT UNSIGNED NOT NULL,
  name                VARCHAR(150) NOT NULL,
  display_order       INT NOT NULL DEFAULT 0,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_option_name (charge_category_id, name),
  KEY idx_option_category (charge_category_id),
  CONSTRAINT fk_option_category FOREIGN KEY (charge_category_id)
      REFERENCES charge_categories (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE charge_option_prices (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  charge_option_id  BIGINT UNSIGNED NOT NULL,
  institute_type_id BIGINT UNSIGNED NOT NULL,
  price             DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_option_institute (charge_option_id, institute_type_id),
  KEY idx_optprice_institute (institute_type_id),
  CONSTRAINT fk_optprice_option FOREIGN KEY (charge_option_id)
      REFERENCES charge_options (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_optprice_institute FOREIGN KEY (institute_type_id)
      REFERENCES institute_types (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Historical snapshot of the charge options chosen for an application. Names and
-- prices are copied so later edits to categories never change past applications.
CREATE TABLE application_charge_selections (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id      BIGINT UNSIGNED NOT NULL,
  charge_category_id  BIGINT UNSIGNED DEFAULT NULL,
  charge_option_id    BIGINT UNSIGNED DEFAULT NULL,
  category_name       VARCHAR(150) NOT NULL,
  option_name         VARCHAR(150) NOT NULL,
  unit_price          DECIMAL(10,2) NOT NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_acs_application (application_id),
  CONSTRAINT fk_acs_application FOREIGN KEY (application_id)
      REFERENCES applications (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_acs_category FOREIGN KEY (charge_category_id)
      REFERENCES charge_categories (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_acs_option FOREIGN KEY (charge_option_id)
      REFERENCES charge_options (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


INSERT INTO institute_types (name) VALUES
  ('Educational Institute of North-East'),
  ('Educational Institute Outside North-East'),
  ('Government Institution'),
  ('Private Industry');

INSERT INTO academic_categories (name) VALUES
  ('BTech'), ('MTech'), ('MSc'), ('PhD'),
  ('Post-Doctoral'), ('Faculty'), ('Project Staff'), ('Industry Personnel');

INSERT INTO instrument_types (name) VALUES
  ('Microscopy'), ('Spectroscopy'), ('X-ray Diffraction'),
  ('Mass Spectrometry'), ('Thermal Analysis'), ('Chromatography'),
  ('Surface Analysis');

INSERT INTO settings (setting_key, setting_value, description) VALUES
  ('bank_account_name',   'Registrar, IIT Guwahati (CIF)', 'Payee name shown on payment page'),
  ('bank_account_number', '0000123456789012',               'Official account number'),
  ('bank_name_branch',    'State Bank of India, IIT Guwahati Branch', 'Bank & branch'),
  ('bank_ifsc',           'SBIN0002053',                    'IFSC code'),
  ('bank_account_type',   'Current Account',                'Account type'),
  ('bank_swift',          'SBININBB474',                    'SWIFT code'),
  ('contact_email',       'cifoffice@iitg.ac.in',           'Public contact email'),
  ('contact_phone',       '+91 361 258 2249',               'Public contact phone'),
  ('contact_address',     'Central Instruments Facility, IIT Guwahati, Guwahati, Assam - 781039, India', 'Public address'),
  ('footer_text',         '© Central Instruments Facility, IIT Guwahati. All Rights Reserved.', 'Footer content');

-- Seed admin — create after generating a real bcrypt hash for your password.
-- Generate one, e.g.:
--   Node:  node -e "console.log(require('bcrypt').hashSync('YourStrongPassword', 12))"
--   PHP :  php -r "echo password_hash('YourStrongPassword', PASSWORD_BCRYPT);"
-- Then uncomment and paste the hash below:
--
-- INSERT INTO admins (name, email, phone, password_hash) VALUES
--   ('CIF Administrator', 'cifadmin@iitg.ac.in', '+91 361 258 2249',
--    '<paste-bcrypt-hash-here>');

-- =============================================================================
-- 11. OPTIONAL: auto-purge expired announcements (hard delete)
--     Requires the event scheduler: SET GLOBAL event_scheduler = ON;
--     The application should also filter announcements by expiry_date on read.
-- =============================================================================
-- DELIMITER $$
-- CREATE EVENT IF NOT EXISTS ev_purge_expired_announcements
--   ON SCHEDULE EVERY 1 DAY
--   DO
--   BEGIN
--     DELETE FROM announcements WHERE expiry_date < CURDATE();
--   END $$
-- DELIMITER ;

-- =============================================================================
-- End of schema
-- =============================================================================
