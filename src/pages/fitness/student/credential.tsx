import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { QRCodeSVG } from 'qrcode.react'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { useQrToken } from '@/hooks/useQrToken'
import { useAuth } from '@/stores/auth'
import type { FitnessStudentHome } from '@/types/fitness'

export function FitnessStudentCredentialPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const user = useAuth((state) => state.user)
  const { token, secondsRemaining, isLoading, isRefreshing, error, refresh } = useQrToken()

  const homeQuery = useQuery({
    queryKey: ['fitness-student-credential', slug],
    queryFn: () => apiService.get<FitnessStudentHome>(`/api/fitness/${slug}/student/home`),
    enabled: !!slug,
  })

  const home = homeQuery.data
  const name = home?.fullName || user?.name || 'Socio'

  return (
    <div className="mx-auto w-full max-w-[760px] space-y-5 p-4 sm:p-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-violet-500">ClassClick Fitness</p>
        <h1 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">Mi credencial</h1>
        <p className="text-sm text-slate-500">
          Presentá este QR en recepción para registrar tu ingreso.
        </p>
      </div>

      <Card className="space-y-4 text-center">
        <div className="flex flex-wrap items-center justify-between gap-2 text-left">
          <div>
            <p className="text-lg font-black text-slate-900 dark:text-white">{name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {home?.memberNumber ? `Socio ${home.memberNumber}` : 'Socio'} · {home?.companyName ?? ''}
            </p>
          </div>
          <Badge variant="success">Credencial digital</Badge>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center gap-2 py-10">
            <Spinner className="h-8 w-8" />
            <p className="text-xs text-slate-400">Generando código seguro...</p>
          </div>
        ) : error && !token ? (
          <div className="space-y-3 py-8">
            <p className="text-sm text-slate-500">{error}</p>
            <Button variant="outline" onClick={() => refresh()}>Reintentar</Button>
          </div>
        ) : token ? (
          <>
            <div className="mx-auto w-fit rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <QRCodeSVG value={token} size={260} level="M" includeMargin />
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {secondsRemaining > 0 ? `Válido por ${secondsRemaining}s` : 'Renovando código...'}
            </p>
            <p className="text-xs text-slate-400">
              {isRefreshing
                ? 'Actualizando credencial...'
                : 'El código se renueva automáticamente y es de un solo uso.'}
            </p>
            <Button variant="outline" onClick={() => refresh()} loading={isRefreshing}>
              Renovar ahora
            </Button>
          </>
        ) : null}
      </Card>

      <Card className="space-y-2">
        <Badge variant="info">QR</Badge>
        <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Identificación segura</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          El backend valida institución, socio, membresía y vigencia al escanear la credencial.
          No se registra asistencia sin la validación del servidor.
        </p>
        <p className="text-xs text-slate-400">
          NFC: Fitness reutiliza las credenciales existentes cuando la institución tiene el
          módulo Access habilitado. Esta pantalla usa el QR digital.
        </p>
      </Card>
    </div>
  )
}
