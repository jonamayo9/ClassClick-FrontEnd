import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { EmptyState } from '@/components/ui/empty-state'
import { Spinner } from '@/components/ui/spinner'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { DatePicker } from '@/components/ui/date-picker'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { useNatatoriosSummary } from '@/hooks/useNatatoriosSummary'
import { dayLabel, scheduleTimeLabel } from '../lib'
import { RemoteCombobox, RemoteMultiCombobox } from '@/components/ui/remote-combobox'
import { remoteLookups } from '../remote-lookups'
import { cn } from '@/lib/utils'
import {
  CalendarClock,
  Eye,
  KeyRound,
  Pencil,
  Plus,
  Power,
  Search,
  UserX,
} from 'lucide-react'
import type {
  NatatoriosInstructor,
  NatatoriosInstructorDetail,
  NatatoriosPaged,
} from '@/types/natatorios'

interface InstructorForm {
  firstName: string
  lastName: string
  username: string
  email: string
  dni: string
  phone: string
  password: string
  isActive: boolean
  activityIds: string[]
}

const EMPTY_FORM: InstructorForm = {
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  dni: '',
  phone: '',
  password: '',
  isActive: true,
  activityIds: [],
}

const DAY_INDEX: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
}

function nextDateForDay(dayOfWeek: string) {
  const today = new Date()
  const target = DAY_INDEX[dayOfWeek] ?? 1
  const diff = (target - today.getDay() + 7) % 7
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + diff)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function NatatoriosInstructorsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<NatatoriosInstructor | null>(null)
  const [form, setForm] = useState<InstructorForm>(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [statusTarget, setStatusTarget] = useState<NatatoriosInstructor | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)

  const [detailId, setDetailId] = useState<string | null>(null)
  const [resetTarget, setResetTarget] = useState<NatatoriosInstructor | null>(null)
  const [resetPassword, setResetPassword] = useState('')
  const [resetError, setResetError] = useState('')
  const [resetting, setResetting] = useState(false)

  const [absenceSchedule, setAbsenceSchedule] = useState<{
    scheduleId: string
    dayOfWeek: string
    instructorUserId: string
    activityName: string
  } | null>(null)
  const [absenceForm, setAbsenceForm] = useState({
    date: '',
    replacementUserId: '',
    cancelClass: false,
    reason: '',
  })
  const [absenceError, setAbsenceError] = useState('')
  const [savingAbsence, setSavingAbsence] = useState(false)

  const query = useQuery({
    queryKey: ['natatorios-instructors', slug, search, statusFilter, page, pageSize],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
      if (search.trim()) params.set('search', search.trim())
      if (statusFilter) params.set('isActive', statusFilter)
      return apiService.get<NatatoriosPaged<NatatoriosInstructor>>(`/api/admin/${slug}/natatorios/instructors?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['natatorios-instructor-detail', slug, detailId],
    queryFn: () => apiService.get<NatatoriosInstructorDetail>(
      `/api/admin/${slug}/natatorios/instructors/${detailId}`,
    ),
    enabled: !!slug && !!detailId,
    retry: false,
  })

  const instructors = query.data?.items ?? []
  const summary = useNatatoriosSummary(slug).data
  const activeCount = summary?.instructorsActive ?? instructors.filter((instructor) => instructor.isActive).length
  const totalInstructors = summary?.instructorsTotal ?? instructors.length

  const filtered = instructors

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(instructor: NatatoriosInstructor) {
    setEditing(instructor)
    setForm({
      firstName: instructor.firstName,
      lastName: instructor.lastName,
      username: instructor.username ?? '',
      email: instructor.email ?? '',
      dni: instructor.dni ?? '',
      phone: instructor.phone ?? '',
      password: '',
      isActive: instructor.isActive,
      activityIds: [...instructor.activityIds],
    })
    setFormError('')
    setFormOpen(true)
  }

  async function save() {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.username.trim()) {
      setFormError('Nombre, apellido y usuario son obligatorios.')
      return
    }

    if (!editing && (!form.password || form.password.length < 8)) {
      setFormError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    setSaving(true)
    setFormError('')

    try {
      if (editing) {
        await apiService.put(`/api/admin/${slug}/natatorios/instructors/${editing.userId}`, {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          username: form.username.trim(),
          email: form.email.trim() || null,
          dni: form.dni.trim() || null,
          phone: form.phone.trim() || null,
          isActive: form.isActive,
          activityIds: form.activityIds,
        })
        toast('Profesor actualizado.')
      } else {
        await apiService.post(`/api/admin/${slug}/natatorios/instructors`, {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          username: form.username.trim(),
          email: form.email.trim() || null,
          dni: form.dni.trim() || null,
          phone: form.phone.trim() || null,
          password: form.password,
          isActive: form.isActive,
          activityIds: form.activityIds,
        })
        toast('Profesor creado.')
      }

      setFormOpen(false)
      await query.refetch()
    } catch (error) {
      setFormError(getApiError(error) || 'No se pudo guardar el profesor.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleStatus() {
    if (!statusTarget) return

    setStatusBusy(true)

    try {
      await apiService.post(`/api/admin/${slug}/natatorios/instructors/${statusTarget.userId}/status`, {
        isActive: !statusTarget.isActive,
      })
      toast(statusTarget.isActive ? 'Profesor desactivado.' : 'Profesor activado.')
      setStatusTarget(null)
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setStatusBusy(false)
    }
  }

  async function confirmReset() {
    if (!resetTarget) return

    if (resetPassword.length < 8) {
      setResetError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    setResetting(true)
    setResetError('')

    try {
      await apiService.put(
        `/api/admin/${slug}/natatorios/instructors/${resetTarget.userId}/password`,
        { newPassword: resetPassword },
      )
      toast('Contraseña actualizada.')
      setResetTarget(null)
      setResetPassword('')
    } catch (error) {
      setResetError(getApiError(error) || 'No se pudo actualizar la contraseña.')
    } finally {
      setResetting(false)
    }
  }

  function openAbsence(scheduleId: string, dayOfWeek: string, instructorUserId: string, activityName: string) {
    setAbsenceSchedule({ scheduleId, dayOfWeek, instructorUserId, activityName })
    setAbsenceForm({
      date: nextDateForDay(dayOfWeek),
      replacementUserId: '',
      cancelClass: false,
      reason: '',
    })
    setAbsenceError('')
  }

  async function saveAbsence() {
    if (!absenceSchedule) return

    if (!absenceForm.reason.trim()) {
      setAbsenceError('El motivo es obligatorio.')
      return
    }

    setSavingAbsence(true)
    setAbsenceError('')

    try {
      await apiService.post(
        `/api/admin/${slug}/natatorios/calendar/schedules/${absenceSchedule.scheduleId}/absences`,
        {
          date: absenceForm.date,
          replacementUserId: absenceForm.replacementUserId || null,
          cancelClass: absenceForm.cancelClass,
          reason: absenceForm.reason.trim(),
        },
      )
      toast('Ausencia registrada.')
      setAbsenceSchedule(null)
      await detailQuery.refetch()
    } catch (error) {
      setAbsenceError(getApiError(error) || 'No se pudo registrar la ausencia.')
    } finally {
      setSavingAbsence(false)
    }
  }

  const detail = detailQuery.data

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Profesores"
        description="Profesores de la institución, actividades habilitadas y clases asignadas."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nuevo profesor
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <Card className="flex items-center gap-3 p-3.5 sm:p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-100 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400">
            <CalendarClock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">{totalInstructors}</p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">Profesores</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-3.5 sm:p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Power className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">{activeCount}</p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">Activos</p>
          </div>
        </Card>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Buscar profesor..." className="pl-10" />
          </div>
          <div className="sm:w-44">
            <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </Select>
          </div>
        </div>

        {query.isError ? (
          <NatatoriosQueryError error={query.error} fallback="No se pudieron cargar los profesores." onRetry={() => void query.refetch()} />
        ) : query.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="🧑‍🏫"
            title="No hay profesores registrados"
            description="Creá el primer profesor y habilitá las actividades que puede dictar."
            action={{ label: 'Nuevo profesor', onClick: openCreate }}
            actionClassName="bg-[#3478FF] hover:bg-[#2563EB]"
          />
        ) : (
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((instructor) => (
              <div key={instructor.userId} className="flex flex-wrap items-center gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cyan-100 text-xs font-bold text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
                  {instructor.firstName.charAt(0)}{instructor.lastName.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{instructor.fullName}</p>
                    <Badge variant={instructor.isActive ? 'success' : 'default'}>
                      {instructor.isActive ? 'Activo' : 'Inactivo'}
                    </Badge>
                    <span className="text-[11px] text-slate-400">{instructor.schedulesCount} clase(s)</span>
                  </div>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {instructor.email || instructor.username || '—'}
                    {instructor.activityIds.length > 0 && (
                      <span className="text-slate-400">
                        {' '}· {instructor.activities.map((activity) => activity.activityName).join(', ')}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" onClick={() => setDetailId(instructor.userId)}>
                    <Eye className="h-3.5 w-3.5" />
                    Detalle
                  </Button>
                  <button
                    type="button"
                    onClick={() => openEdit(instructor)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    aria-label="Editar"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetTarget(instructor)
                      setResetPassword('')
                      setResetError('')
                    }}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    aria-label="Restablecer contraseña"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusTarget(instructor)}
                    className={cn(
                      'rounded-lg p-1.5 transition',
                      instructor.isActive
                        ? 'text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40'
                        : 'text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
                    )}
                    aria-label={instructor.isActive ? 'Desactivar' : 'Activar'}
                  >
                    <Power className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination
          page={page}
          pageSize={pageSize}
          totalCount={query.data?.totalCount ?? 0}
          onPageChange={setPage}
          pageSizeOptions={[10, 20, 50, 100]}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
          showPageNumbers
          loading={query.isFetching}
        />
      </Card>

      {/* Alta / edición */}
      <Modal
        open={formOpen}
        onClose={() => { if (!saving) setFormOpen(false) }}
        ariaLabel={editing ? 'Editar profesor' : 'Nuevo profesor'}
        title={editing ? 'Editar profesor' : 'Nuevo profesor'}
        className="sm:max-w-xl"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</span>
              <Input value={form.firstName} onChange={(event) => setForm((current) => ({ ...current, firstName: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Apellido *</span>
              <Input value={form.lastName} onChange={(event) => setForm((current) => ({ ...current, lastName: event.target.value }))} />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Usuario *</span>
              <Input value={form.username} onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))} placeholder="nombre.apellido" autoComplete="off" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Email</span>
              <Input type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">DNI</span>
              <Input value={form.dni} onChange={(event) => setForm((current) => ({ ...current, dni: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Teléfono</span>
              <Input value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} />
            </label>
            {!editing && (
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Contraseña *</span>
                <Input type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} />
              </label>
            )}
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">Actividades habilitadas</p>
            <RemoteMultiCombobox
              values={form.activityIds}
              onValuesChange={(values) => setForm((current) => ({ ...current, activityIds: values }))}
              selectedOptions={(editing?.activities ?? []).map((activity) => ({
                value: activity.activityId,
                label: activity.activityName,
              }))}
              remoteKey={`activities:${slug}`}
              fetchPage={(search, page) => remoteLookups.activities(slug, search, page, { isActive: true })}
              placeholder="Seleccionar actividades..."
              searchPlaceholder="Buscar actividad..."
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))}
              className="rounded border-slate-300 text-slate-800 focus:ring-slate-500"
            />
            Profesor activo
          </label>

          {formError && <p className="text-xs font-medium text-red-500">{formError}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" loading={saving} onClick={save}>
              {editing ? 'Guardar cambios' : 'Crear profesor'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Detalle */}
      <Modal
        open={!!detailId}
        onClose={() => setDetailId(null)}
        ariaLabel="Detalle del profesor"
        title={detail ? detail.instructor.fullName : 'Detalle del profesor'}
        className="sm:max-w-xl"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          {detailQuery.isLoading ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : !detail ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No se pudo cargar el detalle.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Badge variant={detail.instructor.isActive ? 'success' : 'default'}>
                  {detail.instructor.isActive ? 'Activo' : 'Inactivo'}
                </Badge>
                <span>{detail.instructor.email || detail.instructor.username || '—'}</span>
                <span>{detail.instructor.dni ? `DNI ${detail.instructor.dni}` : ''}</span>
                {detail.pendingAbsencesCount > 0 && (
                  <Badge variant="warning">{detail.pendingAbsencesCount} ausencia(s) sin reemplazo</Badge>
                )}
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Actividades</p>
                {detail.activities.length === 0 ? (
                  <p className="text-xs text-slate-400">Sin actividades habilitadas.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {detail.activities.map((activity) => (
                      <span
                        key={activity.activityId}
                        className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {activity.activityName}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Clases asignadas</p>
                {detail.schedules.length === 0 ? (
                  <p className="text-xs text-slate-400">Sin horarios asignados.</p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                    {detail.schedules.map((schedule) => (
                      <div key={schedule.scheduleId} className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs">
                        <span className="font-bold text-slate-700 dark:text-slate-200">{schedule.activityName}</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
                        </span>
                        {schedule.poolName && <span className="text-slate-400">{schedule.poolName}</span>}
                        {!schedule.isActive && <Badge variant="default">Inactivo</Badge>}
                        <Button
                          variant="outline"
                          size="sm"
                          className="ml-auto"
                          onClick={() => openAbsence(
                            schedule.scheduleId,
                            schedule.dayOfWeek,
                            detail.instructor.userId,
                            schedule.activityName,
                          )}
                        >
                          <UserX className="h-3.5 w-3.5" />
                          Ausencia
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Reset password */}
      <Modal
        open={resetTarget !== null}
        onClose={() => { if (!resetting) setResetTarget(null) }}
        ariaLabel="Restablecer contraseña"
        title="Restablecer contraseña"
        className="sm:max-w-sm"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {resetTarget?.fullName} · {resetTarget?.email || resetTarget?.username}
          </p>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nueva contraseña *</span>
            <Input type="password" autoComplete="new-password" value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} />
          </label>
          {resetError && <p className="text-xs font-medium text-red-500">{resetError}</p>}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={resetting} onClick={() => setResetTarget(null)}>
              Cancelar
            </Button>
            <Button size="sm" loading={resetting} onClick={confirmReset}>
              Guardar contraseña
            </Button>
          </div>
        </div>
      </Modal>

      {/* Ausencia */}
      <Modal
        open={absenceSchedule !== null}
        onClose={() => { if (!savingAbsence) setAbsenceSchedule(null) }}
        ariaLabel="Registrar ausencia"
        title="Registrar ausencia"
        className="sm:max-w-lg"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          {absenceSchedule && (
            <div className="rounded-xl border border-amber-200/70 bg-amber-500/[0.06] p-3 text-xs text-amber-700 dark:border-amber-500/20 dark:text-amber-400">
              <p className="font-bold">{absenceSchedule.activityName}</p>
              <p className="mt-0.5">{dayLabel(absenceSchedule.dayOfWeek)} · una clase</p>
            </div>
          )}

          <div className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha de la ausencia *</span>
            <DatePicker
              value={absenceForm.date}
              onChange={(value) => setAbsenceForm((current) => ({ ...current, date: value }))}
            />
            <span className="mt-1 block text-[11px] text-slate-400">
              Debe ser una fecha que coincida con el día del horario.
            </span>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Profesor de reemplazo</span>
            <RemoteCombobox
              value={absenceForm.replacementUserId}
              onValueChange={(value) => setAbsenceForm((current) => ({ ...current, replacementUserId: value }))}
              remoteKey={`instructors:${slug}`}
              fetchPage={(search, page) =>
                remoteLookups.instructors(slug, search, page, {
                  isActive: true,
                })
              }
              enabled={!absenceForm.cancelClass}
              placeholder="Sin reemplazo"
              searchPlaceholder="Buscar profesor..."
            />
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={absenceForm.cancelClass}
              onChange={(event) => setAbsenceForm((current) => ({
                ...current,
                cancelClass: event.target.checked,
                replacementUserId: event.target.checked ? '' : current.replacementUserId,
              }))}
              className="rounded border-slate-300 text-slate-800 focus:ring-slate-500"
            />
            Cancelar la clase
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea rows={2} value={absenceForm.reason} onChange={(event) => setAbsenceForm((current) => ({ ...current, reason: event.target.value }))} />
          </label>

          {absenceError && <p className="text-xs font-medium text-red-500">{absenceError}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={savingAbsence} onClick={() => setAbsenceSchedule(null)}>
              Cancelar
            </Button>
            <Button size="sm" loading={savingAbsence} disabled={!absenceForm.reason.trim()} onClick={saveAbsence}>
              Registrar ausencia
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={statusTarget !== null}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.isActive ? 'Desactivar profesor' : 'Activar profesor'}
        message={
          statusTarget?.isActive
            ? 'No podrá iniciar sesión ni asignarse a nuevos horarios. Sus clases asignadas se conservan.'
            : 'El profesor volverá a estar activo en la institución.'
        }
        confirmText={statusTarget?.isActive ? 'Desactivar' : 'Activar'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusBusy}
        onConfirm={toggleStatus}
      />
    </div>
  )
}
