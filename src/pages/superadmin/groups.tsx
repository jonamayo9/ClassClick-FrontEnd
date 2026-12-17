import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CardsSkeleton } from '@/components/ui/skeleton'
import { apiService, getApiError } from '@/lib/api'

interface GroupChild {
  id: string
  name: string
  slug: string
  isActive: boolean
  status: string
  vertical?: string | null
}

interface Group {
  companyId: string
  name: string
  slug: string
  isActive: boolean
  status: string
  childrenCount: number
  activeChildrenCount: number
  activeMemberships: number
  children: GroupChild[]
}

export default function SuperAdminGroupsPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const { data = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['superadmin-groups'],
    queryFn: () => apiService.get<Group[]>('/api/superadmin/groups'),
  })

  if (isLoading) {
    return <div className="space-y-5 pb-8"><h1 className="text-xl font-black sm:text-2xl">Grupos</h1><CardsSkeleton count={4} /></div>
  }

  if (isError) {
    return (
      <div className="space-y-5 pb-8">
        <h1 className="text-xl font-black sm:text-2xl">Grupos</h1>
        <Card className="space-y-3 p-6">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudieron cargar los grupos.</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{getApiError(error)}</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Reintentar</Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-xl font-black sm:text-2xl">Grupos</h1>
        <p className="mt-1 text-sm text-slate-500">
          Empresas Group con sus empresas hijas y consolidado operativo. Las empresas individuales se gestionan desde Empresas, Módulos y su detalle.
        </p>
      </div>

      <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar grupo o hija..." className="max-w-sm" />

      {data.filter((group) => !search.trim() || `${group.name} ${group.slug} ${group.children.map((c) => `${c.name} ${c.slug}`).join(' ')}`.toLowerCase().includes(search.trim().toLowerCase())).length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">{search.trim() ? 'Sin grupos para la búsqueda.' : 'No hay empresas configuradas como grupo.'}</Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.filter((group) => !search.trim() || `${group.name} ${group.slug} ${group.children.map((c) => `${c.name} ${c.slug}`).join(' ')}`.toLowerCase().includes(search.trim().toLowerCase())).map((group) => (
            <Card key={group.companyId} className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <button type="button" onClick={() => navigate(`/superadmin/companies/${group.companyId}/detail`)} className="min-w-0 text-left">
                  <h2 className="truncate text-base font-bold underline-offset-2 hover:underline">{group.name}</h2>
                  <p className="text-xs text-slate-400">{group.slug}</p>
                </button>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${group.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {group.isActive ? 'Activa' : 'Inactiva'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60">
                  <p className="text-lg font-black">{group.childrenCount}</p>
                  <p className="text-[10px] text-slate-500">Hijas</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60">
                  <p className="text-lg font-black">{group.activeChildrenCount}</p>
                  <p className="text-[10px] text-slate-500">Hijas activas</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60">
                  <p className="text-lg font-black">{group.activeMemberships}</p>
                  <p className="text-[10px] text-slate-500">Membresías</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Empresas hijas</p>
                {group.children.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    Este grupo no tiene empresas hijas asignadas.
                  </p>
                ) : (
                  group.children.map((child) => (
                    <div key={child.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                      <button type="button" onClick={() => navigate(`/superadmin/companies/${child.id}/detail`)} className="min-w-0 text-left">
                        <p className="truncate text-sm font-semibold underline-offset-2 hover:underline">{child.name}</p>
                        <p className="text-xs text-slate-400">{child.slug}{child.vertical ? ` · ${child.vertical}` : ''}</p>
                      </button>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${child.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {child.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
