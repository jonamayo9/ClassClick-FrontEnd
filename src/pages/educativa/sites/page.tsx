import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

interface Site {
  id: string
  name: string
  code: string
  addressLine1?: string | null
  city?: string | null
  stateOrProvince?: string | null
  country?: string | null
  phone?: string | null
  email?: string | null
  isActive: boolean
  activeCommissions: number
  assignedUsers: number
}

interface SiteForm {
  name: string
  code: string
  addressLine1: string
  city: string
  stateOrProvince: string
  country: string
  phone: string
  email: string
  isActive: boolean
}

const emptyForm: SiteForm = {
  name: '',
  code: '',
  addressLine1: '',
  city: '',
  stateOrProvince: '',
  country: '',
  phone: '',
  email: '',
  isActive: true,
}

export function EducativaSitesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const qc = useQueryClient()
  const [form, setForm] = useState<SiteForm>(emptyForm)
  const [editing, setEditing] = useState<Site | null>(null)

  const sitesQuery = useQuery({
    queryKey: ['educativa-sites', slug],
    queryFn: () => apiService.get<Site[]>(`/api/educativa/${slug}/sites`),
    enabled: !!slug,
    retry: false,
  })

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name,
        code: form.code,
        addressLine1: form.addressLine1 || null,
        city: form.city || null,
        stateOrProvince: form.stateOrProvince || null,
        country: form.country || null,
        phone: form.phone || null,
        email: form.email || null,
        isActive: form.isActive,
      }
      if (editing) return apiService.put(`/api/educativa/${slug}/sites/${editing.id}`, payload)
      return apiService.post(`/api/educativa/${slug}/sites`, payload)
    },
    onSuccess: async () => {
      toast(editing ? 'Sede actualizada.' : 'Sede creada.')
      setForm(emptyForm)
      setEditing(null)
      await qc.invalidateQueries({ queryKey: ['educativa-sites', slug] })
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  const toggle = useMutation({
    mutationFn: (site: Site) => apiService.patch(`/api/educativa/${slug}/sites/${site.id}/active`, { isActive: !site.isActive }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['educativa-sites', slug] })
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  function startEdit(site: Site) {
    setEditing(site)
    setForm({
      name: site.name,
      code: site.code,
      addressLine1: site.addressLine1 ?? '',
      city: site.city ?? '',
      stateOrProvince: site.stateOrProvince ?? '',
      country: site.country ?? '',
      phone: site.phone ?? '',
      email: site.email ?? '',
      isActive: site.isActive,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Sedes</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Cada sede conserva su historial. Desactivar una sede no elimina datos.
        </p>
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-bold text-slate-700 dark:text-slate-200">
          {editing ? 'Editar sede' : 'Nueva sede'}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input placeholder="Nombre *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input placeholder="Código *" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          <Input placeholder="Dirección" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} />
          <Input placeholder="Ciudad" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <Input placeholder="Provincia" value={form.stateOrProvince} onChange={(e) => setForm({ ...form, stateOrProvince: e.target.value })} />
          <Input placeholder="País" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
          <Input placeholder="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Button loading={save.isPending} disabled={!form.name.trim() || !form.code.trim()} onClick={() => save.mutate()}>
            {editing ? 'Guardar cambios' : 'Crear sede'}
          </Button>
          {editing && (
            <Button variant="outline" onClick={() => { setEditing(null); setForm(emptyForm) }}>
              Cancelar
            </Button>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {sitesQuery.isLoading ? (
          <div className="flex justify-center p-10"><Spinner /></div>
        ) : sitesQuery.isError ? (
          <div className="p-6 text-sm text-red-600">No se pudieron cargar las sedes.</div>
        ) : (sitesQuery.data ?? []).length === 0 ? (
          <EmptyState icon="🏫" title="Sin sedes" description="Creá la primera sede de la institución." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Sede</th>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Ubicación</th>
                  <th className="px-4 py-3">Comisiones</th>
                  <th className="px-4 py-3">Usuarios</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(sitesQuery.data ?? []).map((site) => (
                  <tr key={site.id}>
                    <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">{site.name}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{site.code}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {[site.city, site.stateOrProvince, site.country].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{site.activeCommissions}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{site.assignedUsers}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-1 text-xs font-bold ${site.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500 dark:text-slate-400'}`}>
                        {site.isActive ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => startEdit(site)}>Editar</Button>
                        <Button size="sm" variant="outline" loading={toggle.isPending} onClick={() => toggle.mutate(site)}>
                          {site.isActive ? 'Desactivar' : 'Activar'}
                        </Button>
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
