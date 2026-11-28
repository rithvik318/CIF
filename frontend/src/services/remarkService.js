import { api } from './_client'

export const remarkService = {
  // Admin
  listForAdmin: async (applicationId) => (await api.get(`/admin/applications/${applicationId}/remarks`)).data,
  add: async (applicationId, body) => (await api.post(`/admin/applications/${applicationId}/remarks`, { body })).data,
  // Student (opening marks them read)
  listForStudent: async (applicationId) => (await api.get(`/applications/${applicationId}/remarks`)).data,
}
