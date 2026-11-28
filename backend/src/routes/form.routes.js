import { Router } from 'express'
import { formController } from '../controllers/form.controller.js'
import { formValidators } from '../validations/form.validation.js'
import { idParam, listQuery } from '../validations/common.validation.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireAdmin } from '../middleware/authorize.js'
import { uploadPdf } from '../middleware/upload.js'

const router = Router()
const admin = [authenticate, requireAdmin]
const pdf = uploadPdf('forms', 'pdf')

router.get('/', validate(listQuery), formController.list)
router.get('/:id', validate(idParam), formController.get)
router.post('/', ...admin, pdf, validate(formValidators.create), formController.create)
router.put('/:id', ...admin, pdf, validate([...idParam, ...formValidators.update]), formController.update)
router.delete('/:id', ...admin, validate(idParam), formController.remove)

export default router
