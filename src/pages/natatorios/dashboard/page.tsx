import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { usePermission } from '@/hooks/usePermission'
import { money } from '../components/finance-ui'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { NatatoriosPageHeader } from '../components/page-header'
import {
  Building2,
  CalendarClock,
  CalendarDays,
  CircleAlert,
  ClipboardList,
  CreditCard,
  Dumbbell,
  LifeBuoy,
  Medal,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  UsersRound,
  Waves,
} from 'lucide-react'

interface NatatoriosModuleState {
  code: string
  isEnabled: boolean
  isOperative: boolean
}

interface NatatoriosDashboard {
  companyId: string
  companyName: string
  companySlug: string
  createdAtUtc: string
  adminCount: number
  usersByRole: Record<string, number>
  modules: NatatoriosModuleState[]
}

const MODULE_LABELS: Record<string, string> = {
  NATATORIOS_DASHBOARD: 'Inicio',
  NATATORIOS_MEMBERS: 'Socios',
  NATATORIOS_FAMILIES: 'Grupos familiares',
  NATATORIOS_FACILITIES: 'Piletas y espacios',
  NATATORIOS_ACTIVITIES: 'Actividades',
  NATATORIOS_LEVELS: 'Niveles',
  NATATORIOS_INSTRUCTORS: 'Profesores',
  NATATORIOS_SCHEDULES: 'Horarios',
  NATATORIOS_CALENDAR: 'Calendario',
  NATATORIOS_PLANS: 'Planes',
  NATATORIOS_PAYMENTS: 'Cuotas y pagos',
  NATATORIOS_ATTENDANCE: 'Asistencias',
  NATATORIOS_MAKEUPS: 'Recuperaciones',
  NATATORIOS_FREE_SWIM: 'Natación libre',
  NATATORIOS_ASSESSMENTS: 'Evaluaciones',
  NATATORIOS_TRIAL_CLASSES: 'Clases de prueba',
  NATATORIOS_REPORTS: 'Reportes',
}

const MODULE_ICONS: Record<string, React.ReactNode> = {
  NATATORIOS_DASHBOARD: <Sparkles className="h-4 w-4" />,
  NATATORIOS_MEMBERS: <Users className="h-4 w-4" />,
  NATATORIOS_FAMILIES: <UsersRound className="h-4 w-4" />,
  NATATORIOS_FACILITIES: <Waves className="h-4 w-4" />,
  NATATORIOS_ACTIVITIES: <Dumbbell className="h-4 w-4" />,
  NATATORIOS_LEVELS: <Medal className="h-4 w-4" />,
  NATATORIOS_INSTRUCTORS: <ShieldCheck className="h-4 w-4" />,
  NATATORIOS_SCHEDULES: <CalendarClock className="h-4 w-4" />,
  NATATORIOS_CALENDAR: <CalendarDays className="h-4 w-4" />,
  NATATORIOS_PLANS: <LifeBuoy className="h-4 w-4" />,
  NATATORIOS_PAYMENTS: <CreditCard className="h-4 w-4" />,
  NATATORIOS_ATTENDANCE: <ClipboardList className="h-4 w-4" />,
  NATATORIOS_MAKEUPS: <Target className="h-4 w-4" />,
  NATATORIOS_FREE_SWIM: <Waves className="h-4 w-4" />,
  NATATORIOS_ASSESSMENTS: <ClipboardList className="h-4 w-4" />,
  NATATORIOS_TRIAL_CLASSES: <Target className="h-4 w-4" />,
  NATATORIOS_REPORTS: <TrendingUp className="h-4 w-4" />,
}

function formatUtcDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('es-AR', { dateStyle: 'long', timeZone: 'UTC' }).format(date)
}

function StatCard({
  icon,
  value,
  label,
  hint,
}: {
  icon: React.ReactNode
  value: string | number
  label: string
  hint?: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-100 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400 sm:h-[42px] sm:w-[42px]">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xl font-bold leading-tight text-slate-900 tabular-nums dark:text-white sm:text-2xl">{value}</p>
        <p className="text-[11px] font-medium leading-tight text-slate-500 dark:text-slate-400 sm:text-xs">{label}</p>
        {hint && <p className="mt-0.5 text-[11px] font-semibold leading-tight text-cyan-600 dark:text-cyan-400">{hint}</p>}
      </div>
    </div>
  )
}

export function NatatoriosDashboardPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''

  const canManageAdmins = usePermission('natatorios-admin-management')
  const canEditCompany = usePermission('natatorios-settings')

  const query = useQuery({
    queryKey: ['natatorios-dashboard', slug],
    queryFn: ({ signal }) => apiService.get<NatatoriosDashboard>(`/api/admin/${slug}/natatorios/dashboard`, { signal }),
    enabled: !!slug,
    retry: false,
  })

  const summaryQuery = useQuery({
    queryKey: ['natatorios-summary', slug],
    queryFn: () => natatoriosApi.summary(slug),
    enabled: !!slug,
    retry: false,
  })

  if (query.isLoading) return <div className="flex justify-center py-20"><Spinner /></div>
  if (query.isError || !query.data) {
    return (
      <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
        No se pudo cargar el panel de Natatorios.
      </Card>
    )
  }

  const dashboard = query.data
  const summary = summaryQuery.data
  const enabledModules = dashboard.modules.filter((module) => module.isEnabled)
  const plannedModules = dashboard.modules.filter((module) => module.isEnabled && !module.isOperative)
  const totalUsers = Object.values(dashboard.usersByRole).reduce((sum, count) => sum + count, 0)

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Inicio"
        description="Panel administrativo de ClassClick Natatorios."
        actions={
          <div className="flex items-center gap-2.5">
            <Waves className="h-5 w-5 text-[#3478FF] dark:text-[#3B9EFF]" />
            <div className="flex flex-col">
              <span className="text-sm font-bold leading-tight text-slate-900 dark:text-white">{dashboard.companyName}</span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Vertical Natatorios</span>
            </div>
          </div>
        }
      />

      {/* Identidad de la institución: datos reales de la empresa creada. */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0D1A2E] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{dashboard.companyName}</h2>
              <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-bold text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
                Natatorios
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Institución creada el {formatUtcDate(dashboard.createdAtUtc)} · Slug: {dashboard.companySlug}
            </p>
          </div>
          <div className="rounded-xl border border-amber-200/70 bg-amber-500/[0.06] p-3 text-xs text-amber-700 dark:border-amber-500/20 dark:text-amber-400">
            <span className="flex items-center gap-1.5 font-bold">
              <CircleAlert className="h-3.5 w-3.5" />
              Operación habilitada
            </span>
            <p className="mt-1 max-w-[280px] leading-snug">
              Socios, familias, inscripciones y gestión financiera ya están disponibles según permisos.
            </p>
          </div>
        </div>
      </div>

      {/* Estado real verificable: solo usuarios y módulos efectivamente creados. */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <StatCard
          icon={<Users className="h-5 w-5" />}
          value={dashboard.adminCount}
          label="Administradores"
          hint="de la institución"
        />
        <StatCard
          icon={<UsersRound className="h-5 w-5" />}
          value={totalUsers}
          label="Usuarios vinculados"
          hint={`${Object.keys(dashboard.usersByRole).length} rol(es)`}
        />
        <StatCard
          icon={<Sparkles className="h-5 w-5" />}
          value={`${enabledModules.length}/${dashboard.modules.length}`}
          label="Módulos registrados"
          hint="habilitados"
        />
      </div>

      {summary && (
        <div>
          <h3 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Estado operativo</h3>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
            <StatCard icon={<Users className="h-5 w-5" />} value={summary.membersActive} label="Socios activos" hint={`${summary.membersTotal} total`} />
            <StatCard icon={<ClipboardList className="h-5 w-5" />} value={summary.enrollmentsActive} label="Inscripciones activas" hint={`${summary.enrollmentsTotal} total`} />
            <StatCard icon={<CreditCard className="h-5 w-5" />} value={summary.chargesPending + summary.chargesOverdue} label="Cuotas con saldo" hint={`${summary.chargesOverdue} vencidas`} />
            <StatCard icon={<TrendingUp className="h-5 w-5" />} value={money(summary.outstandingTotal)} label="Deuda pendiente" hint={`${summary.debtMembers} socios`} />
            <StatCard icon={<CreditCard className="h-5 w-5" />} value={money(summary.paymentsApprovedAmount)} label="Pagos aprobados" hint={`${summary.paymentsApproved} pagos`} />
            <StatCard icon={<ClipboardList className="h-5 w-5" />} value={summary.attendancePresent} label="Asistencias presentes" hint={`${summary.attendanceAbsent} ausencias`} />
            <StatCard icon={<Target className="h-5 w-5" />} value={summary.recoveriesPending} label="Recuperaciones pendientes" hint={`${summary.recoveriesApproved} aprobadas`} />
            <StatCard icon={<Target className="h-5 w-5" />} value={summary.trialsPending} label="Pruebas pendientes" hint={`${summary.trialsConfirmed} confirmadas`} />
          </div>
        </div>
      )}

      {/* Accesos realmente implementados en esta etapa. */}
      <div>
        <h3 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Acceso rápido</h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {canManageAdmins && (
            <Link
              to={`/natatorios/${slug}/permissions`}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-cyan-300 hover:bg-cyan-50/40 dark:border-white/10 dark:bg-[#0D1A2E] dark:text-slate-200 dark:hover:border-cyan-500/30 dark:hover:bg-cyan-500/[0.06]"
            >
              <ShieldCheck className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
              Roles y Permisos
            </Link>
          )}
          {canEditCompany && (
            <Link
              to={`/natatorios/${slug}/company`}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-cyan-300 hover:bg-cyan-50/40 dark:border-white/10 dark:bg-[#0D1A2E] dark:text-slate-200 dark:hover:border-cyan-500/30 dark:hover:bg-cyan-500/[0.06]"
            >
              <Building2 className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
              Mi empresa
            </Link>
          )}
        </div>
      </div>

      {/* Hoja de ruta honesta: módulos registrados pero aún sin funcionalidad. */}
      <div>
        <h3 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
          Secciones próximas etapas
        </h3>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0D1A2E] sm:p-5">
          {plannedModules.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Todos los módulos habilitados están operativos.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {plannedModules.map((module) => (
                <div
                  key={module.code}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-2 dark:border-white/10 dark:bg-white/[0.02]"
                  title="Se registró la estructura del módulo; la funcionalidad se implementará en próximas etapas."
                >
                  <span className="text-slate-400 dark:text-slate-500">{MODULE_ICONS[module.code]}</span>
                  <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {MODULE_LABELS[module.code] ?? module.code}
                  </span>
                  <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                    Próximamente
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
