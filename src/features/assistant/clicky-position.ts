/**
 * Utilidades de posicionamiento de Clicky.
 *
 * La posición se guarda como distancia desde el borde derecho e inferior del
 * viewport (esquinas), que es estable aunque el globo de bienvenida cambie el
 * ancho del contenedor flotante.
 */

export interface ClickyPosition {
  right: number
  bottom: number
}

export interface ClickyPositionBounds {
  width: number
  height: number
  viewportWidth: number
  viewportHeight: number
  margin?: number
}

export const CLICKY_POSITION_MARGIN = 8
export const CLICKY_BOTTOM_GAP = 16
export const CLICKY_BOTTOM_ZONE_MIN = 120
export const CLICKY_BOTTOM_ZONE_RATIO = 0.18

const POSITION_KEY_PREFIX = 'classclick.clicky.position.v1.'

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

export function clickyPositionKey(userId?: string | null) {
  const owner = (userId ?? '').trim()
  return `${POSITION_KEY_PREFIX}${owner || 'anonymous'}`
}

export function clampClickyPosition(
  position: ClickyPosition,
  bounds: ClickyPositionBounds,
): ClickyPosition {
  const margin = bounds.margin ?? CLICKY_POSITION_MARGIN
  const maxRight = Math.max(margin, bounds.viewportWidth - bounds.width - margin)
  const maxBottom = Math.max(margin, bounds.viewportHeight - bounds.height - margin)

  return {
    right: clamp(position.right, margin, maxRight),
    bottom: clamp(position.bottom, margin, maxBottom),
  }
}

/**
 * Zona inferior: el robot está lo bastante cerca del borde inferior como para
 * tapar los últimos registros/paginadores si no se reserva espacio.
 */
export function isClickyInBottomZone(bottomDistance: number, viewportHeight: number) {
  const threshold = Math.max(CLICKY_BOTTOM_ZONE_MIN, viewportHeight * CLICKY_BOTTOM_ZONE_RATIO)
  return bottomDistance <= threshold
}

/**
 * Espacio adicional necesario para que el último contenido pueda desplazarse
 * por encima del robot (alto real + separación inferior + margen).
 */
export function clickyBottomReserve(input: {
  robotHeight: number
  bottomDistance: number
  gap?: number
}) {
  const gap = input.gap ?? CLICKY_BOTTOM_GAP
  return Math.max(0, Math.round(input.robotHeight + input.bottomDistance + gap))
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function parseClickyPosition(raw: string | null): ClickyPosition | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<ClickyPosition> | null
    if (!parsed || !isFiniteNumber(parsed.right) || !isFiniteNumber(parsed.bottom)) return null
    if (parsed.right < 0 || parsed.bottom < 0) return null
    return { right: parsed.right, bottom: parsed.bottom }
  } catch {
    return null
  }
}

export function readClickyPosition(userId?: string | null): ClickyPosition | null {
  if (typeof window === 'undefined') return null
  try {
    return parseClickyPosition(window.localStorage.getItem(clickyPositionKey(userId)))
  } catch {
    return null
  }
}

export function writeClickyPosition(userId: string | null | undefined, position: ClickyPosition) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      clickyPositionKey(userId),
      JSON.stringify({ right: Math.round(position.right), bottom: Math.round(position.bottom) }),
    )
  } catch {
    // Si localStorage no está disponible, Clicky sigue funcionando con la
    // posición de la sesión actual.
  }
}

export function clearClickyPosition(userId?: string | null) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(clickyPositionKey(userId))
  } catch {
    // Sin persistencia disponible; el reinicio visual ya se aplicó en memoria.
  }
}
