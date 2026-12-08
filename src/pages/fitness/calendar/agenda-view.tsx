import { Ban, CalendarDays, UserRound, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { scheduleTimeLabel } from '@/lib/fitness'
import { OCCURRENCE_STYLES, longDayLabel, occurrenceStatusLabel } from './occurrences'
import type { CalendarOccurrence } from './occurrences'

interface AgendaViewProps {
  occurrences: CalendarOccurrence[]
  onSelectOccurrence: (occurrence: CalendarOccurrence) => void
}

export function AgendaView({ occurrences, onSelectOccurrence }: AgendaViewProps) {
  const byDate = new Map<string, CalendarOccurrence[]>()
  for (const occurrence of occurrences) {
    const list = byDate.get(occurrence.date) ?? []
    list.push(occurrence)
    byDate.set(occurrence.date, list)
  }

  const dates = [...byDate.keys()].sort()

  if (dates.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center dark:border-slate-700 dark:bg-slate-900/60">
        <CalendarDays className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Sin eventos en este período
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {dates.map((date) => {
        const dayOccurrences = (byDate.get(date) ?? []).sort((a, b) => a.startMinutes - b.startMinutes)
        return (
          <div
            key={date}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/60"
          >
            <h3 className="border-b border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-800 dark:border-slate-700 dark:text-slate-100">
              {longDayLabel(date)}
            </h3>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {dayOccurrences.map((occurrence) => {
                const style = OCCURRENCE_STYLES[occurrence.status]
                return (
                  <li key={occurrence.key}>
                    <button
                      type="button"
                      onClick={() => onSelectOccurrence(occurrence)}
                      className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <span className="min-w-[104px] text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                        {scheduleTimeLabel(occurrence.startTime, occurrence.endTime)}
                      </span>
                      <span className={cn(
                        'inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-xs font-bold',
                        style.chip,
                      )}
                      >
                        <span className={cn('h-2 w-2 rounded-full', style.dot)} />
                        {occurrence.modalityName}
                      </span>
                      <span className="inline-flex min-w-0 items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                        <UserRound className="h-3.5 w-3.5 shrink-0" />
                        {occurrence.instructorName || 'Sin profesor'}
                      </span>
                      {occurrence.capacity != null && (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                          <Users className="h-3.5 w-3.5" />
                          {occurrence.occupied ?? 0}/{occurrence.capacity}
                        </span>
                      )}
                      {occurrence.status === 'Cancelled' || occurrence.status === 'ClosedDay' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F43F5E] dark:text-rose-400">
                          <Ban className="h-3.5 w-3.5" />
                          {occurrenceStatusLabel(occurrence)}
                        </span>
                      ) : occurrence.status !== 'Scheduled' ? (
                        <span
                          className={cn(
                            'text-xs font-semibold',
                            occurrence.status === 'Absence'
                              ? 'text-[#B45309] dark:text-amber-400'
                              : 'text-[#7E22CE] dark:text-purple-400',
                          )}
                        >
                          {occurrenceStatusLabel(occurrence)}
                          {occurrence.absence?.replacementName
                            ? ` · ${occurrence.absence.replacementName}`
                            : ''}
                        </span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
