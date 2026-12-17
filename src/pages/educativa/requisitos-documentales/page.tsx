import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { usePermission } from '@/hooks/usePermission'
import type { EducativaTraining, PagedResult } from '../types'

interface DocType { id: string; name: string; isActive: boolean }
interface Student { userId: string; fullName: string }
interface Cycle { id: string; name: string; year: number }
interface Rule { id: string; documentTypeId: string; documentTypeName: string; trainingId?: string | null; trainingLevelId?: string | null; academicCycleId?: string | null; isRequired: boolean; behavior?: string | null; isActive: boolean; notes?: string | null }

function RequisitosInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const toast = useToast()
  const canManageExceptions = usePermission('document-exceptions')
  const [docTypeId, setDocTypeId] = useState('')
  const [trainingId, setTrainingId] = useState('')
  const [levelId, setLevelId] = useState('')
  const [cycleId, setCycleId] = useState('')
  const [required, setRequired] = useState(true)
  const [behavior, setBehavior] = useState('RequiredNonBlocking')
  const [saving, setSaving] = useState(false)
  const [exceptionStudentId, setExceptionStudentId] = useState('')
  const [exceptionDocTypeId, setExceptionDocTypeId] = useState('')
  const [exceptionReason, setExceptionReason] = useState('')
  const [exceptionSaving, setExceptionSaving] = useState(false)
  const [exceptionRevoking, setExceptionRevoking] = useState<string | null>(null)

  const typesQuery = useQuery({ queryKey: ['doc-types', slug], queryFn: () => apiService.get<DocType[]>(`/api/admin/${slug}/document-types`), enabled: !!slug })
  const trainingsQuery = useQuery({ queryKey: ['doc-trainings', slug], queryFn: () => apiService.get<PagedResult<EducativaTraining>>(`/api/educativa/${slug}/trainings?pageSize=200`), enabled: !!slug })
  const cyclesQuery = useQuery({ queryKey: ['doc-cycles', slug], queryFn: () => apiService.get<Cycle[]>(`/api/educativa/${slug}/academic/cycles?includeInactive=true`), enabled: !!slug })
  const levelsQuery = useQuery({ queryKey: ['doc-levels', slug, trainingId], queryFn: () => apiService.get<Array<{ id: string; name: string; sequence: number }>>(`/api/educativa/${slug}/trainings/${trainingId}/levels`), enabled: !!slug && !!trainingId })
  const rulesQuery = useQuery({ queryKey: ['doc-rules', slug], queryFn: () => apiService.get<Rule[]>(`/api/educativa/${slug}/document-requirements`), enabled: !!slug })
  const exceptionsQuery = useQuery({
    queryKey: ['doc-exceptions', slug, exceptionStudentId],
    queryFn: () => apiService.get<Array<{ id: string; documentTypeId: string; reason: string; createdAtUtc: string }>>(`/api/educativa/${slug}/document-requirements/exceptions?studentUserId=${exceptionStudentId}`),
    enabled: !!slug && !!exceptionStudentId && canManageExceptions,
  })
  const studentsQuery = useQuery({
    queryKey: ['doc-students', slug],
    queryFn: () => apiService.get<PagedResult<Student>>(`/api/educativa/${slug}/students?page=1&pageSize=200`),
    enabled: !!slug && canManageExceptions,
  })

  const types = typesQuery.data ?? []
  const trainings = trainingsQuery.data?.items ?? []
  const cycles = cyclesQuery.data ?? []
  const rules = rulesQuery.data ?? []
  const students = studentsQuery.data?.items ?? []

  async function create() {
    if (!docTypeId) return
    setSaving(true)
    try {
      await apiService.post(`/api/educativa/${slug}/document-requirements`, {
        documentTypeId: docTypeId, trainingId: trainingId || null, trainingLevelId: levelId || null,
        academicCycleId: cycleId || null, isRequired: required, behavior, isActive: true,
      })
      await qc.invalidateQueries({ queryKey: ['doc-rules', slug] })
      setDocTypeId('')
      toast('Requisito creado.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo crear.', 'error') }
    finally { setSaving(false) }
  }

  async function createException() {
    if (!exceptionStudentId || !exceptionDocTypeId || !exceptionReason.trim()) return
    setExceptionSaving(true)
    try {
      await apiService.post(`/api/educativa/${slug}/document-requirements/exceptions`, {
        studentUserId: exceptionStudentId,
        documentTypeId: exceptionDocTypeId,
        reason: exceptionReason,
      })
      await qc.invalidateQueries({ queryKey: ['doc-exceptions', slug, exceptionStudentId] })
      setExceptionReason('')
      toast('Excepción documental registrada.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo registrar la excepción.', 'error') }
    finally { setExceptionSaving(false) }
  }

  async function revokeException(id: string) {
    if (!window.confirm('¿Revocar esta excepción documental? Quedará auditada.')) return
    setExceptionRevoking(id)
    try {
      await apiService.del(`/api/educativa/${slug}/document-requirements/exceptions/${id}`)
      await qc.invalidateQueries({ queryKey: ['doc-exceptions', slug, exceptionStudentId] })
      toast('Excepción revocada.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo revocar la excepción.', 'error') }
    finally { setExceptionRevoking(null) }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Requisitos documentales</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Matriz por formación, nivel y ciclo. Se refleja en el legajo del alumno.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-4">
          <h2 className="font-black">Nuevo requisito</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Tipo documental
              <Select className="mt-1" value={docTypeId} onChange={(e) => setDocTypeId(e.target.value)}>
                <option value="">Seleccionar…</option>
                {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Formación
              <Select className="mt-1" value={trainingId} onChange={(e) => { setTrainingId(e.target.value); setLevelId('') }}>
                <option value="">Todas</option>
                {trainings.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Nivel
              <Select className="mt-1" value={levelId} onChange={(e) => setLevelId(e.target.value)} disabled={!trainingId}>
                <option value="">Todos</option>
                {(levelsQuery.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.sequence}. {l.name}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Ciclo
              <Select className="mt-1" value={cycleId} onChange={(e) => setCycleId(e.target.value)}>
                <option value="">Todos</option>
                {cycles.map((c) => <option key={c.id} value={c.id}>{c.year} · {c.name}</option>)}
              </Select>
            </label>
            <label className="flex items-end gap-2 text-sm text-slate-600 dark:text-slate-300">
              <Select value={behavior} onChange={(e) => { setBehavior(e.target.value); setRequired(e.target.value !== 'Optional') }}>
                <option value="Optional">Opcional</option>
                <option value="RequiredNonBlocking">Obligatorio no bloqueante</option>
                <option value="RequiredBlocking">Obligatorio bloqueante</option>
              </Select>
            </label>
          </div>
          <div className="mt-3 flex justify-end"><Button loading={saving} onClick={create}>Crear requisito</Button></div>
        </Card>

        <Card className="overflow-hidden p-0">
          <div className="border-b p-4 dark:border-slate-800"><h2 className="font-black">Requisitos configurados</h2></div>
          {rulesQuery.isLoading ? <div className="flex justify-center p-6"><Spinner /></div> : rules.length === 0 ? <EmptyState title="Sin requisitos" description="Creá el primer requisito documental." /> : (
            <div className="divide-y dark:divide-slate-800">
              {rules.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <div><p className="font-bold">{r.documentTypeName}</p><p className="text-xs text-slate-500 dark:text-slate-400">{r.isRequired ? 'Obligatorio' : 'Opcional'}{r.behavior === 'RequiredBlocking' ? ' · bloqueante' : ''}</p></div>
                  <Badge variant={r.isActive ? 'success' : 'default'}>{r.isActive ? 'Activo' : 'Inactivo'}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {canManageExceptions && (
        <Card className="p-4">
          <h2 className="font-black">Excepciones documentales</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Autoriza una excepción auditada para un alumno. Requiere motivo y permiso específico.</p>
          <div className="mt-3 grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto]">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Alumno
              <Select className="mt-1" value={exceptionStudentId} onChange={(e) => setExceptionStudentId(e.target.value)}>
                <option value="">Seleccionar…</option>
                {students.map((s) => <option key={s.userId} value={s.userId}>{s.fullName}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Tipo documental
              <Select className="mt-1" value={exceptionDocTypeId} onChange={(e) => setExceptionDocTypeId(e.target.value)}>
                <option value="">Seleccionar…</option>
                {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Motivo obligatorio
              <Input className="mt-1" value={exceptionReason} onChange={(e) => setExceptionReason(e.target.value)} placeholder="Fundamento de la excepción" />
            </label>
            <div className="flex items-end">
              <Button loading={exceptionSaving} disabled={!exceptionStudentId || !exceptionDocTypeId || !exceptionReason.trim()} onClick={createException}>Registrar excepción</Button>
            </div>
          </div>
          {exceptionStudentId && (
            <div className="mt-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Excepciones vigentes del alumno</p>
              {exceptionsQuery.isLoading ? (
                <div className="flex justify-center p-4"><Spinner /></div>
              ) : exceptionsQuery.isError ? (
                <p className="mt-2 text-xs text-rose-700">No se pudieron cargar las excepciones.</p>
              ) : (exceptionsQuery.data ?? []).length === 0 ? (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Sin excepciones registradas para el alumno.</p>
              ) : (
                <div className="mt-2 divide-y divide-slate-100 text-xs dark:divide-slate-800">
                  {(exceptionsQuery.data ?? []).map((e) => (
                    <div key={e.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-700 dark:text-slate-200">{types.find((t) => t.id === e.documentTypeId)?.name ?? 'Tipo documental'}</p>
                        <p className="text-slate-500 dark:text-slate-400">Motivo: {e.reason}</p>
                        <p className="text-slate-500 dark:text-slate-400">Vigencia: desde {new Date(e.createdAtUtc).toLocaleDateString('es-AR')} · sin vencimiento informado por el backend.</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="success">Registrada</Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          loading={exceptionRevoking === e.id}
                          onClick={() => { void revokeException(e.id) }}
                        >
                          Revocar
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
      )}
    </div>
  )
}

export function EducativaRequisitosPage() {
  return <ToastProvider><RequisitosInner /></ToastProvider>
}
