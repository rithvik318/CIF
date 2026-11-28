import { useState } from 'react'
import { FileText, Download } from 'lucide-react'
import PageHero from '@/components/common/PageHero'
import Reveal from '@/components/common/Reveal'
import Modal from '@/components/ui/Modal'
import { formService, fileUrl } from '@/services'
import { useApi } from '@/hooks/useApi'
import { LoadingBlock, ErrorBlock } from '@/components/common/AsyncState'
import { formatDate } from '@/utils/format'

// Frontend-only preview of the description for the card (the full text is kept
// in the DB and shown in the opened modal). Null-safe.
const PREVIEW_LEN = 160
function previewText(text) {
  const s = (text || '').trim()
  if (s.length <= PREVIEW_LEN) return s
  // Trim to the last word boundary within the limit for a cleaner cut.
  const slice = s.slice(0, PREVIEW_LEN)
  const lastSpace = slice.lastIndexOf(' ')
  return `${(lastSpace > 80 ? slice.slice(0, lastSpace) : slice).trimEnd()}…`
}

export default function Forms() {
  const { data, loading, error, refetch } = useApi(() => formService.list({ limit: 100 }))
  const forms = data?.items ?? []
  const [selected, setSelected] = useState(null)

  return (
    <>
      <PageHero
        title="Forms & Documents"
        subtitle="Download application forms, pricing sheets, rules, and standard operating procedures."
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Forms' }]}
      />

      <section className="py-12 sm:py-16">
        <div className="container-page">
          {loading ? (
            <LoadingBlock label="Loading forms…" />
          ) : error ? (
            <ErrorBlock error={error} onRetry={refetch} />
          ) : forms.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">No forms uploaded.</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {forms.map((form, i) => (
                <Reveal key={form.id} delay={(i % 3) * 0.05} className="h-full">
                  <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card-hover">
                    {/* Clickable area opens the full view. The Download button
                        below stays a separate, independent action. */}
                    <button
                      type="button"
                      onClick={() => setSelected(form)}
                      className="flex flex-1 flex-col text-left"
                    >
                      <div className="flex items-start gap-4">
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-iitblue-light text-iitblue">
                          <FileText className="h-6 w-6" />
                        </span>
                        <h3 className="min-w-0 font-bold leading-snug text-navy">{form.title}</h3>
                      </div>
                      {form.description && (
                        <p className="mt-3 flex-1 text-sm text-slate-500">{previewText(form.description)}</p>
                      )}
                    </button>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="text-xs text-slate-400">
                        PDF · {formatDate(form.uploadDate)}
                      </span>
                      <a
                        href={fileUrl(form.pdfUrl)} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3 py-2 text-xs font-semibold text-white transition hover:bg-iitblue-dark"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </a>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Full view — clean, separated document + information areas. */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        size="lg"
        title={selected?.title || 'Document'}
        subtitle={selected ? `PDF · ${formatDate(selected.uploadDate)}` : ''}
        footer={
          selected && (
            <a
              href={fileUrl(selected.pdfUrl)} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-4 py-2 text-sm font-semibold text-white transition hover:bg-iitblue-dark"
            >
              <Download className="h-4 w-4" /> Download PDF
            </a>
          )
        }
      >
        {selected && (
          <div className="space-y-5">
            {/* Document area — contained, never overlapped by text. */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <object
                data={`${fileUrl(selected.pdfUrl)}#view=FitH`}
                type="application/pdf"
                className="h-[45vh] w-full"
                aria-label={`${selected.title} preview`}
              >
                {/* Fallback when inline PDF preview is unavailable. */}
                <div className="flex h-[45vh] flex-col items-center justify-center gap-3 p-6 text-center">
                  <FileText className="h-10 w-10 text-iitblue" />
                  <p className="text-sm text-slate-500">Preview isn't available in this browser.</p>
                  <a
                    href={fileUrl(selected.pdfUrl)} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-iitblue px-3 py-2 text-xs font-semibold text-white hover:bg-iitblue-dark"
                  >
                    <Download className="h-3.5 w-3.5" /> Open PDF
                  </a>
                </div>
              </object>
            </div>

            {/* Information area — clearly separated below the document. */}
            {selected.description && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">Description</h4>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                  {selected.description}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  )
}
