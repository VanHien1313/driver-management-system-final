import { api } from './driverApi'

export const getAttendanceRecords = (params = {}) =>
  api.get('/attendance', { params })

export const getAttendanceRecord = (id) =>
  api.get(`/attendance/${id}`)

export const createAttendance = (data) =>
  api.post('/attendance', data)

export const updateAttendance = (id, data) =>
  api.put(`/attendance/${id}`, data)

export const deleteAttendance = (id) =>
  api.delete(`/attendance/${id}`)

export const upsertAttendance = (data) =>
  api.post('/attendance/upsert', data)
