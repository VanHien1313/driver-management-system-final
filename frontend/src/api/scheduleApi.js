import { api } from './driverApi'

export const getWorkShifts = (params = {}) => api.get('/work-shifts', { params })
export const getWorkShift = (id) => api.get(`/work-shifts/${id}`)
export const createWorkShift = (data) => api.post('/work-shifts', data)
export const updateWorkShift = (id, data) => api.put(`/work-shifts/${id}`, data)
export const deleteWorkShift = (id) => api.delete(`/work-shifts/${id}`)

export const getDriverAssignments = (params = {}) => api.get('/driver-assignments', { params })
export const getDriverAssignment = (id) => api.get(`/driver-assignments/${id}`)
export const createDriverAssignment = (data) => api.post('/driver-assignments', data)
export const updateDriverAssignment = (id, data) => api.put(`/driver-assignments/${id}`, data)
export const deleteDriverAssignment = (id) => api.delete(`/driver-assignments/${id}`)
