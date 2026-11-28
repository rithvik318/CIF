import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS, ROLES } from '../utils/constants.js'
import { announcementService } from '../services/announcement.service.js'

export const announcementController = {
  // Public list shows only currently-active announcements; an admin passing
  // ?scope=all sees every announcement (including expired) for management.
  list: asyncHandler(async (req, res) => {
    const activeOnly = !(req.user?.role === ROLES.ADMIN && req.query.scope === 'all')
    const { data, meta } = await announcementService.list(req.query, { activeOnly })
    return sendResponse(res, { data, meta, message: 'Announcements.' })
  }),

  get: asyncHandler(async (req, res) => {
    const data = await announcementService.get(req.params.id)
    return sendResponse(res, { data, message: 'Announcement.' })
  }),

  create: asyncHandler(async (req, res) => {
    const data = await announcementService.create(req.body, req.file)
    return sendResponse(res, { data, message: 'Announcement created.', status: HTTP_STATUS.CREATED })
  }),

  update: asyncHandler(async (req, res) => {
    const data = await announcementService.update(req.params.id, req.body, req.file)
    return sendResponse(res, { data, message: 'Announcement updated.' })
  }),

  remove: asyncHandler(async (req, res) => {
    const data = await announcementService.remove(req.params.id)
    return sendResponse(res, { data, message: 'Announcement deleted.' })
  }),
}

export default announcementController
