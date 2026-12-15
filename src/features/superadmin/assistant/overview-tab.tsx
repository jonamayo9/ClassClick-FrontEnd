import { useQuery } from '@tanstack/react-query'
import { Bot, ChevronRight, LifeBuoy, MessageSquareText, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  getAssistantSettings,
  getAssistantStatistics,
  listAssistantAdminConversations,
  listAssistantAdminSupportRequests,
  listAssistantAudit,
} from '@/features/assistant/assistant-api'
import {
  AUDIT_EVENT_LABEL,
  CONVERSATION_STATUS_LABEL,
  CONVERSATION_STATUS_VARIANT,
  SUPPORT_STATUS_LABEL,
  SUPPORT_STATUS_VARIANT,
  formatAssistantDate,
} from '@/features/assistant/assistant-labels'
import { QuickPanel, StatCard } from './shared'
import type { AdminTab } from './types'
import { formatMoney, formatNumber } from './utils'

export function OverviewTab({ onTabChange }: { onTabChange: (tab: AdminTab) => void }) {
  const settingsQuery = useQuery({ queryKey: ['assistant-settings'], queryFn: getAssistantSettings })
  const statsQuery = useQuery({ queryKey: ['assistant-stats', 'overview'], queryFn: () => getAssistantStatistics() })
  const conversationsQuery = useQuery({
    queryKey: ['assistant-admin-conversations', 'overview'],
    queryFn: () => listAssistantAdminConversations({ page: 1, pageSize: 5 }),
  })
  const supportQuery = useQuery({
    queryKey: ['assistant-admin-support', 'overview'],
    queryFn: () => listAssistantAdminSupportRequests({ page: 1, pageSize: 5 }),
  })
  const auditQuery = useQuery({
    queryKey: ['assistant-admin-audit', 'overview'],
    queryFn: () => listAssistantAudit({ page: 1, pageSize: 5 }),
  })

  const settings = settingsQuery.data
  const stats = statsQuery.data

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<Bot className="h-4 w-4" />} label="Chatbot" value={settings?.chatbotEnabled ? 'Activo' : 'Apagado'} tone={settings?.chatbotEnabled ? 'emerald' : 'slate'} hint={settings?.aiEnabled ? 'IA habilitada' : 'Modo sin IA'} />
        <StatCard icon={<MessageSquareText className="h-4 w-4" />} label="Conversaciones" value={String(stats?.totalConversations ?? 0)} tone="blue" hint={`${stats?.activeConversations ?? 0} activas`} />
        <StatCard icon={<LifeBuoy className="h-4 w-4" />} label="Soporte abierto" value={String((stats?.supportRequestsOpen ?? 0) + (stats?.supportRequestsInProgress ?? 0))} tone="amber" hint={`${stats?.supportRequestsResolved ?? 0} resueltas`} />
        <StatCard icon={<Sparkles className="h-4 w-4" />} label="Tokens" value={formatNumber(stats?.totalTokens ?? 0)} tone="violet" hint={`${formatMoney(stats?.estimatedCost ?? 0, stats?.currency ?? 'USD')} estimado`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <QuickPanel
          title="Conversaciones recientes"
          action="Ver todas"
          onAction={() => onTabChange('conversations')}
          loading={conversationsQuery.isLoading}
          empty={!conversationsQuery.data?.items.length ? 'Sin conversaciones registradas.' : undefined}
        >
          {conversationsQuery.data?.items.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 dark:border-slate-700">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300">
                <MessageSquareText className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold">{item.title}</p>
                <p className="truncate text-[10px] text-slate-400">
                  {item.userEmail ?? 'Anónimo'} Â· {item.companyName ?? 'Sin institución'}
                </p>
              </div>
              <Badge variant={CONVERSATION_STATUS_VARIANT[item.status]} className="shrink-0 text-[9px]">
                {CONVERSATION_STATUS_LABEL[item.status]}
              </Badge>
            </div>
          ))}
        </QuickPanel>

        <QuickPanel
          title="Solicitudes de soporte"
          action="Ver bandeja"
          onAction={() => onTabChange('support')}
          loading={supportQuery.isLoading}
          empty={!supportQuery.data?.items.length ? 'No hay solicitudes de soporte.' : undefined}
        >
          {supportQuery.data?.items.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 dark:border-slate-700">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300">
                <LifeBuoy className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold">{item.publicCaseId}</p>
                <p className="truncate text-[10px] text-slate-400">{item.summary}</p>
              </div>
              <Badge variant={SUPPORT_STATUS_VARIANT[item.status]} className="shrink-0 text-[9px]">
                {SUPPORT_STATUS_LABEL[item.status]}
              </Badge>
            </div>
          ))}
        </QuickPanel>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">Últimos eventos</h2>
            <p className="text-[11px] text-slate-400">Actividad reciente del asistente</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => onTabChange('audit')}>
            Ver auditoría <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="mt-3 space-y-1.5">
          {auditQuery.data?.items.length ? auditQuery.data.items.map((event) => (
            <div key={event.id} className="flex items-center gap-2 text-[11px]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
              <span className="min-w-0 flex-1 truncate font-medium text-slate-600 dark:text-slate-300">{AUDIT_EVENT_LABEL[event.eventType]}</span>
              <span className="shrink-0 text-slate-400">{formatAssistantDate(event.createdAtUtc)}</span>
            </div>
          )) : (
            <p className="py-4 text-center text-xs text-slate-400">Sin eventos recientes.</p>
          )}
        </div>
      </Card>
    </div>
  )
}
