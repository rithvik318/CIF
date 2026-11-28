import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { formService } from '../services/form.service.js'

export const formController = {
  list: asyncHandler(async (req, res) => {
    const { data, meta } = await formService.list(req.query)
    return sendResponse(res, { data, meta, message: 'Forms.' })
  }),
  get: asyncHandler(async (req, res) => {
    const data = await formService.get(req.params.id)
    return sendResponse(res, { data, message: 'Form.' })
  }),
  create: asyncHandler(async (req, res) => {
    const data = await formService.create(req.body, req.file)
    return sendResponse(res, { data, message: 'Form created.', status: HTTP_STATUS.CREATED })
  }),
  update: asyncHandler(async (req, res) => {
    const data = await formService.update(req.params.id, req.body, req.file)
    return sendResponse(res, { data, message: 'Form updated.' })
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await formService.remove(req.params.id)
    return sendResponse(res, { data, message: 'Form deleted.' })
  }),
}

export default formController
