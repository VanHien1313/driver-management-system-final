import { api } from './driverApi'

export const getLeaveRequests = (params = {}) =>
  api.get('/leave-requests', { params })

export const getLeaveRequest = (id) =>
  api.get(`/leave-requests/${id}`)

export const createLeaveRequest = (data) =>
  api.post('/leave-requests', data)

export const updateLeaveRequest = (id, data) =>
  api.put(`/leave-requests/${id}`, data)

export const deleteLeaveRequest = (id) =>
  api.delete(`/leave-requests/${id}`)

export const approveLeaveRequest = (id, data = {}) =>
  api.post(`/leave-requests/${id}/approve`, data)

export const rejectLeaveRequest = (id, data = {}) =>
  api.post(`/leave-requests/${id}/reject`, data)
