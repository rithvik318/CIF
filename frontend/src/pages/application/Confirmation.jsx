import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, FileDown, Download, ListChecks } from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import ApplyStepper from '@/components/common/ApplyStepper'
import Button from '@/components/ui/Button'
import { documentService } from '@/services'
import { useApply } from '@/contexts/ApplyContext'

export default function Confirmation() {
  const { instrument, result } = useApply()
  const [downloading, setDownloading] = useState('')

  // If the wizard state was lost (e.g. a refresh), send the student to their
  // dashboard, where the same documents are available.
  if (!result) return <Navigate to="/profile" replace />

  const download = async (docType, filename) => {
    setDownloading(docType)
    try {
      await documentService.studentDownload(result.id, docType, filename)
    } catch {
      alert('Could not download the document. Please try again from your profile.')
    } finally {
      setDownloading('')
    }
  }

  const instructions = [
    'Download your Job Order PDF below.',
    'The assigned Technical Staff is automatically notified by email with your Job Order PDF.',
    'Carry a printed copy of the Job Order when submitting your samples.',
    'No payment is required now. Once testing is complete and your results are uploaded, you will receive an email asking you to pay.',
    'After payment, your results unlock automatically and can be viewed from your profile.',
  ]

  return (
    <>
      <PageHero
        title="Application Submitted"
        breadcrumb={[
          { label: 'Home', to: '/' },
          { label: instrument?.code || 'Instrument', to: `/instruments/${instrument?.id ?? ''}` },
          { label: 'Confirmation' },
        ]}
      />

      <section className="bg-slate-50 py-12 sm:py-16">
        <div className="container-page max-w-3xl">
          <ApplyStepper current={3} />

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card"
          >
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
              className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600"
            >
              <CheckCircle2 className="h-9 w-9" />
            </motion.span>
            <h2 className="mt-5 text-2xl font-bold text-navy">Your application has been submitted</h2>
            <p className="mx-auto mt-2 max-w-md text-slate-500">
              Your job order for <span className="font-semibold text-navy">{instrument?.name}</span> has been recorded.
              Its status is now Pending until the experiment is completed.
            </p>
            <p className="mt-4 inline-block rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-navy">
              Application ID: {result.applicationCode}
            </p>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <button
                onClick={() => download('job_order_pdf', `Job-Order-${result.applicationCode}.pdf`)}
                disabled={downloading === 'job_order_pdf'}
                className="flex items-center justify-center gap-2 rounded-xl border border-iitblue bg-iitblue-light px-4 py-3.5 text-sm font-semibold text-iitblue transition hover:bg-iitblue hover:text-white disabled:opacity-60"
              >
                <FileDown className="h-5 w-5" />
                {downloading === 'job_order_pdf' ? 'Preparing…' : 'Job Order PDF'}
              </button>
            </div>
          </motion.div>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <ListChecks className="h-5 w-5 text-iitblue" />
              <h3 className="font-bold text-navy">Next steps</h3>
            </div>
            <ol className="mt-4 space-y-2.5">
              {instructions.map((ins, i) => (
                <li key={i} className="flex gap-2.5 text-sm text-slate-600">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-iitblue-light text-[11px] font-bold text-iitblue">
                    {i + 1}
                  </span>
                  {ins}
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button to="/profile" size="lg">Go to My Profile</Button>
            <Button to="/instruments" variant="secondary" size="lg">Browse More Instruments</Button>
          </div>
        </div>
      </section>
    </>
  )
}
