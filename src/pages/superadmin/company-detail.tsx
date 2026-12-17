import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  Check,
  CreditCard,
  FileText,
  Globe,
  Mail,
  MapPin,
  Network,
  Phone,
  Receipt,
  Save,
  ShieldOff,
  Users,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { CardsSkeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { apiService, getApiError } from '@/lib/api'
import { cn } from '@/lib/utils'
import { statusLabel as invoiceStatusLabel } from './billing.types'
import { NatatoriosGeneralAdminPanel } from './natatorios-general-admin'

interface CompanyDetail {
  companyId: string
  name: string
  slug: string
  isActive: boolean
  status: string
  vertical?: string | null
  structureType: string
  parentCompanyId?: string | null
  parentCompanyName?: string | null
  childrenCount?: number
  email?: string | null
  phone?: string | null
  whatsapp?: string | null
  description?: string | null
  addressLine1?: string | null
  addressLine2?: string | null
  city?: string | null
  stateOrProvince?: string | null
  postalCode?: string | null
  country?: string | null
  companySlugLanding?: string | null
  emailNotificationsEnabled?: boolean
  createdAtUtc?: string
  sitesCount: number
  activeMemberships: number
  membershipsByRole: Record<string, number>
  enabledModulesCount: number
  enabledModules: string[]
  invoicesCount: number
  outstandingOriginalAmount: number
  lastInvoiceAtUtc?: string | null
  exclusionsCount: number
  recentInvoices: {
    invoiceId: string
    invoiceNumber: string
    periodYear: number
    periodMonth: number
    totalAmount: number
    status: string
    dueDateUtc: string
  }[]
  generatedAtUtc: string
}

interface CompanyModulesResponse {
  companyId: string
  companyName: string
  modules: Record<string, boolean>
}

type ModuleGroup = 'General' | 'Deportiva' | 'Fitness' | 'Natatorios'

interface ModuleDefinition {
  code: string
  label: string
  description: string
  group: ModuleGroup
}

const MODULE_DEFINITIONS: ModuleDefinition[] = [
  { code: 'PAYMENTS', label: 'Pagos y cuotas', description: 'Cobros, medios de pago y comprobantes de la institución.', group: 'General' },
  { code: 'DOCUMENTS', label: 'Documentos', description: 'Legajos y documentación de alumnos y socios.', group: 'General' },
  { code: 'NEWS', label: 'Novedades', description: 'Noticias y comunicados internos.', group: 'General' },
  { code: 'NOTIFICATIONS', label: 'Notificaciones', description: 'Avisos por email, push y campanita.', group: 'General' },
  { code: 'PUBLIC_PAGE', label: 'Página pública', description: 'Publica la página institucional con una URL propia.', group: 'General' },
  { code: 'QR_ATTENDANCE', label: 'Asistencia por QR', description: 'Control de asistencia mediante códigos QR.', group: 'General' },
  { code: 'EVENTS', label: 'Eventos', description: 'Creación y gestión de eventos institucionales.', group: 'General' },
  { code: 'VIDEO', label: 'Video', description: 'Herramientas de video y contenido audiovisual.', group: 'General' },
  { code: 'SPONSORS', label: 'Sponsors', description: 'Gestión de auspiciantes y patrocinadores.', group: 'General' },
  { code: 'ACCESS', label: 'Control de acceso', description: 'Acreditación y validación de accesos.', group: 'General' },
  { code: 'MATCHES', label: 'Partidos', description: 'Organización de partidos y encuentros.', group: 'Deportiva' },
  { code: 'TOURNAMENTS', label: 'Torneos', description: 'Cronogramas, llaves y resultados de torneos.', group: 'Deportiva' },
  { code: 'CLOTHING', label: 'Indumentaria', description: 'Tienda y pedidos de indumentaria.', group: 'Deportiva' },
  { code: 'FITNESS_MODALITIES', label: 'Modalidades', description: 'Modalidades y disciplinas de Fitness.', group: 'Fitness' },
  { code: 'FITNESS_MEMBERSHIPS', label: 'Membresías', description: 'Planes y membresías de socios.', group: 'Fitness' },
  { code: 'FITNESS_ATTENDANCE', label: 'Asistencias', description: 'Registro de asistencias a clases.', group: 'Fitness' },
  { code: 'FITNESS_WAITLIST', label: 'Lista de espera', description: 'Gestión de lista de espera y cupos.', group: 'Fitness' },
  { code: 'FITNESS_CREDITS', label: 'Saldos y créditos', description: 'Créditos y saldos a favor de socios.', group: 'Fitness' },
  { code: 'FITNESS_REPORTS', label: 'Reportes', description: 'Reportes operativos de Fitness.', group: 'Fitness' },
  { code: 'NATATORIOS_DASHBOARD', label: 'Inicio', description: 'Panel principal de Natatorios.', group: 'Natatorios' },
  { code: 'NATATORIOS_MEMBERS', label: 'Socios', description: 'Gestión de socios y socias.', group: 'Natatorios' },
  { code: 'NATATORIOS_FAMILIES', label: 'Grupos familiares', description: 'Vínculos y grupos familiares.', group: 'Natatorios' },
  { code: 'NATATORIOS_FACILITIES', label: 'Piletas y espacios', description: 'Piletas, sectores y capacidad.', group: 'Natatorios' },
  { code: 'NATATORIOS_ACTIVITIES', label: 'Actividades', description: 'Actividades y propuestas del natatorio.', group: 'Natatorios' },
  { code: 'NATATORIOS_LEVELS', label: 'Niveles', description: 'Niveles de aprendizaje y evaluación.', group: 'Natatorios' },
  { code: 'NATATORIOS_INSTRUCTORS', label: 'Profesores', description: 'Profesores e instructores.', group: 'Natatorios' },
  { code: 'NATATORIOS_SCHEDULES', label: 'Horarios', description: 'Horarios de clases y actividades.', group: 'Natatorios' },
  { code: 'NATATORIOS_CALENDAR', label: 'Calendario', description: 'Calendario de clases y eventos.', group: 'Natatorios' },
  { code: 'NATATORIOS_PLANS', label: 'Planes', description: 'Planes y contratos de socios.', group: 'Natatorios' },
  { code: 'NATATORIOS_PAYMENTS', label: 'Cuotas y pagos', description: 'Cuotas, pagos y comprobantes.', group: 'Natatorios' },
  { code: 'NATATORIOS_ATTENDANCE', label: 'Asistencias', description: 'Asistencias a clases y recuperaciones.', group: 'Natatorios' },
  { code: 'NATATORIOS_MAKEUPS', label: 'Recuperaciones', description: 'Clases de recuperación.', group: 'Natatorios' },
  { code: 'NATATORIOS_FREE_SWIM', label: 'Natación libre', description: 'Turnos y control de natación libre.', group: 'Natatorios' },
  { code: 'NATATORIOS_ASSESSMENTS', label: 'Evaluaciones', description: 'Evaluaciones y seguimiento de alumnos.', group: 'Natatorios' },
  { code: 'NATATORIOS_TRIAL_CLASSES', label: 'Clases de prueba', description: 'Reservas y seguimiento de clases de prueba.', group: 'Natatorios' },
  { code: 'NATATORIOS_REPORTS', label: 'Reportes', description: 'Reportes operativos de Natatorios.', group: 'Natatorios' },
]

const VERTICAL_LABELS: Record<string, string> = {
  Deportiva: 'Deportiva',
  Educativa: 'Educativa',
  Fitness: 'Fitness',
  Natatorios: 'Natatorios',
}

const STRUCTURE_LABELS: Record<string, string> = {
  Individual: 'Empresa individual',
  Group: 'Grupo empresarial',
  Child: 'Sede / empresa hija',
}

const ROLE_LABELS: Record<string, string> = {
  SuperAdmin: 'Superadministrador',
  Admin: 'Administrador',
  Student: 'Alumno',
  Teacher: 'Docente',
  Docente: 'Docente',
  Delegate: 'Delegado',
  Guardian: 'Tutor / familiar',
  EventOperator: 'Operador de eventos',
  NatatoriosInstructor: 'Profesor de Natatorios',
}

const STATUS_LABELS: Record<string, string> = {
  Active: 'Activa',
  Configuration: 'En configuración',
  Suspended: 'Suspendida',
  Inactive: 'Inactiva',
}

const MODULE_GROUP_LABELS: Record<ModuleGroup, string> = {
  General: 'Módulos generales',
  Deportiva: 'Módulos deportivos',
  Fitness: 'Módulos de Fitness',
  Natatorios: 'Módulos de Natatorios',
}

function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(value)
}

function statusTone(detail: CompanyDetail): 'success' | 'warning' | 'default' {
  if (detail.status === 'Configuration') return 'warning'
  if (detail.status === 'Suspended' || !detail.isActive) return 'default'
  return 'success'
}

function statusText(detail: CompanyDetail): string {
  if (!detail.isActive) return 'Inactiva'
  return STATUS_LABELS[detail.status] ?? detail.status
}

function sanitizeModuleKey(key: string): string {
  return key.trim().toUpperCase()
}

export default function SuperAdminCompanyDetailPage() {
  return <ToastProvider><CompanyDetailContent /></ToastProvider>
}

function CompanyDetailContent() {
  const { companyId = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const [moduleValues, setModuleValues] = useState<Record<string, boolean>>({})
  const [baselineModules, setBaselineModules] = useState<Record<string, boolean>>({})

  const detailQuery = useQuery({
    queryKey: ['superadmin-company-detail', companyId],
    queryFn: () => apiService.get<CompanyDetail>(`/api/superadmin/companies/${companyId}/detail`),
    enabled: !!companyId,
  })

  const modulesQuery = useQuery({
    queryKey: ['superadmin-company-modules', companyId],
    queryFn: () => apiService.get<CompanyModulesResponse>(`/api/superadmin/companies/${companyId}/clothing/modules`),
    enabled: !!companyId,
  })

  useEffect(() => {
    if (!modulesQuery.data) return
    const normalized: Record<string, boolean> = {}
    for (const def of MODULE_DEFINITIONS) {
      normalized[def.code] = Boolean(modulesQuery.data.modules?.[def.code.toLowerCase()])
    }
    for (const [key, value] of Object.entries(modulesQuery.data.modules ?? {})) {
      const code = sanitizeModuleKey(key)
      if (!(code in normalized)) normalized[code] = Boolean(value)
    }
    setModuleValues(normalized)
    setBaselineModules(normalized)
  }, [modulesQuery.data])

  const saveModulesMutation = useMutation({
    mutationFn: () => {
      const modulesPayload: Record<string, boolean> = {}
      for (const def of visibleModuleDefs) {
        const disabled = def.code === 'ACCESS' && detail?.structureType === 'Group'
        modulesPayload[def.code.toLowerCase()] = disabled ? false : Boolean(moduleValues[def.code])
      }
      return apiService.put<CompanyModulesResponse>(
        `/api/superadmin/companies/${companyId}/clothing/modules`,
        { modules: modulesPayload },
      )
    },
    onSuccess: (updated) => {
      const normalized: Record<string, boolean> = {}
      for (const def of MODULE_DEFINITIONS) {
        normalized[def.code] = Boolean(updated.modules?.[def.code.toLowerCase()])
      }
      setModuleValues(normalized)
      setBaselineModules(normalized)
      qc.invalidateQueries({ queryKey: ['superadmin-company-modules', companyId] })
      qc.invalidateQueries({ queryKey: ['superadmin-company-detail', companyId] })
      qc.invalidateQueries({ queryKey: ['superadmin-companies'] })
      toast('Módulos actualizados.')
    },
    onError: (error) => toast(getApiError(error) || 'No se pudieron actualizar los módulos.', 'error'),
  })

  const detail = detailQuery.data
  const visibleModuleDefs = useMemo(() => {
    if (!detail) return []
    return MODULE_DEFINITIONS.filter((def) => {
      if (def.group === 'General') return true
      if (def.group === 'Fitness') return detail.vertical === 'Fitness'
      if (def.group === 'Natatorios') return detail.vertical === 'Natatorios'
      return true
    })
  }, [detail])

  const groupedModules = useMemo(() => {
    const groups: Array<{ group: ModuleGroup; items: ModuleDefinition[] }> = []
    for (const group of ['General', 'Deportiva', 'Fitness', 'Natatorios'] as ModuleGroup[]) {
      const items = visibleModuleDefs.filter((def) => def.group === group)
      if (items.length > 0) groups.push({ group, items })
    }
    return groups
  }, [visibleModuleDefs])

  const isDirty = visibleModuleDefs.some((def) => Boolean(moduleValues[def.code]) !== Boolean(baselineModules[def.code]))
  const enabledVisibleCount = visibleModuleDefs.filter((def) => {
    if (def.code === 'ACCESS' && detail?.structureType === 'Group') return false
    return Boolean(moduleValues[def.code])
  }).length

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-5 pb-8">
        <div>
          <h1 className="text-xl font-black sm:text-2xl">Detalle de empresa</h1>
          <p className="mt-1 text-sm text-slate-500">Cargando datos, módulos y facturación...</p>
        </div>
        <CardsSkeleton count={8} />
      </div>
    )
  }

  if (detailQuery.isError || !detail) {
    return (
      <div className="space-y-5 pb-8">
        <Button variant="outline" size="sm" onClick={() => navigate('/superadmin/companies')}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a empresas
        </Button>
        <Card className="space-y-3 p-6">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudo cargar el detalle de la empresa.</p>
          <p className="break-words text-xs text-slate-500 dark:text-slate-400">{getApiError(detailQuery.error)}</p>
          <Button variant="outline" size="sm" onClick={() => void detailQuery.refetch()}>Reintentar</Button>
        </Card>
      </div>
    )
  }

  const roleRows = Object.entries(detail.membershipsByRole).sort((a, b) => b[1] - a[1])
  const addressParts = [
    detail.addressLine1,
    detail.addressLine2,
    detail.city,
    detail.stateOrProvince,
    detail.postalCode,
    detail.country,
  ].filter(Boolean)

  const actionLinkClass =
    'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Button variant="outline" size="sm" onClick={() => navigate('/superadmin/companies')} className="min-h-9">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver a empresas
          </Button>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" aria-hidden="true">
              {detail.structureType === 'Group' ? <Network className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
            </span>
            <h1 className="min-w-0 break-words text-xl font-black sm:text-2xl">{detail.name}</h1>
            <Badge variant={statusTone(detail)}>{statusText(detail)}</Badge>
          </div>
          <p className="mt-2 break-all text-xs text-slate-500 dark:text-slate-400">
            Identificador: <span className="font-mono">{detail.slug}</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge variant="default">{STRUCTURE_LABELS[detail.structureType] ?? detail.structureType}</Badge>
            {detail.vertical && detail.structureType !== 'Group' && (
              <Badge variant="info">{VERTICAL_LABELS[detail.vertical] ?? detail.vertical}</Badge>
            )}
            {detail.parentCompanyName && (
              <Badge variant="warning">Pertenece a {detail.parentCompanyName}</Badge>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 lg:justify-end">
          <button type="button" onClick={() => navigate('/superadmin/modules')} className={actionLinkClass}>
            Módulos masivos
          </button>
          <button type="button" onClick={() => navigate('/superadmin/billing/invoices')} className={actionLinkClass}>
            <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
            Cobros
          </button>
          <button type="button" onClick={() => navigate('/superadmin/billing/exclusions')} className={actionLinkClass}>
            <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
            Exclusiones
          </button>
        </div>
      </div>

      <section aria-label="Indicadores de la empresa" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard icon={<Building2 className="h-4 w-4" />} label="Sedes" value={String(detail.sitesCount)} />
        <MetricCard icon={<Users className="h-4 w-4" />} label="Membresías activas" value={String(detail.activeMemberships)} />
        <MetricCard icon={<Check className="h-4 w-4" />} label="Módulos habilitados" value={String(enabledVisibleCount)} />
        <MetricCard icon={<Receipt className="h-4 w-4" />} label="Facturas" value={String(detail.invoicesCount)} />
        <MetricCard icon={<CreditCard className="h-4 w-4" />} label="Deuda original" value={formatCurrency(detail.outstandingOriginalAmount)} />
        <MetricCard icon={<ShieldOff className="h-4 w-4" />} label="Exclusiones" value={String(detail.exclusionsCount)} />
        <MetricCard icon={<Network className="h-4 w-4" />} label="Empresa padre" value={detail.parentCompanyName ?? 'Sin empresa padre'} />
        <MetricCard icon={<Receipt className="h-4 w-4" />} label="Última factura" value={formatDate(detail.lastInvoiceAtUtc)} />
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="space-y-4">
          <Card className="min-w-0 space-y-4 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300" aria-hidden="true">
                <FileText className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold">Datos de la empresa</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Información de contacto y configuración general.</p>
              </div>
            </div>

            {detail.description && (
              <p className="break-words rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                {detail.description}
              </p>
            )}

            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-3 dark:divide-slate-800 dark:border-slate-700">
              <InfoRow label="Tipo de empresa" value={STRUCTURE_LABELS[detail.structureType] ?? detail.structureType} />
              {detail.structureType !== 'Group' && (
                <InfoRow label="Vertical" value={detail.vertical ? (VERTICAL_LABELS[detail.vertical] ?? detail.vertical) : 'Sin vertical asignada'} />
              )}
              {detail.structureType === 'Group' && (
                <InfoRow label="Empresas hijas" value={String(detail.childrenCount ?? 0)} />
              )}
              {detail.parentCompanyName && <InfoRow label="Empresa padre" value={detail.parentCompanyName} />}
              <InfoRow
                label="Email"
                value={detail.email ? (
                  <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />{detail.email}</span>
                ) : null}
              />
              <InfoRow
                label="Teléfono"
                value={detail.phone ? (
                  <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />{detail.phone}</span>
                ) : null}
              />
              <InfoRow label="WhatsApp" value={detail.whatsapp} />
              <InfoRow
                label="Dirección"
                value={addressParts.length > 0 ? (
                  <span className="inline-flex items-start gap-1.5 text-right">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="break-words">{addressParts.join(', ')}</span>
                  </span>
                ) : null}
              />
              <InfoRow
                label="Página pública"
                value={detail.companySlugLanding ? (
                  <span className="inline-flex items-center gap-1.5"><Globe className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />/c/{detail.companySlugLanding}</span>
                ) : null}
              />
              <InfoRow label="Notificaciones por email" value={detail.emailNotificationsEnabled ? 'Habilitadas' : 'Deshabilitadas'} />
              <InfoRow label="Alta" value={formatDate(detail.createdAtUtc)} />
            </dl>
          </Card>

          <Card className="min-w-0 space-y-3 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300" aria-hidden="true">
                <Users className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold">Membresías por rol</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Usuarios activos vinculados a esta empresa.</p>
              </div>
            </div>
            {roleRows.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                Sin membresías activas.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {roleRows.map(([role, count]) => (
                  <li key={role} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
                    <span className="min-w-0 break-words text-slate-700 dark:text-slate-200">{ROLE_LABELS[role] ?? role}</span>
                    <span className="shrink-0 font-bold tabular-nums">{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="min-w-0 space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-16 flex-1 items-start gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300" aria-hidden="true">
                  <Check className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold">Módulos habilitados</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Activá o desactivá los módulos de esta empresa. Los cambios se guardan juntos.
                  </p>
                </div>
              </div>
              <Badge variant="info" className="shrink-0">
                {enabledVisibleCount} de {visibleModuleDefs.length}
              </Badge>
            </div>

            {modulesQuery.isLoading ? (
              <div className="flex items-center justify-center py-8 text-slate-400" role="status">
                <Spinner />
                <span className="ml-2 text-xs">Cargando módulos...</span>
              </div>
            ) : modulesQuery.isError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
                <p className="font-semibold">No se pudieron cargar los módulos.</p>
                <p className="mt-1 break-words">{getApiError(modulesQuery.error)}</p>
                <Button variant="outline" size="sm" className="mt-2" onClick={() => void modulesQuery.refetch()}>
                  Reintentar
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {groupedModules.map(({ group, items }) => (
                  <div key={group}>
                    <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {MODULE_GROUP_LABELS[group]}
                    </h3>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {items.map((def) => {
                        const disabled = def.code === 'ACCESS' && detail.structureType === 'Group'
                        const checked = disabled ? false : Boolean(moduleValues[def.code])
                        return (
                          <label
                            key={def.code}
                            className={cn(
                              'flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition',
                              disabled
                                ? 'cursor-not-allowed border-slate-200 opacity-60 dark:border-slate-700'
                                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60',
                              checked && !disabled && 'border-blue-200 bg-blue-50/50 dark:border-blue-900/60 dark:bg-blue-950/20',
                            )}
                          >
                            <input
                              type="checkbox"
                              role="switch"
                              checked={checked}
                              disabled={disabled}
                              onChange={(e) => setModuleValues((prev) => ({ ...prev, [def.code]: e.target.checked }))}
                              aria-label={`${checked ? 'Desactivar' : 'Activar'} módulo ${def.label}`}
                              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-blue-600 focus:ring-blue-500 dark:border-slate-600"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block break-words text-xs font-semibold text-slate-800 dark:text-slate-100">{def.label}</span>
                              <span className="mt-0.5 block break-words text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                                {disabled ? 'Solo disponible en empresas operativas (no en grupos).' : def.description}
                              </span>
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                ))}

                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
                    {isDirty ? 'Tenés cambios sin guardar.' : 'Los módulos están actualizados.'}
                  </p>
                  <div className="flex flex-col-reverse gap-2 sm:flex-row">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!isDirty || saveModulesMutation.isPending}
                      onClick={() => setModuleValues(baselineModules)}
                      className="min-h-9"
                    >
                      Descartar cambios
                    </Button>
                    <Button
                      size="sm"
                      loading={saveModulesMutation.isPending}
                      disabled={!isDirty}
                      onClick={() => saveModulesMutation.mutate()}
                      className="min-h-9 bg-slate-800 text-white hover:bg-slate-700"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      Guardar módulos
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </Card>

          {detail.vertical === 'Natatorios' && detail.structureType !== 'Group' && (
            <Card className="min-w-0 p-4 sm:p-5">
              <NatatoriosGeneralAdminPanel companySlug={detail.slug} />
            </Card>
          )}
        </div>
      </div>

      <Card className="min-w-0 space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300" aria-hidden="true">
              <Receipt className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold">Facturación reciente</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Últimos cargos emitidos a esta empresa.</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/superadmin/billing/invoices')} className="min-h-9">
            Ver todos los cobros
          </Button>
        </div>

        {detail.recentInvoices.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Esta empresa todavía no tiene facturas registradas.
          </p>
        ) : (
          <ul className="space-y-2">
            {detail.recentInvoices.map((invoice) => (
              <li
                key={invoice.invoiceId}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="break-words font-semibold">{invoice.invoiceNumber}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Período {String(invoice.periodMonth).padStart(2, '0')}/{invoice.periodYear} · Vence {formatDate(invoice.dueDateUtc)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <span className="text-sm font-bold tabular-nums">{formatCurrency(invoice.totalAmount)}</span>
                  <Badge variant={invoice.status === 'Paid' ? 'success' : invoice.status === 'Cancelled' ? 'default' : invoice.status === 'Overdue' ? 'danger' : 'warning'}>
                    {invoiceStatusLabel(invoice.status)}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

function MetricCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <Card className="min-w-0 p-3 sm:p-4">
      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800" aria-hidden="true">
          {icon}
        </span>
        <p className="min-w-0 break-words text-[10px] font-bold uppercase tracking-wide sm:text-[11px]">{label}</p>
      </div>
      <p className="mt-2 break-words text-base font-black tabular-nums sm:text-lg">{value}</p>
    </Card>
  )
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  const empty = value === null || value === undefined || value === ''
  return (
    <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <dt className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="min-w-0 break-words text-xs font-medium text-slate-800 dark:text-slate-200 sm:text-right">
        {empty ? '—' : value}
      </dd>
    </div>
  )
}
