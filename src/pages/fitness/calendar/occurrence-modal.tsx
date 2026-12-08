import { Ban, CalendarDays, ChevronRight, Pencil, UserRound, UserRoundX, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { dayLabel, exceptionTypeLabel, scheduleTimeLabel, timeLabel } from '@/lib/fitness'
import { cn } from '@/lib/utils'
import {
  OCCURRENCE_STYLES,
  longDayLabel,
  occurrenceStatusLabel,
} from './occurrences'
import type { CalendarOccurrence } from './occurrences'

interface DayModalProps {
  date: string | null
  occurrences: CalendarOccurrence[]
  onClose: () => void
  onSelectOccurrence: (occurrence: CalendarOccurrence) => void
}

export function DayModal({ date, occurrences, onClose, onSelectOccurrence }: DayModalProps) {
  const sorted = [...occurrences].sort((a, b) => a.startMinutes - b.startMinutes)
  return (
    <Modal
      open={date !== null}
      onClose={onClose}
      title={date ? longDayLabel(date) : ''}
      description={
        sorted.length === 0
          ? 'Sin clases ni eventos este día.'
          : `${sorted.length} evento(s) en el día.`
      }
      className="sm:max-w-lg"
    >
      <div className="space-y-2 px-5 py-4 sm:px-6">
        {sorted.map((occurrence) => {
          const style = OCCURRENCE_STYLES[occurrence.status]
          return (
            <button
              key={occurrence.key}
              type="button"
              onClick={() => onSelectOccurrence(occurrence)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition',
                style.chip,
              )}
            >
              <span className="text-xs font-bold tabular-nums">
                {timeLabel(occurrence.startTime)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{occurrence.modalityName}</span>
                <span className="block truncate text-xs opacity-80">
                  {scheduleTimeLabel(occurrence.startTime, occurrence.endTime)} ·{' '}
                  {occurrence.instructorName || 'Sin profesor'}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
            </button>
          )
        })}
        {sorted.length === 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            <CalendarDays className="h-4 w-4" />
            Este día no tiene clases programadas.
          </div>
        )}
      </div>
    </Modal>
  )
}

interface OccurrenceModalProps {
  occurrence: CalendarOccurrence | null
  onClose: () => void
  onEditException: (exceptionId: string) => void
  onEditAbsence: (absenceId: string) => void
  onCreateAbsenceFor: (occurrence: CalendarOccurrence) => void
  onCancelClassFor: (occurrence: CalendarOccurrence) => void
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-100">{children}</p>
    </div>
  )
}

export function OccurrenceModal({
  occurrence,
  onClose,
  onEditException,
  onEditAbsence,
  onCreateAbsenceFor,
  onCancelClassFor,
}: OccurrenceModalProps) {
  if (!occurrence) return null
  const style = OCCURRENCE_STYLES[occurrence.status]
  const isCancelled = occurrence.status === 'Cancelled' || occurrence.status === 'ClosedDay'

  return (
    <Modal
      open={occurrence !== null}
      onClose={onClose}
      title={occurrence.modalityName}
      description={longDayLabel(occurrence.date)}
      className="sm:max-w-lg"
    >
      <div className="space-y-4 px-5 py-5 sm:px-6">
        <div className={cn('inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-bold', style.chip)}>
          <span className={cn('h-2.5 w-2.5 rounded-full', style.dot)} />
          {occurrenceStatusLabel(occurrence)}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Horario">
            {scheduleTimeLabel(occurrence.startTime, occurrence.endTime)}
          </Field>
          <Field label="Fecha">{longDayLabel(occurrence.date)}</Field>
          <Field label="Profesor">
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="h-4 w-4 text-slate-400" />
              {occurrence.instructorName || 'Sin profesor'}
            </span>
          </Field>
          <Field label="Ocupación / Cupo">
            {occurrence.capacity == null ? (
              'Sin cupo configurado'
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-slate-400" />
                {occurrence.occupied == null
                  ? `${occurrence.capacity} cupos`
                  : `${occurrence.occupied}/${occurrence.capacity}`}
              </span>
            )}
          </Field>
        </div>

        {occurrence.exception && (
          <div className="rounded-xl border border-[#A855F7]/40 bg-[#A855F7]/10 p-3">
            <p className="text-xs font-bold text-purple-700 dark:text-purple-300">
              Excepción aplicable · {exceptionTypeLabel(occurrence.exception.exceptionType)}
            </p>
            <p className="mt-1 text-sm text-purple-900 dark:text-purple-100">{occurrence.exception.reason}</p>
            <p className="mt-1 text-[11px] text-purple-700/80 dark:text-purple-300/80">
              Aplica solo a esta fecha. No modifica el horario habitual recurrente.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => onEditException(occurrence.exception!.id)}
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar excepción
            </Button>
          </div>
        )}

        {occurrence.absence && (
          <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3">
            <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
              Ausencia de {occurrence.absence.instructorName}
            </p>
            <p className="mt-1 text-sm text-amber-900 dark:text-amber-100">{occurrence.absence.reason}</p>
            {occurrence.absence.replacementName && (
              <p className="mt-1 text-xs font-semibold text-amber-800 dark:text-amber-200">
                Reemplazo: {occurrence.absence.replacementName}
              </p>
            )}
            {occurrence.absence.status === 'PendingReplacement' && (
              <Badge variant="warning" className="mt-1">Pendiente de reemplazo</Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => onEditAbsence(occurrence.absence!.id)}
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar ausencia
            </Button>
          </div>
        )}

        <p className="text-[11px] text-slate-400 dark:text-slate-500">
          Ocurrencia del horario habitual ({dayLabel(
            ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][
              new Date(`${occurrence.date}T12:00:00`).getDay()
            ],
          )} {scheduleTimeLabel(occurrence.startTime, occurrence.endTime)}).
        </p>
      </div>

      {!isCancelled && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-4 sm:px-6 dark:border-slate-800">
          <Button variant="outline" size="sm" onClick={() => onCreateAbsenceFor(occurrence)}>
            <UserRoundX className="h-3.5 w-3.5" />
            Registrar ausencia
          </Button>
          <Button variant="danger" size="sm" onClick={() => onCancelClassFor(occurrence)}>
            <Ban className="h-3.5 w-3.5" />
            Cancelar clase de este día
          </Button>
        </div>
      )}
    </Modal>
  )
}
