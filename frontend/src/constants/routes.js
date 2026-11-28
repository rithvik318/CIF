// Centralised route paths — avoid hardcoding URL strings across the app.
export const ROUTES = {
  // Public
  HOME: '/',
  USER_GUIDANCE: '/instrument-booking-guidance',
  INSTRUMENTS: '/instruments',
  FORMS: '/forms',
  EVENTS: '/events',
  PEOPLE: '/people',
  GALLERY: '/gallery',
  CONTACT: '/contact',

  // Auth
  LOGIN: '/login',
  REGISTER: '/register',

  // Application workflow (functions take an instrument slug)
  INSTRUMENT_DETAIL: (slug = ':slug') => `/instruments/${slug}`,
  APPLY: (slug = ':slug') => `/apply/${slug}`,
  APPLY_PRICING: (slug = ':slug') => `/apply/${slug}/pricing`,
  APPLY_PAYMENT: (slug = ':slug') => `/apply/${slug}/payment`,
  APPLY_CONFIRMATION: (slug = ':slug') => `/apply/${slug}/confirmation`,

  // Student
  PROFILE: '/profile',

  // Admin
  ADMIN: '/admin',
  ADMIN_APPLICATIONS: '/admin/applications',
  ADMIN_INSTRUMENTS: '/admin/instruments',
  ADMIN_ANNOUNCEMENTS: '/admin/announcements',
  ADMIN_FORMS: '/admin/forms',
  ADMIN_EVENTS: '/admin/events',
  ADMIN_GALLERY: '/admin/gallery',
  ADMIN_PEOPLE: '/admin/people',
  ADMIN_SETTINGS: '/admin/settings',
  ADMIN_INSTRUMENT_NEW: '/admin/instruments/new',
  ADMIN_INSTRUMENT_EDIT: (id = ':id') => `/admin/instruments/${id}/edit`,
}

// Where each role lands after login / when redirected "home".
export const ROLE_HOME = {
  admin: ROUTES.ADMIN_APPLICATIONS,
  student: ROUTES.PROFILE,
}
