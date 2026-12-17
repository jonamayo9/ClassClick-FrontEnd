import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Room, RoomEvent, Track, VideoPresets, type RemoteParticipant } from 'livekit-client'
import { apiService, getApiError } from '@/lib/api'
import { useAuth } from '@/stores/auth'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

interface JoinResponse {
  roomId: string
  token: string
  wsUrl: string
  expiresAtUtc: string
  participantId: string
  isModerator: boolean
}
interface AuthorizeResponse { authorized: boolean; canPublish: boolean }
interface ChatMessage { from: string; text: string; at: string }
interface RemoteInfo { sid: string; identity: string; name: string; video?: Track; audio?: Track; raised?: boolean }

type RoomStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'waiting'
  | 'denied'
  | 'removed'
  | 'room_closed'
  | 'module_disabled'
  | 'unavailable'
  | 'error'
  | 'ended'

interface ApiErrorInfo {
  status: number | null
  code: string | null
  message: string
}

function getErrorInfo(err: unknown): ApiErrorInfo {
  const candidate = err as { response?: { status?: number; data?: unknown }; status?: number; message?: string }
  const status = typeof candidate?.response?.status === 'number'
    ? candidate.response.status
    : typeof candidate?.status === 'number'
      ? candidate.status
      : null
  const data = candidate?.response?.data
  const record = data && typeof data === 'object' ? data as Record<string, unknown> : null
  const rawCode = record?.code ?? record?.error
  const code = typeof rawCode === 'string' ? rawCode.toLowerCase() : null
  const dataMessage = typeof record?.message === 'string'
    ? record.message
    : typeof record?.title === 'string'
      ? record.title
      : typeof data === 'string'
        ? data
        : null
  const message = dataMessage || getApiError(err) || (err instanceof Error && err.message ? err.message : 'No se pudo ingresar a la sala.')
  return { status, code, message }
}

const STATUS_LABEL: Record<RoomStatus, string> = {
  connecting: 'Conectando',
  connected: 'Conectada',
  reconnecting: 'Reconectando',
  waiting: 'Esperando autorización',
  denied: 'Sin autorización',
  removed: 'Acceso revocado',
  room_closed: 'Sala cerrada',
  module_disabled: 'Video no habilitado',
  unavailable: 'Sin confirmación del servidor',
  error: 'No se pudo ingresar',
  ended: 'Finalizada',
}

const STATUS_DESCRIPTION: Record<RoomStatus, string> = {
  connecting: 'Conectando con la sala...',
  connected: 'Conectado.',
  reconnecting: 'Reconectando con la sala...',
  waiting: 'Esperando autorización del servidor: sin audio ni video.',
  denied: 'No tenés autorización para ingresar a esta sala. Necesitás una invitación vigente de la institución.',
  removed: 'Un docente o moderador finalizó tu participación en esta sala.',
  room_closed: 'La sala está cerrada o la sesión finalizó.',
  module_disabled: 'El servicio de video no está habilitado para esta institución.',
  unavailable: 'Seguís en la sala sin audio ni video porque no pudimos confirmar la autorización con el servidor.',
  error: 'No se pudo ingresar a la sala.',
  ended: 'La sesión finalizó.',
}

function TrackView({ track, muted }: { track?: Track; muted?: boolean }) {
  const ref = useRef<HTMLVideoElement | null>(null)
  useEffect(() => {
    if (!ref.current || !track) return
    track.attach(ref.current)
    return () => { track.detach(ref.current!) }
  }, [track])
  return <video ref={ref} autoPlay playsInline muted={muted} className="h-full w-full rounded-xl bg-black object-cover" />
}

export function EducativaVideoRoomPage() {
  const { companySlug, roomId } = useParams<{ companySlug: string; roomId: string }>()
  const authSlug = useAuth((s) => s.activeCompanySlug) ?? ''
  const slug = companySlug ?? authSlug
  const navigate = useNavigate()
  const roomRef = useRef<Room | null>(null)
  const micEnabledRef = useRef(true)
  const camEnabledRef = useRef(true)
  const [status, setStatus] = useState<RoomStatus>('connecting')
  const [error, setError] = useState<string | null>(null)
  const [isModerator, setIsModerator] = useState(false)
  const [localVideo, setLocalVideo] = useState<Track | undefined>()
  const [micEnabled, setMicEnabled] = useState(true)
  const [camEnabled, setCamEnabled] = useState(true)
  const [screenEnabled, setScreenEnabled] = useState(false)
  const [remotes, setRemotes] = useState<RemoteInfo[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [chat, setChat] = useState('')
  const [handRaised, setHandRaised] = useState(false)

  useEffect(() => {
    let cancelled = false

    // Fase 2 ADR-001: el token de sala nace sin media (canSubscribe/canPublish/
    // canPublishData=false). Después de conectar hay que pedir la autorización; si el
    // backend está caído o rechaza, el participante queda conectado sin audio ni video.
    // La pantalla también se usa en los portales Docente y Alumno, donde la Company se
    // resuelve desde la sesión activa en lugar del slug de la ruta.
    function applyAccessError(err: unknown, scope: 'join' | 'authorize') {
      const info = getErrorInfo(err)
      if (info.status === 402) {
        setStatus('module_disabled')
        setError(info.message || STATUS_DESCRIPTION.module_disabled)
        return
      }
      if (info.status === 403) {
        const removed = info.code === 'removed' || /removed|expulsad|revocad.*acceso|eliminad.*sala/i.test(info.message)
        if (removed) {
          setStatus('removed')
          setError('Un docente o moderador finalizó tu participación en esta sala.')
          return
        }
        setStatus('denied')
        setError(scope === 'authorize'
          ? 'No tenés autorización para recibir ni enviar audio y video en esta sala. Tu acceso puede haber sido revocado.'
          : 'No tenés autorización para ingresar a esta sala. Necesitás una invitación vigente de la institución.')
        return
      }
      if (info.status === 409) {
        if (info.code === 'room_full') {
          setStatus('error')
          setError(info.message || 'La sala alcanzó el máximo de participantes.')
        } else {
          setStatus('room_closed')
          setError('La sala está cerrada o la sesión finalizó.')
        }
        return
      }
      if (info.status === 404) {
        setStatus('error')
        setError(info.message || 'La sala no existe o no está disponible.')
        return
      }
      if (scope === 'authorize') {
        setStatus('unavailable')
        setError(`No pudimos confirmar la autorización con el servidor (${info.message}). Seguís en la sala sin audio ni video.`)
        return
      }
      setStatus('error')
      setError(info.message || 'No se pudo ingresar a la sala.')
    }

    // La respuesta del backend se aplica en LiveKit; el cliente recibe el permiso por
    // evento. Se espera ese cambio (máx. 2 s) para no publicar con permisos viejos.
    async function waitForPublishPermission(room: Room): Promise<boolean> {
      const started = Date.now()
      while (Date.now() - started < 2000) {
        if (room.localParticipant.permissions?.canPublish) return true
        await new Promise((resolve) => setTimeout(resolve, 40))
      }
      return false
    }

    async function publishLocalMedia(room: Room) {
      await waitForPublishPermission(room)
      await room.localParticipant.setMicrophoneEnabled(micEnabledRef.current)
      await room.localParticipant.setCameraEnabled(camEnabledRef.current)
      setLocalVideo(room.localParticipant.getTrackPublication(Track.Source.Camera)?.track)
    }

    async function authorizeAndPublish(room: Room) {
      try {
        const result = await apiService.post<AuthorizeResponse>(
          `/api/educativa/${slug}/video/rooms/${roomId}/authorize`, {})
        if (cancelled) return
        if (result.authorized !== true) {
          setStatus('waiting')
          setError('Esperando autorización del servidor: sin audio ni video. Volvé a intentar más tarde.')
          return
        }
        await publishLocalMedia(room)
        if (cancelled) return
        setError(null)
        setStatus('connected')
      } catch (err) {
        if (!cancelled) applyAccessError(err, 'authorize')
      }
    }

    async function connect() {
      if (!slug || !roomId) {
        setStatus('error')
        setError('No se pudo determinar la institución o la sala de la clase virtual.')
        return
      }
      try {
        setStatus('connecting')
        setError(null)
        const join = await apiService.post<JoinResponse>(`/api/educativa/${slug}/video/rooms/${roomId}/join-token`, {})
        if (cancelled) return
        setIsModerator(join.isModerator)

        // Optimización de recursos: dynacast suspende capas no vistas, adaptiveStream
        // baja la calidad de suscripción según el tamaño real del video en pantalla.
        // Los alumnos publican 360p con simulcast; docentes 720p. El audio usa
        // cancelación de eco y supresión de ruido para no consumir ancho de banda en silencio.
        const isModeratorUser = join.isModerator
        const room = new Room({
          adaptiveStream: true,
          dynacast: true,
          videoCaptureDefaults: {
            resolution: isModeratorUser ? VideoPresets.h720.resolution : VideoPresets.h360.resolution,
          },
          publishDefaults: {
            simulcast: true,
            dtx: true,
            red: true,
            stopMicTrackOnMute: false,
          },
          audioCaptureDefaults: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        })
        roomRef.current = room
        room
          .on(RoomEvent.ParticipantConnected, () => refreshRemotes(room))
          .on(RoomEvent.ParticipantDisconnected, () => refreshRemotes(room))
          .on(RoomEvent.TrackSubscribed, () => refreshRemotes(room))
          .on(RoomEvent.TrackUnsubscribed, () => refreshRemotes(room))
          .on(RoomEvent.LocalTrackPublished, () => {
            const pub = room.localParticipant.getTrackPublication(Track.Source.Camera)
            setLocalVideo(pub?.track)
          })
          .on(RoomEvent.Reconnecting, () => setStatus('reconnecting'))
          // Una reconexión vuelve a aplicar los permisos del token (sin media):
          // hay que reautorizar y republicar antes de restaurar la sesión.
          .on(RoomEvent.Reconnected, () => {
            void authorizeAndPublish(room)
          })
          .on(RoomEvent.Disconnected, () => setStatus('ended'))
          .on(RoomEvent.DataReceived, (payload, participant) => {
            try {
              const data = JSON.parse(new TextDecoder().decode(payload)) as { type?: string; text?: string; raised?: boolean }
              if (data.type === 'chat' && data.text) {
                setMessages((prev) => [...prev, { from: participant?.identity ?? 'Sistema', text: data.text!, at: new Date().toISOString() }])
              }
              if (data.type === 'hand' && participant) {
                setRemotes((prev) => prev.map((r) => r.identity === participant.identity ? { ...r, raised: !!data.raised } : r))
              }
            } catch { /* mensaje no reconocido */ }
          })

        await room.connect(join.wsUrl, join.token)
        if (cancelled) return

        // Sin autorización positiva no se publica ni se suscribe nada.
        await authorizeAndPublish(room)
      } catch (err) {
        if (!cancelled) applyAccessError(err, 'join')
      }
    }

    void connect()
    return () => {
      cancelled = true
      roomRef.current?.disconnect()
      roomRef.current = null
    }
  }, [slug, roomId])

  function refreshRemotes(room: Room) {
    const list: RemoteInfo[] = []
    room.remoteParticipants.forEach((p: RemoteParticipant) => {
      const video = p.getTrackPublication(Track.Source.Camera)?.track
      const audio = p.getTrackPublication(Track.Source.Microphone)?.track
      list.push({ sid: p.sid, identity: p.identity, name: p.name || p.identity, video, audio })
    })
    setRemotes(list)
  }

  async function toggleMic() {
    const room = roomRef.current
    if (!room) return
    const next = !micEnabled
    await room.localParticipant.setMicrophoneEnabled(next)
    micEnabledRef.current = next
    setMicEnabled(next)
  }
  async function toggleCam() {
    const room = roomRef.current
    if (!room) return
    const next = !camEnabled
    await room.localParticipant.setCameraEnabled(next)
    camEnabledRef.current = next
    setCamEnabled(next)
    setLocalVideo(room.localParticipant.getTrackPublication(Track.Source.Camera)?.track)
  }
  async function toggleScreen() {
    const room = roomRef.current
    if (!room) return
    await room.localParticipant.setScreenShareEnabled(!screenEnabled)
    setScreenEnabled(!screenEnabled)
  }
  function sendChat() {
    const room = roomRef.current
    if (!room || !chat.trim()) return
    const payload = new TextEncoder().encode(JSON.stringify({ type: 'chat', text: chat.trim() }))
    void room.localParticipant.publishData(payload, { reliable: true })
    setMessages((prev) => [...prev, { from: 'Yo', text: chat.trim(), at: new Date().toISOString() }])
    setChat('')
  }
  function toggleHand() {
    const room = roomRef.current
    if (!room) return
    const next = !handRaised
    setHandRaised(next)
    void room.localParticipant.publishData(
      new TextEncoder().encode(JSON.stringify({ type: 'hand', raised: next })), { reliable: true })
  }
  async function endRoom() {
    try {
      await apiService.post(`/api/educativa/${slug}/video/rooms/${roomId}/end`, {})
    } catch { /* el disconnect local igual se ejecuta */ }
    await roomRef.current?.disconnect()
    setStatus('ended')
  }
  async function removeParticipant(identity: string) {
    try {
      await apiService.del(`/api/educativa/${slug}/video/rooms/${roomId}/participants/${identity}`)
    } catch (err) {
      setError(getApiError(err) || 'No se pudo expulsar al participante.')
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">Aula Virtual · Videollamada</p>
        <h1 className="text-2xl font-black text-slate-800 dark:text-white">Sala {roomId}</h1>
      </div>

      {error && <Card className="border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{error}</Card>}

      {status !== 'connected' && status !== 'reconnecting' ? (
        <Card className="p-6 text-center">
          <Badge
            variant={
              status === 'waiting' || status === 'module_disabled' || status === 'unavailable'
                ? 'warning'
                : status === 'ended' || status === 'room_closed'
                  ? 'default'
                  : status === 'connecting'
                    ? 'info'
                    : 'danger'
            }
          >
            {STATUS_LABEL[status]}
          </Badge>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            {STATUS_DESCRIPTION[status]}
          </p>
          {status === 'waiting' && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Esperá la habilitación del docente o de la institución.</p>
          )}
          <Button className="mt-4" variant="outline" onClick={() => navigate(-1)}>Volver</Button>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Card className="relative overflow-hidden p-0">
                <TrackView track={localVideo} muted />
                <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">Vos</span>
              </Card>
              {remotes.map((r) => (
                <Card key={r.sid} className="relative overflow-hidden p-0">
                  <TrackView track={r.video} />
                  {r.audio && <VideoAudio track={r.audio} />}
                  <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">{r.name}{r.raised && <span className="ml-1 inline-block h-2 w-2 rounded-full bg-amber-400" aria-label="Mano levantada" />}</span>
                  {isModerator && <Button size="sm" variant="danger" className="absolute right-2 top-2" onClick={() => removeParticipant(r.identity)}>Expulsar</Button>}
                </Card>
              ))}
              {remotes.length === 0 && <Card className="flex min-h-[180px] items-center justify-center text-sm text-slate-500 dark:text-slate-400">Esperando participantes...</Card>}
            </div>

            <Card className="flex flex-wrap items-center gap-2 p-3">
              <Button variant={micEnabled ? 'primary' : 'outline'} onClick={toggleMic}>Micrófono</Button>
              <Button variant={camEnabled ? 'primary' : 'outline'} onClick={toggleCam}>Cámara</Button>
              <Button variant={screenEnabled ? 'primary' : 'outline'} onClick={toggleScreen}>Compartir pantalla</Button>
              <Button variant={handRaised ? 'primary' : 'outline'} onClick={toggleHand}>{handRaised ? 'Bajar mano' : 'Levantar mano'}</Button>
              {isModerator && <Button variant="danger" onClick={endRoom}>Finalizar clase</Button>}
              <Button variant="outline" onClick={() => { void roomRef.current?.disconnect(); navigate(-1) }}>Salir</Button>
            </Card>
          </div>

          <Card className="flex h-[420px] flex-col p-3">
            <h2 className="font-bold">Chat</h2>
            <div className="mt-2 flex-1 space-y-2 overflow-y-auto text-sm">
              {messages.map((m, idx) => (
                <div key={idx} className="rounded bg-slate-50 p-2 dark:bg-slate-800/60">
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{m.from} · {new Date(m.at).toLocaleTimeString('es-AR')}</p>
                  <p>{m.text}</p>
                </div>
              ))}
              {messages.length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">Sin mensajes.</p>}
            </div>
            <div className="mt-2 flex gap-2">
              <Input value={chat} onChange={(e) => setChat(e.target.value)} placeholder="Mensaje" onKeyDown={(e) => { if (e.key === 'Enter') sendChat() }} />
              <Button onClick={sendChat}>Enviar</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

function VideoAudio({ track }: { track: Track }) {
  const ref = useRef<HTMLAudioElement | null>(null)
  useEffect(() => {
    if (!ref.current || !track) return
    track.attach(ref.current)
    return () => { track.detach(ref.current!) }
  }, [track])
  return <audio ref={ref} autoPlay />
}
