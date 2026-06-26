import { api } from './driverApi'

export const getProfileUpdateRequests = (params = {}) =>
  api.get('/drivers/profile-update-requests', { params })

export const getProfileUpdateRequestDetail = (id) =>
  api.get(`/drivers/profile-update-requests/${id}`)

export const approveProfileUpdateRequest = (id, payload) =>
  api.post(`/drivers/profile-update-requests/${id}/approve`, payload)

export const rejectProfileUpdateRequest = (id, payload) =>
  api.post(`/drivers/profile-update-requests/${id}/reject`, payload)
