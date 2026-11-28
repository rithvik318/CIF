import { Router } from 'express'
import { applicationController } from '../controllers/application.controller.js'
import { applicationValidators } from '../validations/application.validation.js'
import { idParam, listQuery } from '../validations/common.validation.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireStudent } from '../middleware/authorize.js'
import { uploadApplicationFiles } from '../middleware/upload.js'

const router = Router()
const student = [authenticate, requireStudent]

// Pre-submission helpers (student-scoped: price depends on the student's institute type).
router.get('/instruments/:instrumentId/price', ...student, validate(applicationValidators.instrumentIdParam), applicationController.getPrice)
router.get('/instruments/:instrumentId/job-order', ...student, validate(applicationValidators.instrumentIdParam), applicationController.getJobOrder)

// Submit (multipart: responses JSON + file_<id> job-order files). No payment.
router.post('/', ...student, uploadApplicationFiles, validate(applicationValidators.submit), applicationController.submit)

// Dashboard + details (own applications only).
router.get('/', ...student, validate(listQuery), applicationController.list)
router.post('/:id/pay', ...student, uploadApplicationFiles, validate([...idParam, ...applicationValidators.pay]), applicationController.payForApplication)
router.get('/:id/remarks', ...student, validate(idParam), applicationController.remarks)
router.get('/:id', ...student, validate(idParam), applicationController.detail)

export default router
