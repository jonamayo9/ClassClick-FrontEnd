import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { MemberRemoteCombobox } from '../components/member-combobox'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { usePermission } from '@/hooks/usePermission'
import { FieldLabel, FormError, dateTime, shortDate } from '../components/finance-ui'
import type {
  NatatoriosAccessCredential,
  NatatoriosAccessCredentialType,
  NatatoriosIssueCredentialResponse,
  NatatoriosMemberLookup,
} from '@/types/natatorios'
import { Copy, KeyRound, Plus, ShieldOff } from 'lucide-react'

const TYPE_LABELS: Record<NatatoriosAccessCredentialType, string> = {
  Qr: 'QR',
  Nfc: 'NFC',
}

export function NatatoriosCredentialsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const canManage = usePermission('natatorios-credentials')

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [issueOpen, setIssueOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<NatatoriosMemberLookup | null>(null)
  const [issueType, setIssueType] = useState<NatatoriosAccessCredentialType>('Qr')
  const [issueLabel, setIssueLabel] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [issueError, setIssueError] = useState('')
  const [issuing, setIssuing] = useState(false)
  const [issued, setIssued] = useState<NatatoriosIssueCredentialResponse | null>(null)

  const [revokeTarget, setRevokeTarget] = useState<NatatoriosAccessCredential | null>(null)
  const [revokeReason, setRevokeReason] = useState('')
  const [revoking, setRevoking] = useState(false)

  const listQuery = useQuery({
    queryKey: ['natatorios-credentials', slug, search, typeFilter, statusFilter, page, pageSize],
    queryFn: () =>
      natatoriosApi.credentials.list(slug, {
        search: search || undefined,
        type: (typeFilter || undefined) as NatatoriosAccessCredentialType | undefined,
        isActive: statusFilter || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const credentials = listQuery.data?.items ?? []

  function openIssue() {
    setIssueOpen(true)
    setSelectedMember(null)
    setIssueType('Qr')
    setIssueLabel('')
    setExpiresAt('')
    setIssueError('')
    setIssued(null)
  }

  async function issue() {
    if (!selectedMember) {
      setIssueError('Seleccioná un socio.')
      return
    }

    setIssuing(true)
    setIssueError('')
    try {
      const response = await natatoriosApi.credentials.issue(slug, {
        memberId: selectedMember.id,
        type: issueType,
        label: issueLabel.trim() || undefined,
        expiresAtUtc: expiresAt ? new Date(`${expiresAt}T23:59:59`).toISOString() : null,
      })
      setIssued(response)
      await listQuery.refetch()
    } catch (error) {
      setIssueError(getApiError(error) || 'No se pudo emitir la credencial.')
    } finally {
      setIssuing(false)
    }
  }

  async function revoke() {
    if (!revokeTarget) return
    setRevoking(true)
    try {
      await natatoriosApi.credentials.revoke(slug, revokeTarget.id, revokeReason.trim() || undefined)
      toast('Credencial revocada.')
      setRevokeTarget(null)
      setRevokeReason('')
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo revocar la credencial.', 'error')
    } finally {
      setRevoking(false)
    }
  }

  async function copyToken() {
    if (!issued) return
    try {
      await navigator.clipboard.writeText(issued.token)
      toast('Token copiado.')
    } catch {
      toast('No se pudo copiar el token.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Credenciales de acceso"
        description="Emisión de credenciales QR/NFC. El token se muestra una sola vez y se guarda hasheado."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openIssue} disabled={!canManage}>
            <Plus className="h-4 w-4" /> Emitir credencial
          </Button>
        }
      />

      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <FieldLabel>Buscar</FieldLabel>
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Socio o DNI..." />
          </div>
          <div>
            <FieldLabel>Tipo</FieldLabel>
            <Select value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1) }}>
              <option value="">Todos</option>
              <option value="Qr">QR</option>
              <option value="Nfc">NFC</option>
            </Select>
          </div>
          <div>
            <FieldLabel>Estado</FieldLabel>
            <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
              <option value="">Todos</option>
              <option value="true">Activas</option>
              <option value="false">Inactivas</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {listQuery.isError ? (
          <NatatoriosQueryError error={listQuery.error} fallback="No se pudieron cargar las credenciales." onRetry={() => void listQuery.refetch()} />
        ) : listQuery.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : credentials.length === 0 ? (
          <EmptyState icon={<KeyRound className="h-10 w-10 text-slate-400" />} title="Sin credenciales" description="Emití una credencial QR o NFC para un socio." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-sm">
                <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Socio</th>
                    <th className="px-4 py-3">Credencial</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Emitida</th>
                    <th className="px-4 py-3">Último uso</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {credentials.map((credential) => (
                    <tr key={credential.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{credential.memberFullName}</p>
                        <p className="text-[11px] text-slate-400">DNI {credential.memberDni}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{credential.label}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{TYPE_LABELS[credential.type]}</td>
                      <td className="px-4 py-3">
                        <Badge variant={credential.isActive ? 'success' : 'danger'}>{credential.isActive ? 'Activa' : 'Revocada'}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{shortDate(credential.issuedAtUtc)}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{credential.lastUsedAtUtc ? dateTime(credential.lastUsedAtUtc) : '-'}</td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" disabled={!canManage || !credential.isActive} onClick={() => { setRevokeTarget(credential); setRevokeReason('') }}>
                          <ShieldOff className="h-4 w-4" /> Revocar
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3">
              <Pagination
                page={page}
                pageSize={pageSize}
                totalCount={listQuery.data?.totalCount ?? 0}
                onPageChange={setPage}
                pageSizeOptions={[10, 20, 50, 100]}
                onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
                showPageNumbers
                loading={listQuery.isFetching}
              />
            </div>
          </>
        )}
      </Card>

      <Modal open={issueOpen} onClose={() => { if (!issuing) setIssueOpen(false) }} title="Emitir credencial" description="El token se muestra una única vez después de emitirla.">
        {issued ? (
          <div className="space-y-4 p-5 sm:p-6">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
              <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">Credencial emitida</p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                Guardá o imprimí este token ahora. No volverá a mostrarse.
              </p>
              <div className="mt-3 rounded-lg bg-white p-3 font-mono text-xs break-all text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                {issued.token}
              </div>
              <Button variant="outline" size="sm" className="mt-3" onClick={copyToken}>
                <Copy className="h-4 w-4" /> Copiar token
              </Button>
            </div>
            <div className="flex justify-end">
              <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={() => setIssueOpen(false)}>Listo</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-3 p-5 sm:p-6">
              {issueError && <FormError message={issueError} />}
              <div>
                <FieldLabel>Socio *</FieldLabel>
                <MemberRemoteCombobox
                  slug={slug}
                  value={selectedMember?.id ?? ''}
                  selectedMember={selectedMember}
                  onSelect={(member) => setSelectedMember(member ?? null)}
                  placeholder="Buscar socio por nombre o DNI..."
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel>Tipo</FieldLabel>
                  <Select value={issueType} onChange={(event) => setIssueType(event.target.value as NatatoriosAccessCredentialType)}>
                    <option value="Qr">QR</option>
                    <option value="Nfc">NFC</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel>Vence el</FieldLabel>
                  <Input type="date" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
                </div>
              </div>
              <div>
                <FieldLabel>Etiqueta</FieldLabel>
                <Input value={issueLabel} onChange={(event) => setIssueLabel(event.target.value)} placeholder="Ej: Pulsera principal" />
              </div>
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setIssueOpen(false)} disabled={issuing}>Cancelar</Button>
              <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={issuing} onClick={issue}>Emitir</Button>
            </div>
          </>
        )}
      </Modal>

      <Modal open={!!revokeTarget} onClose={() => setRevokeTarget(null)} title="Revocar credencial" description={revokeTarget ? `${revokeTarget.memberFullName} · ${revokeTarget.label}` : undefined}>
        <div className="space-y-3 p-5 sm:p-6">
          <div>
            <FieldLabel>Motivo</FieldLabel>
            <Input value={revokeReason} onChange={(event) => setRevokeReason(event.target.value)} placeholder="Motivo de la revocación..." />
          </div>
          <p className="text-xs text-slate-500">La credencial dejará de permitir accesos inmediatamente.</p>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setRevokeTarget(null)} disabled={revoking}>Cancelar</Button>
          <Button variant="danger" loading={revoking} onClick={revoke}>Revocar</Button>
        </div>
      </Modal>
    </div>
  )
}
