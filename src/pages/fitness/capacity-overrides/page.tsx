import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import { dateTimeLabel, dayLabel, scheduleTimeLabel } from '@/lib/fitness'
import type {
  FitnessCapacityOverride,
  FitnessMemberList,
  FitnessMembershipList,
  FitnessSchedule,
} from '@/types/fitness'
import { Plus, RotateCcw, ShieldCheck, Users } from 'lucide-react'

interface OverrideForm {
  scheduleId: string
  studentId: string
  membershipId: string
  authorizedSeats: string
  reason: string
}

const EMPTY_FORM: OverrideForm = {
  scheduleId: '',
  studentId: '',
  membershipId: '',
  authorizedSeats: '1',
  reason: '',
}

export function FitnessCapacityOverridesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [scheduleFilter, setScheduleFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<OverrideForm>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const schedulesQuery = useQuery({
    queryKey: ['fitness-override-schedules', slug],
    queryFn: () => apiService.get<FitnessSchedule[]>(`/api/admin/${slug}/fitness/schedules?isActive=true`),
    enabled: !!slug,
  })

  const memberMembershipsQuery = useQuery({
    queryKey: ['fitness-override-member-memberships', slug, form.studentId],
    queryFn: () => apiService.get<FitnessMembershipList>(
      `/api/admin/${slug}/fitness/memberships?studentId=${form.studentId}&page=1&pageSize=50`,
    ),
    enabled: !!slug && !!form.studentId && formOpen,
  })

  const overridesQuery = useQuery({
    queryKey: ['fitness-capacity-overrides', slug, scheduleFilter],
    queryFn: () => {
      const params = new URLSearchParams()
      if (scheduleFilter) params.set('scheduleId', scheduleFilter)
      return apiService.get<FitnessCapacityOverride[]>(
        `/api/admin/${slug}/fitness/capacity-overrides?${params}`,
      )
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const schedules = schedulesQuery.data ?? []
  const overrides = overridesQuery.data ?? []
  const memberMemberships = memberMembershipsQuery.data?.items ?? []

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
    if (!form.studentId) {
      toast('Elegí un socio.', 'error')
      return
    }
    if (!form.reason.trim()) {
      toast('El motivo es obligatorio.', 'error')
      return
    }
    if (!form.authorizedSeats || Number(form.authorizedSeats) < 1) {
      toast('Los lugares autorizados deben ser mayores a 0.', 'error')
      return
    }

    setSaving(true)
    try {
      await apiService.post(`/api/admin/${slug}/fitness/capacity-overrides`, {
        scheduleId: form.scheduleId,
        studentId: form.studentId,
        membershipId: form.membershipId || null,
        authorizedSeats: Number(form.authorizedSeats),
        reason: form.reason.trim(),
      })
      toast('Sobrecupo autorizado.')
      setFormOpen(false)
      setForm(EMPTY_FORM)
      await overridesQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo autorizar el sobrecupo.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const activeOverrides = overrides.filter((override) => override.isActive).length

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Sobrecupos"
        description="Autorizaciones administrativas para admitir socios por encima del cupo de un turno."
        actions={
          <Button className="h-10 bg-blue-600 text-white hover:bg-blue-500" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Autorizar sobrecupo
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <FitnessKpiCard icon={<ShieldCheck className="h-5 w-5" />} tone="violet" value={overrides.length} label="Total de autorizaciones" />
        <FitnessKpiCard icon={<ShieldCheck className="h-5 w-5" />} tone="green" value={activeOverrides} label="Activas" />
        <FitnessKpiCard icon={<Users className="h-5 w-5" />} tone="amber" value={overrides.reduce((sum, override) => sum + override.authorizedSeats, 0)} label="Lugares autorizados" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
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
          <Button variant="outline" className="h-11 shrink-0" onClick={() => setScheduleFilter('')}>
            <RotateCcw className="h-4 w-4" />
            Limpiar
          </Button>
        </div>
      </Card>

      <Card className="border-amber-200 bg-amber-50/60 p-4 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            La institución debe tener habilitada la opción de sobrecupos en Configuración Fitness.
            La ocupación se calcula desde membresías y asignaciones reales.
          </p>
        </div>
      </Card>

      {overridesQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : overridesQuery.isError ? (
        <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          No se pudieron cargar los sobrecupos.
        </Card>
      ) : overrides.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ShieldCheck className="h-10 w-10 text-slate-400" />}
            title={scheduleFilter ? 'No hay sobrecupos para este horario' : 'Todavía no hay sobrecupos autorizados'}
            description="Autorizá un sobrecupo cuando necesites admitir un socio adicional."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3 font-semibold">Socio</th>
                  <th className="px-3 py-3 font-semibold">Horario</th>
                  <th className="px-3 py-3 text-center font-semibold">Cupo original</th>
                  <th className="px-3 py-3 text-center font-semibold">Lugares</th>
                  <th className="px-3 py-3 font-semibold">Autorizó</th>
                  <th className="px-3 py-3 font-semibold">Motivo</th>
                  <th className="px-3 py-3 text-center font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {overrides.map((override) => (
                  <tr key={override.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{override.studentName}</p>
                      {override.membershipId ? (
                        <Link
                          to={`/fitness/${slug}/memberships/${override.membershipId}`}
                          className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                        >
                          Ver membresía
                        </Link>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400">Sin membresía vinculada</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">{override.scheduleLabel}</td>
                    <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">
                      {override.capacityAtAuthorization == null ? 'Sin límite' : override.capacityAtAuthorization}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant="warning">{override.authorizedSeats} lugar(es)</Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-slate-700 dark:text-slate-200">{override.authorizedByName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{dateTimeLabel(override.authorizedAtUtc)}</p>
                    </td>
                    <td className="max-w-[240px] px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300">{override.reason}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant={override.isActive ? 'success' : 'default'}>
                        {override.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {overrides.map((override) => (
              <div key={override.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white">{override.studentName}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{override.scheduleLabel}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Cupo original: {override.capacityAtAuthorization == null ? 'Sin límite' : override.capacityAtAuthorization}
                    </p>
                    {override.membershipId && (
                      <Link
                        to={`/fitness/${slug}/memberships/${override.membershipId}`}
                        className="mt-1 inline-block text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        Ver membresía
                      </Link>
                    )}
                  </div>
                  <Badge variant="warning">{override.authorizedSeats} lugar(es)</Badge>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{override.reason}</p>
                <p className="text-xs text-slate-400">
                  {override.authorizedByName} · {dateTimeLabel(override.authorizedAtUtc)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => { if (!saving) setFormOpen(false) }}
        title="Autorizar sobrecupo"
        description="El socio podrá exceder el cupo del turno según la cantidad de lugares autorizados."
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
              onValueChange={(value) => setForm((current) => ({ ...current, studentId: value, membershipId: '' }))}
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

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Membresía</span>
            <Select
              value={form.membershipId}
              onChange={(event) => setForm((current) => ({ ...current, membershipId: event.target.value }))}
              disabled={!form.studentId}
            >
              <option value="">Sin membresía específica</option>
              {memberMemberships.map((membership) => (
                <option key={membership.id} value={membership.id}>
                  {membership.planName} · {membership.coverageSummary}
                </option>
              ))}
            </Select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Lugares autorizados *</span>
            <Input
              type="number"
              min={1}
              max={100}
              value={form.authorizedSeats}
              onChange={(event) => setForm((current) => ({ ...current, authorizedSeats: event.target.value }))}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea
              value={form.reason}
              onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}
              rows={2}
              placeholder="Ej. Autorización excepcional de la dirección"
            />
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={saving} onClick={save}>Autorizar</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
