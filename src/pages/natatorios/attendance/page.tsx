import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { DatePicker } from '@/components/ui/date-picker'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { FieldLabel, shortDate } from '../components/finance-ui'
import { NatatoriosPageHeader } from '../components/page-header'
import { usePermission } from '@/hooks/usePermission'
import { localTodayIso, scheduleTimeLabel } from '../lib'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { remoteLookups } from '../remote-lookups'
import type {
  NatatoriosAttendance,
  NatatoriosAttendanceRosterItem,
  NatatoriosAttendanceStatus,
} from '@/types/natatorios'
import { CalendarCheck2, CheckCircle2, Settings2, Users, XCircle } from 'lucide-react'

const ATTENDANCE_LABELS: Record<NatatoriosAttendanceStatus, string> = {
  Present: 'Presente',
  Absent: 'Ausente',
  JustifiedAbsence: 'Justificada',
  Cancelled: 'Cancelada',
  Recovered: 'Recuperada',
}

const ATTENDANCE_TONE: Record<NatatoriosAttendanceStatus, 'success' | 'danger' | 'warning' | 'default' | 'violet'> = {
  Present: 'success',
  Absent: 'danger',
  JustifiedAbsence: 'warning',
  Cancelled: 'default',
  Recovered: 'violet',
}

interface AttendanceDraft {
  memberId: string
  enrollmentId: string
  scheduleId?: string | null
  status: NatatoriosAttendanceStatus
  notes?: string
  justification?: string
}

type AttendanceDraftMap = Record<string, Record<string, AttendanceDraft>>

const STATUS_OPTIONS: NatatoriosAttendanceStatus[] = [
  'Present',
  'Absent',
  'JustifiedAbsence',
  'Cancelled',
  'Recovered',
]

function todayIso() {
  return localTodayIso()
}

export function NatatoriosAttendancePage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const navigate = useNavigate()
  const canAttendance = usePermission('natatorios-attendance')
  const canJustify = usePermission('natatorios-attendance-justify')
  const canSettings = usePermission('natatorios-attendance-settings')

  const [date, setDate] = useState(todayIso())
  const [activityId, setActivityId] = useState('')
  const [scheduleId, setScheduleId] = useState('')
  const [rosterSearchInput, setRosterSearchInput] = useState('')
  const [rosterSearch, setRosterSearch] = useState('')
  const [rosterPage, setRosterPage] = useState(1)
  const [rosterPageSize, setRosterPageSize] = useState(25)
  const [draftsByContext, setDraftsByContext] = useState<AttendanceDraftMap>({})
  const [saving, setSaving] = useState(false)
  const [savingRow, setSavingRow] = useState('')
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false)

  const [historySearchInput, setHistorySearchInput] = useState('')
  const [historySearch, setHistorySearch] = useState('')
  const [historyStatus, setHistoryStatus] = useState('')
  const [historyFrom, setHistoryFrom] = useState('')
  const [historyTo, setHistoryTo] = useState('')
  const [historyPage, setHistoryPage] = useState(1)
  const [historyPageSize, setHistoryPageSize] = useState(20)

  useEffect(() => {
    setRosterPage(1)
  }, [date, activityId, scheduleId])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRosterSearch(rosterSearchInput)
      setRosterPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [rosterSearchInput])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setHistorySearch(historySearchInput)
      setHistoryPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [historySearchInput])

  const rosterQuery = useQuery({
    queryKey: ['natatorios-attendance-roster', slug, date, activityId, scheduleId, rosterSearch, rosterPage, rosterPageSize],
    queryFn: () =>
      natatoriosApi.attendance.roster(slug, {
        date,
        activityId,
        scheduleId: scheduleId || undefined,
        search: rosterSearch || undefined,
        page: rosterPage,
        pageSize: rosterPageSize,
      }),
    enabled: !!slug && !!activityId,
    retry: false,
  })

  const roster = rosterQuery.data
  const rosterItems = roster?.members.items
  const rosterMembers = rosterItems ?? []
  const rosterContext = `${date}|${activityId}|${scheduleId || 'all'}`
  const marks = draftsByContext[rosterContext] ?? {}

  useEffect(() => {
    if (!rosterItems || rosterItems.length === 0) return
    setDraftsByContext((current) => {
      const nextForContext = { ...(current[rosterContext] ?? {}) }
      for (const item of rosterItems) {
        if (!item.status || nextForContext[item.enrollmentId]) continue
        nextForContext[item.enrollmentId] = {
          memberId: item.memberId,
          enrollmentId: item.enrollmentId,
          scheduleId: item.scheduleId,
          status: item.status,
          notes: item.notes ?? undefined,
          justification: item.justification ?? undefined,
        }
      }
      return { ...current, [rosterContext]: nextForContext }
    })
  }, [rosterItems, rosterContext])

  const markedCount = Object.keys(marks).length

  const historyQuery = useQuery({
    queryKey: ['natatorios-attendance-history', slug, historySearch, historyStatus, historyFrom, historyTo, historyPage, historyPageSize],
    queryFn: () =>
      natatoriosApi.attendance.list(slug, {
        from: historyFrom || undefined,
        to: historyTo || undefined,
        search: historySearch || undefined,
        status: historyStatus || undefined,
        page: historyPage,
        pageSize: historyPageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  function setMark(item: NatatoriosAttendanceRosterItem, status: NatatoriosAttendanceStatus) {
    setDraftsByContext((current) => ({
      ...current,
      [rosterContext]: {
        ...(current[rosterContext] ?? {}),
        [item.enrollmentId]: {
          memberId: item.memberId,
          enrollmentId: item.enrollmentId,
          scheduleId: item.scheduleId,
          status,
          notes: current[rosterContext]?.[item.enrollmentId]?.notes,
          justification: current[rosterContext]?.[item.enrollmentId]?.justification,
        },
      },
    }))
  }

  function setDraftField(item: NatatoriosAttendanceRosterItem, field: 'notes' | 'justification', value: string) {
    setDraftsByContext((current) => ({
      ...current,
      [rosterContext]: {
        ...(current[rosterContext] ?? {}),
        [item.enrollmentId]: {
          memberId: item.memberId,
          enrollmentId: item.enrollmentId,
          scheduleId: item.scheduleId,
          status: current[rosterContext]?.[item.enrollmentId]?.status ?? 'Present',
          notes: field === 'notes' ? value : current[rosterContext]?.[item.enrollmentId]?.notes,
          justification: field === 'justification' ? value : current[rosterContext]?.[item.enrollmentId]?.justification,
        },
      },
    }))
  }

  async function performSave() {
    const items = Object.values(marks).map((item) => ({
      memberId: item.memberId,
      enrollmentId: item.enrollmentId,
      scheduleId: item.scheduleId,
      status: item.status,
      notes: item.notes?.trim() || undefined,
      justification: item.justification?.trim() || undefined,
    }))

    setSaving(true)
    try {
      await natatoriosApi.attendance.save(slug, {
        date,
        activityId,
        scheduleId: scheduleId || null,
        items,
      })
      toast('Asistencias guardadas.')
      await rosterQuery.refetch()
      await historyQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudieron guardar las asistencias.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function saveRoster() {
    const items = Object.values(marks)
    if (items.length === 0) {
      toast('Marcá al menos un socio antes de guardar.', 'error')
      return
    }

    if (items.some((item) => item.status === 'Absent' || item.status === 'JustifiedAbsence')) {
      setConfirmSaveOpen(true)
      return
    }

    await performSave()
  }

  async function saveRow(item: NatatoriosAttendanceRosterItem) {
    const draft = marks[item.enrollmentId]
    if (!draft || !item.attendanceId) return

    setSavingRow(item.attendanceId)
    try {
      await natatoriosApi.attendance.setStatus(slug, item.attendanceId, {
        status: draft.status,
        notes: draft.notes?.trim() || undefined,
        justification: draft.justification?.trim() || undefined,
      })
      toast('Asistencia actualizada.')
      await rosterQuery.refetch()
      await historyQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo actualizar la asistencia.', 'error')
    } finally {
      setSavingRow('')
    }
  }


  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Asistencias"
        description="Pase de lista por fecha, actividad y horario. Los cambios quedan auditados."
        actions={
          canSettings ? (
            <Button variant="outline" className="h-10" onClick={() => navigate(`/natatorios/${slug}/attendance/settings`)}>
              <Settings2 className="h-4 w-4" /> Configuración
            </Button>
          ) : undefined
        }
      />

      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <FieldLabel>Fecha</FieldLabel>
            <DatePicker value={date} onChange={(value) => { setDate(value); setRosterPage(1) }} />
          </div>
          <div>
            <FieldLabel>Actividad</FieldLabel>
            <RemoteCombobox
              value={activityId}
              onValueChange={(value) => {
                setActivityId(value)
                setRosterPage(1)
              }}
              remoteKey={`activities:${slug}`}
              fetchPage={(search, page) => remoteLookups.activities(slug, search, page, { isActive: true })}
              placeholder="Seleccionar actividad"
              searchPlaceholder="Buscar actividad..."
            />
          </div>
          <div>
            <FieldLabel>Horario</FieldLabel>
            <RemoteCombobox
              value={scheduleId}
              onValueChange={(value) => {
                setScheduleId(value)
                setRosterPage(1)
              }}
              remoteKey={`schedules:${slug}:${activityId}`}
              fetchPage={(search, page) =>
                remoteLookups.schedules(slug, search, page, {
                  activityId: activityId || undefined,
                  isActive: true,
                })
              }
              enabled={!!activityId}
              placeholder="Todos los horarios"
              searchPlaceholder="Buscar horario..."
            />
          </div>
          <div>
            <FieldLabel>Buscar socio</FieldLabel>
            <Input
              value={rosterSearchInput}
              onChange={(event) => setRosterSearchInput(event.target.value)}
              placeholder="Nombre o DNI..."
            />
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <Users className="h-4 w-4 text-slate-400" />
            Pase de lista
            {roster && <span className="text-xs font-normal text-slate-400">· {shortDate(roster.date)}</span>}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">{markedCount} marcado(s)</span>
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={saving} onClick={saveRoster} disabled={(!canAttendance && !canJustify) || !roster || rosterQuery.isFetching}>
              Guardar asistencias
            </Button>
          </div>
        </div>

        {roster?.classCancelled && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
            Clase cancelada: {roster.classCancellationReason || 'sin motivo indicado'}
          </div>
        )}
        {!activityId ? (
          <EmptyState icon={<CalendarCheck2 className="h-10 w-10 text-slate-400" />} title="Seleccioná una actividad" description="Elegí una actividad y una fecha para cargar el pase de lista." />
        ) : rosterQuery.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : rosterQuery.isError ? (
          <div className="p-6 text-center">
            <p className="text-sm font-medium text-red-600 dark:text-red-400">
              {getApiError(rosterQuery.error) || 'No se pudo cargar el pase de lista.'}
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void rosterQuery.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : rosterMembers.length === 0 ? (
          <EmptyState icon={<Users className="h-10 w-10 text-slate-400" />} title="Sin socios para el pase de lista" description="No hay inscripciones activas para la actividad, fecha y horario seleccionados." />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {rosterMembers.map((item) => {
              const draft = marks[item.enrollmentId]
              const needsReason = draft?.status === 'Absent' || draft?.status === 'JustifiedAbsence'
              return (
                <div key={item.enrollmentId} className="flex flex-col gap-2 px-4 py-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item.memberFullName}</p>
                        <span className="text-[11px] text-slate-400">DNI {item.memberDni}</span>
                        {item.status && <Badge variant={ATTENDANCE_TONE[item.status]}>{ATTENDANCE_LABELS[item.status]}</Badge>}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant={draft?.status === 'Present' ? 'default' : 'outline'}
                        className={draft?.status === 'Present' ? 'bg-emerald-600 text-white hover:bg-emerald-700' : ''}
                        disabled={!canAttendance}
                        onClick={() => setMark(item, 'Present')}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Presente
                      </Button>
                      <Button
                        size="sm"
                        variant={draft?.status === 'Absent' ? 'default' : 'outline'}
                        className={draft?.status === 'Absent' ? 'bg-rose-600 text-white hover:bg-rose-700' : ''}
                        disabled={!canAttendance}
                        onClick={() => setMark(item, 'Absent')}
                      >
                        <XCircle className="h-3.5 w-3.5" /> Ausente
                      </Button>
                      <Button
                        size="sm"
                        variant={draft?.status === 'JustifiedAbsence' ? 'default' : 'outline'}
                        className={draft?.status === 'JustifiedAbsence' ? 'bg-amber-500 text-white hover:bg-amber-600' : ''}
                        disabled={!canJustify}
                        onClick={() => setMark(item, 'JustifiedAbsence')}                      >
                        Justificada
                      </Button>
                      {item.attendanceId && draft &&
                        (draft.status === 'JustifiedAbsence' ? canJustify : canAttendance) && (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={savingRow === item.attendanceId}
                          onClick={() => saveRow(item)}
                        >
                          Guardar fila
                        </Button>
                      )}
                    </div>
                  </div>
                  {needsReason && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <FieldLabel>Notas</FieldLabel>
                        <Input
                          value={draft?.notes ?? ''}
                          onChange={(event) => setDraftField(item, 'notes', event.target.value)}
                          placeholder="Observaciones..."
                        />
                      </div>
                      <div>
                        <FieldLabel>Justificación</FieldLabel>
                        <Input
                          value={draft?.justification ?? ''}
                          onChange={(event) => setDraftField(item, 'justification', event.target.value)}
                          placeholder="Motivo de la ausencia..."
                        />
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
            <div className="px-4 py-3">
              <Pagination
                page={rosterPage}
                pageSize={rosterPageSize}
                totalCount={roster?.members.totalCount ?? 0}
                onPageChange={setRosterPage}
                pageSizeOptions={[10, 25, 50, 100]}
                onPageSizeChange={(size) => { setRosterPageSize(size); setRosterPage(1) }}
                showPageNumbers
                loading={rosterQuery.isFetching}
              />
            </div>
          </div>
        )}
      </Card>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-end">
          <div className="flex-1">
            <FieldLabel>Buscar en historial</FieldLabel>
            <Input value={historySearchInput} onChange={(event) => setHistorySearchInput(event.target.value)} placeholder="Nombre o DNI..." />
          </div>
          <div className="lg:w-44">
            <FieldLabel>Estado</FieldLabel>
            <Select value={historyStatus} onChange={(event) => { setHistoryStatus(event.target.value); setHistoryPage(1) }}>
              <option value="">Todos</option>
              {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{ATTENDANCE_LABELS[status]}</option>)}
            </Select>
          </div>
          <div className="lg:w-44">
            <FieldLabel>Desde</FieldLabel>
            <DatePicker value={historyFrom} onChange={(value) => { setHistoryFrom(value); setHistoryPage(1) }} />
          </div>
          <div className="lg:w-44">
            <FieldLabel>Hasta</FieldLabel>
            <DatePicker value={historyTo} onChange={(value) => { setHistoryTo(value); setHistoryPage(1) }} />
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {historyQuery.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : historyQuery.isError ? (
          <div className="p-6 text-center">
            <p className="text-sm font-medium text-red-600 dark:text-red-400">
              {getApiError(historyQuery.error) || 'No se pudo cargar el historial de asistencias.'}
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void historyQuery.refetch()}>Reintentar</Button>
          </div>
        ) : (historyQuery.data?.items.length ?? 0) === 0 ? (
          <EmptyState icon={<CalendarCheck2 className="h-10 w-10 text-slate-400" />} title="Sin asistencias registradas" description="El historial aparecerá cuando se registren asistencias." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Socio</th>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Actividad</th>
                    <th className="px-4 py-3">Horario</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Registrado por</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(historyQuery.data?.items ?? []).map((item: NatatoriosAttendance) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{item.memberFullName}</p>
                        <p className="text-[11px] text-slate-400">DNI {item.memberDni}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(item.occurrenceDate)}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{item.activityName}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{item.startTime ? scheduleTimeLabel(item.startTime, item.endTime) : '-'}</td>
                      <td className="px-4 py-3"><Badge variant={ATTENDANCE_TONE[item.status]}>{ATTENDANCE_LABELS[item.status]}</Badge></td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{item.recordedByUserName || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3">
              <Pagination
                page={historyPage}
                pageSize={historyPageSize}
                totalCount={historyQuery.data?.totalCount ?? 0}
                onPageChange={setHistoryPage}
                pageSizeOptions={[10, 20, 50, 100]}
                onPageSizeChange={(size) => { setHistoryPageSize(size); setHistoryPage(1) }}
                showPageNumbers
                loading={historyQuery.isFetching}
              />
            </div>
          </>
        )}
      </Card>

      <ConfirmModal
        open={confirmSaveOpen}
        onClose={() => setConfirmSaveOpen(false)}
        title="Confirmar asistencias"
        message="Vas a guardar ausencias o justificaciones. Estos cambios quedarán auditados."
        confirmText="Guardar asistencias"
        variant="danger"
        loading={saving}
        onConfirm={() => {
          setConfirmSaveOpen(false)
          void performSave()
        }}
      />
    </div>
  )
}
