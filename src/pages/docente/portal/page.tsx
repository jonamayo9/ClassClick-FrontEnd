import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { useAuth } from '@/stores/auth'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

type Tab = 'dashboard' | 'commissions' | 'schedule' | 'planning' | 'grades' | 'exams' | 'availability'

interface TeacherDashboard {
  commissions: number
  subjects: number
  students: number
  draftGrades: number
  publishedPlannings: number
  upcomingClasses: Array<{ commissionName: string; subjectName?: string | null; roomName?: string | null; dayOfWeek: number; startTime: string; endTime: string }>
  notifications: Array<{ id: string; title: string; message: string; isRead: boolean; createdAtUtc: string }>
}

interface TeacherCommission {
  id: string
  name: string
  trainingName?: string | null
  siteName?: string | null
  startDate: string
  endDate: string
  studentCount: number
  subjects: Array<{ id: string; name: string; teacherName?: string | null; weeklyHours?: number | null }>
  schedule: Array<{ id: string; subjectName?: string | null; dayOfWeek: number; startTime: string; endTime: string; roomName?: string | null; modality: string; status: string }>
}

interface ScheduleItem {
  classId: string
  commissionId: string
  commissionName: string
  subjectName?: string | null
  roomName?: string | null
  date: string
  startTime: string
  endTime: string
  modality: string
  status: string
}

interface Planning {
  id: string
  commissionSubjectId: string
  subjectName: string
  title: string
  version: number
  status: string
  academicPeriodId?: string | null
}

interface TopicLog {
  id: string
  subjectName: string
  date: string
  topic: string
  actualProgressPercent?: number | null
  observations?: string | null
}

interface Grade {
  id: string
  commissionEnrollmentId: string
  subjectName: string
  assessmentName: string
  score: number
  maxScore: number
  conceptualValue?: string | null
  status: string
  studentName?: string | null
}

interface StudentRow {
  enrollmentId: string
  studentUserId: string
  fullName: string
  email: string
  status: string
}

interface ExamRow {
  id: string
  boardName: string
  date: string
  startTime: string
  endTime: string
  siteName?: string | null
  roomName?: string | null
  status: string
  subjectName?: string | null
  registrationCount: number
}

const dayNames: Record<number, string> = { 0: 'Domingo', 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado' }
const dateLabel = (value?: string | null) => value ? new Date(value).toLocaleDateString('es-AR') : '—'
const statusBadge = (status: string) => {
  const s = status.toLowerCase()
  if (s.includes('publish') || s.includes('active') || s.includes('approved')) return <Badge variant="success">{status}</Badge>
  if (s.includes('draft') || s.includes('pending') || s.includes('config')) return <Badge variant="warning">{status}</Badge>
  if (s.includes('void') || s.includes('cancel')) return <Badge variant="danger">{status}</Badge>
  return <Badge variant="info">{status}</Badge>
}

export function DocentePortalPage() {
  const slug = useAuth((s) => s.activeCompanySlug ?? '')
  const qc = useQueryClient()
  const location = useLocation()
  const [tab, setTab] = useState<Tab>('dashboard')

  useEffect(() => {
    const path = location.pathname.replace(/\/+$/, '')
    const next: Tab = path.endsWith('/comisiones') ? 'commissions'
      : path.endsWith('/horarios') ? 'schedule'
      : path.endsWith('/planificacion') ? 'planning'
      : path.endsWith('/notas') ? 'grades'
      : path.endsWith('/examenes') ? 'exams'
      : path.endsWith('/disponibilidad') ? 'availability'
      : 'dashboard'
    setTab(next)
  }, [location.pathname])

  const [commissionId, setCommissionId] = useState('')
  const [commissionSubjectId, setCommissionSubjectId] = useState('')
  const [planningTitle, setPlanningTitle] = useState('')
  const [topicDate, setTopicDate] = useState(new Date().toISOString().slice(0, 10))
  const [topicName, setTopicName] = useState('')
  const [topicProgress, setTopicProgress] = useState('')

  const [gradeEnrollmentId, setGradeEnrollmentId] = useState('')
  const [gradeSubjectId, setGradeSubjectId] = useState('')
  const [gradeAssessment, setGradeAssessment] = useState('')
  const [gradeScore, setGradeScore] = useState('')
  const [gradeMax, setGradeMax] = useState('10')
  const [gradePublish, setGradePublish] = useState(false)

  const [absenceType, setAbsenceType] = useState('Other')
  const [absenceStart, setAbsenceStart] = useState('')
  const [absenceEnd, setAbsenceEnd] = useState('')
  const [absenceReason, setAbsenceReason] = useState('')

  const dashboardQuery = useQuery({ queryKey: ['teacher-dashboard', slug], queryFn: () => apiService.get<TeacherDashboard>(`/api/educativa/${slug}/teacher/dashboard`), enabled: !!slug })
  const commissionsQuery = useQuery({ queryKey: ['teacher-commissions', slug], queryFn: () => apiService.get<TeacherCommission[]>(`/api/educativa/${slug}/teacher/commissions`), enabled: !!slug })
  const scheduleQuery = useQuery({
    queryKey: ['teacher-schedule', slug],
    queryFn: () => {
      const now = new Date()
      const to = new Date(); to.setDate(to.getDate() + 30)
      return apiService.get<{ items: ScheduleItem[] }>(`/api/educativa/${slug}/academic/schedule?from=${now.toISOString().slice(0, 10)}&to=${to.toISOString().slice(0, 10)}`)
    },
    enabled: !!slug,
  })
  const planningQuery = useQuery({
    queryKey: ['teacher-plannings', slug, commissionSubjectId],
    queryFn: () => apiService.get<Planning[]>(`/api/educativa/${slug}/academic/plannings?commissionSubjectId=${commissionSubjectId}`),
    enabled: !!slug && !!commissionSubjectId,
  })
  const topicsQuery = useQuery({
    queryKey: ['teacher-topics', slug, commissionSubjectId],
    queryFn: () => apiService.get<TopicLog[]>(`/api/educativa/${slug}/academic/topic-logs?commissionSubjectId=${commissionSubjectId}`),
    enabled: !!slug && !!commissionSubjectId,
  })
  const studentsQuery = useQuery({
    queryKey: ['teacher-students', slug, commissionId],
    queryFn: () => apiService.get<StudentRow[]>(`/api/educativa/${slug}/teacher/commissions/${commissionId}/students`),
    enabled: !!slug && !!commissionId,
  })
  const gradesQuery = useQuery({
    queryKey: ['teacher-grades', slug, commissionId, gradeSubjectId],
    queryFn: () => apiService.get<Grade[]>(`/api/educativa/${slug}/academic/grades?commissionId=${commissionId}${gradeSubjectId ? `&commissionSubjectId=${gradeSubjectId}` : ''}`),
    enabled: !!slug && !!commissionId,
  })
  const examsQuery = useQuery({ queryKey: ['teacher-exams', slug], queryFn: () => apiService.get<ExamRow[]>(`/api/educativa/${slug}/teacher/exams`), enabled: !!slug })
  const availabilityQuery = useQuery({ queryKey: ['teacher-availability', slug], queryFn: () => apiService.get<{ availability: Array<{ id: string; dayOfWeek: number; startTime: string; endTime: string }>; absences: Array<{ id: string; type: string; status: string; startDate: string; endDate: string; reason?: string | null }> }>(`/api/educativa/${slug}/teacher/availability`), enabled: !!slug })

  const selectedCommission = (commissionsQuery.data ?? []).find((c) => c.id === commissionId)
  const subjects = selectedCommission?.subjects ?? []
  const selectedSubject = subjects.find((s) => s.id === commissionSubjectId)

  const invalidate = (keys: string[]) => Promise.all(keys.map((key) => qc.invalidateQueries({ queryKey: [key, slug] })))

  const createPlanning = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/plannings`, { commissionSubjectId, title: planningTitle || 'Planificación' }),
    onSuccess: async () => { setPlanningTitle(''); await invalidate(['teacher-plannings', 'teacher-dashboard']) },
  })
  const createTopic = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/topic-logs`, { commissionSubjectId, date: topicDate, topic: topicName, actualProgressPercent: topicProgress ? Number(topicProgress) : null }),
    onSuccess: async () => { setTopicName(''); setTopicProgress(''); await invalidate(['teacher-topics', 'teacher-dashboard']) },
  })
  const createGrade = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/grades`, {
      commissionEnrollmentId: gradeEnrollmentId,
      commissionSubjectId: gradeSubjectId,
      assessmentName: gradeAssessment,
      score: Number(gradeScore),
      maxScore: Number(gradeMax),
      isPublished: gradePublish,
    }),
    onSuccess: async () => { setGradeAssessment(''); setGradeScore(''); setGradePublish(false); await invalidate(['teacher-grades', 'teacher-dashboard']) },
  })
  const publishGrade = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/academic/grades/${id}/publish`),
    onSuccess: () => invalidate(['teacher-grades', 'teacher-dashboard']),
  })
  const requestAbsence = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/teacher/absences`, { type: absenceType, startDate: absenceStart, endDate: absenceEnd, reason: absenceReason || null }),
    onSuccess: async () => { setAbsenceStart(''); setAbsenceEnd(''); setAbsenceReason(''); await invalidate(['teacher-availability']) },
  })

  const tabs: [Tab, string][] = [
    ['dashboard', 'Inicio'],
    ['commissions', 'Mis cursos'],
    ['schedule', 'Horarios'],
    ['planning', 'Planificación'],
    ['grades', 'Notas'],
    ['exams', 'Exámenes'],
    ['availability', 'Disponibilidad'],
  ]

  const dashboard = dashboardQuery.data

  return (
    <div className="space-y-5">
      <section className="rounded-2xl rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white px-5 py-6 sm:px-8 sm:py-8">
        <p className="text-xs uppercase tracking-[0.3em] text-violet-600 dark:text-violet-400">Portal docente</p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">Mi espacio académico</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Comisiones, planificación, horarios, notas y exámenes asignados.</p>
      </section>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition ${tab === id ? 'bg-violet-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ['Comisiones', dashboard?.commissions ?? '—'],
              ['Materias', dashboard?.subjects ?? '—'],
              ['Alumnos', dashboard?.students ?? '—'],
              ['Notas en borrador', dashboard?.draftGrades ?? '—'],
            ].map(([label, value]) => (
              <Card key={label} className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p><p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{value}</p></Card>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Próximas clases</h3></div>
              {(dashboard?.upcomingClasses ?? []).length === 0 ? <EmptyState icon="🗓️" title="Sin clases próximas" description="No hay horarios en los próximos días." /> : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(dashboard?.upcomingClasses ?? []).map((c, i) => (
                    <div key={`${c.commissionName}-${i}`} className="px-4 py-3">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{c.commissionName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{dayNames[c.dayOfWeek]} {c.startTime} - {c.endTime}{c.subjectName ? ` · ${c.subjectName}` : ''}{c.roomName ? ` · ${c.roomName}` : ''}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Notificaciones</h3></div>
              {(dashboard?.notifications ?? []).length === 0 ? <EmptyState icon="🔔" title="Sin notificaciones" description="No hay novedades." /> : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(dashboard?.notifications ?? []).map((n) => (
                    <div key={n.id} className="px-4 py-3">
                      <div className="flex justify-between gap-2"><p className="font-bold text-slate-800 dark:text-slate-100">{n.title}</p><span className="text-xs text-slate-500 dark:text-slate-400">{dateLabel(n.createdAtUtc)}</span></div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {tab === 'commissions' && (
        <div className="space-y-4">
          {commissionsQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : (commissionsQuery.data ?? []).length === 0 ? <Card><EmptyState icon="🏫" title="Sin comisiones" description="No tenés comisiones asignadas." /></Card> : (
            (commissionsQuery.data ?? []).map((c) => (
              <Card key={c.id} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
                  <div>
                    <p className="text-lg font-black text-slate-900 dark:text-white">{c.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{c.trainingName}{c.siteName ? ` · ${c.siteName}` : ''} · {c.studentCount} alumnos · {dateLabel(c.startDate)} → {dateLabel(c.endDate)}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => { setCommissionId(c.id); setTab('grades') }}>Cargar notas</Button>
                </div>
                <div className="grid gap-4 p-4 md:grid-cols-2">
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Materias</p>
                    <div className="flex flex-wrap gap-2">
                      {c.subjects.map((s) => <Badge key={s.id} variant="violet">{s.name}{s.weeklyHours ? ` · ${s.weeklyHours}h` : ''}</Badge>)}
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Horarios</p>
                    <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {c.schedule.map((s) => <p key={s.id}>{dayNames[s.dayOfWeek]} {s.startTime}-{s.endTime} · {s.subjectName ?? 'Materia'}{s.roomName ? ` · ${s.roomName}` : ''}</p>)}
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'schedule' && (
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Próximos 30 días</h3></div>
          {scheduleQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : (scheduleQuery.data?.items ?? []).length === 0 ? <EmptyState icon="📅" title="Sin clases" description="No hay clases programadas." /> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(scheduleQuery.data?.items ?? []).map((s) => (
                <div key={`${s.classId}-${s.date}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{s.commissionName} · {s.subjectName ?? 'Materia'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{dateLabel(s.date)} · {s.startTime} - {s.endTime}{s.roomName ? ` · ${s.roomName}` : ''}</p>
                  </div>
                  <div className="flex gap-2">{statusBadge(s.status)}<Badge variant="info">{s.modality}</Badge></div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'planning' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-3">
              <Select value={commissionId} onChange={(e) => { setCommissionId(e.target.value); setCommissionSubjectId('') }}>
                <option value="">Comisión</option>
                {(commissionsQuery.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <Select value={commissionSubjectId} onChange={(e) => setCommissionSubjectId(e.target.value)}>
                <option value="">Materia</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
              <Input placeholder="Título de planificación" value={planningTitle} onChange={(e) => setPlanningTitle(e.target.value)} />
            </div>
            <Button className="mt-3" size="sm" variant="primary" disabled={!commissionSubjectId} loading={createPlanning.isPending} onClick={() => createPlanning.mutate()}>Nueva planificación</Button>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Planificaciones de {selectedSubject?.name ?? 'la materia'}</h3></div>
              {(planningQuery.data ?? []).length === 0 ? <EmptyState icon="📝" title="Sin planificaciones" description="Creá la primera planificación." /> : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(planningQuery.data ?? []).map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 px-4 py-3">
                      <div><p className="font-bold text-slate-800 dark:text-slate-100">{p.title}</p><p className="text-xs text-slate-500 dark:text-slate-400">v{p.version}</p></div>
                      {statusBadge(p.status)}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Temas dictados</h3></div>
              <div className="grid gap-2 border-b border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-[1fr_1fr_90px_auto]">
                <Input type="date" value={topicDate} onChange={(e) => setTopicDate(e.target.value)} />
                <Input placeholder="Tema" value={topicName} onChange={(e) => setTopicName(e.target.value)} />
                <Input type="number" placeholder="Avance %" value={topicProgress} onChange={(e) => setTopicProgress(e.target.value)} />
                <Button size="sm" variant="primary" disabled={!commissionSubjectId || !topicName} loading={createTopic.isPending} onClick={() => createTopic.mutate()}>Registrar</Button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(topicsQuery.data ?? []).map((t) => (
                  <div key={t.id} className="px-4 py-3">
                    <div className="flex justify-between gap-2"><p className="font-bold text-slate-800 dark:text-slate-100">{t.topic}</p><span className="text-xs text-slate-500 dark:text-slate-400">{dateLabel(t.date)}</span></div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.subjectName}{t.actualProgressPercent != null ? ` · ${t.actualProgressPercent}%` : ''}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'grades' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-2">
              <Select value={commissionId} onChange={(e) => { setCommissionId(e.target.value); setGradeSubjectId(''); setGradeEnrollmentId('') }}>
                <option value="">Comisión</option>
                {(commissionsQuery.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <Select value={gradeSubjectId} onChange={(e) => setGradeSubjectId(e.target.value)}>
                <option value="">Materia</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <div className="mt-3 grid gap-2 md:grid-cols-6">
              <Select value={gradeEnrollmentId} onChange={(e) => setGradeEnrollmentId(e.target.value)}>
                <option value="">Alumno</option>
                {(studentsQuery.data ?? []).map((s) => <option key={s.enrollmentId} value={s.enrollmentId}>{s.fullName}</option>)}
              </Select>
              <Input placeholder="Evaluación" value={gradeAssessment} onChange={(e) => setGradeAssessment(e.target.value)} />
              <Input type="number" placeholder="Nota" value={gradeScore} onChange={(e) => setGradeScore(e.target.value)} />
              <Input type="number" placeholder="Máx." value={gradeMax} onChange={(e) => setGradeMax(e.target.value)} />
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300"><input type="checkbox" checked={gradePublish} onChange={(e) => setGradePublish(e.target.checked)} /> Publicar</label>
              <Button size="sm" variant="primary" disabled={!gradeEnrollmentId || !gradeSubjectId || !gradeAssessment} loading={createGrade.isPending} onClick={() => createGrade.mutate()}>Cargar nota</Button>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Calificaciones</h3></div>
            {gradesQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (gradesQuery.data ?? []).length === 0 ? <EmptyState icon="📊" title="Sin notas" description="Seleccioná una comisión o cargá la primera nota." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(gradesQuery.data ?? []).map((g) => (
                  <div key={g.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{g.studentName ?? 'Alumno'} · {g.subjectName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{g.assessmentName} · {g.conceptualValue ?? `${g.score}/${g.maxScore}`}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {statusBadge(g.status)}
                      {g.status === 'Draft' && <Button size="sm" variant="outline" onClick={() => publishGrade.mutate(g.id)}>Publicar</Button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'exams' && (
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Mesas y exámenes asignados</h3></div>
          {examsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (examsQuery.data ?? []).length === 0 ? <EmptyState icon="🎓" title="Sin exámenes" description="No tenés mesas asignadas." /> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(examsQuery.data ?? []).map((e) => (
                <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{e.boardName} · {e.subjectName ?? 'Materia'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{dateLabel(e.date)} · {e.startTime}-{e.endTime}{e.siteName ? ` · ${e.siteName}` : ''}{e.roomName ? ` · ${e.roomName}` : ''} · {e.registrationCount} inscriptos</p>
                  </div>
                  {statusBadge(e.status)}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'availability' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Mi disponibilidad</h3></div>
            {(availabilityQuery.data?.availability ?? []).length === 0 ? <EmptyState icon="⏰" title="Sin disponibilidad declarada" description="Administración puede cargar tu disponibilidad en Personal." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(availabilityQuery.data?.availability ?? []).map((a) => (
                  <div key={a.id} className="px-4 py-3 text-sm">{dayNames[a.dayOfWeek]} · {a.startTime} - {a.endTime}</div>
                ))}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Ausencias y licencias</h3></div>
            <div className="grid gap-2 border-b border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-2">
              <Select value={absenceType} onChange={(e) => setAbsenceType(e.target.value)}>
                <option value="Vacation">Vacaciones</option>
                <option value="SickLeave">Licencia médica</option>
                <option value="PersonalLeave">Licencia personal</option>
                <option value="Training">Capacitación</option>
                <option value="Other">Otra</option>
              </Select>
              <Input type="date" value={absenceStart} onChange={(e) => setAbsenceStart(e.target.value)} />
              <Input type="date" value={absenceEnd} onChange={(e) => setAbsenceEnd(e.target.value)} />
              <Input placeholder="Motivo" value={absenceReason} onChange={(e) => setAbsenceReason(e.target.value)} />
              <Button size="sm" variant="primary" disabled={!absenceStart || !absenceEnd} loading={requestAbsence.isPending} onClick={() => requestAbsence.mutate()}>Solicitar</Button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(availabilityQuery.data?.absences ?? []).map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 px-4 py-3">
                  <div><p className="font-bold text-slate-800 dark:text-slate-100">{a.type}</p><p className="text-xs text-slate-500 dark:text-slate-400">{dateLabel(a.startDate)} → {dateLabel(a.endDate)}{a.reason ? ` · ${a.reason}` : ''}</p></div>
                  {statusBadge(a.status)}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'dashboard' && (
        <Card className="flex flex-wrap gap-4 p-4">
          <Link to="/docente/asistencia" className="text-sm font-bold text-violet-600 hover:underline dark:text-violet-300">Ir a tomar asistencia →</Link>
          <Link to="/docente/video" className="text-sm font-bold text-violet-600 hover:underline dark:text-violet-300">Ir a videollamadas →</Link>
        </Card>
      )}
    </div>
  )
}
