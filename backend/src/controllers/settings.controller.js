import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { settingsService } from '../services/settings.service.js'

export const settingsController = {
  list: asyncHandler(async (req, res) => {
    const data = await settingsService.list()
    return sendResponse(res, { data, message: 'Settings.' })
  }),

  get: asyncHandler(async (req, res) => {
    const data = await settingsService.get(req.params.key)
    return sendResponse(res, { data, message: 'Setting.' })
  }),

  upsertOne: asyncHandler(async (req, res) => {
    const data = await settingsService.upsertOne(req.params.key, req.body)
    return sendResponse(res, { data, message: 'Setting saved.' })
  }),

  upsertMany: asyncHandler(async (req, res) => {
    const data = await settingsService.upsertMany(req.body.items)
    return sendResponse(res, { data, message: 'Settings saved.' })
  }),

  remove: asyncHandler(async (req, res) => {
    const data = await settingsService.remove(req.params.key)
    return sendResponse(res, { data, message: 'Setting deleted.', status: HTTP_STATUS.OK })
  }),
}

export default settingsController
