import { describe, expect, it } from 'vitest'
import { localTodayIso } from './lib'

describe('localTodayIso', () => {
  it('usa la fecha local y no la fecha UTC', () => {
    // 22:00 local: en UTC ya puede ser el día siguiente.
    const localEvening = new Date(2026, 10, 20, 22, 0, 0)
    expect(localTodayIso(localEvening)).toBe('2026-11-20')
  })

  it('mantiene el formato ISO de fecha', () => {
    expect(localTodayIso(new Date(2026, 0, 5, 9, 30, 0))).toBe('2026-01-05')
  })
})
