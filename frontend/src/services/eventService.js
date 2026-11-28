import { api } from './_client'

export const eventService = {
  list: async (params) => {
    const r = await api.getPublic('/events', params)
    return { items: r.data, meta: r.meta }
  },
  get: async (id) => (await api.getPublic(`/events/${id}`)).data,
  // create/update take a FormData (fields + optional file).
  create: async (formData) => (await api.post('/events', formData)).data,
  update: async (id, formData) => (await api.put(`/events/${id}`, formData)).data,
  remove: async (id) => (await api.del(`/events/${id}`)).data,
}
