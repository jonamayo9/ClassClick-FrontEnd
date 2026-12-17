import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { fmtDate, type EducativaCommission } from '../../types'

interface Teacher {
  id: string
  userId: string
  fullName: string
  email: string
  isLead: boolean
}

interface Docente {
  userId: string
  fullName: string
  email: string
}

interface Subject {
  id: string
  name: string
  teacherUserId?: string | null
  teacherName?: string | null
  weeklyHours?: number | null
}

interface EnrollmentRow {
  id: string
  studentName: string
  status: string
}

interface Grade {
  id: string
  commissionEnrollmentId: string
  subjectName: string
  assessmentName: string
  score: number
  maxScore: number
  isPublished: boolean
  studentName?: string | null
  createdAtUtc: string
}

export function EducativaCommissionAcademicPage() {
  const { companySlug, commissionId } = useParams<{ companySlug: string; commissionId: string }>()
  const slug = companySlug ?? ''
  const cid = commissionId ?? ''
  const qc = useQueryClient()

  const [teacherId, setTeacherId] = useState('')
  const [teacherLead, setTeacherLead] = useState(false)
  const [subjectName, setSubjectName] = useState('')
  const [subjectTeacher, setSubjectTeacher] = useState('')
  const [subjectHours, setSubjectHours] = useState('')
  const [gradeEnrollment, setGradeEnrollment] = useState('')
  const [gradeSubject, setGradeSubject] = useState('')
  const [gradeAssessment, setGradeAssessment] = useState('')
  const [gradeScore, setGradeScore] = useState('')
  const [gradeMax, setGradeMax] = useState('10')
  const [gradePublish, setGradePublish] = useState(false)

  const commissionQuery = useQuery({
    queryKey: ['commission-detail', slug, cid],
    queryFn: () => apiService.get<EducativaCommission>(`/api/educativa/${slug}/commissions/${cid}`),
    enabled: !!slug && !!cid,
  })

  const teachersQuery = useQuery({
    queryKey: ['commission-teachers', slug, cid],
    queryFn: () => apiService.get<Teacher[]>(`/api/educativa/${slug}/commissions/${cid}/teachers`),
    enabled: !!slug && !!cid,
  })

  const docentesQuery = useQuery({
    queryKey: ['docentes', slug],
    queryFn: () => apiService.get<Docente[]>(`/api/educativa/${slug}/docentes`),
    enabled: !!slug,
  })

  const subjectsQuery = useQuery({
    queryKey: ['commission-subjects', slug, cid],
    queryFn: () => apiService.get<Subject[]>(`/api/educativa/${slug}/commissions/${cid}/subjects`),
    enabled: !!slug && !!cid,
  })

  const enrollmentsQuery = useQuery({
    queryKey: ['commission-enrollments', slug, cid],
    queryFn: () => apiService.get<EnrollmentRow[]>(`/api/educativa/${slug}/commissions/${cid}/enrollments`),
    enabled: !!slug && !!cid,
  })

  const gradesQuery = useQuery({
    queryKey: ['commission-grades', slug, cid],
    queryFn: () => apiService.get<Grade[]>(`/api/educativa/${slug}/commissions/${cid}/grades`),
    enabled: !!slug && !!cid,
  })

  const invalidateAll = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['commission-teachers', slug, cid] }),
      qc.invalidateQueries({ queryKey: ['commission-subjects', slug, cid] }),
      qc.invalidateQueries({ queryKey: ['commission-grades', slug, cid] }),
    ])
  }

  const assignTeacher = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/commissions/${cid}/teachers`, { userId: teacherId, isLead: teacherLead }),
    onSuccess: async () => { setTeacherId(''); setTeacherLead(false); await invalidateAll() },
  })

  const unassignTeacher = useMutation({
    mutationFn: (userId: string) => apiService.del(`/api/educativa/${slug}/commissions/${cid}/teachers/${userId}`),
    onSuccess: invalidateAll,
  })

  const createSubject = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/commissions/${cid}/subjects`, {
      name: subjectName,
      teacherUserId: subjectTeacher || null,
      weeklyHours: subjectHours ? Number(subjectHours) : null,
    }),
    onSuccess: async () => { setSubjectName(''); setSubjectTeacher(''); setSubjectHours(''); await invalidateAll() },
  })

  const deleteSubject = useMutation({
    mutationFn: (subjectId: string) => apiService.del(`/api/educativa/${slug}/commissions/${cid}/subjects/${subjectId}`),
    onSuccess: invalidateAll,
  })

  const createGrade = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/commissions/${cid}/grades`, {
      commissionEnrollmentId: gradeEnrollment,
      commissionSubjectId: gradeSubject || null,
      assessmentName: gradeAssessment,
      score: Number(gradeScore),
      maxScore: Number(gradeMax),
      isPublished: gradePublish,
    }),
    onSuccess: async () => {
      setGradeAssessment(''); setGradeScore(''); setGradePublish(false)
      await invalidateAll()
    },
  })

  const togglePublish = useMutation({
    mutationFn: ({ gradeId, publish }: { gradeId: string; publish: boolean }) =>
      apiService.put(`/api/educativa/${slug}/commissions/${cid}/grades/${gradeId}`, { isPublished: publish }),
    onSuccess: invalidateAll,
  })

  const deleteGrade = useMutation({
    mutationFn: (gradeId: string) => apiService.del(`/api/educativa/${slug}/commissions/${cid}/grades/${gradeId}`),
    onSuccess: invalidateAll,
  })

  const subjects = subjectsQuery.data ?? []
  const enrollments = (enrollmentsQuery.data ?? []).filter((e) => e.status === 'Active')
  const grades = gradesQuery.data ?? []

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to={`/educativa/${slug}/commissions`} className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-300">
              ← Volver a comisiones
            </Link>
            <h1 className="mt-1 text-xl font-black sm:text-2xl">Académico</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {commissionQuery.data ? `${commissionQuery.data.trainingName} · ${commissionQuery.data.name}` : 'Comisión'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">Docentes de la comisión</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">El docente principal es el que toma asistencia. Podés sumar co-docentes.</p>
          </div>
          <div className="space-y-2 p-4">
            <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
              <Select value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                <option value="">Elegir docente</option>
                {(docentesQuery.data ?? []).map((d) => <option key={d.userId} value={d.userId}>{d.fullName}</option>)}
              </Select>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input type="checkbox" checked={teacherLead} onChange={(e) => setTeacherLead(e.target.checked)} />
                Principal
              </label>
              <Button size="sm" variant="primary" disabled={!teacherId} loading={assignTeacher.isPending} onClick={() => assignTeacher.mutate()}>
                Asignar
              </Button>
            </div>
            {teachersQuery.isLoading ? <div className="flex justify-center p-4"><Spinner /></div> :
              (teachersQuery.data ?? []).length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">Sin docentes asignados.</p> :
              (teachersQuery.data ?? []).map((t) => (
                <div key={`${t.userId}-${t.id}`} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{t.fullName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {t.isLead && <Badge variant="violet">Principal</Badge>}
                    <Button size="sm" variant="danger" onClick={() => unassignTeacher.mutate(t.userId)}>Quitar</Button>
                  </div>
                </div>
              ))}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">Materias</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Planificación académica y docente responsable por materia.</p>
          </div>
          <div className="space-y-2 p-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <Input placeholder="Nombre de la materia" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} />
              <Select value={subjectTeacher} onChange={(e) => setSubjectTeacher(e.target.value)}>
                <option value="">Docente (opcional)</option>
                {(teachersQuery.data ?? []).map((t) => <option key={t.userId} value={t.userId}>{t.fullName}</option>)}
              </Select>
              <Input placeholder="Horas semanales" type="number" min={0} value={subjectHours} onChange={(e) => setSubjectHours(e.target.value)} />
              <Button size="sm" variant="primary" disabled={!subjectName.trim()} loading={createSubject.isPending} onClick={() => createSubject.mutate()}>
                Agregar materia
              </Button>
            </div>
            {subjects.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">Sin materias.</p> : subjects.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{s.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{s.teacherName ?? 'Sin docente'}{s.weeklyHours ? ` · ${s.weeklyHours} h/sem` : ''}</p>
                </div>
                <Button size="sm" variant="danger" onClick={() => deleteSubject.mutate(s.id)}>Quitar</Button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Calificaciones</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Sólo las publicadas son visibles para alumnos y familias.</p>
        </div>

        <div className="grid gap-2 border-b border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/40 sm:grid-cols-2 lg:grid-cols-6">
          <Select value={gradeEnrollment} onChange={(e) => setGradeEnrollment(e.target.value)}>
            <option value="">Alumno / inscripción</option>
            {enrollments.map((e) => <option key={e.id} value={e.id}>{e.studentName}</option>)}
          </Select>
          <Select value={gradeSubject} onChange={(e) => setGradeSubject(e.target.value)}>
            <option value="">Materia</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Input placeholder="Evaluación" value={gradeAssessment} onChange={(e) => setGradeAssessment(e.target.value)} />
          <Input placeholder="Nota" type="number" step="0.01" value={gradeScore} onChange={(e) => setGradeScore(e.target.value)} />
          <Input placeholder="Máximo" type="number" step="0.01" value={gradeMax} onChange={(e) => setGradeMax(e.target.value)} />
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={gradePublish} onChange={(e) => setGradePublish(e.target.checked)} />
              Publicar
            </label>
            <Button size="sm" variant="primary" loading={createGrade.isPending} onClick={() => createGrade.mutate()}>Agregar</Button>
          </div>
        </div>

        {gradesQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> :
          grades.length === 0 ? <EmptyState icon="📝" title="Sin calificaciones" description="Cargá la primera calificación de esta comisión." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Alumno</th>
                    <th className="px-4 py-3">Materia</th>
                    <th className="px-4 py-3">Evaluación</th>
                    <th className="px-4 py-3">Nota</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {grades.map((g) => (
                    <tr key={g.id}>
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">{g.studentName ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{g.subjectName}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{g.assessmentName}</td>
                      <td className="px-4 py-3 font-black text-slate-900 dark:text-white">{g.score}/{g.maxScore}</td>
                      <td className="px-4 py-3">
                        <Badge variant={g.isPublished ? 'success' : 'warning'}>{g.isPublished ? 'Publicada' : 'Borrador'}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{fmtDate(g.createdAtUtc)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => togglePublish.mutate({ gradeId: g.id, publish: !g.isPublished })}>
                            {g.isPublished ? 'Despublicar' : 'Publicar'}
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => deleteGrade.mutate(g.id)}>Eliminar</Button>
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
