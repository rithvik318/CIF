import { Router } from 'express'
import { galleryController } from '../controllers/gallery.controller.js'
import { galleryValidators } from '../validations/gallery.validation.js'
import { idParam, listQuery } from '../validations/common.validation.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireAdmin } from '../middleware/authorize.js'
import { uploadImage } from '../middleware/upload.js'

const router = Router()
const admin = [authenticate, requireAdmin]
const image = uploadImage('gallery', 'image')

router.get('/', validate(listQuery), galleryController.list)
router.get('/:id', validate(idParam), galleryController.get)
router.post('/', ...admin, image, validate(galleryValidators.create), galleryController.create)
router.put('/:id', ...admin, image, validate([...idParam, ...galleryValidators.update]), galleryController.update)
router.delete('/:id', ...admin, validate(idParam), galleryController.remove)

export default router
