-- Q-3: admin payment verification.
-- A declared payment starts Pending and must be verified by an admin before the
-- result is unlocked. Rejection preserves the submitted information.
ALTER TABLE payments
  ADD COLUMN status ENUM('Pending','Verified','Rejected') NOT NULL DEFAULT 'Pending' AFTER amount,
  ADD COLUMN verified_by BIGINT UNSIGNED DEFAULT NULL AFTER remarks,
  ADD COLUMN verified_at DATETIME DEFAULT NULL AFTER verified_by,
  ADD COLUMN rejection_reason TEXT DEFAULT NULL AFTER verified_at,
  ADD KEY idx_payment_status (status),
  ADD CONSTRAINT fk_payment_verified_by FOREIGN KEY (verified_by)
      REFERENCES admins (id) ON DELETE SET NULL ON UPDATE CASCADE;

-- Allow a coarse 'Rejected' state on the application's payment lifecycle so
-- dashboards and the student UI can distinguish it from a fresh Pending.
ALTER TABLE applications
  MODIFY COLUMN payment_status ENUM('Not Requested','Pending','Completed','Rejected')
    NOT NULL DEFAULT 'Not Requested';
