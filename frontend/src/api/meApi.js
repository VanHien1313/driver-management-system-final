import { api } from './driverApi'

export const getMyProfile = () => api.get('/me/profile')

export const getMyAttendance = (params = {}) =>
  api.get('/me/attendance', { params })

export const getMySchedule = (params = {}) =>
  api.get('/me/schedule', { params })

export const getMyScheduleDetail = (id) =>
  api.get(`/me/schedule/${id}`)

export const getMyPayrolls = (params = {}) =>
  api.get('/me/payrolls', { params })

export const getMyLeaveRequests = (params = {}) =>
  api.get('/me/leave-requests', { params })

export const createMyLeaveRequest = (data) =>
  api.post('/me/leave-requests', data)

export const updateMyLeaveRequest = (id, payload) =>
  api.put(`/me/leave-requests/${id}`, payload)

export const cancelMyLeaveRequest = (id) =>
  api.delete(`/me/leave-requests/${id}`)

export const getMyPayrollDetail = (id) =>
  api.get(`/me/payrolls/${id}`)

export const downloadMyPayslip = (id) =>
  api.get(`/me/payrolls/${id}/payslip.pdf`, { responseType: 'blob' })

export const getMyTrainingResults = (params = {}) =>
  api.get('/me/training-results', { params })

export const getMyViolations = (params = {}) =>
  api.get('/me/violations', { params })

export const appealMyViolation = (id, payload) =>
  api.post(`/me/violations/${id}/appeal`, payload)

export const getMyProfileUpdateRequests = (params = {}) =>
  api.get('/me/profile-update-requests', { params })

export const createMyProfileUpdateRequest = (data) =>
  api.post('/me/profile-update-requests', data)

export const getMyProfileUpdateRequestDetail = (id) =>
  api.get(`/me/profile-update-requests/${id}`)

export const cancelMyProfileUpdateRequest = (id) =>
  api.post(`/me/profile-update-requests/${id}/cancel`)

export const getMyNotifications = (params = {}) =>
  api.get('/me/notifications', { params })

export const getMyUnreadNotificationCount = () =>
  api.get('/me/notifications/unread-count')

export const markMyNotificationAsRead = (id) =>
  api.post(`/me/notifications/${id}/read`)

export const markAllMyNotificationsAsRead = () =>
  api.post('/me/notifications/read-all')
