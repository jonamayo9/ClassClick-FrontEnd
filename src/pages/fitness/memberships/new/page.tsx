import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { FitnessPageHeader } from '../../components/page-header'
import { DatePicker } from '@/components/ui/date-picker'
import { dayLabel, localDateLabel, scheduleTimeLabel, todayIsoDate } from '@/lib/fitness'
import type {
  FitnessMember,
  FitnessMemberDetail,
  FitnessMemberList,
  FitnessSchedule,
  FitnessScheduleAvailability,
} from '@/types/fitness'
import { ArrowLeft, CalendarCheck, Check, CircleAlert, Search } from 'lucide-react'

interface PlanModality {
  id: string
  modalityId: string
  modalityName: string
  weeklyFrequency: number | null
  isUnlimitedPass: boolean
  allowSameDayMultipleSlots: boolean
  sortOrder: number
}

interface Plan {
  id: string
  name: string
  description?: string | null
  monthlyPrice: number
  currency: string
  isActive: boolean
  modalities: PlanModality[]
}

interface SelectedSchedules {
  [modalityId: string]: string[]
}

function money(amount: number, currency?: string) {
  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: currency || 'ARS',
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `$${amount.toLocaleString('es-AR')}`
  }
}

function ScheduleChoice({
  schedule,
  slug,
  selected,
  disabled,
  onToggle,
}: {
  schedule: FitnessSchedule
  slug: string
  selected: boolean
  disabled: boolean
  onToggle: () => void
}) {
  const availability = useQuery({
    queryKey: ['fitness-new-membership-availability', slug, schedule.id],
    queryFn: () => apiService.get<FitnessScheduleAvailability>(
      `/api/admin/${slug}/fitness/schedules/${schedule.id}/availability`,
    ),
    enabled: !!slug,
    staleTime: 15_000,
  })

  const data = availability.data
  const full = data?.isFull === true
  const unavailable = disabled || full

  return (
    <button
      type="button"
      disabled={unavailable}
      onClick={onToggle}
      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
        selected
          ? 'border-emerald-500/50 bg-emerald-500/[0.06] dark:bg-emerald-500/10'
          : 'border-slate-200 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800/60'
      }`}
    >
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
          {dayLabel(schedule.dayOfWeek)} · {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
        </span>
        <span className="block text-xs text-slate-500 dark:text-slate-400">
          {schedule.instructorName || 'Sin profesor'}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        {data?.capacity == null ? (
          <Badge variant="info">Sin límite</Badge>
        ) : full ? (
          <Badge variant="danger">Sin cupo</Badge>
        ) : (
          <Badge variant="success">{data?.available ?? 0} disponibles</Badge>
        )}
        {selected && <Check className="h-4 w-4 text-emerald-600" />}
      </span>
    </button>
  )
}

export function FitnessNewMembershipPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const [searchParams] = useSearchParams()
  const slug = companySlug ?? ''
  const preselectedMemberId = searchParams.get('memberId') ?? ''
  const navigate = useNavigate()
  const toast = useToast()

  const [step, setStep] = useState(1)
  const [memberSearch, setMemberSearch] = useState('')
  const [memberQuery, setMemberQuery] = useState('')
  const [member, setMember] = useState<FitnessMember | null>(null)
  const [planId, setPlanId] = useState('')
  const [startDate, setStartDate] = useState(todayIsoDate())
  const [selectedSchedules, setSelectedSchedules] = useState<SelectedSchedules>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setMemberQuery(memberSearch), 300)
    return () => window.clearTimeout(timer)
  }, [memberSearch])

  const membersQuery = useQuery({
    queryKey: ['fitness-new-membership-members', slug, memberQuery],
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', pageSize: '25', isActive: 'true' })
      if (memberQuery) params.set('search', memberQuery)
      return apiService.get<FitnessMemberList>(`/api/admin/${slug}/fitness/members?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const preselectedMemberQuery = useQuery({
    queryKey: ['fitness-new-membership-preselected-member', slug, preselectedMemberId],
    queryFn: () => apiService.get<FitnessMemberDetail>(
      `/api/admin/${slug}/fitness/members/${preselectedMemberId}`,
    ),
    enabled: !!slug && !!preselectedMemberId,
  })

  useEffect(() => {
    if (preselectedMemberQuery.data?.member && !member) {
      setMember(preselectedMemberQuery.data.member)
    }
  }, [preselectedMemberQuery.data, member])

  const plansQuery = useQuery({
    queryKey: ['fitness-new-membership-plans', slug],
    queryFn: () => apiService.get<Plan[]>(`/api/admin/${slug}/fitness/plans?isActive=true`),
    enabled: !!slug,
  })

  const schedulesQuery = useQuery({
    queryKey: ['fitness-new-membership-schedules', slug],
    queryFn: () => apiService.get<FitnessSchedule[]>(`/api/admin/${slug}/fitness/schedules?isActive=true`),
    enabled: !!slug,
  })

  const plans = plansQuery.data ?? []
  const selectedPlan = plans.find((plan) => plan.id === planId) ?? null
  const schedules = schedulesQuery.data ?? []
  const members = membersQuery.data?.items ?? []

  const selectedCount = useMemo(
    () => Object.values(selectedSchedules).reduce((sum, ids) => sum + ids.length, 0),
    [selectedSchedules],
  )

  function toggleSchedule(modalityId: string, frequency: number | null, schedule: FitnessSchedule) {
    if (!frequency) return
    setSelectedSchedules((current) => {
      const currentIds = current[modalityId] ?? []
      if (currentIds.includes(schedule.id)) {
        return { ...current, [modalityId]: currentIds.filter((id) => id !== schedule.id) }
      }
      if (currentIds.length >= frequency) {
        toast(`Esta modalidad admite hasta ${frequency} día(s) semanales.`, 'error')
        return current
      }
      const selectedDays = currentIds
        .map((id) => schedules.find((item) => item.id === id)?.dayOfWeek)
        .filter(Boolean)
      if (selectedDays.includes(schedule.dayOfWeek)) {
        toast('La frecuencia se cuenta por días distintos. Elegí otro día.', 'error')
        return current
      }
      return { ...current, [modalityId]: [...currentIds, schedule.id] }
    })
  }

  function assignmentsPayload() {
    if (!selectedPlan) return []
    return selectedPlan.modalities
      .filter((modality) => !modality.isUnlimitedPass)
      .map((modality) => ({
        modalityId: modality.modalityId,
        scheduleIds: selectedSchedules[modality.modalityId] ?? [],
      }))
  }

  async function create() {
    if (!member) {
      toast('Seleccioná un socio.', 'error')
      setStep(1)
      return
    }
    if (!selectedPlan) {
      toast('Seleccioná un plan.', 'error')
      setStep(2)
      return
    }
    if (!startDate) {
      toast('Elegí la fecha de inicio.', 'error')
      return
    }

    setSaving(true)
    try {
      await apiService.post(`/api/admin/${slug}/fitness/memberships`, {
        studentId: member.studentId,
        planId: selectedPlan.id,
        startDate,
        assignments: assignmentsPayload(),
      })
      toast('Membresía creada.')
      navigate(`/fitness/${slug}/memberships`)
    } catch (error) {
      toast(getApiError(error) || 'No se pudo crear la membresía.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const canContinue = step === 1 ? !!member : step === 2 ? !!selectedPlan : true

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <div>
        <Link to={`/fitness/${slug}/memberships`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Volver a membresías
          </Button>
        </Link>
      </div>

      <FitnessPageHeader
        title="Nueva membresía"
        description={`Seleccioná socio, plan, horarios compatibles y confirmá la contratación. Paso ${step} de 4 · ${selectedCount} horario(s) elegido(s).`}
      />

      <div className="grid grid-cols-4 gap-2">
        {['Socio', 'Plan', 'Horarios', 'Confirmar'].map((label, index) => {
          const number = index + 1
          const active = step === number
          const done = step > number
          return (
            <div
              key={label}
              className={`rounded-xl border px-3 py-2 text-center text-xs font-semibold ${
                active
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300'
                  : done
                    ? 'border-emerald-200 bg-emerald-50/50 text-emerald-600 dark:border-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-400'
                    : 'border-slate-200 text-slate-400 dark:border-slate-700 dark:text-slate-500'
              }`}
            >
              {number}. {label}
            </div>
          )
        })}
      </div>

      {step === 1 && (
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">Seleccionar socio</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Buscá por nombre, DNI, email o número de socio.</p>
            </div>
            <Link to={`/fitness/${slug}/members`}>
              <Button variant="outline" size="sm">Crear socio</Button>
            </Link>
          </div>
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="Buscar socio..." className="pl-9" />
          </div>
          {membersQuery.isLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : members.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
              No se encontraron socios activos.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {members.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMember(item)}
                  className={`rounded-xl border p-3 text-left transition ${
                    member?.id === item.id
                      ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/20'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <p className="font-semibold text-slate-900 dark:text-white">{item.fullName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.memberNumber ? `Socio ${item.memberNumber}` : 'Sin número'} · {item.dni || 'Sin DNI'}
                  </p>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      {step === 2 && (
        <Card className="p-5">
          <h2 className="font-bold text-slate-900 dark:text-white">Seleccionar plan</h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            El precio mostrado es el vigente a la fecha, no un cambio futuro programado.
          </p>
          {plansQuery.isLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : plans.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
              No hay planes activos. Creá uno desde el catálogo.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {plans.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => {
                    setPlanId(plan.id)
                    setSelectedSchedules({})
                  }}
                  className={`rounded-xl border p-4 text-left transition ${
                    planId === plan.id
                      ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/20'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{plan.name}</p>
                      {plan.description && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{plan.description}</p>}
                    </div>
                    <p className="shrink-0 font-black text-emerald-700 dark:text-emerald-400">
                      {money(plan.monthlyPrice, plan.currency)}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {plan.modalities.map((modality) => (
                      <Badge key={modality.id} variant={modality.isUnlimitedPass ? 'violet' : 'info'}>
                        {modality.modalityName} · {modality.isUnlimitedPass ? 'Libre' : `${modality.weeklyFrequency ?? 0} día(s)`}
                      </Badge>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      {step === 3 && selectedPlan && (
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-bold text-slate-900 dark:text-white">Asignar horarios</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Podés continuar sin completar horarios: la cobertura quedará pendiente de asignación.
            </p>
          </Card>

          {selectedPlan.modalities.map((modality) => {
            const modalitySchedules = schedules.filter((schedule) => schedule.modalityId === modality.modalityId)
            const chosen = selectedSchedules[modality.modalityId] ?? []

            return (
              <Card key={modality.id} className="p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{modality.modalityName}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {modality.isUnlimitedPass
                        ? 'Pase libre: no requiere horarios fijos.'
                        : `Elegí hasta ${modality.weeklyFrequency ?? 0} días distintos. Seleccionados: ${chosen.length}.`}
                    </p>
                  </div>
                  {!modality.isUnlimitedPass && chosen.length < (modality.weeklyFrequency ?? 0) && (
                    <Badge variant="warning">Pendiente</Badge>
                  )}
                </div>

                {modality.isUnlimitedPass ? (
                  <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-sm text-violet-700 dark:border-violet-900 dark:bg-violet-950/20 dark:text-violet-300">
                    Esta cobertura permite concurrir en horarios operativos habilitados sin turno fijo.
                  </div>
                ) : modalitySchedules.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
                    No hay horarios activos para esta modalidad. La cobertura quedará pendiente.
                  </p>
                ) : (
                  <div className="grid gap-2 lg:grid-cols-2">
                    {modalitySchedules.map((schedule) => (
                      <ScheduleChoice
                        key={schedule.id}
                        schedule={schedule}
                        slug={slug}
                        selected={chosen.includes(schedule.id)}
                        disabled={chosen.length >= (modality.weeklyFrequency ?? 0) && !chosen.includes(schedule.id)}
                        onToggle={() => toggleSchedule(modality.modalityId, modality.weeklyFrequency, schedule)}
                      />
                    ))}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {step === 4 && selectedPlan && member && (
        <Card className="p-5">
          <h2 className="mb-4 font-bold text-slate-900 dark:text-white">Confirmar contratación</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Socio</p>
              <p className="mt-1 font-semibold text-slate-900 dark:text-white">{member.fullName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{member.memberNumber ? `Socio ${member.memberNumber}` : member.dni || 'Sin documento'}</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Plan</p>
              <p className="mt-1 font-semibold text-slate-900 dark:text-white">{selectedPlan.name}</p>
              <p className="text-sm font-black text-emerald-700 dark:text-emerald-400">
                {money(selectedPlan.monthlyPrice, selectedPlan.currency)} / mes
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Coberturas y horarios</p>
            <div className="mt-2 space-y-3">
              {selectedPlan.modalities.map((modality) => {
                const ids = selectedSchedules[modality.modalityId] ?? []
                const chosen = schedules.filter((schedule) => ids.includes(schedule.id))
                return (
                  <div key={modality.id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{modality.modalityName}</p>
                      {modality.isUnlimitedPass ? (
                        <Badge variant="violet">Pase libre</Badge>
                      ) : chosen.length < (modality.weeklyFrequency ?? 0) ? (
                        <Badge variant="warning">Cobertura pendiente</Badge>
                      ) : (
                        <Badge variant="success">Completa</Badge>
                      )}
                    </div>
                    {chosen.length > 0 && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {chosen.map((schedule) => `${dayLabel(schedule.dayOfWeek)} ${scheduleTimeLabel(schedule.startTime, schedule.endTime)}`).join(' · ')}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="mt-4 max-w-xs">
            <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha de inicio</p>
            <DatePicker value={startDate} onChange={setStartDate} min={todayIsoDate()} />
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            Esta contratación no genera cuotas ni pagos en esta etapa. Solo crea la membresía y sus horarios.
          </div>
        </Card>
      )}

      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="sm" disabled={step === 1 || saving} onClick={() => setStep((value) => Math.max(1, value - 1))}>
          Anterior
        </Button>
        <div className="flex gap-2">
          {step < 4 ? (
            <Button size="sm" disabled={!canContinue} onClick={() => setStep((value) => Math.min(4, value + 1))}>
              <CalendarCheck className="h-4 w-4" />
              Continuar
            </Button>
          ) : (
            <Button size="sm" loading={saving} onClick={create}>
              <Check className="h-4 w-4" />
              Crear membresía
            </Button>
          )}
        </div>
      </div>

      {member && (
        <p className="text-center text-xs text-slate-400">
          {member.fullName} · {selectedPlan ? selectedPlan.name : 'Sin plan seleccionado'} · {selectedCount} horario(s)
        </p>
      )}
      {!member && <p className="text-center text-xs text-slate-400">Seleccioná un socio para comenzar.</p>}
      {startDate && <p className="text-center text-xs text-slate-400">Inicio previsto: {localDateLabel(startDate)}</p>}
    </div>
  )
}
