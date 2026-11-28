import { Router } from 'express'
import { peopleController } from '../controllers/people.controller.js'
import { peopleValidators } from '../validations/people.validation.js'
import { idParam, listQuery } from '../validations/common.validation.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireAdmin } from '../middleware/authorize.js'
import { uploadImage } from '../middleware/upload.js'

const router = Router()
const admin = [authenticate, requireAdmin]
const photo = uploadImage('people', 'photo')

router.get('/', validate(listQuery), peopleController.list)
router.get('/:id', validate(idParam), peopleController.get)
router.post('/', ...admin, photo, validate(peopleValidators.create), peopleController.create)
router.put('/:id', ...admin, photo, validate([...idParam, ...peopleValidators.update]), peopleController.update)
router.delete('/:id', ...admin, validate(idParam), peopleController.remove)

export default router
