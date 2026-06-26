import { api } from './driverApi'

export const getAttendanceReport = (params = {}) =>
  api.get('/reports/attendance', { params })

export const getPayrollReport = (params = {}) =>
  api.get('/reports/payroll', { params })

export const getLeaveReport = (params = {}) =>
  api.get('/reports/leave', { params })

export const getViolationsReport = (params = {}) =>
  api.get('/reports/violations', { params })

export const getTrainingResultsReport = (params = {}) =>
  api.get('/reports/training-results', { params })

export const exportAttendanceReport = (params = {}) =>
  api.get('/reports/attendance/export', { params, responseType: 'blob' })

export const exportPayrollReport = (params = {}) =>
  api.get('/reports/payroll/export', { params, responseType: 'blob' })

export const exportLeaveReport = (params = {}) =>
  api.get('/reports/leave/export', { params, responseType: 'blob' })

export const exportViolationsReport = (params = {}) =>
  api.get('/reports/violations/export', { params, responseType: 'blob' })

export const exportTrainingResultsReport = (params = {}) =>
  api.get('/reports/training-results/export', { params, responseType: 'blob' })

export const exportAttendanceReportPdf = (params = {}) =>
  api.get('/reports/attendance/export/pdf', { params, responseType: 'blob' })

export const exportPayrollReportPdf = (params = {}) =>
  api.get('/reports/payroll/export/pdf', { params, responseType: 'blob' })

export const exportLeaveReportPdf = (params = {}) =>
  api.get('/reports/leave/export/pdf', { params, responseType: 'blob' })

export const exportViolationsReportPdf = (params = {}) =>
  api.get('/reports/violations/export/pdf', { params, responseType: 'blob' })

export const exportTrainingResultsReportPdf = (params = {}) =>
  api.get('/reports/training-results/export/pdf', { params, responseType: 'blob' })
