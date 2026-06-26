import { createContext, useContext, useState, useEffect } from 'react'
import { api } from '../api/driverApi'

const AuthContext = createContext(null)

function normalizeUser(data) {
  const source = data?.user || data || {}
  const permissions = source.permissions ?? data?.permissions
  const normalizedPermissions = Array.isArray(permissions)
    ? permissions
    : permissions && typeof permissions === 'object'
      ? Object.values(permissions).filter((permission) => typeof permission === 'string')
      : []

  return {
    id: source.id ?? data?.user_id ?? null,
    username: source.username ?? data?.username ?? null,
    email: source.email ?? data?.email ?? null,
    fullName: source.full_name ?? source.fullName ?? data?.full_name ?? data?.fullName ?? null,
    role: source.role ?? data?.role ?? null,
    roleId: source.role_id ?? source.roleId ?? data?.role_id ?? data?.roleId ?? null,
    permissions: normalizedPermissions
  }
}

export function AuthProvider({ children }) {
  const [user, setUser]     = useState(null)
  const [token, setToken]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionExpired, setSessionExpired] = useState(false)

  useEffect(() => {
    let mounted = true
    const savedToken = localStorage.getItem('access_token')
    const savedUser = localStorage.getItem('auth_user')
    const expiredFlag = localStorage.getItem('session_expired')

    if (expiredFlag === '1') setSessionExpired(true)

    async function initializeAuth() {
      if (!savedToken) {
        if (mounted) setLoading(false)
        return
      }

      setToken(savedToken)

      try {
        const response = await api.get('/auth/me')
        const currentUser = normalizeUser(response.data)
        if (!mounted) return
        setUser(currentUser)
        localStorage.setItem('auth_user', JSON.stringify(currentUser))
      } catch (err) {
        if (!mounted) return
        if (err.response?.status === 401) {
          setToken(null)
          setUser(null)
          localStorage.removeItem('access_token')
          localStorage.removeItem('auth_user')
        } else if (savedUser) {
          try {
            setUser(JSON.parse(savedUser))
          } catch {
            setUser(null)
          }
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initializeAuth()

    return () => {
      mounted = false
    }
  }, [])

  function login(tokenData) {
    const userData = normalizeUser(tokenData)
    setToken(tokenData.access_token)
    setUser(userData)
    localStorage.setItem('access_token', tokenData.access_token)
    localStorage.setItem('auth_user', JSON.stringify(userData))
    return userData
  }

  function logout() {
    setToken(null)
    setUser(null)
    localStorage.removeItem('access_token')
    localStorage.removeItem('auth_user')
  }

  function clearSessionExpired() {
    setSessionExpired(false)
    localStorage.removeItem('session_expired')
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading, sessionExpired, clearSessionExpired }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
