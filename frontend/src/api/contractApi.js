import { api } from './driverApi'

export const getContracts = (driverId) => api.get(`/drivers/${driverId}/contracts`)
export const createContract = (driverId, data) => api.post(`/drivers/${driverId}/contracts`, data)
export const updateContract = (driverId, contractId, data) => api.put(`/drivers/${driverId}/contracts/${contractId}`, data)
export const deleteContract = (driverId, contractId) => api.delete(`/drivers/${driverId}/contracts/${contractId}`)
