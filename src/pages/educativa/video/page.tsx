import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Room, RoomEvent, Track, VideoPresets, type RemoteParticipant } from 'livekit-client'
import { apiService, getApiError } from '@/lib/api'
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
  const slug = companySlug ?? ''
  const navigate = useNavigate()
  const roomRef = useRef<Room | null>(null)
  const micEnabledRef = useRef(true)
  const camEnabledRef = useRef(true)
  const [status, setStatus] = useState<'connecting' | 'connected' | 'reconnecting' | 'waiting' | 'error' | 'ended'>('connecting')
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
    async function authorizeSession(room: Room): Promise<boolean> {
      try {
        const result = await apiService.post<AuthorizeResponse>(
          `/api/educativa/${slug}/video/rooms/${roomId}/authorize`, {})
        return result.authorized === true
      } catch {
        return false
      }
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

    function showUnauthorized() {
      setStatus('waiting')
      setError('Sin autorización del servidor: no se recibe ni se envía audio ni video. Volvé a intentar más tarde.')
    }

    async function connect() {
      try {
        setStatus('connecting')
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
            void (async () => {
              try {
                const allowed = await authorizeSession(room)
                if (cancelled) return
                if (!allowed) {
                  showUnauthorized()
                  return
                }
                await publishLocalMedia(room)
                setStatus('connected')
              } catch {
                if (!cancelled) showUnauthorized()
              }
            })()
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
        const allowed = await authorizeSession(room)
        if (cancelled) return
        if (!allowed) {
          showUnauthorized()
          return
        }

        await publishLocalMedia(room)
        setStatus('connected')
      } catch (err) {
        const message = getApiError(err) || (err instanceof Error ? err.message : 'No se pudo ingresar a la sala.')
        if (message.includes('403') || message.toLowerCase().includes('autoriz')) {
          setStatus('waiting')
          setError('Sala de espera: esperá que un docente o administrador autorice tu ingreso.')
        } else {
          setStatus('error')
          setError(message)
        }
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
          <Badge variant={status === 'waiting' ? 'warning' : status === 'ended' ? 'default' : 'danger'}>{status}</Badge>
          <p className="mt-3 text-sm text-slate-500">
            {status === 'waiting' ? 'Esperando autorización del servidor: sin audio ni video.' : status === 'ended' ? 'La sesión finalizó.' : 'Conectando con la sala...'}
          </p>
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
                  <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">{r.name}{r.raised ? ' ✋' : ''}</span>
                  {isModerator && <Button size="sm" variant="danger" className="absolute right-2 top-2" onClick={() => removeParticipant(r.identity)}>Expulsar</Button>}
                </Card>
              ))}
              {remotes.length === 0 && <Card className="flex min-h-[180px] items-center justify-center text-sm text-slate-500">Esperando participantes...</Card>}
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
                  <p className="text-xs font-bold text-slate-500">{m.from} · {new Date(m.at).toLocaleTimeString('es-AR')}</p>
                  <p>{m.text}</p>
                </div>
              ))}
              {messages.length === 0 && <p className="text-xs text-slate-500">Sin mensajes.</p>}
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
