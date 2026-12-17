import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { DatePicker } from '@/components/ui/date-picker'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { usePermission } from '@/hooks/usePermission'
import { FieldLabel, dateTime, memberStatusLabel } from '../components/finance-ui'
import type {
  NatatoriosAccessLog,
  NatatoriosAccessMethod,
  NatatoriosAccessResult,
  NatatoriosAccessValidation,
  NatatoriosMemberLookup,
} from '@/types/natatorios'
import { KeyRound, ScanLine, Search, ShieldCheck, ShieldX, TicketCheck, UserCheck } from 'lucide-react'

const RESULT_LABELS: Record<NatatoriosAccessResult, string> = {
  Allowed: 'Permitido',
  Denied: 'Denegado',
}

const METHOD_LABELS: Record<NatatoriosAccessMethod, string> = {
  Qr: 'QR',
  Nfc: 'NFC',
  Manual: 'Manual',
}

function accessDeviceId(): string {
  const key = 'classclick-natatorios-access-device'
  const existing = window.localStorage.getItem(key)
  if (existing) return existing
  const generated = crypto.randomUUID()
  window.localStorage.setItem(key, generated)
  return generated
}

export function NatatoriosAccessPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const canValidate = usePermission('natatorios-access-validate')
  const canCredentials = usePermission('natatorios-credentials')

  const [mode, setMode] = useState<'scan' | 'manual'>('scan')
  const [token, setToken] = useState('')
  const [method, setMethod] = useState<NatatoriosAccessMethod>('Qr')
  const [memberSearch, setMemberSearch] = useState('')
  const [selectedMember, setSelectedMember] = useState<NatatoriosMemberLookup | null>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<NatatoriosAccessValidation | null>(null)

  const [search, setSearch] = useState('')
  const [resultFilter, setResultFilter] = useState('')
  const [methodFilter, setMethodFilter] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const logsQuery = useQuery({
    queryKey: ['natatorios-access-logs', slug, search, resultFilter, methodFilter, from, to, page, pageSize],
    queryFn: () =>
      natatoriosApi.access.logs(slug, {
        search: search || undefined,
        result: resultFilter || undefined,
        method: methodFilter || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const memberLookupQuery = useQuery({
    queryKey: ['natatorios-access-member-lookup', slug, memberSearch],
    queryFn: () => natatoriosApi.members.lookup(slug, { query: memberSearch.trim(), pageSize: 8 }),
    enabled: !!slug && mode === 'manual' && memberSearch.trim().length >= 2,
    staleTime: 30_000,
    retry: false,
  })

  async function validate() {
    if (mode === 'scan' && !token.trim()) {
      toast('Escaneá el QR del carnet o leé el NFC.', 'error')
      return
    }

    if (mode === 'manual' && !selectedMember) {
      toast('Seleccioná un socio para registrar el ingreso manual.', 'error')
      return
    }

    setBusy(true)
    try {
      const response = await natatoriosApi.access.validate(slug, mode === 'manual'
        ? {
            memberId: selectedMember!.id,
            method: 'Manual',
            deviceId: accessDeviceId(),
            clientScanId: `manual-${crypto.randomUUID()}`,
          }
        : {
            token: token.trim(),
            method,
            deviceId: accessDeviceId(),
            clientScanId: `web-${crypto.randomUUID()}`,
          })
      setResult(response)
      if (mode === 'scan') setToken('')
      await logsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo validar el acceso.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Control de acceso"
        description="Validación del carnet QR/NFC y registro de ingresos al natatorio."
        actions={
          canCredentials ? (
            <Link to={`/natatorios/${slug}/credentials`}>
              <Button variant="outline" className="h-10"><KeyRound className="h-4 w-4" /> Métodos</Button>
            </Link>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <ScanLine className="h-5 w-5 text-cyan-500" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Registrar acceso</h3>
          </div>
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('scan')}
              className={`rounded-lg px-3 py-2 text-xs font-bold transition ${mode === 'scan' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500'}`}
            >
              Carnet QR/NFC
            </button>
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`rounded-lg px-3 py-2 text-xs font-bold transition ${mode === 'manual' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500'}`}
            >
              Ingreso manual
            </button>
          </div>
          <div className="space-y-3">
            {mode === 'scan' ? (
              <>
                <div>
                  <FieldLabel>QR o NFC del carnet</FieldLabel>
                  <Input
                    value={token}
                    onChange={(event) => setToken(event.target.value)}
                    placeholder="Escanear el QR del carnet..."
                    autoFocus
                    onKeyDown={(event) => { if (event.key === 'Enter') void validate() }}
                  />
                </div>
                <div>
                  <FieldLabel>Método</FieldLabel>
                  <Select value={method} onChange={(event) => setMethod(event.target.value as NatatoriosAccessMethod)}>
                    <option value="Qr">QR</option>
                    <option value="Nfc">NFC</option>
                  </Select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <FieldLabel>Buscar socio</FieldLabel>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={memberSearch}
                      onChange={(event) => {
                        setMemberSearch(event.target.value)
                        setSelectedMember(null)
                      }}
                      placeholder="Nombre, apellido o DNI..."
                      className="pl-9"
                      autoFocus
                    />
                  </div>
                </div>
                {selectedMember ? (
                  <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 p-3 dark:border-cyan-900/60 dark:bg-cyan-950/20">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{selectedMember.fullName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">DNI {selectedMember.dni} · {memberStatusLabel[selectedMember.status]}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedMember(null)}
                        className="text-[11px] font-semibold text-slate-500 underline"
                      >
                        Cambiar
                      </button>
                    </div>
                  </div>
                ) : memberSearch.trim().length >= 2 ? (
                  <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700">
                    {memberLookupQuery.isLoading ? (
                      <div className="flex justify-center p-4"><Spinner /></div>
                    ) : memberLookupQuery.isError ? (
                      <p className="p-3 text-xs text-rose-500">No se pudo buscar socios.</p>
                    ) : (memberLookupQuery.data?.items ?? []).length === 0 ? (
                      <p className="p-3 text-xs text-slate-400">Sin resultados.</p>
                    ) : (
                      (memberLookupQuery.data?.items ?? []).map((member) => (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => setSelectedMember(member)}
                          className="flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 text-left last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{member.fullName}</span>
                            <span className="block text-[11px] text-slate-400">DNI {member.dni}</span>
                          </span>
                          <Badge variant={member.status === 'Active' ? 'success' : 'warning'}>{memberStatusLabel[member.status]}</Badge>
                        </button>
                      ))
                    )}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-400 dark:border-slate-700">
                    Buscá por nombre, apellido, DNI o número de credencial. El ingreso manual usa las mismas validaciones que el escaneo.
                  </p>
                )}
              </>
            )}
            <Button
              className="w-full bg-[#3478FF] text-white hover:bg-[#2563EB]"
              loading={busy}
              disabled={!canValidate || (mode === 'manual' && !selectedMember)}
              onClick={validate}
            >
              {mode === 'manual' ? <UserCheck className="h-4 w-4" /> : <TicketCheck className="h-4 w-4" />}
              {mode === 'manual' ? 'Registrar ingreso manual' : 'Validar ingreso'}
            </Button>
          </div>
        </Card>

        <Card className={`p-4 sm:p-5 ${result ? (result.allowed ? 'border-emerald-200 dark:border-emerald-900' : 'border-rose-200 dark:border-rose-900') : ''}`}>
          {!result ? (
            <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center">
              <ScanLine className="h-10 w-10 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-sm font-semibold text-slate-500">Esperando el carnet o un socio</p>
              <p className="text-xs text-slate-400">El resultado de la validación aparecerá acá.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${result.allowed ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400' : 'bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400'}`}>
                  {result.allowed ? <ShieldCheck className="h-6 w-6" /> : <ShieldX className="h-6 w-6" />}
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{result.allowed ? 'Acceso permitido' : 'Acceso denegado'}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{result.message}</p>
                </div>
              </div>
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-slate-800 dark:text-slate-100">{result.memberFullName || 'Credencial sin socio'}</p>
                {result.memberDni && <p className="text-xs text-slate-500 dark:text-slate-400">DNI {result.memberDni}</p>}
                {result.activityName && <p className="text-xs text-slate-500 dark:text-slate-400">{result.activityName}{result.scheduleLabel ? ` · ${result.scheduleLabel}` : ''}</p>}
                {result.hasDebtWarning && <p className="text-xs font-medium text-amber-600">{result.debtWarning}</p>}
                <p className="text-[11px] text-slate-400">{dateTime(result.occurredAtUtc)}</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <FieldLabel>Buscar</FieldLabel>
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Socio o DNI..." />
          </div>
          <div>
            <FieldLabel>Resultado</FieldLabel>
            <Select value={resultFilter} onChange={(event) => { setResultFilter(event.target.value); setPage(1) }}>
              <option value="">Todos</option>
              <option value="Allowed">Permitidos</option>
              <option value="Denied">Denegados</option>
            </Select>
          </div>
          <div>
            <FieldLabel>Método</FieldLabel>
            <Select value={methodFilter} onChange={(event) => { setMethodFilter(event.target.value); setPage(1) }}>
              <option value="">Todos</option>
              <option value="Qr">QR</option>
              <option value="Nfc">NFC</option>
              <option value="Manual">Manual</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <FieldLabel>Desde</FieldLabel>
              <DatePicker value={from} onChange={(value) => { setFrom(value); setPage(1) }} />
            </div>
            <div>
              <FieldLabel>Hasta</FieldLabel>
              <DatePicker value={to} onChange={(value) => { setTo(value); setPage(1) }} />
            </div>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {logsQuery.isError ? (
          <NatatoriosQueryError error={logsQuery.error} fallback="No se pudieron cargar los accesos." onRetry={() => void logsQuery.refetch()} />
        ) : logsQuery.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : (logsQuery.data?.items.length ?? 0) === 0 ? (
          <EmptyState icon={<ScanLine className="h-10 w-10 text-slate-400" />} title="Sin accesos registrados" description="Los intentos de acceso aparecerán en este historial." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Socio</th>
                    <th className="px-4 py-3">Resultado</th>
                    <th className="px-4 py-3">Motivo</th>
                    <th className="px-4 py-3">Método</th>
                    <th className="px-4 py-3">Actividad</th>
                    <th className="px-4 py-3">Fecha y hora</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(logsQuery.data?.items ?? []).map((log: NatatoriosAccessLog) => (
                    <tr key={log.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{log.memberFullName || 'Credencial inválida'}</p>
                        {log.memberDni && <p className="text-[11px] text-slate-400">DNI {log.memberDni}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={log.result === 'Allowed' ? 'success' : 'danger'}>{RESULT_LABELS[log.result]}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{log.reason || log.reasonCode}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{METHOD_LABELS[log.method]}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{log.activityName || '-'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{dateTime(log.occurredAtUtc)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3">
              <Pagination
                page={page}
                pageSize={pageSize}
                totalCount={logsQuery.data?.totalCount ?? 0}
                onPageChange={setPage}
                pageSizeOptions={[10, 20, 50, 100]}
                onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
                showPageNumbers
                loading={logsQuery.isFetching}
              />
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
