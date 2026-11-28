import { api } from './_client'

// Instrument administration owns pricing + job-order builder (sent as JSON
// strings inside the multipart FormData on create/update).
export const instrumentService = {
  list: async (params) => {
    const r = await api.getPublic('/instruments', params)
    return { items: r.data, meta: r.meta }
  },
  get: async (id) => (await api.getPublic(`/instruments/${id}`)).data,
  create: async (formData) => (await api.post('/instruments', formData)).data,
  update: async (id, formData) => (await api.put(`/instruments/${id}`, formData)).data,
  remove: async (id) => (await api.del(`/instruments/${id}`)).data,
  removeImage: async (id, imageId) => (await api.del(`/instruments/${id}/images/${imageId}`)).data,
}
