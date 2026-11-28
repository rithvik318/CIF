import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { suggestionService } from '../services/suggestion.service.js'

export const suggestionController = {
  // Student (authenticated) — anonymous submission.
  submit: asyncHandler(async (req, res) => {
    const data = await suggestionService.submit(req.user.id, req.body)
    return sendResponse(res, { data, message: data.message, status: HTTP_STATUS.CREATED })
  }),

  // Admin
  list: asyncHandler(async (req, res) => {
    const data = await suggestionService.list(req.query)
    return sendResponse(res, { data, message: 'Suggestions.' })
  }),
  view: asyncHandler(async (req, res) => {
    const data = await suggestionService.view(req.params.id)
    return sendResponse(res, { data, message: 'Suggestion.' })
  }),
  setStatus: asyncHandler(async (req, res) => {
    const data = await suggestionService.setStatus(req.params.id, req.body.status)
    return sendResponse(res, { data, message: 'Suggestion updated.' })
  }),
}

export default suggestionController
