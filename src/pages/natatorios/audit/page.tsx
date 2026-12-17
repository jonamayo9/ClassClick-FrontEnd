import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { natatoriosApi } from '@/lib/natatorios-api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { DatePicker } from '@/components/ui/date-picker'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { FieldLabel, dateTime } from '../components/finance-ui'
import type { NatatoriosAuditEntry } from '@/types/natatorios'
import { History, RotateCcw } from 'lucide-react'

const ENTITY_OPTIONS = [
  'Member',
  'FamilyGroup',
  'Responsible',
  'Enrollment',
  'Plan',
  'Contract',
  'Charge',
  'Payment',
  'Discount',
  'FinanceSettings',
  'Credit',
  'Attendance',
  'AttendanceSettings',
  'AccessCredential',
  'AccessLog',
  'Recovery',
  'Assessment',
  'AssessmentCriterion',
  'MemberLevelHistory',
  'TrialBooking',
  'FreeSwimReservation',
  'Activity',
  'Level',
  'Schedule',
  'Pool',
  'Space',
  'CalendarException',
  'InstructorAbsence',
  'TrialClassSettings',
  'FreeSwimSettings',
  'Instructor',
  'PaymentSubmission',
  'GeneralAdmin',
  'Admin',
]

const ENTITY_LABELS: Record<string, string> = {
  Member: 'Socio',
  FamilyGroup: 'Grupo familiar',
  Responsible: 'Responsable',
  Enrollment: 'Inscripción',
  Plan: 'Plan',
  Contract: 'Plan contratado',
  Charge: 'Cuota',
  Payment: 'Pago',
  Discount: 'Descuento',
  FinanceSettings: 'Configuración financiera',
  Credit: 'Saldo a favor',
  Attendance: 'Asistencia',
  AttendanceSettings: 'Configuración de asistencia',
  AccessCredential: 'Credencial',
  AccessLog: 'Acceso',
  Recovery: 'Recuperación',
  Assessment: 'Evaluación',
  AssessmentCriterion: 'Criterio de evaluación',
  MemberLevelHistory: 'Historial de nivel',
  TrialBooking: 'Clase de prueba',
  FreeSwimReservation: 'Reserva de natación libre',
  Activity: 'Actividad',
  Level: 'Nivel',
  Schedule: 'Horario',
  Pool: 'Pileta',
  Space: 'Espacio',
  CalendarException: 'Excepción de calendario',
  InstructorAbsence: 'Ausencia de profesor',
  TrialClassSettings: 'Configuración de clases de prueba',
  FreeSwimSettings: 'Configuración de natación libre',
  Instructor: 'Profesor',
  PaymentSubmission: 'Comprobante de transferencia',
  GeneralAdmin: 'Administrador general',
  Admin: 'Administrador',
}

export function NatatoriosAuditPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''

  const [entityType, setEntityType] = useState('')
  const [entityId, setEntityId] = useState('')
  const entityIdIsValid = !entityId.trim() ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(entityId.trim())
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const query = useQuery({
    queryKey: ['natatorios-audit', slug, entityType, entityId, search, from, to, page, pageSize],
    queryFn: () =>
      natatoriosApi.audit.list(slug, {
        entityType: entityType || undefined,
        entityId: entityIdIsValid && entityId.trim() ? entityId.trim() : undefined,
        search: search || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const entries = query.data?.items ?? []

  function clearFilters() {
    setEntityType('')
    setEntityId('')
    setSearch('')
    setFrom('')
    setTo('')
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Auditoría"
        description="Historial de cambios de Natatorios con filtros y paginación server-side."
      />

      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <FieldLabel>Entidad</FieldLabel>
            <Select value={entityType} onChange={(event) => { setEntityType(event.target.value); setPage(1) }}>
              <option value="">Todas</option>
              {ENTITY_OPTIONS.map((option) => (
                <option key={option} value={option}>{ENTITY_LABELS[option] ?? option}</option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>ID entidad</FieldLabel>
            <Input value={entityId} onChange={(event) => { setEntityId(event.target.value); setPage(1) }} placeholder="Opcional (GUID)" />
            {!entityIdIsValid && <p className="mt-1 text-[11px] text-red-500">Ingresá un GUID válido o dejalo vacío.</p>}
          </div>
          <div className="lg:col-span-2">
            <FieldLabel>Buscar</FieldLabel>
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Motivo o usuario..." />
          </div>
          <div>
            <FieldLabel>Desde</FieldLabel>
            <DatePicker value={from} onChange={(value) => { setFrom(value); setPage(1) }} />
          </div>
          <div>
            <FieldLabel>Hasta</FieldLabel>
            <DatePicker value={to} onChange={(value) => { setTo(value); setPage(1) }} />
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Button variant="outline" size="sm" onClick={clearFilters}>
            <RotateCcw className="h-4 w-4" /> Limpiar filtros
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {query.isError ? (
          <NatatoriosQueryError error={query.error} fallback="No se pudo cargar la auditoría." onRetry={() => void query.refetch()} />
        ) : query.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : entries.length === 0 ? (
          <EmptyState icon={<History className="h-10 w-10 text-slate-400" />} title="Sin eventos de auditoría" description="No hay registros para los filtros seleccionados." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Entidad</th>
                    <th className="px-4 py-3">Acción</th>
                    <th className="px-4 py-3">Motivo / detalle</th>
                    <th className="px-4 py-3">Usuario</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {entries.map((entry: NatatoriosAuditEntry) => (
                    <tr key={entry.id} className="align-top">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{dateTime(entry.createdAtUtc)}</td>
                      <td className="px-4 py-3">
                        <Badge variant="info">{ENTITY_LABELS[entry.entityType] ?? entry.entityType}</Badge>
                        <p className="mt-1 font-mono text-[10px] text-slate-400">{entry.entityId}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700 dark:text-slate-200">{entry.action}</td>
                      <td className="max-w-[420px] px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        <p>{entry.reason || 'Sin motivo indicado'}</p>
                        {(entry.newValuesJson || entry.previousValuesJson) && (
                          <details className="mt-1">
                            <summary className="cursor-pointer text-[11px] font-semibold text-[#3478FF]">Ver datos</summary>
                            <pre className="mt-1 max-h-40 overflow-auto rounded-lg bg-slate-50 p-2 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
{entry.previousValuesJson ? `Antes: ${entry.previousValuesJson}\n` : ''}{entry.newValuesJson ? `Después: ${entry.newValuesJson}` : ''}
                            </pre>
                          </details>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{entry.actorUserName || 'Sistema'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3">
              <Pagination
                page={page}
                pageSize={pageSize}
                totalCount={query.data?.totalCount ?? 0}
                onPageChange={setPage}
                pageSizeOptions={[10, 20, 50, 100]}
                onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
                showPageNumbers
                loading={query.isFetching}
              />
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
