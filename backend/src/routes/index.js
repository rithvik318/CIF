import { Router } from 'express'

import healthRoutes from './health.routes.js'
import lookupRoutes from './lookup.routes.js'
import suggestionRoutes from './suggestion.routes.js'
import authRoutes from './auth.routes.js'
import studentRoutes from './student.routes.js'
import instrumentRoutes from './instrument.routes.js'
import applicationRoutes from './application.routes.js'
import documentRoutes from './document.routes.js'
import adminRoutes from './admin.routes.js'
import paymentRoutes from './payment.routes.js'
import peopleRoutes from './people.routes.js'
import announcementRoutes from './announcement.routes.js'
import formRoutes from './form.routes.js'
import eventRoutes from './event.routes.js'
import galleryRoutes from './gallery.routes.js'
import settingsRoutes from './settings.routes.js'

const router = Router()

// Infrastructure
router.use('/health', healthRoutes)
router.use('/', lookupRoutes)
router.use('/suggestions', suggestionRoutes)

// Feature modules (placeholders until their respective steps)
router.use('/auth', authRoutes)
router.use('/students', studentRoutes)
router.use('/instruments', instrumentRoutes)
router.use('/applications', applicationRoutes)
router.use('/applications', documentRoutes)
router.use('/admin', adminRoutes)
router.use('/payments', paymentRoutes)
router.use('/people', peopleRoutes)
router.use('/announcements', announcementRoutes)
router.use('/forms', formRoutes)
router.use('/events', eventRoutes)
router.use('/gallery', galleryRoutes)
router.use('/settings', settingsRoutes)

export default router
