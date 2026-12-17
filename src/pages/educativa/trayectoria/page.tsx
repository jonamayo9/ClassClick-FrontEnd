import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { useAuth } from '@/stores/auth'

type Mode = 'admin' | 'student' | 'family'

interface TrajectoryPrerequisite {
  prerequisiteId: string
  requiredSubjectName?: string | null
  type: string
  scope: string
  satisfied: boolean
  hasException: boolean
}
interface TrajectorySubject {
  studyPlanSubjectId?: string | null
  subjectName: string
  code?: string | null
  level?: number | null
  isRequired: boolean
  passingScore: number
  minimumAttendancePercent: number
  status: string
  score?: number | null
  attendanceRate?: number | null
  hasActiveException: boolean
  prerequisites: TrajectoryPrerequisite[]
}
interface TrajectoryPlan {
  planId: string
  planName: string
  version: number
  levelName?: string | null
  trainingName?: string | null
  totalSubjects: number
  approvedSubjects: number
  inProgressSubjects: number
  progressPercent: number
  subjects: TrajectorySubject[]
}
interface TrajectoryEnrollment {
  enrollmentId: string
  commissionName: string
  trainingName: string
  siteName?: string | null
  status: string
  startDate: string
  endDate: string
  averageGrade?: number | null
  attendanceRate: number
}
interface TrajectoryResult {
  studentUserId: string
  studentName: string
  plans: TrajectoryPlan[]
  enrollments: TrajectoryEnrollment[]
  academicStatus: string
}

const statusBadge = (status: string) => {
  if (status === 'Approved') return <Badge variant="success">Aprobada</Badge>
  if (status === 'InProgress') return <Badge variant="info">En curso</Badge>
  if (status === 'Pending') return <Badge variant="warning">Pendiente</Badge>
  return <Badge variant="default">No iniciada</Badge>
}

export function EducativaTrajectoryPage({
  mode = 'student',
  studentId,
}: {
  mode?: Mode
  studentId?: string
}) {
  const { companySlug, studentId: routeStudentId } = useParams<{ companySlug: string; studentId?: string }>()
  const authSlug = useAuth((s) => s.activeCompanySlug ?? '')
  const slug = companySlug ?? authSlug
  const effectiveStudentId = studentId ?? routeStudentId

  const base =
    mode === 'family' ? `/api/educativa/family/${slug}/children/${effectiveStudentId}/trajectory`
      : mode === 'admin' ? `/api/educativa/${slug}/students/${effectiveStudentId}/trajectory`
        : `/api/educativa/student/${slug}/trajectory`

  const query = useQuery({
    queryKey: ['educativa-trajectory', mode, slug, effectiveStudentId],
    queryFn: () => apiService.get<TrajectoryResult>(base),
    enabled: !!slug && (mode === 'student' || !!effectiveStudentId),
  })

  if (query.isLoading) return <div className="flex justify-center p-10"><Spinner /></div>
  if (query.isError || !query.data) return <Card><EmptyState icon="📘" title="Sin trayectoria" description="No se pudo cargar la trayectoria académica." /></Card>

  const data = query.data

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Trayectoria académica</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{data.studentName} · Estado {data.academicStatus}</p>
      </div>

      {(data.plans ?? []).length === 0 ? <Card><EmptyState icon="📘" title="Sin plan de estudios" description="La comisión no tiene un plan asociado." /></Card> : (data.plans ?? []).map((plan) => (
        <Card key={plan.planId} className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
            <div>
              <h2 className="font-black text-slate-900 dark:text-white">{plan.planName} <span className="text-xs text-slate-500 dark:text-slate-400">v{plan.version}</span></h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{plan.trainingName ?? 'Formación'}{plan.levelName ? ` · ${plan.levelName}` : ''}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="success">{plan.approvedSubjects}/{plan.totalSubjects} aprobadas</Badge>
              <Badge variant="info">{plan.inProgressSubjects} en curso</Badge>
              <span className="text-lg font-black text-slate-900 dark:text-white">{plan.progressPercent}%</span>
            </div>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(plan.subjects ?? []).map((subject) => (
              <div key={`${plan.planId}-${subject.studyPlanSubjectId ?? subject.subjectName}`} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{subject.subjectName}{subject.code ? ` (${subject.code})` : ''}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {subject.isRequired ? 'Obligatoria' : 'Optativa'}
                      {subject.score != null ? ` · nota ${subject.score}` : ''}
                      {subject.attendanceRate != null ? ` · asistencia ${subject.attendanceRate}%` : ''}
                      {` · aprueba ${subject.passingScore}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {subject.hasActiveException && <Badge variant="warning">Excepción</Badge>}
                    {statusBadge(subject.status)}
                  </div>
                </div>
                {(subject.prerequisites ?? []).length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1 text-xs">
                    {subject.prerequisites.map((p) => (
                      <Badge key={p.prerequisiteId} variant={p.satisfied ? 'success' : p.hasException ? 'warning' : 'danger'}>
                        {p.requiredSubjectName ?? p.type}{p.satisfied ? ' ✓' : p.hasException ? ' (excepción)' : ' pendiente'}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      ))}

      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">Inscripciones</h2></div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {(data.enrollments ?? []).map((enrollment) => (
            <div key={enrollment.enrollmentId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-100">{enrollment.commissionName}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{enrollment.trainingName}{enrollment.siteName ? ` · ${enrollment.siteName}` : ''} · {enrollment.startDate} → {enrollment.endDate}</p>
              </div>
              <Badge variant={enrollment.status === 'Active' ? 'info' : enrollment.status === 'Completed' ? 'success' : 'default'}>{enrollment.status}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
