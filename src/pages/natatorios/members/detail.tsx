import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { useToast } from '@/components/ui/toast'
import { useAnyPermission } from '@/hooks/usePermission'
import type { NatatoriosAttendanceMethod } from '@/types/natatorios'
import { NatatoriosCarnetCard } from '../components/carnet-card'
import { NatatoriosPageHeader } from '../components/page-header'
import {
  NatatoriosKpiCard,
  SectionTabs,
  StatusBadge,
  chargeStatusLabel,
  contractStatusLabel,
  dateTime,
  enrollmentStatusLabel,
  memberStatusLabel,
  money,
  paymentMethodLabel,
  paymentStatusLabel,
  shortDate,
} from '../components/finance-ui'
import { NatatoriosAuditHistory } from '../components/audit-history'
import {
  ClipboardList,
  CreditCard,
  FileCheck2,
  History,
  Receipt,
  UsersRound,
  Wallet,
} from 'lucide-react'

type DetailTab = 'info' | 'enrollments' | 'family' | 'contracts' | 'billing' | 'carnet' | 'history'

export function NatatoriosMemberDetailPage() {
  const { companySlug, memberId } = useParams<{ companySlug: string; memberId: string }>()
  const slug = companySlug ?? ''
  const id = memberId ?? ''
  const [tab, setTab] = useState<DetailTab>('info')
  const canViewCharges = useAnyPermission(['natatorios-charges', 'natatorios-charges-view'])
  const canViewPayments = useAnyPermission(['natatorios-payments', 'natatorios-payments-view'])
  const canViewBilling = canViewCharges || canViewPayments
  const canViewCredit = useAnyPermission([
    'natatorios-credits',
    'natatorios-payments',
    'natatorios-charges',
    'natatorios-payments-view',
    'natatorios-charges-view',
  ])

  const detailQuery = useQuery({
    queryKey: ['natatorios-member-detail', slug, id],
    queryFn: () => natatoriosApi.members.get(slug, id),
    enabled: !!slug && !!id,
    retry: false,
  })

  const contractsQuery = useQuery({
    queryKey: ['natatorios-member-contracts', slug, id],
    queryFn: () => natatoriosApi.contracts.list(slug, { memberId: id, page: 1, pageSize: 50 }),
    enabled: !!slug && !!id,
    retry: false,
  })

  const chargesQuery = useQuery({
    queryKey: ['natatorios-member-charges', slug, id],
    queryFn: () => natatoriosApi.billing.charges(slug, { memberId: id, page: 1, pageSize: 50 }),
    enabled: !!slug && !!id && canViewCharges,
    retry: false,
  })

  const paymentsQuery = useQuery({
    queryKey: ['natatorios-member-payments', slug, id],
    queryFn: () => natatoriosApi.payments.list(slug, { memberId: id, page: 1, pageSize: 50 }),
    enabled: !!slug && !!id && canViewPayments,
    retry: false,
  })

  const creditQuery = useQuery({
    queryKey: ['natatorios-member-credit', slug, id],
    queryFn: () => natatoriosApi.balances.get(slug, id),
    enabled: !!slug && !!id && canViewCredit,
    retry: false,
  })

  const toast = useToast()
  const queryClient = useQueryClient()
  const [methodDraft, setMethodDraft] = useState('')
  const carnetQuery = useQuery({
    queryKey: ['natatorios-member-carnet', slug, id],
    queryFn: () => natatoriosApi.members.carnet(slug, id),
    enabled: !!slug && !!id && tab === 'carnet',
    retry: false,
    refetchInterval: tab === 'carnet' ? 240_000 : false,
  })
  const methodMutation = useMutation({
    mutationFn: (method: string) => natatoriosApi.members.setAttendanceMethod(slug, id, method as never),
    onSuccess: async (carnet) => {
      toast('Método de asistencia actualizado.')
      setMethodDraft(carnet.attendanceMethod)
      await Promise.all([
        carnetQuery.refetch(),
        queryClient.invalidateQueries({ queryKey: ['natatorios-member-detail', slug, id] }),
      ])
    },
    onError: (error) => toast(getApiError(error) || 'No se pudo actualizar el método.', 'error'),
  })

  if (detailQuery.isLoading) return <div className="flex justify-center py-20"><Spinner /></div>
  if (detailQuery.isError || !detailQuery.data) {
    return (
      <Card className="border-rose-200 bg-rose-50 text-sm text-rose-600 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
        No se pudo cargar el socio.
      </Card>
    )
  }

  const detail = detailQuery.data
  const member = detail.member
  const activeCharges = chargesQuery.data?.items.filter((charge) => charge.outstandingAmount > 0) ?? []

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title={member.fullName}
        description={`DNI ${member.dni} · ${memberStatusLabel[member.status]}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to={`/natatorios/${slug}/enrollments?memberId=${member.id}`}>
              <Button variant="outline" size="sm"><ClipboardList className="h-4 w-4" /> Inscripciones</Button>
            </Link>
            {canViewCharges && (
              <Link to={`/natatorios/${slug}/billing?memberId=${member.id}`}>
                <Button variant="outline" size="sm"><Receipt className="h-4 w-4" /> Cuotas</Button>
              </Link>
            )}
            <Link to={`/natatorios/${slug}/contracts?memberId=${member.id}`}>
              <Button variant="outline" size="sm"><FileCheck2 className="h-4 w-4" /> Contratar plan</Button>
            </Link>
            {canViewPayments && (
              <Link to={`/natatorios/${slug}/payments?memberId=${member.id}`}>
                <Button variant="outline" size="sm"><Wallet className="h-4 w-4" /> Pagos</Button>
              </Link>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
        <NatatoriosKpiCard icon={<ClipboardList className="h-5 w-5" />} value={member.activeEnrollmentsCount} label="Inscripciones activas" tone="blue" />
        <NatatoriosKpiCard icon={<FileCheck2 className="h-5 w-5" />} value={contractsQuery.data?.totalCount ?? '-'} label="Planes contratados" tone="violet" />
        {canViewCharges && (
          <NatatoriosKpiCard icon={<Receipt className="h-5 w-5" />} value={activeCharges.length} label="Cuotas con saldo (muestra)" tone="amber" />
        )}
        {canViewCredit && (
          <NatatoriosKpiCard icon={<Wallet className="h-5 w-5" />} value={money(creditQuery.data?.availableAmount ?? 0)} label="Saldo a favor" tone="green" />
        )}
      </div>

      <SectionTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'info', label: 'Información personal' },
          { value: 'enrollments', label: 'Inscripciones', count: detail.enrollments.length },
          { value: 'family', label: 'Grupo familiar' },
          { value: 'contracts', label: 'Planes contratados' },
          { value: 'carnet', label: 'Carnet y asistencia' },
          ...(canViewBilling ? [{ value: 'billing' as const, label: 'Cuotas y pagos' }] : []),
          { value: 'history', label: 'Historial', count: detail.history.length },
        ]}
      />

      {tab === 'info' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Datos personales</h3>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <Info label="Nombre completo" value={member.fullName} />
              <Info label="DNI" value={member.dni} />
              <Info label="Fecha de nacimiento" value={shortDate(member.dateOfBirth)} />
              <Info label="Sexo" value={member.gender || '-'} />
              <Info label="Email" value={member.email || '-'} />
              <Info label="Teléfono" value={member.phone || '-'} />
              <Info label="Dirección" value={member.address || '-'} />
              <Info label="Fecha de alta" value={shortDate(member.joinedOn)} />
            </dl>
            {member.administrativeNotes && (
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-400">Observaciones</p>
                {member.administrativeNotes}
              </div>
            )}
          </Card>
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Contacto de emergencia</h3>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <Info label="Contacto" value={member.emergencyContactName || '-'} />
              <Info label="Teléfono" value={member.emergencyContactPhone || '-'} />
              <Info label="Vínculo" value={member.emergencyContactRelationship || '-'} />
              <Info label="Acceso al portal" value={member.hasPortalAccess ? 'Sí' : 'No'} />
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <StatusBadge status={member.status} label={memberStatusLabel[member.status]} />
              {member.familyGroupName && <Badge variant="info"><UsersRound className="mr-1 h-3 w-3" />{member.familyGroupName}</Badge>}
            </div>
          </Card>
        </div>
      )}

      {tab === 'enrollments' && (
        <Card className="p-0">
          {detail.enrollments.length === 0 ? (
            <EmptyState icon={<ClipboardList className="h-10 w-10 text-slate-400" />} title="Sin inscripciones" description="Este socio todavía no tiene inscripciones registradas." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-sm">
                <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Actividad</th>
                    <th className="px-4 py-3">Nivel</th>
                    <th className="px-4 py-3">Horarios</th>
                    <th className="px-4 py-3">Inicio</th>
                    <th className="px-4 py-3">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {detail.enrollments.map((enrollment) => (
                    <tr key={enrollment.id}>
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">{enrollment.activityName}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{enrollment.levelName || '-'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{enrollment.schedulesSummary || 'Sin horario fijo'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(enrollment.startDate)}</td>
                      <td className="px-4 py-3"><StatusBadge status={enrollment.status} label={enrollmentStatusLabel[enrollment.status]} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === 'family' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Grupo familiar</h3>
            {detail.family ? (
              <div className="space-y-2 text-sm">
                <p className="text-base font-semibold text-slate-800 dark:text-slate-100">{detail.family.name}</p>
                <p className="text-slate-500 dark:text-slate-400">{detail.family.description || 'Sin observaciones'}</p>
                <p className="text-xs text-slate-400">
                  {detail.family.memberCount} integrante(s) · {detail.family.responsibleCount} responsable(s)
                </p>
                <StatusBadge status={detail.family.isActive ? 'Active' : 'Inactive'} label={detail.family.isActive ? 'Activo' : 'Inactivo'} />
                <div className="pt-2">
                  <Link to={`/natatorios/${slug}/families`}>
                    <Button variant="outline" size="sm">Ir a grupos familiares</Button>
                  </Link>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">El socio no pertenece a un grupo familiar activo.</p>
            )}
          </Card>
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Responsables</h3>
            {detail.responsibles.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Sin responsables vinculados.</p>
            ) : (
              <div className="space-y-3">
                {detail.responsibles.map((responsible) => (
                  <div key={`${responsible.id}-${responsible.familyLinkId}`} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{responsible.fullName}</p>
                      {responsible.isPrimary && <Badge variant="success">Principal</Badge>}
                      {responsible.hasPortalAccess && <Badge variant="info">Portal</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {responsible.relationship || 'Responsable'} · {responsible.phone || responsible.email || 'Sin contacto'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'contracts' && (
        <Card className="p-0">
          {contractsQuery.isLoading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : (contractsQuery.data?.items.length ?? 0) === 0 ? (
            <EmptyState icon={<FileCheck2 className="h-10 w-10 text-slate-400" />} title="Sin contrataciones" description="El socio no tiene planes contratados." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Vigencia</th>
                    <th className="px-4 py-3">Importe</th>
                    <th className="px-4 py-3">Saldo</th>
                    <th className="px-4 py-3">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {contractsQuery.data?.items.map((contract) => (
                    <tr key={contract.id}>
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">{contract.planName}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(contract.startDate)} — {shortDate(contract.endDate)}</td>
                      <td className="px-4 py-3">{money(contract.monthlyPriceSnapshot, contract.currency)}</td>
                      <td className="px-4 py-3">{money(contract.outstandingAmount, contract.currency)}</td>
                      <td className="px-4 py-3"><StatusBadge status={contract.status} label={contractStatusLabel[contract.status]} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === 'carnet' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <Card className="space-y-4 p-5">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Método de asistencia</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                SuperAdmin define qué métodos están disponibles para la institución. El administrador elige el del socio.
              </p>
            </div>
            {carnetQuery.isLoading ? <Spinner /> : carnetQuery.isError ? (
              <p className="text-sm text-rose-600">{getApiError(carnetQuery.error) || 'No se pudo cargar el carnet.'}</p>
            ) : carnetQuery.data ? (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Método</label>
                  <Select
                    value={methodDraft || carnetQuery.data.attendanceMethod}
                    onChange={(event) => setMethodDraft(event.target.value)}
                  >
                    {carnetQuery.data.allowedMethods.map((option) => (
                      <option key={option.method} value={option.method} disabled={!option.enabled}>
                        {option.label}{option.enabled ? '' : ' (no habilitado por SuperAdmin)'}
                      </option>
                    ))}
                  </Select>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {carnetQuery.data.allowedMethods.find((x) => x.method === (methodDraft || carnetQuery.data?.attendanceMethod))?.description}
                  </p>
                </div>
                <Button
                  className="bg-[#3478FF] text-white hover:bg-[#2563EB]"
                  loading={methodMutation.isPending}
                  disabled={!methodDraft || methodDraft === carnetQuery.data.attendanceMethod}
                  onClick={() => methodMutation.mutate(methodDraft as NatatoriosAttendanceMethod)}
                >
                  Guardar método
                </Button>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                  <p className="font-semibold">Qué implica cada método</p>
                  <ul className="mt-1 space-y-1">
                    <li><strong>QR:</strong> el carnet muestra un QR que se renueva y no se guarda como token.</li>
                    <li><strong>NFC:</strong> no se muestra QR; requiere lector y provisión compatible.</li>
                    <li><strong>Manual:</strong> el equipo registra el ingreso desde Control de acceso.</li>
                    <li><strong>Deshabilitado:</strong> el socio no puede registrar asistencia.</li>
                  </ul>
                </div>
                {carnetQuery.data.credentialIssuedAtUtc && (
                  <p className="text-[11px] text-slate-400">
                    Credencial {carnetQuery.data.credentialType ?? ''} emitida {dateTime(carnetQuery.data.credentialIssuedAtUtc)}
                    {carnetQuery.data.lastUsedAtUtc ? ` · Último uso ${dateTime(carnetQuery.data.lastUsedAtUtc)}` : ''}
                  </p>
                )}
              </>
            ) : null}
          </Card>
          <NatatoriosCarnetCard
            carnet={carnetQuery.data}
            loading={carnetQuery.isLoading}
            error={carnetQuery.isError ? (getApiError(carnetQuery.error) || 'No se pudo cargar el carnet.') : null}
          />
        </div>
      )}

      {tab === 'billing' && canViewBilling && (
        <div className="space-y-4">
          {canViewCharges && (
          <Card className="p-0">
            <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Cuotas</h3>
            </div>
            {chargesQuery.isLoading ? (
              <div className="flex justify-center py-12"><Spinner /></div>
            ) : chargesQuery.isError ? (
              <div className="p-6 text-center text-sm text-red-600 dark:text-red-400">
                {getApiError(chargesQuery.error) || 'No se pudieron cargar las cuotas.'}
              </div>
            ) : (chargesQuery.data?.items.length ?? 0) === 0 ? (
              <EmptyState icon={<Receipt className="h-10 w-10 text-slate-400" />} title="Sin cuotas" description="No hay cuotas generadas para este socio." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-3">Período</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Pagado</th>
                      <th className="px-4 py-3">Saldo</th>
                      <th className="px-4 py-3">Vence</th>
                      <th className="px-4 py-3">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {chargesQuery.data?.items.map((charge) => (
                      <tr key={charge.id}>
                        <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">{charge.periodMonth}/{charge.periodYear}</td>
                        <td className="px-4 py-3">{money(charge.totalAmount, charge.currency)}</td>
                        <td className="px-4 py-3">{money(charge.paidAmount, charge.currency)}</td>
                        <td className="px-4 py-3">{money(charge.outstandingAmount, charge.currency)}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(charge.dueDate)}</td>
                        <td className="px-4 py-3"><StatusBadge status={charge.status} label={chargeStatusLabel[charge.status]} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          )}

          {canViewPayments && (
          <Card className="p-0">
            <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Pagos</h3>
            </div>
            {paymentsQuery.isLoading ? (
              <div className="flex justify-center py-12"><Spinner /></div>
            ) : paymentsQuery.isError ? (
              <div className="p-6 text-center text-sm text-red-600 dark:text-red-400">
                {getApiError(paymentsQuery.error) || 'No se pudieron cargar los pagos.'}
              </div>
            ) : (paymentsQuery.data?.items.length ?? 0) === 0 ? (
              <EmptyState icon={<Wallet className="h-10 w-10 text-slate-400" />} title="Sin pagos" description="No hay pagos registrados para este socio." />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {paymentsQuery.data?.items.map((payment) => (
                  <div key={payment.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{money(payment.amount, payment.currency)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{paymentMethodLabel[payment.paymentMethod]} · {dateTime(payment.paidAtUtc ?? payment.createdAtUtc)}</p>
                    </div>
                    <StatusBadge status={payment.status} label={paymentStatusLabel[payment.status]} />
                  </div>
                ))}
              </div>
            )}
          </Card>
          )}
        </div>
      )}

      {tab === 'history' && (
        <Card className="p-5">
          <div className="mb-2 flex items-center gap-2">
            <History className="h-4 w-4 text-slate-400" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Historial de cambios</h3>
          </div>
          <NatatoriosAuditHistory slug={slug} entityType="Member" entityId={detail.member.id} />
        </Card>
      )}
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-0.5 text-slate-700 dark:text-slate-200">{value}</dd>
    </div>
  )
}
