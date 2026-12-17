import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { useToast } from '@/components/ui/toast'
import { usePermission } from '@/hooks/usePermission'
import { NatatoriosPageHeader } from '../components/page-header'
import { FieldLabel, FormError, dateTime } from '../components/finance-ui'
import type { NatatoriosAttendanceMethod, NatatoriosAttendanceMethodListItem } from '@/types/natatorios'
import { CreditCard, ExternalLink, ShieldOff } from 'lucide-react'

const METHOD_LABEL: Record<NatatoriosAttendanceMethod, string> = {
  Qr: 'QR',
  Nfc: 'NFC',
  Manual: 'Manual',
  Disabled: 'Deshabilitado',
}

const METHOD_BADGE: Record<NatatoriosAttendanceMethod, string> = {
  Qr: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300',
  Nfc: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  Manual: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  Disabled: 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
}

export function NatatoriosCredentialsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const queryClient = useQueryClient()
  const canManage = usePermission('natatorios-credentials')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [methodFilter, setMethodFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [revokeTarget, setRevokeTarget] = useState<NatatoriosAttendanceMethodListItem | null>(null)
  const [revokeReason, setRevokeReason] = useState('')

  const listQuery = useQuery({
    queryKey: ['natatorios-attendance-methods', slug, search, statusFilter, methodFilter, page, pageSize],
    queryFn: () => natatoriosApi.credentials.methods(slug, {
      search: search || undefined,
      status: statusFilter || undefined,
      method: methodFilter || undefined,
      page,
      pageSize,
    }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const revokeMutation = useMutation({
    mutationFn: () => natatoriosApi.credentials.revoke(slug, revokeTarget!.credentialId!, revokeReason.trim() || 'Revocación administrativa'),
    onSuccess: async () => {
      toast('Credencial revocada. El socio conserva su método configurado.')
      setRevokeTarget(null)
      setRevokeReason('')
      await queryClient.invalidateQueries({ queryKey: ['natatorios-attendance-methods', slug] })
    },
    onError: (error) => toast(getApiError(error) || 'No se pudo revocar la credencial.', 'error'),
  })

  const items = listQuery.data?.items ?? []

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Métodos de asistencia"
        description="El método se configura en la ficha del socio. Acá ves el estado, la credencial y podés revocarla."
      />

      <Card className="border-cyan-200 bg-cyan-50/70 p-4 text-sm text-cyan-900 dark:border-cyan-900/50 dark:bg-cyan-950/20 dark:text-cyan-100">
        <p className="font-semibold">Configuración institucional</p>
        <p className="mt-1 text-xs leading-relaxed">
          SuperAdmin define qué métodos puede usar la institución: QR, NFC o ingreso manual. El administrador
          institucional solo puede elegir entre los métodos habilitados. El QR del carnet se renueva y no se
          guarda como token.
        </p>
      </Card>

      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <FieldLabel>Buscar</FieldLabel>
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Socio o DNI..." />
          </div>
          <div>
            <FieldLabel>Método</FieldLabel>
            <Select value={methodFilter} onChange={(event) => { setMethodFilter(event.target.value); setPage(1) }}>
              <option value="">Todos</option>
              <option value="Qr">QR</option>
              <option value="Nfc">NFC</option>
              <option value="Manual">Manual</option>
              <option value="Disabled">Deshabilitado</option>
            </Select>
          </div>
          <div>
            <FieldLabel>Estado del socio</FieldLabel>
            <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
              <option value="">Todos</option>
              <option value="Active">Activo</option>
              <option value="Inactive">Inactivo</option>
              <option value="Suspended">Suspendido</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {listQuery.isError ? (
          <div className="p-5 text-sm text-rose-600">{getApiError(listQuery.error) || 'No se pudieron cargar los métodos.'}</div>
        ) : listQuery.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="h-10 w-10 text-slate-400" />}
            title="Sin socios para mostrar"
            description="Probá con otro filtro o abrí la ficha de un socio para configurar su método."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Socio</th>
                    <th className="px-4 py-3">Método</th>
                    <th className="px-4 py-3">Credencial</th>
                    <th className="px-4 py-3">Emitida</th>
                    <th className="px-4 py-3">Último uso</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item) => (
                    <tr key={item.memberId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{item.fullName}</p>
                        <p className="text-[11px] text-slate-400">DNI {item.dni}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={METHOD_BADGE[item.attendanceMethod]}>{METHOD_LABEL[item.attendanceMethod]}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {item.hasActiveCredential ? (
                          <span>{item.credentialType === 'Nfc' ? 'NFC activa' : 'QR activo'}</span>
                        ) : item.attendanceMethod === 'Qr' ? (
                          <span className="text-amber-600 dark:text-amber-300">Sin QR activo</span>
                        ) : (
                          <span>No requiere</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{item.issuedAtUtc ? dateTime(item.issuedAtUtc) : '-'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{item.lastUsedAtUtc ? dateTime(item.lastUsedAtUtc) : '-'}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <Link to={`/natatorios/${slug}/members/${item.memberId}`}>
                            <Button variant="ghost" size="sm">
                              <ExternalLink className="h-4 w-4" /> Ficha
                            </Button>
                          </Link>
                          {canManage && item.credentialId && (
                            <Button variant="ghost" size="sm" onClick={() => { setRevokeTarget(item); setRevokeReason('') }}>
                              <ShieldOff className="h-4 w-4" /> Revocar
                            </Button>
                          )}
                        </div>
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

      <Modal
        open={!!revokeTarget}
        onClose={() => setRevokeTarget(null)}
        title="Revocar credencial"
        description={revokeTarget ? `${revokeTarget.fullName} · ${METHOD_LABEL[revokeTarget.attendanceMethod]}` : undefined}
      >
        <div className="space-y-3 p-5 sm:p-6">
          <FormError message={revokeMutation.isError ? (getApiError(revokeMutation.error) || 'No se pudo revocar.') : ''} />
          <div>
            <FieldLabel>Motivo</FieldLabel>
            <Input value={revokeReason} onChange={(event) => setRevokeReason(event.target.value)} placeholder="Pérdida, reemplazo, seguridad..." />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            La credencial deja de permitir accesos. El método configurado no cambia; si el socio sigue con QR,
            administración puede volver a generarlo guardando el método en su ficha.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setRevokeTarget(null)} disabled={revokeMutation.isPending}>Cancelar</Button>
          <Button variant="danger" loading={revokeMutation.isPending} onClick={() => revokeMutation.mutate()}>Revocar</Button>
        </div>
      </Modal>
    </div>
  )
}
