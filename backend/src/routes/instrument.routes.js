import { Router } from 'express'
import { instrumentController } from '../controllers/instrument.controller.js'
import { instrumentValidators } from '../validations/instrument.validation.js'
import { idParam, listQuery } from '../validations/common.validation.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireAdmin } from '../middleware/authorize.js'
import { uploadImages } from '../middleware/upload.js'

const router = Router()
const admin = [authenticate, requireAdmin]
const images = uploadImages('instruments', 'images', 10)

// Public reads
router.get('/', validate(listQuery), instrumentController.list)
router.get('/:id', validate(idParam), instrumentController.get)

// Admin writes (multipart: fields + optional images[] + specifications JSON)
router.post('/', ...admin, images, validate(instrumentValidators.create), instrumentController.create)
router.put('/:id', ...admin, images, validate([...idParam, ...instrumentValidators.update]), instrumentController.update)
router.delete('/:id/images/:imageId', ...admin, validate(instrumentValidators.imageParam), instrumentController.removeImage)
router.delete('/:id', ...admin, validate(idParam), instrumentController.remove)

export default router
