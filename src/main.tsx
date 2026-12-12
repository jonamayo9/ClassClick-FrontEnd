import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App'

declare const __APP_VERSION__: string
const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'

if (import.meta.env.PROD) {
  console.log('ClassClick version:', APP_VERSION)

  // Clean circuit breaker param on first load, before any SW interaction
  const cleanUrl = new URL(window.location.href)
  if (cleanUrl.searchParams.has('sw-updated')) {
    cleanUrl.searchParams.delete('sw-updated')
    window.history.replaceState({}, '', cleanUrl.toString())
  }

  let reloadInProgress = false
  let updateRequested = false

  const hasCircuitBreaker = () =>
    new URL(window.location.href).searchParams.has('sw-updated')

  const reloadWithCircuitBreaker = () => {
    if (reloadInProgress) return
    if (hasCircuitBreaker()) return
    reloadInProgress = true
    const url = new URL(window.location.href)
    url.searchParams.set('sw-updated', '1')
    window.location.href = url.toString()
  }

  // La recarga por actualización sólo ocurre después de que el usuario confirma.
  window.addEventListener('classclick-update-apply', () => {
    updateRequested = true
  })

  if ('serviceWorker' in navigator) {
    const hadController = !!navigator.serviceWorker.controller

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // En la primera instalación el SW toma control sin recargar.
      if (!hadController && !updateRequested) return
      reloadWithCircuitBreaker()
    })

    const announceUpdate = (registration?: ServiceWorkerRegistration) => {
      try {
        window.dispatchEvent(
          new CustomEvent('classclick-update-available', { detail: { registration } }),
        )
      } catch { /* ignore */ }
    }

    const registerSW = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/service-worker.js', {
          updateViaCache: 'none',
        })
        console.log('SW registered')

        // Una versión ya descargada en una visita anterior espera confirmación.
        if (reg.waiting && navigator.serviceWorker.controller) {
          announceUpdate(reg)
        }

        reg.addEventListener('updatefound', () => {
          const newSW = reg.installing
          if (!newSW) return
          newSW.addEventListener('statechange', () => {
            if (newSW.state === 'installed' && navigator.serviceWorker.controller) {
              // No se aplica sola: evita recargar formularios o pagos en curso.
              announceUpdate(reg)
            }
          })
        })

        // Además del polling horario, revisamos si hay una versión nueva al
        // volver a la pestaña o recuperar conexión. La actualización sigue
        // requiriendo confirmación del usuario.
        let lastUpdateCheckAt = Date.now()
        const checkForUpdate = () => {
          const now = Date.now()
          if (now - lastUpdateCheckAt < 300000) return
          lastUpdateCheckAt = now
          reg.update().catch(() => {})
        }
        const onVisibilityChange = () => {
          if (document.visibilityState === 'visible') checkForUpdate()
        }
        const polling = setInterval(checkForUpdate, 3600000)
        document.addEventListener('visibilitychange', onVisibilityChange)
        window.addEventListener('focus', checkForUpdate)
        window.addEventListener('online', checkForUpdate)
        window.addEventListener('beforeunload', () => {
          clearInterval(polling)
          document.removeEventListener('visibilitychange', onVisibilityChange)
          window.removeEventListener('focus', checkForUpdate)
          window.removeEventListener('online', checkForUpdate)
        })
      } catch (e) {
        console.warn('SW registration failed:', e)
      }
    }

    try {
      navigator.serviceWorker.addEventListener('message', (event) => {
        try {
          if (
            event.data?.type === 'VERSION' &&
            typeof event.data.version === 'string' &&
            event.data.version.length > 0 &&
            event.data.version !== APP_VERSION
          ) {
            // Otra pestaña ya activó la nueva versión: se ofrece actualizar.
            announceUpdate()
          }
        } catch { /* ignore handler errors */ }
      })
    } catch { /* ignore listener registration errors */ }

    try {
      window.addEventListener('load', registerSW)
    } catch { /* ignore */ }
  }
}

if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.getRegistrations().then((registrations) =>
    Promise.all(registrations.map((r) => r.unregister())),
  )
  if ('caches' in window) {
    void caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('classclick-') || key === 'images')
          .map((key) => caches.delete(key)),
      ),
    )
  }
}

const container = document.getElementById('root')!
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// Las rutas públicas se prerenderizan en el build. Hidratar evita reemplazar
// el HTML visible y mejora LCP/CLS en la primera visita. Si hay una sesión
// guardada, se renderiza desde cero para evitar un mismatch con el HTML público.
const hasStoredSession = Boolean(localStorage.getItem('classclick_token'))
const normalizePath = (value: string) => (value !== '/' && value.endsWith('/') ? value.slice(0, -1) : value)
const prerenderedRoute = container.getAttribute('data-prerender-route')
const currentPath = normalizePath(window.location.pathname)
const canHydrate = container.hasChildNodes() && !hasStoredSession && prerenderedRoute === currentPath

if (canHydrate) {
  hydrateRoot(container, app, {
    onRecoverableError(error, info) {
      console.error('[hydration]', error instanceof Error ? error.message : String(error), info?.componentStack ?? '')
    },
  })
} else {
  createRoot(container).render(app)
}
