import { api } from './_client'

// Student application workflow (Step 6). Pricing + job-order retrieval are
// student-scoped; submission is multipart.
export const applicationService = {
  getPrice: async (instrumentId) => (await api.get(`/applications/instruments/${instrumentId}/price`)).data,
  getJobOrder: async (instrumentId) => (await api.get(`/applications/instruments/${instrumentId}/job-order`)).data,
  payForApplication: async (id, formData) => (await api.post(`/applications/${id}/pay`, formData)).data,
  submit: async (formData) => (await api.post('/applications', formData)).data,
  listMine: async (params) => {
    const r = await api.get('/applications', params)
    return { items: r.data, meta: r.meta }
  },
  getMine: async (id) => (await api.get(`/applications/${id}`)).data,
  listDocuments: async (id) => (await api.get(`/applications/${id}/documents`)).data,
}
