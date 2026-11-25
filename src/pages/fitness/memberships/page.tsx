import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { usePermission } from '@/hooks/usePermission'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import { DatePicker } from '@/components/ui/date-picker'
import {
  auditTypeLabel,
  billingPolicyLabel,
  cancellationStatusLabel,
  cancellationStatusVariant,
  dateTimeLabel,
  dayLabel,
  localDateLabel,
  membershipStatusLabel,
  membershipStatusVariant,
  periodLabel,
  scheduleTimeLabel,
  suspensionPeriods,
  todayIsoDate,
} from '@/lib/fitness'
import type {
  FitnessMembership,
  FitnessMembershipAudit,
  FitnessMembershipList,
  FitnessMembershipSummary,
  FitnessModality,
  FitnessSchedule,
} from '@/types/fitness'
import {
  Ban,
  CreditCard,
  ExternalLink,
  Eye,
  History,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react'

interface PlanOption {
  id: string
  name: string
  monthlyPrice: number
  currency: string
  isActive: boolean
  modalities: { modalityName: string; weeklyFrequency: number | null; isUnlimitedPass: boolean }[]
}

interface FitnessSettingsSummary {
  maxSuspensionDays: number | null
  suspensionGeneratesCharges: boolean
}

interface ChangeForm {
  newPlanId: string
  effectiveDate: string
  reason: string
  billingPercentage: string
  unifyIds: string[]
}

interface SuspendForm {
  startDate: string
  endDate: string
  reason: string
}

interface CancellationForm {
  requestedDate: string
  reason: string
}

interface AssignmentForm {
  coverageId: string
  modalityId: string
  scheduleId: string
  reason: string
  assignmentId: string
  mode: 'assign' | 'change'
}

const EMPTY_CHANGE: ChangeForm = { newPlanId: '', effectiveDate: todayIsoDate(), reason: '', billingPercentage: '', unifyIds: [] }
const EMPTY_SUSPEND: SuspendForm = { startDate: todayIsoDate(), endDate: todayIsoDate(), reason: '' }
const EMPTY_CANCELLATION: CancellationForm = { requestedDate: todayIsoDate(), reason: '' }
const EMPTY_ASSIGNMENT: AssignmentForm = { coverageId: '', modalityId: '', scheduleId: '', reason: '', assignmentId: '', mode: 'assign' }

function money(amount: number, currency?: string) {
  try {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: currency || 'ARS', maximumFractionDigits: 0 }).format(amount)
  } catch {
    return `$${amount.toLocaleString('es-AR')}`
  }
}

function addDaysIso(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function AuditLine({ item }: { item: FitnessMembershipAudit }) {
  return (
    <div className="border-l-2 border-slate-200 pl-3 dark:border-slate-700">
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{auditTypeLabel(item.eventType)}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {dateTimeLabel(item.occurredAtUtc)} · {item.actorName || 'Sistema'}
      </p>
      {item.reason && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.reason}</p>}
    </div>
  )
}

export function FitnessMembershipsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const [searchParams] = useSearchParams()
  const toast = useToast()
  const canChangePlan = usePermission('fitness-membership-changes')
  const canViewSettings = usePermission('fitness-settings')

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') ?? '')
  const [planFilter, setPlanFilter] = useState('')
  const [modalityFilter, setModalityFilter] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 25

  const [detailTarget, setDetailTarget] = useState<FitnessMembershipSummary | null>(null)
  const [detail, setDetail] = useState<FitnessMembership | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const [changeTarget, setChangeTarget] = useState<FitnessMembership | null>(null)
  const [changeForm, setChangeForm] = useState<ChangeForm>(EMPTY_CHANGE)
  const [changeSaving, setChangeSaving] = useState(false)
  const [changeError, setChangeError] = useState('')

  const [suspendTarget, setSuspendTarget] = useState<FitnessMembership | null>(null)
  const [suspendForm, setSuspendForm] = useState<SuspendForm>(EMPTY_SUSPEND)
  const [suspendDiscounts, setSuspendDiscounts] = useState<Record<string, string>>({})
  const [suspendSaving, setSuspendSaving] = useState(false)
  const [suspendError, setSuspendError] = useState('')

  const [cancelTarget, setCancelTarget] = useState<FitnessMembership | null>(null)
  const [cancelForm, setCancelForm] = useState<CancellationForm>(EMPTY_CANCELLATION)
  const [cancelSaving, setCancelSaving] = useState(false)
  const [cancelError, setCancelError] = useState('')

  const [assignmentTarget, setAssignmentTarget] = useState<FitnessMembership | null>(null)
  const [assignmentForm, setAssignmentForm] = useState<AssignmentForm>(EMPTY_ASSIGNMENT)
  const [assignmentSaving, setAssignmentSaving] = useState(false)
  const [assignmentError, setAssignmentError] = useState('')
  const [releaseTarget, setReleaseTarget] = useState<{ membershipId: string; assignmentId: string; label: string } | null>(null)
  const [releasing, setReleasing] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => { setSearch(searchInput); setPage(1) }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const membershipsQuery = useQuery({
    queryKey: ['fitness-memberships', slug, search, statusFilter, planFilter, modalityFilter, page],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      if (planFilter) params.set('planId', planFilter)
      if (modalityFilter) params.set('modalityId', modalityFilter)
      return apiService.get<FitnessMembershipList>(`/api/admin/${slug}/fitness/memberships?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const plansQuery = useQuery({
    queryKey: ['fitness-membership-plans', slug],
    queryFn: () => apiService.get<PlanOption[]>(`/api/admin/${slug}/fitness/plans?isActive=true`),
    enabled: !!slug,
  })

  const modalitiesQuery = useQuery({
    queryKey: ['fitness-membership-modalities', slug],
    queryFn: () => apiService.get<FitnessModality[]>(`/api/admin/${slug}/fitness/modalities`),
    enabled: !!slug,
  })

  const settingsQuery = useQuery({
    queryKey: ['fitness-membership-settings-summary', slug],
    queryFn: () => apiService.get<FitnessSettingsSummary>(`/api/fitness/${slug}/settings`),
    enabled: !!slug && canViewSettings,
  })

  const schedulesQuery = useQuery({
    queryKey: ['fitness-membership-schedules', slug],
    queryFn: () => apiService.get<FitnessSchedule[]>(`/api/admin/${slug}/fitness/schedules?isActive=true`),
    enabled: !!slug && !!assignmentTarget,
  })

  const studentMembershipsQuery = useQuery({
    queryKey: ['fitness-student-memberships-for-change', slug, changeTarget?.studentId],
    queryFn: () => apiService.get<FitnessMembershipList>(
      `/api/admin/${slug}/fitness/memberships?studentId=${changeTarget!.studentId}&page=1&pageSize=100`,
    ),
    enabled: !!slug && !!changeTarget,
  })

  const memberships = membershipsQuery.data?.items ?? []
  const plans = plansQuery.data ?? []
  const modalities = modalitiesQuery.data ?? []
  const suspendPeriodInfo = suspensionPeriods(suspendForm.startDate, suspendForm.endDate)
  const manualSuspensionDiscounts = settingsQuery.data?.suspensionGeneratesCharges === false
  const hasFilters = !!search || !!statusFilter || !!planFilter || !!modalityFilter

  async function loadDetail(target: FitnessMembershipSummary) {
    setDetailTarget(target)
    setDetail(null)
    setDetailLoading(true)
    try {
      const data = await apiService.get<FitnessMembership>(`/api/admin/${slug}/fitness/memberships/${target.id}`)
      setDetail(data)
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cargar la membresía.', 'error')
      setDetailTarget(null)
    } finally {
      setDetailLoading(false)
    }
  }

  async function refreshDetail(membershipId: string) {
    const data = await apiService.get<FitnessMembership>(`/api/admin/${slug}/fitness/memberships/${membershipId}`)
    setDetail(data)
    await membershipsQuery.refetch()
  }

  function openChangePlan(membership: FitnessMembership) {
    setChangeTarget(membership)
    setChangeForm({ ...EMPTY_CHANGE, effectiveDate: todayIsoDate() })
    setChangeError('')
  }

  function openSuspend(membership: FitnessMembership) {
    setSuspendTarget(membership)
    setSuspendForm({ startDate: todayIsoDate(), endDate: addDaysIso(30), reason: '' })
    setSuspendDiscounts({})
    setSuspendError('')
  }

  function openCancellation(membership: FitnessMembership) {
    setCancelTarget(membership)
    setCancelForm({ requestedDate: todayIsoDate(), reason: '' })
    setCancelError('')
  }

  function openAssignment(membership: FitnessMembership, coverageId: string, modalityId: string) {
    setAssignmentTarget(membership)
    setAssignmentForm({ ...EMPTY_ASSIGNMENT, coverageId, modalityId })
    setAssignmentError('')
  }

  function openChangeAssignment(membership: FitnessMembership, assignmentId: string, coverageId: string, modalityId: string) {
    setAssignmentTarget(membership)
    setAssignmentForm({
      ...EMPTY_ASSIGNMENT,
      coverageId,
      modalityId,
      assignmentId,
      mode: 'change',
    })
    setAssignmentError('')
  }

  async function saveChangePlan() {
    if (!changeTarget || !changeForm.newPlanId || !changeForm.reason.trim()) {
      setChangeError('Elegí el nuevo plan e indicá el motivo.')
      return
    }
    const percentage = changeForm.billingPercentage.trim() === ''
      ? null
      : Number(changeForm.billingPercentage)
    if (percentage == null || Number.isNaN(percentage) || percentage < 0 || percentage > 100) {
      setChangeError('Ingresá un porcentaje manual entre 0 y 100.')
      return
    }
    setChangeSaving(true)
    setChangeError('')
    try {
      await apiService.post(`/api/admin/${slug}/fitness/memberships/${changeTarget.id}/change-plan`, {
        newPlanId: changeForm.newPlanId,
        effectiveDate: changeForm.effectiveDate,
        reason: changeForm.reason.trim(),
        billingPolicy: 'Percentage',
        billingPercentage: percentage,
        unifyMembershipIds: changeForm.unifyIds,
        assignments: [],
      })
      toast('Cambio de plan registrado.')
      setChangeTarget(null)
      await membershipsQuery.refetch()
      if (detailTarget?.id === changeTarget.id) {
        await refreshDetail(changeTarget.id)
      }
    } catch (error) {
      const message = getApiError(error) || 'No se pudo cambiar el plan.'
      setChangeError(message)
      toast(message, 'error')
    } finally {
      setChangeSaving(false)
    }
  }

  async function saveSuspension() {
    if (!suspendTarget || !suspendForm.reason.trim()) {
      setSuspendError('El motivo es obligatorio.')
      return
    }

    const discounts: { periodYear: number; periodMonth: number; amount: number; reason: string }[] = []
    if (manualSuspensionDiscounts) {
      for (const period of suspendPeriodInfo.filter((item) => !item.isFullMonth)) {
        const raw = suspendDiscounts[period.key]
        const amount = raw == null || raw.trim() === '' ? 0 : Number(raw)
        if (Number.isNaN(amount) || amount < 0) {
          setSuspendError(`El descuento de ${periodLabel(period.year, period.month)} no es válido.`)
          return
        }
        discounts.push({
          periodYear: period.year,
          periodMonth: period.month,
          amount,
          reason: suspendForm.reason.trim(),
        })
      }
    }

    setSuspendSaving(true)
    setSuspendError('')
    try {
      await apiService.post(`/api/admin/${slug}/fitness/memberships/${suspendTarget.id}/suspend`, {
        startDate: suspendForm.startDate,
        endDate: suspendForm.endDate,
        reason: suspendForm.reason.trim(),
        discounts,
      })
      toast('Suspensión registrada.')
      setSuspendTarget(null)
      await membershipsQuery.refetch()
      if (detailTarget?.id === suspendTarget.id) await refreshDetail(suspendTarget.id)
    } catch (error) {
      const message = getApiError(error) || 'No se pudo suspender la membresía.'
      setSuspendError(message)
      toast(message, 'error')
    } finally {
      setSuspendSaving(false)
    }
  }

  async function saveCancellation() {
    if (!cancelTarget || !cancelForm.reason.trim()) {
      setCancelError('El motivo es obligatorio.')
      return
    }
    setCancelSaving(true)
    setCancelError('')
    try {
      await apiService.post(`/api/admin/${slug}/fitness/memberships/${cancelTarget.id}/cancellation-requests`, {
        requestedDate: cancelForm.requestedDate,
        reason: cancelForm.reason.trim(),
      })
      toast('Solicitud de cancelación registrada.')
      setCancelTarget(null)
      await membershipsQuery.refetch()
      if (detailTarget?.id === cancelTarget.id) await refreshDetail(cancelTarget.id)
    } catch (error) {
      const message = getApiError(error) || 'No se pudo solicitar la cancelación.'
      setCancelError(message)
      toast(message, 'error')
    } finally {
      setCancelSaving(false)
    }
  }

  async function resolveCancellation(membershipId: string, requestId: string, approve: boolean) {
    try {
      await apiService.post(
        `/api/admin/${slug}/fitness/memberships/${membershipId}/cancellation-requests/${requestId}/resolve`,
        { approve },
      )
      toast(approve ? 'Cancelación aprobada.' : 'Cancelación rechazada.')
      await refreshDetail(membershipId)
    } catch (error) {
      toast(getApiError(error) || 'No se pudo resolver la solicitud.', 'error')
    }
  }

  async function endSuspension(membershipId: string, suspensionId: string) {
    try {
      await apiService.post(`/api/admin/${slug}/fitness/memberships/${membershipId}/suspensions/${suspensionId}/end`)
      toast('Suspensión finalizada.')
      await refreshDetail(membershipId)
    } catch (error) {
      toast(getApiError(error) || 'No se pudo finalizar la suspensión.', 'error')
    }
  }

  async function saveAssignment() {
    if (!assignmentTarget || !assignmentForm.scheduleId) {
      setAssignmentError('Elegí un horario.')
      return
    }
    setAssignmentSaving(true)
    setAssignmentError('')
    try {
      if (assignmentForm.mode === 'change' && assignmentForm.assignmentId) {
        await apiService.put(
          `/api/admin/${slug}/fitness/memberships/${assignmentTarget.id}/schedules/${assignmentForm.assignmentId}`,
          { newScheduleId: assignmentForm.scheduleId, reason: assignmentForm.reason.trim() || 'Cambio administrativo.' },
        )
        toast('Horario cambiado.')
      } else {
        await apiService.post(`/api/admin/${slug}/fitness/memberships/${assignmentTarget.id}/schedules`, {
          modalityId: assignmentForm.modalityId,
          scheduleId: assignmentForm.scheduleId,
        })
        toast('Horario asignado.')
      }
      setAssignmentTarget(null)
      await refreshDetail(assignmentTarget.id)
    } catch (error) {
      const message = getApiError(error) || 'No se pudo asignar el horario.'
      setAssignmentError(message)
      toast(message, 'error')
    } finally {
      setAssignmentSaving(false)
    }
  }

  async function confirmRelease() {
    if (!releaseTarget) return
    setReleasing(true)
    try {
      await apiService.del(
        `/api/admin/${slug}/fitness/memberships/${releaseTarget.membershipId}/schedules/${releaseTarget.assignmentId}?reason=${encodeURIComponent('Liberación administrativa.')}`,
      )
      toast('Horario liberado.')
      setReleaseTarget(null)
      await refreshDetail(releaseTarget.membershipId)
    } catch (error) {
      toast(getApiError(error) || 'No se pudo liberar el horario.', 'error')
    } finally {
      setReleasing(false)
    }
  }

  const assignmentSchedules = useMemo(() => {
    if (!assignmentTarget || !assignmentForm.modalityId) return []
    return (schedulesQuery.data ?? []).filter((schedule) => schedule.modalityId === assignmentForm.modalityId)
  }, [assignmentTarget, assignmentForm.modalityId, schedulesQuery.data])

  const activeMembershipsForStudent = useMemo(() => {
    if (!changeTarget) return []
    return (studentMembershipsQuery.data?.items ?? []).filter((item) =>
      item.id !== changeTarget.id &&
      ['Active', 'Suspended'].includes(item.status))
  }, [changeTarget, studentMembershipsQuery.data])

  const selectedChangePlan = plans.find((plan) => plan.id === changeForm.newPlanId)
  const selectedUnifyMemberships = activeMembershipsForStudent.filter((membership) =>
    changeForm.unifyIds.includes(membership.id))
  const previousChangePrice = (changeTarget?.contractedPrice ?? 0) +
    selectedUnifyMemberships.reduce((sum, membership) => sum + membership.contractedPrice, 0)
  const newChangePrice = selectedChangePlan?.monthlyPrice ?? 0
  const changePriceDifference = newChangePrice - previousChangePrice
  const changePercentageValue = changeForm.billingPercentage.trim() === ''
    ? null
    : Number(changeForm.billingPercentage)
  const changeAdjustment = changePercentageValue == null || Number.isNaN(changePercentageValue)
    ? 0
    : changePriceDifference * changePercentageValue / 100

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Membresías"
        description="Contrataciones vigentes e históricas, coberturas, horarios, suspensiones y cancelaciones."
        actions={
          <Link to={`/fitness/${slug}/memberships/new`}>
            <Button className="h-10 bg-blue-600 text-white hover:bg-blue-500">
              <Plus className="h-4 w-4" />
              Nueva membresía
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <FitnessKpiCard icon={<CreditCard className="h-5 w-5" />} tone="violet" value={membershipsQuery.data?.totalCount ?? 0} label="Total de membresías" />
        <FitnessKpiCard icon={<CreditCard className="h-5 w-5" />} tone="green" value={membershipsQuery.data?.activeCount ?? 0} label="Activas" />
        <FitnessKpiCard icon={<CreditCard className="h-5 w-5" />} tone="blue" value={memberships.length} label="Listadas en esta página" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Buscar por socio o plan..." className="pl-10" />
          </div>
          <div className="sm:w-48">
            <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="Active">Activas</option>
              <option value="Suspended">Suspendidas</option>
              <option value="CancellationRequested">Cancelación solicitada</option>
              <option value="Cancelled">Canceladas</option>
              <option value="Expired">Vencidas</option>
              <option value="Converted">Convertidas</option>
              <option value="Unified">Unificadas</option>
            </Select>
          </div>
          <div className="sm:w-44">
            <Select value={planFilter} onChange={(event) => { setPlanFilter(event.target.value); setPage(1) }}>
              <option value="">Todos los planes</option>
              {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
            </Select>
          </div>
          <div className="sm:w-44">
            <Select value={modalityFilter} onChange={(event) => { setModalityFilter(event.target.value); setPage(1) }}>
              <option value="">Todas las modalidades</option>
              {modalities.map((modality) => <option key={modality.id} value={modality.id}>{modality.name}</option>)}
            </Select>
          </div>
          <Button variant="outline" className="h-11 shrink-0" onClick={() => { setSearchInput(''); setSearch(''); setStatusFilter(''); setPlanFilter(''); setModalityFilter(''); setPage(1) }}>
            <RotateCcw className="h-4 w-4" /> Limpiar
          </Button>
        </div>
      </Card>

      {membershipsQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : membershipsQuery.isError ? (
        <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          No se pudieron cargar las membresías.
        </Card>
      ) : memberships.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CreditCard className="h-10 w-10 text-slate-400" />}
            title={hasFilters ? 'No hay membresías que coincidan' : 'Todavía no hay membresías'}
            description="Contratá un plan para un socio existente desde Nueva membresía."
            action={!hasFilters ? {
              label: 'Nueva membresía',
              onClick: () => { window.location.href = `/fitness/${slug}/memberships/new` },
            } : undefined}
            actionClassName="bg-blue-600 text-white hover:bg-blue-500"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3 font-semibold">Socio</th>
                  <th className="px-3 py-3 font-semibold">Plan</th>
                  <th className="px-3 py-3 font-semibold">Vigencia</th>
                  <th className="px-3 py-3 font-semibold">Coberturas</th>
                  <th className="px-3 py-3 text-center font-semibold">Estado</th>
                  <th className="px-3 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {memberships.map((membership) => (
                  <tr key={membership.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{membership.studentName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {membership.memberNumber ? `Socio ${membership.memberNumber}` : 'Sin número'}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{membership.planName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{money(membership.contractedPrice, membership.currency)}</p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      <p>{localDateLabel(membership.startDate)}</p>
                      <p>{membership.endDate ? `Hasta ${localDateLabel(membership.endDate)}` : 'Sin fin definido'}</p>
                    </td>
                    <td className="max-w-[240px] px-3 py-2.5">
                      <p className="text-xs text-slate-600 dark:text-slate-300">{membership.coverageSummary}</p>
                      {membership.pendingCoveragesCount > 0 && (
                        <Badge variant="warning" className="mt-1">{membership.pendingCoveragesCount} pendiente(s)</Badge>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={membershipStatusVariant(membership.status)}>{membershipStatusLabel(membership.status)}</Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Link to={`/fitness/${slug}/memberships/${membership.id}`}>
                          <Button variant="ghost" size="sm" title="Abrir ficha"><ExternalLink className="h-4 w-4" /></Button>
                        </Link>
                        <Button variant="ghost" size="sm" onClick={() => loadDetail(membership)} title="Vista rápida"><Eye className="h-4 w-4" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {memberships.map((membership) => (
              <div key={membership.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white">{membership.studentName}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{membership.planName} · {money(membership.contractedPrice, membership.currency)}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{membership.coverageSummary}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant={membershipStatusVariant(membership.status)}>{membershipStatusLabel(membership.status)}</Badge>
                      {membership.pendingCoveragesCount > 0 && <Badge variant="warning">{membership.pendingCoveragesCount} pendiente(s)</Badge>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Link to={`/fitness/${slug}/memberships/${membership.id}`}>
                      <Button variant="ghost" size="sm"><ExternalLink className="h-4 w-4" /></Button>
                    </Link>
                    <Button variant="ghost" size="sm" onClick={() => loadDetail(membership)}><Eye className="h-4 w-4" /></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {memberships.length > 0 && (
        <Pagination
          page={page}
          pageSize={pageSize}
          totalCount={membershipsQuery.data?.totalCount ?? 0}
          onPageChange={setPage}
          showPageNumbers
        />
      )}

      <Modal
        open={detailTarget !== null}
        onClose={() => { setDetailTarget(null); setDetail(null) }}
        title={detail?.planName || detailTarget?.planName || 'Detalle de membresía'}
        description={detail ? `${detail.studentName}${detail.memberNumber ? ` · Socio ${detail.memberNumber}` : ''}` : ''}
        className="sm:max-w-3xl"
      >
        <div className="max-h-[75vh] space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {detailLoading || !detail ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Badge variant={membershipStatusVariant(detail.status)}>{membershipStatusLabel(detail.status)}</Badge>
                  <p className="mt-2 text-lg font-black text-slate-900 dark:text-white">
                    {money(detail.contractedPrice, detail.currency)} <span className="text-sm font-medium text-slate-400">/ mes</span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {localDateLabel(detail.startDate)} → {detail.endDate ? localDateLabel(detail.endDate) : 'sin fin'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {canChangePlan && ['Active', 'Suspended'].includes(detail.status) && (
                    <Button size="sm" variant="outline" onClick={() => openChangePlan(detail)}>
                      <RefreshCw className="h-4 w-4" /> Cambiar plan
                    </Button>
                  )}
                  {['Active', 'Suspended'].includes(detail.status) && (
                    <Button size="sm" variant="outline" onClick={() => openSuspend(detail)}>
                      <PauseCircle className="h-4 w-4" /> Suspender
                    </Button>
                  )}
                  {!['Cancelled', 'Expired', 'Converted', 'Unified'].includes(detail.status) && (
                    <Button size="sm" variant="outline" onClick={() => openCancellation(detail)}>
                      <Ban className="h-4 w-4" /> Cancelar
                    </Button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Coberturas</h3>
                {detail.coverages.map((coverage) => (
                  <div key={coverage.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{coverage.modalityName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {coverage.isUnlimitedPass ? 'Pase libre' : `${coverage.weeklyFrequency ?? 0} día(s) · ${coverage.assignedDistinctDays}/${coverage.weeklyFrequency ?? 0} asignados`}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {coverage.isPendingAssignment && <Badge variant="warning">Pendiente</Badge>}
                        {!coverage.isUnlimitedPass && coverage.status === 'Active' && detail.status === 'Active' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openAssignment(detail, coverage.id, coverage.modalityId)}
                          >
                            <Plus className="h-4 w-4" /> Horario
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {coverage.schedules.map((schedule) => (
                        <div key={schedule.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {dayLabel(schedule.dayOfWeek)} · {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
                            {schedule.instructorName ? ` · ${schedule.instructorName}` : ''}
                          </span>
                          {detail.status === 'Active' && (
                            <span className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openChangeAssignment(detail, schedule.id, coverage.id, coverage.modalityId)}
                              >
                                Cambiar
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setReleaseTarget({
                                  membershipId: detail.id,
                                  assignmentId: schedule.id,
                                  label: `${coverage.modalityName} · ${dayLabel(schedule.dayOfWeek)} ${scheduleTimeLabel(schedule.startTime, schedule.endTime)}`,
                                })}
                              >
                                <Trash2 className="h-4 w-4 text-rose-600" />
                              </Button>
                            </span>
                          )}
                        </div>
                      ))}
                      {coverage.status === 'Active' && !coverage.isUnlimitedPass && coverage.schedules.length === 0 && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">Sin horarios asignados.</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {detail.suspensions.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Suspensiones</h3>
                  <div className="space-y-2">
                    {detail.suspensions.map((suspension) => (
                      <div key={suspension.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                        <div>
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {localDateLabel(suspension.startDate)} → {localDateLabel(suspension.endDate)}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{suspension.reason}</p>
                          {suspension.discounts.map((discount) => (
                            <p key={discount.id} className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                              Descuento {periodLabel(discount.periodYear, discount.periodMonth)}:{' '}
                              {money(discount.appliedAmount ?? discount.amount, discount.currency)} · {discount.status}
                            </p>
                          ))}
                        </div>
                        {suspension.isActive && (
                          <Button size="sm" variant="outline" onClick={() => endSuspension(detail.id, suspension.id)}>
                            <PlayCircle className="h-4 w-4" /> Finalizar
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detail.cancellationRequests.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Solicitudes de cancelación</h3>
                  <div className="space-y-2">
                    {detail.cancellationRequests.map((request) => (
                      <div key={request.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant={cancellationStatusVariant(request.status)}>
                            {cancellationStatusLabel(request.status)}
                          </Badge>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Solicitada {localDateLabel(request.requestedDate)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{request.reason}</p>
                        {request.effectiveDate && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">Efectiva desde {localDateLabel(request.effectiveDate)}</p>
                        )}
                        {request.resolvedAtUtc && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Resuelta {dateTimeLabel(request.resolvedAtUtc)}
                          </p>
                        )}
                        {request.status === 'Pending' && (
                          <div className="mt-2 flex justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => resolveCancellation(detail.id, request.id, false)}>
                              Rechazar
                            </Button>
                            <Button size="sm" variant="danger" onClick={() => resolveCancellation(detail.id, request.id, true)}>
                              Aprobar
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detail.changes.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Cambios de plan</h3>
                  <div className="space-y-2">
                    {detail.changes.map((change) => (
                      <div key={change.id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
                        <p className="font-semibold text-slate-800 dark:text-slate-100">
                          {change.previousPlanName || 'Origen'} → {change.newPlanName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {dateTimeLabel(change.createdAtUtc)} ·{' '}
                          {change.financialAdjustmentIsManual && change.billingPercentage != null
                            ? `Ajuste manual: ${change.billingPercentage}% sobre la diferencia`
                            : billingPolicyLabel(change.billingPolicy)}
                        </p>
                        {change.reason && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{change.reason}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detail.history.length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <History className="h-4 w-4" /> Historial
                  </h3>
                  <div className="space-y-3">
                    {detail.history.slice(0, 30).map((item) => <AuditLine key={item.id} item={item} />)}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={changeTarget !== null}
        onClose={() => { if (!changeSaving) setChangeTarget(null) }}
        title="Cambiar plan"
        description="Los horarios compatibles se conservan. Las modalidades nuevas quedan pendientes hasta asignar horarios."
        className="sm:max-w-xl"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nuevo plan *</span>
            <Select value={changeForm.newPlanId} onChange={(event) => setChangeForm((current) => ({ ...current, newPlanId: event.target.value }))}>
              <option value="">Seleccionar...</option>
              {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name} · {money(plan.monthlyPrice, plan.currency)}</option>)}
            </Select>
          </label>

          <div>
            <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha efectiva *</p>
            <DatePicker value={changeForm.effectiveDate} onChange={(value) => setChangeForm((current) => ({ ...current, effectiveDate: value }))} max={todayIsoDate()} />
          </div>

          {activeMembershipsForStudent.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/20">
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Unificar membresías existentes</p>
              <p className="mb-2 text-xs text-amber-700 dark:text-amber-300">
                Si el nuevo plan incluye modalidades ya contratadas, seleccioná las membresías a unificar.
              </p>
              <div className="space-y-1.5">
                {activeMembershipsForStudent.map((membership) => (
                  <label key={membership.id} className="flex items-center gap-2 text-sm text-amber-900 dark:text-amber-200">
                    <input
                      type="checkbox"
                      checked={changeForm.unifyIds.includes(membership.id)}
                      onChange={(event) => setChangeForm((current) => ({
                        ...current,
                        unifyIds: event.target.checked
                          ? [...current.unifyIds, membership.id]
                          : current.unifyIds.filter((id) => id !== membership.id),
                      }))}
                    />
                    {membership.planName} · {membership.coverageSummary}
                  </label>
                ))}
              </div>
            </div>
          )}

          {selectedChangePlan && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900 dark:bg-emerald-950/20">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Decisión económica
              </p>
              <div className="mt-2 grid gap-1 text-sm text-slate-700 dark:text-slate-200">
                <p>Precio anterior: <strong>{money(previousChangePrice, changeTarget?.currency)}</strong></p>
                <p>Precio nuevo: <strong>{money(newChangePrice, selectedChangePlan.currency)}</strong></p>
                <p>
                  Diferencia: <strong className={changePriceDifference < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                    {money(changePriceDifference, selectedChangePlan.currency)}
                  </strong>
                </p>
              </div>
              <label className="mt-3 block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Porcentaje manual sobre la diferencia *
                </span>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={changeForm.billingPercentage}
                  onChange={(event) => setChangeForm((current) => ({ ...current, billingPercentage: event.target.value }))}
                  placeholder="Ej. 40"
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Se aplica sobre la diferencia. 0 significa no cobrar diferencia.
                </p>
              </label>
              <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                Ajuste calculado: {money(changeAdjustment, selectedChangePlan.currency)}
              </p>
              {changePriceDifference < 0 && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  No se generan créditos ni devoluciones automáticas.
                </p>
              )}
            </div>
          )}

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea value={changeForm.reason} onChange={(event) => setChangeForm((current) => ({ ...current, reason: event.target.value }))} rows={2} />
          </label>

          {changeError && <p className="text-xs text-red-500">{changeError}</p>}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={changeSaving} onClick={() => setChangeTarget(null)}>Cancelar</Button>
            <Button size="sm" loading={changeSaving} onClick={saveChangePlan}>Confirmar cambio</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={suspendTarget !== null}
        onClose={() => { if (!suspendSaving) setSuspendTarget(null) }}
        title="Suspender membresía"
        description="La suspensión conserva los cupos y horarios asignados."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Inicio *</p>
              <DatePicker value={suspendForm.startDate} onChange={(value) => setSuspendForm((current) => ({ ...current, startDate: value }))} min={todayIsoDate()} />
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fin *</p>
              <DatePicker value={suspendForm.endDate} onChange={(value) => setSuspendForm((current) => ({ ...current, endDate: value }))} min={suspendForm.startDate || todayIsoDate()} />
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea value={suspendForm.reason} onChange={(event) => setSuspendForm((current) => ({ ...current, reason: event.target.value }))} rows={2} />
          </label>

          {settingsQuery.data && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Duración máxima: {settingsQuery.data.maxSuspensionDays ?? 'sin límite'} día(s).
              {settingsQuery.data.suspensionGeneratesCharges
                ? ' La institución factura suspensiones.'
                : ' La institución no factura suspensiones.'}
            </p>
          )}

          {manualSuspensionDiscounts && suspendPeriodInfo.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/20">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Descuento manual por período
              </p>
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                No se calcula por días. Ingresá el importe que decida el administrador.
              </p>
              <div className="mt-3 space-y-2">
                {suspendPeriodInfo.map((period) => (
                  <div key={period.key} className="rounded-lg bg-white/70 p-2.5 dark:bg-slate-900/40">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold capitalize text-slate-800 dark:text-slate-100">
                        {periodLabel(period.year, period.month)}
                      </p>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{period.days} día(s)</span>
                    </div>
                    {period.isFullMonth ? (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Mes completo: se aplica la configuración institucional.
                      </p>
                    ) : (
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="mt-2"
                        value={suspendDiscounts[period.key] ?? ''}
                        onChange={(event) => setSuspendDiscounts((current) => ({
                          ...current,
                          [period.key]: event.target.value,
                        }))}
                        placeholder="0.00"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          {suspendError && <p className="text-xs text-red-500">{suspendError}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={suspendSaving} onClick={() => setSuspendTarget(null)}>Cancelar</Button>
            <Button size="sm" loading={suspendSaving} onClick={saveSuspension}>Suspender</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={cancelTarget !== null}
        onClose={() => { if (!cancelSaving) setCancelTarget(null) }}
        title="Solicitar cancelación"
        description="La cancelación requiere aprobación administrativa. No elimina historial ni pagos existentes."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha solicitada *</p>
            <DatePicker value={cancelForm.requestedDate} onChange={(value) => setCancelForm((current) => ({ ...current, requestedDate: value }))} min={todayIsoDate()} />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Si se aprueba, la fecha efectiva será esta fecha de solicitud.
            </p>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea value={cancelForm.reason} onChange={(event) => setCancelForm((current) => ({ ...current, reason: event.target.value }))} rows={2} />
          </label>
          {cancelError && <p className="text-xs text-red-500">{cancelError}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={cancelSaving} onClick={() => setCancelTarget(null)}>Cancelar</Button>
            <Button size="sm" variant="danger" loading={cancelSaving} onClick={saveCancellation}>Solicitar cancelación</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={assignmentTarget !== null}
        onClose={() => { if (!assignmentSaving) setAssignmentTarget(null) }}
        title={assignmentForm.mode === 'change' ? 'Cambiar horario' : 'Asignar horario'}
        description="Solo se muestran horarios activos de la modalidad correspondiente."
        className="sm:max-w-xl"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Horario *</span>
            <Select value={assignmentForm.scheduleId} onChange={(event) => setAssignmentForm((current) => ({ ...current, scheduleId: event.target.value }))}>
              <option value="">Seleccionar...</option>
              {assignmentSchedules.map((schedule) => (
                <option key={schedule.id} value={schedule.id}>
                  {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)} · {schedule.instructorName || 'Sin profesor'}
                </option>
              ))}
            </Select>
          </label>
          {assignmentForm.mode === 'change' && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo</span>
              <Input value={assignmentForm.reason} onChange={(event) => setAssignmentForm((current) => ({ ...current, reason: event.target.value }))} />
            </label>
          )}
          {assignmentError && <p className="text-xs text-red-500">{assignmentError}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={assignmentSaving} onClick={() => setAssignmentTarget(null)}>Cancelar</Button>
            <Button size="sm" loading={assignmentSaving} onClick={saveAssignment}>
              {assignmentForm.mode === 'change' ? 'Cambiar' : 'Asignar'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={releaseTarget !== null}
        onClose={() => { if (!releasing) setReleaseTarget(null) }}
        title="Liberar horario"
        message={releaseTarget ? `¿Querés liberar ${releaseTarget.label}? El cupo volverá a estar disponible.` : ''}
        confirmText="Liberar"
        loading={releasing}
        onConfirm={confirmRelease}
      />
    </div>
  )
}
