import { api } from './_client'

// Read-only seeded reference data (instrument types, institute types).
export const lookupService = {
  getInstrumentTypes: async () => (await api.getPublic('/instrument-types')).data,
  getInstituteTypes: async () => (await api.getPublic('/institute-types')).data,
  getAcademicCategories: async () => (await api.getPublic('/academic-categories')).data,
}
