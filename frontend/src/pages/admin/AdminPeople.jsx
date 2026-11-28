import ServerCrud from '@/components/dashboard/ServerCrud'
import { peopleService } from '@/services'

const CATEGORIES = ['Head', 'Technical Staff', 'Office Staff', 'Instrument Operators']

export default function AdminPeople() {
  const columns = [
    { key: 'name', label: 'Name', render: (r) => <span className="font-semibold text-navy">{r.name}</span> },
    { key: 'designation', label: 'Designation' },
    { key: 'category', label: 'Category' },
    { key: 'email', label: 'Email' },
  ]
  const fields = [
    { name: 'name', label: 'Name', required: true },
    { name: 'designation', label: 'Designation', required: true },
    { name: 'category', label: 'Category', type: 'select', options: CATEGORIES, required: true },
    { name: 'email', label: 'Email' },
    { name: 'officePhone', label: 'Office phone' },
    { name: 'officeAddress', label: 'Office address (Head)', full: true },
    { name: 'website', label: 'Website (Head)', full: true },
    { name: 'photo', label: 'Photo (optional)', type: 'file', accept: 'image/*', full: true },
  ]
  return (
    <ServerCrud
      title="People" subtitle="Manage CIF staff, Instrument Operators, and the facility head."
      entityName="Person" addLabel="New Person"
      columns={columns} fields={fields} service={peopleService} searchKeys={['name', 'designation', 'email']}
      toDraft={(r) => ({
        name: r.name, designation: r.designation, category: r.category, email: r.email,
        officePhone: r.officePhone, officeAddress: r.officeAddress, website: r.website,
      })}
    />
  )
}
