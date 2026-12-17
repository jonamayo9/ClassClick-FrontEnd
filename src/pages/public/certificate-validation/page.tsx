import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'

interface Validation {
  valid: boolean
  revoked: boolean
  certificateNumber?: string | null
  certificateType?: string | null
  institution?: string | null
  studentName?: string | null
  training?: string | null
  issuedAtUtc?: string | null
  revokedAtUtc?: string | null
}

export function CertificateValidationPage() {
  const { code } = useParams<{ code: string }>()
  const query = useQuery({
    queryKey: ['certificate-validation', code],
    queryFn: () => apiService.get<Validation>(`/api/public/educativa/certificates/validate/${code}`),
    enabled: !!code,
    retry: false,
  })

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
      <Card className="w-full max-w-lg p-6">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Validación de certificado</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">ClassClick Educativa</p>
        {query.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : query.isError || !query.data ? (
          <div className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
            Certificado no encontrado o código inválido.
          </div>
        ) : (
          <div className="mt-6 space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <Badge variant={query.data.valid ? 'success' : 'danger'}>
                {query.data.valid ? 'Certificado válido' : query.data.revoked ? 'Certificado revocado' : 'No válido'}
              </Badge>
              {query.data.certificateNumber && <span className="text-xs text-slate-500 dark:text-slate-400">N.º {query.data.certificateNumber}</span>}
            </div>
            <p><span className="font-bold">Institución:</span> {query.data.institution ?? '—'}</p>
            <p><span className="font-bold">Alumno:</span> {query.data.studentName ?? '—'}</p>
            <p><span className="font-bold">Formación:</span> {query.data.training ?? '—'}</p>
            <p><span className="font-bold">Tipo:</span> {query.data.certificateType ?? '—'}</p>
            <p><span className="font-bold">Emitido:</span> {query.data.issuedAtUtc ? new Date(query.data.issuedAtUtc).toLocaleDateString('es-AR') : '—'}</p>
            {query.data.revoked && <p className="text-rose-600">Revocado el {query.data.revokedAtUtc ? new Date(query.data.revokedAtUtc).toLocaleDateString('es-AR') : '—'}</p>}
          </div>
        )}
      </Card>
    </div>
  )
}
