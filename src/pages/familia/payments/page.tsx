import { useMemo, useState } from 'react'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

interface FamilyChild {
  studentUserId: string
  fullName: string
  canViewPayments: boolean
  canPay: boolean
}
interface Obligation {
  id: string
  commissionEnrollmentId: string
  kind: string
  installmentNumber?: number | null
  description: string
  amount: number
  originalAmount?: number | null
  discountAmount: number
  currency: string
  dueDateUtc: string
  status: string
  moraAmount: number
  totalToPay: number
  periodLabel?: string | null
}
interface OperationRow {
  id: string
  receivedAmount: number
  allocatedAmount: number
  currency: string
  paymentMethod: string
  status: string
  createdAtUtc: string
  approvedAtUtc?: string | null
  students: string[]
}
interface CreditInfo {
  balance: number
  currency: string
  movements: Array<{ id: string; type: string; amount: number; balanceAfter: number; reason?: string | null; createdAtUtc: string }>
}

const money = (value: number, currency = 'ARS') =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: currency || 'ARS', maximumFractionDigits: 2 }).format(value)
const date = (value?: string | null) => value ? new Date(value).toLocaleDateString('es-AR') : '—'
const statusBadge = (status: string) => {
  const s = status.toLowerCase()
  if (s.includes('approved') || s.includes('paid')) return <Badge variant="success">{status}</Badge>
  if (s.includes('review') || s.includes('pending')) return <Badge variant="warning">{status}</Badge>
  if (s.includes('reject') || s.includes('cancel')) return <Badge variant="danger">{status}</Badge>
  return <Badge variant="info">{status}</Badge>
}

export function FamiliaPaymentsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const [selected, setSelected] = useState<Record<string, number>>({})
  const [file, setFile] = useState<File | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const childrenQuery = useQuery({
    queryKey: ['familia-children', slug],
    queryFn: () => apiService.get<FamilyChild[]>(`/api/educativa/family/${slug}/children`),
    enabled: !!slug,
  })
  const children = childrenQuery.data ?? []

  const obligationQueries = useQueries({
    queries: children.map((child) => ({
      queryKey: ['familia-payments-obligations', slug, child.studentUserId],
      queryFn: () => apiService.get<Obligation[]>(`/api/educativa/family/${slug}/children/${child.studentUserId}/obligations`),
      enabled: !!slug && child.canViewPayments,
    })),
  })

  const creditQueries = useQueries({
    queries: children.map((child) => ({
      queryKey: ['familia-credit', slug, child.studentUserId],
      queryFn: () => apiService.get<CreditInfo>(`/api/educativa/family/${slug}/children/${child.studentUserId}/credit`),
      enabled: !!slug && child.canViewPayments,
    })),
  })

  const operationsQuery = useQuery({
    queryKey: ['familia-operations', slug],
    queryFn: () => apiService.get<{ items: OperationRow[] }>(`/api/educativa/family/${slug}/payments/operations?page=1&pageSize=20`),
    enabled: !!slug,
  })

  const pending = useMemo(() => children.flatMap((child, index) => {
    const obligations = (obligationQueries[index]?.data ?? []) as Obligation[]
    return obligations
      .filter((o) => o.status === 'Pending' || o.status === 'Overdue')
      .map((o) => ({ ...o, child }))
  }), [children, obligationQueries])

  const selectedTotal = Object.values(selected).reduce((a, b) => a + b, 0)

  const groupedTransfer = useMutation({
    mutationFn: () => {
      if (!file) throw new Error('Adjuntá el comprobante.')
      const items = Object.entries(selected).map(([obligationId, amount]) => {
        const item = pending.find((p) => p.id === obligationId)!
        return { studentUserId: item.child.studentUserId, enrollmentObligationId: obligationId, amount }
      })
      const form = new FormData()
      form.append('itemsJson', JSON.stringify(items))
      form.append('idempotencyKey', `family-${Date.now()}-${Math.random().toString(36).slice(2)}`)
      form.append('file', file)
      return apiService.postForm(`/api/educativa/family/${slug}/payments/grouped/transfer`, form)
    },
    onSuccess: async () => {
      setSelected({})
      setFile(null)
      setMessage('Transferencia enviada. Queda pendiente de aprobación administrativa.')
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['familia-operations', slug] }),
        ...children.map((c) => qc.invalidateQueries({ queryKey: ['familia-payments-obligations', slug, c.studentUserId] })),
      ])
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'No se pudo enviar la transferencia.'),
  })

  const payGroupedMercadoPago = useMutation({
    mutationFn: () => {
      const obligationIds = Object.keys(selected)
      const items = obligationIds.map((id) => pending.find((p) => p.id === id)!).filter(Boolean)
      if (items.some((item) => !item.child.canPay))
        throw new Error('No tenés permiso para pagar todas las obligaciones seleccionadas.')
      const currencies = Array.from(new Set(items.map((item) => item.currency)))
      if (currencies.length !== 1)
        throw new Error('No se pueden agrupar obligaciones de monedas distintas.')
      return apiService.post<{ checkout?: Record<string, unknown> }>(
        `/api/educativa/family/${slug}/obligations/grouped/mercadopago/checkout`,
        { obligationIds },
      )
    },
    onSuccess: (data) => {
      const checkout = data?.checkout ?? {}
      const url = (checkout.initPoint ?? checkout.sandboxInitPoint ?? checkout.url) as string | undefined
      if (url) window.location.href = url
      else setMessage('Checkout agrupado iniciado. Revisá el estado del pago.')
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'No se pudo iniciar Mercado Pago agrupado.'),
  })

  const payMercadoPago = useMutation({
    mutationFn: (item: { id: string; child: FamilyChild }) =>
      apiService.post(`/api/educativa/family/${slug}/children/${item.child.studentUserId}/obligations/${item.id}/mercadopago/checkout`),
    onSuccess: (data) => {
      const checkout = (data as { checkout?: Record<string, unknown> }).checkout ?? {}
      const url = (checkout.initPoint ?? checkout.sandboxInitPoint ?? checkout.url) as string | undefined
      if (url) window.location.href = url
      else setMessage('Checkout iniciado. Revisá el estado del pago.')
    },
    onError: () => setMessage('No se pudo iniciar Mercado Pago.'),
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={`/familia/${slug}`} className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-300">← Volver a mis alumnos</Link>
          <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">Cuotas y pagos familiares</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Pagá una o varias obligaciones de tus alumnos vinculados.</p>
        </div>
      </div>

      {message && <Card className="p-4 text-sm text-violet-700 dark:text-violet-300">{message}</Card>}

      {childrenQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : children.length === 0 ? <Card><EmptyState icon="👨‍👩‍👧" title="Sin alumnos" description="No hay alumnos vinculados." /></Card> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {children.map((child, index) => {
              const credit = creditQueries[index]?.data
              return (
                <Card key={child.studentUserId} className="p-4">
                  <p className="font-black text-slate-900 dark:text-white">{child.fullName}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Saldo a favor</p>
                  <p className="text-xl font-black text-emerald-700 dark:text-emerald-400">{credit ? money(credit.balance, credit.currency) : '—'}</p>
                  {!child.canPay && <Badge variant="warning">Sin permiso de pago</Badge>}
                </Card>
              )
            })}
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
              <div>
                <h2 className="font-black text-slate-900 dark:text-white">Obligaciones pendientes</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Podés pagar parcialmente modificando el importe.</p>
              </div>
              <span className="text-sm font-black text-slate-900 dark:text-white">Seleccionado: {money(selectedTotal)}</span>
            </div>

            {obligationQueries.some((q) => q.isLoading) ? <div className="flex justify-center p-8"><Spinner /></div> : pending.length === 0 ? <EmptyState icon="✅" title="Sin deudas" description="No hay obligaciones pendientes." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {pending.map((item) => {
                  const checked = item.id in selected
                  const amount = selected[item.id] ?? item.totalToPay
                  return (
                    <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!item.child.canPay}
                        onChange={(e) => setSelected((prev) => {
                          const next = { ...prev }
                          if (e.target.checked) next[item.id] = item.totalToPay
                          else delete next[item.id]
                          return next
                        })}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-800 dark:text-slate-100">{item.child.fullName} · {item.description}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.periodLabel ? `${item.periodLabel} · ` : ''}Vence {date(item.dueDateUtc)}
                          {item.discountAmount > 0 ? ` · descuento ${money(item.discountAmount, item.currency)}` : ''}
                          {item.moraAmount > 0 ? ` · mora ${money(item.moraAmount, item.currency)}` : ''}
                        </p>
                      </div>
                      <div className="text-right text-xs text-slate-500 dark:text-slate-400">
                        <p>Total {money(item.totalToPay, item.currency)}</p>
                        {item.originalAmount && item.originalAmount > item.amount && <p className="line-through">{money(item.originalAmount, item.currency)}</p>}
                      </div>
                      <Input
                        className="max-w-[120px]"
                        type="number"
                        disabled={!checked}
                        value={amount}
                        onChange={(e) => setSelected((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))}
                      />
                      <Button size="sm" variant="outline" disabled={!item.child.canPay} onClick={() => payMercadoPago.mutate(item)}>
                        Mercado Pago
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="border-t border-slate-200 p-4 dark:border-slate-800">
              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-xs text-slate-500 dark:text-slate-400" />
                <Button variant="outline" disabled={Object.keys(selected).length === 0} loading={payGroupedMercadoPago.isPending} onClick={() => payGroupedMercadoPago.mutate()}>
                  Pagar seleccionadas con Mercado Pago
                </Button>
                <Button variant="primary" disabled={Object.keys(selected).length === 0 || !file} loading={groupedTransfer.isPending} onClick={() => groupedTransfer.mutate()}>
                  Enviar transferencia agrupada
                </Button>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">Historial de operaciones</h2></div>
            {operationsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (operationsQuery.data?.items ?? []).length === 0 ? <EmptyState icon="🧾" title="Sin operaciones" description="No hay pagos registrados." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(operationsQuery.data?.items ?? []).map((op) => (
                  <div key={op.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{money(op.receivedAmount, op.currency)} · {op.paymentMethod}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{date(op.createdAtUtc)} · {op.students.join(', ')}</p>
                    </div>
                    {statusBadge(op.status)}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
