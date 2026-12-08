import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { DatePicker } from '@/components/ui/date-picker'
import { Switch } from '@/components/ui/switch'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Badge } from '@/components/ui/badge'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import { cn } from '@/lib/utils'
import { lateFeeFrequencyLabel, lateFeePolicyModeLabel } from '@/lib/fitness'
import type { FitnessLateFeeFrequency, FitnessLateFeePolicyMode } from '@/types/fitness'
import { Plus, Search, Pencil, Trash2, Power, RotateCcw, History, DollarSign, Ticket } from 'lucide-react'

interface Modality {
  id: string
  name: string
  isActive: boolean
  plansCount: number
}

interface PlanModality {
  id: string
  modalityId: string
  modalityName: string
  modalityIsActive: boolean
  weeklyFrequency: number | null
  isUnlimitedPass: boolean
  allowSameDayMultipleSlots: boolean
  priceAllocationPercent: number | null
  sortOrder: number
}

interface PriceHistory {
  id: string
  previousPrice: number | null
  newPrice: number
  effectiveFromUtc: string
  effectiveDate: string
  isScheduled: boolean
  createdByUserId: string | null
  createdByUserName: string | null
  createdAtUtc: string
}

interface Plan {
  id: string
  name: string
  description?: string | null
  monthlyPrice: number
  nextScheduledPrice?: number | null
  nextScheduledEffectiveDate?: string | null
  currency: string
  isActive: boolean
  sortOrder: number
  lateFeePolicyMode: FitnessLateFeePolicyMode
  lateFeePercentage: number | null
  lateFeeFrequency: FitnessLateFeeFrequency | null
  createdAtUtc: string
  updatedAtUtc: string
  modalities: PlanModality[]
  priceHistory: PriceHistory[]
}

interface PlanModalityForm {
  modalityId: string
  name: string
  isActive: boolean
  weeklyFrequency: string
  isUnlimitedPass: boolean
  allowSameDayMultipleSlots: boolean
  priceAllocationPercent: string
  sortOrder: number
}

interface PlanForm {
  name: string
  description: string
  monthlyPrice: string
  currency: string
  isActive: boolean
  sortOrder: string
  lateFeePolicyMode: FitnessLateFeePolicyMode
  lateFeePercentage: string
  lateFeeFrequency: FitnessLateFeeFrequency
  modalities: PlanModalityForm[]
}

const EMPTY_FORM: PlanForm = {
  name: '',
  description: '',
  monthlyPrice: '',
  currency: 'ARS',
  isActive: true,
  sortOrder: '0',
  lateFeePolicyMode: 'Disabled',
  lateFeePercentage: '',
  lateFeeFrequency: 'Daily',
  modalities: [],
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

function localTodayIso() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function formatLocalDate(value?: string | null) {
  if (!value) return ''
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return value
  return new Date(year, month - 1, day).toLocaleDateString('es-AR')
}

function planKind(plan: Plan) {
  return plan.modalities.length > 1 ? 'Combinado' : 'Individual'
}

function planCoverageLabel(plan: Plan) {
  return plan.modalities
    .map((modality) => modality.isUnlimitedPass
      ? `${modality.modalityName} · Pase libre`
      : `${modality.modalityName} · ${modality.weeklyFrequency ?? 0} día(s)`)
    .join(' + ')
}

export function FitnessPlansPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [modalityFilter, setModalityFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Plan | null>(null)
  const [form, setForm] = useState<PlanForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<Plan | null>(null)
  const [deleting, setDeleting] = useState(false)

  const [historyTarget, setHistoryTarget] = useState<Plan | null>(null)
  const [priceTarget, setPriceTarget] = useState<Plan | null>(null)
  const [newPrice, setNewPrice] = useState('')
  const [priceDate, setPriceDate] = useState(localTodayIso())
  const [savingPrice, setSavingPrice] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput), 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const modalitiesQuery = useQuery({
    queryKey: ['fitness-plan-modalities', slug],
    queryFn: () => apiService.get<Modality[]>(`/api/admin/${slug}/fitness/modalities`),
    enabled: !!slug,
  })

  const plansQuery = useQuery({
    queryKey: ['fitness-plans', slug, search, modalityFilter, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (modalityFilter) params.set('modalityId', modalityFilter)
      if (statusFilter) params.set('isActive', statusFilter)
      return apiService.get<Plan[]>(`/api/admin/${slug}/fitness/plans?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const historyQuery = useQuery({
    queryKey: ['fitness-plan-history', slug, historyTarget?.id],
    queryFn: () => apiService.get<Plan>(`/api/admin/${slug}/fitness/plans/${historyTarget!.id}`),
    enabled: !!slug && !!historyTarget,
  })

  const modalities = modalitiesQuery.data ?? []
  const plans = plansQuery.data ?? []
  const hasFilters = !!search || !!modalityFilter || !!statusFilter

  function resetForm() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setErrors({})
  }

  function openCreate() {
    resetForm()
    setFormOpen(true)
  }

  function openEdit(plan: Plan) {
    setEditing(plan)
    setForm({
      name: plan.name,
      description: plan.description ?? '',
      monthlyPrice: String(plan.monthlyPrice),
      currency: plan.currency || 'ARS',
      isActive: plan.isActive,
      sortOrder: String(plan.sortOrder),
      lateFeePolicyMode: plan.lateFeePolicyMode === 'Custom' ? 'Custom' : 'Disabled',
      lateFeePercentage: plan.lateFeePercentage === null ? '' : String(plan.lateFeePercentage),
      lateFeeFrequency: plan.lateFeeFrequency ?? 'Daily',
      modalities: plan.modalities.map((modality) => ({
        modalityId: modality.modalityId,
        name: modality.modalityName,
        isActive: modality.modalityIsActive,
        weeklyFrequency: modality.weeklyFrequency == null ? '' : String(modality.weeklyFrequency),
        isUnlimitedPass: modality.isUnlimitedPass,
        allowSameDayMultipleSlots: modality.allowSameDayMultipleSlots,
        priceAllocationPercent: modality.priceAllocationPercent == null ? '' : String(modality.priceAllocationPercent),
        sortOrder: modality.sortOrder,
      })),
    })
    setErrors({})
    setFormOpen(true)
  }

  function toggleModality(modality: Modality, checked: boolean) {
    setForm((current) => {
      if (!checked) {
        return {
          ...current,
          modalities: current.modalities.filter((item) => item.modalityId !== modality.id),
        }
      }

      if (current.modalities.some((item) => item.modalityId === modality.id)) return current

      return {
        ...current,
        modalities: [
          ...current.modalities,
          {
            modalityId: modality.id,
            name: modality.name,
            isActive: modality.isActive,
            weeklyFrequency: '3',
            isUnlimitedPass: false,
            allowSameDayMultipleSlots: false,
            priceAllocationPercent: '',
            sortOrder: current.modalities.length,
          },
        ],
      }
    })
  }

  function updateModality(modalityId: string, patch: Partial<PlanModalityForm>) {
    setForm((current) => ({
      ...current,
      modalities: current.modalities.map((item) =>
        item.modalityId === modalityId ? { ...item, ...patch } : item),
    }))
  }

  function validate() {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = 'El nombre es obligatorio.'
    if (form.name.trim().length > 150) next.name = 'Máximo 150 caracteres.'
    if (!form.monthlyPrice || Number(form.monthlyPrice) <= 0) next.monthlyPrice = 'Ingresá un precio mayor a 0.'
    if (!form.currency.trim() || form.currency.trim().length !== 3) next.currency = 'Usá un código de 3 letras.'
    if (form.modalities.length === 0) next.modalities = 'Agregá al menos una modalidad.'
    if (form.lateFeePolicyMode !== 'Custom' && form.lateFeePolicyMode !== 'Disabled') {
      next.lateFee = 'Elegí si el plan tiene mora o no.'
    } else if (form.lateFeePolicyMode === 'Custom') {
      const percentage = Number(form.lateFeePercentage)
      if (form.lateFeePercentage.trim() === '' || Number.isNaN(percentage) || percentage < 0 || percentage > 100) {
        next.lateFee = 'El porcentaje de mora debe estar entre 0 y 100.'
      }
    }
    if (form.modalities.some((item) =>
      !item.isActive &&
      !editing?.modalities.some((existing) => existing.modalityId === item.modalityId))) {
      next.modalities = 'No podés agregar modalidades inactivas al plan.'
    }
    if (form.modalities.some((item) => !item.isUnlimitedPass &&
      (!item.weeklyFrequency || Number(item.weeklyFrequency) < 1 || Number(item.weeklyFrequency) > 7))) {
      next.modalities = 'La frecuencia debe ser un número entre 1 y 7 días.'
    }

    const withAllocation = form.modalities.filter((item) => item.priceAllocationPercent.trim() !== '')
    if (withAllocation.length > 0) {
      if (withAllocation.length !== form.modalities.length) {
        next.modalities = 'Si usás porcentajes, completá todos.'
      } else {
        const total = withAllocation.reduce((sum, item) => sum + (Number(item.priceAllocationPercent) || 0), 0)
        if (total !== 100) next.modalities = 'Los porcentajes deben sumar 100%.'
      }
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  function buildPayload() {
    return {
      name: form.name.trim(),
      description: form.description.trim() || null,
      monthlyPrice: Number(form.monthlyPrice),
      currency: form.currency.trim().toUpperCase(),
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder) || 0,
      lateFeePolicyMode: form.lateFeePolicyMode,
      lateFeePercentage: form.lateFeePolicyMode === 'Custom' ? Number(form.lateFeePercentage) : null,
      lateFeeFrequency: form.lateFeePolicyMode === 'Custom' ? form.lateFeeFrequency : null,
      modalities: form.modalities.map((item) => ({
        modalityId: item.modalityId,
        weeklyFrequency: item.isUnlimitedPass ? null : Number(item.weeklyFrequency),
        isUnlimitedPass: item.isUnlimitedPass,
        allowSameDayMultipleSlots: item.allowSameDayMultipleSlots,
        priceAllocationPercent: item.priceAllocationPercent.trim() === ''
          ? null
          : Number(item.priceAllocationPercent),
        sortOrder: item.sortOrder,
      })),
    }
  }

  async function save() {
    if (!validate()) return

    setSaving(true)
    try {
      if (editing) {
        await apiService.put(`/api/admin/${slug}/fitness/plans/${editing.id}`, buildPayload())
        toast('Plan actualizado.')
      } else {
        await apiService.post(`/api/admin/${slug}/fitness/plans`, buildPayload())
        toast('Plan creado.')
      }

      setFormOpen(false)
      resetForm()
      await plansQuery.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar el plan.'
      setErrors({ name: message })
      toast(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function toggle(plan: Plan) {
    try {
      await apiService.put(`/api/admin/${slug}/fitness/plans/${plan.id}`, {
        name: plan.name,
        description: plan.description ?? null,
        monthlyPrice: plan.monthlyPrice,
        currency: plan.currency,
        isActive: !plan.isActive,
        sortOrder: plan.sortOrder,
        lateFeePolicyMode: plan.lateFeePolicyMode,
        lateFeePercentage: plan.lateFeePercentage,
        lateFeeFrequency: plan.lateFeeFrequency,
        modalities: plan.modalities.map((modality) => ({
          modalityId: modality.modalityId,
          weeklyFrequency: modality.weeklyFrequency,
          isUnlimitedPass: modality.isUnlimitedPass,
          allowSameDayMultipleSlots: modality.allowSameDayMultipleSlots,
          priceAllocationPercent: modality.priceAllocationPercent,
          sortOrder: modality.sortOrder,
        })),
      })
      toast(plan.isActive ? 'Plan desactivado.' : 'Plan activado.')
      await plansQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return

    setDeleting(true)
    try {
      const result = await apiService.del<{ deactivated?: boolean; historyCount?: number }>(
        `/api/admin/${slug}/fitness/plans/${deleteTarget.id}`,
      )

      if (result?.deactivated) {
        toast('El plan tiene historial y fue desactivado.')
      } else {
        toast('Plan eliminado.')
      }

      setDeleteTarget(null)
      await plansQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo eliminar el plan.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  function openHistory(plan: Plan) {
    setHistoryTarget(plan)
    setPriceTarget(null)
    setNewPrice('')
    setPriceDate(localTodayIso())
  }

  async function savePriceChange() {
    if (!priceTarget || !newPrice || Number(newPrice) <= 0) {
      toast('Ingresá un precio mayor a 0.', 'error')
      return
    }
    if (!priceDate) {
      toast('Elegí la fecha de vigencia.', 'error')
      return
    }
    if (priceDate < localTodayIso()) {
      toast('La fecha de vigencia no puede ser anterior a hoy.', 'error')
      return
    }

    setSavingPrice(true)
    try {
      await apiService.post(`/api/admin/${slug}/fitness/plans/${priceTarget.id}/price-changes`, {
        monthlyPrice: Number(newPrice),
        effectiveDate: priceDate,
      })
      toast(priceDate > localTodayIso()
        ? 'Cambio de precio programado.'
        : 'Precio actualizado e historial registrado.')
      setPriceTarget(null)
      setNewPrice('')
      setPriceDate(localTodayIso())
      await plansQuery.refetch()
      await historyQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el precio.', 'error')
    } finally {
      setSavingPrice(false)
    }
  }

  const formSummary = useMemo(() => {
    return form.modalities.map((item) => ({
      ...item,
      label: item.isUnlimitedPass ? 'Pase libre' : `${item.weeklyFrequency || 0} día(s) por semana`,
    }))
  }, [form.modalities])

  const activePlans = plans.filter((plan) => plan.isActive).length

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Planes"
        description="Productos comerciales que combinan una o varias modalidades."
        actions={
          <Button className="h-10 bg-blue-600 text-white hover:bg-blue-500" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nuevo plan
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <FitnessKpiCard icon={<Ticket className="h-5 w-5" />} tone="violet" value={plans.length} label="Total de planes" />
        <FitnessKpiCard icon={<Power className="h-5 w-5" />} tone="green" value={activePlans} label="Activos" />
        <FitnessKpiCard icon={<Power className="h-5 w-5" />} tone="amber" value={Math.max(0, plans.length - activePlans)} label="Inactivos" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Buscar plan..."
              className="pl-10"
            />
          </div>
          <div className="sm:w-48">
            <Select value={modalityFilter} onChange={(event) => setModalityFilter(event.target.value)}>
              <option value="">Todas las modalidades</option>
              {modalities.map((modality) => (
                <option key={modality.id} value={modality.id}>{modality.name}</option>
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
          <Button variant="outline" className="h-11 shrink-0" onClick={() => { setSearchInput(''); setSearch(''); setModalityFilter(''); setStatusFilter('') }}>
            <RotateCcw className="h-4 w-4" />
            Limpiar
          </Button>
        </div>
      </Card>

      {plansQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : plansQuery.isError ? (
        <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          No se pudieron cargar los planes.
        </Card>
      ) : plans.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Ticket className="h-10 w-10 text-slate-400" />}
            title={hasFilters ? 'No hay planes que coincidan' : 'Todavía no hay planes'}
            description={hasFilters
              ? 'Probá con otro nombre, modalidad o estado.'
              : 'Creá el primer plan combinando una o más modalidades.'}
            action={!hasFilters ? { label: 'Crear plan', onClick: openCreate } : undefined}
            actionClassName="bg-blue-600 text-white hover:bg-blue-500"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3 font-semibold">Plan</th>
                  <th className="px-3 py-3 text-center font-semibold">Tipo</th>
                  <th className="px-3 py-3 font-semibold">Modalidades</th>
                  <th className="px-3 py-3 font-semibold">Precio mensual</th>
                  <th className="px-3 py-3 text-center font-semibold">Estado</th>
                  <th className="px-3 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {plans.map((plan) => (
                  <tr key={plan.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{plan.name}</p>
                      {plan.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">{plan.description}</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={plan.modalities.length > 1 ? 'violet' : 'info'}>{planKind(plan)}</Badge>
                    </td>
                    <td className="max-w-[260px] px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      {planCoverageLabel(plan)}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {money(plan.monthlyPrice, plan.currency)}
                      </p>
                      {plan.nextScheduledPrice != null && (
                        <p className="mt-0.5 text-xs text-amber-600 dark:text-amber-400">
                          Próximo: {money(plan.nextScheduledPrice, plan.currency)}
                          {plan.nextScheduledEffectiveDate
                            ? ` desde ${formatLocalDate(plan.nextScheduledEffectiveDate)}`
                            : ''}
                        </p>
                      )}
                      <div className="mt-1.5">
                        <Badge variant={plan.lateFeePolicyMode === 'Disabled' ? 'default' : plan.lateFeePolicyMode === 'Custom' ? 'warning' : 'info'}>
                          {plan.lateFeePolicyMode === 'Custom'
                            ? `Con mora: ${plan.lateFeePercentage ?? 0}% ${plan.lateFeeFrequency ? lateFeeFrequencyLabel(plan.lateFeeFrequency) : ''}`.trim()
                            : lateFeePolicyModeLabel(plan.lateFeePolicyMode)}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={plan.isActive ? 'success' : 'default'}>
                        {plan.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openHistory(plan)} title="Historial de precios">
                          <History className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(plan)} title="Editar">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => toggle(plan)} title={plan.isActive ? 'Desactivar' : 'Activar'}>
                          <Power className={cn('h-4 w-4', plan.isActive ? 'text-amber-600' : 'text-emerald-600')} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(plan)} title="Eliminar">
                          <Trash2 className="h-4 w-4 text-rose-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {plans.map((plan) => (
              <div key={plan.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white">{plan.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{planCoverageLabel(plan)}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant={plan.modalities.length > 1 ? 'violet' : 'info'}>{planKind(plan)}</Badge>
                      <Badge variant={plan.isActive ? 'success' : 'default'}>{plan.isActive ? 'Activo' : 'Inactivo'}</Badge>
                      <Badge variant={plan.lateFeePolicyMode === 'Disabled' ? 'default' : plan.lateFeePolicyMode === 'Custom' ? 'warning' : 'info'}>
                        {plan.lateFeePolicyMode === 'Custom'
                          ? `Con mora: ${plan.lateFeePercentage ?? 0}% ${plan.lateFeeFrequency ? lateFeeFrequencyLabel(plan.lateFeeFrequency) : ''}`.trim()
                          : lateFeePolicyModeLabel(plan.lateFeePolicyMode)}
                      </Badge>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-slate-900 dark:text-white">{money(plan.monthlyPrice, plan.currency)}</p>
                    {plan.nextScheduledPrice != null && (
                      <p className="mt-0.5 text-xs text-amber-600 dark:text-amber-400">
                        Próximo: {money(plan.nextScheduledPrice, plan.currency)}
                        {plan.nextScheduledEffectiveDate
                          ? ` desde ${formatLocalDate(plan.nextScheduledEffectiveDate)}`
                          : ''}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openHistory(plan)}><History className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(plan)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => toggle(plan)}><Power className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(plan)}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => { if (!saving) setFormOpen(false) }}
        title={editing ? 'Editar plan' : 'Nuevo plan'}
        description="Un plan puede incluir una o varias modalidades. El precio es único para el plan completo."
        className="sm:max-w-3xl"
      >
        <div className="space-y-5 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</span>
              <Input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Ej. Plan Full" />
              {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Precio mensual *</span>
              <Input type="number" min={0} value={form.monthlyPrice} onChange={(event) => setForm((current) => ({ ...current, monthlyPrice: event.target.value }))} placeholder="45000" />
              {errors.monthlyPrice && <p className="mt-1 text-xs text-red-500">{errors.monthlyPrice}</p>}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block sm:col-span-1">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Moneda *</span>
              <Input value={form.currency} maxLength={3} onChange={(event) => setForm((current) => ({ ...current, currency: event.target.value.toUpperCase() }))} placeholder="ARS" />
              {errors.currency && <p className="mt-1 text-xs text-red-500">{errors.currency}</p>}
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Orden</span>
              <Input type="number" value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: event.target.value }))} />
            </label>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Activo</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Disponible para contratar</p>
              </div>
              <Switch checked={form.isActive} onCheckedChange={(checked) => setForm((current) => ({ ...current, isActive: checked }))} />
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Descripción</span>
            <Textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} rows={2} placeholder="Descripción opcional" />
          </label>

          <div className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Política de mora</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                La política de mora se define únicamente en el plan y se aplica al total de su cuota.
              </p>
            </div>
            <Select value={form.lateFeePolicyMode} onChange={(event) => setForm((current) => ({ ...current, lateFeePolicyMode: event.target.value as FitnessLateFeePolicyMode }))}>
              <option value="Disabled">Sin mora</option>
              <option value="Custom">Con mora</option>
            </Select>
            {form.lateFeePolicyMode === 'Custom' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Porcentaje *</span>
                  <Input type="number" min={0} max={100} step="0.01" value={form.lateFeePercentage} onChange={(event) => setForm((current) => ({ ...current, lateFeePercentage: event.target.value }))} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Frecuencia *</span>
                  <Select value={form.lateFeeFrequency} onChange={(event) => setForm((current) => ({ ...current, lateFeeFrequency: event.target.value as FitnessLateFeeFrequency }))}>
                    <option value="Daily">Diaria</option>
                    <option value="Weekly">Semanal</option>
                    <option value="Monthly">Mensual calendario</option>
                  </Select>
                </label>
              </div>
            )}
            {errors.lateFee && <p className="text-xs text-red-500">{errors.lateFee}</p>}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Modalidades incluidas *</p>
              <span className="text-xs text-slate-400">{form.modalities.length} seleccionada(s)</span>
            </div>
            {errors.modalities && <p className="mb-2 text-xs text-red-500">{errors.modalities}</p>}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {modalities.map((modality) => {
                const selected = form.modalities.find((item) => item.modalityId === modality.id)
                const disabled = !modality.isActive && !selected

                return (
                  <label
                    key={modality.id}
                    className={cn(
                      'flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition',
                      selected
                        ? 'border-emerald-500/40 bg-emerald-500/[0.06] dark:bg-emerald-500/10'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60',
                      disabled && 'cursor-not-allowed opacity-50',
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={!!selected}
                        disabled={disabled}
                        onChange={(event) => toggleModality(modality, event.target.checked)}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{modality.name}</span>
                    </span>
                    <Badge variant={modality.isActive ? 'success' : 'default'}>
                      {modality.isActive ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </label>
                )
              })}
            </div>
          </div>

          {form.modalities.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Configuración por modalidad</p>
              {form.modalities.map((item) => (
                <div key={item.modalityId} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{item.name}</p>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Pase libre
                      <Switch
                        checked={item.isUnlimitedPass}
                        onCheckedChange={(checked) => updateModality(item.modalityId, {
                          isUnlimitedPass: checked,
                          weeklyFrequency: checked ? '' : (item.weeklyFrequency || '3'),
                        })}
                      />
                    </label>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="block">
                      <span className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">Días por semana</span>
                      <Input
                        type="number"
                        min={1}
                        max={7}
                        disabled={item.isUnlimitedPass}
                        value={item.weeklyFrequency}
                        onChange={(event) => updateModality(item.modalityId, { weeklyFrequency: event.target.value })}
                      />
                    </label>
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Varios turnos el mismo día</span>
                      <Switch
                        checked={item.allowSameDayMultipleSlots}
                        onCheckedChange={(checked) => updateModality(item.modalityId, { allowSameDayMultipleSlots: checked })}
                      />
                    </div>
                    <label className="block">
                      <span className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">% distribución (opcional)</span>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={item.priceAllocationPercent}
                        onChange={(event) => updateModality(item.modalityId, { priceAllocationPercent: event.target.value })}
                        placeholder="Auto"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">Orden</span>
                      <Input
                        type="number"
                        value={item.sortOrder}
                        onChange={(event) => updateModality(item.modalityId, { sortOrder: Number(event.target.value) || 0 })}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}

          {formSummary.length > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
              <p className="text-sm font-bold text-slate-900 dark:text-white">{form.name || 'Resumen del plan'}</p>
              <p className="mt-0.5 text-lg font-black text-emerald-700 dark:text-emerald-400">
                {form.monthlyPrice ? money(Number(form.monthlyPrice), form.currency) : 'Sin precio'} / mes
              </p>
              <div className="mt-2 space-y-1">
                {formSummary.map((item) => (
                  <p key={item.modalityId} className="text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold">{item.name}</span> — {item.label}
                  </p>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" loading={saving} onClick={save}>
              {editing ? 'Guardar cambios' : 'Crear plan'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={deleteTarget !== null}
        onClose={() => { if (!deleting) setDeleteTarget(null) }}
        title="Eliminar plan"
        message={deleteTarget
          ? `¿Querés eliminar "${deleteTarget.name}"? Si tiene historial de precios o membresías relacionadas, se desactivará para conservar el historial.`
          : ''}
        confirmText="Eliminar"
        loading={deleting}
        onConfirm={confirmDelete}
      />

      <Modal
        open={historyTarget !== null}
        onClose={() => { if (!savingPrice) { setHistoryTarget(null); setPriceTarget(null); setNewPrice(''); setPriceDate(localTodayIso()) } }}
        title="Historial de precios"
        description={historyTarget?.name}
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          {historyQuery.isLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : (historyQuery.data?.priceHistory ?? []).length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
              Todavía no hay cambios de precio registrados.
            </p>
          ) : (
            <div className="space-y-2">
              {(historyQuery.data?.priceHistory ?? []).map((entry) => (
                <div key={entry.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {entry.previousPrice == null ? 'Precio inicial' : money(entry.previousPrice, historyTarget?.currency)}
                      {' → '}
                      {money(entry.newPrice, historyTarget?.currency)}
                    </p>
                    <div className="flex items-center gap-1.5">
                      {entry.isScheduled && <Badge variant="warning">Programado</Badge>}
                      <Badge variant="info">
                        {formatLocalDate(entry.effectiveDate)}
                      </Badge>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {entry.createdByUserName || 'Administrador'} · {new Date(entry.createdAtUtc).toLocaleString('es-AR')}
                  </p>
                </div>
              ))}
            </div>
          )}

          {priceTarget ? (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/20">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Nuevo precio mensual</p>
              <Input type="number" min={0} value={newPrice} onChange={(event) => setNewPrice(event.target.value)} placeholder="Nuevo precio" />
              <div>
                <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">Vigente desde</p>
                <DatePicker
                  value={priceDate}
                  onChange={setPriceDate}
                  min={localTodayIso()}
                  title="Elegir fecha de vigencia"
                />
                {priceDate > localTodayIso() && (
                  <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                    El precio actual no cambia hasta esa fecha.
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="outline" disabled={savingPrice} onClick={() => { setPriceTarget(null); setNewPrice(''); setPriceDate(localTodayIso()) }}>Cancelar</Button>
                <Button size="sm" loading={savingPrice} onClick={savePriceChange}>Guardar</Button>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              onClick={() => {
                setPriceTarget(historyTarget)
                setNewPrice(historyTarget ? String(historyTarget.monthlyPrice) : '')
                setPriceDate(localTodayIso())
              }}
            >
              <DollarSign className="h-4 w-4" />
              Programar cambio de precio
            </Button>
          )}
        </div>
      </Modal>
    </div>
  )
}
