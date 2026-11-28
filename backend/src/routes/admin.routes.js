import { Router } from 'express'
import { adminApplicationController } from '../controllers/adminApplication.controller.js'
import { documentController } from '../controllers/document.controller.js'
import { adminApplicationValidators } from '../validations/adminApplication.validation.js'
import { idParam, docIdParam, listQuery } from '../validations/common.validation.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireAdmin } from '../middleware/authorize.js'
import { suggestionController } from '../controllers/suggestion.controller.js'
import { instrumentTypeController } from '../controllers/instrumentType.controller.js'
import { analyticsController } from '../controllers/analytics.controller.js'
import { uploadResultFiles } from '../middleware/upload.js'

const router = Router()
const admin = [authenticate, requireAdmin]

// Dashboard support
router.get('/dashboard', ...admin, adminApplicationController.dashboard)

// Application management
router.get('/applications', ...admin, validate(listQuery), adminApplicationController.list)
router.get('/applications/:id', ...admin, validate(idParam), adminApplicationController.detail)
router.patch('/applications/:id/status', ...admin, validate([...idParam, ...adminApplicationValidators.updateStatus]), adminApplicationController.updateStatus)
router.post('/applications/:id/result', ...admin, uploadResultFiles('result', 10), validate(idParam), adminApplicationController.uploadResult)
// Payment verification (Q-3): admin-only.
router.post('/applications/:id/payment/verify', ...admin, validate(idParam), adminApplicationController.verifyPayment)
router.post('/applications/:id/payment/reject', ...admin, validate(idParam), adminApplicationController.rejectPayment)
router.get('/applications/:id/remarks', ...admin, validate(idParam), adminApplicationController.listRemarks)
router.post('/applications/:id/remarks', ...admin, validate(idParam), adminApplicationController.addRemark)

// Documents (any application)
router.get('/applications/:id/documents', ...admin, validate(idParam), documentController.list)
router.get('/applications/:id/documents/result/:docId/download', ...admin, validate([...idParam, ...docIdParam]), documentController.downloadResult)
router.get('/applications/:id/documents/:docType/download', ...admin, validate([...idParam, ...adminApplicationValidators.docTypeParam]), documentController.download)

// Suggestions (anonymous — no identity is ever returned)
router.get('/suggestions', ...admin, suggestionController.list)
router.get('/suggestions/:id', ...admin, suggestionController.view)
router.patch('/suggestions/:id', ...admin, suggestionController.setStatus)

// Instrument Types (centralised master data)
router.get('/instrument-types', ...admin, instrumentTypeController.list)
router.post('/instrument-types', ...admin, instrumentTypeController.create)
router.put('/instrument-types/:id', ...admin, instrumentTypeController.update)
router.get('/instrument-types/:id/affected', ...admin, instrumentTypeController.affected)
router.delete('/instrument-types/:id', ...admin, instrumentTypeController.remove)

// Analytics & decision-support dashboard (read-only aggregates)
router.get('/analytics', ...admin, analyticsController.overview)

export default router
