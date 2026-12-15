import { useMemo } from 'react'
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
  UserCog,
  Users,
} from 'lucide-react'
import { apiService, getApiError } from '@/lib/api'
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
}: {
  label: string
  value: string
  icon: React.ReactNode
  tone?: string
  foot?: React.ReactNode
}) {
  return (
    <div className={`sa-kpi${tone ? ` sa-tone-${tone}` : ''}`}>
      <div className="sa-kpi-top">
        <span className="sa-kpi-label">{label}</span>
        <span className="sa-kpi-ico" aria-hidden="true">{icon}</span>
      </div>
      <div className="sa-kpi-value">{value}</div>
      {foot ? <div className="sa-kpi-foot">{foot}</div> : null}
    </div>
  )
}

function Badge({ children, variant = 'neutral' }: { children: React.ReactNode; variant?: string }) {
  return <span className={`sa-badge sa-badge-${variant}`}>{children}</span>
}

export function SuperAdminDashboard() {
  const navigate = useNavigate()
  const { filters, isActive: filtersActive, clearAll } = useSuperAdminFilters()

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

  const { data: billingAttention } = useQuery({
    queryKey: ['superadmin-dashboard-attention'],
    queryFn: () => apiService.get<Attention>('/api/superadmin/billing/invoices/attention'),
  })

  const { data: natatoriosPending } = useQuery({
    queryKey: ['superadmin-dashboard-natatorios-pending'],
    queryFn: () => apiService.get<PendingNatatoriosResponse>(
      '/api/superadmin/natatorios/general-admin/pending?page=1&pageSize=5',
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

  const alerts = useMemo(() => {
    const list: Array<{
      id: string
      title: string
      detail: string
      at?: string | null
      severity: 'Alta' | 'Media'
      actionLabel: string
      action: () => void
    }> = []

    for (const item of billingAttention?.overdueInvoices ?? []) {
      list.push({
        id: `overdue-${item.invoiceId}`,
        title: 'Factura comercial vencida',
        detail: `${item.companyName} · período ${item.period} · ${fmtMoney(item.totalExpected || item.totalOriginal)}`,
        at: item.dueDateUtc,
        severity: 'Alta',
        actionLabel: 'Ver cobros',
        action: () => navigate('/superadmin/billing/invoices'),
      })
    }

    for (const item of billingAttention?.pendingProofs ?? []) {
      list.push({
        id: `proof-${item.invoiceId}`,
        title: 'Comprobante en revisión',
        detail: `${item.companyName} · período ${item.period} · ${fmtMoney(item.totalExpected || item.totalOriginal)}`,
        at: item.submittedAtUtc,
        severity: 'Media',
        actionLabel: 'Revisar',
        action: () => navigate('/superadmin/billing/invoices'),
      })
    }

    for (const item of natatoriosPending?.items ?? []) {
      list.push({
        id: `nat-${item.companyId}`,
        title: 'Natatorios sin administrador general',
        detail: `${item.companyName} · ${fmtNum(item.adminCount)} admin(s)`,
        severity: 'Media',
        actionLabel: 'Asignar',
        action: () => navigate('/superadmin/companies'),
      })
    }

    if ((infrastructure?.failedWebhookEventsLast24h ?? 0) > 0) {
      list.push({
        id: 'webhooks-failed',
        title: 'Webhooks de Mercado Pago con errores',
        detail: `${fmtNum(infrastructure!.failedWebhookEventsLast24h)} fallidos en las últimas 24 h`,
        at: infrastructure?.checkedAtUtc,
        severity: 'Alta',
        actionLabel: 'Ver infraestructura',
        action: () => navigate('/superadmin/infrastructure'),
      })
    }

    return list.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'Alta' ? -1 : 1))
  }, [billingAttention, natatoriosPending, infrastructure, navigate])

  const alertTotal =
    (billingAttention?.pendingProofs.length ?? 0) +
    (billingAttention?.overdueInvoices.length ?? 0) +
    (natatoriosPending?.totalCount ?? natatoriosPending?.items?.length ?? 0) +
    ((infrastructure?.failedWebhookEventsLast24h ?? 0) > 0 ? 1 : 0)
  const highAlertCount =
    (billingAttention?.overdueInvoices.length ?? 0) +
    (natatoriosPending?.totalCount ?? natatoriosPending?.items?.length ?? 0) +
    ((infrastructure?.failedWebhookEventsLast24h ?? 0) > 0 ? 1 : 0)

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
  const storageConfigured = infraOk ? Boolean(infrastructure.storageConfigured) : false
  const storageTitle = !infraOk
    ? 'Almacenamiento de archivos'
    : infrastructure.storageProvider === 'azure'
      ? 'Almacenamiento Azure Blob'
      : infrastructure.storageProvider === 'supabase'
        ? 'Almacenamiento Supabase'
        : 'Almacenamiento de archivos'
  const schedulerLastError = infraOk ? infrastructure.schedulerLastError : null
  const schedulerCycles = infraOk ? Number(infrastructure.schedulerCycles) || 0 : 0
  const schedulerHasRuns = schedulerCycles > 0 || Boolean(infrastructure?.schedulerLastSuccessAtUtc)
  const schedulerOperational = infraOk && !schedulerLastError && schedulerHasRuns
  const jobsPending = infraOk ? Number(infrastructure.jobsPending) || 0 : 0
  const jobsProcessing = infraOk ? Number(infrastructure.jobsProcessing) || 0 : 0
  const jobsFailedLast24h = infraOk ? Number(infrastructure.jobsFailedLast24h) || 0 : 0
  const serviceStatus = !infraOk
    ? { label: 'No disponible', variant: 'neutral' }
    : infrastructure.failedWebhookEventsLast24h > 0 || !storageConfigured || Boolean(schedulerLastError)
      ? { label: 'Operativo con alertas', variant: 'warning' }
      : { label: 'Operativo', variant: 'success' }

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
                    {storageConfigured
                      ? 'Configurado en el backend (verificación de presencia de configuración)'
                      : 'Sin configuración de storage en el backend'}
                  </span>
                </div>
                <Badge variant={storageConfigured ? 'success' : 'warning'}>
                  {storageConfigured ? 'Configurado' : 'Sin configurar'}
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
        />
        <Kpi
          label="Alumnos activos"
          value={fmtNum(activeStudents)}
          icon={<Users size={15} />}
          tone="green"
          foot={<>{fmtNum(Math.max(0, totalStudents - activeStudents))} inactivos · {fmtNum(totalStudents)} totales</>}
        />
        <Kpi
          label="Usuarios activos"
          value={fmtNum(overview.activeUsers)}
          icon={<Users size={15} />}
          foot={<>{fmtNum(overview.activeMemberships)} membresías activas · {fmtNum(overview.totalUsers)} usuarios totales</>}
        />
        <Kpi
          label="Facturación mensual"
          value={fmtMoney(overview.billedCurrentMonth)}
          icon={<Receipt size={15} />}
          foot="ClassClick → empresas · período actual"
        />
        <Kpi
          label="Deuda de clientes"
          value={fmtMoney(outstandingDebt)}
          icon={<CreditCard size={15} />}
          tone={outstandingDebt > 0 ? 'amber' : ''}
          foot={<>{fmtNum(invoiceDebtCount)} cobro(s) pendientes o vencidos · {fmtNum(overview.billingExclusions)} exclusiones</>}
        />
        <Kpi
          label="Consumo Clicky"
          value={fmtUsd(clickyCost, clickyCurrency)}
          icon={<ScrollText size={15} />}
          tone="violet"
          foot={<>{fmtNum(clickyEnabled)} empresas habilitadas · costo real: no disponible</>}
        />
        <Kpi
          label="Errores registrados"
          value={fmtNum(errorsRegistered)}
          icon={<AlertTriangle size={15} />}
          tone={errorsRegistered > 20 ? 'red' : ''}
          foot="Webhooks fallidos + auditoría crítica · últimos 30 días"
        />
        <Kpi
          label="Alertas activas"
          value={fmtNum(alertTotal)}
          icon={<Server size={15} />}
          tone={alertTotal > 0 ? 'amber' : 'green'}
          foot={<>{fmtNum(highAlertCount)} de prioridad alta</>}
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
          value="No disponible"
          icon={<Users size={15} />}
          foot="Sin fuente de eventos de actividad de sesiones"
        />
        <Kpi
          label="WAU · usuarios activos semanales"
          value="No disponible"
          icon={<Users size={15} />}
          foot="Sin fuente de eventos de actividad de sesiones"
        />
        <Kpi
          label="MAU · usuarios activos mensuales"
          value="No disponible"
          icon={<Users size={15} />}
          foot={`${fmtNum(overview.totalUsers)} usuarios registrados en el sistema`}
        />
        <Kpi
          label="Costo real Clicky"
          value="No disponible"
          icon={<ScrollText size={15} />}
          foot="Se muestra cuando el proveedor exponga costos reales"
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
    </>
  )
}
