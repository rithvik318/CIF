import ServerCrud from '@/components/dashboard/ServerCrud'
import { formService } from '@/services'
import { formatDate } from '@/utils/format'

const d = (v) => (v ? String(v).slice(0, 10) : '')

export default function AdminForms() {
  const columns = [
    { key: 'title', label: 'Title', render: (r) => <span className="font-semibold text-navy">{r.title}</span> },
    { key: 'uploadDate', label: 'Uploaded', render: (r) => formatDate(r.uploadDate) },
    { key: 'pdfUrl', label: 'PDF', render: (r) => (r.pdfUrl ? 'Attached' : '—') },
  ]
  const fields = [
    { name: 'title', label: 'Title', required: true, full: true },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'uploadDate', label: 'Upload date', type: 'date', required: true },
    { name: 'pdf', label: 'PDF file', type: 'file', accept: '.pdf', required: true, full: true },
  ]
  return (
    <ServerCrud
      title="Forms" subtitle="Upload and manage downloadable forms."
      entityName="Form" addLabel="New Form"
      columns={columns} fields={fields} service={formService} searchKeys={['title']}
      toDraft={(r) => ({ title: r.title, description: r.description, uploadDate: d(r.uploadDate) })}
    />
  )
}
