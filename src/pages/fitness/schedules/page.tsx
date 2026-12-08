import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Badge } from '@/components/ui/badge'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import { TimePicker } from '@/components/ui/date-picker'
import { cn } from '@/lib/utils'
import {
  FITNESS_DAYS,
  dayLabel,
  scheduleTimeLabel,
  timeLabel,
  type BadgeVariant,
} from '@/lib/fitness'
import type {
  FitnessInstructor,
  FitnessInstructorConflict,
  FitnessModality,
  FitnessSchedule,
  FitnessScheduleAssignment,
  FitnessScheduleAvailability,
  FitnessScheduleKind,
} from '@/types/fitness'
import { CalendarClock, Link2, Pencil, Plus, Power, RotateCcw, Users, UsersRound } from 'lucide-react'
import { FitnessInstructorsModal } from './instructors-modal'

interface ScheduleForm {
  modalityId: string
  kind: FitnessScheduleKind
  dayOfWeek: string
  startTime: string
  endTime: string
  capacity: string
  instructorUserId: string
  isActive: boolean
}

interface SchedulePayload extends ScheduleForm {
  allowInstructorOverlap?: boolean
  overlapReason?: string
}

const EMPTY_FORM: ScheduleForm = {
  modalityId: '',
  kind: 'SpecificSlot',
  dayOfWeek: 'Monday',
  startTime: '09:00',
  endTime: '10:00',
  capacity: '',
  instructorUserId: '',
  isActive: true,
}

function AvailabilityCell({ slug, scheduleId }: { slug: string; scheduleId: string }) {
  const query = useQuery({
    queryKey: ['fitness-schedule-availability', slug, scheduleId],
    queryFn: () => apiService.get<FitnessScheduleAvailability>(
      `/api/admin/${slug}/fitness/schedules/${scheduleId}/availability`,
    ),
    enabled: !!slug,
    staleTime: 20_000,
  })

  if (query.isLoading) return <span className="text-xs text-slate-400">...</span>
  if (!query.data) return <span className="text-xs text-slate-400">-</span>

  const occupied = query.data.occupied ?? 0
  const capacity = query.data.capacity

  return (
    <div className="flex flex-wrap gap-1">
      <Badge variant={query.data.isFull ? 'danger' : 'success'}>
        {capacity == null ? `${occupied} asignado(s)` : `${occupied}/${capacity} cupos`}
      </Badge>
      {capacity != null && query.data.available != null && (
        <Badge variant="default">{query.data.available} libres</Badge>
      )}
      <Badge variant="info">{query.data.waitlistCount} en espera</Badge>
      {query.data.activeCapacityOverrides > 0 && (
        <Badge variant="warning">{query.data.authorizedOverrideSeats} sobrecupo(s)</Badge>
      )}
    </div>
  )
}

function kindLabel(kind: FitnessScheduleKind) {
  return kind === 'OperatingWindow' ? 'Franja horaria' : 'Turno específico'
}

function kindVariant(kind: FitnessScheduleKind): BadgeVariant {
  return kind === 'OperatingWindow' ? 'violet' : 'info'
}

export function FitnessSchedulesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [modalityFilter, setModalityFilter] = useState('')
  const [dayFilter, setDayFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FitnessSchedule | null>(null)
  const [form, setForm] = useState<ScheduleForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const [overlapOpen, setOverlapOpen] = useState(false)
  const [overlapConflicts, setOverlapConflicts] = useState<FitnessInstructorConflict[]>([])
  const [pendingPayload, setPendingPayload] = useState<SchedulePayload | null>(null)

  const [instructorsOpen, setInstructorsOpen] = useState(false)
  const [assignmentsTarget, setAssignmentsTarget] = useState<FitnessSchedule | null>(null)

  const modalitiesQuery = useQuery({
    queryKey: ['fitness-schedule-modalities', slug],
    queryFn: () => apiService.get<FitnessModality[]>(`/api/admin/${slug}/fitness/modalities`),
    enabled: !!slug,
  })

  const schedulesQuery = useQuery({
    queryKey: ['fitness-schedules', slug, modalityFilter, dayFilter, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams()
      if (modalityFilter) params.set('modalityId', modalityFilter)
      if (dayFilter) params.set('dayOfWeek', dayFilter)
      if (statusFilter) params.set('isActive', statusFilter)
      return apiService.get<FitnessSchedule[]>(`/api/admin/${slug}/fitness/schedules?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const formInstructorsQuery = useQuery({
    queryKey: ['fitness-schedule-instructors', slug, form.modalityId],
    queryFn: () => apiService.get<FitnessInstructor[]>(
      `/api/admin/${slug}/fitness/instructors?modalityId=${form.modalityId}`,
    ),
    enabled: !!slug && !!form.modalityId,
  })

  const assignmentsQuery = useQuery({
    queryKey: ['fitness-schedule-assignments', slug, assignmentsTarget?.id],
    queryFn: () => apiService.get<FitnessScheduleAssignment[]>(
      `/api/admin/${slug}/fitness/schedules/${assignmentsTarget!.id}/assignments`,
    ),
    enabled: !!slug && !!assignmentsTarget,
  })

  const modalities = modalitiesQuery.data ?? []
  const schedules = schedulesQuery.data ?? []
  const assignments = assignmentsQuery.data ?? []
  const formInstructors = useMemo(() => {
    const list = (formInstructorsQuery.data ?? [])
      .filter((instructor) => instructor.isAssociated && (instructor.isActive || instructor.userId === editing?.instructorUserId))
    const canKeepCurrentInstructor = editing?.instructorUserId &&
      editing.modalityId === form.modalityId &&
      !list.some((item) => item.userId === editing.instructorUserId)

    if (canKeepCurrentInstructor && editing?.instructorUserId) {
      return [{
        userId: editing.instructorUserId,
        fullName: editing.instructorName ?? 'Profesor actual',
        email: null,
        isActive: true,
        isAssociated: true,
        modalityIds: [editing.modalityId],
      }, ...list]
    }
    return list
  }, [formInstructorsQuery.data, editing, form.modalityId])
  const hasFilters = !!modalityFilter || !!dayFilter || !!statusFilter

  function resetForm() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setErrors({})
  }

  function openCreate() {
    resetForm()
    const firstActive = modalities.find((item) => item.isActive)
    setForm({ ...EMPTY_FORM, modalityId: firstActive?.id ?? '' })
    setFormOpen(true)
  }

  function openEdit(schedule: FitnessSchedule) {
    setEditing(schedule)
    setForm({
      modalityId: schedule.modalityId,
      kind: schedule.kind,
      dayOfWeek: schedule.dayOfWeek,
      startTime: timeLabel(schedule.startTime),
      endTime: timeLabel(schedule.endTime),
      capacity: schedule.capacity == null ? '' : String(schedule.capacity),
      instructorUserId: schedule.instructorUserId ?? '',
      isActive: schedule.isActive,
    })
    setErrors({})
    setFormOpen(true)
  }

  function validate() {
    const next: Record<string, string> = {}
    if (!form.modalityId) next.modalityId = 'Elegí una modalidad.'
    if (!form.startTime) next.startTime = 'Indicá la hora de inicio.'
    if (!form.endTime) next.endTime = 'Indicá la hora de fin.'
    if (form.startTime && form.endTime && form.endTime <= form.startTime) {
      next.endTime = 'La hora de fin debe ser mayor a la de inicio.'
    }
    if (form.kind === 'SpecificSlot' && form.capacity !== '' && Number(form.capacity) <= 0) {
      next.capacity = 'La capacidad debe ser mayor a 0.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  function buildPayload(): SchedulePayload {
    return {
      ...form,
      capacity: form.kind === 'OperatingWindow' || form.capacity === ''
        ? ''
        : form.capacity,
      instructorUserId: form.instructorUserId,
    }
  }

  function serializePayload(payload: SchedulePayload) {
    return {
      modalityId: payload.modalityId,
      kind: payload.kind,
      dayOfWeek: payload.dayOfWeek,
      startTime: payload.startTime.length === 5 ? `${payload.startTime}:00` : payload.startTime,
      endTime: payload.endTime.length === 5 ? `${payload.endTime}:00` : payload.endTime,
      capacity: payload.kind === 'OperatingWindow' || payload.capacity === ''
        ? null
        : Number(payload.capacity),
      instructorUserId: payload.instructorUserId || null,
      isActive: payload.isActive,
      allowInstructorOverlap: payload.allowInstructorOverlap ?? false,
      overlapReason: payload.overlapReason ?? null,
    }
  }

  async function submitPayload(payload: SchedulePayload) {
    setSaving(true)
    try {
      if (editing) {
        await apiService.put(`/api/admin/${slug}/fitness/schedules/${editing.id}`, serializePayload(payload))
        toast('Horario actualizado.')
      } else {
        await apiService.post(`/api/admin/${slug}/fitness/schedules`, serializePayload(payload))
        toast('Horario creado.')
      }

      setFormOpen(false)
      setOverlapOpen(false)
      setPendingPayload(null)
      resetForm()
      await schedulesQuery.refetch()
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        const data = error.response.data as {
          code?: string
          message?: string
          conflicts?: FitnessInstructorConflict[]
        }
        if (data.code === 'INSTRUCTOR_OVERLAP') {
          setPendingPayload(payload)
          setOverlapConflicts(data.conflicts ?? [])
          setOverlapOpen(true)
          return
        }
      }
      toast(getApiError(error) || 'No se pudo guardar el horario.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function save() {
    if (!validate()) return
    await submitPayload(buildPayload())
  }

  async function confirmOverlap() {
    if (!pendingPayload) return
    await submitPayload({
      ...pendingPayload,
      allowInstructorOverlap: true,
      overlapReason: 'Superposición confirmada por administrador.',
    })
  }

  async function toggle(schedule: FitnessSchedule) {
    try {
      await apiService.patch(`/api/admin/${slug}/fitness/schedules/${schedule.id}/status`, {
        isActive: !schedule.isActive,
      })
      toast(schedule.isActive ? 'Horario desactivado.' : 'Horario activado.')
      await schedulesQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    }
  }

  function openInstructors() {
    setInstructorsOpen(true)
  }

  async function closeInstructors() {
    setInstructorsOpen(false)
    await Promise.all([
      schedulesQuery.refetch(),
      form.modalityId ? formInstructorsQuery.refetch() : Promise.resolve(),
    ])
  }

  const activeSchedules = schedules.filter((schedule) => schedule.isActive).length
  const configuredModalities = new Set(schedules.map((schedule) => schedule.modalityId)).size

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Clases y horarios"
        description="Turnos semanales y franjas de funcionamiento por modalidad, con cupo y profesor asignado."
        actions={
          <>
            <Button variant="outline" className="h-10" onClick={openInstructors}>
              <UsersRound className="h-4 w-4" />
              Profesores
            </Button>
            <Button className="h-10 bg-blue-600 text-white hover:bg-blue-500" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Nuevo horario
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <FitnessKpiCard icon={<CalendarClock className="h-5 w-5" />} tone="violet" value={schedules.length} label="Total de horarios" />
        <FitnessKpiCard icon={<Power className="h-5 w-5" />} tone="green" value={activeSchedules} label="Activos" />
        <FitnessKpiCard icon={<CalendarClock className="h-5 w-5" />} tone="blue" value={configuredModalities} label="Modalidades con horarios" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="sm:w-52">
            <Select value={modalityFilter} onChange={(event) => setModalityFilter(event.target.value)}>
              <option value="">Todas las modalidades</option>
              {modalities.map((modality) => (
                <option key={modality.id} value={modality.id}>{modality.name}</option>
              ))}
            </Select>
          </div>
          <div className="sm:w-40">
            <Select value={dayFilter} onChange={(event) => setDayFilter(event.target.value)}>
              <option value="">Todos los días</option>
              {FITNESS_DAYS.map((day) => (
                <option key={day.value} value={day.value}>{day.label}</option>
              ))}
            </Select>
          </div>
          <div className="sm:w-40">
            <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="">Todos los estados</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </Select>
          </div>
          <Button variant="outline" className="h-11 shrink-0" onClick={() => { setModalityFilter(''); setDayFilter(''); setStatusFilter('') }}>
            <RotateCcw className="h-4 w-4" />
            Limpiar
          </Button>
        </div>
      </Card>

      {schedulesQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : schedulesQuery.isError ? (
        <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          No se pudieron cargar los horarios.
        </Card>
      ) : schedules.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarClock className="h-10 w-10 text-slate-400" />}
            title={hasFilters ? 'No hay horarios que coincidan' : 'Todavía no hay horarios'}
            description={hasFilters
              ? 'Probá con otra modalidad, día o estado.'
              : 'Creá el primer turno o franja horaria de una modalidad.'}
            action={!hasFilters ? { label: 'Crear horario', onClick: openCreate } : undefined}
            actionClassName="bg-blue-600 text-white hover:bg-blue-500"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3 font-semibold">Día y horario</th>
                  <th className="px-3 py-3 font-semibold">Modalidad</th>
                  <th className="px-3 py-3 font-semibold">Tipo</th>
                  <th className="px-3 py-3 font-semibold">Profesor</th>
                  <th className="px-3 py-3 text-center font-semibold">Cupo</th>
                  <th className="px-3 py-3 font-semibold">Lista / sobrecupos</th>
                  <th className="px-3 py-3 text-center font-semibold">Estado</th>
                  <th className="px-3 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {schedules.map((schedule) => (
                  <tr key={schedule.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{dayLabel(schedule.dayOfWeek)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">{schedule.modalityName}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant={kindVariant(schedule.kind)}>{kindLabel(schedule.kind)}</Badge>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">
                      {schedule.instructorName || <span className="text-slate-400">Sin asignar</span>}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">
                      {schedule.capacity == null ? 'Sin límite' : schedule.capacity}
                    </td>
                    <td className="px-3 py-2.5">
                      <AvailabilityCell slug={slug} scheduleId={schedule.id} />
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={schedule.isActive ? 'success' : 'default'}>
                        {schedule.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setAssignmentsTarget(schedule)} title="Socios asignados">
                          <Users className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(schedule)} title="Editar">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => toggle(schedule)} title={schedule.isActive ? 'Desactivar' : 'Activar'}>
                          <Power className={cn('h-4 w-4', schedule.isActive ? 'text-amber-600' : 'text-emerald-600')} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {schedules.map((schedule) => (
              <div key={schedule.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {dayLabel(schedule.dayOfWeek)} · {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {schedule.modalityName} · {schedule.instructorName || 'Sin profesor'}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant={kindVariant(schedule.kind)}>{kindLabel(schedule.kind)}</Badge>
                      <Badge variant={schedule.isActive ? 'success' : 'default'}>
                        {schedule.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                      <Badge variant="default">
                        {schedule.capacity == null ? 'Sin límite' : `${schedule.capacity} cupos`}
                      </Badge>
                    </div>
                    <div className="mt-2">
                      <AvailabilityCell slug={slug} scheduleId={schedule.id} />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => setAssignmentsTarget(schedule)}><Users className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(schedule)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => toggle(schedule)}><Power className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => { if (!saving) setFormOpen(false) }}
        title={editing ? 'Editar horario' : 'Nuevo horario'}
        description="Definí la modalidad, el día, la franja y el cupo del turno."
        className="sm:max-w-2xl"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Modalidad *</span>
              <Select
                value={form.modalityId}
                onChange={(event) => setForm((current) => ({
                  ...current,
                  modalityId: event.target.value,
                  instructorUserId: '',
                }))}
              >
                <option value="">Seleccionar...</option>
                {modalities.map((modality) => (
                  <option key={modality.id} value={modality.id} disabled={!modality.isActive && modality.id !== editing?.modalityId}>
                    {modality.name}{modality.isActive ? '' : ' (inactiva)'}
                  </option>
                ))}
              </Select>
              {errors.modalityId && <p className="mt-1 text-xs text-red-500">{errors.modalityId}</p>}
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Tipo *</span>
              <Select
                value={form.kind}
                onChange={(event) => {
                  const kind = event.target.value as FitnessScheduleKind
                  setForm((current) => ({
                    ...current,
                    kind,
                    capacity: kind === 'OperatingWindow' ? '' : current.capacity,
                  }))
                }}
              >
                <option value="SpecificSlot">Turno específico</option>
                <option value="OperatingWindow">Franja de funcionamiento</option>
              </Select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Día *</span>
              <Select
                value={form.dayOfWeek}
                onChange={(event) => setForm((current) => ({ ...current, dayOfWeek: event.target.value }))}
              >
                {FITNESS_DAYS.map((day) => (
                  <option key={day.value} value={day.value}>{day.label}</option>
                ))}
              </Select>
            </label>
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Inicio *</p>
              <TimePicker
                value={form.startTime}
                onChange={(value) => setForm((current) => ({ ...current, startTime: value }))}
              />
              {errors.startTime && <p className="mt-1 text-xs text-red-500">{errors.startTime}</p>}
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fin *</p>
              <TimePicker
                value={form.endTime}
                onChange={(value) => setForm((current) => ({ ...current, endTime: value }))}
              />
              {errors.endTime && <p className="mt-1 text-xs text-red-500">{errors.endTime}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Cupo</span>
              <Input
                type="number"
                min={1}
                disabled={form.kind === 'OperatingWindow'}
                value={form.capacity}
                onChange={(event) => setForm((current) => ({ ...current, capacity: event.target.value }))}
                placeholder={form.kind === 'OperatingWindow' ? 'No aplica' : 'Sin límite'}
              />
              {errors.capacity && <p className="mt-1 text-xs text-red-500">{errors.capacity}</p>}
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Profesor</span>
              <Select
                value={form.instructorUserId}
                onChange={(event) => setForm((current) => ({ ...current, instructorUserId: event.target.value }))}
                disabled={!form.modalityId}
              >
                <option value="">Sin asignar</option>
                {formInstructors.map((instructor) => (
                  <option key={instructor.userId} value={instructor.userId}>
                    {instructor.fullName}{instructor.isActive ? '' : ' (inactivo)'}
                  </option>
                ))}
              </Select>
              {form.modalityId && formInstructors.length === 0 && (
                <button
                  type="button"
                  onClick={openInstructors}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  <Link2 className="h-3 w-3" />
                  Asociar profesores a la modalidad
                </button>
              )}
            </label>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Activo</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Visible para la operación</p>
            </div>
            <Switch checked={form.isActive} onCheckedChange={(checked) => setForm((current) => ({ ...current, isActive: checked }))} />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={saving} onClick={save}>
              {editing ? 'Guardar cambios' : 'Crear horario'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={overlapOpen}
        onClose={() => { if (!saving) { setOverlapOpen(false); setPendingPayload(null) } }}
        title="Profesor con horario superpuesto"
        message={overlapConflicts.length > 0
          ? `El profesor ya tiene ${overlapConflicts.length} horario(s) que se superponen: ${overlapConflicts.map((conflict) => `${dayLabel(conflict.dayOfWeek)} ${scheduleTimeLabel(conflict.startTime, conflict.endTime)} (${conflict.modalityName})`).join(', ')}. ¿Querés guardar igual?`
          : 'El profesor tiene otro horario superpuesto. ¿Querés guardar igual?'}
        confirmText="Guardar igual"
        loading={saving}
        onConfirm={confirmOverlap}
      />

      <FitnessInstructorsModal
        open={instructorsOpen}
        onClose={closeInstructors}
        slug={slug}
        modalities={modalities}
      />

      <Modal
        open={assignmentsTarget !== null}
        onClose={() => setAssignmentsTarget(null)}
        title="Socios asignados"
        description={assignmentsTarget
          ? `${dayLabel(assignmentsTarget.dayOfWeek)} · ${scheduleTimeLabel(assignmentsTarget.startTime, assignmentsTarget.endTime)} · ${assignmentsTarget.modalityName}`
          : ''}
        className="sm:max-w-2xl"
      >
        <div className="max-h-[70vh] space-y-2 overflow-y-auto px-5 py-5 sm:px-6">
          {assignmentsQuery.isLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : assignments.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
              Todavía no hay socios asignados a este horario.
            </p>
          ) : (
            assignments.map((assignment) => (
              <div key={assignment.membershipScheduleId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="min-w-0">
                  <Link
                    to={`/fitness/${slug}/members/${assignment.memberId}`}
                    className="text-sm font-bold text-slate-900 hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400"
                  >
                    {assignment.studentName}
                  </Link>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {assignment.memberNumber ? `Socio ${assignment.memberNumber}` : 'Sin número'} · {assignment.membershipStatus}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {assignment.hasCapacityOverride && (
                    <Badge variant="warning">{assignment.authorizedOverrideSeats} sobrecupo(s)</Badge>
                  )}
                  <Badge variant="success">Activo</Badge>
                  <Link to={`/fitness/${slug}/memberships/${assignment.membershipId}`}>
                    <Button variant="ghost" size="sm">Membresía</Button>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  )
}
