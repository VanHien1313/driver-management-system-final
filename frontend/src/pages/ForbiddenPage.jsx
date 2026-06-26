import { useNavigate } from 'react-router-dom'
import LanguageSwitcher from '../components/LanguageSwitcher'
import { Button, Card, ErrorState } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { getDefaultAuthorizedPath } from '../utils/permissions'

export default function ForbiddenPage() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { t } = useI18n()

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 relative">
      <div className="absolute top-6 right-6">
        <LanguageSwitcher />
      </div>
      <Card className="w-full max-w-md p-4">
        <ErrorState
          title={t('forbidden.title')}
          message={t('forbidden.message')}
          actions={(
            <>
              <Button onClick={() => navigate(getDefaultAuthorizedPath(user), { replace: true })}>
                {t('forbidden.goHome')}
              </Button>
              <Button variant="secondary" onClick={handleLogout}>
                {t('forbidden.logout')}
              </Button>
            </>
          )}
        />
      </Card>
    </div>
  )
}
