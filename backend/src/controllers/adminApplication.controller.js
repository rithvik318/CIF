import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { adminApplicationService } from '../services/adminApplication.service.js'
import { applicationRemarkService } from '../services/applicationRemark.service.js'

export const adminApplicationController = {
  list: asyncHandler(async (req, res) => {
    const { data, meta } = await adminApplicationService.list(req.query)
    return sendResponse(res, { data, meta, message: 'Applications.' })
  }),
  detail: asyncHandler(async (req, res) => {
    const data = await adminApplicationService.detail(req.params.id)
    return sendResponse(res, { data, message: 'Application.' })
  }),
  updateStatus: asyncHandler(async (req, res) => {
    const data = await adminApplicationService.updateStatus(req.params.id, req.body, req.user.id)
    return sendResponse(res, { data, message: 'Status updated.' })
  }),
  uploadResult: asyncHandler(async (req, res) => {
    const data = await adminApplicationService.uploadResult(req.params.id, req.files, req.user.id, req.body)
    return sendResponse(res, { data, message: 'Result uploaded.' })
  }),
  verifyPayment: asyncHandler(async (req, res) => {
    const data = await adminApplicationService.verifyPayment(req.params.id, req.user.id)
    return sendResponse(res, { data, message: 'Payment verified.' })
  }),
  rejectPayment: asyncHandler(async (req, res) => {
    const data = await adminApplicationService.rejectPayment(req.params.id, req.user.id, req.body.reason)
    return sendResponse(res, { data, message: 'Payment rejected.' })
  }),
  addRemark: asyncHandler(async (req, res) => {
    const data = await applicationRemarkService.add(req.params.id, req.user.id, req.body.body)
    return sendResponse(res, { data, message: 'Remark added.' })
  }),
  listRemarks: asyncHandler(async (req, res) => {
    const data = await applicationRemarkService.listForAdmin(req.params.id)
    return sendResponse(res, { data, message: 'Remarks.' })
  }),
  dashboard: asyncHandler(async (req, res) => {
    const data = await adminApplicationService.dashboardStats()
    return sendResponse(res, { data, message: 'Dashboard.' })
  }),
}

export default adminApplicationController
