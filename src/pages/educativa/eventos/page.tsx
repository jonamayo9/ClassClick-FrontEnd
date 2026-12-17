import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

interface EventRow {
  id: string
  title: string
  description?: string | null
  startsAtUtc: string
  endsAtUtc?: string | null
  location?: string | null
  capacity?: number | null
  requiresRegistration: boolean
  isPublished: boolean
  status: string
  registered: number
  waitlisted: number
}
interface EventDetail extends EventRow {
  registrations: Array<{ id: string; userName: string; status: string; registeredAtUtc: string; attendedAtUtc?: string | null }>
}

const fmt = (v?: string | null) => v ? new Date(v).toLocaleString('es-AR') : '—'

export function EducativaEventsAdminPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const [location, setLocation] = useState('')
  const [capacity, setCapacity] = useState('')
  const [requiresRegistration, setRequiresRegistration] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const eventsQuery = useQuery({
    queryKey: ['admin-events', slug, page],
    queryFn: () => apiService.get<{ total: number; items: EventRow[] }>(`/api/educativa/${slug}/events?page=${page}&pageSize=20&includeDrafts=true`),
    enabled: !!slug,
  })
  const detailQuery = useQuery({
    queryKey: ['admin-event', slug, selectedId],
    queryFn: () => apiService.get<EventDetail>(`/api/educativa/${slug}/events/${selectedId}`),
    enabled: !!slug && !!selectedId,
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-events', slug] })
  const create = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error('El título es obligatorio.')
      if (!startsAt) throw new Error('La fecha de inicio es obligatoria.')
      return apiService.post<{ id: string }>(`/api/educativa/${slug}/events`, {
        title,
        description: description || null,
        startsAtUtc: new Date(startsAt).toISOString(),
        endsAtUtc: endsAt ? new Date(endsAt).toISOString() : null,
        location: location || null,
        capacity: capacity ? Number(capacity) : null,
        requiresRegistration,
      })
    },
    onSuccess: async () => {
      setTitle(''); setDescription(''); setStartsAt(''); setEndsAt(''); setLocation(''); setCapacity('')
      setMessage('Evento creado como borrador.')
      await invalidate()
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'No se pudo crear el evento.'),
  })
  const publish = useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) => apiService.post(`/api/educativa/${slug}/events/${id}/publish?publish=${publish}`),
    onSuccess: async () => { await invalidate(); await qc.invalidateQueries({ queryKey: ['admin-event', slug, selectedId] }) },
  })
  const cancel = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/events/${id}/cancel`),
    onSuccess: async () => { await invalidate(); await qc.invalidateQueries({ queryKey: ['admin-event', slug, selectedId] }) },
  })
  const attendance = useMutation({
    mutationFn: ({ id, attended }: { id: string; attended: boolean }) => apiService.post(`/api/educativa/${slug}/events/registrations/${id}/attendance?attended=${attended}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-event', slug, selectedId] }),
  })

  const total = eventsQuery.data?.total ?? 0
  const items = eventsQuery.data?.items ?? []

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Eventos institucionales</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Actos, jornadas y charlas con inscripción y cupo. No generan cobros.</p>
      </div>
      {message && <Card className="p-4 text-sm text-violet-700 dark:text-violet-300">{message}</Card>}

      <Card className="p-4">
        <h2 className="font-black text-slate-900 dark:text-white">Nuevo evento</h2>
        <div className="mt-3 grid gap-2 md:grid-cols-3">
          <Input placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
          <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          <Input placeholder="Lugar" value={location} onChange={(e) => setLocation(e.target.value)} />
          <Input type="number" placeholder="Cupo (opcional)" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={requiresRegistration} onChange={(e) => setRequiresRegistration(e.target.checked)} /> Requiere inscripción
          </label>
          <Input placeholder="Descripción" value={description} onChange={(e) => setDescription(e.target.value)} className="md:col-span-2" />
          <Button size="sm" variant="primary" loading={create.isPending} onClick={() => create.mutate()}>Crear evento</Button>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Card className="overflow-hidden">
          {eventsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : items.length === 0 ? <EmptyState icon="🎉" title="Sin eventos" description="Creá el primer evento institucional." /> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((e) => (
                <button key={e.id} onClick={() => setSelectedId(e.id)} className={`w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 ${selectedId === e.id ? 'bg-violet-50 dark:bg-violet-950/30' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-800 dark:text-slate-100">{e.title}</p>
                    <Badge variant={e.status === 'Cancelled' ? 'danger' : e.isPublished ? 'success' : 'warning'}>{e.status === 'Cancelled' ? 'Cancelado' : e.isPublished ? 'Publicado' : 'Borrador'}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{fmt(e.startsAtUtc)}{e.location ? ` · ${e.location}` : ''}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{e.registered} inscriptos{e.capacity ? ` / ${e.capacity}` : ''}{e.waitlisted > 0 ? ` · ${e.waitlisted} en espera` : ''}</p>
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between border-t border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>{total} eventos</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Anterior</Button>
              <span className="self-center">Página {page}</span>
              <Button size="sm" variant="outline" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Siguiente</Button>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden">
          {!selectedId ? <EmptyState icon="🎉" title="Elegí un evento" description="Seleccioná un evento para ver inscriptos." /> : detailQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : !detailQuery.data ? <EmptyState icon="🎉" title="Sin datos" description="No se pudo cargar el evento." /> : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
                <div>
                  <h2 className="font-black text-slate-900 dark:text-white">{detailQuery.data.title}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{fmt(detailQuery.data.startsAtUtc)} · {detailQuery.data.location ?? 'Sin lugar'}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => publish.mutate({ id: detailQuery.data!.id, publish: !detailQuery.data!.isPublished })}>
                    {detailQuery.data.isPublished ? 'Despublicar' : 'Publicar'}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => cancel.mutate(detailQuery.data!.id)}>Cancelar evento</Button>
                </div>
              </div>
              {detailQuery.data.registrations.length === 0 ? <EmptyState icon="👥" title="Sin inscriptos" description="Todavía no hay inscripciones." /> : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {detailQuery.data.registrations.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">{r.userName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{r.status} · {fmt(r.registeredAtUtc)}</p>
                      </div>
                      <Button size="sm" variant={r.attendedAtUtc ? 'outline' : 'primary'} onClick={() => attendance.mutate({ id: r.id, attended: !r.attendedAtUtc })}>
                        {r.attendedAtUtc ? 'Quitar asistencia' : 'Marcar asistencia'}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
