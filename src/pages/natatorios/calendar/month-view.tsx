import { cn } from '@/lib/utils'
import { timeLabel } from '@/pages/natatorios/lib'
import { STATUS_CARD_STYLES, hexToRgba, timeToMinutes } from './calendar-utils'
import type { NatatoriosOccurrence } from '@/types/natatorios'

const WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const MAX_EVENTS_PER_CELL = 3

interface MonthViewProps {
  cells: string[]
  occurrences: NatatoriosOccurrence[]
  today: string
  selectedDay: string
  onSelectDay: (date: string) => void
}

export function MonthView({ cells, occurrences, today, selectedDay, onSelectDay }: MonthViewProps) {
  const anchor = cells[Math.floor(cells.length / 2)]
  const anchorMonth = new Date(Number(anchor.slice(0, 4)), Number(anchor.slice(5, 7)) - 1, 1).getMonth()

  const byDay = new Map<string, NatatoriosOccurrence[]>()
  for (const occurrence of occurrences) {
    const list = byDay.get(occurrence.date) ?? []
    list.push(occurrence)
    byDay.set(occurrence.date, list)
  }

  const rows: string[][] = []
  for (let index = 0; index < cells.length; index += 7) {
    rows.push(cells.slice(index, index + 7))
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/60">
      <div className="grid min-w-[640px] grid-cols-7 border-b border-slate-200 dark:border-slate-700">
        {WEEKDAY_HEADERS.map((label) => (
          <div key={label} className="px-1 py-2.5 text-center text-xs font-semibold text-slate-600 dark:text-slate-300">
            {label}
          </div>
        ))}
      </div>

      <div className="divide-y divide-slate-200 dark:divide-slate-700">
        {rows.map((row, rowIndex) => (
          <div key={rowIndex} className="grid grid-cols-7">
            {row.map((day) => {
              const date = new Date(
                Number(day.slice(0, 4)),
                Number(day.slice(5, 7)) - 1,
                Number(day.slice(8, 10)),
              )
              const outside = date.getMonth() !== anchorMonth
              const dayOccurrences = (byDay.get(day) ?? ([] as NatatoriosOccurrence[]))
                .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
              const visible = dayOccurrences.slice(0, MAX_EVENTS_PER_CELL)
              const hiddenCount = dayOccurrences.length - visible.length

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => onSelectDay(day)}
                  className={cn(
                    'min-h-[104px] border-r border-slate-200 p-1.5 text-left align-top transition last:border-r-0 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50',
                    outside && 'bg-slate-50/60 opacity-50 dark:bg-slate-900/40',
                    day === today && 'bg-blue-50/70 dark:bg-blue-950/40',
                    day === selectedDay && !outside && 'ring-1 ring-inset ring-[#3478FF]',
                  )}
                >
                  <span
                    className={cn(
                      'text-xs font-bold',
                      day === today
                        ? 'inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#3478FF] px-1 text-white'
                        : 'text-slate-700 dark:text-slate-300',
                    )}
                  >
                    {date.getDate()}
                  </span>
                  <div className="mt-1 space-y-1">
                    {visible.map((occurrence) => {
                      const isScheduled = occurrence.status === 'Scheduled'
                      const style = STATUS_CARD_STYLES[occurrence.status]
                      return (
                        <div
                          key={`${occurrence.scheduleId}|${occurrence.date}`}
                          className={cn(
                            'flex items-center gap-1 truncate rounded-md border px-1 py-0.5 text-[10.5px] font-medium',
                            isScheduled ? 'text-slate-800 dark:text-slate-100' : style.card,
                            (occurrence.status === 'Cancelled' ||
                              occurrence.status === 'Closed' ||
                              occurrence.status === 'AbsentCancelled') && 'line-through',
                          )}
                          style={
                            isScheduled
                              ? {
                                  backgroundColor: hexToRgba(occurrence.activityColor, 0.16),
                                  borderColor: hexToRgba(occurrence.activityColor, 0.65),
                                }
                              : {}
                          }
                        >
                          <span
                            className={cn('h-2 w-2 shrink-0 rounded-full', isScheduled ? '' : style.dot)}
                            style={isScheduled ? { backgroundColor: occurrence.activityColor } : {}}
                          />
                          <span className="tabular-nums opacity-80">{timeLabel(occurrence.startTime)}</span>
                  <span className="truncate">{occurrence.activityName}</span>
                  {occurrence.occupancyAvailable && (
                    <span className="ml-auto shrink-0 tabular-nums opacity-70">{occurrence.occupied ?? 0}/{occurrence.capacity ?? '∞'}</span>
                  )}
                </div>
                      )
                    })}
                    {hiddenCount > 0 && (
                      <p className="px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        +{hiddenCount} más
                      </p>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
