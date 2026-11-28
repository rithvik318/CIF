import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Eye, Upload, Search, FileText, Download } from 'lucide-react'
import { AdminPageHeader } from '@/components/dashboard/AdminWidgets'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { Field, Textarea } from '@/components/forms/Input'
import { adminService, documentService } from '@/services'
import { downloadFile } from '@/services/_client'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import { formatINR, formatDate, statusStyles, paymentStatusStyles, resultStatusStyles } from '@/utils/format'
import RemarksPanel from '@/components/common/RemarksPanel'

const WORKFLOW = [
  'Submitted', 'Sample Received', 'Testing Started', 'Testing Completed',
  'On Hold', 'Unable to Process',
]
const statuses = ['All', 'Submitted', 'Results Ready', 'On Hold', 'Unable to Process', 'Completed']

export default function AdminApplications() {
  const { data, loading, error, refetch } = useApi(() => adminService.listApplications({ limit: 100 }), [])
  const rows = data?.items ?? []

  const [searchParams] = useSearchParams()
  const [filter, setFilter] = useState(searchParams.get('status') || 'All')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [remarks, setRemarks] = useState('')
  const [busy, setBusy] = useState('')
  const [driveLink, setDriveLink] = useState('')
  const [resultFiles, setResultFiles] = useState([])

  // Drill-down from Analytics: pre-filter by instrument id via the search box.
  useEffect(() => {
    const instId = searchParams.get('instrument')
    if (instId && rows.length) {
      const match = rows.find((a) => String(a.instrument?.id) === String(instId))
      if (match?.instrument?.name) setQuery(match.instrument.name)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows])

  const paymentFilter = searchParams.get('paymentStatus')
  const visible = rows.filter((a) => {
    const matchesStatus = filter === 'All' || a.status === filter
    const matchesPayment = !paymentFilter || a.paymentStatus === paymentFilter
    const q = query.trim().toLowerCase()
    const matchesQuery =
      !q ||
      (a.applicationCode || '').toLowerCase().includes(q) ||
      (a.student?.name || '').toLowerCase().includes(q) ||
      (a.instrument?.name || '').toLowerCase().includes(q) ||
      (a.status || '').toLowerCase().includes(q)
    return matchesStatus && matchesPayment && matchesQuery
  })

  const openApp = async (a) => {
    setDetailLoading(true)
    setSelected({ id: a.id, applicationCode: a.applicationCode, student: a.student, instrument: a.instrument })
    try {
      const detail = await adminService.getApplication(a.id)
      setSelected(detail)
      setRemarks(detail.adminRemarks || '')
    } catch (err) {
      alert(err.message || 'Could not load application.')
      setSelected(null)
    } finally {
      setDetailLoading(false)
    }
  }

  const reload = async () => {
    const detail = await adminService.getApplication(selected.id)
    setSelected(detail)
    await refetch()
  }

  const changeStatus = async (status) => {
    setBusy('status')
    try {
      await adminService.updateStatus(selected.id, { status })
      await reload()
    } catch (err) {
      alert(err.message || 'Could not update status.')
    } finally {
      setBusy('')
    }
  }


  const saveResults = async () => {
    const link = (driveLink || '').trim()
    const hasFiles = resultFiles && resultFiles.length > 0
    if (!link && !hasFiles) { alert('Provide a Google Drive link and/or select at least one document.'); return }
    if (link && !/^https?:\/\//i.test(link)) { alert('Please enter a valid Google Drive link (starting with http).'); return }
    setBusy('result')
    try {
      const fd = new FormData()
      if (link) fd.append('driveLink', link)
      if (hasFiles) for (const f of resultFiles) fd.append('result', f)
      await adminService.uploadResult(selected.id, fd)
      setDriveLink('')
      setResultFiles([])
      await reload()
    } catch (err) {
      alert(err.message || 'Could not save the results.')
    } finally {
      setBusy('')
    }
  }

  const saveRemarks = async () => {
    setBusy('remarks')
    try {
      await adminService.updateStatus(selected.id, { status: selected.status, adminRemarks: remarks })
      await reload()
    } catch (err) {
      alert(err.message || 'Could not save remarks.')
    } finally {
      setBusy('')
    }
  }

  const verifyPayment = async () => {
    setBusy('verify')
    try { await adminService.verifyPayment(selected.id); await reload() }
    catch (err) { alert(err.message || 'Could not verify payment.') }
    finally { setBusy('') }
  }
  const rejectPayment = async () => {
    const reason = window.prompt('Reason for rejecting this payment (the student will see this):')
    if (reason == null) return
    if (!reason.trim()) { alert('A rejection reason is required.'); return }
    setBusy('reject')
    try { await adminService.rejectPayment(selected.id, reason.trim()); await reload() }
    catch (err) { alert(err.message || 'Could not reject payment.') }
    finally { setBusy('') }
  }

  const dl = (docType, filename) => documentService.adminDownload(selected.id, docType, filename).catch(() => alert('Download failed.'))
  // Q-7: result documents are downloaded individually by id (authenticated).
  const dlResult = (d) => downloadFile(d.downloadUrl.replace(/^\/api\/v1/, ''), d.fileName || 'result').catch(() => alert('Download failed.'))

  return (
    <div>
      <AdminPageHeader title="Applications" subtitle="Review applications and upload results." />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by ID, student, instrument, status…"
            className="w-full rounded-lg border border-slate-200 py-2 pl-10 pr-3 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {statuses.map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                filter === s ? 'bg-iitblue text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingBlock label="Loading applications…" />
      ) : error ? (
        <ErrorBlock error={error} onRetry={refetch} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3 font-semibold">Application ID</th>
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Instrument</th>
                  <th className="px-5 py-3 font-semibold">Amount</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Applied</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-navy">{a.applicationCode}</td>
                    <td className="px-5 py-3.5 text-slate-600">{a.student?.name}</td>
                    <td className="px-5 py-3.5 text-slate-600">{a.instrument?.name}</td>
                    <td className="px-5 py-3.5 font-medium text-navy">{formatINR(a.chargeAmount)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col gap-1">
                        <Badge className={statusStyles[a.status]}>{a.status}</Badge>
                        <div className="flex flex-wrap gap-1">
                          {a.paymentStatus && a.paymentStatus !== 'Not Requested' && (
                            <Badge className={`text-[10px] ${paymentStatusStyles[a.paymentStatus] || ''}`}>Pay: {a.paymentStatus}</Badge>
                          )}
                          {a.resultStatus && a.resultStatus !== 'Not Uploaded' && (
                            <Badge className={`text-[10px] ${resultStatusStyles[a.resultStatus] || ''}`}>Result: {a.resultStatus}</Badge>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">{formatDate(a.appliedAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => openApp(a)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-iitblue hover:text-iitblue"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {visible.length === 0 && <p className="py-12 text-center text-sm text-slate-400">No applications found.</p>}
          </div>
        </div>
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? selected.applicationCode : ''}
        subtitle={selected ? `${selected.student?.name || ''} · ${selected.instrument?.name || ''}` : ''}
        size="lg"
        footer={<Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>}
      >
        {detailLoading || !selected?.status ? (
          <LoadingBlock label="Loading application…" />
        ) : (
          selected && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Meta label="Application Status" value={<Badge className={statusStyles[selected.status]}>{selected.status}</Badge>} />
                <Meta label="Payment Status" value={<Badge className={paymentStatusStyles[selected.paymentStatus] || ''}>{selected.paymentStatus || '—'}</Badge>} />
                <Meta label="Result Status" value={<Badge className={resultStatusStyles[selected.resultStatus] || ''}>{selected.resultStatus || '—'}</Badge>} />
                <Meta label="Charge" value={formatINR(selected.pricing?.chargeAmount)} />
              </div>
              {selected.statusReason && (
                <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-700">{selected.statusReason}</div>
              )}

              {/* Status control */}
              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-semibold text-navy">Application status</p>
                  <p className="text-xs text-slate-500">Advance through the workflow. Uploading the result link requests payment automatically.</p>
                </div>
                <select
                  value={WORKFLOW.includes(selected.status) ? selected.status : selected.status}
                  disabled={busy === 'status'}
                  onChange={(e) => changeStatus(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20"
                >
                  {(!WORKFLOW.includes(selected.status)) && <option>{selected.status}</option>}
                  {WORKFLOW.map((st) => <option key={st}>{st}</option>)}
                </select>
              </div>

              {/* Submitted Job Order */}
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-navy">Submitted Job Order</h4>
                  <button onClick={() => dl('job_order_pdf', `Job-Order-${selected.applicationCode}.pdf`)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-iitblue hover:text-iitblue">
                    <FileText className="h-3.5 w-3.5" /> Job Order PDF
                  </button>
                </div>
                <dl className="mt-3 divide-y divide-slate-100 text-sm">
                  {(selected.jobOrderResponses || []).map((r) => (
                    <div key={r.id} className="flex items-start justify-between gap-4 py-2">
                      <dt className="text-slate-500">{r.label}</dt>
                      <dd className="text-right font-medium text-navy">
                        {r.downloadUrl ? (
                          <button onClick={() => dl(`response_${r.id}`, `${r.label}`)} className="text-iitblue hover:underline">Download file</button>
                        ) : (
                          Array.isArray(r.value) ? r.value.join(', ') : r.value || '—'
                        )}
                      </dd>
                    </div>
                  ))}
                  {(selected.jobOrderResponses || []).length === 0 && <p className="py-2 text-slate-400">No job-order responses.</p>}
                </dl>
              </div>

              {/* Payment (stored as submitted by the student) */}
              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="font-semibold text-navy">Payment</h4>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                  <Meta label="Amount" value={formatINR(selected.payment?.amount)} />
                  <Meta label="UTR number" value={selected.payment?.utrNumber} />
                  <Meta label="Payment date" value={selected.payment?.paymentDate ? formatDate(selected.payment.paymentDate) : '—'} />
                </div>
                {selected.payment?.receiptDownloadUrl && (
                  <div className="mt-3">
                    <button onClick={() => dl('payment_receipt', `Receipt-${selected.applicationCode}`)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-iitblue hover:text-iitblue">
                      <FileText className="h-3.5 w-3.5" /> View receipt
                    </button>
                  </div>
                )}
                {/* Payment verification (Q-3): the admin must verify before results unlock. */}
                {selected.payment ? (
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-sm">
                        Payment status:{' '}
                        <span className={`font-semibold ${selected.payment.status === 'Verified' ? 'text-emerald-700' : selected.payment.status === 'Rejected' ? 'text-rose-600' : 'text-amber-700'}`}>
                          {selected.payment.status || selected.paymentStatus}
                        </span>
                      </span>
                      {selected.payment.status === 'Pending' && (
                        <div className="flex gap-2">
                          <button onClick={verifyPayment} disabled={busy === 'verify'} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
                            {busy === 'verify' ? 'Verifying…' : 'Verify payment'}
                          </button>
                          <button onClick={rejectPayment} disabled={busy === 'reject'} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60">
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                    {selected.payment.status === 'Pending' && (
                      <p className="mt-2 text-xs text-amber-600">Awaiting verification — results stay locked until you verify this payment.</p>
                    )}
                    {selected.payment.status === 'Rejected' && (
                      <p className="mt-2 text-xs text-rose-600">Rejected{selected.payment.rejectionReason ? `: ${selected.payment.rejectionReason}` : ''}. The student may resubmit.</p>
                    )}
                    {selected.payment.status === 'Verified' && (
                      <p className="mt-2 text-xs text-emerald-600">Verified{selected.payment.verifiedAt ? ` on ${formatDate(selected.payment.verifiedAt)}` : ''}; results unlocked.</p>
                    )}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-400">No payment submitted yet — the student submits it after results are uploaded; you then verify it.</p>
                )}
              </div>

              {/* Documents */}
              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="font-semibold text-navy">Documents</h4>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => dl('job_order_pdf', `Job-Order-${selected.applicationCode}.pdf`)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-iitblue hover:text-iitblue">
                    <FileText className="h-3.5 w-3.5" /> Job Order PDF
                  </button>
                  {(selected.result?.driveLink || selected.resultDriveLink) ? (
                    <a href={selected.result?.driveLink || selected.resultDriveLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3 py-2 text-xs font-semibold text-white hover:bg-iitblue-dark">
                      <Download className="h-3.5 w-3.5" /> Open Result Link
                    </a>
                  ) : null}
                  {/* Uploaded result documents — always visible to the admin. */}
                  {(selected.documents || [])
                    .filter((d) => d.docType === 'result_file')
                    .map((d) => (
                      <button key={d.id} onClick={() => dlResult(d)} className="inline-flex items-center gap-1.5 rounded-lg border border-iitblue px-3 py-2 text-xs font-semibold text-iitblue hover:bg-iitblue-light/40">
                        <FileText className="h-3.5 w-3.5" /> {d.fileName || 'Result document'}
                      </button>
                    ))}
                </div>
                </div>
              {/* Dedicated Result Upload section — present on every application. */}
              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="font-semibold text-navy">Result Upload</h4>
                {selected.resultStatus === 'Available' || selected.status === 'Completed' ? (
                  <div className="mt-2 text-sm text-slate-600">
                    Results are unlocked and available to the applicant.
                    {(selected.result?.driveLink || selected.resultDriveLink) && (
                      <a href={selected.result?.driveLink || selected.resultDriveLink} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1 text-iitblue underline">
                        Open link
                      </a>
                    )}
                  </div>
                ) : ['Uploaded', 'Locked'].includes(selected.resultStatus) || selected.status === 'Results Ready' ? (
                  <div className="mt-2">
                    <p className="text-sm text-slate-600">
                      Result uploaded. It stays hidden from the applicant until their payment is submitted and <b>verified</b> by an admin.
                    </p>
                    {(selected.result?.driveLink || selected.resultDriveLink) && (
                      <a href={selected.result?.driveLink || selected.resultDriveLink} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3 py-2 text-xs font-semibold text-white hover:bg-iitblue-dark">
                        <Download className="h-3.5 w-3.5" /> Open Result Link (admin)
                      </a>
                    )}
                    <div className="mt-3 border-t border-slate-100 pt-3 space-y-2">
                      <label className="block text-xs font-semibold text-slate-500">Add / Update Results (Google Drive link and/or documents)</label>
                      <input value={driveLink} onChange={(e) => setDriveLink(e.target.value)} placeholder="https://drive.google.com/… (optional)"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20" />
                      <input type="file" multiple onChange={(e) => setResultFiles(Array.from(e.target.files || []))}
                        className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-600" />
                      <button onClick={saveResults} disabled={busy === 'result'}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3 py-2 text-xs font-semibold text-white hover:bg-iitblue-dark disabled:opacity-60">
                        <Upload className="h-3.5 w-3.5" /> {busy === 'result' ? 'Saving…' : 'Save Results'}
                      </button>
                    </div>
                  </div>
                ) : ['On Hold', 'Unable to Process'].includes(selected.status) ? (
                  <p className="mt-2 text-sm text-amber-700">
                    This application is <b>{selected.status}</b> due to instrument maintenance. Results cannot be uploaded until it returns to the active workflow.
                  </p>
                ) : (
                  <div className="mt-2">
                    <p className="text-xs text-slate-500">
                      Add results using either or both options below. Saving stores them (hidden from the applicant), sets Payment to <b>Pending</b>, moves the application to <b>Results Ready</b>, and emails the applicant — automatically. Results unlock only after payment.
                    </p>
                    {['Submitted', 'Sample Received', 'Testing Started'].includes(selected.status) && (
                      <p className="mt-1 text-[11px] text-amber-600">Tip: mark the application <b>Testing Completed</b> first if testing is done — the applicant's timeline reflects this.</p>
                    )}
                    <div className="mt-3 space-y-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-500">Option 1 · Google Drive Result Link</label>
                        <input value={driveLink} onChange={(e) => setDriveLink(e.target.value)} placeholder="https://drive.google.com/… (optional)"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-iitblue focus:ring-2 focus:ring-iitblue/20" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-500">Option 2 · Upload Result Documents</label>
                        <input type="file" multiple onChange={(e) => setResultFiles(Array.from(e.target.files || []))}
                          className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-600" />
                        <p className="mt-1 text-[11px] text-slate-400">PDF, DOC/DOCX, XLS/XLSX, CSV, images, ZIP and other permitted files. You may select multiple.</p>
                        {resultFiles.length > 0 && <p className="mt-1 text-[11px] text-iitblue">{resultFiles.length} file(s) selected.</p>}
                      </div>
                      <button onClick={saveResults} disabled={busy === 'result'}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3 py-2 text-xs font-semibold text-white hover:bg-iitblue-dark disabled:opacity-60">
                        <Upload className="h-3.5 w-3.5" /> {busy === 'result' ? 'Saving…' : 'Save & Request Payment'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Admin remarks */}
              <div>
                <Field label="Admin remarks" htmlFor="remarks">
                  <Textarea id="remarks" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Internal notes for this application" />
                </Field>
                <div className="mt-2 flex justify-end">
                  <Button variant="secondary" onClick={saveRemarks} disabled={busy === 'remarks'}>{busy === 'remarks' ? 'Saving…' : 'Save Remarks'}</Button>
                </div>
                <div className="mt-4">
                  <RemarksPanel applicationId={selected.id} mode="admin" />
                </div>
              </div>
            </div>
          )
        )}
      </Modal>
    </div>
  )
}

function Meta({ label, value }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="text-sm font-semibold text-navy">{value ?? '—'}</p>
    </div>
  )
}
