import { api } from './_client'

export const galleryService = {
  list: async (params) => {
    const r = await api.getPublic('/gallery', params)
    return { items: r.data, meta: r.meta }
  },
  get: async (id) => (await api.getPublic(`/gallery/${id}`)).data,
  // create/update take a FormData (fields + optional file).
  create: async (formData) => (await api.post('/gallery', formData)).data,
  update: async (id, formData) => (await api.put(`/gallery/${id}`, formData)).data,
  remove: async (id) => (await api.del(`/gallery/${id}`)).data,
}
