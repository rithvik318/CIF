import {
  ClipboardList,
  Microscope,
  Contact2,
  FileText,
  CalendarDays,
  Images,
  Megaphone,
  Settings, Tags, MessageSquare, BarChart3 } from 'lucide-react'

// Primary public navigation (single source of truth).
export const publicNavItems = [
  { label: 'Home', to: '/' },
  { label: 'Instrument Booking Guidance', to: '/instrument-booking-guidance' },
  { label: 'Instruments', to: '/instruments' },
  { label: 'Forms', to: '/forms' },
  { label: 'Events', to: '/events' },
  { label: 'People', to: '/people' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Contact', to: '/contact' },
]

// Admin modules. Finalized architecture: Applications is the landing page.
// No Dashboard, no Pricing module (pricing lives on each instrument).
export const adminNavItems = [
  { label: 'Applications', to: '/admin/applications', icon: ClipboardList },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'Instruments', to: '/admin/instruments', icon: Microscope },
  { label: 'Instrument Types', to: '/admin/instrument-types', icon: Tags },
  { label: 'People', to: '/admin/people', icon: Contact2 },
  { label: 'Forms', to: '/admin/forms', icon: FileText },
  { label: 'Events', to: '/admin/events', icon: CalendarDays },
  { label: 'Gallery', to: '/admin/gallery', icon: Images },
  { label: 'Announcements', to: '/admin/announcements', icon: Megaphone },
  { label: 'Suggestions', to: '/admin/suggestions', icon: MessageSquare, badgeKey: 'suggestions' },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
]

// Student account menu (no admin items).
export const studentMenuItems = [{ label: 'My Profile', to: '/profile' }]
