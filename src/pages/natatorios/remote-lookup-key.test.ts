import { describe, expect, it } from 'vitest'
import { remoteLookupKey } from './remote-lookup-key'

describe('remoteLookupKey', () => {
  it('incluye los filtros usados por fetchPage', () => {
    expect(remoteLookupKey('pools', 'club', { isActive: true })).toBe(
      'pools:club:isActive=true',
    )
    expect(remoteLookupKey('activities', 'club', { isActive: true, isFreeSwim: true })).toBe(
      'activities:club:isActive=true&isFreeSwim=true',
    )
  })

  it('distingue listas con la misma entidad y distintos filtros', () => {
    const all = remoteLookupKey('activities', 'club')
    const active = remoteLookupKey('activities', 'club', { isActive: true })
    const freeSwim = remoteLookupKey('activities', 'club', { isActive: true, isFreeSwim: true })

    expect(new Set([all, active, freeSwim]).size).toBe(3)
  })

  it('incluye el ámbito de pileta y omite filtros vacíos', () => {
    expect(remoteLookupKey('spaces', 'club', { poolId: 'pool-1' })).toBe(
      'spaces:club:poolId=pool-1',
    )
    expect(remoteLookupKey('spaces', 'club', { poolId: '' })).toBe('spaces:club')
  })

  it('ordena los filtros para que la clave sea estable', () => {
    expect(remoteLookupKey('instructors', 'club', { isActive: true, activityId: 'a-1' })).toBe(
      remoteLookupKey('instructors', 'club', { activityId: 'a-1', isActive: true }),
    )
  })
})
