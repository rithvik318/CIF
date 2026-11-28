import { api } from './_client'

export const suggestionService = {
  // Student — anonymous submit
  submit: async (body) => (await api.post('/suggestions', body)).data,
  // Admin
  list: async (params) => (await api.get('/admin/suggestions', params)).data,
  view: async (id) => (await api.get(`/admin/suggestions/${id}`)).data,
  setStatus: async (id, status) => (await api.patch(`/admin/suggestions/${id}`, { status })).data,
}
