import { Router } from 'express'
import { eventController } from '../controllers/event.controller.js'
import { eventValidators } from '../validations/event.validation.js'
import { idParam, listQuery } from '../validations/common.validation.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireAdmin } from '../middleware/authorize.js'
import { uploadImage } from '../middleware/upload.js'

const router = Router()
const admin = [authenticate, requireAdmin]
const image = uploadImage('events', 'image')

router.get('/', validate(listQuery), eventController.list)
router.get('/:id', validate(idParam), eventController.get)
router.post('/', ...admin, image, validate(eventValidators.create), eventController.create)
router.put('/:id', ...admin, image, validate([...idParam, ...eventValidators.update]), eventController.update)
router.delete('/:id', ...admin, validate(idParam), eventController.remove)

export default router
