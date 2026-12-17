import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import { useAuth } from '@/stores/auth'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

type Tab = 'subjects' | 'grades' | 'requirements' | 'exams'

interface Summary {
  enrollments: Array<{
    enrollmentId: string
    trainingName?: string | null
    commissionName: string
    siteName?: string | null
    status: string
    attendancePercent: number
    average: number | null
    subjects: Array<{
      id: string
      name: string
      teacherName?: string | null
      weeklyHours?: number | null
      schedule: Array<{ dayOfWeek: number; startTime: string; endTime: string; roomName?: string | null; modality: string }>
    }>
    grades: Array<{ id: string; subjectName: string; assessmentName: string; score: number; maxScore: number; conceptualValue?: string | null; status: string; isAbsent: boolean; publishedAtUtc?: string | null }>
  }>
  schedule: Array<{ classId: string; commissionId: string; subjectName?: string | null; dayOfWeek: number; startTime: string; endTime: string; roomName?: string | null; modality: string }>
}

interface RequirementRow {
  enrollmentId: string
  commissionName: string
  subjectId: string
  subjectName?: string | null
  eligible: boolean
  pending: Array<{ type: string; message: string }>
}

interface ExamData {
  registrations: Array<{ id: string; boardId: string; subjectName?: string | null; date: string; startTime: string; status: string; resultScore?: number | null; passed?: boolean | null }>
  openBoards: Array<{
    id: string
    name: string
    date: string
    startTime: string
    endTime: string
    siteName?: string | null
    roomName?: string | null
    subjects: Array<{ id: string; subjectName?: string | null; passingScore?: number | null; capacity?: number | null; registeredCount: number; alreadyRegistered: boolean }>
  }>
}

const dayNames: Record<number, string> = { 0: 'Domingo', 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado' }
const dateLabel = (value?: string | null) => value ? new Date(value).toLocaleDateString('es-AR') : '—'
const statusBadge = (status: string) => {
  const s = status.toLowerCase()
  if (s.includes('passed') || s.includes('approved') || s.includes('publish')) return <Badge variant="success">{status}</Badge>
  if (s.includes('failed') || s.includes('absent')) return <Badge variant="danger">{status}</Badge>
  return <Badge variant="warning">{status}</Badge>
}

export function EstudianteAcademicoPage() {
  const slug = useAuth((s) => s.activeCompanySlug ?? '')
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('subjects')

  const summaryQuery = useQuery({ queryKey: ['student-academic-summary', slug], queryFn: () => apiService.get<Summary>(`/api/educativa/student/${slug}/academic/summary`), enabled: !!slug })
  const requirementsQuery = useQuery({ queryKey: ['student-academic-requirements', slug], queryFn: () => apiService.get<RequirementRow[]>(`/api/educativa/student/${slug}/academic/requirements`), enabled: !!slug && tab === 'requirements' })
  const examsQuery = useQuery({ queryKey: ['student-academic-exams', slug], queryFn: () => apiService.get<ExamData>(`/api/educativa/student/${slug}/academic/exams`), enabled: !!slug && tab === 'exams' })

  const registerExam = useMutation({
    mutationFn: (subjectId: string) => apiService.post(`/api/educativa/student/${slug}/academic/exams/${subjectId}/register`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['student-academic-exams', slug] }),
  })

  const summary = summaryQuery.data
  const tabs: [Tab, string][] = [['subjects', 'Mis materias'], ['grades', 'Calificaciones'], ['requirements', 'Correlatividades'], ['exams', 'Exámenes']]

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-300">Mi académico</p>
        <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">Materias, notas y exámenes</h1>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition ${tab === id ? 'bg-violet-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'subjects' && (summaryQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : !summary || summary.enrollments.length === 0 ? <Card><EmptyState icon="📚" title="Sin materias" description="No tenés formaciones activas." /></Card> : (
        <div className="space-y-4">
          {summary.enrollments.map((e) => (
            <Card key={e.enrollmentId} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
                <div>
                  <p className="font-black text-slate-900 dark:text-white">{e.trainingName ?? 'Formación'}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{e.commissionName}{e.siteName ? ` · ${e.siteName}` : ''}</p>
                </div>
                <div className="flex gap-2">
                  <Badge variant="success">Asistencia {e.attendancePercent}%</Badge>
                  {e.average != null && <Badge variant="violet">Promedio {e.average}</Badge>}
                </div>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {e.subjects.map((s) => (
                  <div key={s.id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{s.name}</p>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{s.teacherName ?? 'Docente a asignar'}{s.weeklyHours ? ` · ${s.weeklyHours} h/sem` : ''}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
                      {s.schedule.map((c, i) => <span key={i} className="rounded-lg bg-slate-50 px-2 py-1 dark:bg-slate-800">{dayNames[c.dayOfWeek]} {c.startTime}-{c.endTime}{c.roomName ? ` · ${c.roomName}` : ''}</span>)}
                      {s.schedule.length === 0 && <span>Sin horario asignado.</span>}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      ))}

      {tab === 'grades' && (summaryQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : !summary || summary.enrollments.length === 0 ? <Card><EmptyState icon="📊" title="Sin calificaciones" description="No hay notas publicadas." /></Card> : (
        <div className="space-y-4">
          {summary.enrollments.map((e) => (
            <Card key={e.enrollmentId} className="overflow-hidden">
              <div className="border-b border-slate-200 p-4 dark:border-slate-800">
                <p className="font-black text-slate-900 dark:text-white">{e.trainingName} · {e.commissionName}</p>
                {e.average != null && <p className="text-xs text-slate-500 dark:text-slate-400">Promedio ponderado: {e.average}</p>}
              </div>
              {e.grades.length === 0 ? <EmptyState icon="📝" title="Sin notas publicadas" description="La institución todavía no publicó calificaciones." /> : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {e.grades.map((g) => (
                    <div key={g.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">{g.subjectName} · {g.assessmentName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{dateLabel(g.publishedAtUtc)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {g.isAbsent && <Badge variant="danger">Ausente</Badge>}
                        <span className="font-black text-slate-900 dark:text-white">{g.conceptualValue ?? `${g.score}/${g.maxScore}`}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      ))}

      {tab === 'requirements' && (requirementsQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : (requirementsQuery.data ?? []).length === 0 ? <Card><EmptyState icon="✅" title="Sin correlatividades pendientes" description="No hay requisitos configurados o están cumplidos." /></Card> : (
        <div className="space-y-3">
          {(requirementsQuery.data ?? []).map((r) => (
            <Card key={`${r.enrollmentId}-${r.subjectId}`} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-100">{r.subjectName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{r.commissionName}</p>
                </div>
                <Badge variant={r.eligible ? 'success' : 'warning'}>{r.eligible ? 'Cumple' : 'Pendiente'}</Badge>
              </div>
              {r.pending.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-xs text-rose-700 dark:text-rose-400">
                  {r.pending.map((p, i) => <li key={i}>{p.message}</li>)}
                </ul>
              )}
            </Card>
          ))}
        </div>
      ))}

      {tab === 'exams' && (examsQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : (
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Mis inscripciones</h3></div>
            {(examsQuery.data?.registrations ?? []).length === 0 ? <EmptyState icon="🎓" title="Sin exámenes" description="No tenés inscripciones a mesas." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(examsQuery.data?.registrations ?? []).map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{r.subjectName ?? 'Materia'}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{dateLabel(r.date)} · {r.startTime}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {statusBadge(r.status)}
                      {r.resultScore != null && <span className="font-black">{r.resultScore}</span>}
                      {r.passed === true && <Badge variant="success">Aprobado</Badge>}
                      {r.passed === false && <Badge variant="danger">Desaprobado</Badge>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Mesas abiertas</h3></div>
            {(examsQuery.data?.openBoards ?? []).length === 0 ? <EmptyState icon="📅" title="Sin mesas abiertas" description="No hay convocatorias disponibles." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(examsQuery.data?.openBoards ?? []).map((b) => (
                  <div key={b.id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{b.name}</p>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{dateLabel(b.date)} · {b.startTime}-{b.endTime}{b.siteName ? ` · ${b.siteName}` : ''}</span>
                    </div>
                    <div className="mt-2 space-y-2">
                      {b.subjects.map((s) => (
                        <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                          <div>
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{s.subjectName ?? 'Materia'}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Aprueba {s.passingScore ?? 6}{s.capacity ? ` · ${s.registeredCount}/${s.capacity}` : ''}</p>
                          </div>
                          {s.alreadyRegistered ? <Badge variant="success">Inscripto</Badge> : (
                            <Button size="sm" variant="primary" loading={registerExam.isPending} onClick={() => registerExam.mutate(s.id)}>Inscribirme</Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ))}
    </div>
  )
}
