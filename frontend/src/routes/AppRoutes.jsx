import { Routes, Route, Navigate } from 'react-router-dom'
import { ROLES } from '@/constants/roles'
import ProtectedRoute from '@/routes/ProtectedRoute'

// Layouts
import PublicLayout from '@/components/layout/PublicLayout'
import AdminLayout from '@/components/layout/AdminLayout'

// Public pages
import Home from '@/pages/public/Home'
import UserGuidance from '@/pages/public/UserGuidance'
import Instruments from '@/pages/public/Instruments'
import Forms from '@/pages/public/Forms'
import Events from '@/pages/public/Events'
import People from '@/pages/public/People'
import Gallery from '@/pages/public/Gallery'
import Contact from '@/pages/public/Contact'
import NotFound from '@/pages/public/NotFound'

// Application workflow (instrument detail + apply flow)
import InstrumentDetail from '@/pages/application/InstrumentDetail'
import { ApplyProvider } from '@/contexts/ApplyContext'
import JobOrder from '@/pages/application/JobOrder'
import Pricing from '@/pages/application/Pricing'
import Payment from '@/pages/application/Payment'
import DeferredPayment from '@/pages/application/DeferredPayment'
import Confirmation from '@/pages/application/Confirmation'

// Student
import StudentProfile from '@/pages/student/StudentProfile'

// Auth (standalone, no public chrome)
import Login from '@/pages/auth/Login'
import Register from '@/pages/auth/Register'
import ForgotPassword from '@/pages/auth/ForgotPassword'
import ResetPassword from '@/pages/auth/ResetPassword'

// Admin modules (no Dashboard, no Users, no Pricing)
import AdminApplications from '@/pages/admin/AdminApplications'
import AdminInstruments from '@/pages/admin/AdminInstruments'
import AdminInstrumentTypes from '@/pages/admin/AdminInstrumentTypes'
import AdminSuggestions from '@/pages/admin/AdminSuggestions'
import AdminAnalytics from '@/pages/admin/AdminAnalytics'
import AdminInstrumentEditor from '@/pages/admin/AdminInstrumentEditor'
import AdminAnnouncements from '@/pages/admin/AdminAnnouncements'
import AdminForms from '@/pages/admin/AdminForms'
import AdminEvents from '@/pages/admin/AdminEvents'
import AdminGallery from '@/pages/admin/AdminGallery'
import AdminPeople from '@/pages/admin/AdminPeople'
import AdminSettings from '@/pages/admin/AdminSettings'

export default function AppRoutes() {
  return (
    <Routes>
      {/* Standalone auth screens (no header/footer) */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Public site */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/instrument-booking-guidance" element={<UserGuidance />} />
        <Route path="/instruments" element={<Instruments />} />

        {/* Instrument detail: login-gated inside the component (any logged-in role) */}
        <Route path="/instruments/:slug" element={<InstrumentDetail />} />

        <Route path="/forms" element={<Forms />} />
        <Route path="/events" element={<Events />} />
        <Route path="/people" element={<People />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/contact" element={<Contact />} />

        {/* Student-only area */}
        <Route element={<ProtectedRoute allow={ROLES.STUDENT} />}>
          <Route path="/profile" element={<StudentProfile />} />
          <Route path="/applications/:id/pay" element={<DeferredPayment />} />
          <Route path="/apply/:slug" element={<ApplyProvider />}>
            <Route index element={<JobOrder />} />
            <Route path="pricing" element={<Pricing />} />
            <Route path="payment" element={<Payment />} />
            <Route path="confirmation" element={<Confirmation />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Admin workspace — admins only. No dashboard: lands on Applications. */}
      <Route element={<ProtectedRoute allow={ROLES.ADMIN} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/applications" replace />} />
          <Route path="applications" element={<AdminApplications />} />
          <Route path="instruments" element={<AdminInstruments />} />
          <Route path="instruments/new" element={<AdminInstrumentEditor />} />
          <Route path="instruments/:id/edit" element={<AdminInstrumentEditor />} />
          <Route path="instrument-types" element={<AdminInstrumentTypes />} />
          <Route path="suggestions" element={<AdminSuggestions />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="people" element={<AdminPeople />} />
          <Route path="forms" element={<AdminForms />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="gallery" element={<AdminGallery />} />
          <Route path="announcements" element={<AdminAnnouncements />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Route>
    </Routes>
  )
}
