import { apiService } from '@/lib/api'
import type {
  NatatoriosCalendarExceptionType,
  NatatoriosPaged,
  NatatoriosFreeSwimReservationStatus,
  NatatoriosInstructorAbsenceStatus,
  NatatoriosOccurrenceStatus,
  NatatoriosSpaceKind,
} from '@/types/natatorios'

/** Fecha de hoy en la zona local del navegador, sin cruzar a UTC. */
export function localTodayIso(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function timeLabel(value?: string | null) {
  if (!value) return ''
  return value.slice(0, 5)
}

export function scheduleTimeLabel(startTime?: string | null, endTime?: string | null) {
  return `${timeLabel(startTime)} – ${timeLabel(endTime)}`
}

export const DAY_LABELS: Record<string, string> = {
  Monday: 'Lunes',
  Tuesday: 'Martes',
  Wednesday: 'Miércoles',
  Thursday: 'Jueves',
  Friday: 'Viernes',
  Saturday: 'Sábado',
  Sunday: 'Domingo',
}

export const DAY_OPTIONS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

export function dayLabel(day?: string | null) {
  if (!day) return ''
  return DAY_LABELS[day] ?? day
}

/**
 * Localiza nombres de días en inglés dentro de textos compuestos que llegan
 * del backend (por ejemplo "Tuesday 18:30-19:30") sin alterar el contrato.
 */
export function localizeDayNames(value?: string | null) {
  if (!value) return ''
  return value.replace(
    /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/g,
    (match) => DAY_LABELS[match] ?? match,
  )
}

export const SPACE_KIND_LABELS: Record<NatatoriosSpaceKind, string> = {
  Lane: 'Carril',
  Sector: 'Sector',
}

export const EXCEPTION_TYPE_LABELS: Record<NatatoriosCalendarExceptionType, string> = {
  Closed: 'Cierre de institución',
  SpecialHours: 'Horario especial',
  CancelledClass: 'Cancelación de clase',
  PoolClosed: 'Cierre de pileta',
  SpaceClosed: 'Cierre de carril o sector',
}

export const ABSENCE_STATUS_LABELS: Record<NatatoriosInstructorAbsenceStatus, string> = {
  PendingReplacement: 'Sin reemplazo',
  Replaced: 'Con reemplazo',
  Cancelled: 'Clase cancelada',
}

export const freeSwimReservationStatusLabel: Record<NatatoriosFreeSwimReservationStatus, string> = {
  Pending: 'Pendiente',
  Confirmed: 'Confirmada',
  CheckedIn: 'Ingresó',
  Cancelled: 'Cancelada',
  NoShow: 'Ausente',
}

export const OCCURRENCE_STATUS_LABELS: Record<NatatoriosOccurrenceStatus, string> = {
  Scheduled: 'Programada',
  Cancelled: 'Cancelada',
  Closed: 'Cerrada',
  AbsentPending: 'Profesor ausente',
  AbsentReplaced: 'Con reemplazo',
  AbsentCancelled: 'Cancelada por ausencia',
}

export function occurrenceStatusTone(
  status: NatatoriosOccurrenceStatus,
): 'green' | 'rose' | 'amber' | 'violet' | 'cyan' {
  switch (status) {
    case 'Scheduled':
      return 'green'
    case 'AbsentReplaced':
      return 'violet'
    case 'AbsentPending':
      return 'amber'
    case 'AbsentCancelled':
    case 'Cancelled':
    case 'Closed':
      return 'rose'
    default:
      return 'cyan'
  }
}

export function badgeVariantForTone(
  tone: 'green' | 'rose' | 'amber' | 'violet' | 'cyan',
): 'success' | 'danger' | 'warning' | 'violet' | 'info' {
  switch (tone) {
    case 'green':
      return 'success'
    case 'rose':
      return 'danger'
    case 'amber':
      return 'warning'
    case 'violet':
      return 'violet'
    default:
      return 'info'
  }
}

export function decimalLabel(value?: number | null, suffix = 'm') {
  if (value == null) return '—'
  return `${value.toLocaleString('es-AR', { maximumFractionDigits: 2 })} ${suffix}`
}

export async function collectAllPages<T>(
  fetchPage: (page: number, pageSize: number) => Promise<NatatoriosPaged<T>>,
  pageSize = 100,
): Promise<T[]> {
  const items: T[] = []
  let page = 1
  let totalPages = 1
  do {
    const result = await fetchPage(page, pageSize)
    items.push(...result.items)
    totalPages = Math.max(1, result.totalPages)
    page += 1
  } while (page <= totalPages)
  return items
}

export function fetchAllPaged<T>(url: string, pageSize = 100): Promise<T[]> {
  return collectAllPages<T>(async (page, size) => {
    const separator = url.includes('?') ? '&' : '?'
    return apiService.get<NatatoriosPaged<T>>(`${url}${separator}page=${page}&pageSize=${size}`)
  }, pageSize)
}
export async function collectCalendarPages(
  fetchPage: (page: number, pageSize: number) => Promise<import('@/types/natatorios').NatatoriosCalendarResponse>,
  pageSize = 100,
): Promise<import('@/types/natatorios').NatatoriosCalendarResponse> {
  const occurrences: import('@/types/natatorios').NatatoriosOccurrence[] = []
  const exceptions: import('@/types/natatorios').NatatoriosCalendarException[] = []
  let page = 1
  let last: import('@/types/natatorios').NatatoriosCalendarResponse | null = null
  do {
    last = await fetchPage(page, pageSize)
    occurrences.push(...last.occurrences)
    exceptions.push(...last.exceptions)
    page += 1
  } while (last.hasMore && page <= 20)
  return {
    ...last,
    occurrences,
    exceptions,
    specialHours: exceptions.filter((item) => item.exceptionType === 'SpecialHours'),
    hasMore: false,
  }
}