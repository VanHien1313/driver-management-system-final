import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { hasAllPermissions, hasAnyPermission } from '../utils/permissions'
import { LoadingState } from './ui'

export default function PrivateRoute({ children, requiredPermissions = [], requireAll = true }) {
  const { user, loading } = useAuth()
  const { t } = useI18n()
  if (loading) return <LoadingState message={t('common.loading')} />
  if (!user) return <Navigate to="/login" replace />

  const permitted = requireAll
    ? hasAllPermissions(user, requiredPermissions)
    : hasAnyPermission(user, requiredPermissions)

  if (!permitted) return <Navigate to="/forbidden" replace />

  return children
}
