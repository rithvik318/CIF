import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { getHealth } from '../services/health.service.js'

// Thin controller: delegate to the service, shape the response.
export const health = asyncHandler(async (req, res) => {
  const data = await getHealth()
  const status = data.database === 'up' ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE
  return sendResponse(res, { data, message: 'CIF Portal API health', status })
})

export default { health }
