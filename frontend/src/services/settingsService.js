import { api } from './_client'

export const settingsService = {
  list: async () => (await api.getPublic('/settings')).data,
  get: async (key) => (await api.getPublic(`/settings/${key}`)).data,
  upsert: async (key, body) => (await api.put(`/settings/${key}`, body)).data,
  bulkUpsert: async (items) => (await api.put('/settings', { items })).data,
  remove: async (key) => (await api.del(`/settings/${key}`)).data,
}
