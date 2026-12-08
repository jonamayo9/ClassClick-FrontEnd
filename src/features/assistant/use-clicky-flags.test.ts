import { describe, expect, it } from 'vitest'
import { isClickySurfaceEnabled, resolveClickyFlags } from './use-clicky-flags'
import type { AssistantPublicCapabilities } from '@/types/assistant'

function capabilities(
  landingEnabled: boolean,
  studentsEnabled: boolean,
  adminsEnabled: boolean,
  chatbotEnabled = true,
): AssistantPublicCapabilities {
  return {
    mode: 'Anonymous',
    chatbotEnabled,
    landingEnabled,
    studentsEnabled,
    adminsEnabled,
    canExplainClassClick: true,
    canHelpWithLogin: true,
    requiresAuthenticationForInstitutionData: true,
    teacherSupported: false,
    supportedModes: ['Anonymous', 'Student', 'Admin'],
    supportedVerticals: ['Deportiva', 'Educativa', 'Fitness', 'Natatorios'],
  }
}

describe('Clicky feature flags', () => {
  it.each([
    [true, true, true],
    [true, true, false],
    [true, false, true],
    [true, false, false],
    [false, true, true],
    [false, true, false],
    [false, false, true],
    [false, false, false],
  ])(
    'resuelve las ocho combinaciones de landing=%s, students=%s, admins=%s',
    (landingEnabled, studentsEnabled, adminsEnabled) => {
      const flags = resolveClickyFlags(
        capabilities(landingEnabled, studentsEnabled, adminsEnabled),
        true,
      )

      expect(flags.ready).toBe(true)
      expect(isClickySurfaceEnabled(flags, 'landing')).toBe(landingEnabled)
      expect(isClickySurfaceEnabled(flags, 'students')).toBe(studentsEnabled)
      expect(isClickySurfaceEnabled(flags, 'admins')).toBe(adminsEnabled)
    },
  )

  it('el interruptor maestro apaga las tres secciones', () => {
    const flags = resolveClickyFlags(capabilities(true, true, true, false), true)

    expect(isClickySurfaceEnabled(flags, 'landing')).toBe(false)
    expect(isClickySurfaceEnabled(flags, 'students')).toBe(false)
    expect(isClickySurfaceEnabled(flags, 'admins')).toBe(false)
  })

  it('falla cerrado si la consulta no terminó o falló', () => {
    const pending = resolveClickyFlags(undefined, false)
    expect(isClickySurfaceEnabled(pending, 'landing')).toBe(false)
    expect(isClickySurfaceEnabled(pending, 'students')).toBe(false)
    expect(isClickySurfaceEnabled(pending, 'admins')).toBe(false)

    const failed = resolveClickyFlags(capabilities(true, true, true), false)
    expect(isClickySurfaceEnabled(failed, 'landing')).toBe(false)
    expect(isClickySurfaceEnabled(failed, 'students')).toBe(false)
    expect(isClickySurfaceEnabled(failed, 'admins')).toBe(false)
  })

  it('asume true si un backend anterior no devuelve los flags nuevos', () => {
    const legacy = {
      ...capabilities(true, true, true),
      landingEnabled: undefined,
      studentsEnabled: undefined,
      adminsEnabled: undefined,
    } as unknown as AssistantPublicCapabilities

    const flags = resolveClickyFlags(legacy, true)

    expect(isClickySurfaceEnabled(flags, 'landing')).toBe(true)
    expect(isClickySurfaceEnabled(flags, 'students')).toBe(true)
    expect(isClickySurfaceEnabled(flags, 'admins')).toBe(true)
  })
})
