import { cn } from '@/lib/utils'
import {
  ABSENCE_STATUS_LABELS,
  EXCEPTION_TYPE_LABELS,
  OCCURRENCE_STATUS_LABELS,
  badgeVariantForTone,
  occurrenceStatusTone,
  scheduleTimeLabel,
} from '@/pages/natatorios/lib'
import { Badge } from '@/components/ui/badge'
import { STATUS_CARD_STYLES, longDayLabel, timeToMinutes } from './calendar-utils'
import type { NatatoriosCalendarException, NatatoriosOccurrence } from '@/types/natatorios'
import { CalendarOff, Users, Waves } from 'lucide-react'

interface AgendaViewProps {
  occurrences: NatatoriosOccurrence[]
  exceptions: NatatoriosCalendarException[]
  onSelectOccurrence: (occurrence: NatatoriosOccurrence) => void
}

export function AgendaView({ occurrences, exceptions, onSelectOccurrence }: AgendaViewProps) {
  const byDate = new Map<string, NatatoriosOccurrence[]>()

  for (const occurrence of occurrences) {
    const list = byDate.get(occurrence.date) ?? []
    list.push(occurrence)
    byDate.set(occurrence.date, list)
  }

  const exceptionsByDate = new Map<string, NatatoriosCalendarException[]>()
  for (const exception of exceptions) {
    const list = exceptionsByDate.get(exception.date) ?? []
    list.push(exception)
    exceptionsByDate.set(exception.date, list)
  }

  const dates = Array.from(new Set([...byDate.keys(), ...exceptionsByDate.keys()])).sort()

  if (dates.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900/60">
        <CalendarOff className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
        <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Sin clases en el período</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Ajustá los filtros o creá horarios para ver la agenda.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {dates.map((date) => {
        const dayOccurrences = (byDate.get(date) ?? ([] as NatatoriosOccurrence[]))
          .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
        const dayExceptions = exceptionsByDate.get(date) ?? []

        return (
          <div key={date} className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/60">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-800/40">
              <h3 className="text-sm font-bold capitalize text-slate-800 dark:text-slate-100">{longDayLabel(date)}</h3>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {dayOccurrences.length} clase(s)
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {dayOccurrences.map((occurrence) => {
                const isScheduled = occurrence.status === 'Scheduled'
                const tone = occurrenceStatusTone(occurrence.status)
                const style = STATUS_CARD_STYLES[occurrence.status]

                return (
                  <button
                    key={`${occurrence.scheduleId}|${occurrence.date}`}
                    type="button"
                    onClick={() => onSelectOccurrence(occurrence)}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <span
                      className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', isScheduled ? '' : style.dot)}
                      style={isScheduled ? { backgroundColor: occurrence.activityColor } : {}}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">
                          {scheduleTimeLabel(occurrence.startTime, occurrence.endTime)}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {occurrence.activityName}
                        </span>
                        {occurrence.levelName && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {occurrence.levelName}
                          </span>
                        )}
                        {occurrence.isFreeSwim && (
                          <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-bold text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
                            Natación libre
                          </span>
                        )}
                        <span className="ml-auto">
                          <Badge variant={badgeVariantForTone(tone)}>
                            {occurrence.status === 'AbsentReplaced' && occurrence.replacementName
                              ? `Reemplazo · ${occurrence.replacementName}`
                              : occurrence.status === 'AbsentCancelled'
                                ? ABSENCE_STATUS_LABELS.Cancelled
                                : OCCURRENCE_STATUS_LABELS[occurrence.status]}
                          </Badge>
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{occurrence.instructorName || 'Sin profesor asignado'}</span>
                        {occurrence.poolName && (
                          <span className="inline-flex items-center gap-1">
                            <Waves className="h-3 w-3" />
                            {occurrence.poolName}
                            {occurrence.spaces.length > 0 && ` · ${occurrence.spaces.map((space) => space.spaceName).join(', ')}`}
                          </span>
                        )}
                        {occurrence.occupancyAvailable && (
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {occurrence.occupied ?? 0}/{occurrence.capacity ?? 'sin cupo'} inscriptos
                            {occurrence.available != null && ` · ${occurrence.available} libres`}
                          </span>
                        )}
                      </div>
                      {occurrence.exceptionReason && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                          {occurrence.exceptionReason}
                        </p>
                      )}
                      {occurrence.absenceReason && (
                        <p className="mt-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                          Motivo de ausencia: {occurrence.absenceReason}
                        </p>
                      )}
                    </div>
                  </button>
                )
              })}

              {dayExceptions.map((exception) => (
                <div key={exception.id} className="flex items-center gap-2 px-4 py-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <CalendarOff className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    {EXCEPTION_TYPE_LABELS[exception.exceptionType]}
                  </span>
                  <span>· {exception.reason}</span>
                  {(exception.poolName || exception.spaceName) && (
                    <span>· {exception.poolName ?? ''}{exception.spaceName ? ` / ${exception.spaceName}` : ''}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}




