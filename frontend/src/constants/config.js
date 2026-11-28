// App-wide configuration and reusable copy. Keeps strings out of components.

// Institute types (also used as pricing categories per instrument).
export const INSTITUTE_TYPES = [
  'Educational Institute of North-East',
  'Educational Institute Outside North-East',
  'Government Institution',
  'Private Industry',
]

export const APP = {
  name: 'Central Instruments Facility',
  shortName: 'CIF',
  institute: 'Indian Institute of Technology Guwahati',
  copyright: '© 2026 Central Instruments Facility, IIT Guwahati',
}

export const CONTACT = {
  email: 'cifoffice@iitg.ac.in',
  adminEmail: 'cifadmin@iitg.ac.in',
  phone: '+91 361 258 2249',
  addressLines: [
    'Central Instruments Facility',
    'IIT Guwahati, Guwahati',
    'Assam - 781039, India',
  ],
}

export const AUTH_CONFIG = {
  otpLength: 6,
  // Demo credentials prefilled on the login form (frontend only).
  demoStudentEmail: 'aarav.sharma@iitg.ac.in',
  demoAdminEmail: CONTACT.adminEmail,
}

export const ACCESS_MESSAGES = {
  loginRequired: 'Please log in to view instrument details and apply for analysis.',
  adminOnly: 'Access denied — that area is for administrators only.',
  studentArea: 'That page is part of the student workspace.',
}
