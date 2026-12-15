import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { apiService, getApiError } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { Pagination } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { getAssistantAdminSupportRequest, listAssistantAdminSupportRequests } from '@/features/assistant/assistant-api'
import {
  SUPPORT_CATEGORY_LABEL,
  SUPPORT_STATUS_LABEL,
  SUPPORT_STATUS_VARIANT,
  formatAssistantDate,
} from '@/features/assistant/assistant-labels'
import type { AssistantAdminSupportRequest } from '@/types/assistant'
import { cn } from '@/lib/utils'
import { ErrorBlock, InfoRow, LoadingBlock } from './shared'

interface CompanyOption { id: string; name: string }

export function SupportTab() {
  const [filters, setFilters] = useState({ status: 'all', companyId: 'all' })
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<AssistantAdminSupportRequest | null>(null)
  const companiesQuery = useQuery<CompanyOption[]>({
    queryKey: ['superadmin-company-options'],
    queryFn: () => apiService.get<CompanyOption[]>('/api/superadmin/companies/options'),
  })

  const query = useQuery({
    queryKey: ['assistant-admin-support', filters, page],
    queryFn: () => listAssistantAdminSupportRequests({
      status: filters.status === 'all' ? undefined : filters.status,
      companyId: filters.companyId === 'all' ? undefined : filters.companyId,
      page,
      pageSize: 20,
    }),
  })

  function updateFilter(key: keyof typeof filters, value: string) {
    setFilters((previous) => ({ ...previous, [key]: value }))
    setPage(1)
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-bold">Bandeja de soporte</h2>
        <p className="text-xs text-slate-400">Solicitudes derivadas por Clicky con contexto de la conversación.</p>
      </div>

      <Card className="grid gap-2 p-3 sm:grid-cols-3">
        <Select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
          <option value="all">Todos los estados</option>
          <option value="Open">Abiertas</option>
          <option value="InProgress">En proceso</option>
          <option value="Resolved">Resueltas</option>
          <option value="Closed">Cerradas</option>
        </Select>
        <Select value={filters.companyId} onChange={(event) => updateFilter('companyId', event.target.value)}>
          <option value="all">Todas las empresas</option>
          {companiesQuery.data?.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
        </Select>
        <Button variant="outline" size="sm" onClick={() => query.refetch()} disabled={query.isFetching}>
          <RefreshCw className={cn('h-3.5 w-3.5', query.isFetching && 'animate-spin')} /> Refrescar
        </Button>
      </Card>

      {query.isLoading ? <LoadingBlock label="Cargando solicitudes..." /> : query.isError ? (
        <ErrorBlock message={getApiError(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Card><EmptyState title="Sin solicitudes" description="No hay casos de soporte para estos filtros." /></Card>
      ) : (
        <div className="space-y-2">
          {query.data.items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-xs font-black">{item.publicCaseId}</p>
                    <Badge variant={SUPPORT_STATUS_VARIANT[item.status]}>{SUPPORT_STATUS_LABEL[item.status]}</Badge>
                    <Badge variant="violet">{SUPPORT_CATEGORY_LABEL[item.category] ?? item.category}</Badge>
                  </div>
                  <p className="mt-1 text-sm font-semibold">{item.summary}</p>
                  {item.description && <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>}
                  <p className="mt-1.5 text-[10px] text-slate-400">
                    {item.userFullName ?? item.userEmail ?? 'Usuario'} Â· {item.companyName ?? 'Sin empresa'} Â· {formatAssistantDate(item.createdAtUtc)}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setSelected(item)}>Ver caso</Button>
              </div>
            </Card>
          ))}
          <Pagination page={query.data.page} pageSize={query.data.pageSize} totalCount={query.data.totalCount} onPageChange={setPage} loading={query.isFetching} showPageNumbers />
        </div>
      )}

      <SupportDetailModal supportRequest={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

function SupportDetailModal({ supportRequest, onClose }: { supportRequest: AssistantAdminSupportRequest | null; onClose: () => void }) {
  const detailQuery = useQuery({
    queryKey: ['assistant-admin-support-detail', supportRequest?.id],
    queryFn: () => getAssistantAdminSupportRequest(supportRequest!.id),
    enabled: !!supportRequest,
  })

  if (!supportRequest) return null
  const item = detailQuery.data ?? supportRequest

  return (
    <Modal open onClose={onClose} title={`Caso ${item.publicCaseId}`} description={item.summary}>
      <div className="space-y-4 p-5">
        {detailQuery.isLoading && <LoadingBlock label="Actualizando caso..." />}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:grid-cols-3">
          <InfoRow label="Estado" value={SUPPORT_STATUS_LABEL[item.status]} />
          <InfoRow label="Categoría" value={SUPPORT_CATEGORY_LABEL[item.category] ?? item.category} />
          <InfoRow label="Empresa" value={item.companyName ?? 'Sin empresa'} />
          <InfoRow label="Usuario" value={item.userFullName ?? item.userEmail ?? '—'} />
          <InfoRow label="Creado" value={formatAssistantDate(item.createdAtUtc)} />
          <InfoRow label="Actualizado" value={formatAssistantDate(item.lastUpdatedAtUtc)} />
          <InfoRow label="Resuelto" value={formatAssistantDate(item.resolvedAtUtc)} />
          <InfoRow label="Conversación" value={item.conversationId} />
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Descripción</p>
          <p className="mt-1 whitespace-pre-wrap rounded-xl border border-slate-200 p-3 text-xs leading-relaxed dark:border-slate-700">
            {item.description || 'Sin descripción adicional.'}
          </p>
        </div>
        {detailQuery.isError && <ErrorBlock message={getApiError(detailQuery.error)} onRetry={() => detailQuery.refetch()} />}
      </div>
    </Modal>
  )
}
