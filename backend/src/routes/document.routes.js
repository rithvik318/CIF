import { Router } from 'express'
import { documentController } from '../controllers/document.controller.js'
import { adminApplicationValidators } from '../validations/adminApplication.validation.js'
import { idParam, docIdParam } from '../validations/common.validation.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireStudent } from '../middleware/authorize.js'

// Student document access (own applications only). Mounted at /applications as a
// second router; paths (/:id/documents...) don't collide with the Step-6 routes.
const router = Router()
const student = [authenticate, requireStudent]

router.get('/:id/documents', ...student, validate(idParam), documentController.list)
// Result-by-id must be declared before the generic :docType route.
router.get('/:id/documents/result/:docId/download', ...student, validate([...idParam, ...docIdParam]), documentController.downloadResult)
router.get('/:id/documents/:docType/download', ...student, validate([...idParam, ...adminApplicationValidators.docTypeParam]), documentController.download)

export default router
