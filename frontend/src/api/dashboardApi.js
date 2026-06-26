import { api } from './driverApi'

export const getDashboardSummary = (params = {}) =>
  api.get('/dashboard/summary', { params })
