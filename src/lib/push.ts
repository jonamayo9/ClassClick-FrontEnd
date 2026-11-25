import { config } from './config'

const SUBSCRIBED_KEY = 'classclick_push_subscribed'

function urlBase64ToArrayBuffer(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray.buffer
}

export interface PushState {
  supported: boolean
  permission: NotificationPermission | 'unsupported'
  subscribed: boolean
}

export async function getPushState(): Promise<PushState> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') {
    return { supported: false, permission: 'unsupported', subscribed: false }
  }

  try {
    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.getSubscription()
    const permission = Notification.permission
    const subscribed = !!subscription && permission === 'granted'
    // Mantiene sincronizada la marca local con la suscripción real del navegador.
    // Evita avisos desactualizados después de activar, revocar o desinstalar.
    try {
      if (subscribed) localStorage.setItem(SUBSCRIBED_KEY, 'true')
      else localStorage.removeItem(SUBSCRIBED_KEY)
    } catch { /* almacenamiento no disponible */ }
    return {
      supported: true,
      permission,
      subscribed,
    }
  } catch {
    return { supported: true, permission: Notification.permission, subscribed: false }
  }
}

export async function subscribeToPush(token: string): Promise<boolean> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') return false

  try {
    const registration = await navigator.serviceWorker.ready

    let permission = Notification.permission
    if (permission !== 'granted') {
      permission = await Notification.requestPermission()
    }
    if (permission !== 'granted') {
      localStorage.removeItem(SUBSCRIBED_KEY)
      return false
    }

    let subscription = await registration.pushManager.getSubscription()
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToArrayBuffer(config.vapidPublicKey),
      })
    }

    const json = subscription.toJSON()
    const response = await fetch(`${config.apiBaseUrl}/api/notifications/subscribe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        endpoint: json.endpoint,
        keys: {
          p256dh: json.keys!.p256dh,
          auth: json.keys!.auth,
        },
      }),
    })

    if (!response.ok) {
      try { await subscription.unsubscribe() } catch { /* ignore */ }
      localStorage.removeItem(SUBSCRIBED_KEY)
      return false
    }
    localStorage.setItem(SUBSCRIBED_KEY, 'true')
    return true
  } catch {
    return false
  }
}

export async function unsubscribeFromPush(token: string): Promise<boolean> {
  try { localStorage.removeItem(SUBSCRIBED_KEY) } catch { /* almacenamiento no disponible */ }
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return true

  try {
    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.getSubscription()
    if (subscription) {
      try {
        await fetch(`${config.apiBaseUrl}/api/notifications/unsubscribe`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        })
      } catch {
        // El servidor desactivará suscripciones inválidas al intentar enviar.
      }
      await subscription.unsubscribe()
    }
    localStorage.removeItem(SUBSCRIBED_KEY)
    return true
  } catch {
    return false
  }
}
