import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { DatePicker } from '@/components/ui/date-picker'

interface StudentRow { userId: string; fullName?: string; firstName?: string; lastName?: string; email?: string }
interface Plan { id: string; name: string; version: number }
interface PlanSubject { id: string; academicSubjectName: string }
interface ExceptionRow {
  id: string
  studentUserId: string
  studentName: string
  subjectPrerequisiteId?: string | null
  studyPlanSubjectId?: string | null
  studyPlanSubjectName?: string | null
  scope: string
  requirementType: string
  reason: string
  grantedAtUtc: string
  validUntilUtc?: string | null
  isActive: boolean
}

const date = (v?: string | null) => v ? new Date(v).toLocaleDateString('es-AR') : '—'

export function EducativaAcademicExceptionsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()

  const [studentSearch, setStudentSearch] = useState('')
  const [studentId, setStudentId] = useState('')
  const [planId, setPlanId] = useState('')
  const [planSubjectId, setPlanSubjectId] = useState('')
  const [scope, setScope] = useState('Enrollment')
  const [requirementType, setRequirementType] = useState('Prerequisite')
  const [reason, setReason] = useState('')
  const [validUntil, setValidUntil] = useState('')
  const [includeInactive, setIncludeInactive] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const studentsQuery = useQuery({
    queryKey: ['academic-exception-students', slug, studentSearch],
    queryFn: () => apiService.get<StudentRow[] | { items: StudentRow[] }>(`/api/educativa/${slug}/students?search=${encodeURIComponent(studentSearch)}&page=1&pageSize=20`),
    enabled: !!slug,
  })
  const students = useMemo(() => {
    const data = studentsQuery.data
    if (!data) return []
    return Array.isArray(data) ? data : data.items ?? []
  }, [studentsQuery.data])

  const plansQuery = useQuery({
    queryKey: ['academic-exception-plans', slug],
    queryFn: () => apiService.get<Plan[]>(`/api/educativa/${slug}/academic/study-plans`),
    enabled: !!slug,
  })
  const planDetailQuery = useQuery({
    queryKey: ['academic-exception-plan', slug, planId],
    queryFn: () => apiService.get<{ subjects: PlanSubject[] }>(`/api/educativa/${slug}/academic/study-plans/${planId}`),
    enabled: !!slug && !!planId,
  })
  const exceptionsQuery = useQuery({
    queryKey: ['academic-exceptions', slug, includeInactive],
    queryFn: () => apiService.get<ExceptionRow[]>(`/api/educativa/${slug}/academic/requirement-exceptions?includeInactive=${includeInactive}`),
    enabled: !!slug,
  })

  const create = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/academic/requirement-exceptions`, {
      studentUserId: studentId,
      subjectPrerequisiteId: null,
      studyPlanSubjectId: planSubjectId || null,
      scope,
      requirementType,
      reason,
      validUntilUtc: validUntil ? `${validUntil}T23:59:59Z` : null,
    }),
    onSuccess: async () => {
      setReason(''); setValidUntil(''); setMessage('Excepción registrada y auditada.')
      await qc.invalidateQueries({ queryKey: ['academic-exceptions', slug] })
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'No se pudo registrar la excepción.'),
  })
  const revoke = useMutation({
    mutationFn: (id: string) => apiService.del(`/api/educativa/${slug}/academic/requirement-exceptions/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['academic-exceptions', slug] }),
  })

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Excepciones de correlatividad y requisitos</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Las excepciones son explícitas, auditadas y revocables. No modifican el historial académico.</p>
      </div>

      {message && <Card className="p-4 text-sm text-violet-700 dark:text-violet-300">{message}</Card>}

      <Card className="p-4">
        <h2 className="font-black text-slate-900 dark:text-white">Nueva excepción</h2>
        <div className="mt-3 grid gap-2 md:grid-cols-3">
          <Input placeholder="Buscar alumno por nombre o correo" value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} />
          <Select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Alumno</option>
            {students.map((s) => (
              <option key={s.userId} value={s.userId}>
                {s.fullName ?? (`${s.firstName ?? ''} ${s.lastName ?? ''}`.trim() || s.email || s.userId)}
              </option>
            ))}
          </Select>
          <Select value={planId} onChange={(e) => { setPlanId(e.target.value); setPlanSubjectId('') }}>
            <option value="">Plan de estudio (opcional)</option>
            {(plansQuery.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name} · v{p.version}</option>)}
          </Select>
          <Select value={planSubjectId} onChange={(e) => setPlanSubjectId(e.target.value)} disabled={!planId}>
            <option value="">Materia del plan (opcional)</option>
            {(planDetailQuery.data?.subjects ?? []).map((s) => <option key={s.id} value={s.id}>{s.academicSubjectName}</option>)}
          </Select>
          <Select value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="Enrollment">Inscripción</option>
            <option value="Exam">Examen</option>
            <option value="Certificate">Certificado</option>
            <option value="Promotion">Promoción</option>
          </Select>
          <Select value={requirementType} onChange={(e) => setRequirementType(e.target.value)}>
            <option value="Prerequisite">Correlatividad</option>
            <option value="MinimumGrade">Nota mínima</option>
            <option value="Attendance">Asistencia</option>
            <option value="Document">Documento</option>
            <option value="Payment">Pago</option>
          </Select>
          <Input placeholder="Motivo (obligatorio)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <DatePicker value={validUntil} onChange={setValidUntil} />
          <Button size="sm" variant="primary" disabled={!studentId || !reason.trim()} loading={create.isPending} onClick={() => create.mutate()}>
            Registrar excepción
          </Button>
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">La fecha de vigencia es opcional. Sin fecha, la excepción queda vigente hasta su revocación.</p>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
          <h2 className="font-black text-slate-900 dark:text-white">Excepciones registradas</h2>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={includeInactive} onChange={(e) => setIncludeInactive(e.target.checked)} />
            Incluir revocadas
          </label>
        </div>
        {exceptionsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (exceptionsQuery.data ?? []).length === 0 ? <EmptyState icon="🧾" title="Sin excepciones" description="No hay excepciones registradas." /> : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(exceptionsQuery.data ?? []).map((row) => (
              <div key={row.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-100">{row.studentName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {row.studyPlanSubjectName ?? 'Requisito general'} · {row.scope} · {row.requirementType}
                  </p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{row.reason}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Otorgada {date(row.grantedAtUtc)} · Vence {date(row.validUntilUtc)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={row.isActive ? 'success' : 'default'}>{row.isActive ? 'Vigente' : 'Revocada'}</Badge>
                  {row.isActive && <Button size="sm" variant="danger" onClick={() => revoke.mutate(row.id)}>Revocar</Button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
