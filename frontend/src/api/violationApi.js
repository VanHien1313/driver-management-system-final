import { api } from './driverApi'

export const getViolations = (params = {}) =>
  api.get('/violations', { params })

export const getViolation = (id) =>
  api.get(`/violations/${id}`)

export const createViolation = (data) =>
  api.post('/violations', data)

export const updateViolation = (id, data) =>
  api.put(`/violations/${id}`, data)

export const deleteViolation = (id) =>
  api.delete(`/violations/${id}`)

export const appealViolation = (id, data = {}) =>
  api.post(`/violations/${id}/appeal`, data)

export const resolveViolation = (id, data = {}) =>
  api.post(`/violations/${id}/resolve`, data)
