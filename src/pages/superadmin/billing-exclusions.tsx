import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import { FilterBar } from '@/components/ui/filter-bar'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiService, getApiError } from '@/lib/api'

interface CompanyOption { id: string; name: string }
interface BillingExclusion {
  id: string
  companyId: string
  companyName?: string | null
  conceptCode: string
  periodYear: number
  periodMonth: number
  period: string
  reason: string
  sourceOperation: string
  invoiceNumberSnapshot: string
  createdByUserId?: string | null
  createdAtUtc: string
}

function formatDate(value: string) {
  return new Date(value).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })
}

export default function SuperAdminBillingExclusionsPage() {
  const [companyId, setCompanyId] = useState('')
  const [year, setYear] = useState('')
  const [month, setMonth] = useState('')

  const { data: companies = [] } = useQuery({
    queryKey: ['superadmin-company-options-exclusions'],
    queryFn: () => apiService.get<CompanyOption[]>('/api/superadmin/companies/options'),
  })

  const params = new URLSearchParams()
  if (companyId) params.set('companyId', companyId)
  if (year) params.set('year', year)
  if (month) params.set('month', month)

  const { data = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['superadmin-billing-exclusions', companyId, year, month],
    queryFn: () => apiService.get<BillingExclusion[]>(`/api/superadmin/billing/invoices/exclusions?${params.toString()}`),
  })

  const columns: DataTableColumn<BillingExclusion>[] = [
    { key: 'company', header: 'Empresa', render: (item) => <span className="font-semibold">{item.companyName ?? item.companyId}</span> },
    { key: 'period', header: 'Período', render: (item) => item.period },
    { key: 'invoice', header: 'Factura', render: (item) => <span className="font-mono text-[11px]">{item.invoiceNumberSnapshot}</span> },
    {
      key: 'operation',
      header: 'Operación',
      render: (item) => (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
          {item.sourceOperation === 'Delete' ? 'Eliminación' : 'Cancelación'}
        </span>
      ),
    },
    { key: 'reason', header: 'Motivo', className: 'max-w-sm', render: (item) => item.reason },
    { key: 'date', header: 'Fecha', className: 'whitespace-nowrap text-slate-500', render: (item) => formatDate(item.createdAtUtc) },
  ]

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-black sm:text-2xl">Exclusiones de facturación</h1>
          <p className="mt-1 text-sm text-slate-500">
            Períodos excluidos de forma persistente: una factura cancelada o eliminada no vuelve a generarse.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            try {
              const blob = await apiService.getBlob(`/api/superadmin/billing/invoices/exclusions/export?${params.toString()}`)
              const url = URL.createObjectURL(blob)
              const link = document.createElement('a')
              link.href = url
              link.download = `classclick-exclusiones-${new Date().toISOString().slice(0, 10)}.csv`
              document.body.appendChild(link)
              link.click()
              link.remove()
              URL.revokeObjectURL(url)
            } catch (err) {
              alert(getApiError(err))
            }
          }}
        >
          Exportar CSV
        </Button>
      </div>

      <FilterBar
        actions={(companyId || year || month) ? (
          <Button variant="outline" size="sm" onClick={() => { setCompanyId(''); setYear(''); setMonth('') }}>
            Limpiar filtros
          </Button>
        ) : undefined}
      >
        <label className="min-w-[180px] flex-1 space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Empresa
          <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
            <option value="">Todas</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="w-32 space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Año
          <input type="number" value={year} onChange={(e) => setYear(e.target.value)} placeholder="2026" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
        </label>
        <label className="w-28 space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Mes
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
            <option value="">Todos</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={String(m)}>{String(m).padStart(2, '0')}</option>)}
          </select>
        </label>
      </FilterBar>

      {isLoading ? (
        <Card><TableSkeleton rows={6} /></Card>
      ) : isError ? (
        <Card className="space-y-3 p-6">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudieron cargar las exclusiones.</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{getApiError(error)}</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Reintentar</Button>
        </Card>
      ) : (
        <DataTable
          rows={data}
          columns={columns}
          rowKey={(item) => item.id}
          empty="No hay períodos excluidos registrados."
          renderMobileCard={(item) => (
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold">{item.companyName ?? item.companyId}</p>
                <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                  {item.sourceOperation === 'Delete' ? 'Eliminación' : 'Cancelación'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Período {item.period} · {item.invoiceNumberSnapshot}</p>
              <p className="mt-1 text-xs">{item.reason}</p>
              <p className="mt-1 text-[11px] text-slate-400">{formatDate(item.createdAtUtc)}</p>
            </div>
          )}
        />
      )}
    </div>
  )
}
