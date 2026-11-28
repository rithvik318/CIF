import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { requireStudent } from '../middleware/authorize.js'
import { suggestionController } from '../controllers/suggestion.controller.js'

// Authenticated students submit anonymous suggestions.
const router = Router()
router.post('/', authenticate, requireStudent, suggestionController.submit)
export default router
