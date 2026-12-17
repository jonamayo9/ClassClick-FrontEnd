import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { DatePicker } from '@/components/ui/date-picker'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { fmtDate, type EducativaCommission, type EducativaTraining, type PagedResult } from '../types'

type Tab = 'subjects' | 'plans' | 'cycles' | 'calendar' | 'rooms' | 'planning' | 'grades' | 'exams' | 'reports' | 'alerts'

interface Subject { id: string; name: string; code?: string | null; description?: string | null; isActive: boolean; planCount: number; commissionCount: number }
interface Plan { id: string; trainingId?: string | null; trainingName?: string | null; trainingLevelId?: string | null; trainingLevelName?: string | null; name: string; levelName?: string | null; version: number; status: string; subjectCount: number; effectiveFrom?: string | null; effectiveTo?: string | null }
interface PlanSubject { id: string; academicSubjectId: string; academicSubjectName: string; weeklyHours?: number | null; passingScore: number; minimumAttendancePercent: number; prerequisites: Prerequisite[] }
interface Prerequisite { id: string; requiredStudyPlanSubjectId?: string | null; requiredSubjectName?: string | null; type: string; scope: string; minimumValue?: number | null; description?: string | null }
interface Cycle { id: string; name: string; year: number; startDate: string; endDate: string; status: string; periods: Period[] }
interface Period { id: string; name: string; type: string; sequence: number; startDate: string; endDate: string; status: string }
interface CalendarEntry { id: string; name: string; type: string; startDate: string; endDate?: string | null; isAllDay: boolean; siteName?: string | null; notes?: string | null }
interface Room { id: string; siteId: string; siteName: string; name: string; code: string; type: string; capacity: number; isActive: boolean }
interface Site { id: string; name: string; isActive: boolean }
interface Planning { id: string; commissionSubjectId: string; subjectName: string; title: string; version: number; status: string; academicPeriodId?: string | null }
interface TopicLog { id: string; subjectName: string; date: string; topic: string; actualProgressPercent?: number | null; teacherName: string; observations?: string | null }
interface Grade { id: string; commissionEnrollmentId: string; subjectName: string; assessmentName: string; score: number; maxScore: number; conceptualValue?: string | null; status: string; isPublished: boolean; studentName?: string | null; originalScore?: number | null; rectificationReason?: string | null }
interface ExamBoard { id: string; name: string; date: string; startTime: string; endTime: string; status: string; siteId?: string | null; siteName?: string | null; roomId?: string | null; roomName?: string | null; subjects: ExamSubject[] }
interface ExamSubject { id: string; academicSubjectName?: string | null; passingScore?: number | null; capacity?: number | null }
interface ExamRegistration { id: string; examBoardSubjectId: string; studentUserId: string; studentName: string; status: string; registeredAtUtc: string; resultScore?: number | null; resultConceptualValue?: string | null; passed?: boolean | null; resultPublishedAtUtc?: string | null; notes?: string | null }
interface Performance { averageGrade: number; approvalRate: number; attendanceRate: number; publishedGrades: number; students: number; atRiskStudents: number; rows: PerformanceRow[] }
interface PerformanceRow { studentName?: string | null; commissionName?: string | null; subjectName?: string | null; teacherName?: string | null; siteName?: string | null; averageGrade: number; attendanceRate: number; gradeCount: number; failedCount: number }
interface PlanningProgress { commissionSubjectId: string; subjectName: string; commissionName: string; siteName?: string | null; teacherName?: string | null; progressPercent: number; topicLogs: number; hasPublishedPlanning: boolean }
interface AcademicAlertRow { id: string; studentUserId: string; studentName: string; type: string; severity: string; title: string; message: string; isResolved: boolean; createdAtUtc: string; resolvedAtUtc?: string | null }

const statusBadge = (status: string) => {
  const s = status.toLowerCase()
  if (s.includes('active') || s.includes('publish') || s.includes('approved')) return <Badge variant="success">{status}</Badge>
  if (s.includes('close') || s.includes('archive') || s.includes('void')) return <Badge variant="default">{status}</Badge>
  if (s.includes('configuration') || s.includes('draft') || s.includes('pending')) return <Badge variant="warning">{status}</Badge>
  return <Badge variant="info">{status}</Badge>
}

export function EducativaAcademicPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('subjects')

  const [subjectName, setSubjectName] = useState('')
  const [subjectCode, setSubjectCode] = useState('')
  const [planName, setPlanName] = useState('')
  const [planLevel, setPlanLevel] = useState('')
  const [planTrainingId, setPlanTrainingId] = useState('')
  const [planTrainingLevelId, setPlanTrainingLevelId] = useState('')
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [planSubjectId, setPlanSubjectId] = useState('')
  const [prereqSubjectId, setPrereqSubjectId] = useState('')
  const [prereqType, setPrereqType] = useState('SubjectApproved')

  const [cycleName, setCycleName] = useState('')
  const [cycleYear, setCycleYear] = useState(String(new Date().getFullYear()))
  const [cycleStart, setCycleStart] = useState('')
  const [cycleEnd, setCycleEnd] = useState('')
  const [selectedCycle, setSelectedCycle] = useState<Cycle | null>(null)
  const [periodName, setPeriodName] = useState('')
  const [periodType, setPeriodType] = useState('Semester')
  const [periodStart, setPeriodStart] = useState('')
  const [periodEnd, setPeriodEnd] = useState('')

  const [calendarType, setCalendarType] = useState('Holiday')
  const [calendarName, setCalendarName] = useState('')
  const [calendarStart, setCalendarStart] = useState('')
  const [calendarEnd, setCalendarEnd] = useState('')
  const [calendarSite, setCalendarSite] = useState('')

  const [roomSite, setRoomSite] = useState('')
  const [roomName, setRoomName] = useState('')
  const [roomCode, setRoomCode] = useState('')
  const [roomCapacity, setRoomCapacity] = useState('30')
  const [roomType, setRoomType] = useState('Classroom')

  const [commissionId, setCommissionId] = useState('')
  const [commissionSubjectId, setCommissionSubjectId] = useState('')
  const [planningTitle, setPlanningTitle] = useState('')
  const [compareA, setCompareA] = useState('')
  const [compareB, setCompareB] = useState('')
  const [topicDate, setTopicDate] = useState(new Date().toISOString().slice(0, 10))
  const [topicName, setTopicName] = useState('')
  const [topicProgress, setTopicProgress] = useState('')

  const [gradeCommissionId, setGradeCommissionId] = useState('')
  const [gradeSubjectId, setGradeSubjectId] = useState('')
  const [grades, setGrades] = useState<Grade[]>([])

  const [boardName, setBoardName] = useState('')
  const [boardDate, setBoardDate] = useState('')
  const [boardStart, setBoardStart] = useState('09:00')
  const [boardEnd, setBoardEnd] = useState('11:00')
  const [boardSite, setBoardSite] = useState('')
  const [selectedBoard, setSelectedBoard] = useState<ExamBoard | null>(null)
  const [boardSubjectId, setBoardSubjectId] = useState('')
  const [boardPassing, setBoardPassing] = useState('6')
  const [registrationSubjectId, setRegistrationSubjectId] = useState('')
  const [registrationStudentSearch, setRegistrationStudentSearch] = useState('')
  const [registrationStudentId, setRegistrationStudentId] = useState('')
  const [resultScores, setResultScores] = useState<Record<string, string>>({})
  const [actFor, setActFor] = useState<string | null>(null)
  const [alertIncludeResolved, setAlertIncludeResolved] = useState(false)

  const subjectsQuery = useQuery({ queryKey: ['academic-subjects', slug], queryFn: () => apiService.get<Subject[]>(`/api/educativa/${slug}/academic/subjects?includeInactive=true`), enabled: !!slug })
  const plansQuery = useQuery({ queryKey: ['academic-plans', slug], queryFn: () => apiService.get<Plan[]>(`/api/educativa/${slug}/academic/study-plans?includeArchived=true`), enabled: !!slug })
  const trainingsQuery = useQuery({ queryKey: ['academic-plan-trainings', slug], queryFn: () => apiService.get<PagedResult<EducativaTraining>>(`/api/educativa/${slug}/trainings?pageSize=200`), enabled: !!slug && tab === 'plans' })
  const planLevelsQuery = useQuery({ queryKey: ['academic-plan-levels', slug, planTrainingId], queryFn: () => apiService.get<Array<{ id: string; name: string; sequence: number }>>(`/api/educativa/${slug}/trainings/${planTrainingId}/levels`), enabled: !!slug && !!planTrainingId })
  const planTrainings = trainingsQuery.data?.items ?? []
  const planDetailQuery = useQuery({
    queryKey: ['academic-plan-detail', slug, selectedPlan?.id],
    queryFn: () => apiService.get<{ subjects: PlanSubject[] }>(`/api/educativa/${slug}/academic/study-plans/${selectedPlan!.id}`),
    enabled: !!slug && !!selectedPlan,
  })
  const cyclesQuery = useQuery({ queryKey: ['academic-cycles', slug], queryFn: () => apiService.get<Cycle[]>(`/api/educativa/${slug}/academic/cycles?includeInactive=true`), enabled: !!slug })
  const sitesQuery = useQuery({ queryKey: ['academic-sites', slug], queryFn: () => apiService.get<Site[]>(`/api/educativa/${slug}/sites?includeInactive=false`), enabled: !!slug })
  const calendarQuery = useQuery({ queryKey: ['academic-calendar', slug], queryFn: () => apiService.get<CalendarEntry[]>(`/api/educativa/${slug}/academic/calendar`), enabled: !!slug })
  const roomsQuery = useQuery({ queryKey: ['academic-rooms', slug], queryFn: () => apiService.get<Room[]>(`/api/educativa/${slug}/academic/rooms?includeInactive=true`), enabled: !!slug })
  const commissionsQuery = useQuery({ queryKey: ['academic-commissions', slug], queryFn: () => apiService.get<EducativaCommission[]>(`/api/educativa/${slug}/commissions`), enabled: !!slug })
  const commissionSubjectsQuery = useQuery({
    queryKey: ['academic-commission-subjects', slug, commissionId],
    queryFn: () => apiService.get<Array<{ id: string; name: string }>>(`/api/educativa/${slug}/commissions/${commissionId}/subjects`),
    enabled: !!slug && !!commissionId,
  })
  const planningsQuery = useQuery({
    queryKey: ['academic-plannings', slug, commissionSubjectId],
    queryFn: () => apiService.get<Planning[]>(`/api/educativa/${slug}/academic/plannings?commissionSubjectId=${commissionSubjectId}`),
    enabled: !!slug && !!commissionSubjectId,
  })
  const comparisonQuery = useQuery({
    queryKey: ['academic-planning-compare', slug, compareA, compareB],
    queryFn: async () => {
      const [a, b] = await Promise.all([
        apiService.get<Record<string, unknown>>(`/api/educativa/${slug}/academic/plannings/${compareA}`),
        apiService.get<Record<string, unknown>>(`/api/educativa/${slug}/academic/plannings/${compareB}`),
      ])
      return { a, b }
    },
    enabled: !!slug && !!compareA && !!compareB && compareA !== compareB,
  })
  const topicsQuery = useQuery({
    queryKey: ['academic-topics', slug, commissionSubjectId],
    queryFn: () => apiService.get<TopicLog[]>(`/api/educativa/${slug}/academic/topic-logs?commissionSubjectId=${commissionSubjectId}`),
    enabled: !!slug && !!commissionSubjectId,
  })
  const gradeSubjectsQuery = useQuery({
    queryKey: ['academic-grade-subjects', slug, gradeCommissionId],
    queryFn: () => apiService.get<Array<{ id: string; name: string }>>(`/api/educativa/${slug}/commissions/${gradeCommissionId}/subjects`),
    enabled: !!slug && !!gradeCommissionId,
  })
  const examsQuery = useQuery({ queryKey: ['academic-exams', slug], queryFn: () => apiService.get<ExamBoard[]>(`/api/educativa/${slug}/academic/exam-boards`), enabled: !!slug })
  const registrationsQuery = useQuery({
    queryKey: ['academic-exam-registrations', slug, selectedBoard?.id, registrationSubjectId],
    queryFn: () => apiService.get<ExamRegistration[]>(`/api/educativa/${slug}/academic/exam-boards/${selectedBoard!.id}/registrations${registrationSubjectId ? `?subjectId=${registrationSubjectId}` : ''}`),
    enabled: !!slug && !!selectedBoard,
  })
  const registrationStudentsQuery = useQuery({
    queryKey: ['academic-exam-students', slug, registrationStudentSearch],
    queryFn: async () => {
      const data = await apiService.get<Array<{ userId: string; firstName?: string; lastName?: string; fullName?: string; email?: string }> | { items: Array<{ userId: string; firstName?: string; lastName?: string; fullName?: string; email?: string }> }>(
        `/api/educativa/${slug}/students?search=${encodeURIComponent(registrationStudentSearch)}&page=1&pageSize=20`)
      return Array.isArray(data) ? data : data.items ?? []
    },
    enabled: !!slug && tab === 'exams',
  })
  const performanceQuery = useQuery({ queryKey: ['academic-performance', slug], queryFn: () => apiService.get<Performance>(`/api/educativa/${slug}/academic/reports/performance`), enabled: !!slug && tab === 'reports' })
  const actQuery = useQuery({
    queryKey: ['academic-exam-act', slug, actFor],
    queryFn: () => apiService.get<{ boardName: string; date: string; site?: string | null; room?: string | null; subjects: Array<{ id: string; subject?: string | null; passingScore?: number | null; registrations: Array<{ studentName: string; status: string; resultScore?: number | null; passed?: boolean | null }> }> }>(`/api/educativa/${slug}/academic/exam-boards/${actFor}/act`),
    enabled: !!slug && !!actFor,
  })
  const planningReportQuery = useQuery({ queryKey: ['academic-planning-report', slug], queryFn: () => apiService.get<PlanningProgress[]>(`/api/educativa/${slug}/academic/reports/planning`), enabled: !!slug && tab === 'reports' })
  const alertsQuery = useQuery({
    queryKey: ['academic-alerts', slug, alertIncludeResolved],
    queryFn: () => apiService.get<{ total: number; items: AcademicAlertRow[] }>(`/api/educativa/${slug}/academic/alerts?includeResolved=${alertIncludeResolved}&page=1&pageSize=50`),
    enabled: !!slug && tab === 'alerts',
  })

  const invalidate = (keys: string[]) => Promise.all(keys.map((key) => qc.invalidateQueries({ queryKey: [key, slug] })))

  const createSubject = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/subjects`, { name: subjectName, code: subjectCode || null }),
    onSuccess: async () => { setSubjectName(''); setSubjectCode(''); await invalidate(['academic-subjects']) },
  })
  const createPlan = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/study-plans`, {
      name: planName,
      levelName: planLevelsQuery.data?.find((l) => l.id === planTrainingLevelId)?.name ?? (planLevel || null),
      trainingId: planTrainingId || null,
      trainingLevelId: planTrainingLevelId || null,
    }),
    onSuccess: async () => { setPlanName(''); setPlanLevel(''); setPlanTrainingLevelId(''); await invalidate(['academic-plans']) },
  })
  const addPlanSubject = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/study-plans/${selectedPlan!.id}/subjects`, { academicSubjectId: planSubjectId }),
    onSuccess: async () => { setPlanSubjectId(''); await qc.invalidateQueries({ queryKey: ['academic-plan-detail', slug, selectedPlan!.id] }) },
  })
  const addPrerequisite = useMutation({
    mutationFn: (targetSubjectId: string) => apiService.post(`/api/educativa/${slug}/academic/study-plans/${selectedPlan!.id}/subjects/${targetSubjectId}/prerequisites`, {
      requiredStudyPlanSubjectId: prereqSubjectId || null, type: prereqType, scope: 'Enrollment', minimumValue: prereqType === 'MinimumAttendance' ? 75 : null,
    }),
    onSuccess: async () => { setPrereqSubjectId(''); await qc.invalidateQueries({ queryKey: ['academic-plan-detail', slug, selectedPlan!.id] }) },
  })
  const createCycle = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/cycles`, { name: cycleName, year: Number(cycleYear), startDate: cycleStart, endDate: cycleEnd }),
    onSuccess: async () => { setCycleName(''); await invalidate(['academic-cycles']) },
  })
  const createPeriod = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/cycles/${selectedCycle!.id}/periods`, { name: periodName, type: periodType, startDate: periodStart, endDate: periodEnd }),
    onSuccess: async () => { setPeriodName(''); await invalidate(['academic-cycles']) },
  })
  const closeCycle = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/academic/cycles/${id}/close`),
    onSuccess: () => invalidate(['academic-cycles']),
  })
  const createCalendar = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/calendar`, { type: calendarType, name: calendarName, startDate: calendarStart, endDate: calendarEnd || null, siteId: calendarSite || null, isAllDay: true }),
    onSuccess: async () => { setCalendarName(''); await invalidate(['academic-calendar']) },
  })
  const deleteCalendar = useMutation({
    mutationFn: (id: string) => apiService.del(`/api/educativa/${slug}/academic/calendar/${id}`),
    onSuccess: () => invalidate(['academic-calendar']),
  })
  const createRoom = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/rooms`, { siteId: roomSite, name: roomName, code: roomCode, capacity: Number(roomCapacity), type: roomType }),
    onSuccess: async () => { setRoomName(''); setRoomCode(''); await invalidate(['academic-rooms']) },
  })
  const createPlanning = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/plannings`, { commissionSubjectId, title: planningTitle || 'Planificación' }),
    onSuccess: async () => { setPlanningTitle(''); await invalidate(['academic-plannings']) },
  })
  const createTopic = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/topic-logs`, { commissionSubjectId, date: topicDate, topic: topicName, actualProgressPercent: topicProgress ? Number(topicProgress) : null }),
    onSuccess: async () => { setTopicName(''); setTopicProgress(''); await invalidate(['academic-topics', 'academic-planning-report']) },
  })
  const loadGrades = useMutation({
    mutationFn: () => apiService.get<Grade[]>(`/api/educativa/${slug}/academic/grades?commissionId=${gradeCommissionId}${gradeSubjectId ? `&commissionSubjectId=${gradeSubjectId}` : ''}`),
    onSuccess: (data) => setGrades(data),
  })
  const publishGrade = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/academic/grades/${id}/publish`),
    onSuccess: () => loadGrades.mutate(),
  })
  const rectifyGrade = useMutation({
    mutationFn: ({ id, score }: { id: string; score: number }) => apiService.post(`/api/educativa/${slug}/academic/grades/${id}/rectify`, { score, reason: window.prompt('Motivo de la rectificación') ?? 'Rectificación administrativa' }),
    onSuccess: () => loadGrades.mutate(),
  })
  const voidGrade = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/academic/grades/${id}/void?reason=${encodeURIComponent(window.prompt('Motivo de anulación') ?? 'Anulación administrativa')}`),
    onSuccess: () => loadGrades.mutate(),
  })
  const createBoard = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/exam-boards`, {
      name: boardName, date: boardDate, startTime: `${boardStart}:00`, endTime: `${boardEnd}:00`, siteId: boardSite || null, status: 'Draft',
    }),
    onSuccess: async () => { setBoardName(''); await invalidate(['academic-exams']) },
  })
  const addBoardSubject = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/exam-boards/${selectedBoard!.id}/subjects`, { academicSubjectId: boardSubjectId || null, passingScore: Number(boardPassing) }),
    onSuccess: async () => { setBoardSubjectId(''); await invalidate(['academic-exams']) },
  })
  const setBoardStatus = useMutation({
    mutationFn: (status: string) => apiService.put(`/api/educativa/${slug}/academic/exam-boards/${selectedBoard!.id}`, {
      name: selectedBoard!.name,
      date: selectedBoard!.date,
      startTime: selectedBoard!.startTime,
      endTime: selectedBoard!.endTime,
      siteId: selectedBoard!.siteId ?? null,
      roomId: selectedBoard!.roomId ?? null,
      status,
    }),
    onSuccess: () => invalidate(['academic-exams']),
  })
  const registerExam = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/exam-boards/${selectedBoard!.id}/registrations`, {
      examBoardSubjectId: registrationSubjectId,
      studentUserId: registrationStudentId,
    }),
    onSuccess: async () => {
      setRegistrationStudentId('')
      await qc.invalidateQueries({ queryKey: ['academic-exam-registrations', slug, selectedBoard?.id] })
    },
  })
  const setRegistrationStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => apiService.patch(`/api/educativa/${slug}/academic/exam-boards/registrations/${id}/status?status=${encodeURIComponent(status)}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['academic-exam-registrations', slug, selectedBoard?.id] }),
  })
  const saveResult = useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) => apiService.post(`/api/educativa/${slug}/academic/exam-boards/registrations/${id}/result`, {
      attended: true,
      resultScore: Number(resultScores[id] ?? 0),
      publish,
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['academic-exam-registrations', slug, selectedBoard?.id] }),
  })
  const evaluateAlerts = useMutation({
    mutationFn: () => apiService.post<{ created: number }>(`/api/educativa/${slug}/academic/alerts/evaluate`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['academic-alerts', slug] }),
  })
  const resolveAlert = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/academic/alerts/${id}/resolve`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['academic-alerts', slug] }),
  })

  const subjects = subjectsQuery.data ?? []
  const plans = plansQuery.data ?? []
  const planSubjects = planDetailQuery.data?.subjects ?? []
  const cycles = cyclesQuery.data ?? []
  const sites = sitesQuery.data ?? []
  const commissions = commissionsQuery.data ?? []
  const commissionSubjects = commissionSubjectsQuery.data ?? []
  const tabs = useMemo(() => [
    ['subjects', 'Materias'], ['plans', 'Planes'], ['cycles', 'Ciclos y períodos'], ['calendar', 'Calendario'],
    ['rooms', 'Aulas'], ['planning', 'Planificación'], ['grades', 'Calificaciones'], ['exams', 'Mesas'], ['reports', 'Reportes'], ['alerts', 'Alertas'],
  ] as [Tab, string][], [])

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Gestión académica</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Materias, planes, ciclos, planificación, evaluaciones, mesas y reportes.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition ${tab === id ? 'bg-violet-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'subjects' && (
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 p-4 dark:border-slate-800">
            <div className="grid gap-2 sm:grid-cols-[1fr_160px_auto]">
              <Input placeholder="Nombre de la materia" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} />
              <Input placeholder="Código" value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} />
              <Button variant="primary" disabled={!subjectName.trim()} loading={createSubject.isPending} onClick={() => createSubject.mutate()}>Crear</Button>
            </div>
          </div>
          {subjects.length === 0 ? <EmptyState icon="📚" title="Sin materias" description="Creá el catálogo institucional." /> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {subjects.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{s.name} {s.code && <span className="text-xs text-slate-500 dark:text-slate-400">({s.code})</span>}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{s.planCount} planes · {s.commissionCount} comisiones</p>
                  </div>
                  {statusBadge(s.isActive ? 'Active' : 'Inactive')}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'plans' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_150px_auto]">
                <Input placeholder="Nombre del plan" value={planName} onChange={(e) => setPlanName(e.target.value)} />
                <Select value={planTrainingId} onChange={(e) => { setPlanTrainingId(e.target.value); setPlanTrainingLevelId('') }}>
                  <option value="">Sin formación</option>
                  {planTrainings.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
                <Select value={planTrainingLevelId} onChange={(e) => setPlanTrainingLevelId(e.target.value)} disabled={!planTrainingId}>
                  <option value="">Sin nivel</option>
                  {(planLevelsQuery.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.sequence}. {l.name}</option>)}
                </Select>
                <Button variant="primary" disabled={!planName.trim()} loading={createPlan.isPending} onClick={() => createPlan.mutate()}>Crear</Button>
              </div>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {plans.map((p) => (
                <button key={p.id} onClick={() => setSelectedPlan(p)} className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 ${selectedPlan?.id === p.id ? 'bg-violet-50 dark:bg-violet-950/30' : ''}`}>
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{p.name} <span className="text-xs text-slate-500 dark:text-slate-400">v{p.version}</span></p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{p.subjectCount} materias{p.trainingName ? ` · ${p.trainingName}` : ''}{p.trainingLevelName ? ` · ${p.trainingLevelName}` : p.levelName ? ` · ${p.levelName}` : ''}</p>
                  </div>
                  {statusBadge(p.status)}
                </button>
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            {!selectedPlan ? <EmptyState icon="🗂️" title="Elegí un plan" description="Seleccioná un plan para editar materias y correlatividades." /> : (
              <>
                <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-800">
                  <h3 className="font-black text-slate-900 dark:text-white">{selectedPlan.name}</h3>
                  <Badge variant="violet">v{selectedPlan.version}</Badge>
                </div>
                <div className="grid gap-2 border-b border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-[1fr_auto]">
                  <Select value={planSubjectId} onChange={(e) => setPlanSubjectId(e.target.value)}>
                    <option value="">Agregar materia del catálogo</option>
                    {subjects.filter((s) => s.isActive).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                  <Button size="sm" variant="primary" disabled={!planSubjectId} loading={addPlanSubject.isPending} onClick={() => addPlanSubject.mutate()}>Agregar</Button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {planSubjects.map((s) => (
                    <div key={s.id} className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-slate-800 dark:text-slate-100">{s.academicSubjectName}</p>
                        <span className="text-xs text-slate-500 dark:text-slate-400">Aprueba {s.passingScore} · Asist. {s.minimumAttendancePercent}%</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {s.prerequisites.map((p) => (
                          <Badge key={p.id} variant="info">{p.type}{p.requiredSubjectName ? `: ${p.requiredSubjectName}` : ''}</Badge>
                        ))}
                      </div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                        <Select value={prereqSubjectId} onChange={(e) => setPrereqSubjectId(e.target.value)}>
                          <option value="">Materia requerida</option>
                          {planSubjects.filter((x) => x.id !== s.id).map((x) => <option key={x.id} value={x.id}>{x.academicSubjectName}</option>)}
                        </Select>
                        <Select value={prereqType} onChange={(e) => setPrereqType(e.target.value)}>
                          <option value="SubjectApproved">Aprobada</option>
                          <option value="SubjectRegularized">Regularizada</option>
                          <option value="MinimumAttendance">Asistencia mínima</option>
                          <option value="MinimumGrade">Nota mínima</option>
                        </Select>
                        <Button size="sm" variant="outline" onClick={() => addPrerequisite.mutate(s.id)}>Agregar requisito</Button>
                      </div>
                    </div>
                  ))}
                  {planSubjects.length === 0 && <EmptyState icon="📘" title="Sin materias" description="Agregá materias al plan." />}
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {tab === 'cycles' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <Card className="overflow-hidden">
            <div className="space-y-2 border-b border-slate-200 p-4 dark:border-slate-800">
              <div className="grid gap-2 sm:grid-cols-[1fr_100px]">
                <Input placeholder="Nombre del ciclo" value={cycleName} onChange={(e) => setCycleName(e.target.value)} />
                <Input placeholder="Año" type="number" value={cycleYear} onChange={(e) => setCycleYear(e.target.value)} />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <DatePicker value={cycleStart} onChange={setCycleStart} />
                <DatePicker value={cycleEnd} onChange={setCycleEnd} />
              </div>
              <Button variant="primary" size="sm" disabled={!cycleName || !cycleStart || !cycleEnd} loading={createCycle.isPending} onClick={() => createCycle.mutate()}>Crear ciclo</Button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {cycles.map((c) => (
                <button key={c.id} onClick={() => setSelectedCycle(c)} className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 ${selectedCycle?.id === c.id ? 'bg-violet-50 dark:bg-violet-950/30' : ''}`}>
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{c.name} ({c.year})</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{fmtDate(c.startDate)} → {fmtDate(c.endDate)} · {c.periods.length} períodos</p>
                  </div>
                  {statusBadge(c.status)}
                </button>
              ))}
            </div>
          </Card>
          <Card className="overflow-hidden">
            {!selectedCycle ? <EmptyState icon="🗓️" title="Elegí un ciclo" description="Seleccioná un ciclo para gestionar períodos." /> : (
              <>
                <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-800">
                  <div>
                    <h3 className="font-black text-slate-900 dark:text-white">{selectedCycle.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{selectedCycle.periods.length} períodos</p>
                  </div>
                  {selectedCycle.status !== 'Closed' && <Button size="sm" variant="outline" onClick={() => closeCycle.mutate(selectedCycle.id)}>Cerrar ciclo</Button>}
                </div>
                <div className="grid gap-2 border-b border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-2">
                  <Input placeholder="Nombre del período" value={periodName} onChange={(e) => setPeriodName(e.target.value)} />
                  <Select value={periodType} onChange={(e) => setPeriodType(e.target.value)}>
                    <option value="Semester">Semestral</option>
                    <option value="FourMonth">Cuatrimestral</option>
                    <option value="Term">Trimestral</option>
                    <option value="Annual">Anual</option>
                    <option value="Custom">Personalizado</option>
                  </Select>
                  <DatePicker value={periodStart} onChange={setPeriodStart} />
                  <DatePicker value={periodEnd} onChange={setPeriodEnd} />
                  <Button size="sm" variant="primary" disabled={!periodName || !periodStart || !periodEnd || selectedCycle.status === 'Closed'} loading={createPeriod.isPending} onClick={() => createPeriod.mutate()}>Agregar período</Button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedCycle.periods.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 px-4 py-3">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">{p.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{p.type} · {fmtDate(p.startDate)} → {fmtDate(p.endDate)}</p>
                      </div>
                      {statusBadge(p.status)}
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {tab === 'calendar' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-5">
              <Select value={calendarType} onChange={(e) => setCalendarType(e.target.value)}>
                <option value="Holiday">Feriado</option>
                <option value="Recess">Receso</option>
                <option value="InstitutionalDay">Jornada institucional</option>
                <option value="EvaluationDate">Evaluación</option>
                <option value="ExamDate">Examen</option>
                <option value="Exception">Excepción</option>
              </Select>
              <Input placeholder="Nombre" value={calendarName} onChange={(e) => setCalendarName(e.target.value)} />
              <DatePicker value={calendarStart} onChange={setCalendarStart} />
              <DatePicker value={calendarEnd} onChange={setCalendarEnd} />
              <Select value={calendarSite} onChange={(e) => setCalendarSite(e.target.value)}>
                <option value="">Toda la institución</option>
                {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <Button className="mt-3" size="sm" variant="primary" disabled={!calendarName || !calendarStart} loading={createCalendar.isPending} onClick={() => createCalendar.mutate()}>Agregar evento</Button>
          </Card>
          <Card className="overflow-hidden">
            {(calendarQuery.data ?? []).length === 0 ? <EmptyState icon="📅" title="Sin eventos" description="Agregá feriados, recesos y jornadas." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(calendarQuery.data ?? []).map((e) => (
                  <div key={e.id} className="flex items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{e.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{e.type} · {fmtDate(e.startDate)}{e.endDate ? ` → ${fmtDate(e.endDate)}` : ''}{e.siteName ? ` · ${e.siteName}` : ''}</p>
                    </div>
                    <Button size="sm" variant="danger" onClick={() => deleteCalendar.mutate(e.id)}>Quitar</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'rooms' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-6">
              <Select value={roomSite} onChange={(e) => setRoomSite(e.target.value)}>
                <option value="">Sede</option>
                {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
              <Input placeholder="Nombre" value={roomName} onChange={(e) => setRoomName(e.target.value)} />
              <Input placeholder="Código" value={roomCode} onChange={(e) => setRoomCode(e.target.value)} />
              <Input type="number" placeholder="Capacidad" value={roomCapacity} onChange={(e) => setRoomCapacity(e.target.value)} />
              <Select value={roomType} onChange={(e) => setRoomType(e.target.value)}>
                <option value="Classroom">Aula</option>
                <option value="Laboratory">Laboratorio</option>
                <option value="Virtual">Virtual</option>
                <option value="Auditorium">Auditorio</option>
                <option value="Workshop">Taller</option>
              </Select>
              <Button variant="primary" disabled={!roomSite || !roomName || !roomCode} loading={createRoom.isPending} onClick={() => createRoom.mutate()}>Crear aula</Button>
            </div>
          </Card>
          <Card className="overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(roomsQuery.data ?? []).map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{r.name} ({r.code})</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{r.siteName} · {r.type} · capacidad {r.capacity}</p>
                  </div>
                  {statusBadge(r.isActive ? 'Active' : 'Inactive')}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'planning' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-3">
              <Select value={commissionId} onChange={(e) => { setCommissionId(e.target.value); setCommissionSubjectId('') }}>
                <option value="">Comisión</option>
                {commissions.map((c) => <option key={c.id} value={c.id}>{c.trainingName} · {c.name}</option>)}
              </Select>
              <Select value={commissionSubjectId} onChange={(e) => setCommissionSubjectId(e.target.value)}>
                <option value="">Materia de la comisión</option>
                {commissionSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
              <Input placeholder="Título de planificación" value={planningTitle} onChange={(e) => setPlanningTitle(e.target.value)} />
            </div>
            <Button className="mt-3" size="sm" variant="primary" disabled={!commissionSubjectId} loading={createPlanning.isPending} onClick={() => createPlanning.mutate()}>Nueva planificación</Button>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Planificaciones</h3></div>
              {(planningsQuery.data ?? []).length === 0 ? <EmptyState icon="📝" title="Sin planificaciones" description="Seleccioná una materia y creá una." /> : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(planningsQuery.data ?? []).map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 px-4 py-3">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">{p.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{p.subjectName} · v{p.version}</p>
                      </div>
                      {statusBadge(p.status)}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Temas dictados</h3></div>
              <div className="grid gap-2 border-b border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-[1fr_1fr_90px_auto]">
                <DatePicker value={topicDate} onChange={setTopicDate} />
                <Input placeholder="Tema dictado" value={topicName} onChange={(e) => setTopicName(e.target.value)} />
                <Input type="number" placeholder="Avance %" value={topicProgress} onChange={(e) => setTopicProgress(e.target.value)} />
                <Button size="sm" variant="primary" disabled={!commissionSubjectId || !topicName} loading={createTopic.isPending} onClick={() => createTopic.mutate()}>Registrar</Button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(topicsQuery.data ?? []).map((t) => (
                  <div key={t.id} className="px-4 py-3">
                    <div className="flex justify-between gap-2">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{t.topic}</p>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{fmtDate(t.date)}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.subjectName} · {t.teacherName}{t.actualProgressPercent != null ? ` · ${t.actualProgressPercent}%` : ''}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Comparar versiones</h3></div>
            <div className="grid gap-2 border-b border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-2">
              <Select value={compareA} onChange={(e) => setCompareA(e.target.value)}>
                <option value="">Versión A</option>
                {(planningsQuery.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.title} · v{p.version}</option>)}
              </Select>
              <Select value={compareB} onChange={(e) => setCompareB(e.target.value)}>
                <option value="">Versión B</option>
                {(planningsQuery.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.title} · v{p.version}</option>)}
              </Select>
            </div>
            {!compareA || !compareB || compareA === compareB ? (
              <p className="p-4 text-xs text-slate-500 dark:text-slate-400">Elegí dos versiones distintas para comparar.</p>
            ) : comparisonQuery.isLoading ? (
              <div className="flex justify-center p-6"><Spinner /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                    <tr><th className="px-4 py-3">Campo</th><th className="px-4 py-3">A</th><th className="px-4 py-3">B</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {['title', 'version', 'status', 'objectives', 'competencies', 'bibliography', 'resources', 'methodology', 'evaluationCriteria'].map((field) => {
                      const a = comparisonQuery.data?.a?.[field]
                      const b = comparisonQuery.data?.b?.[field]
                      const changed = JSON.stringify(a) !== JSON.stringify(b)
                      return (
                        <tr key={field} className={changed ? 'bg-amber-50/60 dark:bg-amber-950/20' : ''}>
                          <td className="px-4 py-3 font-semibold capitalize">{field}</td>
                          <td className="px-4 py-3 whitespace-pre-wrap">{a != null && a !== '' ? String(a) : '—'}</td>
                          <td className="px-4 py-3 whitespace-pre-wrap">{b != null && b !== '' ? String(b) : '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'grades' && (
        <Card className="overflow-hidden">
          <div className="grid gap-2 border-b border-slate-200 p-4 dark:border-slate-800 md:grid-cols-[1fr_1fr_auto]">
            <Select value={gradeCommissionId} onChange={(e) => { setGradeCommissionId(e.target.value); setGradeSubjectId('') }}>
              <option value="">Comisión</option>
              {commissions.map((c) => <option key={c.id} value={c.id}>{c.trainingName} · {c.name}</option>)}
            </Select>
            <Select value={gradeSubjectId} onChange={(e) => setGradeSubjectId(e.target.value)}>
              <option value="">Todas las materias</option>
              {(gradeSubjectsQuery.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Button size="sm" variant="primary" disabled={!gradeCommissionId} loading={loadGrades.isPending} onClick={() => loadGrades.mutate()}>Buscar notas</Button>
          </div>
          {grades.length === 0 ? <EmptyState icon="📊" title="Sin calificaciones cargadas" description="Buscá una comisión para ver sus notas." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr><th className="px-4 py-3">Alumno</th><th className="px-4 py-3">Materia</th><th className="px-4 py-3">Evaluación</th><th className="px-4 py-3">Nota</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3" /></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {grades.map((g) => (
                    <tr key={g.id}>
                      <td className="px-4 py-3 font-semibold">{g.studentName ?? '—'}</td>
                      <td className="px-4 py-3">{g.subjectName}</td>
                      <td className="px-4 py-3">{g.assessmentName}</td>
                      <td className="px-4 py-3 font-black">{g.conceptualValue ?? `${g.score}/${g.maxScore}`}</td>
                      <td className="px-4 py-3">{statusBadge(g.status)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {g.status === 'Draft' && <Button size="sm" variant="outline" onClick={() => publishGrade.mutate(g.id)}>Publicar</Button>}
                          {g.status !== 'Voided' && <Button size="sm" variant="outline" onClick={() => { const v = window.prompt('Nueva nota', String(g.score)); if (v) rectifyGrade.mutate({ id: g.id, score: Number(v) }) }}>Rectificar</Button>}
                          {g.status !== 'Voided' && <Button size="sm" variant="danger" onClick={() => voidGrade.mutate(g.id)}>Anular</Button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === 'exams' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <Card className="overflow-hidden">
            <div className="space-y-2 border-b border-slate-200 p-4 dark:border-slate-800">
              <Input placeholder="Nombre de la mesa" value={boardName} onChange={(e) => setBoardName(e.target.value)} />
              <div className="grid gap-2 sm:grid-cols-4">
                <DatePicker value={boardDate} onChange={setBoardDate} />
                <Input type="time" value={boardStart} onChange={(e) => setBoardStart(e.target.value)} />
                <Input type="time" value={boardEnd} onChange={(e) => setBoardEnd(e.target.value)} />
                <Select value={boardSite} onChange={(e) => setBoardSite(e.target.value)}>
                  <option value="">Sede</option>
                  {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
              <Button size="sm" variant="primary" disabled={!boardName || !boardDate} loading={createBoard.isPending} onClick={() => createBoard.mutate()}>Crear mesa</Button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(examsQuery.data ?? []).map((b) => (
                <button key={b.id} onClick={() => setSelectedBoard(b)} className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 ${selectedBoard?.id === b.id ? 'bg-violet-50 dark:bg-violet-950/30' : ''}`}>
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{b.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{fmtDate(b.date)} · {b.startTime} - {b.endTime}{b.siteName ? ` · ${b.siteName}` : ''}</p>
                  </div>
                  {statusBadge(b.status)}
                </button>
              ))}
            </div>
          </Card>
          <Card className="overflow-hidden">
            {!selectedBoard ? <EmptyState icon="🎓" title="Elegí una mesa" description="Seleccioná una mesa para agregar materias." /> : (
              <>
                <div className="border-b border-slate-200 p-4 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-black text-slate-900 dark:text-white">{selectedBoard.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{fmtDate(selectedBoard.date)} · {selectedBoard.siteName ?? 'Sin sede'} · {selectedBoard.roomName ?? 'Sin aula'}</p>
                    </div>
                    <div className="flex gap-1">
                      {selectedBoard.status === 'Draft' && <Button size="sm" variant="outline" onClick={() => setBoardStatus.mutate('Open')}>Abrir</Button>}
                      {selectedBoard.status === 'Open' && <Button size="sm" variant="outline" onClick={() => setBoardStatus.mutate('Closed')}>Cerrar</Button>}
                      {selectedBoard.status === 'Closed' && <Button size="sm" variant="primary" onClick={() => setBoardStatus.mutate('Published')}>Publicar resultados</Button>}
                    </div>
                  </div>
                </div>
                <div className="grid gap-2 border-b border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-[1fr_80px_auto]">
                  <Select value={boardSubjectId} onChange={(e) => setBoardSubjectId(e.target.value)}>
                    <option value="">Materia</option>
                    {subjects.filter((s) => s.isActive).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                  <Input type="number" value={boardPassing} onChange={(e) => setBoardPassing(e.target.value)} />
                  <Button size="sm" variant="primary" disabled={!boardSubjectId && !commissionSubjectId} onClick={() => addBoardSubject.mutate()}>Agregar</Button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedBoard.subjects.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => { setRegistrationSubjectId(s.id); setActFor(null) }}
                      className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 ${registrationSubjectId === s.id ? 'bg-violet-50 dark:bg-violet-950/30' : ''}`}
                    >
                      <p className="font-bold text-slate-800 dark:text-slate-100">{s.academicSubjectName ?? 'Materia'}</p>
                      <span className="text-xs text-slate-500 dark:text-slate-400">Aprueba {s.passingScore ?? 6}{s.capacity ? ` · cupo ${s.capacity}` : ''}</span>
                    </button>
                  ))}
                </div>

                <div className="border-t border-slate-200 p-4 dark:border-slate-800">
                  <h4 className="font-black text-slate-900 dark:text-white">Inscripciones y resultados</h4>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    <Select value={registrationSubjectId} onChange={(e) => setRegistrationSubjectId(e.target.value)}>
                      <option value="">Materia de la mesa</option>
                      {selectedBoard.subjects.map((s) => (
                        <option key={s.id} value={s.id}>{s.academicSubjectName ?? 'Materia'}</option>
                      ))}
                    </Select>
                    <Input placeholder="Buscar alumno" value={registrationStudentSearch} onChange={(e) => setRegistrationStudentSearch(e.target.value)} />
                    <Select value={registrationStudentId} onChange={(e) => setRegistrationStudentId(e.target.value)}>
                      <option value="">Alumno</option>
                      {(registrationStudentsQuery.data ?? []).map((s) => (
                        <option key={s.userId} value={s.userId}>
                          {s.fullName ?? (`${s.firstName ?? ''} ${s.lastName ?? ''}`.trim() || s.email || s.userId)}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" variant="primary" disabled={!registrationSubjectId || !registrationStudentId} loading={registerExam.isPending} onClick={() => registerExam.mutate()}>Inscribir</Button>
                    <Button size="sm" variant="outline" onClick={() => setActFor(actFor === selectedBoard.id ? null : selectedBoard.id)}>{actFor === selectedBoard.id ? 'Ocultar acta' : 'Ver acta'}</Button>
                  </div>

                  {registrationsQuery.isLoading ? <div className="flex justify-center p-4"><Spinner /></div> : (registrationsQuery.data ?? []).length === 0 ? (
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Sin inscripciones para la materia seleccionada.</p>
                  ) : (
                    <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                      {(registrationsQuery.data ?? []).map((r) => (
                        <div key={r.id} className="py-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-bold text-slate-800 dark:text-slate-100">{r.studentName}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {r.resultScore != null ? `${r.resultScore} · ${r.passed === true ? 'Aprobado' : r.passed === false ? 'Desaprobado' : 'Asistió'}` : 'Sin resultado'}
                                {r.resultPublishedAtUtc ? ` · publicado ${fmtDate(r.resultPublishedAtUtc)}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {statusBadge(r.status)}
                              {r.status === 'Requested' && (
                                <>
                                  <Button size="sm" variant="primary" onClick={() => setRegistrationStatus.mutate({ id: r.id, status: 'Approved' })}>Aprobar</Button>
                                  <Button size="sm" variant="danger" onClick={() => setRegistrationStatus.mutate({ id: r.id, status: 'Rejected' })}>Rechazar</Button>
                                </>
                              )}
                            </div>
                          </div>
                          {(r.status === 'Approved' || r.status === 'Attended' || r.status === 'Passed' || r.status === 'Failed') && (
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <Input
                                type="number"
                                placeholder="Nota"
                                className="max-w-[110px]"
                                value={resultScores[r.id] ?? (r.resultScore?.toString() ?? '')}
                                onChange={(e) => setResultScores((prev) => ({ ...prev, [r.id]: e.target.value }))}
                              />
                              <Button size="sm" variant="outline" onClick={() => saveResult.mutate({ id: r.id, publish: false })}>Guardar</Button>
                              <Button size="sm" variant="primary" disabled={selectedBoard.status !== 'Closed' && selectedBoard.status !== 'Published'} onClick={() => saveResult.mutate({ id: r.id, publish: true })}>Publicar</Button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {actFor === selectedBoard.id && (
                    <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
                      <p className="font-black text-slate-900 dark:text-white">Acta · {actQuery.data?.boardName ?? selectedBoard.name}</p>
                      {actQuery.isLoading ? <div className="flex justify-center p-4"><Spinner /></div> : (
                        (actQuery.data?.subjects ?? []).map((subject) => (
                          <div key={subject.id} className="mt-2">
                            <p className="font-bold text-slate-700 dark:text-slate-200">{subject.subject ?? 'Materia'} · aprueba {subject.passingScore ?? 6}</p>
                            {subject.registrations.length === 0 ? <p className="text-xs text-slate-500 dark:text-slate-400">Sin inscriptos.</p> : (
                              <ul className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                                {subject.registrations.map((reg, i) => (
                                  <li key={`${subject.id}-${reg.studentName}-${i}`}>{reg.studentName} · {reg.status}{reg.resultScore != null ? ` · ${reg.resultScore}` : ''}{reg.passed === true ? ' · aprobado' : reg.passed === false ? ' · desaprobado' : ''}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ['Promedio', performanceQuery.data?.averageGrade?.toString() ?? '—'],
              ['Aprobación', `${performanceQuery.data?.approvalRate ?? 0}%`],
              ['Asistencia', `${performanceQuery.data?.attendanceRate ?? 0}%`],
              ['Alumnos', performanceQuery.data?.students?.toString() ?? '—'],
              ['En riesgo', performanceQuery.data?.atRiskStudents?.toString() ?? '—'],
            ].map(([label, value]) => (
              <Card key={label} className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p><p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{value}</p></Card>
            ))}
          </div>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Rendimiento por alumno/materia</h3></div>
            {performanceQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (performanceQuery.data?.rows ?? []).length === 0 ? <EmptyState icon="📈" title="Sin datos" description="No hay notas publicadas." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60 dark:text-slate-400"><tr><th className="px-4 py-3">Alumno</th><th className="px-4 py-3">Comisión</th><th className="px-4 py-3">Materia</th><th className="px-4 py-3">Promedio</th><th className="px-4 py-3">Asistencia</th></tr></thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(performanceQuery.data?.rows ?? []).slice(0, 100).map((r, i) => (
                      <tr key={`${r.studentName}-${r.subjectName}-${i}`}>
                        <td className="px-4 py-3 font-semibold">{r.studentName}</td>
                        <td className="px-4 py-3">{r.commissionName}</td>
                        <td className="px-4 py-3">{r.subjectName}</td>
                        <td className={`px-4 py-3 font-black ${r.averageGrade < 6 ? 'text-rose-700' : 'text-emerald-700'}`}>{r.averageGrade}</td>
                        <td className="px-4 py-3">{r.attendanceRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Avance de planificación</h3></div>
            {planningReportQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (planningReportQuery.data ?? []).length === 0 ? <EmptyState icon="🧭" title="Sin planificaciones" description="No hay materias planificadas." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(planningReportQuery.data ?? []).map((p) => (
                  <div key={p.commissionSubjectId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{p.subjectName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{p.commissionName}{p.siteName ? ` · ${p.siteName}` : ''}{p.teacherName ? ` · ${p.teacherName}` : ''}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {p.hasPublishedPlanning ? <Badge variant="success">Publicada</Badge> : <Badge variant="warning">Sin publicar</Badge>}
                      <span className="text-sm font-black text-slate-900 dark:text-white">{p.progressPercent}%</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{p.topicLogs} temas</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'alerts' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-slate-900 dark:text-white">Alertas académicas persistentes</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Se generan por bajo rendimiento, ausencias, documentación pendiente y deuda vencida. No modifican estados académicos.</p>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input type="checkbox" checked={alertIncludeResolved} onChange={(e) => setAlertIncludeResolved(e.target.checked)} />
                  Incluir resueltas
                </label>
                <Button size="sm" variant="primary" loading={evaluateAlerts.isPending} onClick={() => evaluateAlerts.mutate()}>Evaluar ahora</Button>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            {alertsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (alertsQuery.data?.items ?? []).length === 0 ? <EmptyState icon="🔔" title="Sin alertas" description="No hay alertas para los filtros seleccionados." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(alertsQuery.data?.items ?? []).map((alert) => (
                  <div key={alert.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-800 dark:text-slate-100">{alert.title}</p>
                        <Badge variant={alert.severity === 'High' ? 'danger' : alert.severity === 'Medium' ? 'warning' : 'info'}>{alert.severity}</Badge>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{alert.studentName} · {alert.type}</p>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{alert.message}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{new Date(alert.createdAtUtc).toLocaleString('es-AR')}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={alert.isResolved ? 'success' : 'warning'}>{alert.isResolved ? 'Resuelta' : 'Abierta'}</Badge>
                      {!alert.isResolved && <Button size="sm" variant="outline" onClick={() => resolveAlert.mutate(alert.id)}>Resolver</Button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
