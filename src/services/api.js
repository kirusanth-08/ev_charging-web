import axios from 'axios'
import { createBrowserHistory } from 'history'

/**
 * Axios wrapper with:
 * - BaseURL via VITE_API_BASE_URL env or default
 * - Authorization header injection
 * - 401 handling
 */

export const history = createBrowserHistory()

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5108/api',
  timeout: 15000
})

export function setAuthToken(token) {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`
  } else {
    delete api.defaults.headers.common['Authorization']
  }
}

// Interceptor to e.g., handle 401 and refresh if needed
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      // Optionally clear auth and redirect to login
      // Avoid circular import by directly clearing localStorage
      localStorage.removeItem('auth')
      delete api.defaults.headers.common['Authorization']
      // Best-effort redirect
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

// Convenience API helpers used by pages

// Auth
export const AuthAPI = {
  login: (payload) => api.post('/auth/login', payload),
}

// EV Owners (Backoffice only)
export const OwnersAPI = {
  list: (params = {}) => api.get('/users', { params }), // filter/search via query params if backend supports
  create: (payload) => api.post('/users', payload),
  update: (nic, payload) => api.put(`/users/${encodeURIComponent(nic)}`, payload),
  remove: (nic) => api.delete(`/users/${encodeURIComponent(nic)}`),
  activate: (nic, active) => api.patch(`/users/${encodeURIComponent(nic)}/activation`, { active }),
}

// Stations (Backoffice + Operator)
export const StationsAPI = {
  list: (params = {}) => api.get('/stations', { params }),
  create: (payload) => api.post('/stations', payload),
  update: (id, payload) => api.put(`/stations/${id}`, payload),
  deactivate: (id) => api.post(`/stations/${id}/deactivate`), // server should block if active bookings exist
  updateSchedule: (id, payload) => api.put(`/stations/${id}/schedule`, payload),
}

// Bookings (Backoffice + Operator)
export const BookingsAPI = {
  list: (params = {}) => api.get('/bookings', { params }), // status filter: pending/approved/cancelled
  create: (payload) => api.post('/bookings', payload),
  update: (id, payload) => api.put(`/bookings/${id}`, payload),
  cancel: (id) => api.post(`/bookings/${id}/cancel`),
}