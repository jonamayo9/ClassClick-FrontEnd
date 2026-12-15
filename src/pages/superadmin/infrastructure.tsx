import { useQuery } from '@tanstack/react-query'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { apiService, getApiError } from '@/lib/api'

interface InfrastructureStatus {
  api: string
  database: string
  serverResources: string
  connectedMercadoPagoAccounts: number
  webhookEventsLast24h: number
  failedWebhookEventsLast24h: number
  auditEventsLast24h: number
  checkedAtUtc: string
}

function statusBadge(value: string) {
  if (value === 'ok') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
  if (value === 'no_disponible') return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
  return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
}

export default function SuperAdminInfrastructurePage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['superadmin-infrastructure'],
    queryFn: () => apiService.get<InfrastructureStatus>('/api/superadmin/infrastructure'),
    refetchInterval: 30000,
  })

  if (isLoading) {
    return <div className="flex items-center justify-center py-24"><Spinner className="h-8 w-8 text-slate-600" /></div>
  }

  if (isError || !data) {
    return (
      <div className="space-y-5 pb-8">
        <h1 className="text-xl font-black sm:text-2xl">Infraestructura</h1>
        <Card className="space-y-3 p-6">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudo cargar el estado de infraestructura.</p>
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
          <h1 className="text-xl font-black sm:text-2xl">Infraestructura</h1>
          <p className="mt-1 text-sm text-slate-500">
            Estado operativo de servicios. Último chequeo: {new Date(data.checkedAtUtc).toLocaleString('es-AR')}.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
          {isFetching ? 'Actualizando...' : 'Actualizar'}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">API</p>
          <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-bold ${statusBadge(data.api)}`}>{data.api === 'ok' ? 'Operativa' : data.api}</span>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Base de datos</p>
          <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-bold ${statusBadge(data.database)}`}>{data.database === 'ok' ? 'Conectada' : 'No disponible'}</span>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Recursos del servidor</p>
          <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-bold ${statusBadge(data.serverResources)}`}>No disponible</span>
          <p className="mt-2 text-[11px] text-slate-500">No hay una fuente autorizada de métricas del host; no se muestran estimaciones.</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Cuentas MP conectadas" value={String(data.connectedMercadoPagoAccounts)} />
        <Metric label="Webhooks MP (24 h)" value={String(data.webhookEventsLast24h)} />
        <Metric label="Webhooks fallidos (24 h)" value={String(data.failedWebhookEventsLast24h)} />
        <Metric label="Eventos auditoría (24 h)" value={String(data.auditEventsLast24h)} />
      </div>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-black">{value}</p>
    </Card>
  )
}
