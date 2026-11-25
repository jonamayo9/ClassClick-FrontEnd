import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Badge } from '@/components/ui/badge'
import { paymentStatusLabel, paymentStatusVariant } from '@/lib/fitness'
import type { FitnessMercadoPagoStatus } from '@/types/fitness'

export function FitnessStudentMercadoPagoResultPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const [params] = useSearchParams()
  const attemptId = params.get('attempt') ?? ''

  const query = useQuery({
    queryKey: ['fitness-mp-result', slug, attemptId],
    queryFn: () => apiService.get<FitnessMercadoPagoStatus>(
      `/api/fitness/${slug}/student/payments/mercadopago/status/${attemptId}`,
    ),
    enabled: !!slug && !!attemptId,
    retry: false,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status && ['Pending', 'InReview'].includes(status) ? 2500 : false
    },
  })

  const status = query.data

  return (
    <div className="mx-auto w-full max-w-xl p-4 sm:p-6">
      <Card className="space-y-5 p-6 text-center">
        {!attemptId ? (
          <>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">No encontramos la operación</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Volvé a iniciar el pago desde Mis pagos.</p>
          </>
        ) : query.isLoading ? (
          <>
            <div className="flex justify-center"><Spinner /></div>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">Verificando pago</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Estamos consultando el estado real en Mercado Pago.</p>
          </>
        ) : query.isError || !status ? (
          <>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">No pudimos verificar el pago</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No vuelvas a pagar todavía. Podés reintentar la verificación en unos minutos.
            </p>
            <Button variant="outline" onClick={() => query.refetch()}>Reintentar</Button>
          </>
        ) : (
          <>
            <Badge variant={paymentStatusVariant(status.status)}>{paymentStatusLabel(status.status)}</Badge>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">{status.message}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Importe: {new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(status.amount)}
              {' · '}Saldo restante: {new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(status.outstandingAmount)}
            </p>
            {['Pending', 'InReview'].includes(status.status) && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Esta pantalla se actualiza automáticamente cuando Mercado Pago confirma la operación.
              </p>
            )}
          </>
        )}

        <div className="flex justify-center gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
          <Link to={`/fitness/${slug}/student/payments`}>
            <Button variant="outline">Volver a mis pagos</Button>
          </Link>
          {status && ['Pending', 'InReview'].includes(status.status) && (
            <Button onClick={() => query.refetch()}>Actualizar estado</Button>
          )}
        </div>
      </Card>
    </div>
  )
}
