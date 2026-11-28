import { applicationService } from './applicationService'
import { authService } from './authService'

// Kept for backward-compatible call sites; delegates to the real endpoints.
export const jobOrderService = {
  getTemplate: (instrumentId) => applicationService.getJobOrder(instrumentId),
  getPrice: (instrumentId) => applicationService.getPrice(instrumentId),
  listMine: (params) => applicationService.listMine(params),
  getCurrentUser: () => authService.me(),
  submit: (formData) => applicationService.submit(formData),
}
