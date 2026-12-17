import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'

interface Incident { id: string; date: string; categoryName?: string | null; status: string; measures?: string | null }

export function FamiliaConvivenciaPage() {
  const { companySlug, studentId } = useParams<{ companySlug: string; studentId: string }>()
  const slug = companySlug ?? ''
  const child = studentId ?? ''
  const query = useQuery({
    queryKey: ['family-coexistence', slug, child],
    queryFn: () => apiService.get<Incident[]>(`/api/educativa/family/${slug}/children/${child}/coexistence`),
    enabled: !!slug && !!child,
  })
  const rows = query.data ?? []

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Convivencia</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Registros publicados explícitamente para responsables. No muestra observaciones internas.</p>
      </div>
      <Card className="overflow-hidden p-0">
        {rows.length === 0 ? <EmptyState title="Sin registros" description="No hay registros de convivencia publicados para el alumno." /> : (
          <div className="divide-y dark:divide-slate-800">
            {rows.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div><p className="font-bold">{new Date(r.date).toLocaleDateString('es-AR')} · {r.categoryName ?? 'Sin clasificar'}</p>{r.measures && <p className="text-xs text-slate-500 dark:text-slate-400">Medidas: {r.measures}</p>}</div>
                <Badge variant={r.status === 'Closed' ? 'default' : 'warning'}>{r.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
