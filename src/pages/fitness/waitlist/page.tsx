import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import {
  dateTimeLabel,
  dayLabel,
  scheduleTimeLabel,
  waitlistStatusLabel,
  waitlistStatusVariant,
} from '@/lib/fitness'
import type {
  FitnessMemberList,
  FitnessMembershipList,
  FitnessModality,
  FitnessSchedule,
  FitnessWaitlistEntry,
} from '@/types/fitness'
import { CheckCircle2, Clock, Plus, RotateCcw, Users, XCircle } from 'lucide-react'

interface WaitlistForm {
  scheduleId: string
  studentId: string
}

const EMPTY_FORM: WaitlistForm = {
  scheduleId: '',
  studentId: '',
}

export function FitnessWaitlistPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [modalityFilter, setModalityFilter] = useState('')
  const [scheduleFilter, setScheduleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<WaitlistForm>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [cancellingId, setCancellingId] = useState('')
  const [assignTarget, setAssignTarget] = useState<FitnessWaitlistEntry | null>(null)
  const [assignMembershipId, setAssignMembershipId] = useState('')
  const [assignSaving, setAssignSaving] = useState(false)

  const assignMembershipsQuery = useQuery({
    queryKey: ['fitness-waitlist-assign-memberships', slug, assignTarget?.studentId],
    queryFn: () => apiService.get<FitnessMembershipList>(
      `/api/admin/${slug}/fitness/memberships?studentId=${assignTarget!.studentId}&status=Active&page=1&pageSize=50`,
    ),
    enabled: !!slug && !!assignTarget,
  })

  const modalitiesQuery = useQuery({
    queryKey: ['fitness-waitlist-modalities', slug],
    queryFn: () => apiService.get<FitnessModality[]>(`/api/admin/${slug}/fitness/modalities`),
    enabled: !!slug,
  })

  const schedulesQuery = useQuery({
    queryKey: ['fitness-waitlist-schedules', slug, modalityFilter],
    queryFn: () => {
      const params = new URLSearchParams()
      if (modalityFilter) params.set('modalityId', modalityFilter)
      params.set('isActive', 'true')
      return apiService.get<FitnessSchedule[]>(`/api/admin/${slug}/fitness/schedules?${params}`)
    },
    enabled: !!slug,
  })

  const waitlistQuery = useQuery({
    queryKey: ['fitness-waitlist', slug, modalityFilter, scheduleFilter, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams()
      if (modalityFilter) params.set('modalityId', modalityFilter)
      if (scheduleFilter) params.set('scheduleId', scheduleFilter)
      if (statusFilter) params.set('status', statusFilter)
      return apiService.get<FitnessWaitlistEntry[]>(`/api/admin/${slug}/fitness/waitlist?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const modalities = modalitiesQuery.data ?? []
  const schedules = schedulesQuery.data ?? []
  const entries = waitlistQuery.data ?? []
  const assignMemberships = assignMembershipsQuery.data?.items ?? []
  const hasFilters = !!modalityFilter || !!scheduleFilter || !!statusFilter

  function openCreate() {
    setForm({
      ...EMPTY_FORM,
      scheduleId: scheduleFilter || schedules[0]?.id || '',
    })
    setFormOpen(true)
  }

  async function save() {
    if (!form.scheduleId) {
      toast('Elegí un horario.', 'error')
      return
    }
    if (!form.studentId.trim()) {
      toast('Ingresá el ID del socio.', 'error')
      return
    }

    setSaving(true)
    try {
      await apiService.post(`/api/admin/${slug}/fitness/waitlist`, {
        scheduleId: form.scheduleId,
        studentId: form.studentId.trim(),
      })
      toast('Socio agregado a la lista de espera.')
      setFormOpen(false)
      setForm(EMPTY_FORM)
      await waitlistQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo agregar a la lista de espera.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function cancelEntry(entry: FitnessWaitlistEntry, declined: boolean) {
    setCancellingId(entry.id)
    try {
      if (declined) {
        await apiService.post(`/api/admin/${slug}/fitness/waitlist/${entry.id}/decline`)
      } else {
        await apiService.del(`/api/admin/${slug}/fitness/waitlist/${entry.id}`)
      }
      toast(declined ? 'Entrada marcada como rechazada.' : 'Entrada cancelada.')
      await waitlistQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo actualizar la entrada.', 'error')
    } finally {
      setCancellingId('')
    }
  }

  function openAssign(entry: FitnessWaitlistEntry) {
    setAssignTarget(entry)
    setAssignMembershipId('')
  }

  async function confirmAssign() {
    if (!assignTarget || !assignMembershipId) {
      toast('Elegí la membresía a asignar.', 'error')
      return
    }
    setAssignSaving(true)
    try {
      await apiService.post(`/api/admin/${slug}/fitness/waitlist/${assignTarget.id}/assign`, {
        membershipId: assignMembershipId,
      })
      toast('Socio asignado al horario.')
      setAssignTarget(null)
      setAssignMembershipId('')
      await waitlistQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo asignar el socio.', 'error')
    } finally {
      setAssignSaving(false)
    }
  }

  const waitingCount = entries.filter((entry) => entry.status === 'Waiting').length

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Lista de espera"
        description="Socios esperando un lugar en un turno. La asignación es exclusivamente manual y vuelve a validar cupo y membresía."
        actions={
          <Button className="h-10 bg-blue-600 text-white hover:bg-blue-500" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Agregar a la espera
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <FitnessKpiCard icon={<Users className="h-5 w-5" />} tone="violet" value={entries.length} label="Total de entradas" />
        <FitnessKpiCard icon={<Clock className="h-5 w-5" />} tone="amber" value={waitingCount} label="Esperando" />
        <FitnessKpiCard icon={<CheckCircle2 className="h-5 w-5" />} tone="green" value={entries.filter((entry) => entry.status === 'Assigned').length} label="Asignados" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="sm:w-48">
            <Select value={modalityFilter} onChange={(event) => { setModalityFilter(event.target.value); setScheduleFilter('') }}>
              <option value="">Todas las modalidades</option>
              {modalities.map((modality) => (
                <option key={modality.id} value={modality.id}>{modality.name}</option>
              ))}
            </Select>
          </div>
          <div className="min-w-0 sm:flex-1">
            <Select value={scheduleFilter} onChange={(event) => setScheduleFilter(event.target.value)}>
              <option value="">Todos los horarios</option>
              {schedules.map((schedule) => (
                <option key={schedule.id} value={schedule.id}>
                  {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)} · {schedule.modalityName}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:w-44">
            <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="">Todos los estados</option>
              <option value="Waiting">Esperando</option>
              <option value="Notified">Notificado</option>
              <option value="Assigned">Asignado</option>
              <option value="Cancelled">Cancelado</option>
              <option value="Declined">Rechazado</option>
              <option value="Expired">Expirado</option>
            </Select>
          </div>
          <Button variant="outline" className="h-11 shrink-0" onClick={() => { setModalityFilter(''); setScheduleFilter(''); setStatusFilter('') }}>
            <RotateCcw className="h-4 w-4" />
            Limpiar
          </Button>
        </div>
      </Card>

      {waitlistQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : waitlistQuery.isError ? (
        <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          No se pudo cargar la lista de espera.
        </Card>
      ) : entries.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Clock className="h-10 w-10 text-slate-400" />}
            title={hasFilters ? 'No hay entradas que coincidan' : 'La lista de espera está vacía'}
            description={hasFilters
              ? 'Probá con otra modalidad, horario o estado.'
              : 'Cuando un turno se complete, los socios podrán quedar en espera.'}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3 text-center font-semibold">Posición</th>
                  <th className="px-3 py-3 font-semibold">Socio</th>
                  <th className="px-3 py-3 font-semibold">Horario</th>
                  <th className="px-3 py-3 font-semibold">Solicitud</th>
                  <th className="px-3 py-3 text-center font-semibold">Estado</th>
                  <th className="px-3 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {entries.map((entry) => (
                  <tr key={entry.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5 font-bold text-slate-900 dark:text-white">
                      {entry.position > 0 ? `#${entry.position}` : '-'}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{entry.studentName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {entry.memberNumber ? `Socio ${entry.memberNumber}` : entry.studentId}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-slate-700 dark:text-slate-200">{entry.scheduleLabel}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{entry.modalityName}</p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400">
                      {dateTimeLabel(entry.requestedAtUtc)}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={waitlistStatusVariant(entry.status)}>
                        {waitlistStatusLabel(entry.status)}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      {(entry.status === 'Waiting' || entry.status === 'Notified') && (
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openAssign(entry)}
                            title="Asignar manualmente"
                          >
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={cancellingId === entry.id}
                            onClick={() => cancelEntry(entry, true)}
                            title="Marcar rechazado"
                          >
                            <XCircle className="h-4 w-4 text-rose-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={cancellingId === entry.id}
                            onClick={() => cancelEntry(entry, false)}
                          >
                            Cancelar
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {entries.map((entry) => (
              <div key={entry.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {entry.position > 0 ? `#${entry.position} · ` : ''}{entry.studentName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{entry.scheduleLabel}</p>
                    <p className="mt-1 text-xs text-slate-400">{dateTimeLabel(entry.requestedAtUtc)}</p>
                  </div>
                  <Badge variant={waitlistStatusVariant(entry.status)}>
                    {waitlistStatusLabel(entry.status)}
                  </Badge>
                </div>
                {(entry.status === 'Waiting' || entry.status === 'Notified') && (
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => openAssign(entry)}>
                      Asignar
                    </Button>
                    <Button variant="outline" size="sm" loading={cancellingId === entry.id} onClick={() => cancelEntry(entry, true)}>
                      Rechazar
                    </Button>
                    <Button variant="outline" size="sm" loading={cancellingId === entry.id} onClick={() => cancelEntry(entry, false)}>
                      Cancelar
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => { if (!saving) setFormOpen(false) }}
        title="Agregar a la lista de espera"
        description="La lista de espera es manual: no ocupa cupo ni crea asignaciones automáticamente."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Horario *</span>
            <Select value={form.scheduleId} onChange={(event) => setForm((current) => ({ ...current, scheduleId: event.target.value }))}>
              <option value="">Seleccionar...</option>
              {schedules.map((schedule) => (
                <option key={schedule.id} value={schedule.id}>
                  {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)} · {schedule.modalityName}
                </option>
              ))}
            </Select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Socio *</span>
            <RemoteCombobox
              value={form.studentId}
              onValueChange={(value) => setForm((current) => ({ ...current, studentId: value }))}
              remoteKey={`fitness-members:${slug}`}
              fetchPage={async (search, page) => {
                const result = await apiService.get<FitnessMemberList>(
                  `/api/admin/${slug}/fitness/members?isActive=true&search=${encodeURIComponent(search)}&page=${page}&pageSize=20`,
                )
                return {
                  items: result.items.map((member) => ({
                    value: member.studentId,
                    label: member.fullName,
                    description: member.memberNumber ? `Socio ${member.memberNumber}` : undefined,
                  })),
                  page: result.page,
                  totalPages: result.totalPages,
                }
              }}
              placeholder="Seleccionar socio..."
              searchPlaceholder="Buscar socio..."
            />
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={saving} onClick={save}>Agregar</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={assignTarget !== null}
        onClose={() => { if (!assignSaving) setAssignTarget(null) }}
        title="Asignar socio desde la espera"
        description={assignTarget ? `${assignTarget.studentName} · ${assignTarget.scheduleLabel}` : ''}
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300">
            La asignación vuelve a validar cupo, plan y membresía. Si no hay lugar, el sistema rechazará la operación
            y la entrada seguirá en espera.
          </p>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Membresía *</span>
            <Select value={assignMembershipId} onChange={(event) => setAssignMembershipId(event.target.value)}>
              <option value="">Seleccionar...</option>
              {assignMemberships.map((membership) => (
                <option key={membership.id} value={membership.id}>
                  {membership.planName} · {membership.coverageSummary}
                </option>
              ))}
            </Select>
            {assignTarget && assignMemberships.length === 0 && !assignMembershipsQuery.isLoading && (
              <p className="mt-1 text-xs text-rose-500">
                El socio no tiene una membresía activa que cubra este horario.
              </p>
            )}
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={assignSaving} onClick={() => setAssignTarget(null)}>Cancelar</Button>
            <Button size="sm" loading={assignSaving} disabled={!assignMembershipId} onClick={confirmAssign}>
              Asignar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
