import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { getApiError } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Pagination } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { getAssistantAdminConversation, listAssistantAdminConversations } from '@/features/assistant/assistant-api'
import {
  CONVERSATION_STATUS_LABEL,
  CONVERSATION_STATUS_VARIANT,
  MESSAGE_SENDER_LABEL,
  SUPPORT_STATUS_LABEL,
  formatAssistantDate,
} from '@/features/assistant/assistant-labels'
import type { AssistantAdminConversationListItem } from '@/types/assistant'
import { cn } from '@/lib/utils'
import { ErrorBlock, InfoRow, LoadingBlock } from './shared'
import { formatMoney } from './utils'

export function ConversationsTab() {
  const [filters, setFilters] = useState({ status: 'all', mode: 'all', vertical: 'all', origin: 'all', search: '' })
  const [searchDraft, setSearchDraft] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<AssistantAdminConversationListItem | null>(null)

  const query = useQuery({
    queryKey: ['assistant-admin-conversations', filters, page],
    queryFn: () => listAssistantAdminConversations({
      status: filters.status === 'all' ? undefined : filters.status,
      mode: filters.mode === 'all' ? undefined : filters.mode,
      vertical: filters.vertical === 'all' ? undefined : filters.vertical,
      origin: filters.origin === 'all' ? undefined : filters.origin,
      search: filters.search.trim() || undefined,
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
        <h2 className="text-sm font-bold">Conversaciones</h2>
        <p className="text-xs text-slate-400">Auditoría de conversaciones de todas las instituciones y del público.</p>
      </div>

      <Card className="space-y-2 p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
            <option value="all">Todos los estados</option>
            <option value="Active">Activas</option>
            <option value="PendingSupport">Con soporte</option>
            <option value="Resolved">Resueltas</option>
            <option value="Closed">Cerradas</option>
          </Select>
          <Select value={filters.mode} onChange={(event) => updateFilter('mode', event.target.value)}>
            <option value="all">Todos los modos</option>
            <option value="Anonymous">Anónimo</option>
            <option value="Student">Alumno</option>
            <option value="Admin">Administrador</option>
          </Select>
          <Select value={filters.vertical} onChange={(event) => updateFilter('vertical', event.target.value)}>
            <option value="all">Todas las verticales</option>
            <option value="Deportiva">Deportiva</option>
            <option value="Educativa">Educativa</option>
            <option value="Fitness">Fitness</option>
            <option value="Natatorios">Natatorios</option>
          </Select>
          <Select value={filters.origin} onChange={(event) => updateFilter('origin', event.target.value)}>
            <option value="all">Todos los orígenes</option>
            <option value="WebPublic">Web pública</option>
            <option value="PWA">PWA</option>
            <option value="Mobile">Mobile</option>
          </Select>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            updateFilter('search', searchDraft)
          }}
        >
          <Input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder="Buscar por título, usuario, email o empresa" maxLength={100} />
          <Button type="submit" size="sm" variant="outline"><Search className="h-3.5 w-3.5" /> Buscar</Button>
          {filters.search && (
            <Button type="button" size="sm" variant="ghost" onClick={() => { setSearchDraft(''); updateFilter('search', '') }}>Limpiar</Button>
          )}
        </form>
      </Card>

      {query.isLoading ? <LoadingBlock label="Cargando conversaciones..." /> : query.isError ? (
        <ErrorBlock message={getApiError(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Card><EmptyState title="Sin conversaciones" description="No hay resultados para los filtros seleccionados." /></Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400 dark:border-slate-700 dark:bg-slate-800/60">
                <tr>
                  <th className="px-4 py-3">Conversación</th>
                  <th className="px-4 py-3">Usuario / Empresa</th>
                  <th className="px-4 py-3">Modo</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Mensajes</th>
                  <th className="px-4 py-3">Última actividad</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="max-w-[240px] truncate font-semibold">{item.title}</p>
                      <p className="text-[10px] text-slate-400">{item.origin}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-[220px] truncate">{item.userFullName ?? item.userEmail ?? 'Anónimo'}</p>
                      <p className="max-w-[220px] truncate text-[10px] text-slate-400">{item.companyName ?? 'Sin institución'}</p>
                    </td>
                    <td className="px-4 py-3">{item.mode}</td>
                    <td className="px-4 py-3">
                      <Badge variant={CONVERSATION_STATUS_VARIANT[item.status]}>{CONVERSATION_STATUS_LABEL[item.status]}</Badge>
                    </td>
                    <td className="px-4 py-3">{item.messageCount}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{formatAssistantDate(item.lastActivityAtUtc)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => setSelected(item)}>Ver</Button>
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

      <ConversationDetailModal conversation={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

function ConversationDetailModal({ conversation, onClose }: { conversation: AssistantAdminConversationListItem | null; onClose: () => void }) {
  const detailQuery = useQuery({
    queryKey: ['assistant-admin-conversation', conversation?.id],
    queryFn: () => getAssistantAdminConversation(conversation!.id),
    enabled: !!conversation,
  })

  if (!conversation) return null

  return (
    <Modal open onClose={onClose} title={conversation.title} description={`${conversation.userEmail ?? 'Anónimo'} Â· ${conversation.companyName ?? 'Sin institución'}`} className="sm:max-w-3xl">
      <div className="space-y-4 p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <InfoRow label="Estado" value={CONVERSATION_STATUS_LABEL[conversation.status]} />
          <InfoRow label="Modo" value={conversation.mode} />
          <InfoRow label="Origen" value={conversation.origin} />
          <InfoRow label="Mensajes" value={String(conversation.messageCount)} />
          <InfoRow label="Creada" value={formatAssistantDate(conversation.createdAtUtc)} />
          <InfoRow label="Última actividad" value={formatAssistantDate(conversation.lastActivityAtUtc)} />
          <InfoRow label="Soporte" value={conversation.supportRequestPublicCaseId ?? '—'} />
          <InfoRow label="Caso" value={conversation.supportRequestStatus ? SUPPORT_STATUS_LABEL[conversation.supportRequestStatus] : '—'} />
        </div>

        {detailQuery.isLoading ? <LoadingBlock label="Cargando mensajes..." /> : detailQuery.isError ? (
          <ErrorBlock message={getApiError(detailQuery.error)} onRetry={() => detailQuery.refetch()} />
        ) : (
          <div className="space-y-2">
            {detailQuery.data?.messages.items.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'rounded-xl border p-3',
                  message.senderType === 'User'
                    ? 'border-blue-200 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/20'
                    : message.senderType === 'Support'
                      ? 'border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/20'
                      : 'border-slate-200 dark:border-slate-700',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{MESSAGE_SENDER_LABEL[message.senderType]}</span>
                  <span className="text-[10px] text-slate-400">{formatAssistantDate(message.createdAtUtc)}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700 dark:text-slate-200">{message.content}</p>
                {message.senderType === 'Assistant' && message.totalTokens != null && (
                  <p className="mt-1 text-[9px] text-slate-400">
                    {message.providerId ?? '—'} / {message.modelId ?? '—'} Â· {message.totalTokens} tokens
                    {message.estimatedCost != null ? ` Â· ${formatMoney(message.estimatedCost, message.currency ?? 'USD')}` : ''}
                  </p>
                )}
              </div>
            ))}
            {!detailQuery.data?.messages.items.length && <p className="py-6 text-center text-xs text-slate-400">Sin mensajes.</p>}
          </div>
        )}
      </div>
    </Modal>
  )
}
