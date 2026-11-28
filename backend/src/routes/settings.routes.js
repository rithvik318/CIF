import { Router } from 'express'
import { settingsController } from '../controllers/settings.controller.js'
import { settingsValidators } from '../validations/settings.validation.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireAdmin } from '../middleware/authorize.js'

const router = Router()
const admin = [authenticate, requireAdmin]

// Public reads (frontend footer / payment page need bank + contact settings).
router.get('/', settingsController.list)
router.get('/:key', validate(settingsValidators.keyParam), settingsController.get)

// Admin writes.
router.put('/', ...admin, validate(settingsValidators.upsertMany), settingsController.upsertMany)
router.put('/:key', ...admin, validate(settingsValidators.upsertOne), settingsController.upsertOne)
router.delete('/:key', ...admin, validate(settingsValidators.keyParam), settingsController.remove)

export default router
