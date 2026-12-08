import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import { usePermission } from '@/hooks/usePermission'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard, type FitnessKpiTone } from '../components/kpi-card'
import { auditTypeLabel, dateTimeLabel } from '@/lib/fitness'
import type { FitnessDashboard } from '@/types/fitness'
import {
  CalendarDays,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Dumbbell,
  Landmark,
  ListChecks,
  Receipt,
  Ticket,
  UserPlus,
  Users,
  UsersRound,
  Wallet,
} from 'lucide-react'

function money(amount: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount)
}

function metricTone(label: string): FitnessKpiTone {
  const value = label.toLowerCase()
  if (value.includes('vencid') || value.includes('deuda') || value.includes('mora') || value.includes('cancel')) return 'rose'
  if (value.includes('pendiente') || value.includes('espera') || value.includes('revisar')) return 'amber'
  if (value.includes('socio') || value.includes('miembro')) return 'violet'
  if (value.includes('plan') || value.includes('modalidad') || value.includes('horario')) return 'blue'
  return 'green'
}

function MetricCard({
  label,
  value,
  hint,
  icon,
  to,
  displayValue,
}: {
  label: string
  value: number
  hint?: string
  icon: React.ReactNode
  to?: string
  displayValue?: string
}) {
  const content = (
    <div className="h-full transition hover:opacity-90">
      <FitnessKpiCard
        icon={icon}
        tone={metricTone(label)}
        value={displayValue ?? value}
        label={label}
        hint={hint}
      />
    </div>
  )

  return to ? <Link to={to} className="block h-full">{content}</Link> : content
}

export function FitnessDashboardPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''

  const canMembers = usePermission('fitness-members')
  const canMemberships = usePermission('fitness-memberships')
  const canSchedules = usePermission('fitness-schedules')
  const canWaitlist = usePermission('fitness-waitlist')
  const canPlans = usePermission('fitness-plans')
  const canModalities = usePermission('fitness-modalities')
  const canCharges = usePermission('fitness-charges')

  const query = useQuery({
    queryKey: ['fitness-dashboard', slug],
    queryFn: ({ signal }) => apiService.get<FitnessDashboard>(`/api/admin/${slug}/fitness/dashboard`, { signal }),
    enabled: !!slug,
    refetchInterval: 60_000,
  })

  if (query.isLoading) return <div className="flex justify-center py-20"><Spinner /></div>
  if (query.isError || !query.data) {
    return (
      <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
        No se pudo cargar el dashboard Fitness.
      </Card>
    )
  }

  const dashboard = query.data
  const currentMonth = new Date().toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Dashboard"
        description="Estado operativo de socios, membresías, horarios y lista de espera."
        actions={
          <div className="flex items-center gap-2.5">
            <CalendarDays className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <div className="flex flex-col">
              <span className="text-sm font-bold capitalize leading-tight text-slate-900 dark:text-white">{currentMonth}</span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Resumen de la institución</span>
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 xl:grid-cols-4">
        {canMembers && (
          <MetricCard
            label="Total socios"
            value={dashboard.totalMembers}
            hint={`${dashboard.activeMembers} activos`}
            icon={<Users className="h-5 w-5" />}
            to={`/fitness/${slug}/members`}
          />
        )}
        {canMemberships && (
          <MetricCard
            label="Membresías activas"
            value={dashboard.activeMemberships}
            hint={`${dashboard.suspendedMemberships} suspendidas`}
            icon={<CreditCard className="h-5 w-5" />}
            to={`/fitness/${slug}/memberships?status=Active`}
          />
        )}
        {canMemberships && (
          <MetricCard
            label="Pendientes de horario"
            value={dashboard.pendingAssignmentMemberships}
            hint="Coberturas sin completar"
            icon={<ClipboardList className="h-5 w-5" />}
            to={`/fitness/${slug}/memberships`}
          />
        )}
        {canMemberships && (
          <MetricCard
            label="Cancelaciones pendientes"
            value={dashboard.pendingCancellationRequests}
            hint="Requieren resolución"
            icon={<ListChecks className="h-5 w-5" />}
            to={`/fitness/${slug}/memberships?status=CancellationRequested`}
          />
        )}
        {canModalities && (
          <MetricCard
            label="Modalidades activas"
            value={dashboard.activeModalities}
            icon={<Dumbbell className="h-5 w-5" />}
          />
        )}
        {canPlans && (
          <MetricCard
            label="Planes activos"
            value={dashboard.activePlans}
            icon={<Ticket className="h-5 w-5" />}
            to={`/fitness/${slug}/plans`}
          />
        )}
        {canSchedules && (
          <MetricCard
            label="Horarios configurados"
            value={dashboard.configuredSchedules}
            icon={<CalendarDays className="h-5 w-5" />}
            to={`/fitness/${slug}/schedules`}
          />
        )}
        {canSchedules && (
          <MetricCard
            label="Cupos ocupados"
            value={dashboard.occupiedSlots}
            hint={canWaitlist ? `${dashboard.waitlistEntries} en espera` : undefined}
            icon={<UsersRound className="h-5 w-5" />}
            to={canWaitlist ? `/fitness/${slug}/waitlist` : undefined}
          />
        )}
        {canCharges && dashboard.includesFinancials && (
          <MetricCard
            label="Cuotas pendientes"
            value={dashboard.pendingCharges}
            hint={`${dashboard.overdueCharges} vencidas`}
            icon={<Receipt className="h-5 w-5" />}
            to={`/fitness/${slug}/charges`}
          />
        )}
        {canCharges && dashboard.includesFinancials && (
          <MetricCard
            label="Total facturado"
            value={dashboard.totalBilled}
            displayValue={money(dashboard.totalBilled)}
            hint="Período actual"
            icon={<CircleDollarSign className="h-5 w-5" />}
            to={`/fitness/${slug}/charges`}
          />
        )}
        {canCharges && dashboard.includesFinancials && (
          <MetricCard
            label="Saldo pendiente"
            value={dashboard.outstandingAmount}
            displayValue={money(dashboard.outstandingAmount)}
            hint="Obligaciones no canceladas"
            icon={<Receipt className="h-5 w-5" />}
            to={`/fitness/${slug}/charges`}
          />
        )}
        {canCharges && dashboard.includesFinancials && (
          <MetricCard
            label="Moras acumuladas"
            value={dashboard.lateFeeAccumulated}
            displayValue={money(dashboard.lateFeeAccumulated)}
            hint="Período actual"
            icon={<Receipt className="h-5 w-5" />}
            to={`/fitness/${slug}/charges`}
          />
        )}
        {canCharges && dashboard.includesFinancials && (
          <MetricCard
            label="Descuentos aplicados"
            value={dashboard.discountsApplied}
            displayValue={money(dashboard.discountsApplied)}
            hint="Individuales y familiares"
            icon={<Ticket className="h-5 w-5" />}
            to={`/fitness/${slug}/charges`}
          />
        )}
        {canCharges && dashboard.includesFinancials && (
          <MetricCard
            label="Total cobrado"
            value={dashboard.totalCollected}
            displayValue={money(dashboard.totalCollected)}
            hint="Neto de reversiones"
            icon={<Wallet className="h-5 w-5" />}
            to={`/fitness/${slug}/payments`}
          />
        )}
        {canCharges && dashboard.includesFinancials && (
          <MetricCard
            label="Total vencido"
            value={dashboard.totalOverdue}
            displayValue={money(dashboard.totalOverdue)}
            hint="Saldo de cuotas vencidas"
            icon={<Receipt className="h-5 w-5" />}
            to={`/fitness/${slug}/charges?status=Overdue`}
          />
        )}
        {canCharges && dashboard.includesFinancials && (
          <MetricCard
            label="Moras cobradas"
            value={dashboard.lateFeesCollected}
            displayValue={money(dashboard.lateFeesCollected)}
            hint="Incluidas en pagos acreditados"
            icon={<CircleDollarSign className="h-5 w-5" />}
            to={`/fitness/${slug}/payments`}
          />
        )}
        {canCharges && dashboard.includesFinancials && (
          <MetricCard
            label="Moras pendientes"
            value={dashboard.lateFeesPending}
            displayValue={money(dashboard.lateFeesPending)}
            hint="Saldo de mora sin cobrar"
            icon={<Receipt className="h-5 w-5" />}
            to={`/fitness/${slug}/charges`}
          />
        )}
        {canCharges && dashboard.includesFinancials && (
          <MetricCard
            label="Transferencias por revisar"
            value={dashboard.pendingTransferProofs}
            hint="Comprobantes pendientes"
            icon={<Landmark className="h-5 w-5" />}
            to={`/fitness/${slug}/payments`}
          />
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Actividad reciente
              </h2>
              <p className="text-xs text-slate-400">Movimientos reales de auditoría administrativa.</p>
            </div>
          </div>

          {dashboard.recentActivity.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
              Todavía no hay movimientos registrados.
            </p>
          ) : (
            <div className="space-y-3">
              {dashboard.recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0 dark:border-slate-800">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {auditTypeLabel(activity.eventType)}
                      </p>
                      {activity.planName && <Badge variant="info">{activity.planName}</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {activity.studentName} · {dateTimeLabel(activity.occurredAtUtc)}
                      {activity.actorName ? ` · ${activity.actorName}` : ''}
                    </p>
                    {activity.reason && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">{activity.reason}</p>
                    )}
                  </div>
                  {activity.membershipId && canMemberships && (
                    <Link to={`/fitness/${slug}/memberships/${activity.membershipId}`} className="shrink-0">
                      <Button variant="ghost" size="sm">Abrir</Button>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {canCharges && dashboard.includesFinancials && (
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Cobros por método
            </h2>
            {dashboard.paymentsByMethod.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Sin pagos acreditados.</p>
            ) : (
              <div className="space-y-2">
                {dashboard.paymentsByMethod.map((item) => (
                  <div key={item.paymentMethod} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {item.paymentMethod === 'Cash' ? 'Efectivo' : item.paymentMethod === 'Transfer' ? 'Transferencia' : item.paymentMethod === 'MercadoPago' ? 'Mercado Pago' : item.paymentMethod}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.count} operación(es)</p>
                    </div>
                    <p className="font-bold text-slate-900 dark:text-white">{money(item.amount)}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Accesos rǭpidos
          </h2>
          <div className="space-y-2">
            {canMembers && (
              <Link to={`/fitness/${slug}/members?new=1`} className="block">
                <Button variant="outline" className="w-full justify-start">
                  <UserPlus className="h-4 w-4" /> Nuevo socio
                </Button>
              </Link>
            )}
            {canMemberships && (
              <Link to={`/fitness/${slug}/memberships/new`} className="block">
                <Button variant="outline" className="w-full justify-start">
                  <CreditCard className="h-4 w-4" /> Nueva membresía
                </Button>
              </Link>
            )}
            {canSchedules && (
              <Link to={`/fitness/${slug}/schedules`} className="block">
                <Button variant="outline" className="w-full justify-start">
                  <CalendarDays className="h-4 w-4" /> Ver horarios
                </Button>
              </Link>
            )}
            {canWaitlist && (
              <Link to={`/fitness/${slug}/waitlist`} className="block">
                <Button variant="outline" className="w-full justify-start">
                  <UsersRound className="h-4 w-4" /> Ver lista de espera
                </Button>
              </Link>
            )}
            {canMemberships && (
              <Link to={`/fitness/${slug}/memberships?status=CancellationRequested`} className="block">
                <Button variant="outline" className="w-full justify-start">
                  <ListChecks className="h-4 w-4" /> Gestionar cancelaciones
                </Button>
              </Link>
            )}
            {canPlans && (
              <Link to={`/fitness/${slug}/plans`} className="block">
                <Button variant="outline" className="w-full justify-start">
                  <Ticket className="h-4 w-4" /> Administrar planes
                </Button>
              </Link>
            )}
            {canCharges && (
              <Link to={`/fitness/${slug}/charges`} className="block">
                <Button variant="outline" className="w-full justify-start">
                  <Receipt className="h-4 w-4" /> Ver cuotas
                </Button>
              </Link>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
