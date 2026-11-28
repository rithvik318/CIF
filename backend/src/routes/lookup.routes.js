import { Router } from 'express'
import { lookupController } from '../controllers/lookup.controller.js'

// Tiny read-only endpoints exposing the existing seeded lookup tables.
// No auth (non-sensitive reference data), consistent with other public reads.
const router = Router()
router.get('/instrument-types', lookupController.instrumentTypes)
router.get('/institute-types', lookupController.instituteTypes)
router.get('/academic-categories', lookupController.academicCategories)

export default router
