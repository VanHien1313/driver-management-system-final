import { api } from './driverApi'

export const getUsers = (search) => api.get('/users', { params: { search } })
