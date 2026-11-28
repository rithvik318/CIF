import asyncHandler from '../utils/asyncHandler.js'
import { sendResponse } from '../utils/ApiResponse.js'
import { documentService } from '../services/document.service.js'

// Shared by student (own) and admin (any) routers; ownership is enforced in the
// service based on req.user.role.
export const documentController = {
  list: asyncHandler(async (req, res) => {
    const data = await documentService.listForApplication(req.params.id, req.user)
    return sendResponse(res, { data, message: 'Documents.' })
  }),

  download: asyncHandler(async (req, res) => {
    const { absPath, downloadName } = await documentService.resolveDownload({
      applicationId: req.params.id,
      docType: req.params.docType,
      requester: req.user,
    })
    return res.download(absPath, downloadName)
  }),

  // Q-7: download a single result document by id.
  downloadResult: asyncHandler(async (req, res) => {
    const { absPath, downloadName } = await documentService.resolveResultById({
      applicationId: req.params.id,
      docId: req.params.docId,
      requester: req.user,
    })
    return res.download(absPath, downloadName)
  }),
}

export default documentController
