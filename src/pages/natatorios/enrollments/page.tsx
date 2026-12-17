import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { DatePicker } from '@/components/ui/date-picker'
import { Switch } from '@/components/ui/switch'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import {
  FieldLabel,
  FormError,
  StatusBadge,
  enrollmentStatusLabel,
  shortDate,
} from '../components/finance-ui'
import { NatatoriosAuditHistory } from '../components/audit-history'
import { dayLabel, scheduleTimeLabel } from '../lib'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { MemberRemoteCombobox } from '../components/member-combobox'
import { remoteLookups, remoteLookupKey } from '../remote-lookups'
import type {
  CreateNatatoriosEnrollmentRequest,
  NatatoriosActivity,
  NatatoriosAvailability,
  NatatoriosEnrollment,
  NatatoriosEnrollmentDetail,
  NatatoriosMemberLookup,
} from '@/types/natatorios'
import { CalendarClock, Check, ClipboardList, Eye, Pencil, Plus, RotateCcw, Search } from 'lucide-react'

interface EnrollmentForm {
  memberId: string
  activityId: string
  levelId: string
  startDate: string
  endDate: string
  notes: string
  scheduleIds: string[]
  allowCapacityOverride: boolean
  capacityOverrideReason: string
}

const EMPTY_FORM: EnrollmentForm = {
  memberId: '',
  activityId: '',
  levelId: '',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '',
  notes: '',
  scheduleIds: [],
  allowCapacityOverride: false,
  capacityOverrideReason: '',
}

export function NatatoriosEnrollmentsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const [searchParams] = useSearchParams()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [activityFilter, setActivityFilter] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [memberFilter, setMemberFilter] = useState(searchParams.get('memberId') ?? '')
  const [page, setPage] = useState(1)
  const pageSize = 25

  const [formOpen, setFormOpen] = useState(false)
  const [step, setStep] = useState(1)
  const [editing, setEditing] = useState<NatatoriosEnrollment | null>(null)
  const [form, setForm] = useState<EnrollmentForm>(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [selectedMember, setSelectedMember] = useState<NatatoriosMemberLookup | null>(null)
  const [selectedActivity, setSelectedActivity] = useState<NatatoriosActivity | null>(null)
  const [detailId, setDetailId] = useState('')
  const [statusTarget, setStatusTarget] = useState<NatatoriosEnrollment | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const listQuery = useQuery({
    queryKey: ['natatorios-enrollments', slug, search, statusFilter, activityFilter, levelFilter, memberFilter, page],
    queryFn: () =>
      natatoriosApi.enrollments.list(slug, {
        search: search || undefined,
        status: statusFilter || undefined,
        activityId: activityFilter || undefined,
        levelId: levelFilter || undefined,
        memberId: memberFilter || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const selectedActivityQuery = useQuery({
    queryKey: ['natatorios-enrollment-selected-activity', slug, form.activityId],
    queryFn: () => apiService.get<NatatoriosActivity>(`/api/admin/${slug}/natatorios/activities/${form.activityId}`),
    enabled: !!slug && !!form.activityId && !selectedActivity,
    retry: false,
  })

  const availabilityQuery = useInfiniteQuery({
    queryKey: ['natatorios-enrollment-availability', slug, form.activityId, form.levelId, editing?.id ?? ''],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      natatoriosApi.enrollments.availability(slug, {
        activityId: form.activityId || undefined,
        levelId: form.levelId || undefined,
        excludeEnrollmentId: editing?.id,
        page: pageParam,
        pageSize: 20,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    enabled: !!slug && formOpen && !!form.activityId,
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['natatorios-enrollment-detail', slug, detailId],
    queryFn: () => natatoriosApi.enrollments.get(slug, detailId),
    enabled: !!slug && !!detailId,
    retry: false,
  })

  const enrollments = listQuery.data?.items ?? []
  const availableSchedules = availabilityQuery.data?.pages.flatMap((page) => page.items) ?? []
  const activeActivity = selectedActivity ?? selectedActivityQuery.data ?? null

  function openCreate() {
    setEditing(null)
    setStep(1)
    setForm(EMPTY_FORM)
    setSelectedMember(null)
    setSelectedActivity(null)
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(enrollment: NatatoriosEnrollment) {
    setEditing(enrollment)
    setStep(1)
    setSelectedMember({
      id: enrollment.memberId,
      fullName: enrollment.memberFullName,
      dni: enrollment.memberDni,
      status: 'Active',
    })
    setForm({
      memberId: enrollment.memberId,
      activityId: enrollment.activityId,
      levelId: enrollment.levelId ?? '',
      startDate: enrollment.startDate,
      endDate: enrollment.endDate ?? '',
      notes: enrollment.notes ?? '',
      scheduleIds: enrollment.schedules.filter((schedule) => schedule.isActive).map((schedule) => schedule.scheduleId),
      allowCapacityOverride: false,
      capacityOverrideReason: '',
    })
    setFormError('')
    setFormOpen(true)
  }

  function toggleSchedule(schedule: NatatoriosAvailability) {
    if (schedule.isFull && !form.allowCapacityOverride) return
    setForm((current) => ({
      ...current,
      scheduleIds: current.scheduleIds.includes(schedule.scheduleId)
        ? current.scheduleIds.filter((id) => id !== schedule.scheduleId)
        : [...current.scheduleIds, schedule.scheduleId],
    }))
  }

  function validateStep(nextStep: number) {
    if (nextStep > 1 && !form.memberId) {
      setFormError('Seleccioná un socio.')
      return false
    }
    if (nextStep > 2 && !form.activityId) {
      setFormError('Seleccioná una actividad.')
      return false
    }
    if (nextStep > 2 && activeActivity?.usesLevels && !form.levelId) {
      setFormError('La actividad utiliza niveles. Seleccioná uno.')
      return false
    }
    if (nextStep > 3 && form.allowCapacityOverride && !form.capacityOverrideReason.trim()) {
      setFormError('Indicá el motivo de la excepción de cupo.')
      return false
    }
    setFormError('')
    return true
  }

  async function save() {
    if (!validateStep(4)) return
    setSaving(true)
    setFormError('')

    const payload: CreateNatatoriosEnrollmentRequest = {
      memberId: form.memberId,
      activityId: form.activityId,
      levelId: activeActivity?.usesLevels ? form.levelId : null,
      startDate: form.startDate,
      endDate: form.endDate || null,
      notes: form.notes.trim() || null,
      scheduleIds: form.scheduleIds,
      allowCapacityOverride: form.allowCapacityOverride,
      capacityOverrideReason: form.allowCapacityOverride ? form.capacityOverrideReason.trim() : null,
    }

    try {
      if (editing) {
        await natatoriosApi.enrollments.update(slug, editing.id, payload)
        toast('Inscripción actualizada.')
      } else {
        await natatoriosApi.enrollments.create(slug, payload)
        toast('Inscripción creada.')
      }
      setFormOpen(false)
      await listQuery.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar la inscripción.'
      setFormError(message)
      if (message.toLowerCase().includes('cupo')) {
        setStep(3)
        await availabilityQuery.refetch()
      }
    } finally {
      setSaving(false)
    }
  }

  async function changeStatus() {
    if (!statusTarget) return
    setStatusBusy(true)
    try {
      await natatoriosApi.enrollments.setStatus(
        slug,
        statusTarget.id,
        statusTarget.status === 'Active' ? 'Cancelled' : 'Active',
        statusTarget.status === 'Active' ? new Date().toISOString().slice(0, 10) : null,
        statusTarget.status === 'Active' ? 'Cancelación administrativa.' : undefined,
      )
      toast(statusTarget.status === 'Active' ? 'Inscripción cancelada.' : 'Inscripción reactivada.')
      setStatusTarget(null)
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setStatusBusy(false)
    }
  }

  const selectedSchedules = availableSchedules.filter((schedule) => form.scheduleIds.includes(schedule.scheduleId))

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Inscripciones"
        description="Vinculá socios a actividades, niveles y horarios con control real de cupos."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Nueva inscripción
          </Button>
        }
      />

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 lg:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Buscar por socio o actividad..." className="pl-10" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:w-auto">
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="Active">Activas</option>
              <option value="Cancelled">Canceladas</option>
              <option value="Completed">Finalizadas</option>
            </Select>
            <RemoteCombobox
              value={activityFilter}
              onValueChange={(value) => {
                setActivityFilter(value)
                setPage(1)
              }}
              remoteKey={remoteLookupKey('activities', slug)}
              fetchPage={(search, page) => remoteLookups.activities(slug, search, page)}
              placeholder="Todas las actividades"
              searchPlaceholder="Buscar actividad..."
            />
            <RemoteCombobox
              value={levelFilter}
              onValueChange={(value) => {
                setLevelFilter(value)
                setPage(1)
              }}
              remoteKey={remoteLookupKey('levels', slug)}
              fetchPage={(search, page) => remoteLookups.levels(slug, search, page)}
              placeholder="Todos los niveles"
              searchPlaceholder="Buscar nivel..."
            />
          </div>
          <Button variant="outline" className="h-11" onClick={() => { setSearchInput(''); setSearch(''); setStatusFilter(''); setActivityFilter(''); setLevelFilter(''); setMemberFilter(''); setPage(1) }}>
            <RotateCcw className="h-4 w-4" /> Limpiar
          </Button>
        </div>
        {memberFilter && (
          <p className="mt-2 text-xs font-semibold text-[#3478FF]">
            Filtrando por socio. <button className="underline" onClick={() => setMemberFilter('')}>Quitar filtro</button>
          </p>
        )}
      </Card>

      {listQuery.isError ? (
        <NatatoriosQueryError error={listQuery.error} fallback="No se pudieron cargar las inscripciones." onRetry={() => void listQuery.refetch()} />
      ) : listQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : enrollments.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ClipboardList className="h-10 w-10 text-slate-400" />}
            title="No hay inscripciones"
            description="Creá la primera inscripción para un socio activo."
            action={{ label: 'Nueva inscripción', onClick: openCreate }}
            actionClassName="bg-[#3478FF] text-white hover:bg-[#2563EB]"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Socio</th>
                  <th className="px-4 py-3">Actividad</th>
                  <th className="px-4 py-3">Nivel</th>
                  <th className="px-4 py-3">Horarios</th>
                  <th className="px-4 py-3">Inicio</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {enrollments.map((enrollment) => (
                  <tr key={enrollment.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{enrollment.memberFullName}</p>
                      <p className="text-xs text-slate-400">DNI {enrollment.memberDni}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: enrollment.activityColor }} />
                        {enrollment.activityName}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{enrollment.levelName || '-'}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {enrollment.schedules.length === 0
                        ? 'Sin horario fijo'
                        : enrollment.schedules.map((schedule) => `${dayLabel(schedule.dayOfWeek)} ${scheduleTimeLabel(schedule.startTime, schedule.endTime)}`).join(' · ')}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(enrollment.startDate)}</td>
                    <td className="px-4 py-3"><StatusBadge status={enrollment.status} label={enrollmentStatusLabel[enrollment.status]} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setDetailId(enrollment.id)} title="Ver detalle"><Eye className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(enrollment)} title="Editar" disabled={enrollment.status !== 'Active'}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setStatusTarget(enrollment)} title={enrollment.status === 'Active' ? 'Cancelar' : 'Reactivar'}>
                          <CalendarClock className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {enrollments.map((enrollment) => (
              <div key={enrollment.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{enrollment.memberFullName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{enrollment.activityName}{enrollment.levelName ? ` · ${enrollment.levelName}` : ''}</p>
                    <p className="text-xs text-slate-400">{enrollment.schedules.length === 0 ? 'Sin horario fijo' : `${enrollment.schedules.length} horario(s)`}</p>
                  </div>
                  <StatusBadge status={enrollment.status} label={enrollmentStatusLabel[enrollment.status]} />
                </div>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => setDetailId(enrollment.id)}><Eye className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(enrollment)} disabled={enrollment.status !== 'Active'}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setStatusTarget(enrollment)}><CalendarClock className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-100 px-4 py-3 dark:border-slate-800">
            <Pagination page={page} pageSize={pageSize} totalCount={listQuery.data?.totalCount ?? 0} onPageChange={setPage} loading={listQuery.isFetching} />
          </div>
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar inscripción' : 'Nueva inscripción'}
        description={`Paso ${step} de 4`}
        className="sm:max-w-4xl"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>Cancelar</Button>
            <div className="flex justify-end gap-2">
              {step > 1 && <Button variant="outline" onClick={() => setStep(step - 1)} disabled={saving}>Atrás</Button>}
              {step < 4 ? (
                <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={() => { if (validateStep(step + 1)) setStep(step + 1) }}>
                  Continuar
                </Button>
              ) : (
                <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={saving} onClick={save}>
                  <Check className="h-4 w-4" /> Confirmar inscripción
                </Button>
              )}
            </div>
          </div>
        }
      >
        <div className="space-y-4 p-5 sm:p-6">
          {formError && <FormError message={formError} />}

          {step === 1 && (
            <section className="space-y-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Socio</h3>
              <MemberRemoteCombobox
                slug={slug}
                value={form.memberId}
                selectedMember={selectedMember}
                onSelect={(member) => {
                  setSelectedMember(member ?? null)
                  setForm((current) => ({
                    ...current,
                    memberId: member?.id ?? '',
                    activityId: '',
                    levelId: '',
                    scheduleIds: [],
                  }))
                }}
                placeholder="Buscar socio activo por nombre o DNI..."
              />
              {selectedMember && (
                <div className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">{selectedMember.fullName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">DNI {selectedMember.dni}</p>
                </div>
              )}
            </section>
          )}

          {step === 2 && (
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel required>Actividad</FieldLabel>
                <RemoteCombobox
                  value={form.activityId}
                  onValueChange={(value) => {
                    if (!value) setSelectedActivity(null)
                    setForm({ ...form, activityId: value, levelId: '', scheduleIds: [] })
                  }}
                  onSelectOption={(option) => setSelectedActivity((option?.data as NatatoriosActivity | undefined) ?? null)}
                  selectedOption={activeActivity ? { value: activeActivity.id, label: activeActivity.name, data: activeActivity } : null}
                  remoteKey={remoteLookupKey('activities', slug, { isActive: true })}
                  fetchPage={(search, page) => remoteLookups.activities(slug, search, page, { isActive: true })}
                  placeholder="Seleccionar actividad"
                  searchPlaceholder="Buscar actividad..."
                />
              </div>
              {activeActivity?.usesLevels && (
                <div>
                  <FieldLabel required>Nivel</FieldLabel>
                  <RemoteCombobox
                    value={form.levelId}
                    onValueChange={(value) => setForm({ ...form, levelId: value, scheduleIds: [] })}
                    selectedOption={
                      form.levelId
                        ? { value: form.levelId, label: editing?.levelName ?? 'Nivel seleccionado' }
                        : null
                    }
                    remoteKey={remoteLookupKey('levels', slug, { isActive: true })}
                    fetchPage={(search, page) => remoteLookups.levels(slug, search, page, { isActive: true })}
                    placeholder="Seleccionar nivel"
                    searchPlaceholder="Buscar nivel..."
                  />
                </div>
              )}
              <div>
                <FieldLabel>Fecha de inicio</FieldLabel>
                <DatePicker value={form.startDate} onChange={(value) => setForm({ ...form, startDate: value })} />
              </div>
              <div>
                <FieldLabel>Fecha de finalización</FieldLabel>
                <DatePicker value={form.endDate} onChange={(value) => setForm({ ...form, endDate: value })} />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel>Observaciones</FieldLabel>
                <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Horarios y disponibilidad</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Los cupos se revalidan al guardar. Si cambian, la operación puede rechazarse.</p>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 dark:border-amber-900 dark:bg-amber-950/30">
                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">Excepción de cupo</span>
                  <Switch checked={form.allowCapacityOverride} onCheckedChange={(value) => setForm({ ...form, allowCapacityOverride: value })} />
                </div>
              </div>

              {form.allowCapacityOverride && (
                <div>
                  <FieldLabel required>Motivo de la excepción</FieldLabel>
                  <Input value={form.capacityOverrideReason} onChange={(e) => setForm({ ...form, capacityOverrideReason: e.target.value })} placeholder="Autorización de dirección..." />
                  <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">La excepción quedará auditada.</p>
                </div>
              )}

              {availabilityQuery.isLoading ? (
                <div className="flex justify-center py-12"><Spinner /></div>
              ) : availableSchedules.length === 0 ? (
                <EmptyState icon={<CalendarClock className="h-10 w-10 text-slate-400" />} title="Sin horarios disponibles" description="La actividad no tiene horarios activos para el nivel seleccionado. Podés continuar sin horario fijo." />
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {availableSchedules.map((schedule) => {
                    const selected = form.scheduleIds.includes(schedule.scheduleId)
                    const disabled = schedule.isFull && !form.allowCapacityOverride
                    return (
                      <button
                        key={schedule.scheduleId}
                        type="button"
                        disabled={disabled}
                        onClick={() => toggleSchedule(schedule)}
                        className={`rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-[#3478FF] bg-blue-50 ring-1 ring-[#3478FF] dark:bg-blue-950/30'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                        } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{dayLabel(schedule.dayOfWeek)} · {scheduleTimeLabel(schedule.startTime, schedule.endTime)}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{schedule.instructorName || 'Sin profesor'} · {schedule.poolName || 'Sin pileta'}</p>
                            <p className="text-[11px] text-slate-400">{schedule.spaces.map((space) => space.spaceName).join(', ') || 'Sin carril/sector'}</p>
                          </div>
                          <Badge variant={schedule.isFull ? 'danger' : selected ? 'success' : 'info'}>
                            {schedule.isFull ? 'Cupo completo' : `${schedule.available ?? '∞'} libres`}
                          </Badge>
                        </div>
                        <p className="mt-2 text-[11px] text-slate-500">
                          Ocupación {schedule.occupied}{schedule.capacity != null ? `/${schedule.capacity}` : ' (sin límite)'}
                        </p>
                      </button>
                    )
                  })}
                </div>
              )}
              {availabilityQuery.hasNextPage && (
                <div className="flex justify-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={availabilityQuery.isFetchingNextPage}
                    onClick={() => void availabilityQuery.fetchNextPage()}
                  >
                    Cargar más horarios
                  </Button>
                </div>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400">Si la actividad permite inscripción sin horario fijo, podés continuar sin seleccionar ninguno.</p>
            </section>
          )}

          {step === 4 && (
            <section className="space-y-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Confirmación</h3>
              <div className="rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
                <SummaryRow label="Socio" value={selectedMember?.fullName ?? editing?.memberFullName ?? '-'} />
                <SummaryRow label="Actividad" value={activeActivity?.name ?? editing?.activityName ?? '-'} />
                <SummaryRow label="Nivel" value={activeActivity?.usesLevels ? editing?.levelName ?? (form.levelId ? 'Nivel seleccionado' : '-') : 'No aplica'} />
                <SummaryRow label="Inicio" value={shortDate(form.startDate)} />
                <SummaryRow label="Fin" value={form.endDate ? shortDate(form.endDate) : 'Sin fecha de fin'} />
                <SummaryRow
                  label="Horarios"
                  value={selectedSchedules.length === 0
                    ? 'Sin horario fijo'
                    : selectedSchedules.map((schedule) => `${dayLabel(schedule.dayOfWeek)} ${scheduleTimeLabel(schedule.startTime, schedule.endTime)}`).join(' · ')}
                />
                {form.allowCapacityOverride && <SummaryRow label="Excepción de cupo" value={form.capacityOverrideReason} />}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">La disponibilidad puede cambiar antes de confirmar. El backend revalidará el cupo.</p>
            </section>
          )}
        </div>
      </Modal>

      <Modal
        open={!!detailId}
        onClose={() => setDetailId('')}
        title="Detalle de inscripción"
        className="sm:max-w-3xl"
      >
        {detailQuery.isLoading || !detailQuery.data ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : (
          <EnrollmentDetail slug={slug} detail={detailQuery.data} />
        )}
      </Modal>

      <ConfirmModal
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.status === 'Active' ? 'Cancelar inscripción' : 'Reactivar inscripción'}
        message={
          statusTarget?.status === 'Active'
            ? 'Al cancelar la inscripción se liberarán sus horarios y el socio dejará de ocupar cupo. El historial se conservará. Las cuotas ya generadas no se modifican automáticamente.'
            : 'La inscripción volverá a estar activa. Si no tiene horarios, deberás asignarlos desde la edición.'
        }
        confirmText={statusTarget?.status === 'Active' ? 'Cancelar inscripción' : 'Reactivar'}
        variant={statusTarget?.status === 'Active' ? 'danger' : 'primary'}
        loading={statusBusy}
        onConfirm={changeStatus}
      />
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-2 last:border-0 sm:flex-row sm:justify-between dark:border-slate-800">
      <span className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</span>
      <span className="text-slate-700 dark:text-slate-200">{value}</span>
    </div>
  )
}

function EnrollmentDetail({ slug, detail }: { slug: string; detail: NatatoriosEnrollmentDetail }) {
  const enrollment = detail.enrollment
  return (
    <div className="space-y-4 p-5 sm:p-6">
      <div className="rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
        <SummaryRow label="Socio" value={`${enrollment.memberFullName} · DNI ${enrollment.memberDni}`} />
        <SummaryRow label="Actividad" value={enrollment.activityName} />
        <SummaryRow label="Nivel" value={enrollment.levelName || 'No aplica'} />
        <SummaryRow label="Vigencia" value={`${shortDate(enrollment.startDate)} — ${enrollment.endDate ? shortDate(enrollment.endDate) : 'sin fin'}`} />
        <SummaryRow label="Estado" value={enrollmentStatusLabel[enrollment.status]} />
        <SummaryRow label="Observaciones" value={enrollment.notes || '-'} />
        <SummaryRow label="Motivo de cancelación" value={enrollment.cancellationReason || '-'} />
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Horarios asignados</h3>
        {enrollment.schedules.length === 0 ? (
          <p className="text-sm text-slate-400">Sin horario fijo.</p>
        ) : (
          <div className="space-y-2">
            {enrollment.schedules.map((schedule) => (
              <div key={schedule.id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                <p className="font-semibold text-slate-800 dark:text-slate-100">{dayLabel(schedule.dayOfWeek)} · {scheduleTimeLabel(schedule.startTime, schedule.endTime)}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {schedule.instructorName || 'Sin profesor'} · {schedule.poolName || 'Sin pileta'} · Ocupación {schedule.occupied}/{schedule.capacity ?? '∞'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Historial</h3>
        <NatatoriosAuditHistory slug={slug} entityType="Enrollment" entityId={detail.enrollment.id} />
      </div>
    </div>
  )
}
