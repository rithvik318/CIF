import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { galleryService } from '../services/gallery.service.js'

export const galleryController = {
  list: asyncHandler(async (req, res) => {
    const { data, meta } = await galleryService.list(req.query)
    return sendResponse(res, { data, meta, message: 'Gallery.' })
  }),
  get: asyncHandler(async (req, res) => {
    const data = await galleryService.get(req.params.id)
    return sendResponse(res, { data, message: 'Image.' })
  }),
  create: asyncHandler(async (req, res) => {
    const data = await galleryService.create(req.body, req.file)
    return sendResponse(res, { data, message: 'Image added.', status: HTTP_STATUS.CREATED })
  }),
  update: asyncHandler(async (req, res) => {
    const data = await galleryService.update(req.params.id, req.body, req.file)
    return sendResponse(res, { data, message: 'Image updated.' })
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await galleryService.remove(req.params.id)
    return sendResponse(res, { data, message: 'Image deleted.' })
  }),
}

export default galleryController
