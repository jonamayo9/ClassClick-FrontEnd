import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Download, FileSpreadsheet, Search } from 'lucide-react'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import type {
  NatatoriosPaged,
  NatatoriosReportFilters,
  NatatoriosReportKey,
} from '@/types/natatorios'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { DatePicker } from '@/components/ui/date-picker'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import {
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

type ReportRow = Record<string, unknown>
type ReportPage = NatatoriosPaged<ReportRow>

type CellKind = 'text' | 'date' | 'datetime' | 'money' | 'number' | 'bool'

interface ReportColumn {
  key: string
  label: string
  kind?: CellKind
  align?: 'left' | 'right' | 'center'
  labels?: Record<string, string>
}

interface ReportDefinition {
  key: NatatoriosReportKey
  label: string
  description: string
  /** Muestra filtros desde/hasta. */
  period?: boolean
  /** Muestra una fecha puntual (ocupación). */
  singleDate?: boolean
  /** Muestra el checkbox de deuda vencida (saldos). */
  overdueOnly?: boolean
  statusOptions?: { value: string; label: string }[]
  columns: ReportColumn[]
}

const attendanceStatusLabel: Record<string, string> = {
  Present: 'Presente',
  Absent: 'Ausente',
  JustifiedAbsence: 'Justificada',
  Cancelled: 'Cancelada',
  Recovered: 'Recuperada',
}

const recoveryStatusLabel: Record<string, string> = {
  Pending: 'Pendiente',
  Approved: 'Aprobada',
  Rejected: 'Rechazada',
  Used: 'Usada',
  Expired: 'Expirada',
  Cancelled: 'Cancelada',
}

const paymentOriginLabel: Record<string, string> = {
  ManualCash: 'Manual efectivo',
  ManualTransfer: 'Manual transferencia',
  MercadoPagoCheckout: 'Mercado Pago checkout',
  MercadoPagoWebhook: 'Mercado Pago webhook',
  CreditBalance: 'Saldo a favor',
  Adjustment: 'Ajuste',
}

const REPORTS: ReportDefinition[] = [
  {
    key: 'members',
    label: 'Socios',
    description: 'Padrón de socios con inscripciones, contrataciones y saldos.',
    period: true,
    statusOptions: [
      { value: 'Active', label: 'Activos' },
      { value: 'Inactive', label: 'Inactivos' },
      { value: 'Suspended', label: 'Suspendidos' },
    ],
    columns: [
      { key: 'fullName', label: 'Socio' },
      { key: 'dni', label: 'DNI' },
      { key: 'status', label: 'Estado', labels: memberStatusLabel },
      { key: 'joinedOn', label: 'Alta', kind: 'date' },
      { key: 'activeEnrollments', label: 'Inscripciones', kind: 'number', align: 'right' },
      { key: 'activeContracts', label: 'Planes contratados', kind: 'number', align: 'right' },
      { key: 'outstandingAmount', label: 'Deuda', kind: 'money', align: 'right' },
      { key: 'creditAvailable', label: 'Crédito', kind: 'money', align: 'right' },
    ],
  },
  {
    key: 'enrollments',
    label: 'Inscripciones',
    description: 'Inscripciones por actividad, nivel, estado y horarios activos.',
    period: true,
    statusOptions: [
      { value: 'Active', label: 'Activas' },
      { value: 'Cancelled', label: 'Canceladas' },
      { value: 'Completed', label: 'Finalizadas' },
    ],
    columns: [
      { key: 'memberFullName', label: 'Socio' },
      { key: 'memberDni', label: 'DNI' },
      { key: 'activityName', label: 'Actividad' },
      { key: 'levelName', label: 'Nivel' },
      { key: 'startDate', label: 'Desde', kind: 'date' },
      { key: 'endDate', label: 'Hasta', kind: 'date' },
      { key: 'status', label: 'Estado', labels: enrollmentStatusLabel },
      { key: 'activeSchedules', label: 'Horarios', kind: 'number', align: 'right' },
    ],
  },
  {
    key: 'contracts',
    label: 'Planes contratados',
    description: 'Contrataciones de planes con cuotas y deuda pendiente.',
    period: true,
    statusOptions: [
      { value: 'Active', label: 'Activas' },
      { value: 'Suspended', label: 'Suspendidas' },
      { value: 'Cancelled', label: 'Canceladas' },
      { value: 'Finished', label: 'Finalizadas' },
    ],
    columns: [
      { key: 'memberFullName', label: 'Socio' },
      { key: 'memberDni', label: 'DNI' },
      { key: 'planName', label: 'Plan' },
      { key: 'monthlyPrice', label: 'Importe', kind: 'money', align: 'right' },
      { key: 'startDate', label: 'Desde', kind: 'date' },
      { key: 'endDate', label: 'Hasta', kind: 'date' },
      { key: 'status', label: 'Estado', labels: contractStatusLabel },
      { key: 'chargesCount', label: 'Cuotas', kind: 'number', align: 'right' },
      { key: 'outstandingAmount', label: 'Deuda', kind: 'money', align: 'right' },
    ],
  },
  {
    key: 'charges',
    label: 'Cuotas y cobranzas',
    description: 'Cuotas emitidas por período, con importe, cobrado y saldo.',
    period: true,
    statusOptions: [
      { value: 'Pending', label: 'Pendientes' },
      { value: 'PartiallyPaid', label: 'Parciales' },
      { value: 'Paid', label: 'Pagadas' },
      { value: 'Overdue', label: 'Vencidas' },
      { value: 'Cancelled', label: 'Canceladas' },
    ],
    columns: [
      { key: 'memberFullName', label: 'Socio' },
      { key: 'memberDni', label: 'DNI' },
      { key: 'planName', label: 'Plan' },
      { key: 'periodYear', label: 'Año', kind: 'number', align: 'right' },
      { key: 'periodMonth', label: 'Mes', kind: 'number', align: 'right' },
      { key: 'dueDate', label: 'Vence', kind: 'date' },
      { key: 'totalAmount', label: 'Total', kind: 'money', align: 'right' },
      { key: 'paidAmount', label: 'Pagado', kind: 'money', align: 'right' },
      { key: 'outstandingAmount', label: 'Saldo', kind: 'money', align: 'right' },
      { key: 'status', label: 'Estado', labels: chargeStatusLabel },
    ],
  },
  {
    key: 'payments',
    label: 'Pagos',
    description: 'Pagos registrados, aplicaciones, reversiones y origen.',
    period: true,
    statusOptions: [
      { value: 'Pending', label: 'Pendientes' },
      { value: 'Approved', label: 'Aprobados' },
      { value: 'Rejected', label: 'Rechazados' },
      { value: 'Cancelled', label: 'Cancelados' },
      { value: 'Refunded', label: 'Devueltos' },
      { value: 'Voided', label: 'Anulados' },
      { value: 'ChargedBack', label: 'Contracargos' },
    ],
    columns: [
      { key: 'memberFullName', label: 'Socio' },
      { key: 'memberDni', label: 'DNI' },
      { key: 'amount', label: 'Importe', kind: 'money', align: 'right' },
      { key: 'appliedAmount', label: 'Aplicado', kind: 'money', align: 'right' },
      { key: 'unappliedAmount', label: 'No aplicado', kind: 'money', align: 'right' },
      { key: 'reversedAmount', label: 'Revertido', kind: 'money', align: 'right' },
      { key: 'paymentMethod', label: 'Medio', labels: paymentMethodLabel },
      { key: 'status', label: 'Estado', labels: paymentStatusLabel },
      { key: 'origin', label: 'Origen', labels: paymentOriginLabel },
      { key: 'paidAtUtc', label: 'Pagado', kind: 'datetime' },
    ],
  },
  {
    key: 'balances',
    label: 'Saldos y deuda',
    description: 'Crédito disponible y deuda pendiente/vencida por socio.',
    overdueOnly: true,
    columns: [
      { key: 'fullName', label: 'Socio' },
      { key: 'dni', label: 'DNI' },
      { key: 'status', label: 'Estado', labels: memberStatusLabel },
      { key: 'creditAvailable', label: 'Crédito', kind: 'money', align: 'right' },
      { key: 'outstandingDebt', label: 'Deuda', kind: 'money', align: 'right' },
      { key: 'overdueDebt', label: 'Vencido', kind: 'money', align: 'right' },
      { key: 'outstandingCharges', label: 'Cuotas', kind: 'number', align: 'right' },
      { key: 'overdueCharges', label: 'Vencidas', kind: 'number', align: 'right' },
    ],
  },
  {
    key: 'attendance',
    label: 'Asistencias',
    description: 'Asistencias registradas por socio, actividad y fecha.',
    period: true,
    statusOptions: [
      { value: 'Present', label: 'Presentes' },
      { value: 'Absent', label: 'Ausentes' },
      { value: 'JustifiedAbsence', label: 'Justificadas' },
      { value: 'Cancelled', label: 'Canceladas' },
      { value: 'Recovered', label: 'Recuperadas' },
    ],
    columns: [
      { key: 'memberFullName', label: 'Socio' },
      { key: 'memberDni', label: 'DNI' },
      { key: 'activityName', label: 'Actividad' },
      { key: 'occurrenceDate', label: 'Fecha', kind: 'date' },
      { key: 'status', label: 'Estado', labels: attendanceStatusLabel },
      { key: 'notes', label: 'Notas' },
    ],
  },
  {
    key: 'occupancy',
    label: 'Ocupación y capacidad',
    description: 'Ocupación real por horario y fecha (máximo 62 días de rango).',
    singleDate: true,
    columns: [
      { key: 'date', label: 'Fecha', kind: 'date' },
      { key: 'activityName', label: 'Actividad' },
      { key: 'poolName', label: 'Pileta' },
      { key: 'startTime', label: 'Inicio' },
      { key: 'endTime', label: 'Fin' },
      { key: 'capacity', label: 'Capacidad', kind: 'number', align: 'right' },
      { key: 'occupied', label: 'Ocupados', kind: 'number', align: 'right' },
      { key: 'available', label: 'Disponibles', kind: 'number', align: 'right' },
      { key: 'blocked', label: 'Bloqueado', kind: 'bool', align: 'center' },
      { key: 'blockReason', label: 'Motivo' },
    ],
  },
  {
    key: 'recoveries',
    label: 'Recuperaciones',
    description: 'Clase de origen, fecha de recuperación, estado y fechas.',
    period: true,
    statusOptions: [
      { value: 'Pending', label: 'Pendientes' },
      { value: 'Approved', label: 'Aprobadas' },
      { value: 'Rejected', label: 'Rechazadas' },
      { value: 'Used', label: 'Usadas' },
      { value: 'Expired', label: 'Expiradas' },
      { value: 'Cancelled', label: 'Canceladas' },
    ],
    columns: [
      { key: 'memberFullName', label: 'Socio' },
      { key: 'memberDni', label: 'DNI' },
      { key: 'originalActivityName', label: 'Actividad origen' },
      { key: 'originalDate', label: 'Fecha origen', kind: 'date' },
      { key: 'recoveryDate', label: 'Fecha recupero', kind: 'date' },
      { key: 'status', label: 'Estado', labels: recoveryStatusLabel },
      { key: 'reason', label: 'Motivo' },
      { key: 'requestedAtUtc', label: 'Solicitada', kind: 'datetime' },
    ],
  },
]

const DEFAULT_PAGE_SIZE = 20

function fetchReport(slug: string, report: NatatoriosReportKey, params: NatatoriosReportFilters): Promise<ReportPage> {
  const call = (() => {
    switch (report) {
      case 'members':
        return natatoriosApi.reports.members(slug, params)
      case 'enrollments':
        return natatoriosApi.reports.enrollments(slug, params)
      case 'contracts':
        return natatoriosApi.reports.contracts(slug, params)
      case 'charges':
        return natatoriosApi.reports.charges(slug, params)
      case 'payments':
        return natatoriosApi.reports.payments(slug, params)
      case 'balances':
        return natatoriosApi.reports.balances(slug, params)
      case 'attendance':
        return natatoriosApi.reports.attendance(slug, params)
      case 'occupancy':
        return natatoriosApi.reports.occupancy(slug, params)
      case 'recoveries':
        return natatoriosApi.reports.recoveries(slug, params)
      default:
        throw new Error(`Reporte desconocido: ${report}`)
    }
  })()

  return call as unknown as Promise<ReportPage>
}

function cellValue(row: ReportRow, column: ReportColumn) {
  const raw = row[column.key]

  switch (column.kind) {
    case 'date':
      return shortDate(raw ? String(raw) : null)
    case 'datetime':
      return dateTime(raw ? String(raw) : null)
    case 'money':
      return money(typeof raw === 'number' ? raw : Number(raw ?? 0))
    case 'bool':
      return raw ? 'Sí' : 'No'
    case 'number':
    case 'text':
    default:
      if (column.labels && raw != null) return column.labels[String(raw)] ?? String(raw)
      return raw == null || raw === '' ? '-' : String(raw)
  }
}

export function NatatoriosReportsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''

  const [reportKey, setReportKey] = useState<NatatoriosReportKey>('members')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [date, setDate] = useState('')
  const [status, setStatus] = useState('')
  const [overdueOnly, setOverdueOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  const report = useMemo(
    () => REPORTS.find((item) => item.key === reportKey) ?? REPORTS[0],
    [reportKey],
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    setStatus('')
    setFrom('')
    setTo('')
    setDate('')
    setOverdueOnly(false)
    setPage(1)
  }, [reportKey])

  const filters: NatatoriosReportFilters = {
    from: report.period && from ? from : undefined,
    to: report.period && to ? to : undefined,
    date: report.singleDate && date ? date : undefined,
    search: search || undefined,
    status: status || undefined,
    overdueOnly: report.overdueOnly && overdueOnly ? true : undefined,
    page,
    pageSize,
  }

  const query = useQuery({
    queryKey: ['natatorios-reports', slug, reportKey, filters],
    queryFn: () => fetchReport(slug, reportKey, filters),
    enabled: !!slug,
    retry: false,
  })

  const data = query.data

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setFrom('')
    setTo('')
    setDate('')
    setStatus('')
    setOverdueOnly(false)
    setPage(1)
  }

  const exportCsv = async () => {
    if (!slug) return
    setExporting(true)
    setExportError('')

    try {
      const blob = await natatoriosApi.reports.exportCsv(slug, reportKey, {
        ...filters,
        page: undefined,
        pageSize: undefined,
      })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `natatorios-${reportKey}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      setExportError(getApiError(error))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Reportes"
        description="Consultá y exportá información de socios, cuotas, pagos, asistencias y ocupación."
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={exporting || !slug}>
            <Download className="mr-2 h-4 w-4" />
            {exporting ? 'Exportando...' : 'Exportar CSV'}
          </Button>
        }
      />

      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Reporte
            <Select value={reportKey} onChange={(event) => setReportKey(event.target.value as NatatoriosReportKey)}>
              {REPORTS.map((item) => (
                <option key={item.key} value={item.key}>{item.label}</option>
              ))}
            </Select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 sm:col-span-2">
            Buscar
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Socio, DNI, plan, actividad..."
                className="pl-10"
              />
            </div>
          </label>

          {report.statusOptions && (
            <label className="flex flex-col gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              Estado
              <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
                <option value="">Todos</option>
                {report.statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </Select>
            </label>
          )}

          {report.period && (
            <>
              <div className="flex flex-col gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Desde</span>
                <DatePicker value={from} onChange={(value) => { setFrom(value); setPage(1) }} />
              </div>
              <div className="flex flex-col gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Hasta</span>
                <DatePicker value={to} onChange={(value) => { setTo(value); setPage(1) }} />
              </div>
            </>
          )}

          {report.singleDate && (
            <div className="flex flex-col gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Fecha</span>
              <DatePicker value={date} onChange={(value) => { setDate(value); setPage(1) }} />
            </div>
          )}

          {report.overdueOnly && (
            <label className="flex items-center gap-2 self-end rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(event) => { setOverdueOnly(event.target.checked); setPage(1) }}
              />
              Sólo deuda vencida
            </label>
          )}

          <div className="flex items-end">
            <Button variant="ghost" onClick={clearFilters}>Limpiar filtros</Button>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{report.description}</p>
        {exportError && <p className="mt-2 text-xs font-medium text-rose-600">{exportError}</p>}
      </Card>

      {query.isError ? (
        <NatatoriosQueryError
          error={query.error}
          fallback="No se pudo cargar el reporte."
          onRetry={() => { void query.refetch() }}
        />
      ) : query.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : !data || data.items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileSpreadsheet className="h-10 w-10 text-slate-400" />}
            title="Sin resultados"
            description="No hay datos para el reporte y los filtros seleccionados."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <tr>
                  {report.columns.map((column) => (
                    <th
                      key={column.key}
                      className={`whitespace-nowrap px-4 py-3 ${column.align === 'right' ? 'text-right' : column.align === 'center' ? 'text-center' : ''}`}
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.items.map((row, index) => (
                  <tr key={String(row.id ?? row.memberId ?? row.chargeId ?? row.paymentId ?? row.attendanceId ?? row.recoveryId ?? row.enrollmentId ?? row.contractId ?? row.scheduleId ?? index)} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    {report.columns.map((column) => (
                      <td
                        key={column.key}
                        className={`px-4 py-3 text-slate-700 dark:text-slate-200 ${column.align === 'right' ? 'text-right' : column.align === 'center' ? 'text-center' : ''}`}
                      >
                        {cellValue(row, column)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={data.totalCount}
            onPageChange={setPage}
            pageSizeOptions={[10, 20, 50, 100]}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
            showPageNumbers
            loading={query.isFetching}
          />
        </Card>
      )}
    </div>
  )
}
