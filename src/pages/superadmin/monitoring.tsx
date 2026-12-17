import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiService, getApiError } from '@/lib/api'

interface MonitoringItem {
  companyId: string
  name: string
  slug: string
  isActive: boolean
  status: string
  vertical?: string | null
  structureType: string
  activeMemberships: number
  pendingInvoices: number
  overdueInvoices: number
  exclusionsCount: number
  enabledModulesCount: number
}

export default function SuperAdminMonitoringPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const { data = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['superadmin-monitoring-companies', search],
    queryFn: () => apiService.get<MonitoringItem[]>(`/api/superadmin/monitoring/companies?search=${encodeURIComponent(search.trim())}`),
  })

  if (isLoading) {
    return (
      <div className="space-y-5 pb-8">
        <h1 className="text-xl font-black sm:text-2xl">Monitoreo por empresa</h1>
        <Card><TableSkeleton rows={6} /></Card>
      </div>
    )
  }

  const columns: DataTableColumn<MonitoringItem>[] = [
    {
      key: 'company',
      header: 'Empresa',
      render: (item) => (
        <div>
          <p className="font-semibold">{item.name}</p>
          <p className="text-slate-400">{item.slug} · {item.status}</p>
        </div>
      ),
    },
    { key: 'vertical', header: 'Vertical / tipo', render: (item) => `${item.vertical ?? '—'} · ${item.structureType}` },
    { key: 'members', header: 'Membresías', render: (item) => <span className="font-bold">{item.activeMemberships}</span> },
    { key: 'pending', header: 'Pendientes', render: (item) => item.pendingInvoices },
    {
      key: 'overdue',
      header: 'Vencidas',
      render: (item) => <span className={item.overdueInvoices > 0 ? 'font-semibold text-red-600' : undefined}>{item.overdueInvoices}</span>,
    },
    { key: 'exclusions', header: 'Exclusiones', render: (item) => item.exclusionsCount },
    { key: 'modules', header: 'Módulos', render: (item) => item.enabledModulesCount },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (item) => (
        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/superadmin/companies/${item.companyId}/detail`) }}>
          Detalle
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-black sm:text-2xl">Monitoreo por empresa</h1>
          <p className="mt-1 text-sm text-slate-500">Membresías activas, cobros pendientes/vencidos, exclusiones y módulos habilitados.</p>
        </div>
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar empresa o slug..." className="sm:max-w-xs" />
      </div>

      {isError ? (
        <Card className="space-y-3 p-6">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudo cargar el monitoreo.</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{getApiError(error)}</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Reintentar</Button>
        </Card>
      ) : (
        <DataTable
          rows={data}
          columns={columns}
          rowKey={(item) => item.companyId}
          onRowClick={(item) => navigate(`/superadmin/companies/${item.companyId}/detail`)}
          empty="Sin empresas para la búsqueda."
          renderMobileCard={(item) => (
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{item.name}</p>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${item.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{item.status}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{item.slug} · {item.vertical ?? '—'} · {item.structureType}</p>
              <p className="mt-2 text-xs">Membresías {item.activeMemberships} · Pendientes {item.pendingInvoices} · Vencidas {item.overdueInvoices}</p>
              <p className="mt-1 text-xs">Exclusiones {item.exclusionsCount} · Módulos {item.enabledModulesCount}</p>
            </div>
          )}
        />
      )}
    </div>
  )
}
