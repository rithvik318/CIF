// Shared constants. Values mirror the finalized DB spec ENUMs so controllers and
// (later) validators reference one source of truth. No business logic here.

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL: 500,
  SERVICE_UNAVAILABLE: 503,
}

export const ROLES = {
  STUDENT: 'student',
  ADMIN: 'admin',
}

// user_type values in otp_verifications / password_resets / auth_sessions
export const USER_TYPE = {
  STUDENT: 'student',
  ADMIN: 'admin',
}

export const OTP_PURPOSE = {
  REGISTER: 'register',
  LOGIN: 'login',
  PASSWORD_RESET: 'password_reset',
}

export const TOKEN_TYPE = {
  ACCESS: 'access',
  REFRESH: 'refresh',
}

// Full deferred-payment lifecycle. Legacy 'Pending'/'Completed' remain valid for
// ---------------------------------------------------------------------------
// THREE INDEPENDENT LIFECYCLES (never combined into one column)
// ---------------------------------------------------------------------------
export const APP_STATUS = {
  SUBMITTED: 'Submitted',
  SAMPLE_RECEIVED: 'Sample Received',
  TESTING_STARTED: 'Testing Started',
  TESTING_COMPLETED: 'Testing Completed',
  RESULTS_READY: 'Results Ready',
  COMPLETED: 'Completed',
  ON_HOLD: 'On Hold',
  UNABLE: 'Unable to Process',
}
export const APP_STATUSES = Object.values(APP_STATUS)
// Admin-advanceable forward path (excludes the maintenance-driven terminal states).
export const APP_STATUS_ORDER = [
  'Submitted', 'Sample Received', 'Testing Started', 'Testing Completed', 'Results Ready', 'Completed',
]

export const PAYMENT_STATUS = {
  NOT_REQUESTED: 'Not Requested',
  PENDING: 'Pending',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
}

// Verification state stored on the payment row itself (Q-3). A declared payment
// is Pending until an admin verifies or rejects it.
export const PAYMENT_VERIFICATION = {
  PENDING: 'Pending',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
}
export const PAYMENT_STATUSES = Object.values(PAYMENT_STATUS)

export const RESULT_STATUS = {
  NOT_UPLOADED: 'Not Uploaded',
  UPLOADED: 'Uploaded',
  LOCKED: 'Locked',
  AVAILABLE: 'Available',
}
export const RESULT_STATUSES = Object.values(RESULT_STATUS)

export const INSTRUMENT_AVAILABILITY = [
  'Available', 'Under Maintenance', 'Temporarily Unavailable', 'Permanently Unavailable',
]
// Any status other than 'Available' requires reason + downtime + restoration.
export const UNAVAILABLE_STATUSES = INSTRUMENT_AVAILABILITY.filter((a) => a !== 'Available')
export const AUTO_HOLD_MAX_DAYS = 15  // <=15 days -> On Hold, >15 -> Unable to Process

// Q-7: ONE canonical availability list, shared by the validator, the service
// and the frontend. 'Available' plus the three unavailable states (each of
// which requires a restoration date + hold boundary). There is intentionally no
// bare 'Unavailable' value — it was offered by the UI but rejected by the
// service, so it has been removed.
export const AVAILABILITY = INSTRUMENT_AVAILABILITY

export const PEOPLE_CATEGORIES = [
  'Head',
  'Technical Staff',
  'Office Staff',
  'Instrument Operators',
]

export const JOB_ORDER_FIELD_TYPES = [
  'short_text',
  'long_text',
  'number',
  'dropdown',
  'date',
  'checkbox',
  'email',
  'phone',
  'image_upload',
  'file_upload',
]

export const APPLICATION_DOC_TYPES = ['job_order_pdf', 'payment_summary_pdf', 'result_file']

export default {
  HTTP_STATUS, ROLES,
  APP_STATUS, APP_STATUSES, APP_STATUS_ORDER,
  PAYMENT_STATUS, PAYMENT_STATUSES,
  RESULT_STATUS, RESULT_STATUSES,
  AVAILABILITY, INSTRUMENT_AVAILABILITY, UNAVAILABLE_STATUSES, AUTO_HOLD_MAX_DAYS,
  PEOPLE_CATEGORIES,
}
