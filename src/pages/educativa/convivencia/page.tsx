import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DatePicker } from '@/components/ui/date-picker'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { ToastProvider, useToast } from '@/components/ui/toast'
import type { PagedResult } from '../types'

interface Student { userId: string; fullName: string }
interface Category { id: string; name: string; severity: number; isActive: boolean }
interface Note { id: string; body: string; author: string; createdAtUtc: string }
interface Incident {
  id: string; studentUserId: string; studentName: string; categoryId?: string | null; categoryName?: string | null
  date: string; description: string; status: string; measures?: string | null; followUpNotes?: string | null
  guardianNotified: boolean; notes: Note[]
  followUpDueDate?: string | null; attachmentFileName?: string | null
}

const statusLabel: Record<string, string> = {
  Open: 'Abierto',
  InFollowUp: 'En seguimiento',
  Closed: 'Cerrado',
}

function ConvivenciaInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const toast = useToast()
  const [status, setStatus] = useState('')
  const [studentId, setStudentId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [saving, setSaving] = useState(false)
  const [catName, setCatName] = useState('')
  const [measureName, setMeasureName] = useState('')
  const [measureSeverity, setMeasureSeverity] = useState('1')
  const [visibility, setVisibility] = useState('Private')

  const [tracking, setTracking] = useState<Incident | null>(null)
  const [trackingDate, setTrackingDate] = useState('')
  const [trackingNotes, setTrackingNotes] = useState('')
  const [trackingSaving, setTrackingSaving] = useState(false)

  const [noteIncident, setNoteIncident] = useState<Incident | null>(null)
  const [noteBody, setNoteBody] = useState('')
  const [noteSaving, setNoteSaving] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const studentsQuery = useQuery({ queryKey: ['coex-students', slug], queryFn: () => apiService.get<PagedResult<Student>>(`/api/educativa/${slug}/students?page=1&pageSize=200`), enabled: !!slug })
  const categoriesQuery = useQuery({ queryKey: ['coex-categories', slug], queryFn: () => apiService.get<Category[]>(`/api/educativa/${slug}/coexistence/categories`), enabled: !!slug })
  const incidentsQuery = useQuery({ queryKey: ['coex-incidents', slug, status], queryFn: () => apiService.get<Incident[]>(`/api/educativa/${slug}/coexistence/incidents${status ? `?status=${status}` : ''}`), enabled: !!slug })
  const measuresQuery = useQuery({ queryKey: ['coex-measures', slug], queryFn: () => apiService.get<Array<{ id: string; name: string; defaultSeverity: number; isActive: boolean }>>(`/api/educativa/${slug}/coexistence/measures`), enabled: !!slug })
  const reportQuery = useQuery({ queryKey: ['coex-report', slug], queryFn: () => apiService.get<{ total: number; byStatus: Array<{ status: string; count: number }>; byCategory: Array<{ categoryName: string; count: number }> }>(`/api/educativa/${slug}/coexistence/report`), enabled: !!slug })

  const students = studentsQuery.data?.items ?? []
  const categories = categoriesQuery.data ?? []
  const incidents = incidentsQuery.data ?? []

  const refreshIncidents = () => qc.invalidateQueries({ queryKey: ['coex-incidents', slug] })

  async function createIncident() {
    if (!studentId || !description.trim()) return
    setSaving(true)
    try {
      await apiService.post(`/api/educativa/${slug}/coexistence/incidents`, {
        studentUserId: studentId, categoryId: categoryId || null, date, description, visibility, isVisibleToGuardians: visibility === 'Guardians' || visibility === 'Both',
      })
      await refreshIncidents()
      setDescription('')
      toast('Incidente registrado.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo registrar.', 'error') }
    finally { setSaving(false) }
  }

  async function updateStatus(incident: Incident, next: string) {
    try {
      await apiService.put(`/api/educativa/${slug}/coexistence/incidents/${incident.id}`, { status: next })
      await refreshIncidents()
      toast('Estado actualizado.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo actualizar.', 'error') }
  }

  function openTracking(incident: Incident) {
    setTracking(incident)
    setTrackingDate(incident.followUpDueDate ?? '')
    setTrackingNotes(incident.followUpNotes ?? '')
  }

  async function saveTracking() {
    if (!tracking) return
    setTrackingSaving(true)
    try {
      await apiService.put(`/api/educativa/${slug}/coexistence/incidents/${tracking.id}`, {
        followUpDueDate: trackingDate || null,
        followUpNotes: trackingNotes,
      })
      await refreshIncidents()
      setTracking(null)
      toast('Seguimiento actualizado.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo actualizar el seguimiento.', 'error') }
    finally { setTrackingSaving(false) }
  }

  function openNote(incident: Incident) {
    setNoteIncident(incident)
    setNoteBody('')
  }

  async function saveNote() {
    if (!noteIncident || !noteBody.trim()) return
    setNoteSaving(true)
    try {
      await apiService.post(`/api/educativa/${slug}/coexistence/incidents/${noteIncident.id}/notes`, { body: noteBody.trim() })
      await refreshIncidents()
      setNoteIncident(null)
      setNoteBody('')
      toast('Nota interna agregada.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo agregar la nota.', 'error') }
    finally { setNoteSaving(false) }
  }

  async function downloadAttachment(incident: Incident) {
    setDownloadingId(incident.id)
    try {
      const r = await apiService.get<{ url: string; fileName?: string | null }>(`/api/educativa/${slug}/coexistence/incidents/${incident.id}/attachment`)
      window.open(r.url, '_blank', 'noopener,noreferrer')
    } catch (err) { toast(getApiError(err) || 'El incidente no tiene un adjunto disponible.', 'error') }
    finally { setDownloadingId(null) }
  }

  async function uploadAttachment(incident: Incident, file: File | null) {
    if (!file) return
    try {
      const fd = new FormData()
      fd.append('file', file)
      await apiService.postForm(`/api/educativa/${slug}/coexistence/incidents/${incident.id}/attachment`, fd)
      await refreshIncidents()
      toast('Adjunto cargado.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo adjuntar.', 'error') }
  }

  async function notify(incident: Incident) {
    try {
      const r = await apiService.post<{ notified: number }>(`/api/educativa/${slug}/coexistence/incidents/${incident.id}/notify-guardians`, {})
      await refreshIncidents()
      toast(`${r.notified} responsables notificados.`, 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo notificar.', 'error') }
  }

  async function createMeasure() {
    if (!measureName.trim()) return
    try {
      await apiService.post(`/api/educativa/${slug}/coexistence/measures`, { name: measureName, defaultSeverity: Number(measureSeverity) || 1, isActive: true })
      setMeasureName('')
      await qc.invalidateQueries({ queryKey: ['coex-measures', slug] })
      toast('Medida creada.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo crear la medida.', 'error') }
  }

  async function createCategory() {
    if (!catName.trim()) return
    setSaving(true)
    try {
      await apiService.post(`/api/educativa/${slug}/coexistence/categories`, { name: catName, severity: 1, isActive: true })
      await qc.invalidateQueries({ queryKey: ['coex-categories', slug] })
      setCatName('')
      toast('Clasificación creada.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo crear.', 'error') }
    finally { setSaving(false) }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Convivencia escolar</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Registro y seguimiento administrativo. No aplica sanciones financieras ni bloqueos académicos.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-4">
          <h2 className="font-black">Nuevo incidente</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Alumno
              <Select className="mt-1" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
                <option value="">Seleccionar…</option>
                {students.map((s) => <option key={s.userId} value={s.userId}>{s.fullName}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Clasificación
              <Select className="mt-1" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Sin clasificar</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Fecha
              <Input className="mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Descripción
              <textarea className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
          </div>
          <Select className="mt-1" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
            <option value="Private">Privado</option>
            <option value="Student">Visible para el alumno</option>
            <option value="Guardians">Visible para responsables</option>
            <option value="Both">Visible para alumno y responsables</option>
          </Select>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Las observaciones internas nunca se muestran a alumnos ni responsables.</p><div className="mt-2 flex justify-end"><Button loading={saving} onClick={createIncident}>Registrar incidente</Button></div>
        </Card>

        <Card className="p-4">
          <h2 className="font-black">Clasificaciones</h2>
          <div className="mt-2 flex gap-2">
            <Input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Leve, grave…" />
            <Button size="sm" loading={saving} onClick={createCategory}>Crear</Button>
          </div>
          <div className="mt-2 space-y-1">
            {categories.map((c) => <div key={c.id} className="flex justify-between text-sm"><span>{c.name}</span><Badge variant="info">Sev. {c.severity}</Badge></div>)}
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <h2 className="font-black text-slate-800 dark:text-white">Catálogo de medidas disciplinarias</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          <Input value={measureName} onChange={(e) => setMeasureName(e.target.value)} placeholder="Medida (ej. Llamado de atención)" className="max-w-xs" />
          <Select value={measureSeverity} onChange={(e) => setMeasureSeverity(e.target.value)} className="max-w-[140px]">
            <option value="1">Gravedad 1</option><option value="2">Gravedad 2</option><option value="3">Gravedad 3</option><option value="4">Gravedad 4</option><option value="5">Gravedad 5</option>
          </Select>
          <Button size="sm" onClick={createMeasure}>Agregar medida</Button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {(measuresQuery.data ?? []).map((m) => <Badge key={m.id} variant={m.isActive ? 'info' : 'default'}>{m.name} · G{m.defaultSeverity}</Badge>)}
          {(measuresQuery.data ?? []).length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">Sin medidas configuradas.</p>}
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="font-black text-slate-800 dark:text-white">Resumen</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Total de incidentes: <b>{reportQuery.data?.total ?? 0}</b></p>
        <div className="mt-2 flex flex-wrap gap-3 text-sm">
          {(reportQuery.data?.byStatus ?? []).map((s) => <Badge key={s.status} variant="info">{statusLabel[s.status] ?? s.status}: {s.count}</Badge>)}
        </div>
        <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
          {(reportQuery.data?.byCategory ?? []).map((c) => <span key={c.categoryName}>{c.categoryName}: {c.count}</span>)}
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between gap-2 border-b p-4 dark:border-slate-800">
          <h2 className="font-black">Incidentes</h2>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-48">
            <option value="">Todos</option><option value="Open">Abiertos</option><option value="InFollowUp">En seguimiento</option><option value="Closed">Cerrados</option>
          </Select>
        </div>
        {incidentsQuery.isLoading ? (
          <div className="flex justify-center p-8"><Spinner /></div>
        ) : incidentsQuery.isError ? (
          <div className="p-4 text-sm text-rose-700">No se pudieron cargar los incidentes.</div>
        ) : incidents.length === 0 ? <EmptyState title="Sin incidentes" description="No hay registros para el filtro." /> : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {incidents.map((i) => (
              <div key={i.id} className="p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold">{i.studentName} · {i.categoryName ?? 'Sin clasificar'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{i.date} · {i.description}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={i.status === 'Closed' ? 'default' : i.status === 'InFollowUp' ? 'warning' : 'danger'}>{statusLabel[i.status] ?? i.status}</Badge>
                    {i.status !== 'Closed' && <Button size="sm" variant="outline" onClick={() => updateStatus(i, 'InFollowUp')}>Seguimiento</Button>}
                    {i.status !== 'Closed' && <Button size="sm" variant="outline" onClick={() => openTracking(i)}>Editar seguimiento</Button>}
                    {i.status !== 'Closed' && <Button size="sm" variant="outline" onClick={() => updateStatus(i, 'Closed')}>Cerrar</Button>}
                    {!i.guardianNotified && <Button size="sm" onClick={() => notify(i)}>Notificar responsables</Button>}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <Button size="sm" variant="outline" onClick={() => openNote(i)}>Agregar nota interna</Button>
                  <label className="cursor-pointer rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                    {i.attachmentFileName ? 'Reemplazar adjunto' : 'Adjuntar archivo'}
                    <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => uploadAttachment(i, e.target.files?.[0] ?? null)} />
                  </label>
                  {i.attachmentFileName && (
                    <Button size="sm" variant="ghost" loading={downloadingId === i.id} onClick={() => downloadAttachment(i)}>
                      Descargar adjunto
                    </Button>
                  )}
                  {!i.attachmentFileName && (
                    <Button size="sm" variant="ghost" loading={downloadingId === i.id} onClick={() => downloadAttachment(i)}>
                      Ver adjunto
                    </Button>
                  )}
                </div>
                <div className="mt-2 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {(i.followUpDueDate || i.attachmentFileName) && (
                    <p>
                      {i.followUpDueDate && <span>Seguimiento hasta {i.followUpDueDate}</span>}
                      {i.followUpDueDate && i.attachmentFileName && <span> · </span>}
                      {i.attachmentFileName && <span>Adjunto: {i.attachmentFileName}</span>}
                    </p>
                  )}
                  {i.followUpNotes && (
                    <p className="rounded bg-amber-50 px-2 py-1 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                      <b>Notas de seguimiento (internas):</b> {i.followUpNotes}
                    </p>
                  )}
                </div>
                {i.notes.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Historial de notas internas</p>
                    {i.notes.map((n) => (
                      <p key={n.id} className="rounded bg-slate-50 px-2 py-1 text-xs dark:bg-slate-800/60">
                        <b>{n.author}</b> · {new Date(n.createdAtUtc).toLocaleString('es-AR')}: {n.body}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={!!tracking}
        onClose={() => setTracking(null)}
        title="Seguimiento del incidente"
        description={tracking ? `${tracking.studentName} · ${tracking.categoryName ?? 'Sin clasificar'}` : undefined}
        footer={(
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setTracking(null)} disabled={trackingSaving}>Cancelar</Button>
            <Button size="sm" variant="primary" loading={trackingSaving} onClick={saveTracking}>Guardar</Button>
          </div>
        )}
      >
        <div className="space-y-4 px-5 py-4 sm:px-6">
          <div>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Fecha límite de seguimiento</span>
            <DatePicker value={trackingDate} onChange={setTrackingDate} />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Dejá la fecha vacía si todavía no querés fijar un vencimiento.</p>
          </div>
          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Notas de seguimiento internas</span>
            <Textarea className="mt-1" rows={4} value={trackingNotes} onChange={(e) => setTrackingNotes(e.target.value)} placeholder="Acuerdos, intervenciones y próximos pasos. No visible para familias." />
          </label>
        </div>
      </Modal>

      <Modal
        open={!!noteIncident}
        onClose={() => setNoteIncident(null)}
        title="Nota interna"
        description="Las notas internas nunca se muestran en el portal familia."
        footer={(
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setNoteIncident(null)} disabled={noteSaving}>Cancelar</Button>
            <Button size="sm" variant="primary" loading={noteSaving} disabled={!noteBody.trim()} onClick={saveNote}>Agregar nota</Button>
          </div>
        )}
      >
        <div className="px-5 py-4 sm:px-6">
          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Contenido de la nota</span>
            <Textarea className="mt-1" rows={4} value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Detalle de la intervención" autoFocus />
          </label>
        </div>
      </Modal>
    </div>
  )
}

export function EducativaConvivenciaPage() {
  return <ToastProvider><ConvivenciaInner /></ToastProvider>
}
