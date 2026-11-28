import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import {
  User, Mail, Phone, Building2, GraduationCap, Download, FileText, FlaskConical, ShieldAlert,
  Info, IndianRupee, Check, MessageCircle,
} from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import RemarksPanel from '@/components/common/RemarksPanel'
import ApplicationDetails from '@/components/student/ApplicationDetails'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { Field, Input } from '@/components/forms/Input'
import { applicationService, documentService } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import { useAuth } from '@/contexts/AuthContext'
import { formatINR, formatDate, statusStyles, paymentStatusStyles, resultStatusStyles } from '@/utils/format'

const tabs = [
  { key: 'pending', label: 'Pending Applications' },
  { key: 'completed', label: 'Completed Applications' },
]

// Status timeline milestones, derived from the three independent lifecycles
// (app_status, payment_status, result_status).
const TIMELINE = [
  { key: 'submitted', label: 'Submitted' },
  { key: 'testingStarted', label: 'Testing Started' },
  { key: 'testingCompleted', label: 'Testing Completed' },
  { key: 'resultsUploaded', label: 'Results Uploaded' },
  { key: 'paymentRequested', label: 'Payment Requested' },
  { key: 'paymentCompleted', label: 'Payment Completed' },
  { key: 'resultsAvailable', label: 'Results Available' },
]

// Which milestones are reached, computed from the three statuses.
function reachedMilestones(o) {
  const appOrder = ['Submitted', 'Sample Received', 'Testing Started', 'Testing Completed', 'Results Ready', 'Completed']
  const ai = appOrder.indexOf(o.status)
  const done = new Set()
  if (ai >= 0) done.add('submitted')
  if (ai >= appOrder.indexOf('Testing Started')) done.add('testingStarted')
  if (ai >= appOrder.indexOf('Testing Completed')) done.add('testingCompleted')
  // Result + payment lifecycles drive the later milestones.
  if (['Uploaded', 'Locked', 'Available'].includes(o.resultStatus)) done.add('resultsUploaded')
  if (['Pending', 'Completed'].includes(o.paymentStatus)) done.add('paymentRequested')
  if (o.paymentStatus === 'Completed') done.add('paymentCompleted')
  if (o.resultStatus === 'Available') done.add('resultsAvailable')
  return done
}

function WorkflowTrack({ application }) {
  if (['On Hold', 'Unable to Process'].includes(application.status)) return null
  const done = reachedMilestones(application)
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      {TIMELINE.map((m, i) => {
        const isDone = done.has(m.key)
        return (
          <span key={m.key} className="flex items-center gap-1.5">
            {i > 0 && <span className={`h-px w-3 ${isDone ? 'bg-iitblue' : 'bg-slate-200'}`} />}
            <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${isDone ? 'bg-iitblue-50 text-iitblue' : 'bg-slate-100 text-slate-400'}`}>
              {isDone && <Check className="h-3 w-3" />} {m.label}
            </span>
          </span>
        )
      })}
    </div>
  )
}

// The single next action (if any), derived from the independent lifecycles.
function actionFor(o) {
  if (o.status === 'On Hold') {
    return { tone: 'bg-amber-50 text-amber-700', text: `On hold: the instrument is temporarily under maintenance.${o.statusReason ? ' ' + o.statusReason : ''} No action needed.` }
  }
  if (o.status === 'Unable to Process') {
    return { tone: 'bg-rose-50 text-rose-700', text: `Unable to process: the instrument is unavailable for an extended period.${o.statusReason ? ' ' + o.statusReason : ''}` }
  }
  if (o.paymentStatus === 'Completed' && o.resultStatus === 'Available') {
    return { tone: 'bg-emerald-50 text-emerald-700', text: 'Payment received. Your results are unlocked below.' }
  }
  if (o.status === 'Results Ready' && o.paymentStatus === 'Pending') {
    return { tone: 'bg-iitblue-50 text-iitblue', text: 'Your results have been uploaded. Please complete the payment to unlock your results.' }
  }
  return null
}

export default function StudentProfile() {
  const { user } = useAuth()
  const [tab, setTab] = useState('pending')
  const [override, setOverride] = useState(null) // local-only profile edits
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({})
  const [downloading, setDownloading] = useState('')
  const [remarksOpen, setRemarksOpen] = useState(null)
  const [detailsOpen, setDetailsOpen] = useState(null)
  const location = useLocation()
  const notice = location.state?.message

  const p = override || user || {}

  const { data, loading, error, refetch } = useApi(() => applicationService.listMine({ limit: 100 }), [])
  const apps = data?.items ?? []
  const filtered = apps.filter((o) => (tab === 'completed' ? o.status === 'Completed' : o.status !== 'Completed'))

  const stats = [
    { label: 'Total Applications', value: apps.length },
    { label: 'Pending', value: apps.filter((o) => o.status !== 'Completed').length },
    { label: 'Completed', value: apps.filter((o) => o.status === 'Completed').length },
  ]

  useEffect(() => {
    if (user) setDraft(user)
  }, [user])

  const openEdit = () => {
    setDraft(p)
    setEditing(true)
  }
  const saveEdit = () => {
    setOverride(draft) // frontend-only; resets on refresh (no profile-update API)
    setEditing(false)
  }
  const setField = (k) => (e) => setDraft({ ...draft, [k]: e.target.value })

  const download = async (o, docType, filename) => {
    const key = `${o.id}-${docType}`
    setDownloading(key)
    try {
      await documentService.studentDownload(o.id, docType, filename)
    } catch {
      alert('Could not download the document. Please try again.')
    } finally {
      setDownloading('')
    }
  }

  return (
    <>
      <PageHero title="My Profile" breadcrumb={[{ label: 'Home', to: '/' }, { label: 'My Profile' }]} />

      <section className="bg-slate-50 py-12 sm:py-16">
        <div className="container-page grid gap-7 lg:grid-cols-3">
          {notice && (
            <div className="lg:col-span-3">
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{notice}</span>
              </div>
            </div>
          )}

          {/* Sidebar: personal info */}
          <aside className="lg:col-span-1">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
              <div className="flex flex-col items-center text-center">
                <span className="grid h-20 w-20 place-items-center rounded-full bg-navy text-2xl font-bold text-white">
                  {(p.firstName?.[0] || '')}{(p.lastName?.[0] || '')}
                </span>
                <h2 className="mt-4 text-lg font-bold text-navy">{p.name || `${p.firstName || ''} ${p.lastName || ''}`}</h2>
                {p.instituteType && (
                  <Badge className="mt-2 bg-iitblue-light text-iitblue ring-iitblue/20">{p.instituteType}</Badge>
                )}
              </div>

              <dl className="mt-6 space-y-3.5 border-t border-slate-100 pt-6 text-sm">
                <Detail icon={Mail} label="Email" value={p.email} />
                <Detail icon={Phone} label="Phone" value={p.phone} />
                <Detail icon={GraduationCap} label="Category" value={p.academicCategory} />
                <Detail icon={Building2} label="Institution" value={p.institute} />
                <Detail icon={User} label="Department" value={p.department} />
              </dl>

              <Button variant="secondary" className="mt-6 w-full" onClick={openEdit}>Edit Profile</Button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              {stats.map((s) => (
                <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm">
                  <p className="text-xl font-bold text-iitblue">{s.value}</p>
                  <p className="mt-0.5 text-[11px] leading-tight text-slate-500">{s.label}</p>
                </div>
              ))}
            </div>
          </aside>

          {/* Main: applications */}
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-card">
              <div className="flex flex-wrap gap-1 border-b border-slate-100 px-3 pt-3">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setTab(t.key)}
                    className={`rounded-t-lg px-4 py-2.5 text-sm font-semibold transition ${
                      tab === t.key ? 'bg-iitblue-light text-iitblue' : 'text-slate-500 hover:text-navy'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {loading ? (
                <LoadingBlock label="Loading your applications…" />
              ) : error ? (
                <ErrorBlock error={error} onRetry={refetch} />
              ) : (
                <div className="divide-y divide-slate-100">
                  {filtered.map((o) => (
                    <div key={o.id} className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex gap-4">
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-iitblue-light text-iitblue">
                            <FlaskConical className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-navy">{o.instrument?.name}</p>
                            <p className="text-xs text-slate-500">
                              {o.applicationCode} · {formatDate(o.appliedAt)} · {formatINR(o.chargeAmount)}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <Badge className={statusStyles[o.status]}>{o.status}</Badge>
                          {o.paymentStatus && o.paymentStatus !== 'Not Requested' && (
                            <Badge className={paymentStatusStyles[o.paymentStatus]}>Payment: {o.paymentStatus}</Badge>
                          )}
                          {o.resultStatus && o.resultStatus !== 'Not Uploaded' && (
                            <Badge className={resultStatusStyles[o.resultStatus]}>Result: {o.resultStatus}</Badge>
                          )}
                        </div>
                      </div>

                      {/* Status timeline + required action */}
                      <WorkflowTrack application={o} />
                      {actionFor(o) && (
                        <div className={`mt-3 flex items-start gap-2 rounded-lg p-3 text-xs ${actionFor(o).tone}`}>
                          <Info className="mt-0.5 h-4 w-4 shrink-0" />
                          {actionFor(o).text}
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          onClick={() => download(o, 'job_order_pdf', `Job-Order-${o.applicationCode}.pdf`)}
                          disabled={downloading === `${o.id}-job_order_pdf`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-iitblue hover:text-iitblue disabled:opacity-60"
                        >
                          <FileText className="h-3.5 w-3.5" /> Job Order PDF
                        </button>
                        <button
                          onClick={() => setRemarksOpen(remarksOpen === o.id ? null : o.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-iitblue hover:text-iitblue"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> Remarks
                        </button>
                        <button
                          onClick={() => setDetailsOpen(detailsOpen === o.id ? null : o.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-iitblue hover:text-iitblue"
                        >
                          <Info className="h-3.5 w-3.5" /> {detailsOpen === o.id ? 'Hide Details' : 'View Details'}
                        </button>
                        {o.status === 'Results Ready' && o.paymentStatus === 'Pending' && (
                          <button
                            onClick={() => (window.location.href = `/applications/${o.id}/pay`)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3 py-2 text-xs font-semibold text-navy hover:bg-gold-dark hover:text-white"
                          >
                            <IndianRupee className="h-3.5 w-3.5" /> Complete Payment
                          </button>
                        )}
                        {o.resultStatus === 'Available' && o.result?.driveLink && (
                          <a
                            href={o.result.driveLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3 py-2 text-xs font-semibold text-white hover:bg-iitblue-dark"
                          >
                            <Download className="h-3.5 w-3.5" /> View Results
                          </a>
                        )}
                        {o.resultStatus === 'Available' && !o.result?.driveLink && o.result?.available && (
                          <button
                            onClick={() => download(o, 'result_file', `Result-${o.applicationCode}`)}
                            disabled={downloading === `${o.id}-result_file`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3 py-2 text-xs font-semibold text-white hover:bg-iitblue-dark disabled:opacity-60"
                          >
                            <Download className="h-3.5 w-3.5" /> Download Result
                          </button>
                        )}
                      </div>
                      {remarksOpen === o.id && (
                        <div className="mt-3">
                          <RemarksPanel applicationId={o.id} mode="student" />
                        </div>
                      )}
                      {detailsOpen === o.id && (
                        <ApplicationDetails
                          id={o.id}
                          downloading={downloading === `${o.id}-job_order_pdf`}
                          onDownloadJobOrder={() => download(o, 'job_order_pdf', `Job-Order-${o.applicationCode}.pdf`)}
                          onPay={() => (window.location.href = `/applications/${o.id}/pay`)}
                        />
                      )}
                    </div>
                  ))}
                  {filtered.length === 0 && (
                    <p className="py-12 text-center text-sm text-slate-400">
                      No {tab === 'completed' ? 'completed' : 'pending'} applications.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Edit Profile modal (local-only — no profile-update API) */}
      <Modal
        open={editing}
        onClose={() => setEditing(false)}
        title="Edit Profile"
        subtitle="Update your contact details. Changes are kept until you refresh."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
            <Button onClick={saveEdit}>Save Changes</Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First name" htmlFor="firstName">
            <Input id="firstName" value={draft.firstName || ''} onChange={setField('firstName')} />
          </Field>
          <Field label="Last name" htmlFor="lastName">
            <Input id="lastName" value={draft.lastName || ''} onChange={setField('lastName')} />
          </Field>
          <Field label="Phone" htmlFor="phone">
            <Input id="phone" value={draft.phone || ''} onChange={setField('phone')} />
          </Field>
          <Field label="Department" htmlFor="department">
            <Input id="department" value={draft.department || ''} onChange={setField('department')} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Email (read-only)" htmlFor="email">
              <Input id="email" value={draft.email || ''} readOnly className="bg-slate-50" />
            </Field>
          </div>
        </div>
      </Modal>
    </>
  )
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <dt className="text-xs text-slate-400">{label}</dt>
        <dd className="truncate font-medium text-navy">{value || '—'}</dd>
      </div>
    </div>
  )
}
