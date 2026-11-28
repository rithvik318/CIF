import ServerCrud from '@/components/dashboard/ServerCrud'
import { announcementService } from '@/services'
import { formatDate } from '@/utils/format'

const d = (v) => (v ? String(v).slice(0, 10) : '')

export default function AdminAnnouncements() {
  const columns = [
    { key: 'title', label: 'Title', render: (r) => <span className="font-semibold text-navy">{r.title}</span> },
    { key: 'publicationDate', label: 'Published', render: (r) => formatDate(r.publicationDate) },
    { key: 'expiryDate', label: 'Expires', render: (r) => formatDate(r.expiryDate) },
    { key: 'pdfUrl', label: 'PDF', render: (r) => (r.pdfUrl ? 'Attached' : '—') },
  ]
  const fields = [
    { name: 'title', label: 'Title', required: true, full: true },
    { name: 'description', label: 'Description', type: 'textarea', required: true },
    { name: 'publicationDate', label: 'Publication date', type: 'date', required: true },
    { name: 'expiryDate', label: 'Expiry date', type: 'date', required: true },
    { name: 'pdf', label: 'PDF attachment (optional)', type: 'file', accept: '.pdf', full: true },
  ]
  return (
    <ServerCrud
      title="Announcements" subtitle="Post and manage homepage announcements. Expired items disappear automatically."
      entityName="Announcement" addLabel="New Announcement"
      columns={columns} fields={fields} service={announcementService} searchKeys={['title']}
      toDraft={(r) => ({ title: r.title, description: r.description, publicationDate: d(r.publicationDate), expiryDate: d(r.expiryDate) })}
    />
  )
}
