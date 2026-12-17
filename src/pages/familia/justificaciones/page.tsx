import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { EmptyState } from '@/components/ui/empty-state'
import { ToastProvider, useToast } from '@/components/ui/toast'

interface Justification {
  id: string; fromDate: string; toDate: string; type: string; reason: string; status: string
  hasAttachment: boolean; reviewNote?: string | null; affectedAttendanceCount: number
}

function FamiliaJustificacionesInner() {
  const { companySlug, studentId } = useParams<{ companySlug: string; studentId: string }>()
  const slug = companySlug ?? ''
  const child = studentId ?? ''
  const qc = useQueryClient()
  const toast = useToast()
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [type, setType] = useState('1')
  const [reason, setReason] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)

  const query = useQuery({
    queryKey: ['family-justifications', slug, child],
    queryFn: () => apiService.get<Justification[]>(`/api/educativa/family/${slug}/children/${child}/attendance-justifications`),
    enabled: !!slug && !!child,
  })
  const rows = query.data ?? []

  async function create() {
    if (!fromDate || !toDate || !reason.trim()) return
    setSaving(true)
    try {
      const form = new FormData()
      form.append('fromDate', fromDate); form.append('toDate', toDate)
      form.append('type', type); form.append('reason', reason)
      if (file) form.append('attachment', file)
      await apiService.postForm(`/api/educativa/family/${slug}/children/${child}/attendance-justifications`, form)
      await qc.invalidateQueries({ queryKey: ['family-justifications', slug, child] })
      setFromDate(''); setToDate(''); setReason(''); setFile(null)
      toast('Justificación enviada.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo enviar.', 'error') }
    finally { setSaving(false) }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Justificaciones</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Solicitudes del alumno con adjunto, historial y observaciones.</p>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Desde
            <Input className="mt-1" type="date" value={fromDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setFromDate(e.target.value)} />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Hasta
            <Input className="mt-1" type="date" value={toDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setToDate(e.target.value)} />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Tipo
            <Select className="mt-1" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="1">Médica</option><option value="2">Personal</option><option value="3">Institucional</option><option value="4">Otra</option>
            </Select>
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Motivo
            <textarea className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Adjunto
            <input className="mt-1 block w-full text-sm" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
        </div>
        <div className="mt-3 flex justify-end"><Button loading={saving} disabled={!fromDate || !toDate || !reason.trim()} onClick={create}>Enviar solicitud</Button></div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="border-b p-4 dark:border-slate-800"><h2 className="font-black">Historial</h2></div>
        {rows.length === 0 ? <EmptyState title="Sin solicitudes" description="Todavía no hay justificaciones." /> : (
          <div className="divide-y dark:divide-slate-800">
            {rows.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div><p className="font-bold">{new Date(r.fromDate).toLocaleDateString('es-AR')} → {new Date(r.toDate).toLocaleDateString('es-AR')}</p><p className="text-xs text-slate-500 dark:text-slate-400">{r.type} · {r.reason}{r.hasAttachment ? ' · Adjunto' : ''}</p>{r.reviewNote && <p className="text-xs text-slate-500 dark:text-slate-400">Observación: {r.reviewNote}</p>}</div>
                <div className="flex items-center gap-2"><Badge variant={r.status === 'Approved' ? 'success' : r.status === 'Rejected' ? 'danger' : 'warning'}>{r.status}</Badge>{r.status === 'Approved' && <span className="text-xs text-slate-500 dark:text-slate-400">{r.affectedAttendanceCount} faltas</span>}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

export function FamiliaJustificacionesPage() {
  return <ToastProvider><FamiliaJustificacionesInner /></ToastProvider>
}
