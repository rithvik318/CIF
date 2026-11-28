import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { eventService } from '../services/event.service.js'

export const eventController = {
  list: asyncHandler(async (req, res) => {
    const { data, meta } = await eventService.list(req.query)
    return sendResponse(res, { data, meta, message: 'Events.' })
  }),
  get: asyncHandler(async (req, res) => {
    const data = await eventService.get(req.params.id)
    return sendResponse(res, { data, message: 'Event.' })
  }),
  create: asyncHandler(async (req, res) => {
    const data = await eventService.create(req.body, req.file)
    return sendResponse(res, { data, message: 'Event created.', status: HTTP_STATUS.CREATED })
  }),
  update: asyncHandler(async (req, res) => {
    const data = await eventService.update(req.params.id, req.body, req.file)
    return sendResponse(res, { data, message: 'Event updated.' })
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await eventService.remove(req.params.id)
    return sendResponse(res, { data, message: 'Event deleted.' })
  }),
}

export default eventController
