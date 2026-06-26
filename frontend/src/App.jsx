import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import PrivateRoute from './components/PrivateRoute'
import MainLayout from './layouts/MainLayout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import ReportsPage from './pages/ReportsPage'
import DriversPage from './pages/DriversPage'
import DriverDetailPage from './pages/DriverDetailPage'
import DriverProfileUpdateRequestsPage from './pages/DriverProfileUpdateRequestsPage'
import PayrollPeriodsPage from './pages/PayrollPeriodsPage'
import PayrollSummaryPage from './pages/PayrollSummaryPage'
import PayrollDetailPage from './pages/PayrollDetailPage'
import AttendancePage from './pages/AttendancePage'
import ViolationsPage from './pages/ViolationsPage'
import TrainingCoursesPage from './pages/TrainingCoursesPage'
import TrainingResultsPage from './pages/TrainingResultsPage'
import DriverEvaluationsPage from './pages/DriverEvaluationsPage'
import LeaveRequestsPage from './pages/LeaveRequestsPage'
import ForbiddenPage from './pages/ForbiddenPage'
import DriverPortalPage from './pages/DriverPortalPage'
import SchedulePage from './pages/SchedulePage'
import NotificationsPage from './pages/NotificationsPage'
import { useI18n } from './i18n'
import { getDefaultAuthorizedPath } from './utils/permissions'

function HomeRedirect() {
  const { user, loading } = useAuth()
  const { t } = useI18n()

  if (loading) {
    return <div className="flex items-center justify-center h-screen">{t('common.loading')}</div>
  }

  return <Navigate to={user ? getDefaultAuthorizedPath(user) : '/login'} replace />
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={
            <PrivateRoute requiredPermissions={['dashboard.view']}>
              <MainLayout>
                <DashboardPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/reports" element={
            <PrivateRoute requiredPermissions={['report.view']}>
              <MainLayout>
                <ReportsPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/drivers" element={
            <PrivateRoute requiredPermissions={['driver.view']}>
              <MainLayout>
                <DriversPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/drivers/:id" element={
            <PrivateRoute requiredPermissions={['driver.view']}>
              <MainLayout>
                <DriverDetailPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/payroll/periods" element={
            <PrivateRoute requiredPermissions={['payroll.view']}>
              <MainLayout>
                <PayrollPeriodsPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/payroll/periods/:periodId" element={
            <PrivateRoute requiredPermissions={['payroll.view']}>
              <MainLayout>
                <PayrollSummaryPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/payrolls/:payrollId" element={
            <PrivateRoute requiredPermissions={['payroll.view']}>
              <MainLayout>
                <PayrollDetailPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/attendance" element={
            <PrivateRoute requiredPermissions={['attendance.view']}>
              <MainLayout>
                <AttendancePage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/violations" element={
            <PrivateRoute requiredPermissions={['violation.view']}>
              <MainLayout>
                <ViolationsPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/training/courses" element={
            <PrivateRoute requiredPermissions={['training.view']}>
              <MainLayout>
                <TrainingCoursesPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/training/results" element={
            <PrivateRoute requiredPermissions={['training.view']}>
              <MainLayout>
                <TrainingResultsPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/training/evaluations" element={
            <PrivateRoute requiredPermissions={['evaluation.view']}>
              <MainLayout>
                <DriverEvaluationsPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/leave-requests" element={
            <PrivateRoute requiredPermissions={['leave.view']}>
              <MainLayout>
                <LeaveRequestsPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/schedule" element={
            <PrivateRoute requiredPermissions={['schedule.view']}>
              <MainLayout>
                <SchedulePage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/notifications" element={
            <PrivateRoute>
              <MainLayout>
                <NotificationsPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/driver-portal" element={
            <PrivateRoute>
              <MainLayout>
                <DriverPortalPage />
              </MainLayout>
            </PrivateRoute>
          } />
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/forbidden" element={
            <PrivateRoute>
              <ForbiddenPage />
            </PrivateRoute>
          } />
          <Route path="/unauthorized" element={<Navigate to="/forbidden" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
