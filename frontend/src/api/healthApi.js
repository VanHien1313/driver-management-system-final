import { api } from './driverApi'

export const getHealthRecords = (driverId) => api.get(`/drivers/${driverId}/health-records`)
export const createHealthRecord = (driverId, data) => api.post(`/drivers/${driverId}/health-records`, data)
export const updateHealthRecord = (driverId, recordId, data) => api.put(`/drivers/${driverId}/health-records/${recordId}`, data)
export const deleteHealthRecord = (driverId, recordId) => api.delete(`/drivers/${driverId}/health-records/${recordId}`)
