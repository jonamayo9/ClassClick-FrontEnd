import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import { usePermission } from '@/hooks/usePermission'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { FitnessPageHeader } from '../components/page-header'
import {
  attendanceDenialLabel,
  attendanceMethodLabel,
  attendanceResultLabel,
  auditTypeLabel,
  dateTimeLabel,
  dayLabel,
  localDateLabel,
  membershipStatusLabel,
  membershipStatusVariant,
  periodLabel,
  scheduleTimeLabel,
} from '@/lib/fitness'
import type { FitnessAttendanceList, FitnessFamilyGroup, FitnessMemberDetail } from '@/types/fitness'
import { ArrowLeft, CalendarDays, ExternalLink, Mail, Phone, Plus, ScrollText, UserRound } from 'lucide-react'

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

export function FitnessMemberDetailPage() {
  const { companySlug, memberId } = useParams<{ companySlug: string; memberId: string }>()
  const slug = companySlug ?? ''
  const id = memberId ?? ''
  const canViewFamily = usePermission('fitness-memberships')
  const canViewAttendance = usePermission('fitness-attendance')

  const query = useQuery({
    queryKey: ['fitness-member-detail', slug, id],
    queryFn: () => apiService.get<FitnessMemberDetail>(`/api/admin/${slug}/fitness/members/${id}`),
    enabled: !!slug && !!id,
  })

  const familyQuery = useQuery({
    queryKey: ['fitness-member-family', slug, id],
    queryFn: () => apiService.get<FitnessFamilyGroup | null>(`/api/admin/${slug}/fitness/members/${id}/family`),
    enabled: !!slug && !!id && canViewFamily,
  })

  const attendanceQuery = useQuery({
    queryKey: ['fitness-member-attendance', slug, id],
    queryFn: () => apiService.get<FitnessAttendanceList>(
      `/api/admin/${slug}/fitness/attendance/members/${id}?page=1&pageSize=10`,
    ),
    enabled: !!slug && !!id && canViewAttendance,
  })

  if (query.isLoading) return <div className="flex justify-center py-20"><Spinner /></div>
  if (query.isError || !query.data) {
    return (
      <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
        No se pudo cargar el socio.
      </Card>
    )
  }

  const { member, membershipDetails, history } = query.data

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <div>
        <Link to={`/fitness/${slug}/members`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Volver a socios
          </Button>
        </Link>
      </div>

      <FitnessPageHeader
        title={member.fullName}
        description={`${member.memberNumber ? `Socio ${member.memberNumber}` : 'Socio sin número asignado'} · ${membershipDetails.length} membresía(s) · ${membershipDetails.filter((item) => item.status === 'Active').length} activa(s)`}
        actions={
          <>
            <Link to={`/fitness/${slug}/memberships/new?memberId=${member.id}`}>
              <Button className="bg-blue-600 text-white hover:bg-blue-500">
                <Plus className="h-4 w-4" />
                Nueva membresía
              </Button>
            </Link>
            <Link to={`/fitness/${slug}/memberships`}>
              <Button variant="outline">Ver membresías</Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[340px_1fr]">
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <UserRound className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-bold text-slate-900 dark:text-white">{member.fullName}</p>
                <Badge variant={member.isActive ? 'success' : 'default'}>
                  {member.isActive ? 'Activo' : 'Inactivo'}
                </Badge>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <p><span className="font-semibold text-slate-500 dark:text-slate-400">Documento:</span> {member.dni || '-'}</p>
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-slate-400" /> {member.email || 'Sin email'}</p>
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-slate-400" /> {member.phone || member.whatsAppNumber || 'Sin teléfono'}</p>
              <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-slate-400" /> Alta: {localDateLabel(member.joinedOn)}</p>
              <p><span className="font-semibold text-slate-500 dark:text-slate-400">Nacimiento:</span> {member.dateOfBirth ? localDateLabel(member.dateOfBirth) : '-'}</p>
              <p><span className="font-semibold text-slate-500 dark:text-slate-400">Acceso:</span> {member.hasLoginAccess ? 'Con credenciales' : 'Sin credenciales'}</p>
            </div>

            {member.administrativeNotes && (
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                {member.administrativeNotes}
              </div>
            )}
          </Card>

          {canViewFamily && (
            <Card className="p-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Grupo familiar
                </h2>
                <Link to={`/fitness/${slug}/families`}>
                  <Button variant="ghost" size="sm">Ver grupos</Button>
                </Link>
              </div>
              {familyQuery.isLoading ? (
                <Spinner />
              ) : familyQuery.data ? (
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{familyQuery.data.name}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Descuento familiar: {familyQuery.data.discountPercentage}%
                  </p>
                </div>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">Sin grupo familiar activo.</p>
              )}
            </Card>
          )}

          {canViewAttendance && (
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-slate-500" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Asistencia reciente
                  </h2>
                </div>
                <Link to={`/fitness/${slug}/attendance`}>
                  <Button variant="ghost" size="sm">Ver panel</Button>
                </Link>
              </div>
              {attendanceQuery.isLoading ? (
                <Spinner />
              ) : (attendanceQuery.data?.items.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">Sin asistencias registradas.</p>
              ) : (
                <div className="space-y-2">
                  {attendanceQuery.data!.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {localDateLabel(item.attendanceDate)} · {item.modalityName ?? 'Ingreso'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {attendanceMethodLabel(item.method)}
                          {item.scheduleLabel ? ` · ${item.scheduleLabel}` : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant={item.result === 'Granted' ? (item.isWarning ? 'warning' : 'success') : 'danger'}>
                          {attendanceResultLabel(item.result)}
                        </Badge>
                        {item.denialReason && (
                          <p className="text-[11px] text-slate-400">{attendanceDenialLabel(item.denialReason)}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          <Card className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-slate-500" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Historial administrativo
              </h2>
            </div>
            {history.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Sin movimientos registrados.</p>
            ) : (
              <div className="space-y-3">
                {history.slice(0, 20).map((item) => (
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

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Membresías
            </h2>
            <Link to={`/fitness/${slug}/memberships`}>
              <Button variant="outline" size="sm">Ir a membresías</Button>
            </Link>
          </div>

          {membershipDetails.length === 0 ? (
            <Card className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              El socio todavía no tiene membresías contratadas.
            </Card>
          ) : (
            membershipDetails.map((membership) => (
              <Card key={membership.id} className="overflow-hidden p-0">
                <div className="border-b border-slate-100 p-4 dark:border-slate-800">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{membership.planName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {localDateLabel(membership.startDate)}
                        {membership.endDate ? ` → ${localDateLabel(membership.endDate)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={membershipStatusVariant(membership.status)}>
                        {membershipStatusLabel(membership.status)}
                      </Badge>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {money(membership.contractedPrice, membership.currency)}
                      </span>
                      <Link to={`/fitness/${slug}/memberships/${membership.id}`}>
                        <Button variant="ghost" size="sm" title="Abrir membresía">
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 p-4">
                  {membership.coverages.map((coverage) => (
                    <div key={coverage.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{coverage.modalityName}</p>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant={coverage.isUnlimitedPass ? 'violet' : 'info'}>
                            {coverage.isUnlimitedPass ? 'Pase libre' : `${coverage.weeklyFrequency ?? 0} día(s)`}
                          </Badge>
                          {coverage.isPendingAssignment && <Badge variant="warning">Pendiente de horario</Badge>}
                        </div>
                      </div>
                      {coverage.schedules.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {coverage.schedules.map((schedule) => (
                            <Badge key={schedule.id} variant="default">
                              {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Sin horarios fijos asignados.
                        </p>
                      )}
                    </div>
                  ))}

                  {membership.suspensions.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 dark:border-amber-900 dark:bg-amber-950/20">
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">Suspensiones</p>
                      {membership.suspensions.map((suspension) => (
                        <div key={suspension.id} className="mt-1 text-xs text-amber-800 dark:text-amber-200">
                          <p>
                            {localDateLabel(suspension.startDate)} → {localDateLabel(suspension.endDate)} · {suspension.reason}
                          </p>
                          {suspension.discounts.map((discount) => (
                            <p key={discount.id} className="ml-2">
                              Descuento {periodLabel(discount.periodYear, discount.periodMonth)}:{' '}
                              {money(discount.appliedAmount ?? discount.amount, discount.currency)} · {discount.status}
                            </p>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}

                  {membership.cancellationRequests.length > 0 && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 dark:border-rose-900 dark:bg-rose-950/20">
                      <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">Cancelaciones</p>
                      {membership.cancellationRequests.map((request) => (
                        <p key={request.id} className="mt-1 text-xs text-rose-800 dark:text-rose-200">
                          {localDateLabel(request.requestedDate)} · {request.reason}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
