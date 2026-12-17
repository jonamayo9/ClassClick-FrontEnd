import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { EmptyState } from '@/components/ui/empty-state'
import { ToastProvider, useToast } from '@/components/ui/toast'
import type { EducativaCommission, PagedResult } from '../types'

interface PromotionItem { studentUserId: string; studentName: string; eligible: boolean; promoted: boolean; message?: string | null }
interface PromotionResult { total: number; eligible: number; promoted: number; skipped: number; items: PromotionItem[] }

function PromocionesAcademicasInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const [fromCommissionId, setFromCommissionId] = useState('')
  const [toCommissionId, setToCommissionId] = useState('')
  const [completePrevious, setCompletePrevious] = useState(false)
  const [notes, setNotes] = useState('')
  const [result, setResult] = useState<PromotionResult | null>(null)
  const [loading, setLoading] = useState<'preview' | 'execute' | null>(null)

  const commissionsQuery = useQuery({
    queryKey: ['academic-promotion-commissions', slug],
    queryFn: () => apiService.get<PagedResult<EducativaCommission>>(`/api/educativa/${slug}/commissions?page=1&pageSize=200`),
    enabled: !!slug,
  })

  const commissions = commissionsQuery.data?.items ?? []

  async function run(mode: 'preview' | 'execute') {
    if (!fromCommissionId || !toCommissionId || fromCommissionId === toCommissionId) return
    setLoading(mode)
    try {
      const data = await apiService.post<PromotionResult>(`/api/educativa/${slug}/academic/promotions/${mode}`, {
        fromCommissionId,
        toCommissionId,
        completePreviousEnrollment: completePrevious,
        notes: notes || null,
      })
      setResult(data)
      if (mode === 'execute') toast(`Promoción ejecutada: ${data.promoted} alumnos.`, 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudo procesar la promoción.', 'error')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Promoción de alumnos</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Pasar alumnos de una comisión o nivel al siguiente, validando correlatividades.</p>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Comisión de origen
            <Select className="mt-1" value={fromCommissionId} onChange={(e) => setFromCommissionId(e.target.value)}>
              <option value="">Seleccionar…</option>
              {commissions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Comisión de destino
            <Select className="mt-1" value={toCommissionId} onChange={(e) => setToCommissionId(e.target.value)}>
              <option value="">Seleccionar…</option>
              {commissions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Motivo / ciclo
            <input className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej.: Ciclo lectivo 2027" />
          </label>
          <label className="flex items-end gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={completePrevious} onChange={(e) => setCompletePrevious(e.target.checked)} />
            Dar de baja la inscripción de origen al promover
          </label>
        </div>
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <Button variant="outline" loading={loading === 'preview'} disabled={!fromCommissionId || !toCommissionId || fromCommissionId === toCommissionId} onClick={() => run('preview')}>Previsualizar</Button>
          <Button loading={loading === 'execute'} disabled={!fromCommissionId || !toCommissionId || fromCommissionId === toCommissionId} onClick={() => run('execute')}>Ejecutar promoción</Button>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {!result ? (
          <EmptyState title="Sin resultados" description="Elegí origen y destino, y previsualizá la promoción." />
        ) : (
          <>
            <div className="flex flex-wrap gap-4 border-b border-slate-200 p-4 text-sm dark:border-slate-800">
              <span>Total: <b>{result.total}</b></span>
              <span className="text-emerald-700">Elegibles: <b>{result.eligible}</b></span>
              <span className="text-blue-600">Promovidos: <b>{result.promoted}</b></span>
              <span className="text-amber-700">Omitidos: <b>{result.skipped}</b></span>
            </div>
            {result.items.length === 0 ? <EmptyState title="Sin alumnos" description="La comisión de origen no tiene inscripciones activas." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      <th className="px-4 py-3">Alumno</th>
                      <th className="px-4 py-3 text-center">Elegible</th>
                      <th className="px-4 py-3 text-center">Promovido</th>
                      <th className="px-4 py-3">Detalle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {result.items.map((i) => (
                      <tr key={i.studentUserId}>
                        <td className="px-4 py-3 font-semibold">{i.studentName}</td>
                        <td className="px-4 py-3 text-center"><Badge variant={i.eligible ? 'success' : 'warning'}>{i.eligible ? 'Sí' : 'No'}</Badge></td>
                        <td className="px-4 py-3 text-center"><Badge variant={i.promoted ? 'success' : 'default'}>{i.promoted ? 'Sí' : 'No'}</Badge></td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{i.message ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}

export function EducativaPromocionesAcademicasPage() {
  return <ToastProvider><PromocionesAcademicasInner /></ToastProvider>
}
