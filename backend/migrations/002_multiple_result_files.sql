-- Q-7: support multiple result files per application WITHOUT encoding the index
-- into doc_type. All result files keep doc_type = 'result_file'; the per-type
-- singletons (job_order_pdf, payment_summary_pdf) stay unique via a generated
-- key that is NULL for result files (MySQL allows many NULLs in a UNIQUE index).

-- Add a replacement index first so the FK on application_id still has a
-- supporting index when the old unique key is dropped.
ALTER TABLE application_documents
  ADD KEY idx_doc_app_type (application_id, doc_type);

ALTER TABLE application_documents
  DROP INDEX uq_doc_app_type;

ALTER TABLE application_documents
  ADD COLUMN singleton_key VARCHAR(40)
    GENERATED ALWAYS AS (
      CASE WHEN doc_type IN ('job_order_pdf','payment_summary_pdf') THEN doc_type ELSE NULL END
    ) STORED AFTER doc_type;

ALTER TABLE application_documents
  ADD UNIQUE KEY uq_doc_singleton (application_id, singleton_key);
