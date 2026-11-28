import { downloadFile } from './_client'

// Authenticated, ownership-checked document downloads (never /files/applications).
// docType ∈ job_order_pdf | payment_summary_pdf | result_file | payment_receipt | response_<id>
export const documentService = {
  studentDownload: (applicationId, docType, filename) =>
    downloadFile(`/applications/${applicationId}/documents/${docType}/download`, filename),
  adminDownload: (applicationId, docType, filename) =>
    downloadFile(`/admin/applications/${applicationId}/documents/${docType}/download`, filename),
}
