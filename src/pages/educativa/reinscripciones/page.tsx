import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { EmptyState } from '@/components/ui/empty-state'
import { ToastProvider, useToast } from '@/components/ui/toast'
import type { EducativaCommission, EducativaTraining, PagedResult } from '../types'

interface Cycle { id: string; name: string; year: number }
interface Enrollment { id: string; userId: string; studentName: string; status: string }
interface Mapping { sourceCommissionId: string; targetCommissionId: string }
interface ResultItem {
  studentUserId: string
  studentName: string
  sourceCommissionId: string
  sourceCommissionName: string
  targetCommissionId: string
  targetCommissionName: string
  eligible: boolean
  enrolled: boolean
  message?: string | null
}
interface Result { total: number; eligible: number; enrolled: number; skipped: number; items: ResultItem[] }

function ReinscripcionesInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [sourceCycleId, setSourceCycleId] = useState('')
  const [sourceTrainingId, setSourceTrainingId] = useState('')
  const [sourceLevelId, setSourceLevelId] = useState('')
  const [targetCycleId, setTargetCycleId] = useState('')
  const [targetTrainingId, setTargetTrainingId] = useState('')
  const [targetLevelId, setTargetLevelId] = useState('')
  const [targets, setTargets] = useState<Record<string, string>>({})
  const [completePrevious, setCompletePrevious] = useState(false)
  const [notes, setNotes] = useState('')
  const [students, setStudents] = useState<Enrollment[]>([])
  const [selectedStudents, setSelectedStudents] = useState<string[]>([])
  const [result, setResult] = useState<Result | null>(null)
  const [loading, setLoading] = useState<'preview' | 'execute' | 'students' | null>(null)

  const cyclesQuery = useQuery({
    queryKey: ['reinsc-cycles', slug],
    queryFn: () => apiService.get<Cycle[]>(`/api/educativa/${slug}/academic/cycles?includeInactive=true`),
    enabled: !!slug,
  })
  const trainingsQuery = useQuery({
    queryKey: ['reinsc-trainings', slug],
    queryFn: () => apiService.get<PagedResult<EducativaTraining>>(`/api/educativa/${slug}/trainings?pageSize=200`),
    enabled: !!slug,
  })
  const sourceLevelsQuery = useQuery({
    queryKey: ['reinsc-levels', slug, sourceTrainingId],
    queryFn: () => apiService.get<Array<{ id: string; name: string; sequence: number }>>(`/api/educativa/${slug}/trainings/${sourceTrainingId}/levels`),
    enabled: !!slug && !!sourceTrainingId,
  })
  const targetLevelsQuery = useQuery({
    queryKey: ['reinsc-target-levels', slug, targetTrainingId],
    queryFn: () => apiService.get<Array<{ id: string; name: string; sequence: number }>>(`/api/educativa/${slug}/trainings/${targetTrainingId}/levels`),
    enabled: !!slug && !!targetTrainingId,
  })
  const commissionsQuery = useQuery({
    queryKey: ['reinsc-commissions', slug, sourceCycleId, targetCycleId],
    queryFn: () => apiService.get<PagedResult<EducativaCommission>>(`/api/educativa/${slug}/commissions?page=1&pageSize=200`),
    enabled: !!slug,
  })

  const cycles = cyclesQuery.data ?? []
  const trainings = trainingsQuery.data?.items ?? []
  const commissions = commissionsQuery.data?.items ?? []

  const sourceCommissions = useMemo(() => commissions.filter((c) =>
    (!sourceCycleId || c.academicCycleId === sourceCycleId) &&
    (!sourceTrainingId || c.trainingId === sourceTrainingId) &&
    (!sourceLevelId || c.trainingLevelId === sourceLevelId)
  ), [commissions, sourceCycleId, sourceTrainingId, sourceLevelId])

  const targetCommissions = useMemo(() => commissions.filter((c) =>
    (!targetCycleId || c.academicCycleId === targetCycleId) &&
    (!targetTrainingId || c.trainingId === targetTrainingId) &&
    (!targetLevelId || c.trainingLevelId === targetLevelId) &&
    c.isActive
  ), [commissions, targetCycleId, targetTrainingId, targetLevelId])

  const mappings: Mapping[] = sourceCommissions
    .map((c) => ({ sourceCommissionId: c.id, targetCommissionId: targets[c.id] ?? '' }))
    .filter((m) => !!m.targetCommissionId)

  function payload() {
    return {
      sourceAcademicCycleId: sourceCycleId || null,
      sourceTrainingId: sourceTrainingId || null,
      sourceLevelId: sourceLevelId || null,
      targetAcademicCycleId: targetCycleId,
      targetTrainingId: targetTrainingId || null,
      targetLevelId: targetLevelId || null,
      mappings,
      studentUserIds: selectedStudents,
      completePreviousEnrollment: completePrevious,
      notes: notes || null,
    }
  }

  async function loadStudents() {
    if (mappings.length === 0) return
    setLoading('students')
    try {
      const all: Enrollment[] = []
      for (const mapping of mappings) {
        const rows = await apiService.get<Enrollment[]>(`/api/educativa/${slug}/commissions/${mapping.sourceCommissionId}/enrollments`)
        all.push(...rows.filter((r) => r.status !== 'Cancelled' && r.status !== 'Completed'))
      }
      const seen = new Set<string>()
      const unique = all.filter((r) => {
        if (seen.has(r.userId)) return false
        seen.add(r.userId)
        return true
      })
      setStudents(unique)
      setSelectedStudents(unique.map((s) => s.userId))
      toast(`${unique.length} alumnos cargados.`, 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudieron cargar los alumnos.', 'error')
    } finally {
      setLoading(null)
    }
  }

  async function run(mode: 'preview' | 'execute') {
    if (!targetCycleId || mappings.length === 0) return
    setLoading(mode)
    try {
      const data = await apiService.post<Result>(`/api/educativa/${slug}/academic/reinscriptions/${mode}`, payload())
      setResult(data)
      if (mode === 'execute') toast(`Reinscripción ejecutada: ${data.enrolled} alumnos.`, 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudo procesar la reinscripción.', 'error')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Reinscripción por ciclo</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Reinscripción administrativa masiva: no es promoción ni cancela deudas históricas.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="font-black text-slate-800 dark:text-white">Origen</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Ciclo
              <Select className="mt-1" value={sourceCycleId} onChange={(e) => { setSourceCycleId(e.target.value); setTargets({}); setStudents([]) }}>
                <option value="">Todos</option>
                {cycles.map((c) => <option key={c.id} value={c.id}>{c.year} · {c.name}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Formación
              <Select className="mt-1" value={sourceTrainingId} onChange={(e) => { setSourceTrainingId(e.target.value); setSourceLevelId(''); setTargets({}); setStudents([]) }}>
                <option value="">Todas</option>
                {trainings.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Nivel
              <Select className="mt-1" value={sourceLevelId} onChange={(e) => { setSourceLevelId(e.target.value); setTargets({}); setStudents([]) }} disabled={!sourceTrainingId}>
                <option value="">Todos</option>
                {(sourceLevelsQuery.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.sequence}. {l.name}</option>)}
              </Select>
            </label>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="font-black text-slate-800 dark:text-white">Destino</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Ciclo *
              <Select className="mt-1" value={targetCycleId} onChange={(e) => { setTargetCycleId(e.target.value); setTargets({}) }}>
                <option value="">Seleccionar…</option>
                {cycles.map((c) => <option key={c.id} value={c.id}>{c.year} · {c.name}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Formación
              <Select className="mt-1" value={targetTrainingId} onChange={(e) => { setTargetTrainingId(e.target.value); setTargetLevelId('') }}>
                <option value="">Todas</option>
                {trainings.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Nivel
              <Select className="mt-1" value={targetLevelId} onChange={(e) => setTargetLevelId(e.target.value)} disabled={!targetTrainingId}>
                <option value="">Todos</option>
                {(targetLevelsQuery.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.sequence}. {l.name}</option>)}
              </Select>
            </label>
            <label className="flex items-end gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={completePrevious} onChange={(e) => setCompletePrevious(e.target.checked)} />
              Dar de baja la inscripción de origen
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Motivo / nota
              <input className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej.: Reinscripción ciclo 2027" />
            </label>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-slate-200 p-4 dark:border-slate-800">
          <h2 className="font-black text-slate-800 dark:text-white">Mapeo de comisiones</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Asigná una comisión destino para cada comisión de origen. Sólo se procesan las filas mapeadas.</p>
        </div>
        {sourceCommissions.length === 0 ? <EmptyState title="Sin comisiones de origen" description="Ajustá los filtros de ciclo, formación o nivel." /> : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sourceCommissions.map((c) => (
              <div key={c.id} className="grid gap-2 p-3 sm:grid-cols-[1fr_1fr]">
                <div>
                  <p className="text-sm font-bold">{c.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{c.trainingName}{c.trainingLevelName ? ` · ${c.trainingLevelName}` : ''}{c.academicCycleName ? ` · ${c.academicCycleName}` : ''}</p>
                </div>
                <Select value={targets[c.id] ?? ''} onChange={(e) => { setTargets((prev) => ({ ...prev, [c.id]: e.target.value })); setStudents([]) }}>
                  <option value="">Sin reinscripción</option>
                  {targetCommissions.map((t) => <option key={t.id} value={t.id}>{t.name}{t.trainingLevelName ? ` · ${t.trainingLevelName}` : ''}{t.academicCycleName ? ` · ${t.academicCycleName}` : ''}</option>)}
                </Select>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-black text-slate-800 dark:text-white">Alumnos</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Sin selección manual, la ejecución incluye todos los alumnos activos de las comisiones mapeadas.</p>
          </div>
          <Button variant="outline" loading={loading === 'students'} disabled={mappings.length === 0} onClick={loadStudents}>Cargar alumnos</Button>
        </div>
        {students.length > 0 && (
          <div className="mt-3 max-h-64 overflow-y-auto rounded-lg border border-slate-200 p-2 dark:border-slate-700">
            {students.map((s) => (
              <label key={s.userId} className="flex items-center gap-2 px-2 py-1 text-sm">
                <input
                  type="checkbox"
                  checked={selectedStudents.includes(s.userId)}
                  onChange={(e) => setSelectedStudents((prev) => e.target.checked ? [...prev, s.userId] : prev.filter((id) => id !== s.userId))}
                />
                {s.studentName}
              </label>
            ))}
          </div>
        )}
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <Button variant="outline" loading={loading === 'preview'} disabled={!targetCycleId || mappings.length === 0} onClick={() => run('preview')}>Previsualizar</Button>
          <Button loading={loading === 'execute'} disabled={!targetCycleId || mappings.length === 0} onClick={() => run('execute')}>Ejecutar reinscripción</Button>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {!result ? <EmptyState title="Sin resultados" description="Previsualizá para ver elegibles, exclusiones y motivos." /> : (
          <>
            <div className="flex flex-wrap gap-4 border-b border-slate-200 p-4 text-sm dark:border-slate-800">
              <span>Total: <b>{result.total}</b></span>
              <span className="text-emerald-700">Elegibles: <b>{result.eligible}</b></span>
              <span className="text-blue-600">Reinscriptos: <b>{result.enrolled}</b></span>
              <span className="text-amber-700">Omitidos: <b>{result.skipped}</b></span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <th className="px-4 py-3">Alumno</th>
                    <th className="px-4 py-3">Origen</th>
                    <th className="px-4 py-3">Destino</th>
                    <th className="px-4 py-3 text-center">Elegible</th>
                    <th className="px-4 py-3 text-center">Reinscripto</th>
                    <th className="px-4 py-3">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {result.items.map((i) => (
                    <tr key={`${i.studentUserId}-${i.targetCommissionId}`}>
                      <td className="px-4 py-3 font-semibold">{i.studentName}</td>
                      <td className="px-4 py-3">{i.sourceCommissionName}</td>
                      <td className="px-4 py-3">{i.targetCommissionName}</td>
                      <td className="px-4 py-3 text-center"><Badge variant={i.eligible ? 'success' : 'warning'}>{i.eligible ? 'Sí' : 'No'}</Badge></td>
                      <td className="px-4 py-3 text-center"><Badge variant={i.enrolled ? 'success' : 'default'}>{i.enrolled ? 'Sí' : 'No'}</Badge></td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{i.message ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}

export function EducativaReinscripcionesPage() {
  return <ToastProvider><ReinscripcionesInner /></ToastProvider>
}
