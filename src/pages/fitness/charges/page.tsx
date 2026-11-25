import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import {
  chargeAdjustmentTypeLabel,
  chargeAuditTypeLabel,
  chargeStatusLabel,
  chargeStatusVariant,
  dateTimeLabel,
  discountSourceLabel,
  lateFeeFrequencyLabel,
  localDateLabel,
  paymentMethodLabel,
  paymentStatusLabel,
  paymentStatusVariant,
} from '@/lib/fitness'
import type {
  FitnessCharge,
  FitnessChargeGenerationResult,
  FitnessChargeLateFee,
  FitnessChargeList,
  FitnessMembershipList,
} from '@/types/fitness'
import {
  CalendarPlus,
  CircleDollarSign,
  Clock,
  Eye,
  FileText,
  Receipt,
  RotateCcw,
  Search,
  UserRound,
  Wallet,
} from 'lucide-react'

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

interface PlanOption {
  id: string
  name: string
  isActive: boolean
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

function currentPeriod() {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

export function FitnessChargesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const todayPeriod = currentPeriod()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [year, setYear] = useState(todayPeriod.year)
  const [month, setMonth] = useState(todayPeriod.month)
  const [statusFilter, setStatusFilter] = useState('')
  const [planFilter, setPlanFilter] = useState('')
  const [membershipFilter, setMembershipFilter] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 25

  const [detailId, setDetailId] = useState('')
  const [generateOpen, setGenerateOpen] = useState(false)
  const [generateYear, setGenerateYear] = useState(todayPeriod.year)
  const [generateMonth, setGenerateMonth] = useState(todayPeriod.month)
  const [generating, setGenerating] = useState(false)
  const [generationResult, setGenerationResult] = useState<FitnessChargeGenerationResult | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => { setSearch(searchInput); setPage(1) }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const chargesQuery = useQuery({
    queryKey: ['fitness-charges', slug, year, month, statusFilter, planFilter, membershipFilter, search, page],
    queryFn: () => {
      const params = new URLSearchParams({
        year: String(year),
        month: String(month),
        page: String(page),
        pageSize: String(pageSize),
      })
      if (statusFilter) params.set('status', statusFilter)
      if (planFilter) params.set('planId', planFilter)
      if (membershipFilter) params.set('membershipId', membershipFilter)
      if (search) params.set('search', search)
      return apiService.get<FitnessChargeList>(`/api/admin/${slug}/fitness/charges?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const plansQuery = useQuery({
    queryKey: ['fitness-charge-plans', slug],
    queryFn: () => apiService.get<PlanOption[]>(`/api/admin/${slug}/fitness/plans?isActive=true`),
    enabled: !!slug,
  })

  const membershipsQuery = useQuery({
    queryKey: ['fitness-charge-memberships', slug, search],
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', pageSize: '100' })
      if (search) params.set('search', search)
      return apiService.get<FitnessMembershipList>(`/api/admin/${slug}/fitness/memberships?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const detailQuery = useQuery({
    queryKey: ['fitness-charge-detail', slug, detailId],
    queryFn: () => apiService.get<FitnessCharge>(`/api/admin/${slug}/fitness/charges/${detailId}`),
    enabled: !!slug && !!detailId,
  })

  const lateFeeQuery = useQuery({
    queryKey: ['fitness-charge-late-fee', slug, detailId],
    queryFn: () => apiService.get<FitnessChargeLateFee>(`/api/admin/${slug}/fitness/charges/${detailId}/late-fee`),
    enabled: !!slug && !!detailId,
  })

  const charges = chargesQuery.data?.items ?? []
  const plans = plansQuery.data ?? []
  const memberships = membershipsQuery.data?.items ?? []
  const hasFilters = !!search || !!statusFilter || !!planFilter || !!membershipFilter || year !== todayPeriod.year || month !== todayPeriod.month
  const detail = detailQuery.data

  const activeAllocations = useMemo(
    () => (detail?.modalityAllocations ?? []).filter((allocation) => allocation.isActive),
    [detail],
  )

  const allocationVersions = useMemo(() => {
    const groups = new Map<number, FitnessCharge['modalityAllocations']>()
    for (const allocation of detail?.modalityAllocations ?? []) {
      const list = groups.get(allocation.version) ?? []
      list.push(allocation)
      groups.set(allocation.version, list)
    }
    return Array.from(groups.entries()).sort((left, right) => right[0] - left[0])
  }, [detail])

  function resetFilters() {
    setSearchInput('')
    setSearch('')
    setStatusFilter('')
    setPlanFilter('')
    setMembershipFilter('')
    setYear(todayPeriod.year)
    setMonth(todayPeriod.month)
    setPage(1)
  }

  function openGenerate() {
    setGenerateYear(year)
    setGenerateMonth(month)
    setGenerationResult(null)
    setGenerateOpen(true)
  }

  async function generateCharges() {
    setGenerating(true)
    setGenerationResult(null)
    try {
      const result = await apiService.post<FitnessChargeGenerationResult>(
        `/api/admin/${slug}/fitness/charges/generate`,
        { year: generateYear, month: generateMonth },
      )
      setGenerationResult(result)
      toast(`Generación finalizada: ${result.generated} nueva(s), ${result.existing} existente(s).`)
      setYear(generateYear)
      setMonth(generateMonth)
      setPage(1)
      await chargesQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudieron generar las cuotas.', 'error')
    } finally {
      setGenerating(false)
    }
  }

  const yearOptions = Array.from({ length: 5 }, (_, index) => todayPeriod.year - 2 + index)

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Cuotas"
        description="Obligaciones mensuales generadas desde membresías. Sin pagos ni ingresos en esta etapa."
        actions={
          <Button className="h-10 bg-blue-600 text-white hover:bg-blue-500" onClick={openGenerate}>
            <CalendarPlus className="h-4 w-4" />
            Generar cuotas
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
        <FitnessKpiCard icon={<CircleDollarSign className="h-5 w-5" />} tone="violet" value={money(chargesQuery.data?.totalBilled ?? 0)} label="Total facturado" hint="Período y filtros actuales" />
        <FitnessKpiCard icon={<Wallet className="h-5 w-5" />} tone="green" value={money(chargesQuery.data?.outstandingAmount ?? 0)} label="Saldo pendiente" hint="Obligaciones no canceladas" />
        <FitnessKpiCard icon={<Clock className="h-5 w-5" />} tone="amber" value={chargesQuery.data?.pendingCount ?? 0} label="Pendientes" />
        <FitnessKpiCard icon={<Receipt className="h-5 w-5" />} tone="rose" value={chargesQuery.data?.overdueCount ?? 0} label="Vencidas" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 lg:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Buscar socio o plan..." className="pl-10" />
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:flex lg:items-center">
            <Select value={String(month)} onChange={(event) => { setMonth(Number(event.target.value)); setPage(1) }} className="lg:w-40">
              {MONTHS.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
            </Select>
            <Select value={String(year)} onChange={(event) => { setYear(Number(event.target.value)); setPage(1) }} className="lg:w-28">
              {yearOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </Select>
            <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }} className="lg:w-40">
              <option value="">Todos los estados</option>
              <option value="Pending">Pendientes</option>
              <option value="Overdue">Vencidas</option>
              <option value="Paid">Pagadas</option>
              <option value="Cancelled">Canceladas</option>
            </Select>
            <Select value={planFilter} onChange={(event) => { setPlanFilter(event.target.value); setPage(1) }} className="lg:w-44">
              <option value="">Todos los planes</option>
              {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
            </Select>
            <Select value={membershipFilter} onChange={(event) => { setMembershipFilter(event.target.value); setPage(1) }} className="col-span-2 lg:w-56">
              <option value="">Todas las membresías</option>
              {memberships.map((membership) => (
                <option key={membership.id} value={membership.id}>
                  {membership.studentName} · {membership.planName}
                </option>
              ))}
            </Select>
            <Button variant="outline" className="h-11 shrink-0" onClick={resetFilters}>
              <RotateCcw className="h-4 w-4" /> Limpiar
            </Button>
          </div>
        </div>
      </Card>

      {chargesQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : chargesQuery.isError ? (
        <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          No se pudieron cargar las cuotas.
        </Card>
      ) : charges.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Receipt className="h-10 w-10 text-slate-400" />}
            title={hasFilters ? 'No hay cuotas que coincidan' : 'Todavía no hay cuotas generadas'}
            description="Generá las cuotas del período para las membresías activas."
            action={{ label: 'Generar cuotas', onClick: openGenerate }}
            actionClassName="bg-blue-600 text-white hover:bg-blue-500"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3 font-semibold">Socio</th>
                  <th className="px-3 py-3 font-semibold">Membresía / plan</th>
                  <th className="px-3 py-3 font-semibold">Período</th>
                  <th className="px-3 py-3 font-semibold">Importe</th>
                  <th className="px-3 py-3 font-semibold">Vencimiento</th>
                  <th className="px-3 py-3 text-center font-semibold">Estado</th>
                  <th className="px-3 py-3 font-semibold">Saldo</th>
                  <th className="px-3 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {charges.map((charge) => (
                  <tr key={charge.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <Link to={`/fitness/${slug}/members/${charge.memberId}`} className="font-semibold text-slate-900 hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400">
                        {charge.studentName}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {charge.memberNumber ? `Socio ${charge.memberNumber}` : 'Sin número'}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <Link to={`/fitness/${slug}/memberships/${charge.membershipId}`} className="text-slate-700 hover:text-emerald-600 dark:text-slate-200 dark:hover:text-emerald-400">
                        {charge.planName}
                      </Link>
                      {charge.adjustmentCount > 0 && (
                        <p className="text-xs text-amber-600 dark:text-amber-400">{charge.adjustmentCount} ajuste(s)</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">
                      {MONTHS[charge.periodMonth - 1]} {charge.periodYear}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-white">
                      {money(charge.totalAmount, charge.currency)}
                      {(charge.discountAmount > 0 || charge.lateFeeAmount > 0) && (
                        <p className="mt-0.5 text-xs font-normal text-slate-500 dark:text-slate-400">
                          {charge.discountAmount > 0 ? `Desc. ${money(charge.discountAmount, charge.currency)}` : ''}
                          {charge.discountAmount > 0 && charge.lateFeeAmount > 0 ? ' · ' : ''}
                          {charge.lateFeeAmount > 0 ? `Mora ${money(charge.lateFeeAmount, charge.currency)}` : ''}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">{localDateLabel(charge.dueDate)}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant={chargeStatusVariant(charge.status)}>{chargeStatusLabel(charge.status)}</Badge>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">
                      {money(charge.outstandingAmount, charge.currency)}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end">
                        <Button variant="ghost" size="sm" onClick={() => setDetailId(charge.id)} title="Ver detalle">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {charges.map((charge) => (
              <div key={charge.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link to={`/fitness/${slug}/members/${charge.memberId}`} className="font-semibold text-slate-900 dark:text-white">
                      {charge.studentName}
                    </Link>
                    <Link to={`/fitness/${slug}/memberships/${charge.membershipId}`} className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                      {charge.planName} · {MONTHS[charge.periodMonth - 1]} {charge.periodYear}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Vence {localDateLabel(charge.dueDate)}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant={chargeStatusVariant(charge.status)}>{chargeStatusLabel(charge.status)}</Badge>
                      {charge.adjustmentCount > 0 && <Badge variant="warning">{charge.adjustmentCount} ajuste(s)</Badge>}
                      {charge.discountAmount > 0 && <Badge variant="success">Descuento</Badge>}
                      {charge.lateFeeAmount > 0 && <Badge variant="danger">Mora</Badge>}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-slate-900 dark:text-white">{money(charge.totalAmount, charge.currency)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Saldo {money(charge.outstandingAmount, charge.currency)}</p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button variant="outline" size="sm" onClick={() => setDetailId(charge.id)}>
                    <FileText className="h-4 w-4" /> Detalle
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {charges.length > 0 && (
        <Pagination
          page={page}
          pageSize={pageSize}
          totalCount={chargesQuery.data?.totalCount ?? 0}
          onPageChange={setPage}
          showPageNumbers
        />
      )}

      <Modal
        open={generateOpen}
        onClose={() => { if (!generating) setGenerateOpen(false) }}
        title="Generar cuotas"
        description="La operación es idempotente: las cuotas existentes no se duplican."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Mes</span>
              <Select value={String(generateMonth)} onChange={(event) => setGenerateMonth(Number(event.target.value))} disabled={generating}>
                {MONTHS.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
              </Select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Año</span>
              <Select value={String(generateYear)} onChange={(event) => setGenerateYear(Number(event.target.value))} disabled={generating}>
                {yearOptions.map((option) => <option key={option} value={option}>{option}</option>)}
              </Select>
            </label>
          </div>

          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300">
            Se generarán obligaciones para membresías vigentes del período seleccionado. No se crean pagos,
            ingresos ni movimientos financieros. Ejecutar nuevamente no duplica cuotas.
          </p>

          {generationResult && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm dark:border-emerald-900 dark:bg-emerald-950/20">
              <p className="font-semibold text-emerald-800 dark:text-emerald-200">Resultado de generación</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-emerald-800 dark:text-emerald-200">
                <p>Generadas: <strong>{generationResult.generated}</strong></p>
                <p>Existentes: <strong>{generationResult.existing}</strong></p>
                <p>Omitidas: <strong>{generationResult.omitted}</strong></p>
                <p>Errores: <strong>{generationResult.errors}</strong></p>
              </div>
              {generationResult.messages.length > 0 && (
                <div className="mt-2 space-y-1 text-xs text-emerald-700 dark:text-emerald-300">
                  {generationResult.messages.map((message, index) => <p key={index}>· {message}</p>)}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={generating} onClick={() => setGenerateOpen(false)}>Cerrar</Button>
            <Button size="sm" loading={generating} onClick={generateCharges} disabled={generating}>
              <CalendarPlus className="h-4 w-4" /> Generar
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!detailId}
        onClose={() => setDetailId('')}
        title="Detalle de cuota"
        description={detail ? `${detail.studentName} · ${detail.planNameSnapshot}` : ''}
        className="sm:max-w-3xl"
      >
        <div className="max-h-[75vh] space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {detailQuery.isLoading || !detail ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={chargeStatusVariant(detail.status)}>{chargeStatusLabel(detail.status)}</Badge>
                    <Badge variant="info">{MONTHS[detail.periodMonth - 1]} {detail.periodYear}</Badge>
                  </div>
                  <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
                    {money(detail.totalAmount, detail.currency)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Vence {localDateLabel(detail.dueDate)} · Base {money(detail.baseAmount, detail.currency)} ·
                    Ajustes {money(detail.adjustmentAmount, detail.currency)} ·
                    Descuento -{money(detail.discountAmount, detail.currency)} ·
                    Mora {money(detail.lateFeeAmount, detail.currency)}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Pagado {money(detail.paidAmount, detail.currency)} · Saldo {money(detail.outstandingAmount, detail.currency)}
                  </p>
                  {detail.lateFeePreservedAmount > 0 && (
                    <p className="mt-0.5 text-xs text-amber-600 dark:text-amber-400">
                      Mora preservada: {money(detail.lateFeePreservedAmount, detail.currency)}
                      {detail.lateFeeAccrualStartDate
                        ? ` · nueva acumulación desde ${localDateLabel(detail.lateFeeAccrualStartDate)}`
                        : ''}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Link to={`/fitness/${slug}/members/${detail.memberId}`}>
                    <Button size="sm" variant="outline"><UserRound className="h-4 w-4" /> Socio</Button>
                  </Link>
                  <Link to={`/fitness/${slug}/memberships/${detail.membershipId}`}>
                    <Button size="sm" variant="outline"><Receipt className="h-4 w-4" /> Membresía</Button>
                  </Link>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Descuento y mora
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-slate-700 dark:text-slate-200">
                      Descuento {discountSourceLabel(detail.discountSource)}
                      {detail.discountPercentage > 0 ? ` (${detail.discountPercentage}%)` : ''}
                    </span>
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      -{money(detail.discountAmount, detail.currency)}
                    </strong>
                  </div>
                  {detail.discountSnapshot && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{detail.discountSnapshot}</p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                    <span className="text-slate-700 dark:text-slate-200">
                      Mora acumulada · {detail.lateFeeDays} día(s)
                    </span>
                    <strong className="text-rose-600 dark:text-rose-400">{money(detail.lateFeeAmount, detail.currency)}</strong>
                  </div>
                  {detail.lateFeeCalculatedAtUtc && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Calculada {dateTimeLabel(detail.lateFeeCalculatedAtUtc)}
                    </p>
                  )}
                  {lateFeeQuery.data && lateFeeQuery.data.breakdown.length > 0 && (
                    <div className="space-y-1.5 rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60">
                      {lateFeeQuery.data.breakdown.map((item, index) => (
                        <div key={`${item.modalityId ?? 'plan'}-${index}`} className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-slate-600 dark:text-slate-300">
                            {item.modalityName || 'Plan completo'} · {lateFeeFrequencyLabel(item.frequency)}
                            {item.percentage != null ? ` · ${item.percentage}%` : ''}
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {money(item.baseAmount, detail.currency)} → {money(item.amount, detail.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Pagos aplicados
                </p>
                {detail.payments.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">Sin pagos registrados.</p>
                ) : (
                  <div className="space-y-2">
                    {detail.payments.map((payment) => (
                      <div key={payment.paymentId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/60">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-800 dark:text-slate-100">{paymentMethodLabel(payment.paymentMethod)}</span>
                            <Badge variant={paymentStatusVariant(payment.status)}>{paymentStatusLabel(payment.status)}</Badge>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {payment.paidAtUtc ? dateTimeLabel(payment.paidAtUtc) : dateTimeLabel(payment.createdAtUtc)}
                            {payment.reversedAmount > 0 ? ` · Revertido ${money(payment.reversedAmount, detail.currency)}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">{money(payment.effectiveAmount, detail.currency)}</span>
                          {payment.proofUrl && (
                            <a href={payment.proofUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">Comprobante</a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Desglose por modalidad
                </p>
                {activeAllocations.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">Sin distribución registrada.</p>
                ) : (
                  <div className="space-y-1.5">
                    {activeAllocations.map((allocation) => (
                      <div key={allocation.id} className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-slate-700 dark:text-slate-200">{allocation.modalityName}</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {allocation.percentage}% · <strong className="text-slate-900 dark:text-white">{money(allocation.amount, detail.currency)}</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {allocationVersions.length > 1 && (
                  <div className="mt-3 space-y-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Historial de distribución
                    </p>
                    {allocationVersions.map(([version, allocations]) => (
                      <div key={version} className="rounded-lg bg-slate-50 p-2 text-xs dark:bg-slate-800/60">
                        <p className="font-semibold text-slate-600 dark:text-slate-300">
                          Versión {version}{allocations.some((item) => item.isActive) ? ' · actual' : ''}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {allocations.map((item) => `${item.modalityName}: ${money(item.amount, detail.currency)}`).join(' · ')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Ajustes
                </p>
                {detail.adjustments.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">Sin ajustes.</p>
                ) : (
                  <div className="space-y-2">
                    {detail.adjustments.map((adjustment) => (
                      <div key={adjustment.id} className="rounded-lg bg-slate-50 p-2.5 text-sm dark:bg-slate-800/60">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {chargeAdjustmentTypeLabel(adjustment.adjustmentType)}
                          </span>
                          <span className={adjustment.amount < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                            {money(adjustment.amount, detail.currency)}
                          </span>
                        </div>
                        {(adjustment.percentageApplied != null || adjustment.baseDifferenceAmount != null) && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {adjustment.baseDifferenceAmount != null
                              ? `Diferencia base: ${money(adjustment.baseDifferenceAmount, detail.currency)}`
                              : ''}
                            {adjustment.percentageApplied != null
                              ? ` · Porcentaje manual: ${adjustment.percentageApplied}%`
                              : ''}
                          </p>
                        )}
                        {adjustment.reason && <p className="text-xs text-slate-500 dark:text-slate-400">{adjustment.reason}</p>}
                        <p className="text-xs text-slate-400">
                          {dateTimeLabel(adjustment.createdAtUtc)} · {adjustment.createdByName || adjustment.createdByProcess || 'Sistema'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Historial
                </p>
                {detail.history.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">Sin movimientos.</p>
                ) : (
                  <div className="space-y-2">
                    {detail.history.slice(0, 40).map((item) => (
                      <div key={item.id} className="border-l-2 border-slate-200 pl-3 dark:border-slate-700">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {chargeAuditTypeLabel(item.eventType)}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {dateTimeLabel(item.occurredAtUtc)} · {item.actorName || item.processName || 'Sistema'}
                        </p>
                        {item.reason && <p className="text-xs text-slate-500 dark:text-slate-400">{item.reason}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  )
}
