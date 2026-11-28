import { api } from './_client'

// Admin application management + dashboard (final step).
export const adminService = {
  dashboard: async () => (await api.get('/admin/dashboard')).data,
  listApplications: async (params) => {
    const r = await api.get('/admin/applications', params)
    return { items: r.data, meta: r.meta }
  },
  getApplication: async (id) => (await api.get(`/admin/applications/${id}`)).data,
  updateStatus: async (id, body) => (await api.patch(`/admin/applications/${id}/status`, body)).data,
  uploadResult: async (id, formData) => (await api.post(`/admin/applications/${id}/result`, formData)).data,
  listDocuments: async (id) => (await api.get(`/admin/applications/${id}/documents`)).data,
  // Q-3: admin payment verification.
  verifyPayment: async (id) => (await api.post(`/admin/applications/${id}/payment/verify`)).data,
  rejectPayment: async (id, reason) => (await api.post(`/admin/applications/${id}/payment/reject`, { reason })).data,
}
