import { Fragment } from 'react'
import { UserRound, Users, Ban } from 'lucide-react'
import { cn } from '@/lib/utils'
import { scheduleTimeLabel, timeLabel } from '@/lib/fitness'
import {
  OCCURRENCE_STYLES,
  dateToIso,
  dayHeaderLabel,
  layoutDayEvents,
  occurrenceStatusLabel,
} from './occurrences'
import type { CalendarOccurrence } from './occurrences'

const HOUR_HEIGHT = 52

interface WeekViewProps {
  days: string[]
  occurrences: CalendarOccurrence[]
  closedDays: Map<string, unknown[]>
  today: string
  selectedDay: string
  onSelectDay: (date: string) => void
  onSelectOccurrence: (occurrence: CalendarOccurrence) => void
}

function hourRangeFor(occurrences: CalendarOccurrence[]) {
  let min = 8 * 60
  let max = 20 * 60
  for (const occurrence of occurrences) {
    min = Math.min(min, Math.floor(occurrence.startMinutes / 60) * 60)
    max = Math.max(max, Math.ceil(occurrence.endMinutes / 60) * 60)
  }
  const startHour = Math.max(0, Math.min(min / 60, 23))
  const endHour = Math.max(startHour + 1, Math.min(max / 60, 24))
  return { startHour, endHour }
}

export function WeekView({
  days,
  occurrences,
  today,
  selectedDay,
  onSelectDay,
  onSelectOccurrence,
}: WeekViewProps) {
  const hours = hourRangeFor(occurrences)
  const hourCount = hours.endHour - hours.startHour
  const byDay = new Map<string, CalendarOccurrence[]>()
  for (const occurrence of occurrences) {
    const list = byDay.get(occurrence.date) ?? []
    list.push(occurrence)
    byDay.set(occurrence.date, list)
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/60">
      <div className="grid grid-cols-[72px_repeat(7,minmax(120px,1fr))] border-b border-slate-200 dark:border-slate-700">
        <div className="border-r border-slate-200 dark:border-slate-700" />
        {days.map((day) => {
          const isToday = day === today
          const isSelected = day === selectedDay
          return (
            <button
              key={day}
              type="button"
              onClick={() => onSelectDay(day)}
              className={cn(
                'px-1 py-2.5 text-center text-xs font-semibold text-slate-600 transition dark:text-slate-300',
                'border-r border-slate-200 last:border-r-0 dark:border-slate-700',
                isToday && 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
                isSelected && !isToday && 'bg-slate-50 dark:bg-slate-800/60',
              )}
            >
              {dayHeaderLabel(day)}
            </button>
          )
        })}
      </div>

      <div className="max-h-[calc(100vh-360px)] min-h-[420px] overflow-y-auto">
        <div className="relative grid grid-cols-[72px_repeat(7,minmax(120px,1fr))]">
          <div className="relative border-r border-slate-200 dark:border-slate-700">
            {Array.from({ length: hourCount }, (_, index) => (
              <div
                key={index}
                className="relative"
                style={{ height: HOUR_HEIGHT }}
              >
                <span className="absolute -top-2 right-2 text-[11px] font-medium tabular-nums text-slate-400 dark:text-slate-500">
                  {String(hours.startHour + index).padStart(2, '0')}:00
                </span>
              </div>
            ))}
          </div>

          {days.map((day) => {
            const dayOccurrences = byDay.get(day) ?? []
            const positioned = layoutDayEvents(dayOccurrences)
            const isToday = day === today
            const totalHeight = hourCount * HOUR_HEIGHT
            const now = new Date()
            const nowMinutes = now.getHours() * 60 + now.getMinutes()
            const showNowLine =
              isToday &&
              day === dateToIso(now) &&
              nowMinutes >= hours.startHour * 60 &&
              nowMinutes <= hours.endHour * 60

            return (
              <div
                key={day}
                className={cn(
                  'relative border-r border-slate-200 last:border-r-0 dark:border-slate-700',
                  isToday && 'bg-blue-50/40 dark:bg-blue-950/20',
                )}
                style={{ height: totalHeight }}
              >
                {Array.from({ length: hourCount }, (_, index) => (
                  <div
                    key={index}
                    className="border-b border-slate-100 dark:border-slate-800"
                    style={{ height: HOUR_HEIGHT }}
                  />
                ))}

                {showNowLine && (
                  <div
                    className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-[#3478FF]"
                    style={{ top: ((nowMinutes - hours.startHour * 60) / 60) * HOUR_HEIGHT }}
                  />
                )}

                {positioned.map(({ occurrence, column, columns }) => {
                  const style = OCCURRENCE_STYLES[occurrence.status]
                  const top = ((occurrence.startMinutes - hours.startHour * 60) / 60) * HOUR_HEIGHT
                  const rawHeight = ((occurrence.endMinutes - occurrence.startMinutes) / 60) * HOUR_HEIGHT
                  const height = Math.max(rawHeight, 34)
                  const width = `calc(${100 / columns}% - 4px)`
                  const left = `calc(${(column * 100) / columns}% + 2px)`
                  const compact = rawHeight < 60

                  return (
                    <button
                      key={occurrence.key}
                      type="button"
                      onClick={() => onSelectOccurrence(occurrence)}
                      className={cn(
                        'absolute z-[5] overflow-hidden rounded-[7px] border p-1.5 text-left shadow-sm transition',
                        style.card,
                        (occurrence.status === 'Cancelled' || occurrence.status === 'ClosedDay') &&
                          'line-through decoration-1',
                      )}
                      style={{ top, height: height - 2, left, width }}
                      title={`${occurrence.modalityName} · ${scheduleTimeLabel(occurrence.startTime, occurrence.endTime)}`}
                    >
                      <p className="text-[10px] font-medium tabular-nums opacity-80">
                        {timeLabel(occurrence.startTime)} – {timeLabel(occurrence.endTime)}
                      </p>
                      <p className={cn('font-bold leading-tight', compact ? 'text-[11px]' : 'text-xs')}>
                        {occurrence.modalityName}
                      </p>
                      {!compact && (
                        <div className="mt-0.5 space-y-0.5 text-[11px] opacity-90">
                          <p className="flex items-center gap-1 truncate">
                            <UserRound className="h-3 w-3 shrink-0" />
                            {occurrence.instructorName || 'Sin profesor'}
                          </p>
                          {occurrence.capacity != null && (
                            <p className="flex items-center gap-1">
                              <Users className="h-3 w-3 shrink-0" />
                              {occurrence.occupied ?? 0}/{occurrence.capacity}
                            </p>
                          )}
                          {(occurrence.status === 'Cancelled' || occurrence.status === 'ClosedDay') && (
                            <p className="flex items-center gap-1 font-semibold">
                              <Ban className="h-3 w-3 shrink-0" />
                              {occurrenceStatusLabel(occurrence)}
                            </p>
                          )}
                          {occurrence.status === 'Absence' && (
                            <p className="truncate font-semibold">
                              {occurrenceStatusLabel(occurrence)}
                              {occurrence.absence?.replacementName
                                ? ` · ${occurrence.absence.replacementName}`
                                : ''}
                            </p>
                          )}
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
      <Fragment />
    </div>
  )
}
