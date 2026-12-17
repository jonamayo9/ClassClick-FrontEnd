import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { EmptyState } from '@/components/ui/empty-state'
import { ToastProvider, useToast } from '@/components/ui/toast'
import type { EducativaTraining, PagedResult } from '../types'

interface Rule {
  id: string
  name: string
  isEnabled: boolean
  daysBeforeFirstDue?: number | null
  sendOnFirstDue: boolean
  daysAfterFirstDue?: number | null
  daysBeforeSecondDue?: number | null
  sendOnSecondDue: boolean
  overdueEveryDays?: number | null
  maxOverdueReminders?: number | null
  channelInApp: boolean
  channelEmail: boolean
  channelPush: boolean
  titleTemplate: string
  bodyTemplate: string
  sendToStudent: boolean
  sendToGuardians: boolean
  trainingId?: string | null
  trainingLevelId?: string | null
  academicCycleId?: string | null
}

interface Candidate {
  enrollmentObligationId: string
  studentName: string
  recipientUserId?: string
  recipientName: string
  recipientRole: string
  milestone: string
  channels: string
  title: string
  message: string
  dueDateUtc: string
  amount: number
  currency: string
}

interface Delivery {
  id: string
  studentName: string
  recipientName: string
  milestone: string
  channels: string
  title: string
  status: string
  error?: string | null
  createdAtUtc: string
}

const EMPTY: Rule = {
  id: '',
  name: 'Recordatorio de vencimiento',
  isEnabled: true,
  daysBeforeFirstDue: 3,
  sendOnFirstDue: true,
  daysAfterFirstDue: 2,
  daysBeforeSecondDue: null,
  sendOnSecondDue: false,
  overdueEveryDays: 7,
  maxOverdueReminders: 4,
  channelInApp: true,
  channelEmail: true,
  channelPush: true,
  titleTemplate: 'Recordatorio de pago',
  bodyTemplate: 'Hola {{alumno}}, te recordamos el vencimiento de {{concepto}} por {{importe}} el {{vencimiento}}.',
  sendToStudent: true,
  sendToGuardians: true,
  trainingId: null,
  trainingLevelId: null,
  academicCycleId: null,
}

function RecordatoriosInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const toast = useToast()
  const [form, setForm] = useState<Rule>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState<'preview' | 'execute' | null>(null)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [selected, setSelected] = useState<string[]>([])

  const rulesQuery = useQuery({ queryKey: ['reminder-rules', slug], queryFn: () => apiService.get<Rule[]>(`/api/educativa/${slug}/payment-reminders/rules`), enabled: !!slug })
  const historyQuery = useQuery({ queryKey: ['reminder-history', slug], queryFn: () => apiService.get<Delivery[]>(`/api/educativa/${slug}/payment-reminders/history?take=100`), enabled: !!slug })
  const trainingsQuery = useQuery({ queryKey: ['reminder-trainings', slug], queryFn: () => apiService.get<PagedResult<EducativaTraining>>(`/api/educativa/${slug}/trainings?pageSize=200`), enabled: !!slug })
  const cyclesQuery = useQuery({ queryKey: ['reminder-cycles', slug], queryFn: () => apiService.get<Array<{ id: string; name: string; year: number }>>(`/api/educativa/${slug}/academic/cycles?includeInactive=true`), enabled: !!slug })
  const levelsQuery = useQuery({
    queryKey: ['reminder-levels', slug, form.trainingId],
    queryFn: () => apiService.get<Array<{ id: string; name: string; sequence: number }>>(`/api/educativa/${slug}/trainings/${form.trainingId}/levels`),
    enabled: !!slug && !!form.trainingId,
  })

  const rules = rulesQuery.data ?? []
  const history = historyQuery.data ?? []
  const trainings = trainingsQuery.data?.items ?? []
  const cycles = cyclesQuery.data ?? []
  const selectedRule = rules.find((r) => r.id === form.id)

  const candidateObligations = useMemo(() => [...new Set(candidates.map((c) => c.enrollmentObligationId))], [candidates])

  function patch(partial: Partial<Rule>) {
    setForm((prev) => ({ ...prev, ...partial }))
  }

  async function save() {
    setSaving(true)
    try {
      if (form.id) await apiService.put(`/api/educativa/${slug}/payment-reminders/rules/${form.id}`, form)
      else await apiService.post(`/api/educativa/${slug}/payment-reminders/rules`, form)
      await qc.invalidateQueries({ queryKey: ['reminder-rules', slug] })
      toast('Regla guardada.', 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudo guardar la regla.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function remove(rule: Rule) {
    try {
      await apiService.del(`/api/educativa/${slug}/payment-reminders/rules/${rule.id}`)
      await qc.invalidateQueries({ queryKey: ['reminder-rules', slug] })
      if (form.id === rule.id) setForm(EMPTY)
      toast('Regla eliminada.', 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudo eliminar.', 'error')
    }
  }

  async function preview() {
    if (!form.id) {
      toast('Guardá la regla antes de previsualizar.', 'error')
      return
    }
    setLoading('preview')
    try {
      const res = await apiService.post<{ total: number; items: Candidate[] }>(`/api/educativa/${slug}/payment-reminders/rules/${form.id}/preview`, { obligationIds: [] })
      setCandidates(res.items)
      setSelected([...new Set(res.items.map((c) => c.enrollmentObligationId))])
      toast(`${res.total} recordatorios candidatos.`, 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudo previsualizar.', 'error')
    } finally {
      setLoading(null)
    }
  }

  async function execute() {
    if (!form.id) return
    if (!window.confirm(`¿Enviar recordatorios a ${selected.length} obligaciones? En local no se envían correos reales.`)) return
    setLoading('execute')
    try {
      const rows = await apiService.post<Delivery[]>(`/api/educativa/${slug}/payment-reminders/execute`, {
        ruleId: form.id,
        manual: true,
        obligationIds: selected,
      })
      await qc.invalidateQueries({ queryKey: ['reminder-history', slug] })
      toast(`${rows.length} recordatorios procesados.`, 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudieron enviar.', 'error')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Recordatorios de pago</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Individuales, masivos y automáticos. Excluye obligaciones pagadas, canceladas o sin saldo.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-black text-slate-800 dark:text-white">Regla</h2>
            <Button variant="outline" size="sm" onClick={() => setForm(EMPTY)}>Nueva regla</Button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Nombre
              <Input className="mt-1" value={form.name} onChange={(e) => patch({ name: e.target.value })} />
            </label>
            <label className="flex items-end gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={form.isEnabled} onChange={(e) => patch({ isEnabled: e.target.checked })} />
              Regla habilitada
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Días antes de cada vencimiento
              <Input className="mt-1" type="number" min={0} value={form.daysBeforeFirstDue ?? ''} onChange={(e) => patch({ daysBeforeFirstDue: e.target.value === '' ? null : Number(e.target.value) })} />
            </label>
            <label className="flex items-end gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={form.sendOnFirstDue} onChange={(e) => patch({ sendOnFirstDue: e.target.checked })} />
              Enviar el día de cada vencimiento
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Días después de cada vencimiento
              <Input className="mt-1" type="number" min={0} value={form.daysAfterFirstDue ?? ''} onChange={(e) => patch({ daysAfterFirstDue: e.target.value === '' ? null : Number(e.target.value) })} />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Días antes del 2° vencimiento (opcional)
              <Input className="mt-1" type="number" min={0} value={form.daysBeforeSecondDue ?? ''} onChange={(e) => patch({ daysBeforeSecondDue: e.target.value === '' ? null : Number(e.target.value) })} />
            </label>
            <label className="flex items-end gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={form.sendOnSecondDue} onChange={(e) => patch({ sendOnSecondDue: e.target.checked })} />
              Enviar el día del 2° vencimiento
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:col-span-2">
              Los envíos se calculan sobre todos los vencimientos configurados de la obligación, no sólo sobre el primero.
              La frecuencia de deuda vencida empieza después del último vencimiento.
            </p>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Frecuencia de deuda vencida (días)
              <Input className="mt-1" type="number" min={0} value={form.overdueEveryDays ?? ''} onChange={(e) => patch({ overdueEveryDays: e.target.value === '' ? null : Number(e.target.value) })} />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Máximo de recordatorios vencidos
              <Input className="mt-1" type="number" min={1} value={form.maxOverdueReminders ?? ''} onChange={(e) => patch({ maxOverdueReminders: e.target.value === '' ? null : Number(e.target.value) })} />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Formación (opcional)
              <Select className="mt-1" value={form.trainingId ?? ''} onChange={(e) => patch({ trainingId: e.target.value || null, trainingLevelId: null })}>
                <option value="">Todas</option>
                {trainings.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Nivel (opcional)
              <Select className="mt-1" value={form.trainingLevelId ?? ''} onChange={(e) => patch({ trainingLevelId: e.target.value || null })} disabled={!form.trainingId}>
                <option value="">Todos</option>
                {(levelsQuery.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.sequence}. {l.name}</option>)}
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Ciclo (opcional)
              <Select className="mt-1" value={form.academicCycleId ?? ''} onChange={(e) => patch({ academicCycleId: e.target.value || null })}>
                <option value="">Todos</option>
                {cycles.map((c) => <option key={c.id} value={c.id}>{c.year} · {c.name}</option>)}
              </Select>
            </label>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={form.channelInApp} onChange={(e) => patch({ channelInApp: e.target.checked })} />In-app</label>
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={form.channelEmail} onChange={(e) => patch({ channelEmail: e.target.checked })} />Correo</label>
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={form.channelPush} onChange={(e) => patch({ channelPush: e.target.checked })} />Push</label>
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={form.sendToStudent} onChange={(e) => patch({ sendToStudent: e.target.checked })} />Alumno</label>
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={form.sendToGuardians} onChange={(e) => patch({ sendToGuardians: e.target.checked })} />Responsables</label>
          </div>

          <label className="mt-3 block text-xs font-semibold text-slate-600 dark:text-slate-300">Título
            <Input className="mt-1" value={form.titleTemplate} onChange={(e) => patch({ titleTemplate: e.target.value })} />
          </label>
          <label className="mt-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">Mensaje
            <textarea className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" rows={3} value={form.bodyTemplate} onChange={(e) => patch({ bodyTemplate: e.target.value })} />
          </label>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Variables: {'{{alumno}} {{concepto}} {{importe}} {{vencimiento}} {{saldo}} {{institucion}}'}</p>

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button variant="outline" loading={loading === 'preview'} disabled={!form.id} onClick={preview}>Previsualizar</Button>
            <Button loading={saving} onClick={save}>Guardar regla</Button>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <div className="border-b border-slate-200 p-4 dark:border-slate-800">
            <h2 className="font-black text-slate-800 dark:text-white">Reglas</h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {rules.length === 0 ? <p className="p-4 text-sm text-slate-500 dark:text-slate-400">Sin reglas.</p> : rules.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 p-3">
                <div>
                  <p className="text-sm font-bold">{r.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{r.sendOnFirstDue ? 'Vencimiento · ' : ''}{r.overdueEveryDays ? `Cada ${r.overdueEveryDays} días` : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={r.isEnabled ? 'success' : 'default'}>{r.isEnabled ? 'Activa' : 'Inactiva'}</Badge>
                  <Button variant="outline" size="sm" onClick={() => { setForm(r); setCandidates([]); }}>Editar</Button>
                  <Button variant="ghost" size="sm" onClick={() => remove(r)}>Eliminar</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
          <div>
            <h2 className="font-black text-slate-800 dark:text-white">Previsualización</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{selected.length} obligaciones seleccionadas de {candidateObligations.length}.</p>
          </div>
          <Button loading={loading === 'execute'} disabled={selected.length === 0} onClick={execute}>Enviar seleccionados</Button>
        </div>
        {candidates.length === 0 ? <EmptyState title="Sin candidatos" description="Guardá una regla y previsualizá los recordatorios del día." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-xs uppercase text-slate-500 dark:text-slate-400"><th className="px-4 py-3">Alumno</th><th>Destinatario</th><th>Hito</th><th>Canales</th><th>Mensaje</th><th></th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {candidates.map((c, idx) => (
                  <tr key={`${c.enrollmentObligationId}-${c.recipientUserId ?? idx}`}>
                    <td className="px-4 py-2 font-semibold">{c.studentName}</td>
                    <td className="px-4 py-2">{c.recipientName} <span className="text-xs text-slate-500 dark:text-slate-400">{c.recipientRole}</span></td>
                    <td className="px-4 py-2">{c.milestone}</td>
                    <td className="px-4 py-2">{c.channels}</td>
                    <td className="px-4 py-2 text-slate-500 dark:text-slate-400">{c.title}</td>
                    <td className="px-4 py-2 text-right">
                      <input type="checkbox" checked={selected.includes(c.enrollmentObligationId)} onChange={(e) => setSelected((prev) => e.target.checked ? [...new Set([...prev, c.enrollmentObligationId])] : prev.filter((id) => id !== c.enrollmentObligationId))} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-800 dark:text-white">Historial</h2></div>
        {history.length === 0 ? <EmptyState title="Sin envíos" description="Los recordatorios procesados aparecerán acá." /> : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <div><p className="font-semibold">{h.studentName} → {h.recipientName}</p><p className="text-xs text-slate-500 dark:text-slate-400">{h.milestone} · {h.channels} · {new Date(h.createdAtUtc).toLocaleString('es-AR')}</p></div>
                <Badge variant={h.status === 'Sent' ? 'success' : h.status === 'Failed' ? 'danger' : 'default'}>{h.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

export function EducativaRecordatoriosPage() {
  return <ToastProvider><RecordatoriosInner /></ToastProvider>
}
