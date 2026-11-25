import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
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
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { DAY_OPTIONS, SPACE_KIND_LABELS, dayLabel, scheduleTimeLabel } from '../lib'
import { RemoteCombobox, RemoteMultiCombobox } from '@/components/ui/remote-combobox'
import { remoteLookups } from '../remote-lookups'
import { cn } from '@/lib/utils'
import { AlertTriangle, CalendarClock, Pencil, Plus, Power, Search } from 'lucide-react'
import type {
  NatatoriosActivity,
  NatatoriosSchedule,
  NatatoriosScheduleConflict,
  NatatoriosPaged,
} from '@/types/natatorios'

interface ScheduleForm {
  activityId: string
  levelId: string
  instructorUserId: string
  poolId: string
  spaceIds: string[]
  dayOfWeek: string
  startTime: string
  endTime: string
  capacity: string
  notes: string
  isActive: boolean
}

const EMPTY_FORM: ScheduleForm = {
  activityId: '',
  levelId: '',
  instructorUserId: '',
  poolId: '',
  spaceIds: [],
  dayOfWeek: 'Monday',
  startTime: '09:00',
  endTime: '10:00',
  capacity: '',
  notes: '',
  isActive: true,
}

interface ConflictPrompt {
  conflicts: NatatoriosScheduleConflict[]
  payload: Record<string, unknown>
  hasSpace: boolean
  hasInstructor: boolean
}

export function NatatoriosSchedulesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [activityFilter, setActivityFilter] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [instructorFilter, setInstructorFilter] = useState('')
  const [poolFilter, setPoolFilter] = useState('')
  const [spaceFilter, setSpaceFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<NatatoriosSchedule | null>(null)
  const [form, setForm] = useState<ScheduleForm>(EMPTY_FORM)
  const [selectedActivity, setSelectedActivity] = useState<NatatoriosActivity | null>(null)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [statusTarget, setStatusTarget] = useState<NatatoriosSchedule | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)

  const [conflictPrompt, setConflictPrompt] = useState<ConflictPrompt | null>(null)
  const [spaceOverlapReason, setSpaceOverlapReason] = useState('')
  const [instructorOverlapReason, setInstructorOverlapReason] = useState('')
  const [conflictError, setConflictError] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const selectedActivityQuery = useQuery({
    queryKey: ['natatorios-schedule-selected-activity', slug, form.activityId],
    queryFn: () => apiService.get<NatatoriosActivity>(`/api/admin/${slug}/natatorios/activities/${form.activityId}`),
    enabled: !!slug && !!form.activityId && !selectedActivity,
    retry: false,
  })

  const schedulesQuery = useQuery({
    queryKey: ['natatorios-schedules', slug, activityFilter, levelFilter, instructorFilter, poolFilter, spaceFilter, search, statusFilter, page, pageSize],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
      if (activityFilter) params.set('activityId', activityFilter)
      if (levelFilter) params.set('levelId', levelFilter)
      if (instructorFilter) params.set('instructorId', instructorFilter)
      if (poolFilter) params.set('poolId', poolFilter)
      if (spaceFilter) params.set('spaceId', spaceFilter)
      if (search.trim()) params.set('search', search.trim())
      if (statusFilter) params.set('isActive', statusFilter)
      return apiService.get<NatatoriosPaged<NatatoriosSchedule>>(
        `/api/admin/${slug}/natatorios/schedules?${params.toString()}`,
      )
    },
    enabled: !!slug,
    retry: false,
    placeholderData: (previous) => previous,
  })

  const schedules = schedulesQuery.data?.items ?? []
  const activeActivity = selectedActivity ?? selectedActivityQuery.data ?? null
  const activityLevelsRequired = activeActivity?.usesLevels ?? false
  const filtered = schedules

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setSelectedActivity(null)
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(schedule: NatatoriosSchedule) {
    setEditing(schedule)
    setForm({
      activityId: schedule.activityId,
      levelId: schedule.levelId ?? '',
      instructorUserId: schedule.instructorUserId ?? '',
      poolId: schedule.poolId ?? '',
      spaceIds: schedule.spaces.map((space) => space.spaceId),
      dayOfWeek: schedule.dayOfWeek,
      startTime: schedule.startTime.slice(0, 5),
      endTime: schedule.endTime.slice(0, 5),
      capacity: schedule.capacity != null ? String(schedule.capacity) : '',
      notes: schedule.notes ?? '',
      isActive: schedule.isActive,
    })
    setFormError('')
    setFormOpen(true)
  }

  function buildPayload(extra: Record<string, unknown> = {}) {
    return {
      activityId: form.activityId,
      levelId: form.levelId || null,
      instructorUserId: form.instructorUserId || null,
      poolId: form.poolId || null,
      spaceIds: form.spaceIds,
      dayOfWeek: form.dayOfWeek,
      startTime: form.startTime.length === 5 ? `${form.startTime}:00` : form.startTime,
      endTime: form.endTime.length === 5 ? `${form.endTime}:00` : form.endTime,
      capacity: form.capacity.trim() === '' ? null : Number(form.capacity),
      notes: form.notes.trim() || null,
      isActive: form.isActive,
      ...extra,
    }
  }

  async function submitPayload(payload: Record<string, unknown>) {
    setSaving(true)
    setFormError('')

    try {
      if (editing) {
        await apiService.put(`/api/admin/${slug}/natatorios/schedules/${editing.id}`, payload)
        toast('Horario actualizado.')
      } else {
        await apiService.post(`/api/admin/${slug}/natatorios/schedules`, payload)
        toast('Horario creado.')
      }

      setFormOpen(false)
      setConflictPrompt(null)
      await schedulesQuery.refetch()
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        const data = error.response.data as { conflicts?: NatatoriosScheduleConflict[] }
        const conflicts = data.conflicts ?? []
        setConflictPrompt({
          conflicts,
          payload,
          hasSpace: conflicts.some((conflict) => conflict.conflictType === 'Space'),
          hasInstructor: conflicts.some((conflict) => conflict.conflictType === 'Instructor'),
        })
        setSpaceOverlapReason('')
        setInstructorOverlapReason('')
        setConflictError('')
        return
      }

      setFormError(getApiError(error) || 'No se pudo guardar el horario.')
    } finally {
      setSaving(false)
    }
  }

  async function save() {
    if (!form.activityId) {
      setFormError('Seleccioná una actividad.')
      return
    }

    if (form.endTime <= form.startTime) {
      setFormError('La hora de fin debe ser posterior a la de inicio.')
      return
    }

    if (activityLevelsRequired && !form.levelId) {
      setFormError('Esta actividad requiere un nivel.')
      return
    }

    if (form.spaceIds.length > 0 && !form.poolId) {
      setFormError('Seleccioná la pileta antes de asignar carriles o sectores.')
      return
    }

    await submitPayload(buildPayload())
  }

  async function confirmOverlap() {
    if (!conflictPrompt) return

    if (conflictPrompt.hasSpace && !spaceOverlapReason.trim()) {
      setConflictError('Indicá el motivo de la superposición de espacios.')
      return
    }

    if (conflictPrompt.hasInstructor && !instructorOverlapReason.trim()) {
      setConflictError('Indicá el motivo de la superposición de profesor.')
      return
    }

    await submitPayload({
      ...conflictPrompt.payload,
      allowSpaceOverlap: conflictPrompt.hasSpace,
      spaceOverlapReason: conflictPrompt.hasSpace ? spaceOverlapReason.trim() : null,
      allowInstructorOverlap: conflictPrompt.hasInstructor,
      instructorOverlapReason: conflictPrompt.hasInstructor ? instructorOverlapReason.trim() : null,
    })
  }

  async function toggleStatus() {
    if (!statusTarget) return

    setStatusBusy(true)

    try {
      await apiService.post(`/api/admin/${slug}/natatorios/schedules/${statusTarget.id}/status`, {
        isActive: !statusTarget.isActive,
      })
      toast(statusTarget.isActive ? 'Horario desactivado.' : 'Horario activado.')
      setStatusTarget(null)
      await schedulesQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setStatusBusy(false)
    }
  }

  const hasFilters = !!(activityFilter || levelFilter || instructorFilter || poolFilter || spaceFilter)

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Horarios"
        description="Horarios recurrentes semanales con actividad, nivel, profesor, pileta y espacios."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nuevo horario
          </Button>
        }
      />

      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          <div className="relative col-span-2 sm:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Buscar..." className="pl-10" />
          </div>
          <RemoteCombobox
            value={activityFilter}
            onValueChange={(value) => {
              setActivityFilter(value)
              setPage(1)
            }}
            remoteKey={`activities:${slug}:all`}
            fetchPage={(search, page) => remoteLookups.activities(slug, search, page)}
            placeholder="Todas las actividades"
            searchPlaceholder="Buscar actividad..."
          />
          <RemoteCombobox
            value={instructorFilter}
            onValueChange={(value) => {
              setInstructorFilter(value)
              setPage(1)
            }}
            remoteKey={`instructors:${slug}:all`}
            fetchPage={(search, page) => remoteLookups.instructors(slug, search, page)}
            placeholder="Todos los profesores"
            searchPlaceholder="Buscar profesor..."
          />
          <RemoteCombobox
            value={poolFilter}
            onValueChange={(value) => {
              setPoolFilter(value)
              setSpaceFilter('')
            }}
            remoteKey={`pools:${slug}:all`}
            fetchPage={(search, page) => remoteLookups.pools(slug, search, page)}
            placeholder="Todas las piletas"
            searchPlaceholder="Buscar pileta..."
          />
          {poolFilter && (
            <RemoteCombobox
              value={spaceFilter}
              onValueChange={(value) => {
                setSpaceFilter(value)
                setPage(1)
              }}
              remoteKey={`spaces:${slug}:${poolFilter}:all`}
              fetchPage={(search, page) => remoteLookups.spaces(slug, poolFilter, search, page)}
              placeholder="Todos los espacios"
              searchPlaceholder="Buscar espacio..."
            />
          )}
          <RemoteCombobox
            value={levelFilter}
            onValueChange={(value) => {
              setLevelFilter(value)
              setPage(1)
            }}
            remoteKey={`levels:${slug}:all`}
            fetchPage={(search, page) => remoteLookups.levels(slug, search, page)}
            placeholder="Todos los niveles"
            searchPlaceholder="Buscar nivel..."
          />
          <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
            <option value="">Todos los estados</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </Select>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setActivityFilter('')
              setLevelFilter('')
              setInstructorFilter('')
              setPoolFilter('')
              setSpaceFilter('')
            }}
            className="mt-2 text-[11px] font-semibold text-[#3478FF] hover:underline dark:text-[#3B9EFF]"
          >
            Limpiar filtros
          </button>
        )}
      </Card>

      <Card className="p-4 sm:p-5">
        {schedulesQuery.isError ? (
          <NatatoriosQueryError error={schedulesQuery.error} fallback="No se pudieron cargar los horarios." onRetry={() => void schedulesQuery.refetch()} />
        ) : schedulesQuery.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="h-10 w-10" />}
            title="No hay horarios configurados"
            description="Creá el primer horario recurrente para que aparezca en el calendario."
            action={{ label: 'Nuevo horario', onClick: openCreate }}
            actionClassName="bg-[#3478FF] hover:bg-[#2563EB]"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wide text-slate-400 dark:border-slate-700 dark:text-slate-500">
                  <th className="py-2 pr-2 font-semibold">Actividad</th>
                  <th className="px-2 py-2 font-semibold">Día y hora</th>
                  <th className="px-2 py-2 font-semibold">Nivel</th>
                  <th className="px-2 py-2 font-semibold">Profesor</th>
                  <th className="px-2 py-2 font-semibold">Pileta y espacios</th>
                  <th className="px-2 py-2 font-semibold">Cupo</th>
                  <th className="px-2 py-2 font-semibold">Estado</th>
                  <th className="py-2 pl-2 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((schedule) => (
                  <tr key={schedule.id}>
                    <td className="py-2.5 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: schedule.activityColor }} />
                        <span className="font-semibold text-slate-800 dark:text-slate-100">{schedule.activityName}</span>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">{dayLabel(schedule.dayOfWeek)}</span>
                      <span className="block tabular-nums text-slate-500 dark:text-slate-400">
                        {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      {schedule.levelName || '—'}
                    </td>
                    <td className="px-2 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      {schedule.instructorName || <span className="text-slate-400">Sin profesor</span>}
                    </td>
                    <td className="px-2 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      {schedule.poolName || '—'}
                      {schedule.spaces.length > 0 && (
                        <span className="block text-[11px] text-slate-400">
                          {schedule.spaces.map((space) => `${SPACE_KIND_LABELS[space.kind]} ${space.spaceName}`).join(', ')}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {schedule.capacity ?? '—'}
                    </td>
                    <td className="px-2 py-2.5">
                      <Badge variant={schedule.isActive ? 'success' : 'default'}>
                        {schedule.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>
                    <td className="py-2.5 pl-2">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(schedule)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                          aria-label="Editar"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusTarget(schedule)}
                          className={cn(
                            'rounded-lg p-1.5 transition',
                            schedule.isActive
                              ? 'text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40'
                              : 'text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
                          )}
                          aria-label={schedule.isActive ? 'Desactivar' : 'Activar'}
                        >
                          <Power className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={page}
          pageSize={pageSize}
          totalCount={schedulesQuery.data?.totalCount ?? 0}
          onPageChange={setPage}
          pageSizeOptions={[10, 20, 50, 100]}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
          showPageNumbers
          loading={schedulesQuery.isFetching}
        />
      </Card>

      {/* Alta / edición */}
      <Modal
        open={formOpen}
        onClose={() => { if (!saving) setFormOpen(false) }}
        ariaLabel={editing ? 'Editar horario' : 'Nuevo horario'}
        title={editing ? 'Editar horario' : 'Nuevo horario'}
        className="sm:max-w-2xl"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Actividad *</span>
              <RemoteCombobox
                value={form.activityId}
                onValueChange={(value) => {
                  if (!value) setSelectedActivity(null)
                  setForm((current) => ({
                    ...current,
                    activityId: value,
                    levelId: '',
                    instructorUserId: '',
                    spaceIds: [],
                  }))
                }}
                onSelectOption={(option) => setSelectedActivity((option?.data as NatatoriosActivity | undefined) ?? null)}
                selectedOption={activeActivity ? { value: activeActivity.id, label: activeActivity.name, data: activeActivity } : null}
                remoteKey={`activities:${slug}:active`}
                fetchPage={(search, page) => remoteLookups.activities(slug, search, page, { isActive: true })}
                placeholder="Seleccionar…"
                searchPlaceholder="Buscar actividad..."
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Nivel {activityLevelsRequired ? '*' : ''}
              </span>
              <RemoteCombobox
                value={form.levelId}
                onValueChange={(value) => setForm((current) => ({ ...current, levelId: value }))}
                selectedOption={
                  form.levelId
                    ? { value: form.levelId, label: editing?.levelName ?? 'Nivel seleccionado' }
                    : null
                }
                remoteKey={`levels:${slug}:active`}
                fetchPage={(search, page) => remoteLookups.levels(slug, search, page, { isActive: true })}
                enabled={activityLevelsRequired}
                placeholder={activityLevelsRequired ? 'Seleccionar…' : 'No aplica'}
                searchPlaceholder="Buscar nivel..."
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Día *</span>
              <Select value={form.dayOfWeek} onChange={(event) => setForm((current) => ({ ...current, dayOfWeek: event.target.value }))}>
                {DAY_OPTIONS.map((day) => (
                  <option key={day} value={day}>{dayLabel(day)}</option>
                ))}
              </Select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Inicio *</span>
              <Input type="time" value={form.startTime} onChange={(event) => setForm((current) => ({ ...current, startTime: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Fin *</span>
              <Input type="time" value={form.endTime} onChange={(event) => setForm((current) => ({ ...current, endTime: event.target.value }))} />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Profesor</span>
              <RemoteCombobox
                value={form.instructorUserId}
                onValueChange={(value) => setForm((current) => ({ ...current, instructorUserId: value }))}
                selectedOption={
                  form.instructorUserId
                    ? { value: form.instructorUserId, label: editing?.instructorName ?? 'Profesor seleccionado' }
                    : null
                }
                remoteKey={`instructors:${slug}:${form.activityId}:active`}
                fetchPage={(search, page) =>
                  remoteLookups.instructors(slug, search, page, {
                    isActive: true,
                    activityId: form.activityId || undefined,
                  })
                }
                enabled={!!form.activityId}
                placeholder="Sin profesor"
                searchPlaceholder="Buscar profesor..."
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Pileta</span>
              <RemoteCombobox
                value={form.poolId}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    poolId: value,
                    spaceIds: [],
                  }))
                }
                selectedOption={
                  form.poolId ? { value: form.poolId, label: editing?.poolName ?? 'Pileta seleccionada' } : null
                }
                remoteKey={`pools:${slug}:active`}
                fetchPage={(search, page) => remoteLookups.pools(slug, search, page, { isActive: true })}
                placeholder="Sin pileta"
                searchPlaceholder="Buscar pileta..."
              />
            </label>
          </div>

          {form.poolId && (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                Carriles o sectores
              </p>
              <RemoteMultiCombobox
                values={form.spaceIds}
                onValuesChange={(values) => setForm((current) => ({ ...current, spaceIds: values }))}
                selectedOptions={(editing?.spaces ?? []).map((space) => ({
                  value: space.spaceId,
                  label: space.spaceName,
                }))}
                remoteKey={`spaces:${slug}:${form.poolId}:all`}
                fetchPage={(search, page) => remoteLookups.spaces(slug, form.poolId, search, page)}
                placeholder="Seleccionar carriles o sectores"
                searchPlaceholder="Buscar carril o sector..."
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Capacidad</span>
              <Input
                type="number"
                min={1}
                value={form.capacity}
                onChange={(event) => setForm((current) => ({ ...current, capacity: event.target.value }))}
                placeholder="Sin cupo definido"
              />
            </label>
            <label className="flex items-end gap-2 pb-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))}
                className="rounded border-slate-300 text-slate-800 focus:ring-slate-500"
              />
              Horario activo
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Notas</span>
            <Textarea rows={2} value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
          </label>

          {formError && <p className="text-xs font-medium text-red-500">{formError}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" loading={saving} onClick={save}>
              {editing ? 'Guardar cambios' : 'Crear horario'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirmación de superposición */}
      <Modal
        open={conflictPrompt !== null}
        onClose={() => { if (!saving) setConflictPrompt(null) }}
        ariaLabel="Superposiciones detectadas"
        title="Superposiciones detectadas"
        className="sm:max-w-xl"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <div className="flex items-start gap-2 rounded-xl border border-amber-200/70 bg-amber-500/[0.06] p-3 text-xs text-amber-700 dark:border-amber-500/20 dark:text-amber-400">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              El horario se superpone con otras clases. Podés confirmarlo igualmente indicando el motivo;
              la autorización quedará registrada con usuario y fecha.
            </p>
          </div>

          <div className="max-h-[220px] space-y-1.5 overflow-y-auto">
            {conflictPrompt?.conflicts.map((conflict, index) => (
              <div
                key={`${conflict.scheduleId}-${conflict.conflictType}-${index}`}
                className="rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={conflict.conflictType === 'Space' ? 'warning' : 'violet'}>
                    {conflict.conflictType === 'Space' ? 'Espacio' : 'Profesor'}
                  </Badge>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{conflict.activityName}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {dayLabel(conflict.dayOfWeek)} {scheduleTimeLabel(conflict.startTime, conflict.endTime)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {conflict.poolName && <span>{conflict.poolName}</span>}
                  {conflict.spaceNames.length > 0 && <span> · {conflict.spaceNames.join(', ')}</span>}
                  {conflict.instructorName && <span> · {conflict.instructorName}</span>}
                </p>
              </div>
            ))}
          </div>

          {conflictPrompt?.hasSpace && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Motivo de la superposición de espacios *
              </span>
              <Textarea
                rows={2}
                value={spaceOverlapReason}
                onChange={(event) => setSpaceOverlapReason(event.target.value)}
                placeholder="Ej.: clase compartida en el mismo carril"
              />
            </label>
          )}

          {conflictPrompt?.hasInstructor && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Motivo de la superposición de profesor *
              </span>
              <Textarea
                rows={2}
                value={instructorOverlapReason}
                onChange={(event) => setInstructorOverlapReason(event.target.value)}
                placeholder="Ej.: el profesor cubre dos grupos contiguos"
              />
            </label>
          )}

          {conflictError && <p className="text-xs font-medium text-red-500">{conflictError}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setConflictPrompt(null)}>
              Cancelar
            </Button>
            <Button size="sm" loading={saving} onClick={confirmOverlap}>
              Confirmar de todos modos
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={statusTarget !== null}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.isActive ? 'Desactivar horario' : 'Activar horario'}
        message={
          statusTarget?.isActive
            ? 'Dejará de aparecer en el calendario. Las excepciones y ausencias registradas se conservan.'
            : 'El horario volverá a aparecer en el calendario.'
        }
        confirmText={statusTarget?.isActive ? 'Desactivar' : 'Activar'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusBusy}
        onConfirm={toggleStatus}
      />
    </div>
  )
}
