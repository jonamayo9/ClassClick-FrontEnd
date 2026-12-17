import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { EmptyState } from '@/components/ui/empty-state'
import { ToastProvider, useToast } from '@/components/ui/toast'

interface Justification {
  id: string
  studentUserId: string
  studentName: string
  fromDate: string
  toDate: string
  type: string
  reason: string
  status: string
  hasAttachment: boolean
  attachmentName?: string | null
  reviewNote?: string | null
  affectedAttendanceCount: number
  createdAtUtc: string
}

function JustificacionesInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const toast = useToast()
  const [status, setStatus] = useState('Pending')

  const query = useQuery({
    queryKey: ['justifications', slug, status],
    queryFn: () => apiService.get<Justification[]>(`/api/educativa/${slug}/attendance-justifications${status ? `?status=${status}` : ''}`),
    enabled: !!slug,
  })

  const rows = query.data ?? []

  async function review(row: Justification, approve: boolean) {
    const note = window.prompt(approve ? 'Nota de aprobación (opcional)' : 'Motivo del rechazo') ?? ''
    if (!approve && !note.trim()) return
    try {
      await apiService.post(`/api/educativa/${slug}/attendance-justifications/${row.id}/review`, { approve, note })
      await qc.invalidateQueries({ queryKey: ['justifications', slug] })
      toast(approve ? 'Justificación aprobada.' : 'Justificación rechazada.', 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudo revisar.', 'error')
    }
  }

  async function download(row: Justification) {
    try {
      const blob = await apiService.getBlob(`/api/educativa/${slug}/attendance-justifications/${row.id}/attachment`)
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank', 'noopener')
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (err) {
      toast(getApiError(err) || 'No se pudo descargar el adjunto.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Justificaciones de asistencia</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Rangos multi-día con adjuntos. Al aprobar sólo se justifican ausencias ya registradas.</p>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
          <h2 className="font-black text-slate-800 dark:text-white">Solicitudes</h2>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-56">
            <option value="">Todas</option>
            <option value="Pending">Pendientes</option>
            <option value="Approved">Aprobadas</option>
            <option value="Rejected">Rechazadas</option>
          </Select>
        </div>
        {query.isLoading ? <p className="p-4 text-sm text-slate-500 dark:text-slate-400">Cargando…</p> : rows.length === 0 ? (
          <EmptyState title="Sin justificaciones" description="No hay solicitudes para el filtro seleccionado." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  <th className="px-4 py-3">Alumno</th>
                  <th className="px-4 py-3">Rango</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Motivo</th>
                  <th className="px-4 py-3 text-center">Estado</th>
                  <th className="px-4 py-3 text-center">Ausencias</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {rows.map((row) => (
                  <tr key={row.id} className="bg-white dark:bg-slate-900">
                    <td className="px-4 py-3 font-semibold">{row.studentName}</td>
                    <td className="px-4 py-3">{row.fromDate} → {row.toDate}</td>
                    <td className="px-4 py-3">{row.type}</td>
                    <td className="max-w-xs px-4 py-3 text-slate-500 dark:text-slate-400">{row.reason}</td>
                    <td className="px-4 py-3 text-center"><Badge variant={row.status === 'Approved' ? 'success' : row.status === 'Rejected' ? 'danger' : 'warning'}>{row.status}</Badge></td>
                    <td className="px-4 py-3 text-center">{row.affectedAttendanceCount}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {row.hasAttachment && <Button variant="outline" size="sm" onClick={() => download(row)}>Adjunto</Button>}
                        {row.status === 'Pending' && (
                          <>
                            <Button size="sm" onClick={() => review(row, true)}>Aprobar</Button>
                            <Button variant="danger" size="sm" onClick={() => review(row, false)}>Rechazar</Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

export function EducativaJustificacionesPage() {
  return <ToastProvider><JustificacionesInner /></ToastProvider>
}
