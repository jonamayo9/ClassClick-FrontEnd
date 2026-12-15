import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CardsSkeleton } from '@/components/ui/skeleton'
import { apiService, getApiError } from '@/lib/api'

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
  sitesCount: number
  activeMemberships: number
  membershipsByRole: Record<string, number>
  enabledModulesCount: number
  enabledModules: string[]
  invoicesCount: number
  outstandingOriginalAmount: number
  lastInvoiceAtUtc?: string | null
  exclusionsCount: number
  recentInvoices: { invoiceId: string; invoiceNumber: string; periodYear: number; periodMonth: number; totalAmount: number; status: string; dueDateUtc: string }[]
  generatedAtUtc: string
}

export default function SuperAdminCompanyDetailPage() {
  const { companyId = '' } = useParams()
  const navigate = useNavigate()
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['superadmin-company-detail', companyId],
    queryFn: () => apiService.get<CompanyDetail>(`/api/superadmin/companies/${companyId}/detail`),
    enabled: !!companyId,
  })

  if (isLoading) return <div className="space-y-5 pb-8"><h1 className="text-xl font-black sm:text-2xl">Detalle de empresa</h1><CardsSkeleton count={8} /></div>

  if (isError || !data) {
    return (
      <div className="space-y-5 pb-8">
        <Button variant="outline" size="sm" onClick={() => navigate('/superadmin/companies')}>Volver</Button>
        <Card className="space-y-3 p-6">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudo cargar el detalle de la empresa.</p>
          <p className="text-xs text-slate-500">{getApiError(error)}</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Reintentar</Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Button variant="outline" size="sm" onClick={() => navigate('/superadmin/companies')}>Volver a empresas</Button>
          <h1 className="mt-2 text-xl font-black sm:text-2xl">{data.name}</h1>
          <p className="text-sm text-slate-500">{data.slug} · {data.vertical ?? 'Sin vertical'} · {data.structureType}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${data.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{data.status}</span>
          <Button variant="outline" size="sm" onClick={() => navigate('/superadmin/companies')}>Empresas</Button>
          <Button variant="outline" size="sm" onClick={() => navigate('/superadmin/modules')}>Módulos</Button>
          <Button variant="outline" size="sm" onClick={() => navigate('/superadmin/billing/invoices')}>Cobros</Button>
          <Button variant="outline" size="sm" onClick={() => navigate('/superadmin/billing/exclusions')}>Exclusiones</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Sedes" value={String(data.sitesCount)} />
        <Metric label="Membresías activas" value={String(data.activeMemberships)} />
        <Metric label="Módulos habilitados" value={String(data.enabledModulesCount)} />
        <Metric label="Facturas" value={String(data.invoicesCount)} />
        <Metric label="Deuda original" value={new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(data.outstandingOriginalAmount)} />
        <Metric label="Exclusiones" value={String(data.exclusionsCount)} />
        <Metric label="Empresa padre" value={data.parentCompanyName ?? '—'} />
        <Metric label="Última factura" value={data.lastInvoiceAtUtc ? new Date(data.lastInvoiceAtUtc).toLocaleDateString('es-AR') : '—'} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-bold">Membresías por rol</h2>
          {Object.keys(data.membershipsByRole).length === 0 ? (
            <p className="text-xs text-slate-500">Sin membresías activas.</p>
          ) : (
            <div className="space-y-1">
              {Object.entries(data.membershipsByRole).map(([role, count]) => (
                <div key={role} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
                  <span>{role}</span><span className="font-bold">{count}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-bold">Módulos habilitados</h2>
          {data.enabledModules.length === 0 ? (
            <p className="text-xs text-slate-500">Sin módulos habilitados.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {data.enabledModules.map((code) => (
                <span key={code} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">{code}</span>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="mb-3 text-sm font-bold">Facturas recientes</h2>
        {data.recentInvoices.length === 0 ? (
          <p className="text-xs text-slate-500">Sin facturas registradas.</p>
        ) : (
          <div className="space-y-2">
            {data.recentInvoices.map((invoice) => (
              <div key={invoice.invoiceId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
                <div>
                  <p className="font-semibold">{invoice.invoiceNumber}</p>
                  <p className="text-xs text-slate-400">Período {String(invoice.periodMonth).padStart(2, '0')}/{invoice.periodYear} · Vence {new Date(invoice.dueDateUtc).toLocaleDateString('es-AR')}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold">{new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(invoice.totalAmount)}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{invoice.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 break-words text-lg font-black sm:text-xl">{value}</p>
    </Card>
  )
}
