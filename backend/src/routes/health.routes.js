import { Router } from 'express'
import { health } from '../controllers/health.controller.js'

const router = Router()

// GET {API_PREFIX}/health
router.get('/', health)

export default router
