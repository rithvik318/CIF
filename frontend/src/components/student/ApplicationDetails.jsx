import { IndianRupee, FolderOpen, Lock, FileText } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import { applicationService } from '@/services'
import { downloadFile } from '@/services/_client'
import { useApi } from '@/hooks/useApi'
import { formatINR, formatDate, statusStyles, paymentStatusStyles, resultStatusStyles } from '@/utils/format'

// Full application details for the student, per the new workflow. Renders:
// Application Info · Instrument · Selected Analysis · Application/Payment/Result
// Status · Status Timeline · Job Order PDF · Payment Section · Result Section.
export default function ApplicationDetails({ id, onPay, onDownloadJobOrder, downloading }) {
  const { data: app, loading, error } = useApi(() => applicationService.getMine(id), [id])

  if (loading) return <div className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-400">Loading details…</div>
  if (error) return <div className="mt-3 rounded-lg bg-rose-50 p-4 text-sm text-rose-600">Could not load details.</div>
  if (!app) return null

  const paymentCompleted = app.paymentStatus === 'Completed'
  // A payment the student has DECLARED and that is awaiting admin verification.
  const declared = app.payment && app.payment.status === 'Pending'
  const rejected = (app.payment && app.payment.status === 'Rejected') || app.paymentStatus === 'Rejected'
  // Payment can be (re)submitted when results are ready and nothing is pending/paid.
  const needsPayment = app.status === 'Results Ready' && !paymentCompleted && !declared
  const resultsUploadedLocked = ['Uploaded', 'Locked'].includes(app.resultStatus)

  return (
    <div className="mt-3 space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="grid grid-cols-3 gap-3">
        <Meta label="Application Status" value={<Badge className={statusStyles[app.status]}>{app.status}</Badge>} />
        <Meta label="Payment Status" value={<Badge className={paymentStatusStyles[app.paymentStatus] || ''}>{app.paymentStatus || '—'}</Badge>} />
        <Meta label="Result Status" value={<Badge className={resultStatusStyles[app.resultStatus] || ''}>{app.resultStatus || '—'}</Badge>} />
      </div>

      <section>
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">Application Information</h4>
        <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
          <div><dt className="text-slate-500">Application ID</dt><dd className="font-semibold text-navy">{app.applicationCode}</dd></div>
          <div><dt className="text-slate-500">Instrument</dt><dd className="font-semibold text-navy">{app.instrument?.name}</dd></div>
          <div><dt className="text-slate-500">Applied</dt><dd className="text-navy">{formatDate(app.appliedAt)}</dd></div>
          <div><dt className="text-slate-500">Charge</dt><dd className="text-navy">{formatINR(app.chargeAmount)}</dd></div>
        </dl>
      </section>

      {app.chargeSelections?.length > 0 && (
        <section>
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">Selected Analysis</h4>
          <ul className="mt-2 space-y-1 text-sm text-navy">
            {app.chargeSelections.map((c, i) => (
              <li key={i} className="flex justify-between">
                <span>{c.categoryName ? `${c.categoryName}: ` : ''}{c.optionLabel || c.label}</span>
                {c.price != null && <span className="text-slate-500">{formatINR(c.price)}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {app.statusHistory?.length > 0 && (
        <section>
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">Status Timeline</h4>
          <ol className="mt-2 space-y-1.5">
            {app.statusHistory.map((h, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-iitblue" />
                <span className="text-navy">{h.toStatus}</span>
                <span className="text-xs text-slate-400">{formatDate(h.at)}{h.isAutomatic ? ' · auto' : ''}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section>
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">Documents</h4>
        <button
          onClick={onDownloadJobOrder}
          disabled={downloading}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-iitblue hover:text-iitblue disabled:opacity-60"
        >
          <FileText className="h-3.5 w-3.5" /> Job Order PDF
        </button>
      </section>

      <section>
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">Payment</h4>
        {paymentCompleted ? (
          <p className="mt-2 flex items-center gap-1.5 text-sm text-emerald-700"><IndianRupee className="h-4 w-4" /> Payment verified. Thank you.</p>
        ) : declared ? (
          <p className="mt-2 flex items-center gap-1.5 text-sm text-amber-700"><Lock className="h-4 w-4" /> Payment submitted — awaiting verification by the CIF office. Your results unlock once it is verified.</p>
        ) : needsPayment ? (
          <div className="mt-2">
            {rejected && (
              <p className="mb-2 text-sm text-rose-600">Your previous payment was not verified{app.payment?.rejectionReason ? `: ${app.payment.rejectionReason}` : ''}. Please submit the correct payment details.</p>
            )}
            <p className="text-sm text-slate-600">Amount payable: <b>{formatINR(app.chargeAmount)}</b></p>
            <button onClick={onPay} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-gold px-3 py-2 text-xs font-semibold text-navy hover:bg-gold-dark hover:text-white">
              <IndianRupee className="h-3.5 w-3.5" /> {rejected ? 'Resubmit Payment' : 'Complete Payment'}
            </button>
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No payment is required yet. You will be notified when it is time to pay.</p>
        )}
      </section>

      <section>
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">Results</h4>
        {app.resultStatus === 'Available' ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {app.result?.driveLink && (
              <a href={app.result.driveLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3 py-2 text-xs font-semibold text-white hover:bg-iitblue-dark">
                <FolderOpen className="h-3.5 w-3.5" /> View Google Drive Results
              </a>
            )}
            {(app.result?.documents || []).map((d) => (
              <button
                key={d.id}
                onClick={() => downloadFile(d.downloadUrl.replace(/^\/api\/v1/, ''), d.fileName)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-iitblue px-3 py-2 text-xs font-semibold text-iitblue hover:bg-iitblue-light/40"
              >
                <FileText className="h-3.5 w-3.5" /> {d.fileName || 'Download document'}
              </button>
            ))}
            {!app.result?.driveLink && !(app.result?.documents || []).length && (
              <p className="text-sm text-slate-500">Results are marked available. Please contact the CIF office if you cannot see them.</p>
            )}
          </div>
        ) : resultsUploadedLocked || declared || rejected ? (
          <div className="mt-2 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            {declared
              ? 'Your results have been uploaded and your payment is awaiting verification. They unlock once the CIF office verifies your payment.'
              : rejected
                ? 'Your payment was not verified. Please resubmit the correct payment details to access your results.'
                : 'Your results have been uploaded. Please complete the payment to access them.'}
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">Results are not available yet.</p>
        )}
      </section>
    </div>
  )
}

function Meta({ label, value }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <div className="mt-1">{value}</div>
    </div>
  )
}
