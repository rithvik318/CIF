import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { peopleService } from '../services/people.service.js'

export const peopleController = {
  list: asyncHandler(async (req, res) => {
    const { data, meta } = await peopleService.list(req.query)
    return sendResponse(res, { data, meta, message: 'People.' })
  }),
  get: asyncHandler(async (req, res) => {
    const data = await peopleService.get(req.params.id)
    return sendResponse(res, { data, message: 'Person.' })
  }),
  create: asyncHandler(async (req, res) => {
    const data = await peopleService.create(req.body, req.file)
    return sendResponse(res, { data, message: 'Person created.', status: HTTP_STATUS.CREATED })
  }),
  update: asyncHandler(async (req, res) => {
    const data = await peopleService.update(req.params.id, req.body, req.file)
    return sendResponse(res, { data, message: 'Person updated.' })
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await peopleService.remove(req.params.id)
    return sendResponse(res, { data, message: 'Person deleted.' })
  }),
}

export default peopleController
