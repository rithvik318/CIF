import ServerCrud from '@/components/dashboard/ServerCrud'
import { galleryService } from '@/services'

export default function AdminGallery() {
  const columns = [
    { key: 'title', label: 'Title', render: (r) => <span className="font-semibold text-navy">{r.title}</span> },
    { key: 'displayOrder', label: 'Order' },
    { key: 'imageUrl', label: 'Image', render: (r) => (r.imageUrl ? 'Attached' : '—') },
  ]
  const fields = [
    { name: 'title', label: 'Title', required: true, full: true },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'displayOrder', label: 'Display order', type: 'number' },
    { name: 'image', label: 'Image', type: 'file', accept: 'image/*', required: true, full: true },
  ]
  return (
    <ServerCrud
      title="Gallery" subtitle="Manage the public photo gallery."
      entityName="Image" addLabel="New Image"
      columns={columns} fields={fields} service={galleryService} searchKeys={['title']}
      toDraft={(r) => ({ title: r.title, description: r.description, displayOrder: r.displayOrder })}
    />
  )
}
