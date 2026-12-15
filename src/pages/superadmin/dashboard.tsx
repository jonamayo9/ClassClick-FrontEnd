import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Building2,
  CreditCard,
  Download,
  Plus,
  Receipt,
  RefreshCw,
  ScrollText,
  Server,
  Users,
} from 'lucide-react'
import { apiService, getApiError } from '@/lib/api'
import { Modal } from '@/components/ui/modal'
import { useSuperAdminFilters, SUPERADMIN_VERTICALS } from '@/components/layouts/superadmin-filters'
import { normalizeInvoiceStatus } from './billing.types'

interface DashboardOverview {
  totalCompanies: number
  activeCompanies: number
  groupCompanies: number
  childCompanies: number
  totalUsers: number
  activeUsers: number
  activeAdmins: number
  activeMemberships: number
  pendingBillingInvoices: number
  overdueBillingInvoices: number
  underReviewProofs: number
  billedCurrentMonth: number
  billingExclusions: number
  auditEventsLast24h: number
  connectedMercadoPagoAccounts: number
  generatedAtUtc: string
  totalStudents?: number
  activeStudents?: number
  activeTeachers?: number
  activeGuardians?: number
  outstandingBillingAmount?: number
  suspendedCompanies?: number
  clickyEnabledCompanies?: number
  clickyEstimatedCostCurrentMonth?: number
  clickyMonthlyBudget?: number | null
  clickyCurrency?: string
  failedWebhookEventsLast30d?: number
  criticalAuditEventsLast30d?: number
  pendingNatatoriosGeneralAdmin?: number
  dau?: number
  wau?: number
  mau?: number
  sessionEventsLast24h?: number
  sessionEventsLast7d?: number
  sessionEventsLast30d?: number
  activeUsersByRole?: Record<string, number>
  clickyTokensCurrentMonth?: number
  clickyRequestsCurrentMonth?: number
  clickyInputTokensCurrentMonth?: number
  clickyOutputTokensCurrentMonth?: number
  clickyUsageByProvider?: ClickyUsageBreakdownItem[]
  clickyUsageBySource?: ClickyUsageBreakdownItem[]
  currentMonthInvoicesCount?: number
  currentMonthInvoices?: DashboardInvoiceItem[]
  outstandingInvoicesCount?: number
  outstandingInvoices?: DashboardInvoiceItem[]
  recentFailedWebhooks?: FailedWebhookItem[]
}

interface ClickyUsageBreakdownItem {
  key: string
  requests: number
  tokens: number
  cost: number
}

interface DashboardInvoiceItem {
  invoiceId: string
  companyId: string
  companyName: string
  invoiceNumber: string
  periodYear: number
  periodMonth: number
  totalAmount: number
  currency: string
  status: string
  dueDateUtc: string
  issuedAtUtc?: string | null
}

interface FailedWebhookItem {
  id: string
  providerEventId?: string | null
  paymentId?: string | null
  type?: string | null
  action?: string | null
  error?: string | null
  receivedAtUtc: string
}

interface StorageContainerUsage {
  container: string
  sizeBytes: number
  blobCount: number
}

interface StorageUsage {
  provider: string
  available: boolean
  error?: string | null
  totalSizeBytes: number
  totalBlobCount: number
  computedAtUtc: string
  containers: StorageContainerUsage[]
}

type KpiDetailKey =
  | 'companies'
  | 'students'
  | 'users'
  | 'billing'
  | 'debt'
  | 'clicky'
  | 'errors'
  | 'alerts'
  | 'dau'
  | 'wau'
  | 'mau'
  | 'clickyTokens'
  | 'storage'

interface DashboardAlert {
  id: string
  category: string
  title: string
  detail: string
  at?: string | null
  severity: 'Alta' | 'Media'
  actionLabel: string
  action: () => void
}

interface AuditItem {
  id: string
  sequence: number
  companyId?: string | null
  actorUserId?: string | null
  actorRole?: string | null
  category: string
  severity: string
  action: string
  summary: string
  createdAtUtc: string
}

interface AuditPage {
  items: AuditItem[]
  total: number
}

interface MonitoringCompany {
  companyId: string
  name: string
  slug: string
  isActive: boolean
  status: string
  vertical?: string | null
  structureType: string
  activeMemberships: number
  totalMemberships?: number
  pendingInvoices: number
  overdueInvoices: number
  exclusionsCount: number
  enabledModulesCount: number
  createdAtUtc?: string
}

interface BillingInvoiceItem {
  id: string
  companyId: string
  periodYear: number
  periodMonth: number
  totalAmount: number
  amount?: number
  currency?: string
  status: string | number
}

interface InfrastructureStatus {
  api: string
  database: string
  serverResources: string
  connectedMercadoPagoAccounts: number
  webhookEventsLast24h: number
  failedWebhookEventsLast24h: number
  auditEventsLast24h: number
  storageConfigured?: boolean
  storageProvider?: string
  schedulerRunning?: boolean
  schedulerLastCycleAtUtc?: string | null
  schedulerLastSuccessAtUtc?: string | null
  schedulerLastAlertRunAtUtc?: string | null
  schedulerCycles?: number
  schedulerSent?: number
  schedulerLastError?: string | null
  jobsPending?: number
  jobsProcessing?: number
  jobsFailedLast24h?: number
  lastJobFinishedAtUtc?: string | null
  checkedAtUtc: string
}

interface AttentionItem {
  invoiceId: string
  proofId?: string | null
  companyName: string
  period: string
  totalOriginal: number
  totalExpected: number
  submittedAtUtc?: string | null
  dueDateUtc: string
  daysOverdue?: number
}

interface Attention {
  pendingProofs: AttentionItem[]
  overdueInvoices: AttentionItem[]
}

interface PendingNatatoriosResponse {
  items?: Array<{ companyId: string; companyName: string; companySlug: string; adminCount: number }>
  totalCount?: number
}

interface AdminListItem {
  id: string
  firstName: string
  lastName: string
  email: string
  isActive: boolean
  createdAtUtc?: string
}

interface GroupItem {
  companyId: string
  name: string
  children?: Array<{ id: string }>
}

const ARS = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
const NUM = new Intl.NumberFormat('es-AR')

function fmtMoney(value: number) {
  return ARS.format(Number(value) || 0)
}

function fmtUsd(value: number, currency = 'USD') {
  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value) || 0)
  } catch {
    return `USD ${(Number(value) || 0).toFixed(2)}`
  }
}

function fmtNum(value: number) {
  return NUM.format(Number(value) || 0)
}

function fmtDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function fmtBytes(value?: number | null) {
  const bytes = Number(value) || 0
  if (bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const amount = bytes / 1024 ** index
  return `${amount.toLocaleString('es-AR', { maximumFractionDigits: index === 0 ? 0 : 2 })} ${units[index]}`
}

function fmtPct(part: number, total: number) {
  if (!total) return '0%'
  return `${Math.round((Math.max(0, part) / total) * 100)}%`
}

function fmtPeriod(year?: number, month?: number) {
  if (!year || !month) return '—'
  return `${String(month).padStart(2, '0')}/${year}`
}

function fmtDateTime(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${fmtDate(value)} ${date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}`
}

function relativeTime(value?: string | null) {
  if (!value) return 'Sin fecha'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const diffMs = Date.now() - date.getTime()
  if (diffMs < 0) return 'Programado'
  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 60) return `Hace ${Math.max(1, minutes)} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `Hace ${hours} h`
  return `Hace ${Math.floor(hours / 24)} d`
}

function shortPeriodLabel(year: number, month: number) {
  const formatted = new Date(year, Math.max(0, month - 1), 1).toLocaleDateString('es-AR', { month: 'short' })
  return formatted.replace('.', '')
}

function severityVariant(severity: string) {
  const value = (severity || '').toLowerCase()
  if (value === 'critical' || value === 'alta' || value === 'high') return 'danger'
  if (value === 'warning' || value === 'media' || value === 'medium') return 'warning'
  return 'info'
}

function statusVariant(status: string) {
  const value = (status || '').toLowerCase()
  if (value.includes('activ') || value === 'ok' || value === 'operativ') return 'success'
  if (value.includes('suspend') || value.includes('error') || value.includes('vencid')) return 'danger'
  if (value.includes('config') || value.includes('pend') || value.includes('revis')) return 'warning'
  return 'neutral'
}

function EmptyState({ text, title = 'No disponible' }: { text: string; title?: string }) {
  return (
    <div className="sa-empty-state">
      <div className="sa-empty-ico" aria-hidden="true">—</div>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  )
}

function Kpi({
  label,
  value,
  icon,
  tone = '',
  foot,
  onClick,
}: {
  label: string
  value: string
  icon: React.ReactNode
  tone?: string
  foot?: React.ReactNode
  onClick?: () => void
}) {
  const content = (
    <>
      <div className="sa-kpi-top">
        <span className="sa-kpi-label">{label}</span>
        <span className="sa-kpi-ico" aria-hidden="true">{icon}</span>
      </div>
      <div className="sa-kpi-value">{value}</div>
      {(foot || onClick) ? (
        <div className="sa-kpi-foot">
          {foot}
          {onClick ? <span className="sa-kpi-open">Ver detalle</span> : null}
        </div>
      ) : null}
    </>
  )

  if (onClick) {
    return (
      <button
        type="button"
        className={`sa-kpi sa-kpi-clickable${tone ? ` sa-tone-${tone}` : ''}`}
        onClick={onClick}
        aria-label={`${label}: ver detalle`}
      >
        {content}
      </button>
    )
  }

  return <div className={`sa-kpi${tone ? ` sa-tone-${tone}` : ''}`}>{content}</div>
}

function DetailGrid({ items }: { items: Array<{ label: string; value: string; hint?: string }> }) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{item.label}</p>
          <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">{item.value}</p>
          {item.hint ? <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{item.hint}</p> : null}
        </div>
      ))}
    </div>
  )
}

function DetailNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs leading-relaxed text-slate-700 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-slate-300">
      {children}
    </div>
  )
}

function DetailTable({
  headers,
  rows,
  empty,
}: {
  headers: string[]
  rows: React.ReactNode[][]
  empty?: string
}) {
  if (rows.length === 0) {
    return <p className="text-xs text-slate-500 dark:text-slate-400">{empty ?? 'Sin datos para mostrar.'}</p>
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
          <tr>
            {headers.map((header) => (
              <th key={header} className="whitespace-nowrap px-3 py-2 font-semibold">{header}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
          {rows.map((row, idx) => (
            <tr key={idx}>
              {row.map((cell, cellIdx) => (
                <td key={cellIdx} className="px-3 py-2 align-top text-slate-700 dark:text-slate-200">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{children}</h3>
}

function Badge({ children, variant = 'neutral' }: { children: React.ReactNode; variant?: string }) {
  return <span className={`sa-badge sa-badge-${variant}`}>{children}</span>
}

export function SuperAdminDashboard() {
  const navigate = useNavigate()
  const { filters, isActive: filtersActive, clearAll } = useSuperAdminFilters()
  const [detailKpi, setDetailKpi] = useState<KpiDetailKey | null>(null)

  const {
    data: overview,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['superadmin-dashboard'],
    queryFn: () => apiService.get<DashboardOverview>('/api/superadmin/dashboard'),
  })

  const { data: recentAudit } = useQuery({
    queryKey: ['superadmin-audit', 'recent'],
    queryFn: () => apiService.get<AuditPage>('/api/superadmin/audit?page=1&pageSize=40'),
  })

  const { data: invoicesPage } = useQuery({
    queryKey: ['superadmin-dashboard-invoices'],
    queryFn: () => apiService.get<{ items: BillingInvoiceItem[]; total: number }>(
      '/api/superadmin/billing/invoices?page=1&pageSize=100',
    ),
  })

  const { data: monitoredCompanies = [] } = useQuery({
    queryKey: ['superadmin-dashboard-companies'],
    queryFn: () => apiService.get<MonitoringCompany[]>('/api/superadmin/monitoring/companies'),
  })

  const {
    data: infrastructure,
    isError: infraError,
  } = useQuery({
    queryKey: ['superadmin-dashboard-infrastructure'],
    queryFn: () => apiService.get<InfrastructureStatus>('/api/superadmin/infrastructure'),
  })

  const {
    data: storageUsage,
    isError: storageUsageError,
    refetch: refetchStorageUsage,
    isFetching: storageUsageFetching,
  } = useQuery({
    queryKey: ['superadmin-dashboard-storage-usage'],
    queryFn: () => apiService.get<StorageUsage>('/api/superadmin/infrastructure/storage-usage'),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })

  const { data: billingAttention } = useQuery({
    queryKey: ['superadmin-dashboard-attention'],
    queryFn: () => apiService.get<Attention>('/api/superadmin/billing/invoices/attention'),
  })

  const { data: natatoriosPending } = useQuery({
    queryKey: ['superadmin-dashboard-natatorios-pending'],
    queryFn: () => apiService.get<PendingNatatoriosResponse>(
      '/api/superadmin/natatorios/general-admin/pending?page=1&pageSize=100',
    ),
  })

  const { data: admins = [] } = useQuery({
    queryKey: ['superadmin-dashboard-admins'],
    queryFn: () => apiService.get<AdminListItem[]>('/api/superadmin/admins'),
  })

  const { data: groups = [] } = useQuery({
    queryKey: ['superadmin-dashboard-groups'],
    queryFn: () => apiService.get<GroupItem[]>('/api/superadmin/groups'),
  })

  const groupCompanyIds = useMemo(() => {
    if (!filters.groupId) return null
    const group = groups.find((item) => item.companyId === filters.groupId)
    return new Set((group?.children ?? []).map((child) => child.id))
  }, [filters.groupId, groups])

  const filteredCompanies = useMemo(() => {
    return monitoredCompanies.filter((company) => {
      if (filters.companyId && company.companyId !== filters.companyId) return false
      if (groupCompanyIds && !groupCompanyIds.has(company.companyId)) return false
      if (filters.vertical && (company.vertical ?? '') !== filters.vertical) return false
      return true
    })
  }, [monitoredCompanies, filters.companyId, filters.vertical, groupCompanyIds])

  const billingByPeriod = useMemo(() => {
    const items = invoicesPage?.items ?? []
    if (items.length === 0) return []
    const buckets = new Map<string, { sort: number; label: string; total: number }>()
    for (const invoice of items) {
      if (filters.companyId && invoice.companyId !== filters.companyId) continue
      if (groupCompanyIds && !groupCompanyIds.has(invoice.companyId)) continue
      if (normalizeInvoiceStatus(invoice.status) === 7) continue
      const year = Number(invoice.periodYear) || 0
      const month = Number(invoice.periodMonth) || 0
      if (!year || !month) continue
      const key = `${year}-${String(month).padStart(2, '0')}`
      const sort = year * 100 + month
      const current = buckets.get(key)
      const amount = Number(invoice.totalAmount ?? invoice.amount ?? 0) || 0
      if (current) current.total += amount
      else buckets.set(key, { sort, label: shortPeriodLabel(year, month), total: amount })
    }
    return Array.from(buckets.values())
      .sort((a, b) => a.sort - b.sort)
      .slice(-6)
      .map((bucket) => ({ label: bucket.label, total: Math.round(bucket.total) }))
  }, [invoicesPage, filters.companyId, groupCompanyIds])

  const companiesByVertical = useMemo(() => {
    if (filteredCompanies.length === 0) return []
    const counts = new Map<string, number>()
    for (const company of filteredCompanies) {
      const key = company.vertical?.trim() || 'Sin vertical'
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return SUPERADMIN_VERTICALS.map((vertical) => ({
      vertical,
      count: counts.get(vertical) ?? 0,
    }))
  }, [filteredCompanies])

  const activityRanking = useMemo(() => {
    return filteredCompanies
      .map((company) => {
        const total = Math.max(company.totalMemberships ?? 0, company.activeMemberships ?? 0)
        const active = Number(company.activeMemberships) || 0
        const pct = total > 0 ? Math.round((active / total) * 100) : 0
        return { company, pct, active, total }
      })
      .sort((a, b) => b.pct - a.pct || b.active - a.active)
  }, [filteredCompanies])

  const topCompanies = activityRanking.slice(0, 3)
  const bottomCompanies = activityRanking.slice(-3).reverse()

  const alerts = useMemo<DashboardAlert[]>(() => {
    const list: DashboardAlert[] = []

    for (const item of billingAttention?.overdueInvoices ?? []) {
      list.push({
        id: `overdue-${item.invoiceId}`,
        category: 'Cobranzas',
        title: 'Factura comercial vencida',
        detail: `${item.companyName} · período ${item.period} · ${fmtMoney(item.totalExpected || item.totalOriginal)}${item.daysOverdue ? ` · ${item.daysOverdue} día(s) de mora` : ''}`,
        at: item.dueDateUtc,
        severity: 'Alta',
        actionLabel: 'Ver cobros',
        action: () => navigate('/superadmin/billing/invoices'),
      })
    }

    for (const item of billingAttention?.pendingProofs ?? []) {
      list.push({
        id: `proof-${item.invoiceId}`,
        category: 'Cobranzas',
        title: 'Comprobante de pago en revisión',
        detail: `${item.companyName} · período ${item.period} · ${fmtMoney(item.totalExpected || item.totalOriginal)}`,
        at: item.submittedAtUtc,
        severity: 'Media',
        actionLabel: 'Revisar',
        action: () => navigate('/superadmin/billing/invoices'),
      })
    }

    const natatoriosItems = natatoriosPending?.items ?? []
    for (const item of natatoriosItems) {
      list.push({
        id: `nat-${item.companyId}`,
        category: 'Natatorios',
        title: 'Institución Natatorios sin administrador general',
        detail: `${item.companyName} · ${fmtNum(item.adminCount)} administrador(es) activo(s)`,
        severity: 'Media',
        actionLabel: 'Asignar',
        action: () => navigate('/superadmin/companies'),
      })
    }

    const natatoriosTotal = natatoriosPending?.totalCount ?? natatoriosItems.length
    if (natatoriosTotal > natatoriosItems.length) {
      list.push({
        id: 'nat-pending-more',
        category: 'Natatorios',
        title: 'Más instituciones Natatorios sin administrador general',
        detail: `${fmtNum(natatoriosTotal - natatoriosItems.length)} institución(es) adicionales requieren asignación`,
        severity: 'Media',
        actionLabel: 'Ver empresas',
        action: () => navigate('/superadmin/companies'),
      })
    }

    if ((infrastructure?.failedWebhookEventsLast24h ?? 0) > 0) {
      list.push({
        id: 'webhooks-failed',
        category: 'Infraestructura',
        title: 'Webhooks de Mercado Pago con errores',
        detail: `${fmtNum(infrastructure!.failedWebhookEventsLast24h)} evento(s) fallidos en las últimas 24 h`,
        at: overview?.recentFailedWebhooks?.[0]?.receivedAtUtc ?? infrastructure?.checkedAtUtc,
        severity: 'Alta',
        actionLabel: 'Ver infraestructura',
        action: () => navigate('/superadmin/infrastructure'),
      })
    }

    if ((overview?.criticalAuditEventsLast30d ?? 0) > 0) {
      const criticalEvents = (recentAudit?.items ?? []).filter((item) => item.severity === 'Critical')
      list.push({
        id: 'audit-critical',
        category: 'Auditoría',
        title: 'Eventos de auditoría crítica',
        detail: `${fmtNum(Number(overview!.criticalAuditEventsLast30d) || 0)} evento(s) críticos registrados en los últimos 30 días`,
        at: criticalEvents[0]?.createdAtUtc,
        severity: 'Alta',
        actionLabel: 'Ver auditoría',
        action: () => navigate('/superadmin/audit'),
      })
    }

    if (infrastructure?.schedulerLastError) {
      list.push({
        id: 'scheduler-error',
        category: 'Jobs',
        title: 'Scheduler con error en el último ciclo',
        detail: infrastructure.schedulerLastError,
        at: infrastructure.schedulerLastCycleAtUtc,
        severity: 'Alta',
        actionLabel: 'Ver infraestructura',
        action: () => navigate('/superadmin/infrastructure'),
      })
    }

    if ((infrastructure?.jobsFailedLast24h ?? 0) > 0) {
      list.push({
        id: 'bulk-jobs-failed',
        category: 'Jobs',
        title: 'Jobs masivos fallidos',
        detail: `${fmtNum(Number(infrastructure!.jobsFailedLast24h) || 0)} job(s) fallidos en las últimas 24 h`,
        at: infrastructure?.lastJobFinishedAtUtc,
        severity: 'Alta',
        actionLabel: 'Ver empresas',
        action: () => navigate('/superadmin/companies'),
      })
    }

    if (infrastructure && infrastructure.storageConfigured === false) {
      list.push({
        id: 'storage-not-configured',
        category: 'Infraestructura',
        title: 'Almacenamiento sin configurar',
        detail: 'El backend no tiene configurada la conexión de Azure Blob Storage.',
        at: infrastructure.checkedAtUtc,
        severity: 'Alta',
        actionLabel: 'Ver infraestructura',
        action: () => navigate('/superadmin/infrastructure'),
      })
    } else if (storageUsage && !storageUsage.available) {
      list.push({
        id: 'storage-unavailable',
        category: 'Infraestructura',
        title: 'No se pudo medir el almacenamiento',
        detail: storageUsage.error || 'Falló la consulta de uso de Azure Blob Storage.',
        at: storageUsage.computedAtUtc,
        severity: 'Media',
        actionLabel: 'Reintentar',
        action: () => void refetchStorageUsage(),
      })
    }

    return list.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'Alta' ? -1 : 1))
  }, [billingAttention, natatoriosPending, infrastructure, storageUsage, overview, recentAudit, navigate, refetchStorageUsage])

  const alertTotal = alerts.length
  const highAlertCount = alerts.filter((alert) => alert.severity === 'Alta').length

  const companyNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const company of monitoredCompanies) map.set(company.companyId, company.name)
    return map
  }, [monitoredCompanies])

  const adminNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const admin of admins) map.set(admin.id, `${admin.firstName} ${admin.lastName}`.trim() || admin.email)
    return map
  }, [admins])

  const recentAuditItems = useMemo(() => (recentAudit?.items ?? []).slice(0, 5), [recentAudit])

  const latestCompanies = useMemo(() => {
    return [...monitoredCompanies]
      .sort((a, b) => new Date(b.createdAtUtc ?? 0).getTime() - new Date(a.createdAtUtc ?? 0).getTime())
      .slice(0, 5)
  }, [monitoredCompanies])

  const latestAdmins = useMemo(() => {
    return [...admins]
      .sort((a, b) => new Date(b.createdAtUtc ?? 0).getTime() - new Date(a.createdAtUtc ?? 0).getTime())
      .slice(0, 5)
  }, [admins])

  const exportSummary = () => {
    if (!overview) return
    const activeCompanies = Number(overview.activeCompanies) || 0
    const totalCompanies = Number(overview.totalCompanies) || 0
    const rows: Array<[string, string]> = [
      ['Generado', overview.generatedAtUtc],
      ['Empresas totales', String(totalCompanies)],
      ['Empresas activas', String(activeCompanies)],
      ['Empresas suspendidas', String(overview.suspendedCompanies ?? 0)],
      ['Grupos', String(overview.groupCompanies)],
      ['Empresas hijas', String(overview.childCompanies)],
      ['Alumnos activos', String(overview.activeStudents ?? 0)],
      ['Alumnos totales', String(overview.totalStudents ?? 0)],
      ['Usuarios activos', String(overview.activeUsers)],
      ['Admins activos', String(overview.activeAdmins)],
      ['Docentes activos', String(overview.activeTeachers ?? 0)],
      ['Responsables activos', String(overview.activeGuardians ?? 0)],
      ['Membresías activas', String(overview.activeMemberships)],
      ['Facturado del mes', fmtMoney(overview.billedCurrentMonth)],
      ['Deuda de clientes', fmtMoney(overview.outstandingBillingAmount ?? 0)],
      ['Cobros pendientes', String(overview.pendingBillingInvoices)],
      ['Cobros vencidos', String(overview.overdueBillingInvoices)],
      ['Comprobantes en revisión', String(overview.underReviewProofs)],
      ['Exclusiones vigentes', String(overview.billingExclusions)],
      ['Consumo estimado Clicky del mes', fmtUsd(overview.clickyEstimatedCostCurrentMonth ?? 0, overview.clickyCurrency)],
      ['Empresas con Clicky habilitado', String(overview.clickyEnabledCompanies ?? 0)],
      ['Webhooks fallidos 30 días', String(overview.failedWebhookEventsLast30d ?? 0)],
      ['Auditoría crítica 30 días', String(overview.criticalAuditEventsLast30d ?? 0)],
      ['Natatorios sin adm. general', String(overview.pendingNatatoriosGeneralAdmin ?? 0)],
      ['Alertas activas', String(alertTotal)],
    ]
    const csv = '\ufeff' + rows.map(([key, value]) => `"${key.replace(/"/g, '""')}";"${value.replace(/"/g, '""')}"`).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `resumen-superadmin-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const pageHead = (
    <div className="sa-page-head">
      <div className="sa-page-head-main">
        <div className="sa-eyebrow">Centro de administración · Monitoreo y control</div>
        <h1 className="sa-page-title">Dashboard general</h1>
        <p className="sa-page-sub">
          Indicadores reales de las cuatro verticales, facturación comercial, alertas y estado de servicios. Los filtros globales aplican a toda la plataforma.
          {overview?.generatedAtUtc ? ` · Actualizado ${fmtDateTime(overview.generatedAtUtc)}` : ''}
        </p>
      </div>
      <div className="sa-page-actions">
        <button type="button" className="sa-btn sa-btn-secondary" onClick={exportSummary} disabled={!overview}>
          <Download size={15} aria-hidden />
          Exportar resumen
        </button>
        <button type="button" className="sa-btn sa-btn-primary" onClick={() => navigate('/superadmin/companies')}>
          <Plus size={15} aria-hidden />
          Nueva empresa
        </button>
      </div>
    </div>
  )

  if (isLoading) {
    return (
      <>
        {pageHead}
        <div className="sa-card sa-card-pad sa-loading-block" aria-live="polite" aria-busy="true">
          <span className="sa-small sa-muted">Cargando panel…</span>
          <div className="sa-skeleton" />
          <div className="sa-skeleton" />
          <div className="sa-skeleton" />
        </div>
      </>
    )
  }

  if (isError || !overview) {
    return (
      <>
        {pageHead}
        <div className="sa-card sa-card-pad sa-loading-block">
          <div className="sa-alert sa-alert-danger">
            <span className="sa-alert-icon" aria-hidden="true">!</span>
            <div>
              <strong>No se pudo cargar el panel</strong>
              <p>{getApiError(error)}</p>
            </div>
          </div>
          <div>
            <button type="button" className="sa-btn sa-btn-secondary sa-btn-sm" onClick={() => void refetch()}>
              <RefreshCw size={14} aria-hidden />
              Reintentar
            </button>
          </div>
        </div>
      </>
    )
  }

  const totalCompanies = Number(overview.totalCompanies) || 0
  const activeCompanies = Number(overview.activeCompanies) || 0
  const nonActiveCompanies = Math.max(0, totalCompanies - activeCompanies)
  const suspendedCompanies = Number(overview.suspendedCompanies) || 0
  const totalStudents = Number(overview.totalStudents) || 0
  const activeStudents = Number(overview.activeStudents) || 0
  const outstandingDebt = Number(overview.outstandingBillingAmount) || 0
  const clickyEnabled = Number(overview.clickyEnabledCompanies) || 0
  const clickyCost = Number(overview.clickyEstimatedCostCurrentMonth) || 0
  const clickyBudget = overview.clickyMonthlyBudget
  const clickyCurrency = overview.clickyCurrency || 'USD'
  const errorsRegistered = (Number(overview.failedWebhookEventsLast30d) || 0) + (Number(overview.criticalAuditEventsLast30d) || 0)
  const invoiceDebtCount = (Number(overview.pendingBillingInvoices) || 0) + (Number(overview.overdueBillingInvoices) || 0)

  const infraOk = infrastructure && !infraError
  const storageKnown = infraOk && typeof infrastructure.storageConfigured === 'boolean'
  const storageConfigured = storageKnown ? Boolean(infrastructure.storageConfigured) : false
  const storageTitle = !infraOk
    ? 'Almacenamiento de archivos'
    : infrastructure.storageProvider === 'azure'
      ? 'Almacenamiento Azure Blob'
      : infrastructure.storageProvider === 'supabase'
        ? 'Almacenamiento Supabase'
        : 'Almacenamiento de archivos'
  const storageUsageAvailable = storageUsage?.available === true
  const storageValue = storageUsageAvailable
    ? fmtBytes(storageUsage!.totalSizeBytes)
    : storageUsage && !storageUsage.available
      ? 'Error'
      : storageUsageError
        ? 'No disponible'
        : 'Calculando…'
  const storageFoot = storageUsageAvailable
    ? `${fmtNum(storageUsage!.totalBlobCount)} archivo(s) · ${fmtNum(storageUsage!.containers.length)} contenedor(es)`
    : storageUsage && !storageUsage.available
      ? storageUsage.error || 'No se pudo consultar Azure Blob Storage'
      : storageUsageError
        ? 'Error consultando almacenamiento'
        : 'Consultando Azure Blob Storage…'
  const schedulerLastError = infraOk ? infrastructure.schedulerLastError : null
  const schedulerCycles = infraOk ? Number(infrastructure.schedulerCycles) || 0 : 0
  const schedulerHasRuns = schedulerCycles > 0 || Boolean(infrastructure?.schedulerLastSuccessAtUtc)
  const schedulerOperational = infraOk && !schedulerLastError && schedulerHasRuns
  const jobsPending = infraOk ? Number(infrastructure.jobsPending) || 0 : 0
  const jobsProcessing = infraOk ? Number(infrastructure.jobsProcessing) || 0 : 0
  const jobsFailedLast24h = infraOk ? Number(infrastructure.jobsFailedLast24h) || 0 : 0
  const serviceStatus = !infraOk
    ? { label: 'No disponible', variant: 'neutral' }
    : infrastructure.failedWebhookEventsLast24h > 0 || (storageKnown && !storageConfigured) || Boolean(schedulerLastError)
      ? { label: 'Operativo con alertas', variant: 'warning' }
      : { label: 'Operativo', variant: 'success' }

  const clickyTokens = Number(overview.clickyTokensCurrentMonth) || 0
  const clickyRequests = Number(overview.clickyRequestsCurrentMonth) || 0
  const clickyInputTokens = Number(overview.clickyInputTokensCurrentMonth) || 0
  const clickyOutputTokens = Number(overview.clickyOutputTokensCurrentMonth) || 0
  const dau = Number(overview.dau) || 0
  const wau = Number(overview.wau) || 0
  const mau = Number(overview.mau) || 0
  const sessionEvents24h = Number(overview.sessionEventsLast24h) || 0
  const sessionEvents7d = Number(overview.sessionEventsLast7d) || 0
  const sessionEvents30d = Number(overview.sessionEventsLast30d) || 0
  const roleBreakdown = Object.entries(overview.activeUsersByRole ?? {}).sort((a, b) => b[1] - a[1])
  const globalVerticalCounts = SUPERADMIN_VERTICALS.map((vertical) => ({
    vertical,
    count: monitoredCompanies.filter((company) => (company.vertical?.trim() || 'Sin vertical') === vertical).length,
  }))
  const criticalAuditItems = (recentAudit?.items ?? []).filter((item) => item.severity === 'Critical').slice(0, 10)
  const currentMonthInvoices = overview.currentMonthInvoices ?? []
  const outstandingInvoices = overview.outstandingInvoices ?? []
  const failedWebhooks = overview.recentFailedWebhooks ?? []

  const sinceWindow = (hours: number) => {
    if (!overview?.generatedAtUtc) return '—'
    const date = new Date(overview.generatedAtUtc)
    if (Number.isNaN(date.getTime())) return '—'
    return fmtDateTime(new Date(date.getTime() - hours * 60 * 60 * 1000).toISOString())
  }

  const closeDetail = () => setDetailKpi(null)
  const goFromDetail = (path: string) => {
    closeDetail()
    navigate(path)
  }

  const renderKpiDetail = (key: KpiDetailKey): React.ReactNode => {
    if (key === 'companies') {
      return (
        <div className="space-y-4">
          <DetailGrid items={[
            { label: 'Empresas activas', value: fmtNum(activeCompanies), hint: `${fmtPct(activeCompanies, totalCompanies)} del total` },
            { label: 'Empresas totales', value: fmtNum(totalCompanies) },
            { label: 'No activas', value: fmtNum(nonActiveCompanies), hint: 'Inactivas o en configuración' },
            { label: 'Suspendidas', value: fmtNum(suspendedCompanies) },
            { label: 'Grupos empresariales', value: fmtNum(overview.groupCompanies) },
            { label: 'Empresas hijas / dentro de grupos', value: fmtNum(overview.childCompanies) },
          ]} />
          <SectionTitle>Distribución global por vertical</SectionTitle>
          <DetailTable
            headers={['Vertical', 'Empresas']}
            rows={globalVerticalCounts.map((item) => [item.vertical, fmtNum(item.count)])}
          />
          <DetailNote>
            Fuente: <code>/api/superadmin/dashboard</code> y monitoreo de empresas. Una empresa se considera activa cuando está habilitada y su estado operativo es Active.
          </DetailNote>
        </div>
      )
    }

    if (key === 'students') {
      const inactiveStudents = Math.max(0, totalStudents - activeStudents)
      return (
        <div className="space-y-4">
          <DetailGrid items={[
            { label: 'Alumnos activos', value: fmtNum(activeStudents), hint: `${fmtPct(activeStudents, totalStudents)} del total` },
            { label: 'Alumnos totales', value: fmtNum(totalStudents) },
            { label: 'Alumnos inactivos', value: fmtNum(inactiveStudents) },
            { label: 'Usuarios activos totales', value: fmtNum(overview.activeUsers) },
          ]} />
          <DetailNote>
            Se cuentan usuarios con rol global Student que no son SuperAdmin. El estado activo/inactivo corresponde a la cuenta global del alumno.
          </DetailNote>
          <button type="button" className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800" onClick={() => goFromDetail('/superadmin/students')}>
            Ir a Alumnos
          </button>
        </div>
      )
    }

    if (key === 'users') {
      return (
        <div className="space-y-4">
          <DetailGrid items={[
            { label: 'Usuarios activos', value: fmtNum(overview.activeUsers), hint: `${fmtPct(overview.activeUsers, overview.totalUsers)} de ${fmtNum(overview.totalUsers)} registrados` },
            { label: 'Membresías activas', value: fmtNum(overview.activeMemberships), hint: 'Vínculos activos usuario-empresa' },
            { label: 'Administradores activos', value: fmtNum(overview.activeAdmins) },
            { label: 'Docentes activos', value: fmtNum(overview.activeTeachers ?? 0), hint: 'Por membresía en empresas' },
            { label: 'Responsables activos', value: fmtNum(overview.activeGuardians ?? 0), hint: 'Por membresía en empresas' },
            { label: 'Usuarios inactivos', value: fmtNum(Math.max(0, overview.totalUsers - overview.activeUsers)) },
          ]} />
          <SectionTitle>Usuarios activos por rol global</SectionTitle>
          <DetailTable
            headers={['Rol global', 'Usuarios activos']}
            rows={roleBreakdown.map(([role, count]) => [role || 'Sin rol', fmtNum(count)])}
            empty="Sin usuarios activos agrupados."
          />
          <DetailNote>
            “Usuarios activos” cuenta cuentas globales habilitadas. Docentes y responsables se informan por membresía activa en las instituciones.
          </DetailNote>
        </div>
      )
    }

    if (key === 'billing') {
      return (
        <div className="space-y-4">
          <DetailGrid items={[
            { label: 'Facturado del período actual', value: fmtMoney(overview.billedCurrentMonth) },
            { label: 'Facturas emitidas este mes', value: fmtNum(overview.currentMonthInvoicesCount ?? 0) },
            { label: 'Facturas comerciales pendientes', value: fmtNum(overview.pendingBillingInvoices) },
            { label: 'Facturas comerciales vencidas', value: fmtNum(overview.overdueBillingInvoices) },
          ]} />
          <SectionTitle>Facturas del mes</SectionTitle>
          <DetailTable
            headers={['Empresa', 'Factura', 'Período', 'Importe', 'Estado']}
            rows={currentMonthInvoices.map((invoice) => [
              invoice.companyName,
              invoice.invoiceNumber,
              fmtPeriod(invoice.periodYear, invoice.periodMonth),
              fmtMoney(invoice.totalAmount),
              invoice.status,
            ])}
            empty="No hay facturas emitidas en el mes actual."
          />
          {(overview.currentMonthInvoicesCount ?? 0) > currentMonthInvoices.length ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mostrando las últimas {fmtNum(currentMonthInvoices.length)} de {fmtNum(overview.currentMonthInvoicesCount ?? 0)} facturas del mes.
            </p>
          ) : null}
          <DetailNote>Corresponde a la facturación comercial de ClassClick hacia las empresas. El total incluye las facturas emitidas en el mes calendario.</DetailNote>
          <button type="button" className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800" onClick={() => goFromDetail('/superadmin/billing/invoices')}>
            Ver facturación
          </button>
        </div>
      )
    }

    if (key === 'debt') {
      return (
        <div className="space-y-4">
          <DetailGrid items={[
            { label: 'Deuda total de clientes', value: fmtMoney(outstandingDebt) },
            { label: 'Facturas impagas', value: fmtNum(overview.outstandingInvoicesCount ?? 0), hint: 'Pendientes, emitidas o vencidas' },
            { label: 'Cobros pendientes', value: fmtNum(overview.pendingBillingInvoices) },
            { label: 'Cobros vencidos', value: fmtNum(overview.overdueBillingInvoices) },
            { label: 'Comprobantes en revisión', value: fmtNum(overview.underReviewProofs) },
            { label: 'Exclusiones de facturación', value: fmtNum(overview.billingExclusions) },
          ]} />
          <SectionTitle>Facturas impagas con mayor antigüedad</SectionTitle>
          <DetailTable
            headers={['Empresa', 'Factura', 'Período', 'Importe', 'Estado', 'Vencimiento']}
            rows={outstandingInvoices.map((invoice) => [
              invoice.companyName,
              invoice.invoiceNumber,
              fmtPeriod(invoice.periodYear, invoice.periodMonth),
              fmtMoney(invoice.totalAmount),
              invoice.status,
              fmtDate(invoice.dueDateUtc),
            ])}
            empty="No hay facturas impagas."
          />
          {(overview.outstandingInvoicesCount ?? 0) > outstandingInvoices.length ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mostrando las {fmtNum(outstandingInvoices.length)} facturas impagas más antiguas de {fmtNum(overview.outstandingInvoicesCount ?? 0)}.
            </p>
          ) : null}
          <DetailNote>La deuda suma facturas cuyo estado no es Paid ni Cancelled.</DetailNote>
          <button type="button" className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800" onClick={() => goFromDetail('/superadmin/billing/invoices')}>
            Ver cobros
          </button>
        </div>
      )
    }

    if (key === 'clicky' || key === 'clickyTokens') {
      const providerRows = (overview.clickyUsageByProvider ?? []).map((item) => [
        item.key,
        fmtNum(item.requests),
        fmtNum(item.tokens),
        fmtUsd(item.cost, clickyCurrency),
      ])
      const sourceRows = (overview.clickyUsageBySource ?? []).map((item) => [
        item.key,
        fmtNum(item.requests),
        fmtNum(item.tokens),
        fmtUsd(item.cost, clickyCurrency),
      ])
      return (
        <div className="space-y-4">
          <DetailGrid items={[
            key === 'clicky'
              ? { label: 'Costo estimado del mes', value: fmtUsd(clickyCost, clickyCurrency), hint: clickyBudget != null ? `Presupuesto: ${fmtUsd(clickyBudget, clickyCurrency)}` : 'Sin presupuesto definido' }
              : { label: 'Tokens consumidos del mes', value: fmtNum(clickyTokens) },
            { label: 'Solicitudes registradas', value: fmtNum(clickyRequests) },
            { label: 'Tokens de entrada', value: fmtNum(clickyInputTokens) },
            { label: 'Tokens de salida', value: fmtNum(clickyOutputTokens) },
            { label: 'Empresas con Clicky habilitado', value: fmtNum(clickyEnabled) },
            { label: 'Moneda', value: clickyCurrency },
          ]} />
          <SectionTitle>Consumo por proveedor / modelo</SectionTitle>
          <DetailTable
            headers={['Proveedor / modelo', 'Solicitudes', 'Tokens', 'Costo estimado']}
            rows={providerRows}
            empty="No hay consumo registrado de Clicky en el mes."
          />
          <SectionTitle>Consumo por origen</SectionTitle>
          <DetailTable
            headers={['Origen', 'Solicitudes', 'Tokens', 'Costo estimado']}
            rows={sourceRows}
            empty="No hay consumo registrado de Clicky en el mes."
          />
          <DetailNote>
            El costo registrado se calcula con los tokens consumidos y las tarifas configuradas para cada proveedor/modelo en los registros de uso de Clicky. No incluye impuestos ni ajustes de facturación externos.
          </DetailNote>
        </div>
      )
    }

    if (key === 'errors') {
      return (
        <div className="space-y-4">
          <DetailGrid items={[
            { label: 'Errores registrados (30 días)', value: fmtNum(errorsRegistered), hint: 'Webhooks fallidos + auditoría crítica' },
            { label: 'Webhooks fallidos (30 días)', value: fmtNum(overview.failedWebhookEventsLast30d ?? 0) },
            { label: 'Eventos de auditoría crítica (30 días)', value: fmtNum(overview.criticalAuditEventsLast30d ?? 0) },
            { label: 'Webhooks fallidos (24 horas)', value: fmtNum(infrastructure?.failedWebhookEventsLast24h ?? 0) },
          ]} />
          <SectionTitle>Webhooks fallidos recientes</SectionTitle>
          <DetailTable
            headers={['Recibido', 'Tipo / acción', 'Error']}
            rows={failedWebhooks.map((webhook) => [
              fmtDateTime(webhook.receivedAtUtc),
              `${webhook.type || webhook.action || 'Evento'}${webhook.paymentId ? ` · pago ${webhook.paymentId}` : ''}`,
              webhook.error || 'Sin detalle',
            ])}
            empty="No hay webhooks fallidos registrados en los últimos 30 días."
          />
          <SectionTitle>Auditoría crítica reciente</SectionTitle>
          <DetailTable
            headers={['Fecha', 'Acción', 'Resumen']}
            rows={criticalAuditItems.map((item) => [
              fmtDateTime(item.createdAtUtc),
              item.action,
              item.summary,
            ])}
            empty="No hay eventos críticos en la auditoría reciente."
          />
          <button type="button" className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800" onClick={() => goFromDetail('/superadmin/audit')}>
            Ver auditoría completa
          </button>
        </div>
      )
    }

    if (key === 'alerts') {
      return (
        <div className="space-y-4">
          <DetailGrid items={[
            { label: 'Alertas activas', value: fmtNum(alertTotal) },
            { label: 'Prioridad alta', value: fmtNum(highAlertCount) },
          ]} />
          {alerts.length === 0 ? (
            <DetailNote>No hay alertas activas: no existen cobros vencidos, comprobantes pendientes, instituciones Natatorios sin administrador general ni errores operativos registrados.</DetailNote>
          ) : (
            <div className="space-y-2">
              {alerts.map((alert) => (
                <div key={alert.id} className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-start sm:justify-between dark:border-slate-700">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${alert.severity === 'Alta' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'}`}>
                        {alert.severity}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{alert.category}</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{alert.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{alert.detail}{alert.at ? ` · ${fmtDateTime(alert.at)}` : ''}</p>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                    onClick={() => { closeDetail(); alert.action() }}
                  >
                    {alert.actionLabel}
                  </button>
                </div>
              ))}
            </div>
          )}
          <DetailNote>Las alertas se calculan en vivo desde cobranzas, instituciones Natatorios, auditoría, infraestructura, jobs y almacenamiento.</DetailNote>
        </div>
      )
    }

    if (key === 'dau' || key === 'wau' || key === 'mau') {
      const windows = {
        dau: { title: 'Usuarios activos diarios (DAU)', value: dau, events: sessionEvents24h, hours: 24, label: 'últimas 24 horas' },
        wau: { title: 'Usuarios activos semanales (WAU)', value: wau, events: sessionEvents7d, hours: 24 * 7, label: 'últimos 7 días' },
        mau: { title: 'Usuarios activos mensuales (MAU)', value: mau, events: sessionEvents30d, hours: 24 * 30, label: 'últimos 30 días' },
      }[key]
      return (
        <div className="space-y-4">
          <DetailGrid items={[
            { label: windows.title, value: fmtNum(windows.value), hint: `${fmtPct(windows.value, overview.activeUsers)} de ${fmtNum(overview.activeUsers)} usuarios activos` },
            { label: 'Ventana de medición', value: windows.label, hint: `Desde ${sinceWindow(windows.hours)}` },
            { label: 'Eventos de sesión', value: fmtNum(windows.events), hint: 'Logins y renovaciones de token' },
            { label: 'Usuarios registrados', value: fmtNum(overview.totalUsers) },
          ]} />
          <SectionTitle>Comparativa de actividad</SectionTitle>
          <DetailTable
            headers={['Métrica', 'Usuarios', 'Eventos de sesión', 'Ventana']}
            rows={[
              ['DAU', fmtNum(dau), fmtNum(sessionEvents24h), '24 h'],
              ['WAU', fmtNum(wau), fmtNum(sessionEvents7d), '7 días'],
              ['MAU', fmtNum(mau), fmtNum(sessionEvents30d), '30 días'],
            ]}
          />
          <DetailNote>
            Fuente real: tabla de tokens de sesión (RefreshTokens). Cada inicio de sesión y cada renovación de token genera un evento; se cuentan usuarios distintos por ventana. La medición incluye la actividad desde ${sinceWindow(windows.hours)} hasta la última actualización del dashboard.
          </DetailNote>
        </div>
      )
    }

    if (key === 'storage') {
      return (
        <div className="space-y-4">
          {storageUsageAvailable ? (
            <>
              <DetailGrid items={[
                { label: 'Peso total almacenado', value: fmtBytes(storageUsage!.totalSizeBytes) },
                { label: 'Archivos (blobs)', value: fmtNum(storageUsage!.totalBlobCount) },
                { label: 'Contenedores', value: fmtNum(storageUsage!.containers.length) },
                { label: 'Última medición', value: fmtDateTime(storageUsage!.computedAtUtc), hint: `Proveedor: ${storageUsage!.provider === 'azure' ? 'Azure Blob Storage' : storageUsage!.provider}` },
              ]} />
              <SectionTitle>Detalle por contenedor</SectionTitle>
              <DetailTable
                headers={['Contenedor', 'Peso', 'Archivos', '% del total']}
                rows={storageUsage!.containers.map((container) => [
                  container.container,
                  fmtBytes(container.sizeBytes),
                  fmtNum(container.blobCount),
                  fmtPct(container.sizeBytes, storageUsage!.totalSizeBytes),
                ])}
                empty="No hay contenedores con blobs."
              />
              <DetailNote>
                Medición real obtenida listando los blobs y sus tamaños en Azure Blob Storage; el resultado se cachea 5 minutos para evitar recorridos repetidos.
              </DetailNote>
              <button
                type="button"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                disabled={storageUsageFetching}
                onClick={() => void refetchStorageUsage()}
              >
                {storageUsageFetching ? 'Actualizando…' : 'Actualizar medición'}
              </button>
            </>
          ) : (
            <div className="space-y-3">
              <DetailNote>
                {storageUsage && !storageUsage.available
                  ? `No se pudo obtener el peso: ${storageUsage.error || 'Error consultando Azure Blob Storage.'}`
                  : storageUsageError
                    ? 'No se pudo consultar el endpoint de almacenamiento.'
                    : 'Consultando el peso ocupado en Azure Blob Storage…'}
              </DetailNote>
              <button
                type="button"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                disabled={storageUsageFetching}
                onClick={() => void refetchStorageUsage()}
              >
                {storageUsageFetching ? 'Consultando…' : 'Reintentar'}
              </button>
            </div>
          )}
        </div>
      )
    }

    return null
  }

  const detailTitles: Record<KpiDetailKey, { title: string; description: string }> = {
    companies: { title: 'Empresas activas', description: 'Composición y estado de las empresas registradas' },
    students: { title: 'Alumnos activos', description: 'Cuentas de alumnos activas e inactivas' },
    users: { title: 'Usuarios activos', description: 'Cuentas globales, membresías y roles' },
    billing: { title: 'Facturación mensual', description: 'Facturación comercial del período actual' },
    debt: { title: 'Deuda de clientes', description: 'Facturas impagas y cobros pendientes' },
    clicky: { title: 'Consumo Clicky', description: 'Costo estimado y tokens consumidos en el mes' },
    errors: { title: 'Errores registrados', description: 'Webhooks fallidos y auditoría crítica de los últimos 30 días' },
    alerts: { title: 'Alertas activas', description: 'Detalle comprensible de cada alerta operativa' },
    dau: { title: 'DAU · usuarios activos diarios', description: 'Usuarios distintos con actividad de sesión en 24 h' },
    wau: { title: 'WAU · usuarios activos semanales', description: 'Usuarios distintos con actividad de sesión en 7 días' },
    mau: { title: 'MAU · usuarios activos mensuales', description: 'Usuarios distintos con actividad de sesión en 30 días' },
    clickyTokens: { title: 'Tokens Clicky del mes', description: 'Tokens de entrada y salida procesados por Clicky' },
    storage: { title: 'Almacenamiento usado', description: 'Peso real ocupado en Azure Blob Storage' },
  }

  const maxBilling = Math.max(1, ...billingByPeriod.map((item) => item.total))
  const verticalTotal = Math.max(1, filteredCompanies.length)

  return (
    <>
      {pageHead}

      {filtersActive ? (
        <div className="sa-alert sa-alert-info">
          <span className="sa-alert-icon" aria-hidden="true">i</span>
          <div>
            <strong>Filtros globales activos</strong>
            <p>
              Mostrando {fmtNum(filteredCompanies.length)} empresa(s) según los filtros seleccionados.{' '}
              <button type="button" className="sa-btn sa-btn-ghost sa-btn-sm" onClick={clearAll}>Limpiar filtros</button>
            </p>
          </div>
        </div>
      ) : null}

      <div className="sa-hero-strip">
        <div className="sa-card sa-card-dark">
          <div className="sa-hero-copy">
            <div className="sa-eyebrow" style={{ color: '#67d9f0' }}>Resumen ejecutivo</div>
            <h2>Control integral de ClassClick en las cuatro verticales</h2>
            <p>
              Una vista única para administrar instituciones, grupos, alumnos, módulos, facturación comercial y Clicky
              sin mezclar los circuitos financieros internos de cada institución.
            </p>
            <div className="sa-hero-metrics">
              <div className="sa-hero-metric">
                <strong>{fmtMoney(overview.billedCurrentMonth)}</strong>
                <span>Facturación ClassClick del mes</span>
              </div>
              <div className="sa-hero-metric">
                <strong>{fmtMoney(outstandingDebt)}</strong>
                <span>Deuda de clientes</span>
              </div>
              <div className="sa-hero-metric">
                <strong>{fmtUsd(clickyCost, clickyCurrency)}</strong>
                <span>
                  Consumo Clicky estimado · presupuesto {clickyBudget != null ? fmtUsd(clickyBudget, clickyCurrency) : 'no definido'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="sa-card">
          <div className="sa-section-head">
            <div>
              <div className="sa-section-title">Estado de servicios</div>
              <div className="sa-section-sub">
                {infraOk ? `Última verificación: ${fmtDateTime(infrastructure.checkedAtUtc)}` : 'Sin datos de infraestructura'}
              </div>
            </div>
            <Badge variant={serviceStatus.variant}>{serviceStatus.label}</Badge>
          </div>
          {infraOk ? (
            <div className="sa-service-list">
              <div className="sa-service-row">
                <div className="sa-list-main">
                  <strong>API Backend</strong>
                  <span>{infrastructure.api === 'ok' ? 'Respondiendo correctamente' : infrastructure.api}</span>
                </div>
                <Badge variant={infrastructure.api === 'ok' ? 'success' : 'danger'}>
                  {infrastructure.api === 'ok' ? 'Operativa' : 'Revisar'}
                </Badge>
              </div>
              <div className="sa-service-row">
                <div className="sa-list-main">
                  <strong>PostgreSQL</strong>
                  <span>{infrastructure.database === 'ok' ? 'Conexión operativa' : infrastructure.database}</span>
                </div>
                <Badge variant={infrastructure.database === 'ok' ? 'success' : 'warning'}>
                  {infrastructure.database === 'ok' ? 'Operativa' : 'No disponible'}
                </Badge>
              </div>
              <div className="sa-service-row">
                <div className="sa-list-main">
                  <strong>{storageTitle}</strong>
                  <span>
                    {!storageKnown
                      ? 'El backend no informó el estado de configuración de storage'
                      : storageConfigured
                        ? `Configurado${storageUsageAvailable ? ` · ${fmtBytes(storageUsage!.totalSizeBytes)} usados en ${fmtNum(storageUsage!.totalBlobCount)} archivo(s)` : ''}`
                        : 'Sin configuración de storage en el backend'}
                  </span>
                </div>
                <Badge variant={!storageKnown ? 'neutral' : storageConfigured ? 'success' : 'warning'}>
                  {!storageKnown ? 'Sin datos' : storageConfigured ? 'Configurado' : 'Sin configurar'}
                </Badge>
              </div>
              <div className="sa-service-row">
                <div className="sa-list-main">
                  <strong>Procesos automáticos (jobs)</strong>
                  <span>
                    {schedulerLastError
                      ? `Scheduler con error: ${schedulerLastError}`
                      : infrastructure.schedulerLastSuccessAtUtc
                        ? `Último ciclo exitoso: ${fmtDateTime(infrastructure.schedulerLastSuccessAtUtc)} · ${fmtNum(schedulerCycles)} ciclo(s)`
                        : schedulerCycles > 0
                          ? `${fmtNum(schedulerCycles)} ciclo(s), sin éxito registrado`
                          : 'Scheduler sin ejecuciones registradas'}{' '}
                    · Jobs: {fmtNum(jobsPending)} pendientes · {fmtNum(jobsProcessing)} en curso · {fmtNum(jobsFailedLast24h)} fallidos (24 h)
                    {infrastructure.lastJobFinishedAtUtc ? ` · último job: ${fmtDateTime(infrastructure.lastJobFinishedAtUtc)}` : ''}
                  </span>
                </div>
                <Badge variant={schedulerLastError ? 'danger' : schedulerOperational ? 'success' : 'neutral'}>
                  {schedulerLastError ? 'Con error' : schedulerOperational ? 'Operativo' : 'Sin ejecuciones'}
                </Badge>
              </div>
              <div className="sa-service-row">
                <div className="sa-list-main">
                  <strong>Mercado Pago / Webhooks</strong>
                  <span>
                    {fmtNum(infrastructure.webhookEventsLast24h)} eventos · {fmtNum(infrastructure.failedWebhookEventsLast24h)} fallidos en 24 h
                  </span>
                </div>
                <Badge variant={infrastructure.failedWebhookEventsLast24h > 0 ? 'danger' : 'success'}>
                  {infrastructure.failedWebhookEventsLast24h > 0 ? 'Con errores' : 'Operativa'}
                </Badge>
              </div>
              <div className="sa-service-row">
                <div className="sa-list-main">
                  <strong>Clicky (Asistente IA)</strong>
                  <span>{fmtNum(clickyEnabled)} empresa(s) con IA habilitada</span>
                </div>
                <Badge variant={clickyEnabled > 0 ? 'success' : 'neutral'}>
                  {clickyEnabled > 0 ? 'Operativa' : 'Sin empresas'}
                </Badge>
              </div>
            </div>
          ) : (
            <EmptyState text="No se pudo consultar el endpoint de infraestructura." />
          )}
        </div>
      </div>

      <div className="sa-kpi-grid">
        <Kpi
          label="Empresas activas"
          value={fmtNum(activeCompanies)}
          icon={<Building2 size={15} />}
          tone="green"
          foot={<>{fmtNum(activeCompanies)} de {fmtNum(totalCompanies)} · {fmtNum(nonActiveCompanies)} no activas · {fmtNum(suspendedCompanies)} suspendidas</>}
          onClick={() => setDetailKpi('companies')}
        />
        <Kpi
          label="Alumnos activos"
          value={fmtNum(activeStudents)}
          icon={<Users size={15} />}
          tone="green"
          foot={<>{fmtNum(Math.max(0, totalStudents - activeStudents))} inactivos · {fmtNum(totalStudents)} totales</>}
          onClick={() => setDetailKpi('students')}
        />
        <Kpi
          label="Usuarios activos"
          value={fmtNum(overview.activeUsers)}
          icon={<Users size={15} />}
          foot={<>{fmtNum(overview.activeMemberships)} membresías activas · {fmtNum(overview.totalUsers)} usuarios totales</>}
          onClick={() => setDetailKpi('users')}
        />
        <Kpi
          label="Facturación mensual"
          value={fmtMoney(overview.billedCurrentMonth)}
          icon={<Receipt size={15} />}
          foot={`${fmtNum(overview.currentMonthInvoicesCount ?? 0)} factura(s) del período actual`}
          onClick={() => setDetailKpi('billing')}
        />
        <Kpi
          label="Deuda de clientes"
          value={fmtMoney(outstandingDebt)}
          icon={<CreditCard size={15} />}
          tone={outstandingDebt > 0 ? 'amber' : ''}
          foot={<>{fmtNum(overview.outstandingInvoicesCount ?? invoiceDebtCount)} factura(s) impagas · {fmtNum(overview.billingExclusions)} exclusiones</>}
          onClick={() => setDetailKpi('debt')}
        />
        <Kpi
          label="Consumo Clicky"
          value={fmtUsd(clickyCost, clickyCurrency)}
          icon={<ScrollText size={15} />}
          tone="violet"
          foot={<>{fmtNum(clickyRequests)} solicitud(es) · {fmtNum(clickyTokens)} tokens · {fmtNum(clickyEnabled)} empresas</>}
          onClick={() => setDetailKpi('clicky')}
        />
        <Kpi
          label="Errores registrados"
          value={fmtNum(errorsRegistered)}
          icon={<AlertTriangle size={15} />}
          tone={errorsRegistered > 20 ? 'red' : ''}
          foot="Webhooks fallidos + auditoría crítica · últimos 30 días"
          onClick={() => setDetailKpi('errors')}
        />
        <Kpi
          label="Alertas activas"
          value={fmtNum(alertTotal)}
          icon={<Server size={15} />}
          tone={alertTotal > 0 ? 'amber' : 'green'}
          foot={<>{fmtNum(highAlertCount)} de prioridad alta</>}
          onClick={() => setDetailKpi('alerts')}
        />
      </div>

      <div className="sa-grid-2">
        <div className="sa-card">
          <div className="sa-section-head">
            <div>
              <div className="sa-section-title">Facturación comercial · últimos 6 meses</div>
              <div className="sa-section-sub">Montos emitidos ClassClick → empresas (ARS)</div>
            </div>
            <Badge variant="info">Solo circuito comercial</Badge>
          </div>
          {billingByPeriod.length === 0 ? (
            <EmptyState text="No hay facturas comerciales disponibles en el endpoint de cobros." />
          ) : (
            <>
              <div className="sa-chart" role="img" aria-label="Gráfico de facturación mensual">
                {billingByPeriod.map((item) => (
                  <div className="sa-chart-col" key={item.label}>
                    <div className="sa-chart-bar-wrap">
                      <div
                        className="sa-chart-bar"
                        style={{ height: `${Math.max(4, Math.round((item.total / maxBilling) * 100))}%` }}
                        title={`${item.label}: ${fmtMoney(item.total)}`}
                      />
                    </div>
                    <span className="sa-chart-label">{item.label}</span>
                  </div>
                ))}
              </div>
              <div className="sa-legend sa-mt-8">
                <span><i style={{ background: 'var(--sa-blue)' }} />Facturado por período</span>
                <span>Máximo: {fmtMoney(maxBilling)}</span>
              </div>
            </>
          )}
        </div>

        <div className="sa-card">
          <div className="sa-section-head">
            <div>
              <div className="sa-section-title">Empresas por vertical y grupos</div>
              <div className="sa-section-sub">Distribución de tenants activos e inactivos</div>
            </div>
          </div>
          {companiesByVertical.length === 0 ? (
            <EmptyState text="No hay empresas monitoreadas disponibles para el filtro actual." />
          ) : (
            <div className="sa-hbar-list">
              {companiesByVertical.map((item, idx) => (
                <div className="sa-hbar-row" key={item.vertical}>
                  <div className="sa-hbar-head">
                    <span>{item.vertical}</span>
                    <span className="sa-muted">{fmtNum(item.count)} empresa(s)</span>
                  </div>
                  <div className="sa-hbar-track">
                    <div
                      className={`sa-hbar-fill ${['', 'green', 'violet', 'amber'][idx] ?? ''}`}
                      style={{ width: `${Math.max(4, Math.round((item.count / verticalTotal) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="sa-kv-list sa-mt-12">
            <div className="sa-kv-row"><span>Grupos empresariales</span><strong>{fmtNum(overview.groupCompanies)}</strong></div>
            <div className="sa-kv-row"><span>Empresas dentro de grupos</span><strong>{fmtNum(overview.childCompanies)}</strong></div>
            <div className="sa-kv-row">
              <span>Administradores / Docentes / Responsables</span>
              <strong>
                {fmtNum(overview.activeAdmins)} / {fmtNum(overview.activeTeachers ?? 0)} / {fmtNum(overview.activeGuardians ?? 0)}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div className="sa-kpi-grid">
        <Kpi
          label="DAU · usuarios activos diarios"
          value={fmtNum(dau)}
          icon={<Users size={15} />}
          foot={`${fmtNum(sessionEvents24h)} evento(s) de sesión · ${fmtPct(dau, overview.activeUsers)} de activos`}
          onClick={() => setDetailKpi('dau')}
        />
        <Kpi
          label="WAU · usuarios activos semanales"
          value={fmtNum(wau)}
          icon={<Users size={15} />}
          foot={`${fmtNum(sessionEvents7d)} evento(s) de sesión · 7 días`}
          onClick={() => setDetailKpi('wau')}
        />
        <Kpi
          label="MAU · usuarios activos mensuales"
          value={fmtNum(mau)}
          icon={<Users size={15} />}
          foot={`${fmtNum(sessionEvents30d)} evento(s) de sesión · ${fmtNum(overview.totalUsers)} registrados`}
          onClick={() => setDetailKpi('mau')}
        />
        <Kpi
          label="Tokens Clicky del mes"
          value={fmtNum(clickyTokens)}
          icon={<ScrollText size={15} />}
          tone="violet"
          foot={`${fmtNum(clickyRequests)} solicitud(es) · ${fmtNum(clickyEnabled)} empresas`}
          onClick={() => setDetailKpi('clickyTokens')}
        />
        <Kpi
          label="Almacenamiento usado"
          value={storageValue}
          icon={<Server size={15} />}
          tone="cyan"
          foot={storageFoot}
          onClick={() => setDetailKpi('storage')}
        />
      </div>

      <div className="sa-grid-2">
        <div className="sa-card">
          <div className="sa-section-head">
            <div>
              <div className="sa-section-title">Empresas con mayor actividad</div>
              <div className="sa-section-sub">Membresías activas sobre totales por empresa</div>
            </div>
            <Link to="/superadmin/companies" className="sa-btn sa-btn-secondary sa-btn-sm">Ver todas</Link>
          </div>
          {topCompanies.length === 0 ? (
            <EmptyState text="Sin empresas para el filtro actual." />
          ) : (
            <div className="sa-hbar-list">
              {topCompanies.map(({ company, pct, active, total }) => (
                <div className="sa-hbar-row" key={company.companyId}>
                  <div className="sa-hbar-head">
                    <span>{company.name}</span>
                    <span className="sa-muted">{pct}% · {fmtNum(active)}/{fmtNum(total)} activas</span>
                  </div>
                  <div className="sa-hbar-track">
                    <div className="sa-hbar-fill green" style={{ width: `${Math.max(4, pct)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
          {bottomCompanies.length > 0 ? (
            <>
              <div className="sa-section-head sa-mt-16" style={{ marginBottom: 8 }}>
                <div className="sa-section-title" style={{ fontSize: 13 }}>Menor actividad</div>
              </div>
              <div className="sa-hbar-list">
                {bottomCompanies.map(({ company, pct, active, total }) => (
                  <div className="sa-hbar-row" key={company.companyId}>
                    <div className="sa-hbar-head">
                      <span>{company.name}</span>
                      <span className="sa-muted">{pct}% · {fmtNum(active)}/{fmtNum(total)} activas</span>
                    </div>
                    <div className="sa-hbar-track">
                      <div className="sa-hbar-fill amber" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </div>

        <div className="sa-card">
          <div className="sa-section-head">
            <div>
              <div className="sa-section-title">Alertas administrativas y operativas</div>
              <div className="sa-section-sub">Requieren revisión del equipo SuperAdmin</div>
            </div>
            {alertTotal > 0 ? <Badge variant="warning">{fmtNum(alertTotal)}</Badge> : null}
          </div>
          {alerts.length === 0 ? (
            <EmptyState title="Sin alertas activas" text="No hay cobros vencidos, comprobantes en revisión ni avisos operativos pendientes." />
          ) : (
            <>
              <div className="sa-list-clean">
                {alerts.slice(0, 6).map((alert) => (
                  <div className="sa-list-row" key={alert.id}>
                    <div
                      className="sa-list-ico"
                      style={{
                        background: alert.severity === 'Alta' ? 'var(--sa-red-soft)' : 'var(--sa-amber-soft)',
                        color: alert.severity === 'Alta' ? 'var(--sa-red-text)' : 'var(--sa-amber-text)',
                      }}
                    >
                      !
                    </div>
                    <div className="sa-list-main">
                      <strong>{alert.title}</strong>
                      <span>{alert.detail}{alert.at ? ` · ${relativeTime(alert.at)}` : ''}</span>
                    </div>
                    <button type="button" className="sa-btn sa-btn-secondary sa-btn-sm" onClick={alert.action}>
                      {alert.actionLabel}
                    </button>
                  </div>
                ))}
              </div>
              <div className="sa-mt-12">
                <button type="button" className="sa-btn sa-btn-secondary sa-btn-sm" onClick={() => setDetailKpi('alerts')}>
                  Ver detalle de las {fmtNum(alertTotal)} alerta(s)
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="sa-card">
        <div className="sa-section-head">
          <div>
            <div className="sa-section-title">Actividad administrativa reciente</div>
            <div className="sa-section-sub">Últimos movimientos críticos registrados en auditoría</div>
          </div>
          <Link to="/superadmin/audit" className="sa-btn sa-btn-secondary sa-btn-sm">Ver auditoría</Link>
        </div>
        {recentAuditItems.length === 0 ? (
          <EmptyState text="Todavía no hay eventos de auditoría registrados." />
        ) : (
          <div className="sa-table-wrap">
            <table className="sa-data-table">
              <thead>
                <tr>
                  <th>Acción</th>
                  <th>Actor</th>
                  <th>Empresa</th>
                  <th>Riesgo</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {recentAuditItems.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Acción">
                      <div>
                        <div className="sa-cell-main">{item.action}</div>
                        <div className="sa-cell-sub">{item.summary}</div>
                      </div>
                    </td>
                    <td data-label="Actor">
                      <div className="sa-cell-main">
                        {item.actorUserId ? (adminNameById.get(item.actorUserId) ?? 'Usuario') : 'Sistema'}
                      </div>
                      <div className="sa-cell-sub">{item.actorRole || 'SuperAdmin'}</div>
                    </td>
                    <td data-label="Empresa">
                      {item.companyId ? (companyNameById.get(item.companyId) ?? item.companyId.slice(0, 8)) : <span className="sa-muted">Global</span>}
                    </td>
                    <td data-label="Riesgo">
                      <Badge variant={severityVariant(item.severity ?? '')}>{item.severity || '—'}</Badge>
                    </td>
                    <td data-label="Fecha">
                      <span className="sa-nowrap">{fmtDateTime(item.createdAtUtc)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="sa-grid-2">
        <div className="sa-card">
          <div className="sa-section-head">
            <div>
              <div className="sa-section-title">Últimas empresas registradas</div>
              <div className="sa-section-sub">
                {fmtNum(overview.totalCompanies)} empresas · {fmtNum(overview.activeCompanies)} activas
              </div>
            </div>
            <Link to="/superadmin/companies" className="sa-btn sa-btn-secondary sa-btn-sm">Ver todas</Link>
          </div>
          {latestCompanies.length === 0 ? (
            <EmptyState text="No hay empresas registradas para mostrar." />
          ) : (
            <div className="sa-list-clean">
              {latestCompanies.map((company) => (
                <div className="sa-list-row" key={company.companyId}>
                  <div className="sa-list-main">
                    <strong>{company.name}</strong>
                    <span>{company.slug}{company.vertical ? ` · ${company.vertical}` : ''}</span>
                  </div>
                  <Badge variant={statusVariant(company.status)}>{company.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sa-card">
          <div className="sa-section-head">
            <div>
              <div className="sa-section-title">Últimos admins registrados</div>
              <div className="sa-section-sub">
                {fmtNum(admins.length)} admins · {fmtNum(admins.filter((admin) => admin.isActive).length)} activos
              </div>
            </div>
            <Link to="/superadmin/admins" className="sa-btn sa-btn-secondary sa-btn-sm">Ver todos</Link>
          </div>
          {latestAdmins.length === 0 ? (
            <EmptyState text="No hay administradores registrados para mostrar." />
          ) : (
            <div className="sa-list-clean">
              {latestAdmins.map((admin) => (
                <div className="sa-list-row" key={admin.id}>
                  <div className="sa-list-main">
                    <strong>{`${admin.firstName} ${admin.lastName}`.trim() || admin.email}</strong>
                    <span>{admin.email}</span>
                  </div>
                  <Badge variant={admin.isActive ? 'success' : 'neutral'}>
                    {admin.isActive ? 'Activo' : 'Inactivo'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        portal
        open={detailKpi !== null}
        onClose={closeDetail}
        title={detailKpi ? detailTitles[detailKpi].title : ''}
        description={detailKpi ? detailTitles[detailKpi].description : undefined}
        className="sm:max-w-2xl"
      >
        <div className="space-y-4 px-5 py-4 text-sm sm:px-6">
          {detailKpi ? renderKpiDetail(detailKpi) : null}
        </div>
      </Modal>
    </>
  )
}
