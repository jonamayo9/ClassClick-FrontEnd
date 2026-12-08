import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  ABSENCE_STATUS_LABELS,
  EXCEPTION_TYPE_LABELS,
  OCCURRENCE_STATUS_LABELS,
  badgeVariantForTone,
  dayLabel,
  occurrenceStatusTone,
  scheduleTimeLabel,
} from '@/pages/natatorios/lib'
import { CalendarOff, UserRound, Users, UserX, Waves } from 'lucide-react'
import type { NatatoriosOccurrence } from '@/types/natatorios'

interface OccurrenceModalProps {
  occurrence: NatatoriosOccurrence | null
  onClose: () => void
  onRegisterAbsence: (occurrence: NatatoriosOccurrence) => void
}

export function OccurrenceModal({ occurrence, onClose, onRegisterAbsence }: OccurrenceModalProps) {
  const tone = occurrence ? occurrenceStatusTone(occurrence.status) : 'green'

  return (
    <Modal
      open={occurrence !== null}
      onClose={onClose}
      ariaLabel="Detalle de clase"
      title="Detalle de clase"
      className="sm:max-w-lg"
    >
      {occurrence && (
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div
            className="rounded-xl border p-3"
            style={{
              backgroundColor: `${occurrence.activityColor}18`,
              borderColor: `${occurrence.activityColor}55`,
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: occurrence.activityColor }}
              />
              <p className="text-sm font-bold text-slate-900 dark:text-white">{occurrence.activityName}</p>
              {occurrence.levelName && (
                <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-900/50 dark:text-slate-300">
                  {occurrence.levelName}
                </span>
              )}
              {occurrence.isFreeSwim && (
                <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-bold text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
                  Natación libre
                </span>
              )}
              {occurrence.isSpecialHours && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                  Horario especial
                </span>
              )}
              <span className="ml-auto">
                <Badge variant={badgeVariantForTone(tone)}>
                  {OCCURRENCE_STATUS_LABELS[occurrence.status]}
                </Badge>
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {dayLabel(occurrence.dayOfWeek)} · {scheduleTimeLabel(occurrence.startTime, occurrence.endTime)}
              {occurrence.isSpecialHours && occurrence.originalStartTime && occurrence.originalEndTime && (
                <span className="block text-[11px] text-amber-600 dark:text-amber-400">
                  Horario habitual: {scheduleTimeLabel(occurrence.originalStartTime, occurrence.originalEndTime)}
                </span>
              )}
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
              <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>{occurrence.instructorName || 'Sin profesor asignado'}</span>
            </div>
            <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
              <Waves className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>
                {occurrence.poolName || 'Sin pileta asignada'}
                {occurrence.spaces.length > 0 && (
                  <span className="text-slate-500 dark:text-slate-400">
                    {' '}· {occurrence.spaces.map((space) => space.spaceName).join(', ')}
                  </span>
                )}
              </span>
            </div>
            <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>
                Capacidad: {occurrence.capacity ?? 'sin definir'}
                <span className="block text-[11px] text-slate-400 dark:text-slate-500">
                  {occurrence.occupancyAvailable
                    ? `Inscriptos: ${occurrence.occupied ?? 0}${occurrence.available != null ? ` · Libres: ${occurrence.available}` : ''}`
                    : 'La ocupación no está disponible.'}
                </span>
                {occurrence.occupancyAvailable &&
                  ((occurrence.recoveryOccupied ?? 0) > 0 ||
                    (occurrence.trialOccupied ?? 0) > 0 ||
                    (occurrence.freeSwimOccupied ?? 0) > 0) && (
                    <span className="block text-[11px] text-slate-400 dark:text-slate-500">
                      Recuperaciones: {occurrence.recoveryOccupied ?? 0} · Pruebas: {occurrence.trialOccupied ?? 0} · Natación libre: {occurrence.freeSwimOccupied ?? 0}
                    </span>
                  )}
              </span>
            </div>
          </div>

          {occurrence.status !== 'Scheduled' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/40">
              <p className="font-bold text-slate-700 dark:text-slate-200">
                {occurrence.status === 'Closed'
                  ? 'La clase no se dicta por un cierre'
                  : occurrence.status === 'Cancelled'
                    ? 'Clase cancelada'
                    : occurrence.status === 'AbsentReplaced'
                      ? 'Profesor reemplazado'
                      : occurrence.status === 'AbsentCancelled'
                        ? 'Clase cancelada por ausencia'
                        : 'Profesor ausente sin reemplazo'}
              </p>
              {occurrence.exceptionReason && (
                <p className="mt-1 flex items-start gap-1.5 text-slate-500 dark:text-slate-400">
                  <CalendarOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {occurrence.exceptionReason}
                </p>
              )}
              {occurrence.absenceReason && (
                <p className="mt-1 flex items-start gap-1.5 text-slate-500 dark:text-slate-400">
                  <UserX className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {occurrence.absenceReason}
                  {occurrence.replacementName && ` · Reemplaza: ${occurrence.replacementName}`}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            {occurrence.instructorUserId && occurrence.status !== 'Closed' && !occurrence.absenceId && (
              <Button variant="outline" size="sm" onClick={() => onRegisterAbsence(occurrence)}>
                <UserX className="h-3.5 w-3.5" />
                Registrar ausencia
              </Button>
            )}
            <Button size="sm" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

export { ABSENCE_STATUS_LABELS, EXCEPTION_TYPE_LABELS }





