import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { instrumentTypeService } from '../services/instrumentType.service.js'

export const instrumentTypeController = {
  list: asyncHandler(async (req, res) => {
    const data = await instrumentTypeService.list()
    return sendResponse(res, { data, message: 'Instrument types.' })
  }),
  create: asyncHandler(async (req, res) => {
    const data = await instrumentTypeService.create(req.body)
    return sendResponse(res, { data, message: 'Instrument type created.', status: HTTP_STATUS.CREATED })
  }),
  update: asyncHandler(async (req, res) => {
    const data = await instrumentTypeService.update(req.params.id, req.body)
    return sendResponse(res, { data, message: 'Instrument type updated.' })
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await instrumentTypeService.remove(req.params.id)
    return sendResponse(res, { data, message: 'Instrument type deleted.' })
  }),
  affected: asyncHandler(async (req, res) => {
    const data = await instrumentTypeService.affected(req.params.id)
    return sendResponse(res, { data, message: 'Affected instruments.' })
  }),
}

export default instrumentTypeController
