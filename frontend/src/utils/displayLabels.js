const STATUS_KEYS = {
  active: 'status.active',
  inactive: 'status.inactive',
  locked: 'status.locked',
  probation: 'status.probation',
  suspended: 'status.suspended',
  terminated: 'status.terminated',
  scheduled: 'status.scheduled',
  in_progress: 'status.inProgress',
  ongoing: 'status.ongoing',
  completed: 'status.completed',
  processing: 'status.processing',
  closed: 'status.closed',
  expired: 'status.expired',
  pending: 'status.pending',
  approved: 'status.approved',
  rejected: 'status.rejected',
  cancelled: 'status.cancelled',
  paid: 'status.paid',
  draft: 'status.draft',
  present: 'status.present',
  absent: 'status.absent',
  leave: 'status.leave',
  holiday: 'status.holiday',
  half_day: 'status.halfDay',
  pass: 'status.pass',
  fail: 'status.fail',
  open: 'status.open',
  resolved: 'status.resolved',
  appealed: 'status.appealed',
  dismissed: 'status.dismissed',
  light: 'status.light',
  medium: 'status.medium',
  severe: 'status.severe'
}

const LEAVE_TYPE_KEYS = {
  annual: 'leaveTypes.annual',
  sick: 'leaveTypes.sick',
  personal: 'leaveTypes.personal',
  maternity: 'leaveTypes.maternity',
  unpaid: 'leaveTypes.unpaid'
}

const LICENSE_STATUS_KEYS = {
  valid: 'licenseStatuses.valid',
  expired: 'licenseStatuses.expired',
  revoked: 'licenseStatuses.revoked'
}

const HEALTH_RESULT_KEYS = {
  pass: 'healthResults.pass',
  fail: 'healthResults.fail',
  recheck: 'healthResults.recheck'
}

const CONTRACT_TYPE_KEYS = {
  probation: 'contractTypes.probation',
  definite: 'contractTypes.definite',
  indefinite: 'contractTypes.indefinite'
}

const ASSIGNMENT_TYPE_KEYS = {
  shift: 'assignmentTypes.shift',
  standby: 'assignmentTypes.standby',
  training: 'assignmentTypes.training',
  admin: 'assignmentTypes.admin',
  other: 'assignmentTypes.other'
}

function translateValue(t, value, keys) {
  if (value === null || value === undefined || value === '') return '-'
  return keys[value] ? t(keys[value]) : String(value)
}

export function translateStatus(t, value) {
  return translateValue(t, value, STATUS_KEYS)
}

export function translateLeaveType(t, value) {
  return translateValue(t, value, LEAVE_TYPE_KEYS)
}

export function translateViolationLevel(t, value) {
  return translateValue(t, value, STATUS_KEYS)
}

export function translateResult(t, value) {
  return translateValue(t, value, STATUS_KEYS)
}

export function translateLicenseStatus(t, value) {
  return translateValue(t, value, LICENSE_STATUS_KEYS)
}

export function translateHealthResult(t, value) {
  return translateValue(t, value, HEALTH_RESULT_KEYS)
}

export function translateContractType(t, value) {
  return translateValue(t, value, CONTRACT_TYPE_KEYS)
}

export function translateAssignmentType(t, value) {
  return translateValue(t, value, ASSIGNMENT_TYPE_KEYS)
}
