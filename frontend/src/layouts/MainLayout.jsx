import { useLocation, useNavigate } from 'react-router-dom'
import LanguageSwitcher from '../components/LanguageSwitcher'
import NotificationBell from '../components/NotificationBell'
import { Button, EmptyState } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { canAccessDriverPortal, canViewAnyReport, hasAllPermissions } from '../utils/permissions'

const MENU_ITEMS = [
  {
    labelKey: 'menu.myPortal',
    path: '/driver-portal',
    isVisible: canAccessDriverPortal,
    isActive: (pathname) => pathname.startsWith('/driver-portal')
  },
  {
    labelKey: 'menu.dashboard',
    path: '/dashboard',
    requiredPermissions: ['dashboard.view'],
    isActive: (pathname) => pathname.startsWith('/dashboard')
  },
  {
    labelKey: 'menu.reports',
    path: '/reports',
    isVisible: canViewAnyReport,
    isActive: (pathname) => pathname.startsWith('/reports')
  },
  {
    labelKey: 'menu.drivers',
    path: '/drivers',
    requiredPermissions: ['driver.view'],
    isActive: (pathname) => pathname.startsWith('/drivers')
  },
  {
    labelKey: 'menu.payrollPeriods',
    path: '/payroll/periods',
    requiredPermissions: ['payroll.view'],
    isActive: (pathname) => pathname.startsWith('/payroll/periods') || pathname.startsWith('/payrolls')
  },
  {
    labelKey: 'menu.attendance',
    path: '/attendance',
    requiredPermissions: ['attendance.view'],
    isActive: (pathname) => pathname.startsWith('/attendance')
  },
  {
    labelKey: 'menu.schedule',
    path: '/schedule',
    requiredPermissions: ['schedule.view'],
    isActive: (pathname) => pathname.startsWith('/schedule')
  },
  {
    labelKey: 'menu.violations',
    path: '/violations',
    requiredPermissions: ['violation.view'],
    isActive: (pathname) => pathname.startsWith('/violations')
  },
  {
    labelKey: 'menu.trainingCourses',
    path: '/training/courses',
    requiredPermissions: ['training.view'],
    isActive: (pathname) => pathname.startsWith('/training/courses')
  },
  {
    labelKey: 'menu.trainingResults',
    path: '/training/results',
    requiredPermissions: ['training.view'],
    isActive: (pathname) => pathname.startsWith('/training/results')
  },
  {
    labelKey: 'menu.driverEvaluations',
    path: '/training/evaluations',
    requiredPermissions: ['evaluation.view'],
    isActive: (pathname) => pathname.startsWith('/training/evaluations')
  },
  {
    labelKey: 'menu.leaveRequests',
    path: '/leave-requests',
    requiredPermissions: ['leave.view'],
    isActive: (pathname) => pathname.startsWith('/leave-requests')
  }
]

export default function MainLayout({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { t } = useI18n()
  const visibleItems = MENU_ITEMS.filter((item) => (
    item.isVisible
      ? item.isVisible(user)
      : hasAllPermissions(user, item.requiredPermissions)
  ))

  function handleLogout() {
    logout()
    localStorage.removeItem('session_expired')
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-white/95 border-b md:border-b-0 md:border-r border-gray-200 md:sticky md:top-0 md:h-screen md:flex md:flex-col shadow-sm md:shadow-none">
        <div className="p-5 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-sm font-semibold text-white shadow-sm">
              DM
            </div>
            <div className="min-w-0">
              <div className="text-lg font-semibold text-gray-900 truncate">{t('layout.appName')}</div>
              <div className="text-xs text-gray-500 mt-0.5 truncate">{t('layout.operationsConsole')}</div>
            </div>
          </div>
        </div>

        <nav className="p-3 flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto md:flex-1">
          {visibleItems.map((item) => {
            const active = item.isActive(location.pathname)
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`text-left whitespace-nowrap rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'border-blue-100 bg-blue-50 text-blue-700 shadow-sm'
                    : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                {t(item.labelKey)}
              </button>
            )
          })}
          {visibleItems.length === 0 && (
            <EmptyState message={t('menu.noModules')} />
          )}
        </nav>
      </aside>

      <div className="flex-1 min-w-0 bg-gray-50">
        <header className="bg-white/95 border-b border-gray-200 px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-gray-900 truncate">
              {user?.fullName || t('layout.signedIn')}
            </div>
            {user?.role && (
              <span className="mt-1 inline-flex rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-600">
                {user.role}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <NotificationBell />
            <LanguageSwitcher />
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              {t('common.logout')}
            </Button>
          </div>
        </header>

        <main>{children}</main>
      </div>
    </div>
  )
}
