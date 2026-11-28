import { api } from './_client'

export const announcementService = {
  list: async (params) => {
    const r = await api.getPublic('/announcements', params)
    return { items: r.data, meta: r.meta }
  },
  get: async (id) => (await api.getPublic(`/announcements/${id}`)).data,
  // create/update take a FormData (fields + optional file).
  create: async (formData) => (await api.post('/announcements', formData)).data,
  update: async (id, formData) => (await api.put(`/announcements/${id}`, formData)).data,
  remove: async (id) => (await api.del(`/announcements/${id}`)).data,
}
