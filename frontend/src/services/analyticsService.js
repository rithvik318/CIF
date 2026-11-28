import { api } from './_client'

export const analyticsService = {
  // params: { from, to, granularity, instrumentId, instrumentTypeId, instituteTypeId }
  overview: async (params) => (await api.get('/admin/analytics', params)).data,
}
