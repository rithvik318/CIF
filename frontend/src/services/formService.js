import { api } from './_client'

export const formService = {
  list: async (params) => {
    const r = await api.getPublic('/forms', params)
    return { items: r.data, meta: r.meta }
  },
  get: async (id) => (await api.getPublic(`/forms/${id}`)).data,
  // create/update take a FormData (fields + optional file).
  create: async (formData) => (await api.post('/forms', formData)).data,
  update: async (id, formData) => (await api.put(`/forms/${id}`, formData)).data,
  remove: async (id) => (await api.del(`/forms/${id}`)).data,
}
