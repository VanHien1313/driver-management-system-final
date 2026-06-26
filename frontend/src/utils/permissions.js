const REPORT_DOMAIN_PERMISSIONS = [
  'attendance.view',
  'payroll.view',
  'leave.view',
  'violation.view',
  'training.view'
]

export function getUserPermissions(user) {
  const permissions = user?.permissions

  if (Array.isArray(permissions)) {
    return permissions.filter((permission) => typeof permission === 'string')
  }

  if (permissions && typeof permissions === 'object') {
    return Object.values(permissions).filter((permission) => typeof permission === 'string')
  }

  return []
}

export function hasPermission(user, permission) {
  return getUserPermissions(user).includes(permission)
}

export function hasAllPermissions(user, permissions = []) {
  return permissions.every((permission) => hasPermission(user, permission))
}

export function hasAnyPermission(user, permissions = []) {
  return permissions.some((permission) => hasPermission(user, permission))
}

export function canViewAnyReport(user) {
  return hasPermission(user, 'report.view') && hasAnyPermission(user, REPORT_DOMAIN_PERMISSIONS)
}

export function canAccessDriverPortal(user) {
  return typeof user?.role === 'string' && user.role.toUpperCase() === 'DRIVER'
}

export function getDefaultAuthorizedPath(user) {
  if (canAccessDriverPortal(user)) return '/driver-portal'
  if (hasPermission(user, 'dashboard.view')) return '/dashboard'
  if (hasPermission(user, 'driver.view')) return '/drivers'
  if (hasPermission(user, 'schedule.view')) return '/schedule'
  if (hasPermission(user, 'attendance.view')) return '/attendance'
  if (hasPermission(user, 'payroll.view')) return '/payroll/periods'
  if (canViewAnyReport(user)) return '/reports'
  if (hasPermission(user, 'training.view')) return '/training/courses'
  if (hasPermission(user, 'evaluation.view')) return '/training/evaluations'
  if (hasPermission(user, 'leave.view')) return '/leave-requests'
  if (hasPermission(user, 'violation.view')) return '/violations'
  return '/forbidden'
}
