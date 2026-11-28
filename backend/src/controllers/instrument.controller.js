import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { instrumentService } from '../services/instrument.service.js'

export const instrumentController = {
  list: asyncHandler(async (req, res) => {
    const { data, meta } = await instrumentService.list(req.query)
    return sendResponse(res, { data, meta, message: 'Instrument services.' })
  }),
  get: asyncHandler(async (req, res) => {
    const data = await instrumentService.get(req.params.id)
    return sendResponse(res, { data, message: 'Instrument service.' })
  }),
  create: asyncHandler(async (req, res) => {
    const data = await instrumentService.create(req.body, req.files || [])
    return sendResponse(res, { data, message: 'Instrument service created.', status: HTTP_STATUS.CREATED })
  }),
  update: asyncHandler(async (req, res) => {
    const data = await instrumentService.update(req.params.id, req.body, req.files || [])
    return sendResponse(res, { data, message: 'Instrument service updated.' })
  }),
  removeImage: asyncHandler(async (req, res) => {
    const data = await instrumentService.removeImage(req.params.id, req.params.imageId)
    return sendResponse(res, { data, message: 'Image removed.' })
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await instrumentService.remove(req.params.id)
    return sendResponse(res, { data, message: 'Instrument service deleted.' })
  }),
}

export default instrumentController
