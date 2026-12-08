import { useQuery } from '@tanstack/react-query'
import type { AssistantPublicCapabilities } from '@/types/assistant'
import { getAssistantPublicCapabilities } from './assistant-api'

export type ClickySurface = 'landing' | 'students' | 'admins'

export interface ClickyFlags {
  /**
   * La consulta de capacidades terminó correctamente. Mientras sea false no se
   * monta Clicky: la política es fail-closed.
   */
  ready: boolean
  chatbotEnabled: boolean
  landingEnabled: boolean
  studentsEnabled: boolean
  adminsEnabled: boolean
}

const CAPABILITIES_QUERY_KEY = ['assistant-public-capabilities'] as const

export function resolveClickyFlags(
  data: AssistantPublicCapabilities | undefined,
  ready: boolean,
): ClickyFlags {
  if (!ready || !data) {
    return {
      ready: false,
      chatbotEnabled: false,
      landingEnabled: false,
      studentsEnabled: false,
      adminsEnabled: false,
    }
  }

  // Si el backend todavía no expone los campos nuevos, se asumen true para no
  // cambiar el comportamiento existente durante la migración.
  return {
    ready: true,
    chatbotEnabled: data.chatbotEnabled ?? true,
    landingEnabled: data.landingEnabled ?? true,
    studentsEnabled: data.studentsEnabled ?? true,
    adminsEnabled: data.adminsEnabled ?? true,
  }
}

export function isClickySurfaceEnabled(flags: ClickyFlags, surface: ClickySurface): boolean {
  if (!flags.ready || !flags.chatbotEnabled) return false
  if (surface === 'landing') return flags.landingEnabled
  if (surface === 'students') return flags.studentsEnabled
  return flags.adminsEnabled
}

/**
 * Los flags son globales y se leen del endpoint público de capacidades, el
 * mismo que ya existía para el asistente. React Query deduplica la consulta
 * entre landing, login y paneles autenticados.
 *
 * Fallback: si la consulta falla, `ready` queda en false y Clicky no se monta.
 */
export function useClickyFlags(): ClickyFlags & {
  isEnabledFor: (surface: ClickySurface) => boolean
} {
  const query = useQuery({
    queryKey: CAPABILITIES_QUERY_KEY,
    queryFn: getAssistantPublicCapabilities,
    staleTime: 60_000,
    retry: 1,
    refetchOnWindowFocus: true,
  })

  const flags = resolveClickyFlags(query.data, query.isSuccess)

  return {
    ...flags,
    isEnabledFor: (surface) => isClickySurfaceEnabled(flags, surface),
  }
}

export { CAPABILITIES_QUERY_KEY }
