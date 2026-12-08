import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldCheck, UserCog } from 'lucide-react'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Button } from '@/components/ui/button'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import type { RemoteOptionPage } from '@/components/ui/remote-combobox'
import { Spinner } from '@/components/ui/spinner'

interface GeneralAdminState {
  companyId: string
  companySlug: string
  companyName: string
  userId?: string | null
  userCompanyId?: string | null
  fullName?: string | null
  email?: string | null
}

interface GeneralAdminCandidate {
  userId: string
  fullName: string
  email: string
  isGeneralAdmin: boolean
}

interface NatatoriosGeneralAdminPanelProps {
  companySlug: string
}

function toCandidatePage(result: {
  items: GeneralAdminCandidate[]
  page: number
  totalPages: number
}): RemoteOptionPage {
  return {
    page: result.page,
    totalPages: result.totalPages,
    items: result.items.map((candidate) => ({
      value: candidate.userId,
      label: candidate.fullName,
      description: candidate.email,
      data: candidate,
    })),
  }
}

/**
 * Asignación del administrador general persistente de Natatorios.
 * Es una operación exclusiva de SuperAdmin: el backend valida el rol.
 */
export function NatatoriosGeneralAdminPanel({
  companySlug,
}: NatatoriosGeneralAdminPanelProps) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [selectedUserId, setSelectedUserId] = useState('')
  const [selectedAdmin, setSelectedAdmin] = useState<GeneralAdminCandidate | null>(null)
  const [reason, setReason] = useState('')
  const [confirming, setConfirming] = useState<'assign' | 'revoke' | null>(null)

  const stateQuery = useQuery({
    queryKey: ['natatorios-general-admin', companySlug],
    queryFn: () =>
      apiService.get<GeneralAdminState>(`/api/superadmin/natatorios/${companySlug}/general-admin`),
    retry: false,
  })

  const current = stateQuery.data

  const assignMutation = useMutation({
    mutationFn: (userId: string) =>
      apiService.put(`/api/superadmin/natatorios/${companySlug}/general-admin`, {
        userId,
        reason: reason.trim() || undefined,
      }),
    onSuccess: async () => {
      toast('Administrador general actualizado.')
      setSelectedUserId('')
      setSelectedAdmin(null)
      setReason('')
      await queryClient.invalidateQueries({ queryKey: ['natatorios-general-admin', companySlug] })
      await queryClient.invalidateQueries({ queryKey: ['natatorios-general-admin-pending'] })
      await queryClient.invalidateQueries({ queryKey: ['superadmin-admins'] })
    },
    onError: (error) => toast(getApiError(error) || 'No se pudo asignar el administrador general.', 'error'),
  })

  const revokeMutation = useMutation({
    mutationFn: () =>
      apiService.del(
        `/api/superadmin/natatorios/${companySlug}/general-admin${
          reason.trim() ? `?reason=${encodeURIComponent(reason.trim())}` : ''
        }`,
      ),
    onSuccess: async () => {
      toast('Administrador general revocado.')
      setSelectedUserId('')
      setSelectedAdmin(null)
      setReason('')
      await queryClient.invalidateQueries({ queryKey: ['natatorios-general-admin', companySlug] })
      await queryClient.invalidateQueries({ queryKey: ['natatorios-general-admin-pending'] })
      await queryClient.invalidateQueries({ queryKey: ['superadmin-admins'] })
    },
    onError: (error) => toast(getApiError(error) || 'No se pudo revocar el administrador general.', 'error'),
  })

  const busy = assignMutation.isPending || revokeMutation.isPending
  const selectedOption = selectedAdmin
    ? {
        value: selectedAdmin.userId,
        label: selectedAdmin.fullName,
        description: selectedAdmin.email,
        data: selectedAdmin,
      }
    : null

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-start gap-2">
        <div className="mt-0.5 rounded-lg bg-[#3478FF]/10 p-1.5 text-[#3478FF] dark:text-[#7DA9FF]">
          <UserCog className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-slate-900 dark:text-white">Administrador general</p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Acceso completo persistente a Natatorios. Sólo un SuperAdmin puede asignarlo, transferirlo o revocarlo.
          </p>
        </div>
      </div>

      {stateQuery.isLoading ? (
        <div className="mt-3 flex justify-center py-2"><Spinner /></div>
      ) : stateQuery.isError ? (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          No se pudo leer el estado del administrador general.
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => void stateQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      ) : (
        <div className="mt-3 space-y-2.5">
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#0D1A2E]">
            {current?.userId ? (
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">{current.fullName}</p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{current.email}</p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-700 dark:text-amber-300">Sin administrador general asignado.</p>
            )}
          </div>

          <RemoteCombobox
            value={selectedUserId}
            onValueChange={(value) => {
              setSelectedUserId(value)
              if (!value) setSelectedAdmin(null)
            }}
            selectedOption={selectedOption}
            onSelectOption={(option) => {
              const candidate = option?.data as GeneralAdminCandidate | undefined
              setSelectedUserId(candidate?.userId ?? '')
              setSelectedAdmin(candidate ?? null)
            }}
            remoteKey={`natatorios-general-admin-candidates:${companySlug}`}
            fetchPage={async (search, page) => {
              const result = await apiService.get<{
                items: GeneralAdminCandidate[]
                page: number
                totalPages: number
              }>(
                `/api/superadmin/natatorios/${companySlug}/general-admin/candidates?search=${encodeURIComponent(
                  search,
                )}&page=${page}&pageSize=20`,
              )
              return toCandidatePage(result)
            }}
            placeholder="Buscar administrador..."
            searchPlaceholder="Nombre o email..."
            disabled={busy}
          />

          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Motivo (opcional)"
            maxLength={300}
            disabled={busy}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#3478FF] dark:border-white/10 dark:bg-[#0D1A2E] dark:text-slate-100"
          />

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              className="bg-[#3478FF] text-white hover:bg-[#2563EB]"
              loading={assignMutation.isPending}
              disabled={!selectedUserId || busy || selectedUserId === current?.userId}
              onClick={() => setConfirming('assign')}
            >
              {current?.userId ? 'Transferir' : 'Asignar'}
            </Button>
            {current?.userId && (
              <Button
                size="sm"
                variant="outline"
                loading={revokeMutation.isPending}
                disabled={busy}
                onClick={() => setConfirming('revoke')}
              >
                Revocar
              </Button>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        title={confirming === 'revoke' ? 'Revocar administrador general' : 'Transferir administrador general'}
        message={
          confirming === 'revoke'
            ? `¿Revocar a ${current?.fullName ?? 'el administrador actual'}? La institución quedará sin administrador general hasta que asignes otro.`
            : `¿Asignar a ${selectedAdmin?.fullName ?? 'este administrador'} como administrador general?${
                current?.userId ? ` Se revocará la condición de ${current.fullName ?? 'el administrador actual'}.` : ''
              }`
        }
        confirmText={confirming === 'revoke' ? 'Revocar' : 'Transferir'}
        variant="danger"
        loading={busy}
        onConfirm={() => {
          if (confirming === 'revoke') revokeMutation.mutate()
          else if (selectedUserId) assignMutation.mutate(selectedUserId)
          setConfirming(null)
        }}
      />
    </div>
  )
}
