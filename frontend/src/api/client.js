import axios from 'axios'

const api = axios.create({ baseURL: '/api', timeout: 30000 })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('aquanova_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(response => response, error => {
  const requestUrl = error.config?.url || ''
  const isAuthRequest = /\/auth\/(login|register)$/.test(requestUrl)
  if (error.response?.status === 401
      && !isAuthRequest
      && localStorage.getItem('aquanova_token')) {
    localStorage.removeItem('aquanova_token')
    localStorage.removeItem('aquanova_auth')
    if (window.location.pathname !== '/login') {
      window.location.assign('/login?expired=1')
    }
  }
  return Promise.reject(error)
})

export default api
