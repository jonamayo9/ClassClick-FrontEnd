import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ToastProvider, useToast } from '@/components/ui/toast'

interface VideoSettings {
  enabled: boolean
  maxConcurrentRooms: number
  maxParticipantsPerRoom: number
  maxQuality: string
  recordingsEnabled: boolean
  recordingProfile?: string | null
  maxConcurrentRecordings?: number
  monthlyRecordingHours: number
  maxStorageBytes: number
  retentionDays: number
  monthlyBudgetCents: number
}
interface UsageResponse {
  usage?: {
    roomMinutes?: number
    participantMinutes?: number
    recordingMinutes?: number
    storageBytes?: number
    storageBytesTotal?: number
    recordingsCount?: number
  }
  source?: string
}

function ConfigVideoInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const [enabled, setEnabled] = useState(false)
  const [recordings, setRecordings] = useState(false)
  const [recordingProfile, setRecordingProfile] = useState('Standard')
  const [maxRooms, setMaxRooms] = useState('2')
  const [maxParticipants, setMaxParticipants] = useState('25')
  const [maxRecordings, setMaxRecordings] = useState('2')
  const [maxQuality, setMaxQuality] = useState('720p')
  const [hours, setHours] = useState('0')
  const [storageGb, setStorageGb] = useState('0')
  const [retention, setRetention] = useState('7')
  const [budget, setBudget] = useState('0')
  const [saving, setSaving] = useState(false)

  const settingsQuery = useQuery({
    queryKey: ['video-settings', slug],
    queryFn: () => apiService.get<VideoSettings>(`/api/educativa/${slug}/video-admin/settings`),
    enabled: !!slug,
  })
  const usageQuery = useQuery({
    queryKey: ['video-usage', slug],
    queryFn: () => apiService.get<UsageResponse>(`/api/educativa/${slug}/video-admin/usage`),
    enabled: !!slug,
  })

  useEffect(() => {
    const s = settingsQuery.data
    if (!s) return
    setEnabled(s.enabled)
    setRecordings(s.recordingsEnabled)
    setRecordingProfile(s.recordingProfile || 'Standard')
    setMaxRooms(String(s.maxConcurrentRooms))
    setMaxParticipants(String(s.maxParticipantsPerRoom))
    setMaxRecordings(String(s.maxConcurrentRecordings ?? 2))
    setMaxQuality(s.maxQuality || '720p')
    setHours(String(s.monthlyRecordingHours))
    setStorageGb(String(Math.round((s.maxStorageBytes / (1024 ** 3)) * 100) / 100))
    setRetention(String(s.retentionDays))
    setBudget(String(s.monthlyBudgetCents / 100))
  }, [settingsQuery.data])

  async function save() {
    setSaving(true)
    try {
      await apiService.put(`/api/educativa/${slug}/video-admin/settings`, {
        enabled,
        maxConcurrentRooms: Number(maxRooms) || 1,
        maxParticipantsPerRoom: Number(maxParticipants) || 1,
        maxConcurrentRecordings: Number(maxRecordings) || 1,
        maxQuality,
        recordingsEnabled: recordings,
        recordingProfile,
        monthlyRecordingHours: Number(hours) || 0,
        maxStorageBytes: Math.round((Number(storageGb) || 0) * 1024 ** 3),
        retentionDays: Number(retention) || 0,
        monthlyBudgetCents: Math.round((Number(budget) || 0) * 100),
      })
      await settingsQuery.refetch()
      toast('Configuración de video guardada.', 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudo guardar.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const usage = usageQuery.data?.usage
  const storageLimitGb = Number(storageGb) || 0
  const storageUsedGb = (usage?.storageBytesTotal ?? usage?.storageBytes ?? 0) / 1024 ** 3
  const storagePercent = storageLimitGb > 0 ? Math.min(100, Math.round((storageUsedGb / storageLimitGb) * 100)) : 0
  const hoursLimit = Number(hours) || 0
  const hoursUsed = Math.round(((usage?.recordingMinutes ?? 0) / 60) * 10) / 10
  const hoursPercent = hoursLimit > 0 ? Math.min(100, Math.round((hoursUsed / hoursLimit) * 100)) : 0
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Configuración de videollamadas</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Habilitación, límites y consumo por institución.</p>
      </div>

      <Card className="space-y-4 p-4">
        <label className="flex items-center justify-between gap-3 text-sm"><span>Servicio habilitado</span><Switch checked={enabled} onCheckedChange={setEnabled} /></label>
        <label className="flex items-center justify-between gap-3 text-sm"><span>Grabaciones habilitadas</span><Switch checked={recordings} onCheckedChange={setRecordings} /></label>
        <label className="text-sm"><span className="text-slate-600 dark:text-slate-300">Perfil de grabación</span>
          <Select value={recordingProfile} onChange={(e) => setRecordingProfile(e.target.value)} className="mt-1">
            <option value="Economic">Económico · 480p 10fps 250kbps</option>
            <option value="Standard">Estándar · 720p 15fps 450kbps</option>
            <option value="Presentation">Presentaciones · 720p 15fps 300kbps</option>
            <option value="High">Alta · 1080p 15fps 800kbps</option>
          </Select>
        </label>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm"><span className="text-slate-600 dark:text-slate-300">Salas simultáneas</span><Input type="number" min={1} value={maxRooms} onChange={(e) => setMaxRooms(e.target.value)} className="mt-1" /></label>
          <label className="text-sm"><span className="text-slate-600 dark:text-slate-300">Participantes por sala</span><Input type="number" min={1} value={maxParticipants} onChange={(e) => setMaxParticipants(e.target.value)} className="mt-1" /></label>
          <label className="text-sm"><span className="text-slate-600 dark:text-slate-300">Grabaciones simultáneas</span><Input type="number" min={1} max={50} value={maxRecordings} onChange={(e) => setMaxRecordings(e.target.value)} className="mt-1" /></label>
          <label className="text-sm"><span className="text-slate-600 dark:text-slate-300">Calidad máxima</span>
            <Select value={maxQuality} onChange={(e) => setMaxQuality(e.target.value)} className="mt-1">
              <option value="360p">360p</option><option value="480p">480p</option><option value="720p">720p</option><option value="1080p">1080p</option>
            </Select>
          </label>
          <label className="text-sm"><span className="text-slate-600 dark:text-slate-300">Horas de grabación/mes</span><Input type="number" min={0} value={hours} onChange={(e) => setHours(e.target.value)} className="mt-1" /></label>
          <label className="text-sm"><span className="text-slate-600 dark:text-slate-300">Almacenamiento máximo (GB)</span><Input type="number" min={0} value={storageGb} onChange={(e) => setStorageGb(e.target.value)} className="mt-1" /></label>
          <label className="text-sm"><span className="text-slate-600 dark:text-slate-300">Retención (días)</span><Input type="number" min={0} value={retention} onChange={(e) => setRetention(e.target.value)} className="mt-1" /></label>
          <label className="text-sm"><span className="text-slate-600 dark:text-slate-300">Presupuesto mensual estimado</span><Input type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} className="mt-1" /></label>
        </div>
        <div className="flex justify-end"><Button loading={saving} onClick={save}>Guardar</Button></div>
      </Card>

      <Card className="p-4 text-sm">
        <h2 className="font-bold">Consumo del mes</h2>
        {usage ? (
          <ul className="mt-2 space-y-1 text-slate-600 dark:text-slate-300">
            <li>Minutos de sala: {usage.roomMinutes ?? 0}</li>
            <li>Minutos de participantes: {usage.participantMinutes ?? 0}</li>
            <li>Minutos grabados: {usage.recordingMinutes ?? 0}</li>
            <li>Almacenamiento: {Math.round(((usage.storageBytes ?? 0) / (1024 ** 2)) * 100) / 100} MB</li>
            <li>Grabaciones almacenadas: {usage.recordingsCount ?? 0}</li>
            <li>Almacenamiento total actual: {Math.round(storageUsedGb * 100) / 100} GB{storageLimitGb > 0 ? ` de ${storageLimitGb} GB (${storagePercent}%)` : ''}</li>
            <li>Horas grabadas este mes: {hoursUsed}{hoursLimit > 0 ? ` de ${hoursLimit} h (${hoursPercent}%)` : ''}</li>
            <li className="text-xs text-slate-500 dark:text-slate-400">Fuente: {usageQuery.data?.source ?? 'video-service'}</li>
          </ul>
        ) : <p className="mt-2 text-slate-500 dark:text-slate-400">Sin datos de consumo disponibles.</p>}
      </Card>
    </div>
  )
}

export default function ConfigVideoPage() {
  return <ToastProvider><ConfigVideoInner /></ToastProvider>
}
