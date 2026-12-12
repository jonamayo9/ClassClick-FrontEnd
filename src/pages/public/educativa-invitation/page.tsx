import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function EducativaInvitationAcceptPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const [params] = useSearchParams()
  const slug = companySlug ?? ''
  const token = params.get('token') ?? ''
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const accept = useMutation({
    mutationFn: () => apiService.post<{ message: string }>(`/api/public/educativa/${slug}/invitations/accept`, {
      token,
      password,
      firstName,
      lastName,
    }),
    onSuccess: (data) => {
      setMessage(data.message)
      setError(null)
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'No se pudo aceptar la invitación.'),
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <Card className="w-full max-w-md p-6">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Aceptar invitación</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Completá tus datos para activar el acceso a la institución.
        </p>

        {!token && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">El enlace no incluye un token válido.</p>}
        {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
        {message ? (
          <div className="mt-4 space-y-4">
            <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">{message}</p>
            <Link className="text-sm font-bold text-violet-600 hover:underline dark:text-violet-400" to="/login">Ir a iniciar sesión</Link>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Nombre
              <Input className="mt-1" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </label>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Apellido
              <Input className="mt-1" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </label>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Contraseña
              <Input className="mt-1" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" />
            </label>
            <Button className="w-full" disabled={!token || password.length < 8 || accept.isPending} loading={accept.isPending} onClick={() => accept.mutate()}>
              Aceptar invitación
            </Button>
          </div>
        )}
      </Card>
    </div>
  )
}
