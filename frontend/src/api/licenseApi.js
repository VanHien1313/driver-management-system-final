import { api } from './driverApi'

export const getLicenses = (driverId) => api.get(`/drivers/${driverId}/licenses`)
export const createLicense = (driverId, data) => api.post(`/drivers/${driverId}/licenses`, data)
export const updateLicense = (driverId, licenseId, data) => api.put(`/drivers/${driverId}/licenses/${licenseId}`, data)
export const deleteLicense = (driverId, licenseId) => api.delete(`/drivers/${driverId}/licenses/${licenseId}`)
