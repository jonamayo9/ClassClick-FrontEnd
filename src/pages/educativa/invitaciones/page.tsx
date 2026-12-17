import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

interface Invitation {
  id: string
  email: string
  role: string
  studentUserId?: string | null
  expiresAtUtc: string
  usedAtUtc?: string | null
  revokedAtUtc?: string | null
  status: string
  createdAtUtc: string
}

interface CreatedInvitation {
  id: string
  email: string
  role: string
  expiresAtUtc: string
  token: string
  note?: string
}

const roleLabel: Record<string, string> = {
  Student: 'Alumno',
  Guardian: 'Responsable',
  Docente: 'Docente',
  Admin: 'Administrador',
}

const statusVariant = (status: string) => {
  if (status === 'Pending') return 'warning' as const
  if (status === 'Used') return 'success' as const
  if (status === 'Revoked') return 'danger' as const
  return 'default' as const
}

const date = (value?: string | null) => value ? new Date(value).toLocaleString('es-AR') : '—'

export function EducativaInvitationsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('Student')
  const [studentUserId, setStudentUserId] = useState('')
  const [token, setToken] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['educativa-invitations', slug],
    queryFn: () => apiService.get<Invitation[]>(`/api/educativa/${slug}/invitations`),
    enabled: !!slug,
    retry: false,
  })

  const create = useMutation({
    mutationFn: () => apiService.post<CreatedInvitation>(`/api/educativa/${slug}/invitations`, {
      email,
      role,
      studentUserId: studentUserId.trim() || null,
    }),
    onSuccess: async (data) => {
      setToken(data.token)
      setMessage(`Invitación creada para ${data.email}.`)
      setError(null)
      setEmail('')
      await qc.invalidateQueries({ queryKey: ['educativa-invitations', slug] })
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'No se pudo crear la invitación.'),
  })

  const resend = useMutation({
    mutationFn: (id: string) => apiService.post<CreatedInvitation>(`/api/educativa/${slug}/invitations/${id}/resend`),
    onSuccess: async (data) => {
      setToken(data.token)
      setMessage('Se revocó la invitación anterior y se generó una nueva.')
      setError(null)
      await qc.invalidateQueries({ queryKey: ['educativa-invitations', slug] })
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'No se pudo reenviar.'),
  })

  const revoke = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/invitations/${id}/revoke`),
    onSuccess: async () => {
      setMessage('Invitación revocada.')
      setError(null)
      await qc.invalidateQueries({ queryKey: ['educativa-invitations', slug] })
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'No se pudo revocar.'),
  })

  const rows = query.data ?? []

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Invitaciones</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Alta de alumnos, responsables, docentes y administradores con token de uso único.
        </p>
      </div>

      {error && <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</Card>}
      {message && <Card className="border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">{message}</Card>}
      {token && (
        <Card className="border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
          <p className="text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">Token de prueba — visible una sola vez</p>
          <p className="mt-1 break-all font-mono text-sm text-amber-900 dark:text-amber-200">{token}</p>
          <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
            En producción este token no debe mostrarse: se envía por correo.
          </p>
          <Button size="sm" variant="ghost" className="mt-2" onClick={() => setToken(null)}>Ocultar</Button>
        </Card>
      )}

      <Card className="p-4">
        <h2 className="font-black text-slate-800 dark:text-white">Nueva invitación</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Correo
            <Input className="mt-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="persona@correo.com" />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Rol
            <select className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="Student">Alumno</option>
              <option value="Guardian">Responsable</option>
              <option value="Docente">Docente</option>
              <option value="Admin">Administrador</option>
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Alumno vinculado (opcional, para responsables)
            <Input className="mt-1" value={studentUserId} onChange={(e) => setStudentUserId(e.target.value)} placeholder="GUID del alumno" />
          </label>
        </div>
        <Button className="mt-3" disabled={!email.trim() || create.isPending} loading={create.isPending} onClick={() => create.mutate()}>
          Crear invitación
        </Button>
      </Card>

      <Card className="overflow-hidden">
        {query.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : rows.length === 0 ? (
          <EmptyState title="Sin invitaciones" description="Creá la primera invitación para esta institución." />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((inv) => (
              <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-100">{inv.email}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {roleLabel[inv.role] ?? inv.role} · vence {date(inv.expiresAtUtc)} · creada {date(inv.createdAtUtc)}
                  </p>
                  {inv.studentUserId && <p className="text-[10px] text-slate-500 dark:text-slate-400">Alumno: {inv.studentUserId}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={statusVariant(inv.status)}>{inv.status}</Badge>
                  {inv.status !== 'Used' && (
                    <Button size="sm" variant="ghost" loading={resend.isPending} onClick={() => resend.mutate(inv.id)}>Reenviar</Button>
                  )}
                  {inv.status === 'Pending' && (
                    <Button size="sm" variant="danger" loading={revoke.isPending} onClick={() => revoke.mutate(inv.id)}>Revocar</Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
