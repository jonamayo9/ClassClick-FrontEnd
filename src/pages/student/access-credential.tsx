import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useQuery } from '@tanstack/react-query'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { apiService, getApiError } from '@/lib/api'
import { useAuth } from '@/stores/auth'

interface AccessQrToken {
  token: string
  expiresAtUtc: string
  seconds: number
}

function useCountdown(expiresAtUtc?: string) {
  const [remaining, setRemaining] = useState(0)

  useEffect(() => {
    if (!expiresAtUtc) {
      setRemaining(0)
      return
    }

    const update = () => {
      const seconds = Math.max(0, Math.floor((new Date(expiresAtUtc).getTime() - Date.now()) / 1000))
      setRemaining(seconds)
    }

    update()
    const interval = window.setInterval(update, 1000)
    return () => window.clearInterval(interval)
  }, [expiresAtUtc])

  return remaining
}

export default function StudentAccessCredentialPage() {
  const slug = useAuth((state) => state.activeCompanySlug ?? '')

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['student-access-qr', slug],
    queryFn: () => apiService.post<AccessQrToken>(`/api/student/${slug}/access/qr-token`, {}),
    enabled: !!slug,
    refetchInterval: 45000,
    refetchIntervalInBackground: true,
    retry: false,
  })

  const remaining = useCountdown(data?.expiresAtUtc)

  if (!slug) {
    return <Card><p className="text-sm text-slate-500">Seleccioná una empresa para ver tu credencial.</p></Card>
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-black sm:text-2xl">Mi credencial de acceso</h1>
            <p className="mt-1 text-sm text-slate-500">QR dinámico para presentar en recepción. Se renueva automáticamente y es de un solo uso.</p>
          </div>
          <Badge variant="success">Access</Badge>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8 text-slate-600" /></div>
      ) : error ? (
        <Card className="space-y-3 text-center">
          <h2 className="text-lg font-bold">Credencial no disponible</h2>
          <p className="text-sm text-slate-500">{getApiError(error) || 'El módulo Access no está habilitado para esta empresa.'}</p>
          <Button variant="outline" onClick={() => refetch()}>Reintentar</Button>
        </Card>
      ) : data ? (
        <Card className="space-y-5 text-center">
          <div className="mx-auto w-fit rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <QRCodeSVG value={data.token} size={260} level="M" includeMargin />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {remaining > 0 ? `Válido por ${remaining}s` : 'Generando nuevo código...'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isFetching ? 'Renovando credencial...' : `Se renueva automáticamente cada ${data.seconds}s. No compartas una captura: el código es de un solo uso.`}
            </p>
          </div>
          <Button variant="outline" onClick={() => refetch()} loading={isFetching}>Renovar ahora</Button>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="space-y-2">
          <Badge variant="info">QR</Badge>
          <h3 className="text-sm font-bold">Cualquier celular</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Funciona en Android e iPhone a través de la cámara del lector o de la recepción web.</p>
        </Card>
        <Card className="space-y-2">
          <Badge variant="violet">NFC</Badge>
          <h3 className="text-sm font-bold">Android HCE</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Si tenés la app Android complementaria, podés acercar tu celular al lector de recepción. Requiere Android compatible.</p>
        </Card>
        <Card className="space-y-2">
          <Badge variant="default">Física</Badge>
          <h3 className="text-sm font-bold">Tarjeta o llavero</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Para alumnos sin celular, la institución puede entregar una credencial NFC compatible.</p>
        </Card>
      </div>

      <p className="text-center text-[11px] text-slate-500">
        El backend valida empresa, alumno, vigencia, revocación y uso único. El QR no contiene datos personales.
      </p>
      
    </div>
  )
}
