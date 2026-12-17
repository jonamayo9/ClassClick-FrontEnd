import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { EmptyState } from '@/components/ui/empty-state'
import { Spinner } from '@/components/ui/spinner'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { fmtDate, type EducativaCommission, type PagedResult } from '../types'

interface ReportCard {
  id: string
  studentUserId: string
  studentName: string
  commissionId: string
  commissionName: string
  academicPeriodId?: string | null
  periodName?: string | null
  version: number
  status: string
  replacesReportCardId?: string | null
  rectificationReason?: string | null
  issuedAtUtc: string
  issuedByName: string
  supersededAtUtc?: string | null
  supersededReason?: string | null
  average?: number | null
  gradeCount: number
}

interface ReportCardDetail extends ReportCard {
  institutionName: string
  studentDni?: string | null
  trainingName?: string | null
  observations?: string | null
  items: Array<{ subjectName: string; assessmentName: string; score: number; maxScore: number; conceptualValue?: string | null; isFinal: boolean; isAbsent: boolean; isRectified: boolean; periodName?: string | null }>
}

interface Cycle { id: string; name: string; year: number; periods: Array<{ id: string; name: string }> }
interface Enrollment { id: string; userId: string; studentName: string; status: string }

function BoletinesInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const toast = useToast()

  const [commissionId, setCommissionId] = useState('')
  const [studentId, setStudentId] = useState('')
  const [periodId, setPeriodId] = useState('')
  const [rectificationReason, setRectificationReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [detail, setDetail] = useState<ReportCardDetail | null>(null)

  const commissionsQuery = useQuery({
    queryKey: ['academic-report-card-commissions', slug],
    queryFn: () => apiService.get<PagedResult<EducativaCommission>>(`/api/educativa/${slug}/commissions?page=1&pageSize=200`),
    enabled: !!slug,
  })

  const enrollmentsQuery = useQuery({
    queryKey: ['academic-report-card-enrollments', slug, commissionId],
    queryFn: () => apiService.get<Enrollment[]>(`/api/educativa/${slug}/commissions/${commissionId}/enrollments`),
    enabled: !!slug && !!commissionId,
  })

  const cyclesQuery = useQuery({
    queryKey: ['academic-report-card-cycles', slug],
    queryFn: () => apiService.get<Cycle[]>(`/api/educativa/${slug}/academic/cycles`),
    enabled: !!slug,
  })

  const cardsQuery = useQuery({
    queryKey: ['academic-report-cards', slug, commissionId],
    queryFn: () => apiService.get<ReportCard[]>(`/api/educativa/${slug}/academic/report-cards?includeSuperseded=true${commissionId ? `&commissionId=${commissionId}` : ''}`),
    enabled: !!slug,
  })

  const commissions = commissionsQuery.data?.items ?? []
  const students = (enrollmentsQuery.data ?? []).filter((e) => e.status !== 'Cancelled')
  const periods = (cyclesQuery.data ?? []).flatMap((c) => c.periods.map((p) => ({ ...p, cycle: c.name })))
  const cards = cardsQuery.data ?? []

  const invalidate = () => qc.invalidateQueries({ queryKey: ['academic-report-cards', slug] })

  async function issue() {
    if (!commissionId || !studentId) return
    setSaving(true)
    try {
      const created = await apiService.post<ReportCardDetail>(`/api/educativa/${slug}/academic/report-cards`, {
        commissionId,
        studentUserId: studentId,
        academicPeriodId: periodId || null,
        rectificationReason: rectificationReason || null,
      })
      toast(created.version > 1 ? `Boletín rectificado (v${created.version}).` : 'Boletín emitido.', 'success')
      setRectificationReason('')
      await invalidate()
      setDetail(created)
    } catch (err) {
      toast(getApiError(err) || 'No se pudo emitir el boletín.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function openDetail(id: string) {
    try {
      setDetail(await apiService.get<ReportCardDetail>(`/api/educativa/${slug}/academic/report-cards/${id}`))
    } catch (err) {
      toast(getApiError(err) || 'No se pudo abrir el boletín.', 'error')
    }
  }

  async function downloadPdf(card: ReportCard) {
    try {
      const blob = await apiService.getBlob(`/api/educativa/${slug}/academic/report-cards/${card.id}/pdf`)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `boletin-${card.studentName.replace(/\s+/g, '-').toLowerCase()}-v${card.version}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast(getApiError(err) || 'No se pudo descargar el PDF.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Boletines</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Emisión versionada, rectificaciones auditadas y PDF real.</p>
      </div>

      <Card className="p-4">
        <h2 className="font-black text-slate-800 dark:text-white">Emitir boletín</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-4">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Comisión
            <Select className="mt-1" value={commissionId} onChange={(e) => { setCommissionId(e.target.value); setStudentId('') }}>
              <option value="">Seleccionar…</option>
              {commissions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Alumno
            <Select className="mt-1" value={studentId} onChange={(e) => setStudentId(e.target.value)} disabled={!commissionId}>
              <option value="">Seleccionar…</option>
              {students.map((s) => <option key={s.userId} value={s.userId}>{s.studentName}</option>)}
            </Select>
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Período
            <Select className="mt-1" value={periodId} onChange={(e) => setPeriodId(e.target.value)}>
              <option value="">Todos / anual</option>
              {periods.map((p) => <option key={p.id} value={p.id}>{p.cycle} · {p.name}</option>)}
            </Select>
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Motivo de rectificación
            <input className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={rectificationReason} onChange={(e) => setRectificationReason(e.target.value)} placeholder="Sólo si ya existe un boletín" />
          </label>
        </div>
        <div className="mt-3 flex justify-end">
          <Button loading={saving} disabled={!commissionId || !studentId} onClick={issue}>Emitir boletín</Button>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
          <h2 className="font-black text-slate-800 dark:text-white">Boletines emitidos</h2>
          <Select value={commissionId} onChange={(e) => setCommissionId(e.target.value)} className="w-64">
            <option value="">Todas las comisiones</option>
            {commissions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        {cardsQuery.isLoading ? <div className="p-8"><Spinner /></div> : cards.length === 0 ? (
          <EmptyState title="Sin boletines" description="Emití el primer boletín para una comisión con notas publicadas." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  <th className="px-4 py-3">Alumno</th>
                  <th className="px-4 py-3">Comisión</th>
                  <th className="px-4 py-3">Período</th>
                  <th className="px-4 py-3 text-center">Versión</th>
                  <th className="px-4 py-3 text-center">Estado</th>
                  <th className="px-4 py-3">Emitido</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {cards.map((c) => (
                  <tr key={c.id} className="bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3 font-semibold">{c.studentName}</td>
                    <td className="px-4 py-3">{c.commissionName}</td>
                    <td className="px-4 py-3">{c.periodName ?? 'Anual'}</td>
                    <td className="px-4 py-3 text-center">v{c.version}</td>
                    <td className="px-4 py-3 text-center"><Badge variant={c.status === 'Issued' ? 'success' : 'default'}>{c.status === 'Issued' ? 'Emitido' : 'Reemplazado'}</Badge></td>
                    <td className="px-4 py-3">{fmtDate(c.issuedAtUtc)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => openDetail(c.id)}>Ver</Button>
                        <Button variant="outline" size="sm" onClick={() => downloadPdf(c)}>PDF</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail ? `Boletín v${detail.version} · ${detail.studentName}` : ''} className="sm:max-w-3xl">
        {detail && (
          <div className="space-y-3">
            <div className="text-sm text-slate-600 dark:text-slate-300">
              <p><b>{detail.institutionName}</b></p>
              <p>{detail.trainingName ?? 'Formación'} · {detail.commissionName} · {detail.periodName ?? 'Anual'}</p>
              {detail.rectificationReason && <p className="mt-1 text-orange-600">Rectificación: {detail.rectificationReason}</p>}
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
              <table className="w-full text-sm">
                <thead><tr className="bg-slate-50 text-left text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400"><th className="px-3 py-2">Materia</th><th className="px-3 py-2">Evaluación</th><th className="px-3 py-2 text-center">Nota</th><th className="px-3 py-2 text-center">Máx.</th><th className="px-3 py-2">Estado</th></tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {detail.items.map((i, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2">{i.subjectName}</td>
                      <td className="px-3 py-2">{i.assessmentName}</td>
                      <td className="px-3 py-2 text-center">{i.isAbsent ? 'Ausente' : i.score}</td>
                      <td className="px-3 py-2 text-center">{i.maxScore}</td>
                      <td className="px-3 py-2">{i.isRectified ? 'Rectificada' : i.isFinal ? 'Final' : 'Publicada'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500 dark:text-slate-400">{detail.gradeCount} notas · Promedio {detail.average ?? '—'}</p>
              <Button onClick={() => downloadPdf(detail)}>Descargar PDF</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export function EducativaBoletinesPage() {
  return <ToastProvider><BoletinesInner /></ToastProvider>
}
