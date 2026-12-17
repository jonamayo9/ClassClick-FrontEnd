import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

interface AuditItem {
  id: string
  action: string
  entityType: string
  entityId?: string | null
  actorUserId?: string | null
  actorName?: string | null
  ipAddress?: string | null
  createdAtUtc: string
}

export function EducativaAuditPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''

  const query = useQuery({
    queryKey: ['educativa-audit', slug],
    queryFn: () => apiService.get<{ items: AuditItem[] }>(`/api/educativa/${slug}/audit?page=1&pageSize=100`),
    enabled: !!slug,
    retry: false,
  })

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Auditoría</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Cambios sensibles de identidad, permisos, sedes, personal, configuración y pagos.
        </p>
      </div>

      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="flex justify-center p-10"><Spinner /></div>
        ) : query.isError ? (
          <div className="p-6 text-sm text-red-600">No se pudo cargar la auditoría.</div>
        ) : (query.data?.items ?? []).length === 0 ? (
          <EmptyState icon="🧾" title="Sin eventos" description="Todavía no hay operaciones auditadas." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Acción</th>
                  <th className="px-4 py-3">Entidad</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(query.data?.items ?? []).map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{new Date(item.createdAtUtc).toLocaleString('es-AR')}</td>
                    <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">{item.action}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{item.entityType}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{item.actorName ?? item.actorUserId ?? 'Sistema'}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{item.ipAddress ?? '—'}</td>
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
