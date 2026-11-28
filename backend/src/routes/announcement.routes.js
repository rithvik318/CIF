import { Router } from 'express'
import { announcementController } from '../controllers/announcement.controller.js'
import { announcementValidators } from '../validations/announcement.validation.js'
import { idParam, listQuery } from '../validations/common.validation.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/authenticate.js'
import { optionalAuth } from '../middleware/optionalAuth.js'
import { requireAdmin } from '../middleware/authorize.js'
import { uploadPdf } from '../middleware/upload.js'

const router = Router()
const admin = [authenticate, requireAdmin]
const pdf = uploadPdf('announcements', 'pdf')

// Public (optionalAuth lets admins request ?scope=all).
router.get('/', optionalAuth, validate(listQuery), announcementController.list)
router.get('/:id', validate(idParam), announcementController.get)

// Admin writes (multipart: fields + optional pdf).
router.post('/', ...admin, pdf, validate(announcementValidators.create), announcementController.create)
router.put('/:id', ...admin, pdf, validate([...idParam, ...announcementValidators.update]), announcementController.update)
router.delete('/:id', ...admin, validate(idParam), announcementController.remove)

export default router
