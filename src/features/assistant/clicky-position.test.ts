import { beforeEach, describe, expect, it } from 'vitest'
import {
  CLICKY_BOTTOM_GAP,
  clampClickyPosition,
  clearClickyPosition,
  clickyBottomReserve,
  clickyPositionKey,
  isClickyInBottomZone,
  parseClickyPosition,
  readClickyPosition,
  writeClickyPosition,
} from './clicky-position'

const bounds = {
  width: 84,
  height: 92,
  viewportWidth: 390,
  viewportHeight: 844,
}

describe('Clicky · posición desplazable', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('mantiene la posición dentro de los límites visibles', () => {
    expect(clampClickyPosition({ right: 10, bottom: 20 }, bounds)).toEqual({ right: 10, bottom: 20 })
    expect(clampClickyPosition({ right: -50, bottom: -5 }, bounds)).toEqual({ right: 8, bottom: 8 })
    expect(clampClickyPosition({ right: 9999, bottom: 9999 }, bounds)).toEqual({
      right: 390 - 84 - 8,
      bottom: 844 - 92 - 8,
    })
  })

  it('considera la zona inferior según la posición real', () => {
    expect(isClickyInBottomZone(88, 844)).toBe(true)
    expect(isClickyInBottomZone(300, 844)).toBe(false)
    // En pantallas bajas (landscape) sigue habiendo un mínimo razonable.
    expect(isClickyInBottomZone(88, 390)).toBe(true)
    expect(isClickyInBottomZone(160, 390)).toBe(false)
  })

  it('calcula la reserva con el alto real y el margen inferior', () => {
    expect(clickyBottomReserve({ robotHeight: 92, bottomDistance: 88 })).toBe(92 + 88 + CLICKY_BOTTOM_GAP)
    expect(clickyBottomReserve({ robotHeight: 120, bottomDistance: 24, gap: 12 })).toBe(156)
  })

  it('ignora posiciones persistidas inválidas', () => {
    expect(parseClickyPosition(null)).toBeNull()
    expect(parseClickyPosition('no-json')).toBeNull()
    expect(parseClickyPosition('{"right":-1,"bottom":20}')).toBeNull()
    expect(parseClickyPosition('{"right":"20","bottom":20}')).toBeNull()
    expect(parseClickyPosition('{"right":20,"bottom":30}')).toEqual({ right: 20, bottom: 30 })
  })

  it('persiste la posición por usuario y la restablece', () => {
    expect(clickyPositionKey('user-a')).not.toBe(clickyPositionKey('user-b'))

    writeClickyPosition('user-a', { right: 32.4, bottom: 140.6 })
    expect(readClickyPosition('user-a')).toEqual({ right: 32, bottom: 141 })
    expect(readClickyPosition('user-b')).toBeNull()

    clearClickyPosition('user-a')
    expect(readClickyPosition('user-a')).toBeNull()
  })
})
