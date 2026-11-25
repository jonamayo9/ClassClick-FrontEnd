import type { NatatoriosOccurrence, NatatoriosOccurrenceStatus } from '@/types/natatorios'

const DAY_MS = 86_400_000

export function dateToIso(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function isoToDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDaysIso(iso: string, days: number) {
  const date = isoToDate(iso)
  date.setDate(date.getDate() + days)
  return dateToIso(date)
}

export function diffDaysIso(from: string, to: string) {
  return Math.round((isoToDate(to).getTime() - isoToDate(from).getTime()) / DAY_MS)
}

export function startOfWeekIso(iso: string) {
  const date = isoToDate(iso)
  const shift = (date.getDay() + 6) % 7
  date.setDate(date.getDate() - shift)
  return dateToIso(date)
}

export function weekDates(anchorIso: string) {
  const start = startOfWeekIso(anchorIso)
  return Array.from({ length: 7 }, (_, index) => addDaysIso(start, index))
}

export function startOfMonthIso(iso: string) {
  const date = isoToDate(iso)
  return dateToIso(new Date(date.getFullYear(), date.getMonth(), 1))
}

export function endOfMonthIso(iso: string) {
  const date = isoToDate(iso)
  return dateToIso(new Date(date.getFullYear(), date.getMonth() + 1, 0))
}

export function monthGridDates(anchorIso: string) {
  const start = startOfWeekIso(startOfMonthIso(anchorIso))
  const last = endOfMonthIso(anchorIso)
  const cells: string[] = []
  let cursor = start
  while (cells.length < 42) {
    cells.push(cursor)
    cursor = addDaysIso(cursor, 1)
    if (cursor > last && cells.length % 7 === 0) break
  }
  return cells
}

export function shiftMonthIso(iso: string, delta: number) {
  const date = isoToDate(iso)
  return dateToIso(new Date(date.getFullYear(), date.getMonth() + delta, 1))
}

export function timeToMinutes(value?: string | null) {
  if (!value) return 0
  const [hours, minutes] = value.slice(0, 5).split(':').map(Number)
  return (hours || 0) * 60 + (minutes || 0)
}

export function weekRangeLabel(fromIso: string, toIso: string) {
  const from = isoToDate(fromIso)
  const to = isoToDate(toIso)
  const sameMonth = from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear()
  if (sameMonth) {
    return `${from.getDate()} – ${to.getDate()} de ${to.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}`
  }
  const fromShort = from.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
  const toShort = to.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })
  return `${fromShort} – ${toShort}`
}

export function monthRangeLabel(anchorIso: string) {
  return isoToDate(anchorIso).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
}

export function agendaRangeLabel(fromIso: string, toIso: string) {
  const from = isoToDate(fromIso)
  const to = isoToDate(toIso)
  if (from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear()) {
    return from.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
  }
  return weekRangeLabel(fromIso, toIso)
}

export function dayHeaderLabel(iso: string) {
  const date = isoToDate(iso)
  const fallback = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][date.getDay() === 0 ? 6 : date.getDay() - 1]
  return `${fallback} ${date.getDate()}`
}

export function longDayLabel(iso: string) {
  const date = isoToDate(iso)
  const weekday = date.toLocaleDateString('es-AR', { weekday: 'long' })
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${date.getDate()} de ${date.toLocaleDateString('es-AR', { month: 'long' })}`
}

export function occurrenceKey(occurrence: NatatoriosOccurrence) {
  return `${occurrence.scheduleId}|${occurrence.date}`
}

export interface PositionedOccurrence {
  occurrence: NatatoriosOccurrence
  column: number
  columns: number
}

export function layoutDayOccurrences(dayOccurrences: NatatoriosOccurrence[]): PositionedOccurrence[] {
  const sorted = [...dayOccurrences].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime) ||
      timeToMinutes(b.endTime) - timeToMinutes(a.endTime),
  )

  const groups: NatatoriosOccurrence[][] = []
  let current: NatatoriosOccurrence[] = []
  let currentEnd = -1

  for (const occurrence of sorted) {
    const start = timeToMinutes(occurrence.startTime)
    const end = timeToMinutes(occurrence.endTime)

    if (current.length === 0 || start < currentEnd) {
      current.push(occurrence)
      currentEnd = Math.max(currentEnd, end)
    } else {
      groups.push(current)
      current = [occurrence]
      currentEnd = end
    }
  }
  if (current.length > 0) groups.push(current)

  const positioned: PositionedOccurrence[] = []

  for (const group of groups) {
    const columnEnds: number[] = []
    const assigned = group.map((occurrence) => {
      const start = timeToMinutes(occurrence.startTime)
      const end = timeToMinutes(occurrence.endTime)
      let column = columnEnds.findIndex((value) => value <= start)

      if (column === -1) {
        columnEnds.push(end)
        column = columnEnds.length - 1
      } else {
        columnEnds[column] = end
      }

      return { occurrence, column }
    })

    const columns = columnEnds.length
    for (const item of assigned) {
      positioned.push({ occurrence: item.occurrence, column: item.column, columns })
    }
  }

  return positioned
}

export const STATUS_CARD_STYLES: Record<NatatoriosOccurrenceStatus, { card: string; dot: string }> = {
  Scheduled: {
    card: 'border-[#3B9EFF]/70 bg-[#3B9EFF]/15 hover:bg-[#3B9EFF]/25 text-slate-900 dark:text-blue-50',
    dot: 'bg-[#3B9EFF]',
  },
  AbsentReplaced: {
    card: 'border-violet-400/70 bg-violet-500/15 hover:bg-violet-500/25 text-slate-900 dark:text-violet-50',
    dot: 'bg-violet-500',
  },
  AbsentPending: {
    card: 'border-amber-400/70 bg-amber-500/15 hover:bg-amber-500/25 text-slate-900 dark:text-amber-50',
    dot: 'bg-amber-500',
  },
  AbsentCancelled: {
    card: 'border-rose-400/70 bg-rose-500/15 hover:bg-rose-500/25 text-slate-900 dark:text-rose-50',
    dot: 'bg-rose-500',
  },
  Cancelled: {
    card: 'border-rose-400/70 bg-rose-500/15 hover:bg-rose-500/25 text-slate-900 dark:text-rose-50',
    dot: 'bg-rose-500',
  },
  Closed: {
    card: 'border-slate-400/60 bg-slate-500/10 hover:bg-slate-500/20 text-slate-700 dark:text-slate-200',
    dot: 'bg-slate-400',
  },
}

export function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace('#', '')
  if (normalized.length !== 6) return `rgba(52, 120, 255, ${alpha})`
  const r = parseInt(normalized.slice(0, 2), 16)
  const g = parseInt(normalized.slice(2, 4), 16)
  const b = parseInt(normalized.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function todayIso() {
  return dateToIso(new Date())
}

