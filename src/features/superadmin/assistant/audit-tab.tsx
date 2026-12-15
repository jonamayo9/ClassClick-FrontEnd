import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { listAssistantAudit } from '@/features/assistant/assistant-api'
import { AUDIT_EVENT_LABEL, formatAssistantDate } from '@/features/assistant/assistant-labels'
import { ErrorBlock, LoadingBlock } from './shared'

export function AuditTab() {
  const [filters, setFilters] = useState({ eventType: 'all' })
  const [page, setPage] = useState(1)
  const query = useQuery({
    queryKey: ['assistant-admin-audit', filters, page],
    queryFn: () => listAssistantAudit({
      eventType: filters.eventType === 'all' ? undefined : filters.eventType,
      page,
      pageSize: 50,
    }),
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold">Auditoría</h2>
          <p className="text-xs text-slate-400">Eventos de configuración, seguridad y uso del asistente.</p>
        </div>
        <div className="w-full sm:w-64">
          <Select
            value={filters.eventType}
            onChange={(event) => { setFilters({ eventType: event.target.value }); setPage(1) }}
          >
            <option value="all">Todos los eventos</option>
            {Object.entries(AUDIT_EVENT_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </div>
      </div>

      {query.isLoading ? <LoadingBlock label="Cargando auditoría..." /> : query.isError ? (
        <ErrorBlock message={getApiError(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Card><EmptyState title="Sin eventos" description="No hay registros de auditoría para este filtro." /></Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400 dark:border-slate-700 dark:bg-slate-800/60">
                <tr>
                  <th className="px-4 py-3">Evento</th>
                  <th className="px-4 py-3">Empresa</th>
                  <th className="px-4 py-3">Referencias</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Metadata</th>
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((event) => (
                  <tr key={event.id} className="border-b border-slate-100 align-top last:border-0 dark:border-slate-800">
                    <td className="px-4 py-3 font-semibold">{AUDIT_EVENT_LABEL[event.eventType]}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{event.companyName ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="space-y-0.5 text-[10px] text-slate-400">
                        {event.conversationId && <p className="truncate">Conv: {event.conversationId}</p>}
                        {event.userId && <p className="truncate">Usuario: {event.userId}</p>}
                        {event.actorUserId && <p className="truncate">Actor: {event.actorUserId}</p>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{formatAssistantDate(event.createdAtUtc)}</td>
                    <td className="px-4 py-3">
                      {event.metadataJson ? (
                        <details>
                          <summary className="cursor-pointer text-[10px] font-semibold text-blue-600 dark:text-blue-400">Ver JSON</summary>
                          <pre className="mt-1 max-w-[280px] whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-2 text-[9px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">{event.metadataJson}</pre>
                        </details>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 p-3 dark:border-slate-800">
            <Pagination page={query.data.page} pageSize={query.data.pageSize} totalCount={query.data.totalCount} onPageChange={setPage} loading={query.isFetching} showPageNumbers />
          </div>
        </Card>
      )}
    </div>
  )
}
