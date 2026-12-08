import { useEffect } from 'react'

/**
 * Marca las pantallas autenticadas como no indexables. Las páginas públicas
 * gestionan sus propias etiquetas con el componente Seo.
 */
export function NoIndex() {
  useEffect(() => {
    const robots = document.querySelector('meta[name="robots"]')
    const googlebot = document.querySelector('meta[name="googlebot"]')
    const previousRobots = robots?.getAttribute('content')
    const previousGooglebot = googlebot?.getAttribute('content')

    let robotsEl = robots
    if (!robotsEl) {
      robotsEl = document.createElement('meta')
      robotsEl.setAttribute('name', 'robots')
      document.head.appendChild(robotsEl)
    }
    let googlebotEl = googlebot
    if (!googlebotEl) {
      googlebotEl = document.createElement('meta')
      googlebotEl.setAttribute('name', 'googlebot')
      document.head.appendChild(googlebotEl)
    }
    robotsEl.setAttribute('content', 'noindex, nofollow')
    googlebotEl.setAttribute('content', 'noindex, nofollow')

    return () => {
      if (previousRobots) robotsEl?.setAttribute('content', previousRobots)
      else robotsEl?.remove()
      if (previousGooglebot) googlebotEl?.setAttribute('content', previousGooglebot)
      else googlebotEl?.remove()
    }
  }, [])

  return null
}
