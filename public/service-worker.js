const APP_VERSION = '__APP_VERSION__'
const CACHE_PREFIX = 'classclick-'
const CACHE_NAME = CACHE_PREFIX + APP_VERSION
const IMAGE_CACHE_NAME = CACHE_PREFIX + 'images-' + APP_VERSION
// Cachés de versiones anteriores que no tenían el prefijo actual.
const LEGACY_CACHE_NAMES = ['images']
const MAX_IMAGE_CACHE_ENTRIES = 80
// El servidor de desarrollo (Vite) no debe quedar atrapado en caché.
// `vite preview` (4173) sí se comporta como producción para poder probar el SW.
const IS_DEV_SERVER =
  ['localhost', '127.0.0.1', '::1'].includes(self.location.hostname) &&
  ['5173', '5174'].includes(self.location.port)

function isOwnCache(name) {
  return name.startsWith(CACHE_PREFIX) || LEGACY_CACHE_NAMES.includes(name)
}

function deleteOwnCaches() {
  return caches.keys().then((keys) =>
    Promise.all(
      keys
        .filter((k) => isOwnCache(k) && k !== CACHE_NAME && k !== IMAGE_CACHE_NAME)
        .map((k) => caches.delete(k).catch(() => false))
    )
  )
}

function offlineResponse() {
  return new Response(
    `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#030B1B" />
<title>Sin conexión · ClassClick</title>
<style>
  html,body{height:100%;margin:0}
  body{display:flex;align-items:center;justify-content:center;background:#030B1B;color:#fff;
    font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;padding:24px}
  main{max-width:420px;text-align:center}
  img{width:64px;height:64px;border-radius:16px;background:#fff;padding:4px}
  h1{margin:20px 0 8px;font-size:1.35rem}
  p{margin:0;color:#B3C9E2;font-size:.95rem;line-height:1.5}
  button{margin-top:24px;border:0;border-radius:12px;background:#008CFF;color:#fff;
    font-size:1rem;font-weight:700;padding:12px 20px;cursor:pointer;width:100%}
  button:focus-visible{outline:3px solid #32B9FF;outline-offset:2px}
</style>
</head>
<body>
<main>
  <img src="/icons/icon-192.png" alt="" />
  <h1>Sin conexión</h1>
  <p>No pudimos cargar ClassClick. Revisá tu conexión a internet y volvé a intentar.</p>
  <button type="button" onclick="location.reload()">Reintentar</button>
</main>
</body>
</html>`,
    {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    }
  )
}

/**
 * Sólo se cachean respuestas públicas y versionadas. Nunca se guardan
 * respuestas autenticadas, privadas ni marcadas como no-store.
 */
function isCacheableResponse(response) {
  if (!response || !response.ok || response.type !== 'basic') return false
  if (response.headers.has('Set-Cookie')) return false

  const cacheControl = (response.headers.get('Cache-Control') || '').toLowerCase()
  if (cacheControl.includes('no-store') || cacheControl.includes('private')) return false

  const vary = (response.headers.get('Vary') || '').toLowerCase()
  if (vary.includes('*') || vary.includes('authorization') || vary.includes('cookie')) return false

  return true
}

function isPublicImageResponse(response) {
  if (!isCacheableResponse(response)) return false
  const cacheControl = (response.headers.get('Cache-Control') || '').toLowerCase()
  return cacheControl.includes('public') || cacheControl.includes('max-age')
}

function trimCache(cacheName, maxEntries) {
  return caches.open(cacheName).then(async (cache) => {
    const keys = await cache.keys()
    const excess = keys.length - maxEntries
    if (excess <= 0) return
    for (let i = 0; i < excess; i++) {
      await cache.delete(keys[i]).catch(() => false)
    }
  }).catch(() => {})
}

async function precacheShell() {
  try {
    const cache = await caches.open(CACHE_NAME)
    // `no-store` evita depender del HTTP cache del navegador, que puede quedar
    // corrupto o desactualizado entre despliegues.
    const response = await fetch('/', { cache: 'no-store' })
    if (response.ok) await cache.put('/', response.clone())
  } catch {
    // Sin red durante la instalación: la app seguirá funcionando online.
  }
}

async function cacheFirst(request, cacheName, isCacheable) {
  let cache = null
  try {
    cache = await caches.open(cacheName)
  } catch {
    // Cache Storage no disponible: se responde directo desde la red.
  }

  if (cache) {
    try {
      const cached = await cache.match(request)
      if (cached) return cached
    } catch {
      // Entrada de caché ilegible: se ignora y se busca en la red.
    }
  }

  const response = await fetch(request, { cache: 'no-store' })

  if (cache && isCacheable(response)) {
    try {
      // Se espera la escritura para que el navegador no termine el SW antes de
      // completarla (evita entradas de caché parciales/corruptas).
      await cache.put(request, response.clone())
    } catch {
      // Cuota llena o escritura rechazada: la respuesta igual llega al cliente.
    }
  }

  return response
}

async function handleNavigation(request) {
  try {
    return await fetch(request, { cache: 'no-store' })
  } catch {
    try {
      const cache = await caches.open(CACHE_NAME)
      const cachedShell = await cache.match('/')
      if (cachedShell) return cachedShell
    } catch {
      // Cache Storage no disponible.
    }
    return offlineResponse()
  }
}

self.addEventListener('install', (event) => {
  // La nueva versión queda en espera: la app avisa y el usuario decide cuándo
  // actualizar para no interrumpir formularios ni pagos en curso.
  event.waitUntil(precacheShell())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    deleteOwnCaches().then(async () => {
      await self.clients.claim()
      // Si la instalación ocurrió sin red, intentamos dejar la shell lista.
      try {
        const cache = await caches.open(CACHE_NAME)
        if (!(await cache.match('/'))) {
          const response = await fetch('/', { cache: 'no-store' })
          if (response.ok) await cache.put('/', response.clone())
        }
      } catch {
        // La app seguirá funcionando online.
      }
      const clients = await self.clients.matchAll()
      clients.forEach((client) =>
        client.postMessage({ type: 'VERSION', version: APP_VERSION })
      )
    })
  )
})

self.addEventListener('fetch', (event) => {
  if (IS_DEV_SERVER) return

  const { request } = event
  const url = new URL(request.url)

  if (!self.location.protocol.startsWith('http')) return
  if (request.method !== 'GET') return
  if (url.origin !== self.location.origin) return
  // La API y las descargas autenticadas nunca pasan por Cache Storage.
  if (url.pathname.startsWith('/api')) return
  if (request.headers.has('Authorization')) return

  const requestCacheControl = (request.headers.get('Cache-Control') || '').toLowerCase()
  if (requestCacheControl.includes('no-store')) return

  const destination = request.destination

  if (destination === 'script' || destination === 'style' || destination === 'font') {
    event.respondWith(cacheFirst(request, CACHE_NAME, isCacheableResponse))
    return
  }

  if (destination === 'image') {
    event.respondWith((async () => {
      const response = await cacheFirst(request, IMAGE_CACHE_NAME, isPublicImageResponse)
      await trimCache(IMAGE_CACHE_NAME, MAX_IMAGE_CACHE_ENTRIES)
      return response
    })())
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request))
    return
  }

  // El resto de peticiones (incluidas las que no son GET) las maneja el
  // navegador directamente: sin interceptación, duplicados ni reintentos.
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting()
    return
  }

  if (event.data?.type === 'PURGE') {
    deleteOwnCaches().then(() => {
      if (event.source && 'postMessage' in event.source) {
        event.source.postMessage({ type: 'PURGED' })
      }
    })
  }
})

self.addEventListener('push', (event) => {
  if (!event.data) return

  let payload
  try { payload = event.data.json() }
  catch { payload = { title: 'ClassClick', body: event.data.text() } }

  const { title = 'ClassClick', body = '', data = {}, actions = [] } = payload

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: data?.url || '/', ...data },
      actions,
      vibrate: [200, 100, 200],
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const legacyTargets = {
    '/src/pages/student/home/index.html': '/student',
    '/src/pages/student/profile/index.html': '/student/siblings',
    '/src/pages/student/payments/index.html': '/student/payments',
    '/src/pages/student/documents/index.html': '/student/documents',
    '/src/pages/student/files/index.html': '/student/documents',
    '/src/pages/admin/payments/index.html': '/admin/payments',
    '/src/pages/admin/student-files/index.html': '/admin/records',
    '/src/pages/admin/students/sibling-links/index.html': '/admin/siblings',
  }
  const rawTarget = event.notification.data?.url || '/'
  let target = rawTarget
  try {
    const parsed = new URL(rawTarget, self.location.origin)
    target = legacyTargets[parsed.pathname.toLowerCase()] || `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    target = '/'
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const existing = list.find((c) => {
        try { return new URL(c.url).origin === self.location.origin }
        catch { return false }
      })
      if (existing) { existing.focus(); existing.navigate(target); return }
      return clients.openWindow(target)
    })
  )
})
