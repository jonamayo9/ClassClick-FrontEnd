import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Modal } from '@/components/ui/modal'
import { Pagination } from '@/components/ui/pagination'
import { FilterBar } from '@/components/ui/filter-bar'
import { TableSkeleton } from '@/components/ui/skeleton'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { apiService, getApiError } from '@/lib/api'

interface AuditItem {
  id: string
  sequence: number
  companyId?: string | null
  actorUserId?: string | null
  actorRole?: string | null
  category: string
  severity: string
  action: string
  entityType: string
  entityId?: string | null
  summary: string
  ipAddress?: string | null
  correlationId?: string | null
  createdAtUtc: string
  previousHash: string
  eventHash: string
}

interface AuditDetail extends AuditItem {
  beforeJson?: string | null
  afterJson?: string | null
  userAgent?: string | null
}

interface AuditPageResponse {
  items: AuditItem[]
  total: number
  page: number
  pageSize: number
}

interface VerifyResponse {
  isValid: boolean
  totalEvents: number
  brokenSequence?: number | null
}

const PAGE_SIZE = 20

function formatDate(value: string) {
  return new Date(value).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'medium' })
}

function severityClass(severity: string) {
  if (severity === 'Critical') return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
  if (severity === 'Warning') return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
  return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
}

export default function SuperAdminAuditPage() {
  return <ToastProvider><AuditContent /></ToastProvider>
}

function AuditContent() {
  const toast = useToast()
  const [category, setCategory] = useState('')
  const [severity, setSeverity] = useState('')
  const [companyId, setCompanyId] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [verifying, setVerifying] = useState(false)
  const [exporting, setExporting] = useState(false)

  const { data: companies = [] } = useQuery({
    queryKey: ['superadmin-audit-companies'],
    queryFn: () => apiService.get<{ id: string; name: string }[]>('/api/superadmin/companies/options'),
  })

  const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
  if (category) params.set('category', category)
  if (severity) params.set('severity', severity)
  if (companyId) params.set('companyId', companyId)
  if (fromDate) params.set('from', `${fromDate}T00:00:00Z`)
  if (toDate) params.set('to', `${toDate}T23:59:59Z`)
  if (search.trim()) params.set('search', search.trim())

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['superadmin-audit', category, severity, companyId, fromDate, toDate, search, page],
    queryFn: () => apiService.get<AuditPageResponse>(`/api/superadmin/audit?${params.toString()}`),
  })

  const { data: detail, isLoading: loadingDetail } = useQuery({
    queryKey: ['superadmin-audit-detail', detailId],
    queryFn: () => apiService.get<AuditDetail>(`/api/superadmin/audit/${detailId}`),
    enabled: !!detailId,
  })

  async function verifyChain() {
    setVerifying(true)
    try {
      const result = await apiService.get<VerifyResponse>('/api/superadmin/audit/verify')
      if (result.isValid) toast(`Cadena de auditoría válida (${result.totalEvents} eventos).`)
      else toast(`Cadena inválida en la secuencia ${result.brokenSequence ?? 'desconocida'}.`, 'error')
    } catch (err) {
      toast(getApiError(err), 'error')
    } finally {
      setVerifying(false)
    }
  }

  async function exportCsv() {
    setExporting(true)
    try {
      const exportParams = new URLSearchParams()
      if (category) exportParams.set('category', category)
      if (severity) exportParams.set('severity', severity)
      if (companyId) exportParams.set('companyId', companyId)
      if (fromDate) exportParams.set('from', `${fromDate}T00:00:00Z`)
      if (toDate) exportParams.set('to', `${toDate}T23:59:59Z`)
      if (search.trim()) exportParams.set('search', search.trim())
      const blob = await apiService.getBlob(`/api/superadmin/audit/export?${exportParams.toString()}`)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `classclick-auditoria-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      toast('Exportación generada. La acción quedó auditada.')
    } catch (err) {
      toast(getApiError(err), 'error')
    } finally {
      setExporting(false)
    }
  }

  function clearFilters() {
    setCategory(''); setSeverity(''); setCompanyId(''); setFromDate(''); setToDate(''); setSearch(''); setPage(1)
  }

  const columns: DataTableColumn<AuditItem>[] = [
    { key: 'seq', header: '#', className: 'font-mono text-slate-400', render: (item) => item.sequence },
    { key: 'date', header: 'Fecha', className: 'whitespace-nowrap text-slate-500', render: (item) => formatDate(item.createdAtUtc) },
    { key: 'category', header: 'Categoría', className: 'font-semibold', render: (item) => item.category },
    { key: 'severity', header: 'Severidad', render: (item) => <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${severityClass(item.severity)}`}>{item.severity}</span> },
    { key: 'action', header: 'Acción', className: 'font-mono text-[11px]', render: (item) => item.action },
    { key: 'summary', header: 'Resumen', className: 'max-w-xs truncate', render: (item) => item.summary },
  ]

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-black sm:text-2xl">Auditoría SuperAdmin</h1>
          <p className="mt-1 text-sm text-slate-500">Registro append-only con hash encadenado de acciones críticas.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void verifyChain()} disabled={verifying}>
            {verifying ? 'Verificando...' : 'Verificar cadena'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => void exportCsv()} disabled={exporting}>
            {exporting ? 'Exportando...' : 'Exportar CSV'}
          </Button>
        </div>
      </div>

      <FilterBar
        actions={(category || severity || companyId || fromDate || toDate || search) ? (
          <Button variant="outline" size="sm" onClick={clearFilters}>Limpiar filtros</Button>
        ) : undefined}
      >
        <label className="min-w-[150px] flex-1 space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Categoría
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
            <option value="">Todas</option>
            <option value="Billing">Facturación</option>
            <option value="Companies">Empresas</option>
            <option value="Admins">Admins</option>
            <option value="Modules">Módulos</option>
            <option value="Settings">Configuración</option>
            <option value="Students">Alumnos</option>
            <option value="System">Sistema</option>
          </select>
        </label>
        <label className="min-w-[130px] flex-1 space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Severidad
          <select value={severity} onChange={(e) => { setSeverity(e.target.value); setPage(1) }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
            <option value="">Todas</option>
            <option value="Info">Info</option>
            <option value="Warning">Warning</option>
            <option value="Critical">Critical</option>
          </select>
        </label>
        <label className="min-w-[180px] flex-1 space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Empresa
          <select value={companyId} onChange={(e) => { setCompanyId(e.target.value); setPage(1) }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
            <option value="">Todas / global</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="w-36 space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Desde
          <input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1) }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
        </label>
        <label className="w-36 space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Hasta
          <input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1) }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
        </label>
        <label className="min-w-[200px] flex-1 space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Buscar
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Acción, resumen, entidad..." className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
        </label>
      </FilterBar>

      {isLoading ? (
        <Card><TableSkeleton rows={6} /></Card>
      ) : isError ? (
        <Card className="space-y-3 p-6">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudo cargar la auditoría.</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{getApiError(error)}</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Reintentar</Button>
        </Card>
      ) : (
        <>
          <DataTable
            rows={data?.items ?? []}
            columns={columns}
            rowKey={(item) => item.id}
            onRowClick={(item) => setDetailId(item.id)}
            empty="No hay eventos para los filtros seleccionados."
            renderMobileCard={(item) => (
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold">#{item.sequence} · {item.category}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${severityClass(item.severity)}`}>{item.severity}</span>
                </div>
                <p className="mt-1 text-sm font-semibold">{item.summary || item.action}</p>
                <p className="mt-1 break-all font-mono text-[10px] text-slate-400">{item.action}</p>
                <p className="mt-1 text-[11px] text-slate-500">{formatDate(item.createdAtUtc)}</p>
              </div>
            )}
          />
          {(data?.total ?? 0) > PAGE_SIZE && (
            <Pagination page={page} pageSize={PAGE_SIZE} totalCount={data?.total ?? 0} onPageChange={setPage} />
          )}
        </>
      )}

      <Modal
        open={!!detailId}
        onClose={() => setDetailId(null)}
        title={`Evento #${detail?.sequence ?? ''}`}
        description={detail ? `${detail.category} · ${detail.action}` : undefined}
        className="sm:max-w-3xl"
      >
        {loadingDetail || !detail ? (
          <div className="flex items-center justify-center py-12"><Spinner className="h-6 w-6 text-slate-600" /></div>
        ) : (
          <div className="space-y-4 p-5 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <Detail label="Fecha" value={formatDate(detail.createdAtUtc)} />
              <Detail label="Severidad" value={detail.severity} />
              <Detail label="Actor" value={detail.actorUserId ?? 'Sistema'} />
              <Detail label="Empresa" value={detail.companyId ?? 'Global'} />
              <Detail label="Entidad" value={`${detail.entityType}${detail.entityId ? ` · ${detail.entityId}` : ''}`} />
              <Detail label="IP / correlación" value={`${detail.ipAddress ?? '-'} · ${detail.correlationId ?? '-'}`} />
            </div>
            <div>
              <p className="mb-1 font-bold text-slate-500">Resumen</p>
              <p className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">{detail.summary}</p>
            </div>
            {detail.beforeJson && <JsonBlock title="Antes" value={detail.beforeJson} />}
            {detail.afterJson && <JsonBlock title="Después" value={detail.afterJson} />}
            <div className="grid gap-2 sm:grid-cols-2">
              <Detail label="Hash anterior" value={detail.previousHash} mono />
              <Detail label="Hash evento" value={detail.eventHash} mono />
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 break-all ${mono ? 'font-mono text-[10px]' : ''}`}>{value}</p>
    </div>
  )
}

function JsonBlock({ title, value }: { title: string; value: string }) {
  let formatted = value
  try {
    formatted = JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    // Se muestra el valor tal cual llegó.
  }
  return (
    <div>
      <p className="mb-1 font-bold text-slate-500">{title}</p>
      <pre className="max-h-64 overflow-auto rounded-xl bg-slate-950 p-3 text-[11px] leading-relaxed text-slate-100">{formatted}</pre>
    </div>
  )
}
