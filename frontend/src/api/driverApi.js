import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api'

export const api = axios.create({
  baseURL: API_BASE_URL
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem('access_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.setItem('session_expired', '1')
      localStorage.removeItem('access_token')
      localStorage.removeItem('auth_user')
      window.location.href = '/login'
    }

    return Promise.reject(err)
  }
)

export const getDrivers = ({ search, status, skip = 0, limit = 20 } = {}) =>
  api.get('/drivers', {
    params: { search, status, skip, limit }
  })

export const getDriver = (id) =>
  api.get(`/drivers/${id}`)

export const createDriver = (data) =>
  api.post('/drivers', data)

export const updateDriver = (id, data) =>
  api.put(`/drivers/${id}`, data)

export const deleteDriver = (id) =>
  api.delete(`/drivers/${id}`)

export const linkDriverUser = (id, user_id) =>
  api.patch(`/drivers/${id}/link-user`, { user_id })

export const getDriverLicenses = (id) =>
  api.get(`/drivers/${id}/licenses`)
