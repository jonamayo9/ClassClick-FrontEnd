import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { ToastProvider, useToast } from '@/components/ui/toast'

interface VideoRoom { id: string; name: string; status: string; maxParticipants: number; recordingsEnabled: boolean; createdAtUtc: string }
interface VideoRecording { id: string; roomId: string; status: string; durationSeconds?: number | null; sizeBytes?: number | null; createdAtUtc: string; readyAtUtc?: string | null }

function VideollamadasInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const toast = useToast()
  const [name, setName] = useState('')
  const [maxParticipants, setMaxParticipants] = useState('25')
  const [recordings, setRecordings] = useState(false)
  const [saving, setSaving] = useState(false)
  const [playing, setPlaying] = useState<VideoRecording | null>(null)
  const [playbackUrl, setPlaybackUrl] = useState('')
  const [playbackError, setPlaybackError] = useState<string | null>(null)

  const roomsQuery = useQuery({
    queryKey: ['video-rooms', slug],
    queryFn: () => apiService.get<VideoRoom[]>(`/api/educativa/${slug}/video/rooms`),
    enabled: !!slug,
    retry: false,
  })
  const recordingsQuery = useQuery({
    queryKey: ['video-recordings', slug],
    queryFn: () => apiService.get<VideoRecording[]>(`/api/educativa/${slug}/video/recordings`),
    enabled: !!slug,
    retry: false,
  })
  // El módulo VIDEO puede estar no contratado/deshabilitado para la institución (402).
  const videoDisabled = [roomsQuery.error, recordingsQuery.error].some(
    (err) => (err as { response?: { status?: number } })?.response?.status === 402,
  )

  async function createRoom() {
    if (!name.trim()) return
    setSaving(true)
    try {
      await apiService.post(`/api/educativa/${slug}/video/rooms`, {
        name, maxParticipants: Number(maxParticipants) || 25, recordingsEnabled: recordings,
        idempotencyKey: crypto.randomUUID(),
      })
      setName('')
      await qc.invalidateQueries({ queryKey: ['video-rooms', slug] })
      toast('Sala creada.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo crear la sala.', 'error') }
    finally { setSaving(false) }
  }

  async function addParticipant(roomId: string) {
    const userId = window.prompt('ID del usuario a autorizar')
    if (!userId) return
    try {
      await apiService.post(`/api/educativa/${slug}/video/rooms/${roomId}/participants`, { userId })
      toast('Participante autorizado.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo autorizar.', 'error') }
  }

  async function startRecording(roomId: string) {
    try {
      await apiService.post(`/api/educativa/${slug}/video/rooms/${roomId}/recordings`, {})
      toast('Grabación iniciada.', 'success')
      await qc.invalidateQueries({ queryKey: ['video-recordings', slug] })
    } catch (err) { toast(getApiError(err) || 'No se pudo iniciar la grabación.', 'error') }
  }

  async function playRecording(rec: VideoRecording) {    setPlaying(rec)
    setPlaybackUrl('')
    setPlaybackError(null)
    try {
      const r = await apiService.get<{ url: string }>(`/api/educativa/${slug}/video/recordings/${rec.id}/playback`)
      setPlaybackUrl(r.url)
    } catch (err) {
      setPlaybackError(getApiError(err) || 'No se pudo obtener la grabación.')
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Videollamadas</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Salas propias de ClassClick y enlaces externos.</p>
      </div>

      {videoDisabled && (
        <Card className="p-4">
          <h2 className="font-black">Video no habilitado</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            El módulo de videollamadas no está contratado o está deshabilitado para esta institución.
            Un administrador puede habilitarlo desde SuperAdmin → Configuración de video.
          </p>
        </Card>
      )}

      <Card className="p-4">
        <h2 className="font-black">Nueva sala</h2>
        <div className="mt-3 grid gap-2 md:grid-cols-[1fr_140px_auto_auto]">
          <Input placeholder="Nombre de la clase" value={name} onChange={(e) => setName(e.target.value)} />
          <Input type="number" min={1} value={maxParticipants} onChange={(e) => setMaxParticipants(e.target.value)} />
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={recordings} onChange={(e) => setRecordings(e.target.checked)} /> Grabar
          </label>
          <Button loading={saving} onClick={createRoom}>Crear sala</Button>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {roomsQuery.isLoading ? <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">Cargando...</div> : (roomsQuery.data ?? []).length === 0 ? <EmptyState title="Sin salas" description="Creá la primera videollamada." /> : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(roomsQuery.data ?? []).map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div>
                  <p className="font-bold">{r.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{new Date(r.createdAtUtc).toLocaleString('es-AR')} · máximo {r.maxParticipants} · {r.recordingsEnabled ? 'grabación habilitada' : 'sin grabación'}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={r.status === 'Live' ? 'success' : r.status === 'Ended' ? 'default' : 'info'}>{r.status}</Badge>
                  <Button size="sm" variant="outline" onClick={() => addParticipant(r.id)}>Autorizar participante</Button>
                  <Button size="sm" variant="outline" onClick={() => startRecording(r.id)}>Grabar</Button>
                  <Link to={`/educativa/${slug}/video/${r.id}`}><Button size="sm">Ingresar</Button></Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="font-black">Grabaciones</h2>
        {(recordingsQuery.data ?? []).length === 0 ? <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Sin grabaciones disponibles.</p> : (
          <div className="mt-2 divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {(recordingsQuery.data ?? []).map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <p className="font-semibold">{new Date(r.createdAtUtc).toLocaleString('es-AR')}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{r.status} · {r.durationSeconds ?? 0}s · {Math.round(((r.sizeBytes ?? 0) / (1024 ** 2)) * 10) / 10} MB</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => playRecording(r)}>Reproducir</Button>
              </div>
            ))}
          </div>
        )}
        {playbackError && <p className="mt-2 text-xs text-rose-700">{playbackError}</p>}
        {playing && playbackUrl && (
          <video key={playbackUrl} controls playsInline className="mt-3 w-full rounded-lg bg-black" src={playbackUrl}
            onError={() => setPlaybackError('No se pudo reproducir la grabación.')} />
        )}
      </Card>
    </div>
  )
}

export default function VideollamadasPage() {
  return <ToastProvider><VideollamadasInner /></ToastProvider>
}
