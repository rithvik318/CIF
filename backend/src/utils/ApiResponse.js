import { HTTP_STATUS } from './constants.js'

// Consistent success envelope for every endpoint:
// { success: true, message, data, meta? }
export class ApiResponse {
  constructor(data = null, message = 'OK', meta = null) {
    this.success = true
    this.message = message
    this.data = data
    if (meta) this.meta = meta
  }
}

// Convenience sender: res | ApiResponse.send(res, data, message, status)
export function sendResponse(res, { data = null, message = 'OK', meta = null, status = HTTP_STATUS.OK } = {}) {
  return res.status(status).json(new ApiResponse(data, message, meta))
}

export default ApiResponse
