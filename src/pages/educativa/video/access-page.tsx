import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { apiService, getApiError } from '@/lib/api'
import { useAuth } from '@/stores/auth'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Spinner } from '@/components/ui/spinner'

interface VideoStatus {
  enabled: boolean
  available: boolean
  provider: string
  recordingsDefault: boolean
}

interface VideoRoom {
  id: string
  name: string
  status: string
  maxParticipants: number
  recordingsEnabled: boolean
  createdAtUtc: string
}

function errorStatus(err: unknown): number | null {
  const candidate = err as { response?: { status?: number }; status?: number }
  if (typeof candidate?.response?.status === 'number') return candidate.response.status
  if (typeof candidate?.status === 'number') return candidate.status
  return null
}

function errorMessage(err: unknown): string {
  const message = getApiError(err)
  return message && message !== 'Ocurrió un error inesperado.' ? message : 'No se pudo consultar el servicio de video.'
}

/**
 * Entrada de videollamadas para los portales Docente y Alumno. Reutiliza el
 * contrato de video existente (`status` y `rooms`) y navega a la sala que usa
 * `EducativaVideoRoomPage`. Si el rol no tiene permisos administrativos para
 * listar salas, ofrece el ingreso por invitación/enlace sin mostrar un error.
 */
export function EducativaVideoAccessPage({ portal }: { portal: 'docente' | 'estudiante' }) {
  const slug = useAuth((s) => s.activeCompanySlug) ?? ''
  const navigate = useNavigate()

  const statusQuery = useQuery({
    queryKey: ['video-access-status', slug, portal],
    queryFn: () => apiService.get<VideoStatus>(`/api/educativa/${slug}/video/status`),
    enabled: !!slug,
    retry: false,
  })

  const statusData = statusQuery.data
  const moduleEnabled = statusData?.enabled === true
  const available = statusData?.available === true

  const roomsQuery = useQuery({
    queryKey: ['video-access-rooms', slug, portal],
    queryFn: () => apiService.get<VideoRoom[]>(`/api/educativa/${slug}/video/rooms`),
    enabled: !!slug && moduleEnabled && available,
    retry: false,
  })

  const statusHttp = errorStatus(statusQuery.error)
  const roomsHttp = errorStatus(roomsQuery.error)
  const rooms = roomsQuery.data ?? []
  const isStudent = portal === 'estudiante'
  const invitationTitle = 'Ingreso por invitación'
  const invitationDescription = isStudent
    ? 'Para unirte a una clase virtual, abrí la invitación o el enlace que compartió la institución. La autorización de audio y video se valida contra la institución.'
    : 'Para ingresar a una sala, abrí la invitación o el enlace de la clase. También podés entrar desde el listado de salas disponibles cuando tu rol tenga acceso.'

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">Aula Virtual · Videollamada</p>
        <h1 className="text-2xl font-black text-slate-800 dark:text-white">Videollamadas</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {isStudent
            ? 'Clases virtuales de tus comisiones e ingreso por invitación.'
            : 'Salas de tus clases virtuales y acceso como docente.'}
        </p>
      </div>

      {!slug || statusQuery.isLoading ? (
        <Card className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
          <div className="mb-2 flex justify-center"><Spinner /></div>
          Consultando el servicio de video...
        </Card>
      ) : statusHttp === 402 ? (
        <Card className="p-4">
          <h2 className="font-black">Video no habilitado</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            El módulo de videollamadas no está contratado o está deshabilitado para esta institución.
          </p>
        </Card>
      ) : statusHttp === 403 ? (
        <Card className="p-4">
          <h2 className="font-black">{invitationTitle}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{invitationDescription}</p>
        </Card>
      ) : statusQuery.isError ? (
        <Card className="p-4">
          <h2 className="font-black">No pudimos consultar las videollamadas</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{errorMessage(statusQuery.error)}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={() => { void statusQuery.refetch() }}>Reintentar</Button>
        </Card>
      ) : !statusData ? (
        <Card className="p-4">
          <h2 className="font-black">No pudimos consultar el servicio de video</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Revisá tu conexión o los permisos de tu cuenta.</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={() => { void statusQuery.refetch() }}>Reintentar</Button>
        </Card>
      ) : !statusData.enabled ? (
        <Card className="p-4">
          <h2 className="font-black">Video no habilitado</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            La institución no tiene contratado el módulo de videollamadas.
          </p>
        </Card>
      ) : !statusData.available ? (
        <Card className="p-4">
          <h2 className="font-black">Servicio no disponible</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            El servicio de video no está disponible en este momento. El resto de ClassClick sigue funcionando.
          </p>
          <Button className="mt-3" size="sm" variant="outline" onClick={() => { void statusQuery.refetch() }}>Reintentar</Button>
        </Card>
      ) : roomsQuery.isLoading ? (
        <Card className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
          <div className="mb-2 flex justify-center"><Spinner /></div>
          Cargando salas...
        </Card>
      ) : roomsHttp === 402 ? (
        <Card className="p-4">
          <h2 className="font-black">Video no habilitado</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            El módulo de videollamadas no está contratado o está deshabilitado para esta institución.
          </p>
        </Card>
      ) : roomsHttp === 403 ? (
        <Card className="p-4">
          <h2 className="font-black">{invitationTitle}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {invitationDescription}
            {isStudent ? ' También podés revisar las clases programadas en tu aula virtual.' : ''}
          </p>
          {isStudent && (
            <Link to="/estudiante/aula" className="mt-3 inline-block">
              <Button size="sm" variant="outline">Ir al aula virtual</Button>
            </Link>
          )}
        </Card>
      ) : roomsQuery.isError ? (
        <Card className="p-4">
          <h2 className="font-black">No pudimos cargar las salas</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{errorMessage(roomsQuery.error)}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={() => { void roomsQuery.refetch() }}>Reintentar</Button>
        </Card>
      ) : rooms.length === 0 ? (
        <Card>
          <EmptyState
            title={isStudent ? 'Ingreso por invitación' : 'Sin salas activas'}
            description={isStudent
              ? 'No hay salas listadas para tu cuenta en este momento. Si recibiste una invitación o enlace de clase, abrilo para ingresar.'
              : 'La institución todavía no creó videollamadas o no tenés salas asignadas. Si recibiste un enlace de clase, abrilo para ingresar.'}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {rooms.map((room, index) => (
              <div key={room.id ?? index} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-100">{room.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {room.createdAtUtc ? new Date(room.createdAtUtc).toLocaleString('es-AR') : ''}
                    {room.maxParticipants ? ` · máximo ${room.maxParticipants}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {room.status && (
                    <Badge variant={String(room.status).toLowerCase() === 'live' ? 'success' : 'info'}>{String(room.status)}</Badge>
                  )}
                  <Button size="sm" onClick={() => navigate(`/${portal}/video/${room.id}`)}>Ingresar</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Al ingresar a una sala se solicita el token de acceso y la autorización de audio y video. Hasta recibir la autorización no se publica media.
        </p>
      </Card>
    </div>
  )
}
