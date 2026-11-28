import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { lookupModel } from '../models/lookup.model.js'

// Read-only reference data (seeded, static). Public reads — the frontend needs
// these to populate the instrument-type dropdown and the pricing grid.
export const lookupController = {
  instrumentTypes: asyncHandler(async (req, res) => {
    const data = await lookupModel.instrumentTypes()
    return sendResponse(res, { data, message: 'Instrument types.' })
  }),
  instituteTypes: asyncHandler(async (req, res) => {
    const data = await lookupModel.instituteTypes()
    return sendResponse(res, { data, message: 'Institute types.' })
  }),
  academicCategories: asyncHandler(async (req, res) => {
    const data = await lookupModel.academicCategories()
    return sendResponse(res, { data, message: 'Academic categories.' })
  }),
}

export default lookupController
