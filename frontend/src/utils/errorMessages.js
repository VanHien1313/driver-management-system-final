const ERROR_KEY_BY_CODE = {
  LEAVE_DATE_OVERLAP: 'errors.leaveDateOverlap',
  DRIVER_PROFILE_NOT_FOUND: 'errors.driverProfileNotFound',
  DRIVER_PROFILE_LINK_CONFLICT: 'errors.driverProfileConflict',
  INVALID_REPORT_QUERY: 'errors.invalidReportQuery',
  REPORT_EXPORT_TOO_LARGE: 'errors.reportExportTooLarge',
  REPORT_EXPORT_FAILED: 'errors.reportExportFailed',
  REPORT_PDF_EXPORT_FAILED: 'errors.reportPdfExportFailed',
  NOT_AUTHENTICATED: 'errors.notAuthenticated',
  PERMISSION_DENIED: 'errors.permissionDenied',
  MY_LEAVE_REQUEST_NOT_FOUND: 'errors.myLeaveRequestNotFound',
  MY_LEAVE_REQUEST_NOT_PENDING: 'errors.myLeaveRequestNotPending',
  MY_LEAVE_REQUEST_UPDATE_EMPTY: 'errors.myLeaveRequestUpdateEmpty',
  UPDATE_MY_LEAVE_REQUEST_FAILED: 'errors.updateMyLeaveRequestFailed',
  DELETE_MY_LEAVE_REQUEST_FAILED: 'errors.deleteMyLeaveRequestFailed',
  MY_PAYROLL_NOT_FOUND: 'errors.myPayrollNotFound',
  GET_MY_PAYROLL_FAILED: 'errors.getMyPayrollFailed',
  GET_MY_PAYSLIP_FAILED: 'errors.getMyPayslipFailed',
  MY_VIOLATION_NOT_FOUND: 'errors.myViolationNotFound',
  MY_VIOLATION_NOT_APPEALABLE: 'errors.myViolationNotAppealable',
  MY_VIOLATION_APPEAL_REASON_REQUIRED: 'errors.myViolationAppealReasonRequired',
  APPEAL_MY_VIOLATION_FAILED: 'errors.appealMyViolationFailed',
  MY_ASSIGNMENT_NOT_FOUND: 'errors.myAssignmentNotFound',
  MY_SCHEDULE_DATE_RANGE_INVALID: 'errors.myScheduleDateRangeInvalid',
  GET_MY_SCHEDULE_FAILED: 'errors.getMyScheduleFailed',
  GET_MY_ASSIGNMENT_FAILED: 'errors.getMyAssignmentFailed',
  WORK_SHIFT_NOT_FOUND: 'errors.workShiftNotFound',
  WORK_SHIFT_CODE_EXISTS: 'errors.workShiftCodeExists',
  WORK_SHIFT_IN_USE: 'errors.workShiftInUse',
  WORK_SHIFT_UPDATE_EMPTY: 'errors.workShiftUpdateEmpty',
  CREATE_WORK_SHIFT_FAILED: 'errors.createWorkShiftFailed',
  UPDATE_WORK_SHIFT_FAILED: 'errors.updateWorkShiftFailed',
  DELETE_WORK_SHIFT_FAILED: 'errors.deleteWorkShiftFailed',
  GET_WORK_SHIFTS_FAILED: 'errors.getWorkShiftsFailed',
  GET_WORK_SHIFT_FAILED: 'errors.getWorkShiftFailed',
  DRIVER_ASSIGNMENT_NOT_FOUND: 'errors.driverAssignmentNotFound',
  DRIVER_ASSIGNMENT_UPDATE_EMPTY: 'errors.driverAssignmentUpdateEmpty',
  DRIVER_ASSIGNMENT_TIME_INVALID: 'errors.driverAssignmentTimeInvalid',
  DRIVER_ASSIGNMENT_OVERLAP: 'errors.driverAssignmentOverlap',
  DRIVER_ASSIGNMENT_LEAVE_CONFLICT: 'errors.driverAssignmentLeaveConflict',
  DRIVER_ASSIGNMENT_STATUS_INVALID: 'errors.driverAssignmentStatusInvalid',
  DRIVER_ASSIGNMENT_NOT_DELETABLE: 'errors.driverAssignmentNotDeletable',
  DRIVER_NOT_FOUND: 'errors.driverNotFound',
  DRIVER_NOT_ASSIGNABLE: 'errors.driverNotAssignable',
  WORK_SHIFT_INACTIVE: 'errors.workShiftInactive',
  GET_DRIVER_ASSIGNMENTS_FAILED: 'errors.getDriverAssignmentsFailed',
  GET_DRIVER_ASSIGNMENT_FAILED: 'errors.getDriverAssignmentFailed',
  CREATE_DRIVER_ASSIGNMENT_FAILED: 'errors.createDriverAssignmentFailed',
  UPDATE_DRIVER_ASSIGNMENT_FAILED: 'errors.updateDriverAssignmentFailed',
  DELETE_DRIVER_ASSIGNMENT_FAILED: 'errors.deleteDriverAssignmentFailed'
}

function getErrorData(error) {
  return error?.response?.data || {}
}

export function getErrorCode(error) {
  return getErrorData(error).code || null
}

export function getBackendMessage(error) {
  return getBackendMessageFromData(getErrorData(error))
}

export function getBackendMessageFromData(data) {
  if (data.message) return data.message
  if (data.detail?.message) return data.detail.message
  if (typeof data.detail === 'string') return data.detail
  return null
}

export function getErrorMessageFromData(data, t) {
  const validationErrors = Array.isArray(data?.errors)
    ? data.errors
    : Array.isArray(data?.detail) ? data.detail : null

  if (validationErrors) {
    return validationErrors
      .map((item) => `${item.field || item.loc?.[item.loc.length - 1] || 'field'}: ${item.message || item.msg || t('common.somethingWentWrong')}`)
      .join('; ')
  }

  const code = data?.code || null
  if (code && ERROR_KEY_BY_CODE[code]) {
    return t(ERROR_KEY_BY_CODE[code])
  }

  const backendMessage = getBackendMessageFromData(data || {})
  if (backendMessage) return backendMessage

  return t('common.somethingWentWrong')
}

export function getErrorMessage(error, t) {
  const data = getErrorData(error)
  if (!error?.response && error?.message) {
    return t('errors.networkError')
  }

  return getErrorMessageFromData(data, t)
}
