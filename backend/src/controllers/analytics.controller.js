import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { analyticsService } from '../services/analytics.service.js'

export const analyticsController = {
  // Single filter-aware analytics payload for the whole dashboard.
  overview: asyncHandler(async (req, res) => {
    const data = await analyticsService.overview(req.query)
    return sendResponse(res, { data, message: 'Analytics.' })
  }),
}

export default analyticsController
