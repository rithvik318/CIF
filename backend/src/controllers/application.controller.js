import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { applicationService } from '../services/application.service.js'
import { applicationRemarkService } from '../services/applicationRemark.service.js'

export const applicationController = {
  remarks: asyncHandler(async (req, res) => {
    const data = await applicationRemarkService.listForStudent(req.user.id, req.params.id)
    return sendResponse(res, { data, message: 'Remarks.' })
  }),

  getPrice: asyncHandler(async (req, res) => {
    const data = await applicationService.getPrice(req.params.instrumentId, req.user.id, req.query.options)
    return sendResponse(res, { data, message: 'Price.' })
  }),

  getJobOrder: asyncHandler(async (req, res) => {
    const data = await applicationService.getJobOrder(req.params.instrumentId)
    return sendResponse(res, { data, message: 'Job order form.' })
  }),

  submit: asyncHandler(async (req, res) => {
    const data = await applicationService.submit(req.user.id, req.body, req.files || [])
    return sendResponse(res, { data, message: 'Application submitted.', status: HTTP_STATUS.CREATED })
  }),
  payForApplication: asyncHandler(async (req, res) => {
    const data = await applicationService.payForApplication(req.user.id, req.params.id, req.body, req.files || [])
    return sendResponse(res, { data, message: 'Payment submitted.' })
  }),

  list: asyncHandler(async (req, res) => {
    const { data, meta } = await applicationService.listForStudent(req.user.id, req.query)
    return sendResponse(res, { data, meta, message: 'Applications.' })
  }),

  detail: asyncHandler(async (req, res) => {
    const data = await applicationService.getDetailForStudent(req.user.id, req.params.id)
    return sendResponse(res, { data, message: 'Application.' })
  }),
}

export default applicationController
