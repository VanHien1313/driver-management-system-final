import { api } from './driverApi'

export const getPayrollPeriods = (params = {}) =>
  api.get('/payroll/periods', { params })

export const getPayrollPeriod = (id) =>
  api.get(`/payroll/periods/${id}`)

export const createPayrollPeriod = (data) =>
  api.post('/payroll/periods', data)

export const updatePayrollPeriod = (id, data) =>
  api.put(`/payroll/periods/${id}`, data)

export const deletePayrollPeriod = (id) =>
  api.delete(`/payroll/periods/${id}`)

export const closePayrollPeriod = (id) =>
  api.post(`/payroll/periods/${id}/close`)

export const generatePayroll = (periodId) =>
  api.post(`/payroll/periods/${periodId}/generate`)

export const getPayrollSummary = (periodId) =>
  api.get(`/payroll/periods/${periodId}/summary`)

export const getPayrolls = (params = {}) =>
  api.get('/payrolls', { params })

export const getPayroll = (id) =>
  api.get(`/payrolls/${id}`)

export const getPayrollItems = (id) =>
  api.get(`/payrolls/${id}/items`)

export const approvePayroll = (id, data = {}) =>
  api.post(`/payrolls/${id}/approve`, data)

export const rejectPayroll = (id, data = {}) =>
  api.post(`/payrolls/${id}/reject`, data)

export const markPayrollPaid = (id, data = {}) =>
  api.post(`/payrolls/${id}/mark-paid`, data)

export const getPayrollAudit = (id) =>
  api.get(`/payrolls/${id}/audit`)
