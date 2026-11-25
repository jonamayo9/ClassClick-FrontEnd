import type {
  FitnessCalendar,
  FitnessCalendarException,
  FitnessInstructorAbsence,
  FitnessSchedule,
} from '@/types/fitness'

export type OccurrenceStatus = 'Scheduled' | 'Exception' | 'Cancelled' | 'Absence' | 'ClosedDay'

export interface CalendarOccurrence {
  key: string
  scheduleId: string
  date: string
  startTime: string
  endTime: string
  startMinutes: number
  endMinutes: number
  modalityId: string
  modalityName: string
  kind: FitnessSchedule['kind']
  instructorUserId: string | null
  instructorName: string | null
  capacity: number | null
  occupied: number | null
  status: OccurrenceStatus
  exception?: FitnessCalendarException
  absence?: FitnessInstructorAbsence
}

export interface OccupancyInfo {
  capacity: number | null
  occupied: number | null
}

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
  if (
    from.getMonth() === to.getMonth() &&
    from.getFullYear() === to.getFullYear()
  ) {
    return from.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
  }
  return weekRangeLabel(fromIso, toIso)
}

export function dayHeaderLabel(iso: string) {
  const date = isoToDate(iso)
  const weekday = date.toLocaleDateString('es-AR', { weekday: 'short' })
  const short = weekday.charAt(0).toUpperCase() + weekday.slice(1, 2).replace(/[^\p{L}]/gu, '')
  const full = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][date.getDay() === 0 ? 6 : date.getDay() - 1]
  void short
  return `${full} ${date.getDate()}`
}

export function longDayLabel(iso: string) {
  const date = isoToDate(iso)
  const weekday = date.toLocaleDateString('es-AR', { weekday: 'long' })
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${date.getDate()} de ${date.toLocaleDateString('es-AR', { month: 'long' })}`
}

function dayOfWeekName(iso: string) {
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  return names[isoToDate(iso).getDay()]
}

function exceptionCoversSchedule(exception: FitnessCalendarException, schedule: FitnessSchedule) {
  if (exception.scheduleId) return exception.scheduleId === schedule.id
  if (exception.modalityId) return exception.modalityId === schedule.modalityId
  return true
}

export interface BuildResult {
  occurrences: CalendarOccurrence[]
  closedDays: Map<string, FitnessCalendarException[]>
  specialDays: Map<string, FitnessCalendarException[]>
}

export function buildOccurrences(
  fromIso: string,
  toIso: string,
  schedules: FitnessSchedule[],
  calendar: FitnessCalendar | undefined,
  occupancy: Map<string, OccupancyInfo>,
): BuildResult {
  const occurrences: CalendarOccurrence[] = []
  const closedDays = new Map<string, FitnessCalendarException[]>()
  const specialDays = new Map<string, FitnessCalendarException[]>()

  const exceptions = (calendar?.exceptions ?? []).filter((exception) => exception.isActive)
  const absences = calendar?.absences ?? []

  const activeSchedules = schedules.filter((schedule) => schedule.isActive)
  const cancelledKeys = new Set(
    exceptions
      .filter((exception) => exception.exceptionType === 'CancelledClass' && exception.scheduleId)
      .map((exception) => `${exception.scheduleId}|${exception.date}`),
  )

  for (const exception of exceptions) {
    if (exception.exceptionType === 'CancelledClass' && !exception.scheduleId) continue
    if (exception.exceptionType === 'Closed') {
      const list = closedDays.get(exception.date) ?? []
      list.push(exception)
      closedDays.set(exception.date, list)
    }
    if (exception.exceptionType === 'SpecialHours') {
      const list = specialDays.get(exception.date) ?? []
      list.push(exception)
      specialDays.set(exception.date, list)
    }
  }

  const totalDays = diffDaysIso(fromIso, toIso)
  for (let offset = 0; offset <= totalDays; offset += 1) {
    const date = addDaysIso(fromIso, offset)
    const weekday = dayOfWeekName(date)
    const dayClosed = (closedDays.get(date) ?? []).filter((exception) =>
      activeSchedules.some((schedule) => exceptionCoversSchedule(exception, schedule)),
    )
    const daySpecial = (specialDays.get(date) ?? []).filter((exception) =>
      activeSchedules.some((schedule) => exceptionCoversSchedule(exception, schedule)),
    )

    for (const schedule of activeSchedules) {
      if (schedule.dayOfWeek !== weekday) continue

      const coveringSpecial = daySpecial.filter((exception) => exceptionCoversSchedule(exception, schedule))
      const isClosed = dayClosed.some((exception) => exceptionCoversSchedule(exception, schedule)) &&
        !cancelledKeys.has(`${schedule.id}|${date}`)
      const isCancelled = exceptions.find(
        (exception) =>
          exception.exceptionType === 'CancelledClass' &&
          exception.scheduleId === schedule.id &&
          exception.date === date,
      )
      const absence = absences.find(
        (item) => item.scheduleId === schedule.id && item.date === date,
      )

      let status: OccurrenceStatus = 'Scheduled'
      let exception: FitnessCalendarException | undefined
      if (isCancelled) {
        status = 'Cancelled'
        exception = isCancelled
      } else if (isClosed) {
        status = 'ClosedDay'
        exception = dayClosed.find((item) => exceptionCoversSchedule(item, schedule))
      } else if (absence && absence.status === 'Cancelled') {
        status = 'Cancelled'
      } else if (absence) {
        status = 'Absence'
      } else if (coveringSpecial.length > 0) {
        status = 'Exception'
        exception = coveringSpecial[0]
      }

      const info = occupancy.get(schedule.id)
      occurrences.push({
        key: `${schedule.id}|${date}`,
        scheduleId: schedule.id,
        date,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        startMinutes: timeToMinutes(schedule.startTime),
        endMinutes: timeToMinutes(schedule.endTime),
        modalityId: schedule.modalityId,
        modalityName: schedule.modalityName,
        kind: schedule.kind,
        instructorUserId: schedule.instructorUserId,
        instructorName: schedule.instructorName,
        capacity: info?.capacity ?? schedule.capacity ?? null,
        occupied: info?.occupied ?? null,
        status,
        exception,
        absence,
      })
    }

    // Excepciones de clase cancelada cuyo horario ya no está activo: mostrarlas igualmente.
    for (const exception of exceptions) {
      if (
        exception.exceptionType !== 'CancelledClass' ||
        !exception.scheduleId ||
        exception.date !== date
      ) {
        continue
      }
      if (occurrences.some((item) => item.key === `${exception.scheduleId}|${date}`)) continue
      const schedule = schedules.find((item) => item.id === exception.scheduleId)
      if (!schedule) continue
      occurrences.push({
        key: `${exception.scheduleId}|${date}`,
        scheduleId: exception.scheduleId,
        date,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        startMinutes: timeToMinutes(schedule.startTime),
        endMinutes: timeToMinutes(schedule.endTime),
        modalityId: schedule.modalityId,
        modalityName: schedule.modalityName,
        kind: schedule.kind,
        instructorUserId: schedule.instructorUserId,
        instructorName: schedule.instructorName,
        capacity: null,
        occupied: null,
        status: 'Cancelled',
        exception,
      })
    }
  }

  return { occurrences, closedDays, specialDays }
}

export interface PositionedEvent {
  occurrence: CalendarOccurrence
  column: number
  columns: number
}

export function layoutDayEvents(dayOccurrences: CalendarOccurrence[]): PositionedEvent[] {
  const sorted = [...dayOccurrences].sort(
    (a, b) => a.startMinutes - b.startMinutes || b.endMinutes - a.endMinutes,
  )

  const groups: CalendarOccurrence[][] = []
  let current: CalendarOccurrence[] = []
  let currentEnd = -1

  for (const occurrence of sorted) {
    if (current.length === 0 || occurrence.startMinutes < currentEnd) {
      current.push(occurrence)
      currentEnd = Math.max(currentEnd, occurrence.endMinutes)
    } else {
      groups.push(current)
      current = [occurrence]
      currentEnd = occurrence.endMinutes
    }
  }
  if (current.length > 0) groups.push(current)

  const positioned: PositionedEvent[] = []
  for (const group of groups) {
    const columnEnds: number[] = []
    const assigned = group.map((occurrence) => {
      let column = columnEnds.findIndex((end) => end <= occurrence.startMinutes)
      if (column === -1) {
        columnEnds.push(occurrence.endMinutes)
        column = columnEnds.length - 1
      } else {
        columnEnds[column] = occurrence.endMinutes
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

export const OCCURRENCE_STYLES: Record<
  OccurrenceStatus,
  { card: string; dot: string; chip: string; label: string }
> = {
  Scheduled: {
    card: 'border-[#3B9EFF]/70 bg-[#3B9EFF]/15 hover:bg-[#3B9EFF]/25 text-slate-900 dark:text-blue-50',
    dot: 'bg-[#3B9EFF]',
    chip: 'border-[#3B9EFF]/70 bg-[#3B9EFF]/15 text-slate-900 dark:text-blue-50',
    label: 'Programada',
  },
  Exception: {
    card: 'border-[#A855F7]/70 bg-[#A855F7]/15 hover:bg-[#A855F7]/25 text-slate-900 dark:text-purple-50',
    dot: 'bg-[#A855F7]',
    chip: 'border-[#A855F7]/70 bg-[#A855F7]/15 text-slate-900 dark:text-purple-50',
    label: 'Excepción',
  },
  Cancelled: {
    card: 'border-[#F43F5E]/70 bg-[#F43F5E]/15 hover:bg-[#F43F5E]/25 text-slate-900 dark:text-rose-50',
    dot: 'bg-[#F43F5E]',
    chip: 'border-[#F43F5E]/70 bg-[#F43F5E]/15 text-slate-900 dark:text-rose-50',
    label: 'Cancelada',
  },
  ClosedDay: {
    card: 'border-[#F43F5E]/70 bg-[#F43F5E]/15 hover:bg-[#F43F5E]/25 text-slate-900 dark:text-rose-50',
    dot: 'bg-[#F43F5E]',
    chip: 'border-[#F43F5E]/70 bg-[#F43F5E]/15 text-slate-900 dark:text-rose-50',
    label: 'Cerrado',
  },
  Absence: {
    card: 'border-[#F59E0B]/70 bg-[#F59E0B]/15 hover:bg-[#F59E0B]/25 text-slate-900 dark:text-amber-50',
    dot: 'bg-[#F59E0B]',
    chip: 'border-[#F59E0B]/70 bg-[#F59E0B]/15 text-slate-900 dark:text-amber-50',
    label: 'Ausencia',
  },
}

export function occurrenceStatusLabel(occurrence: CalendarOccurrence) {
  if (occurrence.status === 'Absence') {
    if (occurrence.absence?.status === 'Replaced') return 'Con reemplazo'
    return 'Ausencia de profesor'
  }
  if (occurrence.status === 'ClosedDay') return 'Día cerrado'
  if (occurrence.status === 'Cancelled' && occurrence.absence) return 'Cancelada (ausencia)'
  if (occurrence.status === 'Exception') return 'Horario especial'
  return OCCURRENCE_STYLES[occurrence.status].label
}

export type { FitnessInstructorAbsence }
