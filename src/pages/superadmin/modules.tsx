import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CardsSkeleton } from '@/components/ui/skeleton'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { BulkActionBar } from '@/components/ui/bulk-action-bar'
import { JobProgressCard } from '@/components/ui/job-progress-card'
import { apiService, getApiError } from '@/lib/api'

interface CompanyOption { id: string; name: string; slug?: string }
interface CatalogResponse { modules: string[] }

export default function SuperAdminModulesPage() {
  return <ToastProvider><ModulesContent /></ToastProvider>
}

function ModulesContent() {
  const toast = useToast()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([])
  const [selectedModules, setSelectedModules] = useState<Record<string, boolean>>({})
  const [activeJobId, setActiveJobId] = useState<string | null>(null)

  const { data: companies = [], isLoading: loadingCompanies, isError: errorCompanies, refetch: refetchCompanies, error: companiesError } = useQuery({
    queryKey: ['superadmin-company-options-modules'],
    queryFn: () => apiService.get<CompanyOption[]>('/api/superadmin/companies/options'),
  })

  const { data: catalog, isLoading: loadingCatalog } = useQuery({
    queryKey: ['superadmin-modules-catalog'],
    queryFn: () => apiService.get<CatalogResponse>('/api/superadmin/modules/catalog'),
  })

  const bulkMutation = useMutation({
    mutationFn: () => apiService.post<{ id: string }>('/api/superadmin/bulk-jobs/modules', {
      companyIds: selectedCompanies,
      modules: selectedModules,
      idempotencyKey: `mod:${selectedCompanies.length}:${Date.now()}:${Math.random().toString(36).slice(2, 10)}`,
    }),
    onSuccess: (job) => {
      setActiveJobId(job.id)
      setSelectedCompanies([])
      setSelectedModules({})
      toast('Job masivo de módulos iniciado.')
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  const { data: activeJob } = useQuery({
    queryKey: ['superadmin-bulk-job', activeJobId],
    queryFn: () => apiService.get<{
      id: string; status: string; total: number; processed: number; succeeded: number; failed: number; lastError?: string | null
    }>(`/api/superadmin/bulk-jobs/${activeJobId}`),
    enabled: !!activeJobId,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status && ['Completed', 'PartiallyFailed', 'Failed'].includes(status) ? false : 2000
    },
  })

  useEffect(() => {
    if (!activeJob || !activeJobId || !['Completed', 'PartiallyFailed', 'Failed'].includes(activeJob.status)) return
    qc.invalidateQueries({ queryKey: ['superadmin-companies'] })
    const timeout = window.setTimeout(() => setActiveJobId(null), 4000)
    return () => window.clearTimeout(timeout)
  }, [activeJob, activeJobId, qc])

  if (loadingCompanies || loadingCatalog) {
    return <div className="space-y-5 pb-8"><h1 className="text-xl font-black sm:text-2xl">Módulos</h1><CardsSkeleton count={4} /></div>
  }

  if (errorCompanies) {
    return (
      <div className="space-y-5 pb-8">
        <h1 className="text-xl font-black sm:text-2xl">Módulos</h1>
        <Card className="space-y-3 p-6">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudieron cargar las empresas.</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{getApiError(companiesError)}</p>
          <Button variant="outline" size="sm" onClick={() => void refetchCompanies()}>Reintentar</Button>
        </Card>
      </div>
    )
  }

  const modules = catalog?.modules ?? []
  const filteredCompanies = companies.filter((c) =>
    !search.trim() || `${c.name} ${c.slug ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()))
  const selectedModuleCodes = Object.keys(selectedModules)

  function toggleCompany(id: string) {
    setSelectedCompanies((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id])
  }

  function toggleAllCompanies() {
    if (filteredCompanies.length > 0 && filteredCompanies.every((c) => selectedCompanies.includes(c.id))) {
      setSelectedCompanies((current) => current.filter((id) => !filteredCompanies.some((c) => c.id === id)))
    } else {
      setSelectedCompanies((current) => Array.from(new Set([...current, ...filteredCompanies.map((c) => c.id)])))
    }
  }

  function setModuleSelection(code: string, value: '' | 'true' | 'false') {
    setSelectedModules((current) => {
      const next = { ...current }
      if (value === '') delete next[code]
      else next[code] = value === 'true'
      return next
    })
  }

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-xl font-black sm:text-2xl">Módulos</h1>
        <p className="mt-1 text-sm text-slate-500">
          Habilitá o deshabilitá módulos de forma masiva respetando las reglas de cada vertical.
        </p>
      </div>

      {activeJob && (
        <JobProgressCard
          title="Actualización masiva de módulos"
          status={activeJob.status}
          total={activeJob.total}
          processed={activeJob.processed}
          succeeded={activeJob.succeeded}
          failed={activeJob.failed}
          lastError={activeJob.lastError}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Empresas ({selectedCompanies.length} seleccionadas)</h2>
            <div className="flex gap-1.5">
              <Button variant="outline" size="sm" onClick={toggleAllCompanies}>Seleccionar visibles</Button>
              {selectedCompanies.length > 0 && (
                <Button variant="outline" size="sm" onClick={() => setSelectedCompanies([])}>Limpiar</Button>
              )}
            </div>
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar empresa..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {filteredCompanies.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">Sin empresas.</p>
            ) : filteredCompanies.map((company) => (
              <div key={company.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={selectedCompanies.includes(company.id)} onChange={() => toggleCompany(company.id)} />
                  <span className="min-w-0 flex-1 truncate">{company.name}</span>
                  <span className="text-[11px] text-slate-400">{company.slug}</span>
                </label>
                <button
                  type="button"
                  onClick={() => navigate(`/superadmin/companies/${company.id}/detail`)}
                  className="shrink-0 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Detalle
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Cambios de módulos ({selectedModuleCodes.length})</h2>
            {selectedModuleCodes.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => setSelectedModules({})}>Limpiar</Button>
            )}
          </div>
          <div className="grid max-h-80 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
            {modules.map((code) => {
              const value = selectedModules[code] === undefined ? '' : selectedModules[code] ? 'true' : 'false'
              return (
                <label key={code} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700">
                  <span className="min-w-0 flex-1 break-all">{code}</span>
                  <select
                    value={value}
                    onChange={(e) => setModuleSelection(code, e.target.value as '' | 'true' | 'false')}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] dark:border-slate-600 dark:bg-slate-900"
                  >
                    <option value="">Sin cambios</option>
                    <option value="true">Habilitar</option>
                    <option value="false">Deshabilitar</option>
                  </select>
                </label>
              )
            })}
          </div>
          <Button
            className="w-full bg-slate-800 text-white hover:bg-slate-700"
            loading={bulkMutation.isPending}
            disabled={selectedCompanies.length === 0 || selectedModuleCodes.length === 0}
            onClick={() => bulkMutation.mutate()}
          >
            Aplicar a {selectedCompanies.length} empresa{selectedCompanies.length === 1 ? '' : 's'}
          </Button>
        </Card>
      </div>

      <BulkActionBar selectedCount={selectedCompanies.length} onClear={() => setSelectedCompanies([])}>
        <span className="text-xs text-slate-500 dark:text-slate-400">{selectedModuleCodes.length} cambio{selectedModuleCodes.length === 1 ? '' : 's'} de módulos</span>
        <Button
          size="sm"
          className="bg-slate-800 text-white hover:bg-slate-700"
          loading={bulkMutation.isPending}
          disabled={selectedModuleCodes.length === 0}
          onClick={() => bulkMutation.mutate()}
        >
          Aplicar cambios
        </Button>
      </BulkActionBar>
    </div>
  )
}
