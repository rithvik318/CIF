import { api } from './_client'

export const instrumentTypeService = {
  list: async () => (await api.get('/admin/instrument-types')).data,
  create: async (body) => (await api.post('/admin/instrument-types', body)).data,
  update: async (id, body) => (await api.put(`/admin/instrument-types/${id}`, body)).data,
  affected: async (id) => (await api.get(`/admin/instrument-types/${id}/affected`)).data,
  remove: async (id) => (await api.del(`/admin/instrument-types/${id}`)).data,
}
