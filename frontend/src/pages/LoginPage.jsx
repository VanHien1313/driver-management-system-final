import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/driverApi'
import LanguageSwitcher from '../components/LanguageSwitcher'
import { useI18n } from '../i18n'
import { getErrorMessage } from '../utils/errorMessages'
import { getDefaultAuthorizedPath } from '../utils/permissions'

export default function LoginPage() {
  const [form, setForm]       = useState({ username: '', password: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const { login, sessionExpired, clearSessionExpired }  = useAuth()
  const navigate   = useNavigate()
  const { t } = useI18n()

  useEffect(() => {
    if (!sessionExpired) return
    const timer = setTimeout(() => {
      clearSessionExpired()
    }, 5000)
    return () => clearTimeout(timer)
  }, [sessionExpired, clearSessionExpired])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', form)
      const user = login(data)
      navigate(getDefaultAuthorizedPath(user), { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, t))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 relative">
      <div className="absolute top-6 right-6">
        <LanguageSwitcher />
      </div>
      <div className="bg-white rounded-xl border border-gray-200 p-8 w-full max-w-sm">
        <h1 className="text-xl font-semibold">{t('auth.loginTitle')}</h1>
        <p className="mt-1 mb-6 text-sm text-gray-500">{t('auth.subtitle')}</p>
        {sessionExpired && (
          <div className="bg-yellow-50 text-yellow-700 text-sm p-3 rounded-lg mb-4">
            {t('auth.sessionExpired')}
          </div>
        )}
        {error && <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg mb-4">{error}</div>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">{t('auth.username')}</label>
            <input type="text" value={form.username}
              onChange={e => setForm({...form, username: e.target.value})}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              placeholder={t('auth.username')} required />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">{t('auth.password')}</label>
            <input type="password" value={form.password}
              onChange={e => setForm({...form, password: e.target.value})}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              placeholder={t('auth.password')} required />
          </div>
          <button type="submit" disabled={loading}
            className="bg-blue-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
            {loading ? t('auth.loggingIn') : t('auth.login')}
          </button>
        </form>
      </div>
    </div>
  )
}
