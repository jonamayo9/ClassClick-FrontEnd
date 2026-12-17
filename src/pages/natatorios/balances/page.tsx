import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/ui/modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { remoteLookups } from '../remote-lookups'
import { NatatoriosPageHeader } from '../components/page-header'
import { FieldLabel, FormError, NatatoriosKpiCard, creditTypeLabel, dateTime, money } from '../components/finance-ui'
import type { NatatoriosMemberCreditLookup } from '@/types/natatorios'
import { ArrowDownLeft, ArrowUpRight, History, Undo2, WalletCards } from 'lucide-react'
import { usePermission } from '@/hooks/usePermission'

type BalanceAction = 'credit' | 'apply' | 'refund'

export function NatatoriosBalancesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const canManageCredits = usePermission('natatorios-credits')
  const [selectedMember, setSelectedMember] = useState<NatatoriosMemberCreditLookup | null>(null)
  const [action, setAction] = useState<BalanceAction | null>(null)
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [selectedCharges, setSelectedCharges] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [operationKey, setOperationKey] = useState('')

  const balanceQuery = useQuery({
    queryKey: ['natatorios-balance', slug, selectedMember?.id, page, pageSize],
    queryFn: () => natatoriosApi.balances.get(slug, selectedMember!.id, { page, pageSize }),
    enabled: !!slug && !!selectedMember,
    retry: false,
  })

  const availabilityQuery = useQuery({
    queryKey: ['natatorios-balance-charges', slug, selectedMember?.id],
    queryFn: () => natatoriosApi.balances.availability(slug, selectedMember!.id),
    enabled: !!slug && !!selectedMember && action === 'apply',
    retry: false,
  })

  const balance = balanceQuery.data
  const pendingCharges = availabilityQuery.data?.charges ?? []

  function openAction(next: BalanceAction) {
    if (!canManageCredits) {
      toast('No tenés permiso para administrar créditos.', 'error')
      return
    }

    setAction(next)
    setOperationKey(crypto.randomUUID())
    setAmount(next === 'apply' ? '' : '')
    setReason('')
    setSelectedCharges([])
    setFormError('')
  }

  async function submit() {
    if (!canManageCredits) {
      setFormError('No tenés permiso para administrar créditos.')
      return
    }
    if (!selectedMember) return
    const numeric = Number(amount)
    setBusy(true)
    setFormError('')
    try {
      if (action === 'credit') {
        if (!Number.isFinite(numeric) || numeric <= 0) throw new Error('Ingresá un importe mayor a cero.')
        await natatoriosApi.balances.register(slug, selectedMember.id, numeric, reason.trim() || undefined, operationKey || undefined)
        toast('Crédito registrado.')
      } else if (action === 'apply') {
        if (selectedCharges.length === 0) throw new Error('Seleccioná al menos una cuota.')
        await natatoriosApi.balances.apply(
          slug,
          selectedMember.id,
          selectedCharges,
          Number.isFinite(numeric) && numeric > 0 ? numeric : undefined,
          reason.trim() || undefined,
          operationKey || undefined,
        )
        toast('Saldo a favor aplicado.')
      } else if (action === 'refund') {
        if (!Number.isFinite(numeric) || numeric <= 0) throw new Error('Ingresá un importe mayor a cero.')
        await natatoriosApi.balances.refund(slug, selectedMember.id, numeric, reason.trim() || undefined, operationKey || undefined)
        toast('Devolución de saldo registrada.')
      }
      setAction(null)
      await balanceQuery.refetch()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : getApiError(error) || 'No se pudo completar la operación.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Saldos a favor"
        description="Créditos por socio, aplicaciones a cuotas y devoluciones administrativas."
      />

      <Card className="p-4 sm:p-5">
        <FieldLabel>Buscar socio</FieldLabel>
        <RemoteCombobox
          value={selectedMember?.id ?? ''}
          onValueChange={(value) => {
            if (!value) {
              setSelectedMember(null)
              setAction(null)
            }
          }}
          onSelectOption={(option) => {
            const member = option?.data as NatatoriosMemberCreditLookup | undefined
            if (!member || member.status !== 'Active') return
            setSelectedMember(member)
            setAction(null)
            setPage(1)
          }}
          selectedOption={
            selectedMember
              ? {
                  value: selectedMember.id,
                  label: selectedMember.fullName,
                  description: `DNI ${selectedMember.dni}`,
                  data: selectedMember,
                }
              : null
          }
          remoteKey={`credit-members:${slug}`}
          fetchPage={(search, page) => remoteLookups.creditMembers(slug, search, page)}
          placeholder="Buscar por nombre o DNI..."
          searchPlaceholder="Nombre, DNI, email..."
        />
      </Card>

      {!selectedMember ? (
        <Card>
          <EmptyState icon={<WalletCards className="h-10 w-10 text-slate-400" />} title="Seleccioná un socio" description="Buscá un socio para consultar su saldo a favor y movimientos." />
        </Card>
      ) : balanceQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : balanceQuery.isError ? (
        <Card className="p-6 text-center">
          <p className="text-sm font-medium text-red-600 dark:text-red-400">
            {getApiError(balanceQuery.error) || 'No se pudo cargar el saldo del socio.'}
          </p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void balanceQuery.refetch()}>Reintentar</Button>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
            <NatatoriosKpiCard icon={<WalletCards className="h-5 w-5" />} value={money(balance?.availableAmount ?? 0)} label="Saldo disponible" tone="green" />
            <NatatoriosKpiCard icon={<ArrowDownLeft className="h-5 w-5" />} value={balance?.totalTransactions ?? 0} label="Créditos" tone="blue" />
            <NatatoriosKpiCard icon={<ArrowUpRight className="h-5 w-5" />} value={balance?.transactions.filter((item) => item.transactionType === 'AppliedToCharge').length ?? 0} label="Aplicaciones" tone="violet" />
            <NatatoriosKpiCard icon={<Undo2 className="h-5 w-5" />} value={balance?.transactions.filter((item) => item.transactionType === 'Refund').length ?? 0} label="Devoluciones" tone="amber" />
          </div>

          <div className="flex flex-wrap gap-2">
            {canManageCredits ? (
              <>
                <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" size="sm" onClick={() => openAction('credit')}><ArrowDownLeft className="h-4 w-4" /> Registrar crédito</Button>
                <Button variant="outline" size="sm" onClick={() => openAction('apply')} disabled={!balance?.availableAmount}><ArrowUpRight className="h-4 w-4" /> Aplicar saldo</Button>
                <Button variant="outline" size="sm" onClick={() => openAction('refund')} disabled={!balance?.availableAmount}><Undo2 className="h-4 w-4" /> Devolver saldo</Button>
              </>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">Sólo lectura: no tenés permiso para administrar créditos.</p>
            )}
          </div>

          <Card className="p-0">
            <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <History className="h-4 w-4 text-slate-400" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Movimientos de {balance?.memberFullName}</h3>
            </div>
            {!balance || balance.transactions.length === 0 ? (
              <p className="p-6 text-sm text-slate-400">Sin movimientos de saldo a favor.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {balance.transactions.map((transaction) => (
                  <div key={transaction.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{creditTypeLabel[transaction.transactionType]}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{transaction.reason || 'Sin motivo'} · {dateTime(transaction.createdAtUtc)}</p>
                      {transaction.createdByUserName && <p className="text-[11px] text-slate-400">{transaction.createdByUserName}</p>}
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${transaction.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{transaction.amount >= 0 ? '+' : ''}{money(transaction.amount)}</p>
                      <p className="text-[11px] text-slate-400">Saldo: {money(transaction.balanceAfter)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Pagination
              page={page}
              pageSize={pageSize}
              totalCount={balance?.totalTransactions ?? 0}
              onPageChange={setPage}
              pageSizeOptions={[10, 20, 50, 100]}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
              showPageNumbers
              loading={balanceQuery.isFetching}
            />
          </Card>
        </>
      )}

      <Modal
        open={!!action}
        onClose={() => setAction(null)}
        title={action === 'credit' ? 'Registrar crédito' : action === 'apply' ? 'Aplicar saldo a favor' : 'Devolver saldo a favor'}
        description={selectedMember?.fullName}
        footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="outline" onClick={() => setAction(null)} disabled={busy}>Cancelar</Button><Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={busy} onClick={submit}>Confirmar</Button></div>}
      >
        <div className="space-y-3 p-5 sm:p-6">
          {formError && <FormError message={formError} />}
          {action !== 'apply' && (
            <div><FieldLabel required>Importe</FieldLabel><Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
          )}
          {action === 'apply' && (
            <>
              <div><FieldLabel>Importe a aplicar (opcional)</FieldLabel><Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Todo el saldo disponible" /></div>
              <div>
                <FieldLabel required>Cuotas</FieldLabel>
                {availabilityQuery.isLoading ? <div className="flex justify-center py-6"><Spinner /></div> : availabilityQuery.isError ? (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {getApiError(availabilityQuery.error) || 'No se pudieron cargar las cuotas pendientes.'}
                  </p>
                ) : pendingCharges.length === 0 ? <p className="text-sm text-slate-400">Sin cuotas pendientes.</p> : (
                  <div className="max-h-56 space-y-2 overflow-y-auto">
                    {pendingCharges.map((charge) => {
                      const selected = selectedCharges.includes(charge.id)
                      return (
                        <button key={charge.id} type="button" onClick={() => setSelectedCharges((current) => current.includes(charge.id) ? current.filter((id) => id !== charge.id) : [...current, charge.id])} className={`w-full rounded-xl border p-3 text-left text-sm ${selected ? 'border-[#3478FF] bg-blue-50 dark:bg-blue-950/30' : 'border-slate-200 dark:border-slate-800'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span>{charge.periodMonth}/{charge.periodYear} · {charge.planName}</span>
                            <Badge variant={selected ? 'success' : 'info'}>{money(charge.outstandingAmount)}</Badge>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </>
          )}
          <div><FieldLabel>Motivo</FieldLabel><Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Saldo disponible: {money(balance?.availableAmount ?? 0)}. Las operaciones quedan auditadas.</p>
        </div>
      </Modal>
    </div>
  )
}
