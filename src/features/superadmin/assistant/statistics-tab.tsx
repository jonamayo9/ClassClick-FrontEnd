import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bot, Database, LifeBuoy, MessageSquareText, RefreshCw, Settings2, Sparkles } from 'lucide-react'
import { getApiError } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { getAssistantStatistics } from '@/features/assistant/assistant-api'
import { formatAssistantDate } from '@/features/assistant/assistant-labels'
import type { AssistantUsageBreakdown } from '@/types/assistant'
import { cn } from '@/lib/utils'
import { ErrorBlock, Field, InfoRow, LoadingBlock, ProgressRow, StatCard } from './shared'
import { formatMoney, formatNumber } from './utils'

export function StatisticsTab() {
  const today = toDateInput(new Date())
  const fromDefault = toDateInput(new Date(Date.now() - 30 * 86400000))
  const [from, setFrom] = useState(fromDefault)
  const [to, setTo] = useState(today)
  const [range, setRange] = useState({ from: fromDefault, to: today })

  const query = useQuery({
    queryKey: ['assistant-stats', range],
    queryFn: () => getAssistantStatistics(
      range.from ? new Date(`${range.from}T00:00:00`).toISOString() : undefined,
      range.to ? new Date(`${range.to}T23:59:59`).toISOString() : undefined,
    ),
  })

  const data = query.data

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-bold">Estadísticas</h2>
        <p className="text-xs text-slate-400">Uso, soporte y consumo estimado del asistente. El costo real del proveedor no está disponible; los importes mostrados son estimados por tokens.</p>
      </div>

      <Card className="flex flex-wrap items-end gap-2 p-3">
        <Field label="Desde">
          <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label="Hasta">
          <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </Field>
        <Button size="sm" onClick={() => setRange({ from, to })} disabled={query.isFetching}>
          <RefreshCw className={cn('h-3.5 w-3.5', query.isFetching && 'animate-spin')} /> Aplicar
        </Button>
      </Card>

      {query.isLoading ? <LoadingBlock label="Calculando estadísticas..." /> : query.isError ? (
        <ErrorBlock message={getApiError(query.error)} onRetry={() => query.refetch()} />
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={<MessageSquareText className="h-4 w-4" />} label="Conversaciones" value={String(data.totalConversations)} tone="blue" hint={`${data.activeConversations} activas`} />
            <StatCard icon={<Bot className="h-4 w-4" />} label="Mensajes" value={String(data.totalMessages)} tone="violet" hint={`${data.userMessages} de usuarios`} />
            <StatCard icon={<LifeBuoy className="h-4 w-4" />} label="Soporte" value={String(data.supportRequestsOpen + data.supportRequestsInProgress + data.supportRequestsResolved + data.supportRequestsClosed)} tone="amber" hint={`${data.supportRequestsOpen} abiertas`} />
            <StatCard icon={<Sparkles className="h-4 w-4" />} label="Costo estimado" value={formatMoney(data.estimatedCost, data.currency)} tone="emerald" hint={`${formatNumber(data.totalTokens)} tokens`} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={<Bot className="h-4 w-4" />} label="Llamadas a IA" value={formatNumber(data.aiRequests)} tone="violet" hint={`${data.averageLatencyMs} ms promedio`} />
            <StatCard icon={<Database className="h-4 w-4" />} label="Conocimiento directo" value={formatNumber(data.knowledgeDirectAnswers)} tone="emerald" hint="Sin llamada a IA" />
            <StatCard icon={<LifeBuoy className="h-4 w-4" />} label="Fallbacks" value={formatNumber(data.fallbacks)} tone="amber" hint={`${data.providerErrors} errores de proveedor`} />
            <StatCard icon={<Settings2 className="h-4 w-4" />} label="Operaciones" value={formatNumber(data.operationsConfirmed)} tone="blue" hint="Confirmadas y auditadas" />
          </div>

          <Card className="p-5">
            <h3 className="text-sm font-bold">Consumo por origen y proveedor</h3>
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              <UsageBreakdownTable title="Por origen" rows={data.usageBySource} currency={data.currency} />
              <UsageBreakdownTable title="Por proveedor" rows={data.usageByProvider} currency={data.currency} />
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <h3 className="text-sm font-bold">Conversaciones por estado</h3>
              <div className="mt-3 space-y-2">
                <ProgressRow label="Activas" value={data.activeConversations} total={data.totalConversations} color="bg-emerald-500" />
                <ProgressRow label="Con soporte" value={data.pendingSupportConversations} total={data.totalConversations} color="bg-amber-500" />
                <ProgressRow label="Resueltas" value={data.resolvedConversations} total={data.totalConversations} color="bg-blue-500" />
                <ProgressRow label="Cerradas" value={data.closedConversations} total={data.totalConversations} color="bg-slate-400" />
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-bold">Solicitudes de soporte</h3>
              <div className="mt-3 space-y-2">
                <ProgressRow label="Abiertas" value={data.supportRequestsOpen} total={supportTotal(data)} color="bg-amber-500" />
                <ProgressRow label="En proceso" value={data.supportRequestsInProgress} total={supportTotal(data)} color="bg-blue-500" />
                <ProgressRow label="Resueltas" value={data.supportRequestsResolved} total={supportTotal(data)} color="bg-emerald-500" />
                <ProgressRow label="Cerradas" value={data.supportRequestsClosed} total={supportTotal(data)} color="bg-slate-400" />
              </div>
            </Card>
          </div>

          <Card className="p-5">
            <h3 className="text-sm font-bold">Detalle del período</h3>
            <p className="text-[11px] text-slate-400">{formatAssistantDate(data.fromUtc)} — {formatAssistantDate(data.toUtc)}</p>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:grid-cols-4">
              <InfoRow label="Mensajes usuario" value={String(data.userMessages)} />
              <InfoRow label="Mensajes Clicky" value={String(data.assistantMessages)} />
              <InfoRow label="Tokens" value={formatNumber(data.totalTokens)} />
              <InfoRow label="Moneda" value={data.currency || '—'} />
            </div>
          </Card>
        </>
      ) : null}
    </div>
  )
}

function UsageBreakdownTable({
  title,
  rows,
  currency,
}: {
  title: string
  rows: AssistantUsageBreakdown[]
  currency: string
}) {
  return (
    <div>
      <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400">{title}</h4>
      <div className="mt-2 space-y-2">
        {rows.length === 0 ? (
          <p className="text-xs text-slate-400">Sin consumo en el período.</p>
        ) : rows.map((row) => (
          <div key={`${title}-${row.key}`} className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-slate-500">{row.key}</span>
            <span className="shrink-0 font-semibold">
              {formatNumber(row.requests)} · {formatNumber(row.tokens)} tok · {formatMoney(row.cost, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function toDateInput(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function supportTotal(data: {
  supportRequestsOpen: number
  supportRequestsInProgress: number
  supportRequestsResolved: number
  supportRequestsClosed: number
}) {
  return data.supportRequestsOpen + data.supportRequestsInProgress + data.supportRequestsResolved + data.supportRequestsClosed
}
