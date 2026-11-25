import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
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
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Badge } from '@/components/ui/badge'
import { FitnessPageHeader } from '../components/page-header'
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
  suspensionDiscountStatusLabel,
  suspensionDiscountStatusVariant,
  suspensionPeriods,
  todayIsoDate,
} from '@/lib/fitness'
import type {
  FitnessMembership,
  FitnessMembershipDiscount,
  FitnessMembershipList,
  FitnessModality,
  FitnessSchedule,
} from '@/types/fitness'
import {
  ArrowLeft,
  Ban,
  History,
  PauseCircle,
  Pencil,
  Percent,
  PlayCircle,
  Plus,
  Receipt,
  RefreshCw,
  Trash2,
  UserRound,
} from 'lucide-react'

interface PlanOption {
  id: string
  name: string
  description?: string | null
  monthlyPrice: number
  currency: string
  modalities: { modalityName: string; weeklyFrequency: number | null; isUnlimitedPass: boolean }[]
}

interface FitnessSettings {
  planChangeBillingPolicy: 'FullCharge' | 'Prorated' | 'Percentage'
  planChangePercentage: number | null
  allowPlanChangePolicyOverride: boolean
  maxSuspensionDays: number | null
  suspensionGeneratesCharges: boolean
}

interface AssignmentForm {
  modalityId: string
  coverageId: string
  scheduleId: string
  assignmentId: string
  mode: 'assign' | 'change'
  reason: string
}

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

export function FitnessMembershipDetailPage() {
  const { companySlug, membershipId } = useParams<{ companySlug: string; membershipId: string }>()
  const slug = companySlug ?? ''
  const id = membershipId ?? ''
  const toast = useToast()
  const canChangePlan = usePermission('fitness-membership-changes')
  const canViewSettings = usePermission('fitness-settings')
  const canViewCharges = usePermission('fitness-charges')

  const [changeOpen, setChangeOpen] = useState(false)
  const [newPlanId, setNewPlanId] = useState('')
  const [effectiveDate, setEffectiveDate] = useState(todayIsoDate())
  const [changeReason, setChangeReason] = useState('')
  const [billingPercentage, setBillingPercentage] = useState('')
  const [unifyIds, setUnifyIds] = useState<string[]>([])
  const [changeSaving, setChangeSaving] = useState(false)
  const [changeError, setChangeError] = useState('')

  const [suspendOpen, setSuspendOpen] = useState(false)
  const [suspendStart, setSuspendStart] = useState(todayIsoDate())
  const [suspendEnd, setSuspendEnd] = useState(addDaysIso(30))
  const [suspendReason, setSuspendReason] = useState('')
  const [suspendDiscounts, setSuspendDiscounts] = useState<Record<string, string>>({})
  const [suspendSaving, setSuspendSaving] = useState(false)
  const [suspendError, setSuspendError] = useState('')

  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelDate, setCancelDate] = useState(todayIsoDate())
  const [cancelReason, setCancelReason] = useState('')
  const [cancelSaving, setCancelSaving] = useState(false)
  const [cancelError, setCancelError] = useState('')

  const [discountOpen, setDiscountOpen] = useState(false)
  const [editingDiscount, setEditingDiscount] = useState<FitnessMembershipDiscount | null>(null)
  const [discountPercentage, setDiscountPercentage] = useState('')
  const [discountStart, setDiscountStart] = useState(todayIsoDate())
  const [discountEnd, setDiscountEnd] = useState('')
  const [discountReason, setDiscountReason] = useState('')
  const [discountSaving, setDiscountSaving] = useState(false)
  const [discountError, setDiscountError] = useState('')

  const [assignmentOpen, setAssignmentOpen] = useState(false)
  const [assignmentForm, setAssignmentForm] = useState<AssignmentForm>({
    modalityId: '',
    coverageId: '',
    scheduleId: '',
    assignmentId: '',
    mode: 'assign',
    reason: '',
  })
  const [assignmentSaving, setAssignmentSaving] = useState(false)
  const [assignmentError, setAssignmentError] = useState('')
  const [releaseTarget, setReleaseTarget] = useState<{ assignmentId: string; label: string } | null>(null)
  const [releasing, setReleasing] = useState(false)

  const detailQuery = useQuery({
    queryKey: ['fitness-membership-detail', slug, id],
    queryFn: () => apiService.get<FitnessMembership>(`/api/admin/${slug}/fitness/memberships/${id}`),
    enabled: !!slug && !!id,
  })

  const plansQuery = useQuery({
    queryKey: ['fitness-membership-detail-plans', slug],
    queryFn: () => apiService.get<PlanOption[]>(`/api/admin/${slug}/fitness/plans?isActive=true`),
    enabled: !!slug && changeOpen,
  })

  const studentMembershipsQuery = useQuery({
    queryKey: ['fitness-membership-detail-student-memberships', slug, detailQuery.data?.studentId],
    queryFn: () => apiService.get<FitnessMembershipList>(
      `/api/admin/${slug}/fitness/memberships?studentId=${detailQuery.data!.studentId}&page=1&pageSize=100`,
    ),
    enabled: !!slug && !!detailQuery.data?.studentId && changeOpen,
  })

  const schedulesQuery = useQuery({
    queryKey: ['fitness-membership-detail-schedules', slug],
    queryFn: () => apiService.get<FitnessSchedule[]>(`/api/admin/${slug}/fitness/schedules?isActive=true`),
    enabled: !!slug && assignmentOpen,
  })

  const modalitiesQuery = useQuery({
    queryKey: ['fitness-membership-detail-modalities', slug],
    queryFn: () => apiService.get<FitnessModality[]>(`/api/admin/${slug}/fitness/modalities`),
    enabled: !!slug,
  })

  const settingsQuery = useQuery({
    queryKey: ['fitness-membership-detail-settings', slug],
    queryFn: () => apiService.get<FitnessSettings>(`/api/fitness/${slug}/settings`),
    enabled: !!slug && canViewSettings,
  })

  const discountsQuery = useQuery({
    queryKey: ['fitness-membership-discounts', slug, id],
    queryFn: () => apiService.get<FitnessMembershipDiscount[]>(
      `/api/admin/${slug}/fitness/memberships/${id}/discounts`,
    ),
    enabled: !!slug && !!id,
  })

  const detail = detailQuery.data
  const plans = plansQuery.data ?? []
  const modalities = modalitiesQuery.data ?? []
  const selectedPlan = plans.find((plan) => plan.id === newPlanId)

  const activeOtherMemberships = useMemo(() => {
    if (!detail) return []
    return (studentMembershipsQuery.data?.items ?? []).filter((item) =>
      item.id !== detail.id && ['Active', 'Suspended'].includes(item.status))
  }, [detail, studentMembershipsQuery.data])

  const assignmentSchedules = (schedulesQuery.data ?? [])
    .filter((schedule) => schedule.modalityId === assignmentForm.modalityId)

  const suspendPeriodInfo = suspensionPeriods(suspendStart, suspendEnd)
  const manualSuspensionDiscounts = settingsQuery.data?.suspensionGeneratesCharges === false

  const selectedUnifyMemberships = activeOtherMemberships.filter((membership) => unifyIds.includes(membership.id))
  const previousPrice = (detail?.contractedPrice ?? 0) +
    selectedUnifyMemberships.reduce((sum, membership) => sum + membership.contractedPrice, 0)
  const newPrice = selectedPlan?.monthlyPrice ?? 0
  const priceDifference = newPrice - previousPrice
  const manualPercentage = billingPercentage.trim() === '' ? null : Number(billingPercentage)
  const calculatedAdjustment = manualPercentage == null || Number.isNaN(manualPercentage)
    ? 0
    : priceDifference * manualPercentage / 100

  async function refresh() {
    await detailQuery.refetch()
  }

  async function saveChangePlan() {
    if (!detail || !newPlanId || !changeReason.trim()) {
      setChangeError('Elegí el nuevo plan e indicá el motivo.')
      return
    }
    if (manualPercentage == null || Number.isNaN(manualPercentage) ||
        manualPercentage < 0 || manualPercentage > 100) {
      setChangeError('Ingresá un porcentaje manual entre 0 y 100.')
      return
    }
    setChangeSaving(true)
    setChangeError('')
    try {
      await apiService.post(`/api/admin/${slug}/fitness/memberships/${detail.id}/change-plan`, {
        newPlanId,
        effectiveDate,
        reason: changeReason.trim(),
        billingPolicy: 'Percentage',
        billingPercentage: manualPercentage,
        unifyMembershipIds: unifyIds,
        assignments: [],
      })
      toast('Cambio de plan registrado.')
      setChangeOpen(false)
      await refresh()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo cambiar el plan.'
      setChangeError(message)
      toast(message, 'error')
    } finally {
      setChangeSaving(false)
    }
  }

  async function saveSuspension() {
    if (!detail || !suspendReason.trim()) {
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
          reason: suspendReason.trim(),
        })
      }
    }

    setSuspendSaving(true)
    setSuspendError('')
    try {
      await apiService.post(`/api/admin/${slug}/fitness/memberships/${detail.id}/suspend`, {
        startDate: suspendStart,
        endDate: suspendEnd,
        reason: suspendReason.trim(),
        discounts,
      })
      toast('Suspensión registrada.')
      setSuspendOpen(false)
      await refresh()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo suspender la membresía.'
      setSuspendError(message)
      toast(message, 'error')
    } finally {
      setSuspendSaving(false)
    }
  }

  async function saveCancellation() {
    if (!detail || !cancelReason.trim()) {
      setCancelError('El motivo es obligatorio.')
      return
    }
    setCancelSaving(true)
    setCancelError('')
    try {
      await apiService.post(`/api/admin/${slug}/fitness/memberships/${detail.id}/cancellation-requests`, {
        requestedDate: cancelDate,
        reason: cancelReason.trim(),
      })
      toast('Solicitud de cancelación registrada.')
      setCancelOpen(false)
      await refresh()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo solicitar la cancelación.'
      setCancelError(message)
      toast(message, 'error')
    } finally {
      setCancelSaving(false)
    }
  }

  function openDiscount(discount?: FitnessMembershipDiscount) {
    setEditingDiscount(discount ?? null)
    setDiscountPercentage(discount ? String(discount.percentage) : '')
    setDiscountStart(discount?.startDate ?? todayIsoDate())
    setDiscountEnd(discount?.endDate ?? '')
    setDiscountReason(discount?.reason ?? '')
    setDiscountError('')
    setDiscountOpen(true)
  }

  async function saveDiscount() {
    if (!detail) return
    const percentage = Number(discountPercentage)
    if (discountPercentage.trim() === '' || Number.isNaN(percentage) || percentage < 0 || percentage > 100) {
      setDiscountError('Ingresá un porcentaje entre 0 y 100.')
      return
    }
    if (!discountStart) {
      setDiscountError('Elegí la fecha de inicio.')
      return
    }
    if (discountEnd && discountEnd < discountStart) {
      setDiscountError('La fecha de fin no puede ser anterior al inicio.')
      return
    }

    setDiscountSaving(true)
    setDiscountError('')
    try {
      const payload = {
        percentage,
        startDate: discountStart,
        endDate: discountEnd || null,
        reason: discountReason.trim() || null,
      }
      if (editingDiscount) {
        await apiService.put(
          `/api/admin/${slug}/fitness/memberships/${detail.id}/discounts/${editingDiscount.id}`,
          payload,
        )
        toast('Descuento actualizado.')
      } else {
        await apiService.post(
          `/api/admin/${slug}/fitness/memberships/${detail.id}/discounts`,
          payload,
        )
        toast('Descuento configurado.')
      }
      setDiscountOpen(false)
      setEditingDiscount(null)
      await discountsQuery.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar el descuento.'
      setDiscountError(message)
      toast(message, 'error')
    } finally {
      setDiscountSaving(false)
    }
  }

  async function endDiscount(discount: FitnessMembershipDiscount) {
    try {
      await apiService.post(
        `/api/admin/${slug}/fitness/memberships/${detail?.id}/discounts/${discount.id}/end`,
        { endDate: todayIsoDate(), reason: 'Finalización administrativa.' },
      )
      toast('Descuento finalizado.')
      await discountsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo finalizar el descuento.', 'error')
    }
  }

  async function resolveCancellation(requestId: string, approve: boolean) {
    if (!detail) return
    try {
      await apiService.post(
        `/api/admin/${slug}/fitness/memberships/${detail.id}/cancellation-requests/${requestId}/resolve`,
        { approve },
      )
      toast(approve ? 'Cancelación aprobada.' : 'Cancelación rechazada.')
      await refresh()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo resolver la solicitud.', 'error')
    }
  }

  async function endSuspension(suspensionId: string) {
    if (!detail) return
    try {
      await apiService.post(`/api/admin/${slug}/fitness/memberships/${detail.id}/suspensions/${suspensionId}/end`)
      toast('Suspensión finalizada.')
      await refresh()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo finalizar la suspensión.', 'error')
    }
  }

  function openAssignment(coverageId: string, modalityId: string) {
    setAssignmentForm({
      modalityId,
      coverageId,
      scheduleId: '',
      assignmentId: '',
      mode: 'assign',
      reason: '',
    })
    setAssignmentError('')
    setAssignmentOpen(true)
  }

  function openChangeAssignment(assignmentId: string, coverageId: string, modalityId: string) {
    setAssignmentForm({
      modalityId,
      coverageId,
      scheduleId: '',
      assignmentId,
      mode: 'change',
      reason: '',
    })
    setAssignmentError('')
    setAssignmentOpen(true)
  }

  async function saveAssignment() {
    if (!detail || !assignmentForm.scheduleId) {
      setAssignmentError('Elegí un horario.')
      return
    }
    setAssignmentSaving(true)
    setAssignmentError('')
    try {
      if (assignmentForm.mode === 'change') {
        await apiService.put(
          `/api/admin/${slug}/fitness/memberships/${detail.id}/schedules/${assignmentForm.assignmentId}`,
          { newScheduleId: assignmentForm.scheduleId, reason: assignmentForm.reason.trim() || 'Cambio administrativo.' },
        )
        toast('Horario cambiado.')
      } else {
        await apiService.post(`/api/admin/${slug}/fitness/memberships/${detail.id}/schedules`, {
          modalityId: assignmentForm.modalityId,
          scheduleId: assignmentForm.scheduleId,
        })
        toast('Horario asignado.')
      }
      setAssignmentOpen(false)
      await refresh()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar el horario.'
      setAssignmentError(message)
      toast(message, 'error')
    } finally {
      setAssignmentSaving(false)
    }
  }

  async function confirmRelease() {
    if (!detail || !releaseTarget) return
    setReleasing(true)
    try {
      await apiService.del(
        `/api/admin/${slug}/fitness/memberships/${detail.id}/schedules/${releaseTarget.assignmentId}?reason=${encodeURIComponent('Liberación administrativa.')}`,
      )
      toast('Horario liberado.')
      setReleaseTarget(null)
      await refresh()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo liberar el horario.', 'error')
    } finally {
      setReleasing(false)
    }
  }

  function modalityName(modalityId: string) {
    return modalities.find((modality) => modality.id === modalityId)?.name ?? 'Modalidad'
  }

  if (detailQuery.isLoading) return <div className="flex justify-center py-20"><Spinner /></div>
  if (detailQuery.isError || !detail) {
    return (
      <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
        No se pudo cargar la membresía.
      </Card>
    )
  }

  const canOperate = ['Active', 'Suspended'].includes(detail.status)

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
        title={detail.planName}
        description={`${detail.studentName}${detail.memberNumber ? ` · Socio ${detail.memberNumber}` : ''} · ${detail.coverages.filter((item) => item.status === 'Active').length} cobertura(s) · ${detail.schedules.filter((item) => item.status === 'Active').length} horario(s)`}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={membershipStatusVariant(detail.status)}>{membershipStatusLabel(detail.status)}</Badge>
          <span className="text-lg font-black text-slate-900 dark:text-white">{money(detail.contractedPrice, detail.currency)}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {localDateLabel(detail.startDate)} → {detail.endDate ? localDateLabel(detail.endDate) : 'sin fin'}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/fitness/${slug}/members/${detail.memberId}`}>
            <Button size="sm" variant="outline">
              <UserRound className="h-4 w-4" />
              Ver socio
            </Button>
          </Link>
          {canViewCharges && (
            <Link to={`/fitness/${slug}/charges`}>
              <Button size="sm" variant="outline">
                <Receipt className="h-4 w-4" />
                Cuotas
              </Button>
            </Link>
          )}
          {canChangePlan && canOperate && (
            <Button size="sm" variant="outline" onClick={() => {
              setNewPlanId('')
              setEffectiveDate(todayIsoDate())
              setChangeReason('')
              setBillingPercentage('')
              setUnifyIds([])
              setChangeError('')
              setChangeOpen(true)
            }}>
              <RefreshCw className="h-4 w-4" /> Cambiar plan
            </Button>
          )}
          {canOperate && (
            <Button size="sm" variant="outline" onClick={() => {
              setSuspendStart(todayIsoDate())
              setSuspendEnd(addDaysIso(30))
              setSuspendReason('')
              setSuspendDiscounts({})
              setSuspendError('')
              setSuspendOpen(true)
            }}>
              <PauseCircle className="h-4 w-4" /> Suspender
            </Button>
          )}
          {!['Cancelled', 'Expired', 'Converted', 'Unified'].includes(detail.status) && (
            <Button size="sm" variant="outline" onClick={() => {
              setCancelDate(todayIsoDate())
              setCancelReason('')
              setCancelError('')
              setCancelOpen(true)
            }}>
              <Ban className="h-4 w-4" /> Cancelar
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Coberturas</h2>
            <div className="space-y-3">
              {detail.coverages.map((coverage) => (
                <div key={coverage.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{coverage.modalityName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {coverage.isUnlimitedPass
                          ? 'Pase libre'
                          : `${coverage.weeklyFrequency ?? 0} día(s) · ${coverage.assignedDistinctDays}/${coverage.weeklyFrequency ?? 0} asignados`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {coverage.isPendingAssignment && <Badge variant="warning">Pendiente de horario</Badge>}
                      {!coverage.isUnlimitedPass && coverage.status === 'Active' && detail.status === 'Active' && (
                        <Button size="sm" variant="ghost" onClick={() => openAssignment(coverage.id, coverage.modalityId)}>
                          <Plus className="h-4 w-4" /> Asignar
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
                            <Button size="sm" variant="ghost" onClick={() => openChangeAssignment(schedule.id, coverage.id, coverage.modalityId)}>
                              Cambiar
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setReleaseTarget({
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
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {detail.suspensions.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Suspensiones</h2>
              <div className="space-y-2">
                {detail.suspensions.map((suspension) => (
                  <div key={suspension.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {localDateLabel(suspension.startDate)} → {localDateLabel(suspension.endDate)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{suspension.reason}</p>
                      {suspension.discounts.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {suspension.discounts.map((discount) => (
                            <div key={discount.id} className="flex flex-wrap items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
                              <span>
                                Descuento {periodLabel(discount.periodYear, discount.periodMonth)}:{' '}
                                {money(discount.appliedAmount ?? discount.amount, discount.currency)}
                              </span>
                              <Badge variant={suspensionDiscountStatusVariant(discount.status)}>
                                {suspensionDiscountStatusLabel(discount.status)}
                              </Badge>
                              {discount.reason && <span>· {discount.reason}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {suspension.isActive && (
                      <Button size="sm" variant="outline" onClick={() => endSuspension(suspension.id)}>
                        <PlayCircle className="h-4 w-4" /> Finalizar
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {detail.cancellationRequests.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Cancelaciones</h2>
              <div className="space-y-2">
                {detail.cancellationRequests.map((request) => (
                  <div key={request.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant={cancellationStatusVariant(request.status)}>{cancellationStatusLabel(request.status)}</Badge>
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
                        <Button size="sm" variant="outline" onClick={() => resolveCancellation(request.id, false)}>Rechazar</Button>
                        <Button size="sm" variant="danger" onClick={() => resolveCancellation(request.id, true)}>Aprobar</Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {detail.changes.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Cambios de plan</h2>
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
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <UserRound className="h-4 w-4" /> Socio
            </h2>
            <p className="font-semibold text-slate-900 dark:text-white">{detail.studentName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {detail.memberNumber ? `Socio ${detail.memberNumber}` : 'Sin número'}
            </p>
            {detail.notes && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{detail.notes}</p>}
          </Card>

          <Card className="p-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Percent className="h-4 w-4" /> Descuentos
              </h2>
              <Button size="sm" variant="outline" onClick={() => openDiscount()}>
                <Plus className="h-4 w-4" /> Configurar
              </Button>
            </div>
            {discountsQuery.isLoading ? (
              <div className="flex justify-center py-4"><Spinner /></div>
            ) : (discountsQuery.data ?? []).length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Sin descuentos configurados.</p>
            ) : (
              <div className="space-y-2">
                {(discountsQuery.data ?? []).map((discount) => (
                  <div key={discount.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {discount.percentage}% · {discount.isActive ? 'Activo' : 'Finalizado'}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {localDateLabel(discount.startDate)}
                          {discount.endDate ? ` → ${localDateLabel(discount.endDate)}` : ' · sin fin'}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openDiscount(discount)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {discount.isActive && (
                          <Button size="sm" variant="outline" onClick={() => endDiscount(discount)}>
                            Finalizar
                          </Button>
                        )}
                      </div>
                    </div>
                    {discount.reason && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{discount.reason}</p>}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <History className="h-4 w-4" /> Historial
            </h2>
            {detail.history.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Sin movimientos registrados.</p>
            ) : (
              <div className="space-y-3">
                {detail.history.slice(0, 25).map((item) => (
                  <div key={item.id} className="border-l-2 border-slate-200 pl-3 dark:border-slate-700">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{auditTypeLabel(item.eventType)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {dateTimeLabel(item.occurredAtUtc)} · {item.actorName || 'Sistema'}
                    </p>
                    {item.reason && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.reason}</p>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <Modal
        open={changeOpen}
        onClose={() => { if (!changeSaving) setChangeOpen(false) }}
        title="Cambiar plan"
        description="Compará el plan actual con el nuevo. Los horarios compatibles se conservan."
        className="sm:max-w-2xl"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Plan actual</p>
              <p className="font-semibold text-slate-900 dark:text-white">{detail.planName}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{money(detail.contractedPrice, detail.currency)}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {detail.coverages.map((coverage) => coverage.modalityName).join(' + ')}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Plan nuevo</p>
              <p className="font-semibold text-slate-900 dark:text-white">{selectedPlan?.name || 'Sin seleccionar'}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {selectedPlan ? money(selectedPlan.monthlyPrice, selectedPlan.currency) : '-'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {selectedPlan?.modalities.map((modality) => modality.modalityName).join(' + ') || 'Elegí un plan'}
              </p>
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nuevo plan *</span>
            <Select value={newPlanId} onChange={(event) => setNewPlanId(event.target.value)}>
              <option value="">Seleccionar...</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>{plan.name} · {money(plan.monthlyPrice, plan.currency)}</option>
              ))}
            </Select>
          </label>

          {selectedPlan && (
            <div className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700">
              <p className="mb-1 font-semibold text-slate-600 dark:text-slate-300">Comparación de modalidades</p>
              <p className="text-slate-500 dark:text-slate-400">
                Se mantienen:{' '}
                {detail.coverages
                  .filter((coverage) => coverage.status === 'Active' &&
                    selectedPlan.modalities.some((modality) => modality.modalityName === coverage.modalityName))
                  .map((coverage) => coverage.modalityName)
                  .join(', ') || 'ninguna'}
              </p>
              <p className="text-emerald-600 dark:text-emerald-400">
                Nuevas:{' '}
                {selectedPlan.modalities
                  .filter((modality) => !detail.coverages.some((coverage) => coverage.modalityName === modality.modalityName))
                  .map((modality) => modality.modalityName)
                  .join(', ') || 'ninguna'}
              </p>
              <p className="text-rose-600 dark:text-rose-400">
                Dejan de estar cubiertas:{' '}
                {detail.coverages
                  .filter((coverage) => coverage.status === 'Active' &&
                    !selectedPlan.modalities.some((modality) => modality.modalityName === coverage.modalityName))
                  .map((coverage) => coverage.modalityName)
                  .join(', ') || 'ninguna'}
              </p>
            </div>
          )}

          <div>
            <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha efectiva *</p>
            <DatePicker value={effectiveDate} onChange={setEffectiveDate} max={todayIsoDate()} />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              El cambio se aplica de inmediato en esta etapa.
            </p>
          </div>

          {activeOtherMemberships.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/20">
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Unificar membresías</p>
              <p className="mb-2 text-xs text-amber-700 dark:text-amber-300">
                Seleccioná las membresías de origen que se convertirán en este plan.
              </p>
              {activeOtherMemberships.map((membership) => (
                <label key={membership.id} className="flex items-center gap-2 text-sm text-amber-900 dark:text-amber-200">
                  <input
                    type="checkbox"
                    checked={unifyIds.includes(membership.id)}
                    onChange={(event) => setUnifyIds((current) => event.target.checked
                      ? [...current, membership.id]
                      : current.filter((item) => item !== membership.id))}
                  />
                  {membership.planName} · {membership.coverageSummary}
                </label>
              ))}
            </div>
          )}

          {selectedPlan && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900 dark:bg-emerald-950/20">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Decisión económica
              </p>
              <div className="mt-2 grid gap-1 text-sm text-slate-700 dark:text-slate-200">
                <p>Precio anterior: <strong>{money(previousPrice, detail.currency)}</strong></p>
                <p>Precio nuevo: <strong>{money(newPrice, selectedPlan.currency)}</strong></p>
                <p>
                  Diferencia: <strong className={priceDifference < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                    {money(priceDifference, selectedPlan.currency)}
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
                  value={billingPercentage}
                  onChange={(event) => setBillingPercentage(event.target.value)}
                  placeholder="Ej. 40"
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Se aplica sobre la diferencia. 0 significa no cobrar diferencia.
                </p>
              </label>
              <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                Ajuste calculado: {money(calculatedAdjustment, selectedPlan.currency)}
              </p>
              {priceDifference < 0 && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  La diferencia es negativa. No se generan créditos ni devoluciones; cualquier reducción se aplica
                  sólo hasta el saldo pendiente de la obligación.
                </p>
              )}
            </div>
          )}

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea value={changeReason} onChange={(event) => setChangeReason(event.target.value)} rows={2} />
          </label>
          {changeError && <p className="text-xs text-red-500">{changeError}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={changeSaving} onClick={() => setChangeOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={changeSaving} onClick={saveChangePlan}>Confirmar cambio</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={suspendOpen}
        onClose={() => { if (!suspendSaving) setSuspendOpen(false) }}
        title="Suspender membresía"
        description="La suspensión conserva horarios y cupos."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Inicio *</p>
              <DatePicker value={suspendStart} onChange={setSuspendStart} min={todayIsoDate()} />
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fin *</p>
              <DatePicker value={suspendEnd} onChange={setSuspendEnd} min={suspendStart || todayIsoDate()} />
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea value={suspendReason} onChange={(event) => setSuspendReason(event.target.value)} rows={2} />
          </label>
          {settingsQuery.data && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Duración máxima: {settingsQuery.data.maxSuspensionDays ?? 'sin límite'} día(s).
              {settingsQuery.data.suspensionGeneratesCharges
                ? ' La configuración indica que la suspensión continúa generando cuotas.'
                : ' La configuración indica que la suspensión no genera cuotas.'}
            </p>
          )}

          {manualSuspensionDiscounts && suspendPeriodInfo.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/20">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Descuento manual por período
              </p>
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                El importe es decidido por el administrador. No se calcula automáticamente por días.
              </p>
              <div className="mt-3 space-y-2">
                {suspendPeriodInfo.map((period) => (
                  <div key={period.key} className="rounded-lg bg-white/70 p-2.5 dark:bg-slate-900/40">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold capitalize text-slate-800 dark:text-slate-100">
                        {periodLabel(period.year, period.month)}
                      </p>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {period.days} día(s) de suspensión
                      </span>
                    </div>
                    {period.isFullMonth ? (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Mes completo: se aplica la configuración institucional, sin descuento manual.
                      </p>
                    ) : (
                      <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
                        <label className="block">
                          <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                            Descuento manual
                          </span>
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            value={suspendDiscounts[period.key] ?? ''}
                            onChange={(event) => setSuspendDiscounts((current) => ({
                              ...current,
                              [period.key]: event.target.value,
                            }))}
                            placeholder="0.00"
                          />
                        </label>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Cuota: {money(detail.contractedPrice, detail.currency)} · Resultante estimado:{' '}
                          <strong className="text-slate-800 dark:text-slate-100">
                            {money(Math.max(detail.contractedPrice - Number(suspendDiscounts[period.key] || 0), 0), detail.currency)}
                          </strong>
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {suspendError && <p className="text-xs text-red-500">{suspendError}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={suspendSaving} onClick={() => setSuspendOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={suspendSaving} onClick={saveSuspension}>Suspender</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={discountOpen}
        onClose={() => { if (!discountSaving) setDiscountOpen(false) }}
        title={editingDiscount ? 'Editar descuento individual' : 'Configurar descuento individual'}
        description="El descuento se aplica a las cuotas futuras generadas dentro de su vigencia."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Porcentaje *</span>
            <Input
              type="number"
              min={0}
              max={100}
              step="0.01"
              value={discountPercentage}
              onChange={(event) => setDiscountPercentage(event.target.value)}
              placeholder="Ej. 20"
            />
          </label>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Inicio *</p>
              <DatePicker value={discountStart} onChange={setDiscountStart} min={todayIsoDate()} />
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fin</p>
              <DatePicker
                value={discountEnd}
                onChange={setDiscountEnd}
                min={discountStart || todayIsoDate()}
                placeholder="Sin fecha de fin"
              />
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo</span>
            <Textarea value={discountReason} onChange={(event) => setDiscountReason(event.target.value)} rows={2} />
          </label>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Si existe un descuento familiar mayor, el sistema aplicará automáticamente el mayor beneficio.
            Individual y familiar nunca se acumulan.
          </p>
          {discountError && <p className="text-xs text-red-500">{discountError}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={discountSaving} onClick={() => setDiscountOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={discountSaving} onClick={saveDiscount}>
              {editingDiscount ? 'Guardar cambios' : 'Configurar descuento'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={cancelOpen}
        onClose={() => { if (!cancelSaving) setCancelOpen(false) }}
        title="Solicitar cancelación"
        description="La cancelación requiere aprobación y conserva el historial."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha solicitada *</p>
            <DatePicker value={cancelDate} onChange={setCancelDate} min={todayIsoDate()} />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Si se aprueba, la fecha efectiva será esta fecha de solicitud.
            </p>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} rows={2} />
          </label>
          {cancelError && <p className="text-xs text-red-500">{cancelError}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={cancelSaving} onClick={() => setCancelOpen(false)}>Cancelar</Button>
            <Button size="sm" variant="danger" loading={cancelSaving} onClick={saveCancellation}>Solicitar</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={assignmentOpen}
        onClose={() => { if (!assignmentSaving) setAssignmentOpen(false) }}
        title={assignmentForm.mode === 'change' ? 'Cambiar horario' : 'Asignar horario'}
        description={assignmentForm.modalityId ? modalityName(assignmentForm.modalityId) : ''}
        className="sm:max-w-lg"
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
            <Button variant="outline" size="sm" disabled={assignmentSaving} onClick={() => setAssignmentOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={assignmentSaving} onClick={saveAssignment}>Guardar</Button>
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
