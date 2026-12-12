import axios, { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios'
import { storage } from './storage'
import { config } from './config'
import { isIdempotentMethod } from './http-methods'

const api = axios.create({
  baseURL: config.apiBaseUrl,
})

let refreshPromise: Promise<string> | null = null
let lastPermissionsSyncAt = 0

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const isAuthRequest =
    config.url?.includes('/auth/login') ||
    config.url?.includes('/auth/google') ||
    config.url?.includes('/auth/refresh')
  if (!isAuthRequest && storage.isSessionReplaced()) {
    window.location.replace('/login?reason=session-replaced')
    return Promise.reject(new axios.CanceledError('SESSION_REPLACED'))
  }
  const token = storage.getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    const url = response.config.url ?? ''
    const method = response.config.method?.toLowerCase()
    const isOwnPasswordChange =
      method !== 'get' &&
      (
        url.includes('/api/profile/change-password') ||
        url.includes('/profile/change-password') ||
        url.includes('/api/admin/profile/password') ||
        url.includes('/admin/profile/password') ||
        url.includes('/api/teacher/profile/password') ||
        url.includes('/teacher/profile/password')
      )

    if (isOwnPasswordChange) {
      window.dispatchEvent(new Event('classclick-biometric-lock'))
    }

    return response
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    // Don't retry auth/login or auth/refresh endpoints
    if (
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/google') ||
      originalRequest.url?.includes('/auth/refresh')
    ) {
      return Promise.reject(error)
    }

    // Only an explicit registration response may open the registration flow.
    if (error.response?.status === 403) {
      const data = error.response.data
      const errCode = typeof data === 'string' ? data : (data as Record<string, unknown>)?.error ?? (data as Record<string, unknown>)?.message ?? ''
      if (errCode === 'LEGAL_ACCEPTANCE_REQUIRED') {
        const current = window.location.pathname + window.location.search
        if (!current.startsWith('/legal/accept')) {
          window.location.replace(`/legal/accept?redirect=${encodeURIComponent(current)}`)
        }
        return Promise.reject(error)
      }
      if (errCode === 'REGISTRATION_INCOMPLETE') {
        const currentPath = window.location.pathname
        if (currentPath !== '/register') {
          window.location.href = '/register'
        }
        return Promise.reject(error)
      }

      // Un 403 puede significar que un permiso cambió mientras la sesión
      // seguía abierta. Refrescamos el snapshot sin obligar a cerrar sesión.
      // Evitamos el bucle cuando el propio endpoint de empresas responde 403.
      const isCompaniesRequest = originalRequest.url?.includes('/api/admin/companies')
      const now = Date.now()
      if (!isCompaniesRequest && now - lastPermissionsSyncAt > 3000) {
        lastPermissionsSyncAt = now
        window.dispatchEvent(new Event('classclick-permissions-changed'))
      }
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      // Nunca se reenvía una escritura: evita duplicar altas, pagos o cambios.
      // La sesión se refresca igual para que el próximo intento del usuario ya
      // use el token vigente.
      if (!isIdempotentMethod(originalRequest.method)) {
        try {
          await refreshAccessToken()
        } catch {
          storage.clearSession()
          window.location.replace('/login')
        }
        return Promise.reject(error)
      }

      try {
        const newToken = await refreshAccessToken()
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return api(originalRequest)
      } catch {
        storage.clearSession()
        window.location.replace('/login')
        return Promise.reject(error)
      }
    }

    return Promise.reject(error)
  }
)

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    const refreshToken = storage.getRefreshToken()
    if (!refreshToken) throw new Error('No refresh token')

    const { data } = await axios.post(`${config.apiBaseUrl}/api/auth/refresh`, { refreshToken })

    const newToken = data?.token ?? data?.jwt ?? data?.accessToken ?? data?.access_token
    const newRefreshToken = data?.refreshToken ?? data?.refresh_token
    const expiresAt = data?.accessTokenExpiresAtUtc ?? data?.access_token_expires_at_utc ?? ''

    if (!newToken || !newRefreshToken) {
      throw new Error('Invalid refresh response')
    }

    storage.setToken(newToken)
    storage.setRefreshToken(newRefreshToken)
    storage.setAccessTokenExpiresAtUtc(expiresAt)

    if (data?.user) storage.setUser(data.user)

    return newToken
  })()

  try {
    return await refreshPromise
  } finally {
    refreshPromise = null
  }
}

export const apiService = {
  get: <T = unknown>(url: string, config?: AxiosRequestConfig) =>
    api.get<T>(url, config).then((r) => r.data),
  post: <T = unknown>(url: string, body?: unknown) => api.post<T>(url, body).then((r) => r.data),
  postBlob: (url: string, body?: unknown) => api.post(url, body, { responseType: 'blob' }).then((r) => r.data),
  put: <T = unknown>(url: string, body?: unknown) => api.put<T>(url, body).then((r) => r.data),
  patch: <T = unknown>(url: string, body?: unknown) => api.patch<T>(url, body).then((r) => r.data),
  del: <T = unknown>(url: string) => api.delete<T>(url).then((r) => r.data),
  postForm: <T = unknown>(url: string, formData: FormData) =>
    api.post<T>(url, formData).then((r) => r.data),
  getBlob: (url: string) => api.get(url, { responseType: 'blob' }).then((r) => r.data),
}

export function getApiError(err: unknown): string {
  if (err instanceof AxiosError && err.response?.data) {
    const data = err.response.data as Record<string, unknown>
    if (typeof data.message === 'string' && data.message) return data.message
    if (typeof data.title === 'string' && data.title) return data.title
    if (typeof data.error === 'string' && data.error) return data.error
  }
  // No es un error real: hay pantallas que consultan `query.error` antes de que
  // la consulta se dispare (por ejemplo, modales cerrados). Evitamos ruido en consola.
  if (import.meta.env.DEV && err) console.error('API Error:', err)
  return 'Ocurrió un error inesperado.'
}

export default api
