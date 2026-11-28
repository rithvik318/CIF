import ServerCrud from '@/components/dashboard/ServerCrud'
import { eventService } from '@/services'
import { formatDate } from '@/utils/format'

const d = (v) => (v ? String(v).slice(0, 10) : '')

export default function AdminEvents() {
  const columns = [
    { key: 'title', label: 'Title', render: (r) => <span className="font-semibold text-navy">{r.title}</span> },
    { key: 'eventDate', label: 'Event date', render: (r) => formatDate(r.eventDate) },
    { key: 'eventType', label: 'Type' },
    { key: 'location', label: 'Location' },
  ]
  const fields = [
    { name: 'title', label: 'Title', required: true, full: true },
    { name: 'description', label: 'Description', type: 'textarea', required: true },
    { name: 'publishedDate', label: 'Published date', type: 'date', required: true },
    { name: 'eventDate', label: 'Event date', type: 'date', required: true },
    { name: 'location', label: 'Location' },
    { name: 'eventType', label: 'Type' },
    { name: 'image', label: 'Image (optional)', type: 'file', accept: 'image/*', full: true },
  ]
  return (
    <ServerCrud
      title="Events" subtitle="Publish workshops, seminars, and facility events."
      entityName="Event" addLabel="New Event"
      columns={columns} fields={fields} service={eventService} searchKeys={['title', 'eventType', 'location']}
      toDraft={(r) => ({ title: r.title, description: r.description, publishedDate: d(r.publishedDate), eventDate: d(r.eventDate), location: r.location, eventType: r.eventType })}
    />
  )
}
