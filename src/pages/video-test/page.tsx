import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Room, RoomEvent, Track } from 'livekit-client'

/**
 * Página de prueba local para validar LiveKit con Playwright y dispositivos
 * simulados. No forma parte de la navegación productiva.
 */
export default function VideoTestPage() {
  const [params] = useSearchParams()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [state, setState] = useState('connecting')
  const [remote, setRemote] = useState(0)
  const [chat, setChat] = useState<string[]>([])

  useEffect(() => {
    const token = params.get('token') ?? ''
    const ws = params.get('ws') ?? 'ws://localhost:7880'
    if (!token) { setState('missing-token'); return }
    let cancelled = false
    const room = new Room({ adaptiveStream: true, dynacast: true })
    ;(window as unknown as { __videoRoom: Room }).__videoRoom = room
    ;(window as unknown as { __sendChat: (text: string) => void }).__sendChat = (text: string) => {
      const payload = new TextEncoder().encode(JSON.stringify({ type: 'chat', text }))
      void room.localParticipant.publishData(payload, { reliable: true })
    }
    ;(window as unknown as { __raiseHand: (raised: boolean) => void }).__raiseHand = (raised: boolean) => {
      const payload = new TextEncoder().encode(JSON.stringify({ type: 'hand', raised }))
      void room.localParticipant.publishData(payload, { reliable: true })
    }
    const update = () => {
      const list = Array.from(room.remoteParticipants.values())
      list.forEach((p) => p.trackPublications.forEach((pub) => { if (!pub.isSubscribed) pub.setSubscribed(true) }))
      const videoTracks = list.filter((p) => p.getTrackPublication(Track.Source.Camera)?.track).length
      const audioTracks = list.filter((p) => p.getTrackPublication(Track.Source.Microphone)?.track).length
      setRemote(list.length)
      ;(window as unknown as { __videoState: unknown }).__videoState = {
        state: room.state,
        participants: list.map((p) => p.identity),
        remoteTracks: videoTracks + audioTracks,
        videoTracks,
        audioTracks,
        localTracks: room.localParticipant.trackPublications.size,
        chat,
      }
    }
    const timer = setInterval(update, 1000)
    room
      .on(RoomEvent.ParticipantConnected, update)
      .on(RoomEvent.ParticipantDisconnected, update)
      .on(RoomEvent.TrackSubscribed, (track, _pub, participant) => {
        const element = track.attach()
        if (track.kind === Track.Kind.Video && containerRef.current) {
          element.classList.add('remote-video')
          containerRef.current.appendChild(element)
        } else if (track.kind === Track.Kind.Audio) {
          element.autoplay = true
          document.body.appendChild(element)
        }
        void participant
        update()
      })
      .on(RoomEvent.TrackUnsubscribed, (track) => { track.detach().forEach((el) => el.remove()); update() })
      .on(RoomEvent.DataReceived, (payload) => {
        try {
          const data = JSON.parse(new TextDecoder().decode(payload)) as { type?: string; text?: string }
          if (data.type === 'chat' && data.text) setChat((prev) => [...prev, data.text!])
        } catch { /* ignore */ }
      })
      .on(RoomEvent.Reconnecting, () => setState('reconnecting'))
      .on(RoomEvent.Reconnected, () => setState('connected'))
      .on(RoomEvent.Disconnected, () => setState('disconnected'))

    void (async () => {
      try {
        await room.connect(ws, token)
        await room.localParticipant.setMicrophoneEnabled(true)
        await room.localParticipant.setCameraEnabled(true)
        setState('connected')
        update()
      } catch (err) {
        setState(`error:${err instanceof Error ? err.message : 'unknown'}`)
      }
    })()

    return () => { cancelled = true; clearInterval(timer); room.disconnect() }
  }, [params])

  return (
    <div style={{ padding: 16, fontFamily: 'sans-serif' }}>
      <h1>Video test</h1>
      <p id="video-state">{state}</p>
      <p id="remote-count">Remotos: {remote}</p>
      <div id="chat">{chat.map((c, i) => <p key={i}>{c}</p>)}</div>
      <div ref={containerRef} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }} />
    </div>
  )
}
