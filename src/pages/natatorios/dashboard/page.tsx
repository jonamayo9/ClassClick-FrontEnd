import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarCheck,
  CircleDollarSign,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Gauge,
  RefreshCcw,
  ScanLine,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'
import { useAuth } from '@/stores/auth'
import { useAfterFirstPaint } from '@/hooks/useAfterFirstPaint'
import { getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { DateRangePicker } from '@/components/ui/date-picker'
import { KpiCard } from '@/pages/admin/dashboard/components/KpiCard'
import { DonutChart } from '@/pages/admin/dashboard/components/DonutChart'
import { LineChartWidget } from '@/pages/admin/dashboard/components/LineChart'
import {
  DashboardDetailModal,
  type DashboardDetailSpec,
  type DetailColumn,
  type GeneralStateData,
} from '@/components/dashboard/dashboard-detail-modal'
import { money } from '../components/finance-ui'
import { MembersEvolutionChart } from './components/members-evolution-chart'
import {
  useNatatoriosDashboardEvolution,
  useNatatoriosDashboardOverview,
  useNatatoriosLookups,
} from './hooks'
import type {
  NatatoriosDashboardAlert,
  NatatoriosDashboardMoney,
  NatatoriosDashboardSegment,
} from '@/types/natatorios-dashboard'

const TODAY = new Date().toISOString().slice(0, 10)
const MONTH_START = `${TODAY.slice(0, 7)}-01`

const SEGMENT_COLORS = ['#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#64748b']

function dateOnly(value: unknown) {
  if (!value) return '—'
  const text = String(value)
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : text
}

function dateTime(value: unknown) {
  if (!value) return '—'
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function monthRange(period: string) {
  const [year, month] = period.split('-').map(Number)
  if (!year || !month) return null
  const last = new Date(year, month, 0).getDate()
  return {
    from: `${year}-${String(month).padStart(2, '0')}-01`,
    to: `${year}-${String(month).padStart(2, '0')}-${String(last).padStart(2, '0')}`,
  }
}

function moneySummary(values: NatatoriosDashboardMoney[]) {
  if (!values.length) return '—'
  const primary = values[0]
  const extra = values.length > 1 ? ` +${values.length - 1}` : ''
  return `${money(primary.amount, primary.currency)}${extra}`
}

function moneyTooltip(values: NatatoriosDashboardMoney[]) {
  return values.map((value) => `${value.currency}: ${money(value.amount, value.currency)}`).join(' · ')
}

function pct(value: number | null | undefined) {
  return value == null ? '—' : `${value.toFixed(1)}%`
}

function segmentData(segments: NatatoriosDashboardSegment[]) {
  return segments.map((segment, index) => ({
    label: segment.label,
    count: segment.count,
    percentage: segment.percentage,
    color: SEGMENT_COLORS[index % SEGMENT_COLORS.length],
  }))
}

const STATUS_LABELS: Record<string, string> = {
  Active: 'Activo',
  Inactive: 'Inactivo',
  Suspended: 'Suspendido',
  Paid: 'Pagada',
  Pending: 'Pendiente',
  PartiallyPaid: 'Parcial',
  Overdue: 'Vencida',
  Cancelled: 'Cancelada',
  Approved: 'Aprobado',
  Rejected: 'Rechazado',
  Refunded: 'Reembolsado',
  Draft: 'Borrador',
  Submitted: 'Enviada',
  Present: 'Presente',
  Absent: 'Ausente',
  JustifiedAbsence: 'Justificada',
  Recovered: 'Recuperada',
  Confirmed: 'Confirmada',
  Attended: 'Asistió',
  NoShow: 'Ausente',
  Converted: 'Convertido',
  Allowed: 'Permitido',
  Denied: 'Denegado',
  Used: 'Usada',
  Expired: 'Vencida',
  Cash: 'Efectivo',
  Transfer: 'Transferencia',
  MercadoPago: 'Mercado Pago',
  CreditBalance: 'Saldo a favor',
  Other: 'Otro',
  Qr: 'QR',
  Nfc: 'NFC',
  Manual: 'Manual',
}

function displayLabel(value: unknown) {
  const raw = String(value ?? '')
  return STATUS_LABELS[raw] ?? (raw || '—')
}

function statusBadge(value: unknown) {
  const raw = String(value ?? '')
  const label = displayLabel(value)
  const tone = /Paid|Approved|Active|Present|Confirmed|Attended|Converted|Allowed/i.test(raw)
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
    : /Overdue|Rejected|Denied|Cancelled|NoShow/i.test(label)
      ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
      : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${tone}`}>
      {label || '—'}
    </span>
  )
}

export function NatatoriosDashboardPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const { companies, activeCompanySlug } = useAuth()
  const activeCompany = companies?.find(
    (company) => (company.slug ?? company.companySlug) === activeCompanySlug,
  )
  const ready = useAfterFirstPaint()

  const [searchParams, setSearchParams] = useSearchParams()
  const [from, setFrom] = useState(searchParams.get('from') ?? MONTH_START)
  const [to, setTo] = useState(searchParams.get('to') ?? TODAY)
  const [activityId, setActivityId] = useState(searchParams.get('activityId') ?? '')
  const [poolId, setPoolId] = useState(searchParams.get('poolId') ?? '')
  const [detailStack, setDetailStack] = useState<DashboardDetailSpec[]>([])
  const [evolutionVisible, setEvolutionVisible] = useState(false)
  const [allAlertsOpen, setAllAlertsOpen] = useState(false)

  const filters = useMemo(
    () => ({ from, to, activityId: activityId || undefined, poolId: poolId || undefined }),
    [from, to, activityId, poolId],
  )

  useEffect(() => {
    const next = new URLSearchParams()
    if (from) next.set('from', from)
    if (to) next.set('to', to)
    if (activityId) next.set('activityId', activityId)
    if (poolId) next.set('poolId', poolId)
    setSearchParams(next, { replace: true })
  }, [activityId, from, poolId, setSearchParams, to])

  useEffect(() => {
    if (ready) setEvolutionVisible(true)
  }, [ready])

  const overviewQuery = useNatatoriosDashboardOverview(slug, filters)
  const evolutionQuery = useNatatoriosDashboardEvolution(slug, filters, evolutionVisible)
  const lookups = useNatatoriosLookups(slug)

  const overview = overviewQuery.data
  const detail = detailStack[detailStack.length - 1] ?? null

  function openDetail(spec: DashboardDetailSpec) {
    setDetailStack((previous) => [...previous, spec])
  }

  function closeDetail() {
    setDetailStack([])
  }

  function backDetail() {
    setDetailStack((previous) => previous.slice(0, -1))
  }

  function detailEndpoint(type: string, extra?: Record<string, string>) {
    const params = new URLSearchParams()
    params.set('from', from)
    params.set('to', to)
    if (activityId) params.set('activityId', activityId)
    if (poolId) params.set('poolId', poolId)
    for (const [key, value] of Object.entries(extra ?? {})) {
      if (value) params.set(key, value)
    }
    return `/api/admin/${slug}/natatorios/dashboard/detail/${type}?${params.toString()}`
  }

  function openSpec(
    type: string,
    title: string,
    value: string | number,
    valueLabel: string,
    columns: DetailColumn[],
    options?: {
      filters?: DashboardDetailSpec['filters']
      defaultParams?: Record<string, string>
      emptyText?: string
      endpointExtra?: Record<string, string>
      periodLabel?: string
    },
  ) {
    openDetail({
      title,
      value,
      valueLabel,
      periodLabel: options?.periodLabel ?? `Período: ${dateOnly(from)} al ${dateOnly(to)}`,
      endpoint: detailEndpoint(type, options?.endpointExtra),
      columns,
      filters: options?.filters,
      defaultParams: options?.defaultParams,
      emptyText: options?.emptyText,
      exportEnabled: true,
      exportFormat: 'csv',
    })
  }

  const memberColumns: DetailColumn[] = [
    {
      key: 'fullName',
      header: 'Socio',
      render: (row: any) => (
        <div>
          <p className="font-semibold text-slate-800 dark:text-slate-100">{row.fullName}</p>
          <p className="text-[11px] text-slate-400">DNI {row.dni}</p>
        </div>
      ),
    },
    { key: 'status', header: 'Estado', render: (row: any) => statusBadge(row.status) },
    { key: 'joinedOn', header: 'Alta', render: (row: any) => dateOnly(row.joinedOn) },
    { key: 'family', header: 'Grupo familiar', render: (row: any) => row.family ?? '—' },
    { key: 'activeEnrollments', header: 'Inscripciones', render: (row: any) => row.activeEnrollments ?? 0 },
    { key: 'activePlan', header: 'Plan activo', render: (row: any) => row.activePlan ?? '—' },
    { key: 'lastAccess', header: 'Último acceso', render: (row: any) => dateTime(row.lastAccess) },
  ]

  const enrollmentColumns: DetailColumn[] = [
    {
      key: 'memberName',
      header: 'Socio',
      render: (row: any) => (
        <div>
          <p className="font-semibold text-slate-800 dark:text-slate-100">{row.memberName}</p>
          <p className="text-[11px] text-slate-400">DNI {row.dni}</p>
        </div>
      ),
    },
    { key: 'activityName', header: 'Actividad', render: (row: any) => row.activityName },
    { key: 'levelName', header: 'Nivel', render: (row: any) => row.levelName ?? '—' },
    { key: 'scheduleCount', header: 'Horarios', render: (row: any) => row.scheduleCount ?? 0 },
    { key: 'status', header: 'Estado', render: (row: any) => statusBadge(row.status) },
    { key: 'startDate', header: 'Desde', render: (row: any) => dateOnly(row.startDate) },
  ]

  const paymentColumns: DetailColumn[] = [
    {
      key: 'memberName',
      header: 'Socio',
      render: (row: any) => (
        <div>
          <p className="font-semibold text-slate-800 dark:text-slate-100">{row.memberName}</p>
          <p className="text-[11px] text-slate-400">DNI {row.dni}</p>
        </div>
      ),
    },
    { key: 'paidAtUtc', header: 'Fecha', render: (row: any) => dateTime(row.paidAtUtc ?? row.createdAtUtc) },
    { key: 'method', header: 'Medio', render: (row: any) => displayLabel(row.method) },
    { key: 'amount', header: 'Importe', align: 'right', render: (row: any) => money(row.amount, row.currency) },
    { key: 'status', header: 'Estado', render: (row: any) => statusBadge(row.status) },
    { key: 'allocationCount', header: 'Cuotas', render: (row: any) => row.allocationCount ?? 0 },
  ]

  const chargeColumns: DetailColumn[] = [
    {
      key: 'memberName',
      header: 'Socio',
      render: (row: any) => (
        <div>
          <p className="font-semibold text-slate-800 dark:text-slate-100">{row.memberName}</p>
          <p className="text-[11px] text-slate-400">DNI {row.dni}</p>
        </div>
      ),
    },
    { key: 'planName', header: 'Plan', render: (row: any) => row.planName },
    { key: 'period', header: 'Período', render: (row: any) => `${String(row.periodMonth).padStart(2, '0')}/${row.periodYear}` },
    { key: 'dueDate', header: 'Vence', render: (row: any) => dateOnly(row.dueDate) },
    { key: 'totalAmount', header: 'Total', align: 'right', render: (row: any) => money(row.totalAmount, row.currency) },
    { key: 'outstandingAmount', header: 'Saldo', align: 'right', render: (row: any) => money(row.outstandingAmount, row.currency) },
    { key: 'status', header: 'Estado', render: (row: any) => statusBadge(row.status) },
  ]

  const attendanceColumns: DetailColumn[] = [
    {
      key: 'memberName',
      header: 'Socio',
      render: (row: any) => <span className="font-semibold text-slate-800 dark:text-slate-100">{row.memberName}</span>,
    },
    { key: 'activityName', header: 'Actividad', render: (row: any) => row.activityName },
    { key: 'occurrenceDate', header: 'Fecha', render: (row: any) => dateOnly(row.occurrenceDate) },
    { key: 'scheduleDay', header: 'Horario', render: (row: any) => `${row.scheduleDay ?? ''} ${row.scheduleStart?.slice(0, 5) ?? ''}`.trim() || '—' },
    { key: 'status', header: 'Estado', render: (row: any) => statusBadge(row.status) },
    { key: 'recordedBy', header: 'Registrado por', render: (row: any) => row.recordedBy ?? '—' },
  ]

  const occupancyColumns: DetailColumn[] = [
    { key: 'date', header: 'Fecha', render: (row: any) => dateOnly(row.date) },
    { key: 'activityName', header: 'Actividad', render: (row: any) => row.activityName },
    { key: 'schedule', header: 'Horario', render: (row: any) => `${row.startTime?.slice(0, 5) ?? ''}–${row.endTime?.slice(0, 5) ?? ''}` },
    { key: 'poolName', header: 'Pileta', render: (row: any) => row.poolName ?? '—' },
    { key: 'capacity', header: 'Capacidad', align: 'right', render: (row: any) => row.capacity ?? 'Sin cupo' },
    { key: 'occupied', header: 'Ocupado', align: 'right', render: (row: any) => row.occupied ?? 0 },
    { key: 'available', header: 'Disponible', align: 'right', render: (row: any) => row.available ?? '—' },
    { key: 'percentage', header: '%', align: 'right', render: (row: any) => pct(row.percentage) },
  ]

  const accessColumns: DetailColumn[] = [
    { key: 'occurredAtUtc', header: 'Fecha/hora', render: (row: any) => dateTime(row.occurredAtUtc) },
    {
      key: 'memberName',
      header: 'Socio',
      render: (row: any) => (
        <div>
          <p className="font-semibold text-slate-800 dark:text-slate-100">{row.memberName ?? 'Sin socio'}</p>
          <p className="text-[11px] text-slate-400">{row.dni ? `DNI ${row.dni}` : ''}</p>
        </div>
      ),
    },
    { key: 'method', header: 'Método', render: (row: any) => row.method },
    { key: 'result', header: 'Resultado', render: (row: any) => statusBadge(row.result) },
    { key: 'reason', header: 'Motivo', render: (row: any) => row.reason ?? row.reasonCode ?? '—' },
    { key: 'activityName', header: 'Actividad', render: (row: any) => row.activityName ?? '—' },
    { key: 'operatorName', header: 'Operador', render: (row: any) => row.operatorName ?? '—' },
  ]

  const trialColumns: DetailColumn[] = [
    { key: 'prospectName', header: 'Interesado', render: (row: any) => <span className="font-semibold text-slate-800 dark:text-slate-100">{row.prospectName}</span> },
    { key: 'trialDate', header: 'Fecha', render: (row: any) => dateOnly(row.trialDate) },
    { key: 'activityName', header: 'Actividad', render: (row: any) => row.activityName },
    { key: 'status', header: 'Estado', render: (row: any) => statusBadge(row.status) },
    { key: 'paymentStatus', header: 'Pago', render: (row: any) => statusBadge(row.paymentStatus) },
    { key: 'amount', header: 'Importe', align: 'right', render: (row: any) => money(row.amount, row.currency) },
    { key: 'convertedMemberId', header: 'Socio', render: (row: any) => row.convertedMemberId ? 'Convertido' : '—' },
  ]

  const recoveryColumns: DetailColumn[] = [
    { key: 'memberName', header: 'Socio', render: (row: any) => <span className="font-semibold text-slate-800 dark:text-slate-100">{row.memberName}</span> },
    { key: 'originalActivity', header: 'Actividad', render: (row: any) => row.originalActivity },
    { key: 'originalDate', header: 'Fecha original', render: (row: any) => dateOnly(row.originalDate) },
    { key: 'recoveryDate', header: 'Recuperación', render: (row: any) => dateOnly(row.recoveryDate) },
    { key: 'status', header: 'Estado', render: (row: any) => statusBadge(row.status) },
    { key: 'expiresAtUtc', header: 'Vence', render: (row: any) => dateTime(row.expiresAtUtc) },
  ]

  const assessmentColumns: DetailColumn[] = [
    { key: 'memberName', header: 'Socio', render: (row: any) => <span className="font-semibold text-slate-800 dark:text-slate-100">{row.memberName}</span> },
    { key: 'activityName', header: 'Actividad', render: (row: any) => row.activityName },
    { key: 'currentLevel', header: 'Nivel actual', render: (row: any) => row.currentLevel ?? '—' },
    { key: 'recommendedLevel', header: 'Recomendado', render: (row: any) => row.recommendedLevel ?? '—' },
    { key: 'status', header: 'Estado', render: (row: any) => statusBadge(row.status) },
    { key: 'assessmentDate', header: 'Fecha', render: (row: any) => dateOnly(row.assessmentDate) },
  ]

  const credentialColumns: DetailColumn[] = [
    { key: 'memberName', header: 'Socio', render: (row: any) => <span className="font-semibold text-slate-800 dark:text-slate-100">{row.memberName}</span> },
    { key: 'type', header: 'Tipo', render: (row: any) => row.type },
    { key: 'label', header: 'Etiqueta', render: (row: any) => row.label },
    { key: 'issuedAtUtc', header: 'Emitida', render: (row: any) => dateTime(row.issuedAtUtc) },
    { key: 'expiresAtUtc', header: 'Vence', render: (row: any) => dateTime(row.expiresAtUtc) },
    { key: 'lastUsedAtUtc', header: 'Último uso', render: (row: any) => dateTime(row.lastUsedAtUtc) },
    { key: 'isActive', header: 'Estado', render: (row: any) => statusBadge(row.revokedAtUtc ? 'Revocada' : row.isActive ? 'Activa' : 'Inactiva') },
  ]

  const movementColumns: DetailColumn[] = [
    { key: 'memberName', header: 'Socio', render: (row: any) => <span className="font-semibold text-slate-800 dark:text-slate-100">{row.memberName}</span> },
    { key: 'type', header: 'Movimiento', render: (row: any) => row.type },
    { key: 'date', header: 'Fecha', render: (row: any) => dateOnly(row.date) },
    { key: 'newStatus', header: 'Estado resultante', render: (row: any) => row.newStatus ?? '—' },
    { key: 'reason', header: 'Motivo', render: (row: any) => row.reason ?? '—' },
    { key: 'actor', header: 'Usuario', render: (row: any) => row.actor ?? '—' },
  ]

  const freeSwimColumns: DetailColumn[] = [
    { key: 'memberName', header: 'Socio', render: (row: any) => <span className="font-semibold text-slate-800 dark:text-slate-100">{row.memberName}</span> },
    { key: 'reservationDate', header: 'Fecha', render: (row: any) => dateOnly(row.reservationDate) },
    { key: 'schedule', header: 'Horario', render: (row: any) => `${row.startTime?.slice(0, 5) ?? ''}–${row.endTime?.slice(0, 5) ?? ''}` },
    { key: 'poolName', header: 'Pileta', render: (row: any) => row.poolName },
    { key: 'seats', header: 'Lugares', align: 'right', render: (row: any) => row.seats },
    { key: 'status', header: 'Estado', render: (row: any) => statusBadge(row.status) },
  ]

  const submissionColumns: DetailColumn[] = [
    { key: 'payerName', header: 'Socio/Familia', render: (row: any) => <span className="font-semibold text-slate-800 dark:text-slate-100">{row.payerName ?? row.submittedBy}</span> },
    { key: 'createdAtUtc', header: 'Fecha', render: (row: any) => dateTime(row.createdAtUtc) },
    { key: 'itemCount', header: 'Cuotas', render: (row: any) => row.itemCount },
    { key: 'totalAmount', header: 'Total', align: 'right', render: (row: any) => money(row.totalAmount) },
    { key: 'declaredAmount', header: 'Declarado', align: 'right', render: (row: any) => money(row.declaredAmount) },
    { key: 'status', header: 'Estado', render: (row: any) => statusBadge(row.status) },
    { key: 'excessAmount', header: 'Excedente', align: 'right', render: (row: any) => money(row.excessAmount) },
  ]

  const contractColumns: DetailColumn[] = [
    { key: 'memberName', header: 'Socio', render: (row: any) => <span className="font-semibold text-slate-800 dark:text-slate-100">{row.memberName}</span> },
    { key: 'planName', header: 'Plan', render: (row: any) => row.planName },
    { key: 'startDate', header: 'Inicio', render: (row: any) => dateOnly(row.startDate) },
    { key: 'endDate', header: 'Fin', render: (row: any) => dateOnly(row.endDate) },
    { key: 'status', header: 'Estado', render: (row: any) => statusBadge(row.status) },
    { key: 'pendingCharges', header: 'Cuotas pendientes', align: 'right', render: (row: any) => row.pendingCharges },
  ]

  function openMembers(status?: string, value?: number) {
    openSpec(
      'members',
      status ? `Socios · ${status}` : 'Socios activos',
      value ?? overview?.kpis.activeMembers ?? 0,
      'socios',
      memberColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Estado',
            options: [
              { value: 'Active', label: 'Activos' },
              { value: 'Suspended', label: 'Suspendidos' },
              { value: 'Inactive', label: 'Inactivos' },
            ],
          },
        ],
        defaultParams: status ? { status } : undefined,
      },
    )
  }

  function openEnrollments(activity?: string) {
    openSpec(
      'enrollments',
      'Inscripciones activas',
      overview?.kpis.activeEnrollments ?? 0,
      'inscripciones',
      enrollmentColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Estado',
            options: [
              { value: 'Active', label: 'Activas' },
              { value: 'Cancelled', label: 'Canceladas' },
              { value: 'Completed', label: 'Completadas' },
            ],
          },
        ],
        defaultParams: activity ? { activityId: activity } : undefined,
      },
    )
  }

  function openPayments(fromDate = from, toDate = to, value?: string | number) {
    openSpec(
      'payments',
      'Ingresos del período',
      value ?? moneySummary(overview?.kpis.income ?? []),
      'pagos aprobados',
      paymentColumns,
      {
        endpointExtra: fromDate !== from || toDate !== to ? { from: fromDate, to: toDate } : undefined,
        periodLabel: `Período: ${dateOnly(fromDate)} al ${dateOnly(toDate)}`,
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'paymentMethod',
            label: 'Medio de pago',
            options: [
              { value: 'Cash', label: 'Efectivo' },
              { value: 'Transfer', label: 'Transferencia' },
              { value: 'MercadoPago', label: 'Mercado Pago' },
              { value: 'Other', label: 'Otro' },
            ],
          },
        ],
      },
    )
  }

  function openCharges(status?: string, value?: number | string, title?: string) {
    const totalCharges = (overview?.distributions.charges ?? []).reduce((sum, segment) => sum + segment.count, 0)
    openSpec(
      'charges',
      title ?? (status ? `Cuotas · ${status}` : 'Cuotas del período'),
      value ?? totalCharges,
      'cuotas',
      chargeColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Estado',
            options: [
              { value: 'Pending', label: 'Pendientes' },
              { value: 'PartiallyPaid', label: 'Parciales' },
              { value: 'Paid', label: 'Pagadas' },
              { value: 'Overdue', label: 'Vencidas' },
            ],
          },
        ],
        defaultParams: status ? { status } : undefined,
      },
    )
  }

  function openUpcoming() {
    openSpec(
      'charges',
      'Próximos vencimientos',
      overview?.upcoming.total ?? 0,
      'cuotas por vencer',
      chargeColumns,
      {
        endpointExtra: { upcomingDays: '30' },
        filters: [{ kind: 'search', param: 'search', label: 'Búsqueda' }],
        emptyText: 'No hay vencimientos en los próximos 30 días.',
      },
    )
  }

  function openAttendance(status?: string, value?: number) {
    openSpec(
      'attendance',
      status ? `Asistencias · ${status}` : 'Asistencias del período',
      value ?? overview?.operationsToday.attendance ?? 0,
      'registros',
      attendanceColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Estado',
            options: [
              { value: 'Present', label: 'Presentes' },
              { value: 'Absent', label: 'Ausentes' },
              { value: 'JustifiedAbsence', label: 'Justificadas' },
              { value: 'Recovered', label: 'Recuperadas' },
            ],
          },
        ],
        defaultParams: status ? { status } : undefined,
      },
    )
  }

  function openOccupancy(currentPoolId?: string) {
    openSpec(
      'occupancy',
      'Ocupación',
      pct(overview?.kpis.occupancy),
      'ocupación promedio',
      occupancyColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'poolId',
            label: 'Pileta',
            options: lookups.pools.map((pool) => ({ value: pool.id, label: pool.name })),
          },
        ],
        endpointExtra: currentPoolId ? { poolId: currentPoolId } : undefined,
        emptyText: 'No hay horarios con capacidad configurada para el período.',
      },
    )
  }

  function openAccess(result?: string, value?: number) {
    openSpec(
      'access-logs',
      result === 'Denied' ? 'Accesos denegados hoy' : 'Accesos de hoy',
      value ?? overview?.operationsToday.accessAllowed ?? 0,
      'registros',
      accessColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Resultado',
            options: [
              { value: 'Allowed', label: 'Permitidos' },
              { value: 'Denied', label: 'Denegados' },
            ],
          },
        ],
        defaultParams: result ? { status: result } : undefined,
      },
    )
  }

  function openTrials(status?: string, value?: number, paymentStatus?: string, title?: string) {
    openSpec(
      'trials',
      title ?? (status ? `Clases de prueba · ${status}` : 'Clases de prueba'),
      value ?? overview?.capture.trialsPending ?? 0,
      'pruebas',
      trialColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Estado',
            options: [
              { value: 'Pending', label: 'Pendientes' },
              { value: 'Confirmed', label: 'Confirmadas' },
              { value: 'Attended', label: 'Asistió' },
              { value: 'NoShow', label: 'Ausente' },
              { value: 'Converted', label: 'Convertidas' },
            ],
          },
        ],
        defaultParams: status || paymentStatus
          ? { ...(status ? { status } : {}), ...(paymentStatus ? { paymentStatus } : {}) }
          : undefined,
      },
    )
  }

  function openRecoveries(status?: string, value?: number) {
    openSpec(
      'recoveries',
      status ? `Recuperaciones · ${status}` : 'Recuperaciones',
      value ?? overview?.capture.recoveriesPending ?? 0,
      'recuperaciones',
      recoveryColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Estado',
            options: [
              { value: 'Pending', label: 'Pendientes' },
              { value: 'Approved', label: 'Aprobadas' },
              { value: 'Used', label: 'Usadas' },
              { value: 'Rejected', label: 'Rechazadas' },
            ],
          },
        ],
        defaultParams: status ? { status } : undefined,
      },
    )
  }

  function openAssessments(status?: string, value?: number) {
    openSpec(
      'assessments',
      status ? `Evaluaciones · ${status}` : 'Evaluaciones',
      value ?? overview?.capture.assessmentsPending ?? 0,
      'evaluaciones',
      assessmentColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Estado',
            options: [
              { value: 'Submitted', label: 'Pendientes' },
              { value: 'Approved', label: 'Aprobadas' },
              { value: 'Rejected', label: 'Rechazadas' },
              { value: 'Draft', label: 'Borradores' },
            ],
          },
        ],
        defaultParams: status ? { status } : undefined,
      },
    )
  }

  function openCredentials(status?: string, value?: number) {
    openSpec(
      'credentials',
      status ? `Credenciales · ${status}` : 'Credenciales',
      value ?? 0,
      'credenciales',
      credentialColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Estado',
            options: [
              { value: 'active', label: 'Activas' },
              { value: 'expired', label: 'Vencidas' },
              { value: 'revoked', label: 'Revocadas' },
            ],
          },
        ],
        defaultParams: status ? { status } : undefined,
      },
    )
  }

  function openFreeSwim() {
    openSpec(
      'free-swim',
      'Reservas de natación libre',
      overview?.operationsToday.freeSwimReservations ?? 0,
      'reservas de hoy',
      freeSwimColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Estado',
            options: [
              { value: 'Confirmed', label: 'Confirmadas' },
              { value: 'CheckedIn', label: 'Ingresadas' },
              { value: 'Cancelled', label: 'Canceladas' },
              { value: 'NoShow', label: 'Ausentes' },
            ],
          },
        ],
      },
    )
  }

  function openSubmissions(status?: string, value?: number) {
    openSpec(
      'payment-submissions',
      'Comprobantes pendientes',
      value ?? 0,
      'solicitudes',
      submissionColumns,
      {
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Estado',
            options: [
              { value: 'PendingReview', label: 'Pendientes' },
              { value: 'Approved', label: 'Aprobadas' },
              { value: 'Rejected', label: 'Rechazadas' },
            ],
          },
        ],
        defaultParams: status ? { status } : undefined,
      },
    )
  }

  function openContracts(value?: number) {
    const today = TODAY
    const until = new Date()
    until.setDate(until.getDate() + 30)
    openSpec(
      'contracts',
      'Contratos por vencer',
      value ?? 0,
      'contratos',
      contractColumns,
      {
        filters: [{ kind: 'search', param: 'search', label: 'Búsqueda' }],
        defaultParams: {
          from: today,
          to: until.toISOString().slice(0, 10),
          status: 'Active',
        },
      },
    )
  }

  function openAlert(alert: NatatoriosDashboardAlert) {
    switch (alert.type) {
      case 'ChargeOverdue':
        openCharges('Overdue', alert.count, 'Cuotas vencidas')
        break
      case 'PaymentSubmissionPending':
        openSubmissions('PendingReview', alert.count)
        break
      case 'TrialPaidWithoutCapacity':
        openTrials('Pending', alert.count, 'PaidWithoutCapacity', 'Pruebas pagadas sin cupo')
        break
      case 'RecoveryPending':
        openRecoveries('Pending', alert.count)
        break
      case 'AssessmentPending':
        openAssessments('Submitted', alert.count)
        break
      case 'CredentialExpiring':
        openCredentials('active', alert.count)
        break
      case 'EnrollmentWithoutSchedule':
        openDetail({
          title: 'Inscripciones sin horario',
          value: alert.count,
          valueLabel: 'inscripciones',
          endpoint: detailEndpoint('enrollments', { withoutSchedule: 'true', status: 'Active' }),
          columns: enrollmentColumns,
          emptyText: 'Todas las inscripciones activas tienen horario.',
          exportEnabled: true,
          exportFormat: 'csv',
        })
        break
      case 'ContractExpiring':
        openContracts(alert.count)
        break
      case 'AccessDeniedToday':
        openAccess('Denied', alert.count)
        break
      default:
        break
    }
  }

  function openScore() {
    if (!overview) return
    const generalState: GeneralStateData = {
      score: overview.score.value,
      estado: overview.score.label,
      severity: overview.score.severity,
      hasData: overview.score.hasData,
      description: overview.score.factors.map(
        (factor) => `${factor.name}: ${factor.value == null ? '—' : `${factor.value.toFixed(1)}%`}`,
      ),
      factors: overview.score.factors.map((factor) => ({
        name: factor.name,
        hasData: factor.value != null,
        value: factor.value ?? 0,
        weight: factor.weight,
        effectiveWeight: factor.effectiveWeight,
        contribution: factor.contribution,
        status: factor.status,
      })),
      penalties: overview.score.penalties.map((penalty) => ({
        type: penalty.type,
        description: penalty.description,
        count: penalty.count,
        points: penalty.points,
        maxPoints: penalty.maxPoints,
      })),
    }

    openDetail({
      title: 'Estado operativo',
      value: overview.score.value,
      valueLabel: '/ 100',
      endpoint: '',
      columns: [],
      kind: 'general-state',
      generalState,
      exportEnabled: false,
    })
  }

  function openIncomePoint(period: string) {
    const range = monthRange(period)
    if (!range) return
    openSpec(
      'payments',
      `Ingresos · ${period}`,
      moneySummary(overview?.kpis.income ?? []),
      'pagos aprobados',
      paymentColumns,
      {
        endpointExtra: range,
        periodLabel: `Período: ${dateOnly(range.from)} al ${dateOnly(range.to)}`,
        filters: [{ kind: 'search', param: 'search', label: 'Búsqueda' }],
      },
    )
  }

  function openMovementPoint(period: string) {
    const range = monthRange(period)
    if (!range) return
    openSpec(
      'member-movements',
      `Altas y bajas · ${period}`,
      overview?.kpis.newMembers ?? 0,
      'altas del período',
      movementColumns,
      {
        endpointExtra: range,
        periodLabel: `Período: ${dateOnly(range.from)} al ${dateOnly(range.to)}`,
        filters: [
          { kind: 'search', param: 'search', label: 'Búsqueda' },
          {
            kind: 'select',
            param: 'status',
            label: 'Tipo',
            options: [
              { value: 'Alta', label: 'Altas' },
              { value: 'Baja', label: 'Bajas/suspensiones' },
            ],
          },
        ],
      },
    )
  }

  if (overviewQuery.isError) {
    return (
      <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
        <div className="flex flex-col gap-2">
          <p>No se pudo cargar el panel de Natatorios.</p>
          <p className="text-xs">{getApiError(overviewQuery.error)}</p>
          <Button variant="outline" size="sm" onClick={() => void overviewQuery.refetch()}>
            <RefreshCcw className="h-3.5 w-3.5" /> Reintentar
          </Button>
        </div>
      </Card>
    )
  }

  if (!overview && overviewQuery.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[1, 2, 3, 4].map((key) => (
          <div key={key} className="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        ))}
      </div>
    )
  }

  if (!overview) {
    return <EmptyState title="Sin datos" description="No hay información disponible para el período seleccionado." />
  }

  const primaryIncome = overview.kpis.income[0]
  const hasAnyCapability = Object.values(overview.capabilities).some(Boolean)

  return (
    <div className="flex min-w-0 w-full flex-col gap-4 pb-8">
      <header className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-[28px]">
            Inicio
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {activeCompany?.name ?? 'Natatorios'} · Resumen operativo de la institución
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            Actualizado {dateTime(overview.generatedAtUtc)}
          </span>
          <Button variant="outline" size="sm" onClick={() => void overviewQuery.refetch()} loading={overviewQuery.isFetching}>
            <RefreshCcw className="h-3.5 w-3.5" /> Actualizar
          </Button>
        </div>
      </header>

      {!hasAnyCapability && (
        <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300">
          El usuario no tiene permisos sobre los módulos operativos. El dashboard sólo muestra lo que puede consultar.
        </Card>
      )}

      <ScoreCard score={overview.score} onClick={openScore} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          icon={<Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
          label="Socios activos"
          value={overview.kpis.activeMembers}
          variation={overview.kpis.newMembers > 0 ? `+${overview.kpis.newMembers}` : null}
          variationLabel="altas del período"
          color="indigo"
          onClick={() => openMembers('Active', overview.kpis.activeMembers)}
          tooltip="Socios con estado activo. Click para ver el detalle."
          isSport
        />
        <KpiCard
          icon={<ClipboardList className="h-5 w-5 text-blue-600 dark:text-blue-400" />}
          label="Inscripciones activas"
          value={overview.kpis.activeEnrollments}
          variationLabel={`${overview.kpis.enrolledMembers} socios`}
          color="blue"
          onClick={() => openEnrollments()}
          tooltip="Inscripciones vigentes a actividades. Click para ver el detalle."
          isSport
        />
        <KpiCard
          icon={<CircleDollarSign className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
          label="Ingresos"
          value={moneySummary(overview.kpis.income)}
          variationLabel={primaryIncome ? primaryIncome.currency : undefined}
          color="emerald"
          onClick={() => openPayments()}
          tooltip={`Pagos aprobados del período. ${moneyTooltip(overview.kpis.income)}`}
          isSport
        />
        <KpiCard
          icon={<Wallet className="h-5 w-5 text-rose-600 dark:text-rose-400" />}
          label="Deuda actual"
          value={moneySummary(overview.kpis.debt)}
          variationLabel={`${overview.kpis.debtMembers} socios`}
          color="rose"
          onClick={() => openCharges(undefined, overview.kpis.debtMembers, 'Deuda actual')}
          tooltip={`Saldo pendiente actual. ${moneyTooltip(overview.kpis.debt)}`}
          isSport
        />
        <KpiCard
          icon={<Gauge className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />}
          label="Ocupación"
          value={pct(overview.kpis.occupancy)}
          variationLabel="promedio del período"
          color="blue"
          onClick={() => openOccupancy()}
          tooltip="Ocupación promedio de las franjas con cupo configurado."
          isSport
        />
        <KpiCard
          icon={<TrendingUp className="h-5 w-5 text-violet-600 dark:text-violet-400" />}
          label="Cobranza"
          value={pct(overview.kpis.collectionRate)}
          variationLabel={overview.kpis.billingCurrency}
          color="violet"
          onClick={() => openCharges(undefined, overview.kpis.collectionRate ?? 0, 'Cobranza del período')}
          tooltip={`Cobrado sobre facturado: ${money(overview.kpis.collectedOnBilledAmount, overview.kpis.billingCurrency)} / ${money(overview.kpis.billedAmount, overview.kpis.billingCurrency)}`}
          isSport
        />
      </div>

      <Card className="flex flex-col gap-3 p-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-wrap items-end gap-3">
          <div className="min-w-[220px]">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">Período</label>
            <DateRangePicker
              from={from}
              to={to}
              onChange={({ from: nextFrom, to: nextTo }) => {
                setFrom(nextFrom)
                setTo(nextTo)
              }}
            />
          </div>
          <div className="min-w-[160px]">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">Actividad</label>
            <Select value={activityId} onChange={(event) => setActivityId(event.target.value)}>
              <option value="">Todas</option>
              {lookups.activities.map((activity) => (
                <option key={activity.id} value={activity.id}>{activity.name}</option>
              ))}
            </Select>
          </div>
          <div className="min-w-[160px]">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">Pileta</label>
            <Select value={poolId} onChange={(event) => setPoolId(event.target.value)}>
              <option value="">Todas</option>
              {lookups.pools.map((pool) => (
                <option key={pool.id} value={pool.id}>{pool.name}</option>
              ))}
            </Select>
          </div>
        </div>
        <p className="text-[11px] text-slate-400 dark:text-slate-500">
          {overview.occupancyRangeClamped
            ? 'La ocupación del período se limita a los últimos 62 días.'
            : 'Actualización automática cada 60 segundos mientras la pestaña está visible.'}
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DonutCard
          title="Socios"
          icon={<Users className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
          segments={overview.distributions.members}
          centerLabel="socios"
          centerValue={overview.kpis.activeMembers}
          onClick={() => openMembers()}
          onSegment={(segment) => {
            const status = segment.label === 'Activos' ? 'Active' : segment.label === 'Suspendidos' ? 'Suspended' : segment.label === 'Inactivos' ? 'Inactive' : undefined
            openMembers(status, segment.count)
          }}
        />
        <DonutCard
          title="Cuotas"
          icon={<CreditCard className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
          segments={overview.distributions.charges}
          centerLabel="cuotas"
          onClick={() => openCharges()}
          onSegment={(segment) => {
            const status = segment.label === 'Pagadas' ? 'Paid' : segment.label === 'Parciales' ? 'PartiallyPaid' : segment.label === 'Pendientes' ? 'Pending' : segment.label === 'Vencidas' ? 'Overdue' : undefined
            openCharges(status, segment.count, `Cuotas · ${segment.label}`)
          }}
        />
        <DonutCard
          title="Inscripciones por actividad"
          icon={<ClipboardList className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />}
          segments={overview.distributions.enrollmentsByActivity}
          centerLabel="inscripciones"
          onClick={() => openEnrollments()}
          onSegment={(segment) => openEnrollments(segment.key)}
        />
        <DonutCard
          title="Asistencias"
          icon={<CalendarCheck className="h-4 w-4 text-violet-600 dark:text-violet-400" />}
          segments={overview.distributions.attendance}
          centerLabel="registros"
          onClick={() => openAttendance()}
          onSegment={(segment) => {
            const status = segment.label === 'Presentes' ? 'Present' : segment.label === 'Ausentes' ? 'Absent' : segment.label === 'Justificadas' ? 'JustifiedAbsence' : segment.label === 'Recuperadas' ? 'Recovered' : undefined
            openAttendance(status, segment.count)
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="flex flex-col p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Ingresos · últimos 12 meses</h2>
            <span className="text-[10px] font-semibold text-slate-400">Click en un punto para ver el mes</span>
          </div>
          <LineChartWidget
            data={(evolutionQuery.data?.income ?? []).map((point) => ({ period: point.period, value: point.value }))}
            title=""
            color="#10b981"
            format="currency"
            loading={evolutionQuery.isLoading}
            error={evolutionQuery.isError}
            onGeneralClick={() => openPayments()}
            onPointClick={(point) => openIncomePoint(point.period)}
            isSport
          />
        </Card>
        <Card className="flex flex-col p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Altas y bajas · últimos 12 meses</h2>
            <span className="text-[10px] font-semibold text-slate-400">Altas y bajas/suspensiones</span>
          </div>
          <MembersEvolutionChart
            joined={evolutionQuery.data?.membersJoined ?? []}
            left={evolutionQuery.data?.membersLeft ?? []}
            loading={evolutionQuery.isLoading}
            error={evolutionQuery.isError}
            onPointClick={openMovementPoint}
          />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <OperationsCard
          overview={overview}
          onAccess={openAccess}
          onAttendance={openAttendance}
          onFreeSwim={openFreeSwim}
          onTrials={openTrials}
          onOccupancy={() => openOccupancy()}
        />
        <CaptureCard overview={overview} onTrials={openTrials} onRecoveries={openRecoveries} onAssessments={openAssessments} />
        <AlertsCard alerts={overview.alerts} onOpen={openAlert} onOpenAll={() => setAllAlertsOpen(true)} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="flex flex-col gap-3 p-4 xl:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Ocupación por horario · hoy</h2>
            <button
              type="button"
              onClick={() => openOccupancy()}
              className="rounded text-[11px] font-semibold text-blue-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-blue-400"
            >
              Ver detalle
            </button>
          </div>
          {overview.occupancy.todayBySchedule.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">Sin horarios con capacidad configurada para hoy.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {overview.occupancy.todayBySchedule.map((schedule) => (
                <button
                  key={schedule.scheduleId}
                  type="button"
                  onClick={() => openOccupancy()}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-1 py-1 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:hover:bg-white/5"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {schedule.activityName} · {schedule.timeLabel}
                      </p>
                      <p className="shrink-0 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {schedule.occupied}/{schedule.capacity} · {pct(schedule.percentage)}
                      </p>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${schedule.percentage >= 90 ? 'bg-rose-500' : schedule.percentage >= 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, Math.max(0, schedule.percentage))}%` }}
                      />
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-slate-400">{schedule.poolName || 'Sin pileta'}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          {overview.occupancy.todayByPool.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
              {overview.occupancy.todayByPool.map((pool) => (
                <button
                  key={pool.poolId}
                  type="button"
                  onClick={() => openOccupancy(pool.poolId)}
                  className="rounded-full border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-white/5"
                >
                  {pool.poolName}: {pct(pool.percentage)}
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="flex flex-col gap-2 p-4 xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Próximos vencimientos</h2>
            <button
              type="button"
              onClick={openUpcoming}
              className="rounded text-[11px] font-semibold text-blue-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-blue-400"
            >
              Ver todos
            </button>
          </div>
          {overview.upcoming.items.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">No hay vencimientos en los próximos 30 días.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400 dark:border-slate-700">
                    <th className="py-2 font-bold">Socio</th>
                    <th className="py-2 font-bold">Plan</th>
                    <th className="py-2 font-bold">Vence</th>
                    <th className="py-2 text-right font-bold">Saldo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {overview.upcoming.items.map((item) => (
                    <tr key={item.chargeId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2 pr-2 font-semibold text-slate-700 dark:text-slate-200">{item.memberName}</td>
                      <td className="py-2 pr-2 text-slate-500 dark:text-slate-400">{item.planName}</td>
                      <td className="py-2 pr-2 text-slate-500 dark:text-slate-400">{dateOnly(item.dueDate)}</td>
                      <td className="py-2 text-right font-semibold text-slate-700 dark:text-slate-200">
                        {money(item.outstandingAmount, item.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-auto text-[10px] text-slate-400">
            Total por vencer: {money(overview.upcoming.items.reduce((sum, item) => sum + item.outstandingAmount, 0))}
          </p>
        </Card>
      </div>

      <DashboardDetailModal
        open={!!detail}
        onClose={closeDetail}
        spec={detail}
        onBack={detailStack.length > 1 ? backDetail : undefined}
      />

      <Modal
        open={allAlertsOpen}
        onClose={() => setAllAlertsOpen(false)}
        title="Pendientes administrativos"
        description="Seleccioná una alerta para abrir su detalle."
        className="sm:max-w-2xl"
      >
        <div className="flex flex-col gap-2 p-1">
          {overview.alerts.map((alert) => (
            <button
              key={alert.type}
              type="button"
              onClick={() => {
                setAllAlertsOpen(false)
                openAlert(alert)
              }}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:border-slate-700 dark:hover:bg-white/5"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{alert.label}</span>
                <span className="block text-[11px] text-slate-400">
                  {alert.severity === 'critical' ? 'Crítica' : alert.severity === 'high' ? 'Alta' : 'Media'}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                {alert.amount != null && <span>{money(alert.amount, alert.currency ?? 'ARS')}</span>}
                <span>{alert.count}</span>
              </span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}

function ScoreCard({
  score,
  onClick,
}: {
  score: {
    hasData: boolean
    partial: boolean
    value: number
    label: string
    severity: string
    factors: Array<{ name: string; value: number | null; weight: number; contribution: number; status: string }>
    penalties: Array<{ description: string; points: number }>
  }
  onClick: () => void
}) {
  const color = score.severity === 'ok' ? '#22c55e' : score.severity === 'warning' ? '#f59e0b' : score.severity === 'danger' ? '#ef4444' : '#94a3b8'
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-xl border border-violet-200 bg-gradient-to-br from-white to-violet-50/70 px-4 py-4 text-left shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 focus-visible:ring-offset-2 dark:border-[rgba(139,92,246,0.4)] dark:from-[#111C30] dark:via-[#16203A] dark:to-[#1B1736] dark:focus-visible:ring-offset-slate-900 sm:px-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
          <svg className="absolute inset-0 h-20 w-20 -rotate-90" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="34" fill="none" strokeWidth="6" className="text-slate-200 dark:text-slate-700" stroke="currentColor" />
            {score.hasData && (
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke={color}
                strokeWidth="6"
                strokeDasharray={`${(score.value / 100) * (2 * Math.PI * 34)} ${2 * Math.PI * 34}`}
                strokeLinecap="round"
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold leading-none" style={{ color: score.hasData ? color : undefined }}>
              {score.hasData ? score.value : '—'}
            </span>
            {score.hasData && <span className="mt-0.5 text-[10px] font-semibold text-slate-400">/ 100</span>}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Estado operativo del natatorio</h2>
            {score.partial && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-700/60 dark:text-slate-300">
                Índice parcial
              </span>
            )}
          </div>
          <p className={`mt-1 text-sm font-semibold ${score.hasData ? (score.severity === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : score.severity === 'warning' ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400') : 'text-slate-400'}`}>
            {score.label}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {score.factors.map((factor) => `${factor.name}: ${factor.value == null ? '—' : `${factor.value.toFixed(0)}%`}`).join(' · ')}
          </p>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-x-5 gap-y-1 text-[11px] sm:grid-cols-3 lg:max-w-[360px]">
          {score.factors.map((factor) => (
            <div key={factor.name}>
              <p className="font-semibold text-slate-500 dark:text-slate-400">{factor.name}</p>
              <p className="text-base font-extrabold text-slate-900 dark:text-white">
                {factor.value == null ? '—' : `${factor.value.toFixed(0)}%`}
              </p>
            </div>
          ))}
        </div>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" />
      </div>
    </button>
  )
}

function DonutCard({
  title,
  icon,
  segments,
  centerLabel,
  centerValue,
  onClick,
  onSegment,
}: {
  title: string
  icon: ReactNode
  segments: NatatoriosDashboardSegment[]
  centerLabel: string
  centerValue?: number
  onClick: () => void
  onSegment: (segment: NatatoriosDashboardSegment) => void
}) {
  const data = segmentData(segments)
  const rows = data.map((item) => ({
    name: item.label,
    value: item.count,
    percentage: item.percentage,
  }))
  return (
    <div className="min-w-0">
      <DonutChart
        data={data}
        title={title}
        centerLabel={centerLabel}
        centerValue={centerValue}
        rows={rows}
        onGeneralClick={onClick}
        onSegmentClick={(segment) => {
          const match = segments.find((item) => item.label === segment.label)
          if (match) onSegment(match)
        }}
        onRowClick={(row) => {
          const match = segments.find((item) => item.label === row.name)
          if (match) onSegment(match)
        }}
        isSport
        icon={icon}
        sportColors={SEGMENT_COLORS}
      />
    </div>
  )
}

function OperationsCard({
  overview,
  onAccess,
  onAttendance,
  onFreeSwim,
  onTrials,
  onOccupancy,
}: {
  overview: ReturnType<typeof useNatatoriosDashboardOverview>['data']
  onAccess: (result?: string, value?: number) => void
  onAttendance: (status?: string, value?: number) => void
  onFreeSwim: () => void
  onTrials: (status?: string, value?: number) => void
  onOccupancy: () => void
}) {
  if (!overview) return null
  const operations = overview.operationsToday
  return (
    <Card className="flex flex-col gap-2 p-4">
      <div className="flex items-center gap-2">
        <ScanLine className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Operación de hoy</h2>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <MetricButton label="Accesos" value={operations.accessAllowed} onClick={() => onAccess('Allowed', operations.accessAllowed)} />
        <MetricButton label="Denegados" value={operations.accessDenied} tone="danger" onClick={() => onAccess('Denied', operations.accessDenied)} />
        <MetricButton label="Asistencias" value={operations.attendance} onClick={() => onAttendance(undefined, operations.attendance)} />
        <MetricButton label="Reservas libres" value={operations.freeSwimReservations} onClick={onFreeSwim} />
        <MetricButton label="Pruebas" value={operations.trials} onClick={() => onTrials(undefined, operations.trials)} />
        <MetricButton label="Ocupación ahora" value={pct(operations.occupancyNow)} onClick={onOccupancy} />
      </div>
      {operations.includeManualAccess && (
        <MetricButton label="Ingresos manuales" value={operations.accessManual} onClick={() => onAccess()} />
      )}
    </Card>
  )
}

function CaptureCard({
  overview,
  onTrials,
  onRecoveries,
  onAssessments,
}: {
  overview: ReturnType<typeof useNatatoriosDashboardOverview>['data']
  onTrials: (status?: string, value?: number, paymentStatus?: string, title?: string) => void
  onRecoveries: (status?: string, value?: number) => void
  onAssessments: (status?: string, value?: number) => void
}) {
  if (!overview) return null
  const capture = overview.capture
  return (
    <Card className="flex flex-col gap-2 p-4">
      <div className="flex items-center gap-2">
        <ClipboardCheck className="h-4 w-4 text-violet-600 dark:text-violet-400" />
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Captación y recuperaciones</h2>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <MetricButton label="Pruebas pendientes" value={capture.trialsPending} onClick={() => onTrials('Pending', capture.trialsPending)} />
        <MetricButton label="Confirmadas" value={capture.trialsConfirmed} onClick={() => onTrials('Confirmed', capture.trialsConfirmed)} />
        <MetricButton label="Convertidas (mes)" value={capture.trialsConverted} onClick={() => onTrials('Converted', capture.trialsConverted)} />
        <MetricButton label="Pagadas sin cupo" value={capture.trialsPaidWithoutCapacity} tone="danger" onClick={() => onTrials('Pending', capture.trialsPaidWithoutCapacity, 'PaidWithoutCapacity', 'Pruebas pagadas sin cupo')} />
        <MetricButton label="Recuperaciones pend." value={capture.recoveriesPending} onClick={() => onRecoveries('Pending', capture.recoveriesPending)} />
        <MetricButton label="Evaluaciones pend." value={capture.assessmentsPending} onClick={() => onAssessments('Submitted', capture.assessmentsPending)} />
      </div>
    </Card>
  )
}

function AlertsCard({
  alerts,
  onOpen,
  onOpenAll,
}: {
  alerts: NatatoriosDashboardAlert[]
  onOpen: (alert: NatatoriosDashboardAlert) => void
  onOpenAll: () => void
}) {
  return (
    <Card className="flex flex-col gap-2 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Pendientes</h2>
        </div>
        {alerts.length > 5 && (
          <button type="button" onClick={onOpenAll} className="rounded text-[11px] font-semibold text-blue-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-blue-400">
            Ver todos
          </button>
        )}
      </div>
      {alerts.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">No hay pendientes administrativos.</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {alerts.slice(0, 5).map((alert) => (
            <button
              key={alert.type}
              type="button"
              onClick={() => onOpen(alert)}
              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition hover:brightness-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:hover:bg-white/5 dark:hover:brightness-100 ${
                alert.severity === 'critical'
                  ? 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/20'
                  : alert.severity === 'high'
                    ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/20'
                    : 'border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/40'
              }`}
            >
              <span className="min-w-0 truncate text-[11px] font-semibold text-slate-700 dark:text-slate-200">{alert.label}</span>
              <span className="flex shrink-0 items-center gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {alert.amount != null && <span>{money(alert.amount, alert.currency ?? 'ARS')}</span>}
                <span>{alert.count}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </Card>
  )
}

function MetricButton({
  label,
  value,
  onClick,
  tone,
}: {
  label: string
  value: string | number
  onClick: () => void
  tone?: 'danger'
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-2 text-left transition hover:border-slate-300 hover:bg-white active:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-slate-500 dark:hover:bg-white/5 dark:active:bg-white/10 dark:focus-visible:ring-offset-slate-900"
    >
      <span className="text-[10px] font-semibold leading-tight text-slate-500 dark:text-slate-400">{label}</span>
      <span className={`text-lg font-extrabold leading-tight ${tone === 'danger' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
        {value}
      </span>
    </button>
  )
}
