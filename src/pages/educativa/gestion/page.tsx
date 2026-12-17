import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { DatePicker } from '@/components/ui/date-picker'

type Tab = 'procedures' | 'certificates' | 'relationships' | 'authorizations'

interface ProcedureRow {
  id: string
  title: string
  type: string
  status: string
  studentName?: string | null
  requesterName: string
  assignedToName?: string | null
  createdAtUtc: string
  resolutionNote?: string | null
}
interface CertificateRequestRow {
  id: string
  studentName?: string | null
  certificateTypeName?: string | null
  status: string
  emittedAtUtc?: string | null
  certificateNumber?: string | null
  verificationCode?: string | null
  revokedAtUtc?: string | null
}
interface Template {
  id: string
  name: string
  certificateTypeName?: string | null
  body: string
  isActive: boolean
  version: number
}
interface Relationship {
  id: string
  code: string
  name: string
  isActive: boolean
  sortOrder: number
}
interface StudentRow { userId: string; firstName?: string; lastName?: string; fullName?: string; email?: string }
interface AuthorizationRow {
  id: string
  title: string
  description?: string | null
  category: string
  text?: string | null
  version: number
  evidenceUrl?: string | null
  status: string
  dueDateUtc?: string | null
  respondedAtUtc?: string | null
  responseNote?: string | null
  createdAtUtc: string
}

const statusBadge = (s: string) => {
  const v = s.toLowerCase()
  if (v.includes('approved') || v.includes('emitted') || v.includes('emitido')) return <Badge variant="success">{s}</Badge>
  if (v.includes('pending') || v.includes('review') || v.includes('information')) return <Badge variant="warning">{s}</Badge>
  if (v.includes('reject') || v.includes('cancel')) return <Badge variant="danger">{s}</Badge>
  return <Badge variant="info">{s}</Badge>
}

export function EducativaManagementPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('procedures')

  const [procedureStatus, setProcedureStatus] = useState('')
  const [procedureNote, setProcedureNote] = useState('')
  const [templateName, setTemplateName] = useState('')
  const [templateBody, setTemplateBody] = useState('')
  const [templateTypeId, setTemplateTypeId] = useState('')
  const [relationshipCode, setRelationshipCode] = useState('')
  const [relationshipName, setRelationshipName] = useState('')
  const [authorizationStudentSearch, setAuthorizationStudentSearch] = useState('')
  const [authorizationStudentId, setAuthorizationStudentId] = useState('')
  const [authorizationTitle, setAuthorizationTitle] = useState('')
  const [authorizationText, setAuthorizationText] = useState('')
  const [authorizationCategory, setAuthorizationCategory] = useState('General')
  const [authorizationDue, setAuthorizationDue] = useState('')

  const proceduresQuery = useQuery({
    queryKey: ['edu-procedures', slug],
    queryFn: () => apiService.get<{ items: ProcedureRow[] }>(`/api/educativa/${slug}/procedures?page=1&pageSize=20`),
    enabled: !!slug && tab === 'procedures',
  })
  const certificatesQuery = useQuery({
    queryKey: ['edu-certificates', slug],
    queryFn: () => apiService.get<{ items: CertificateRequestRow[] }>(`/api/educativa/${slug}/certificates/requests?page=1&pageSize=20`),
    enabled: !!slug && tab === 'certificates',
  })
  const templatesQuery = useQuery({
    queryKey: ['edu-cert-templates', slug],
    queryFn: () => apiService.get<Template[]>(`/api/educativa/${slug}/certificates/templates`),
    enabled: !!slug && tab === 'certificates',
  })
  const typesQuery = useQuery({
    queryKey: ['edu-cert-types', slug],
    queryFn: () => apiService.get<Array<{ id: string; name: string }>>(`/api/educativa/${slug}/certificates/types`),
    enabled: !!slug && tab === 'certificates',
  })
  const relationshipsQuery = useQuery({
    queryKey: ['edu-relationships', slug],
    queryFn: () => apiService.get<Relationship[]>(`/api/educativa/${slug}/guardian-relationships`),
    enabled: !!slug && tab === 'relationships',
  })
  const authorizationStudentsQuery = useQuery({
    queryKey: ['edu-authorization-students', slug, authorizationStudentSearch],
    queryFn: async () => {
      const data = await apiService.get<StudentRow[] | { items: StudentRow[] }>(`/api/educativa/${slug}/students?search=${encodeURIComponent(authorizationStudentSearch)}&page=1&pageSize=20`)
      return Array.isArray(data) ? data : data.items ?? []
    },
    enabled: !!slug && tab === 'authorizations',
  })
  const authorizationsQuery = useQuery({
    queryKey: ['edu-authorizations', slug, authorizationStudentId],
    queryFn: () => apiService.get<AuthorizationRow[]>(`/api/educativa/${slug}/students/${authorizationStudentId}/authorizations`),
    enabled: !!slug && !!authorizationStudentId && tab === 'authorizations',
  })

  const invalidate = (keys: string[]) => Promise.all(keys.map((key) => qc.invalidateQueries({ queryKey: [key, slug] })))

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => apiService.patch(`/api/educativa/${slug}/procedures/${id}/status`, { status, note: procedureNote || null }),
    onSuccess: async () => { setProcedureNote(''); await invalidate(['edu-procedures']) },
  })
  const createTemplate = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/certificates/templates`, {
      name: templateName, body: templateBody, certificateTypeId: templateTypeId || null,
    }),
    onSuccess: async () => { setTemplateName(''); setTemplateBody(''); await invalidate(['edu-cert-templates']) },
  })
  const issueCertificate = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/certificates/requests/${id}/issue`, { issuerName: 'Administración' }),
    onSuccess: () => invalidate(['edu-certificates']),
  })
  const revokeCertificate = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/certificates/requests/${id}/revoke`, { reason: window.prompt('Motivo de revocación') ?? 'Revocado' }),
    onSuccess: () => invalidate(['edu-certificates']),
  })
  const createRelationship = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/guardian-relationships`, { code: relationshipCode, name: relationshipName }),
    onSuccess: async () => { setRelationshipCode(''); setRelationshipName(''); await invalidate(['edu-relationships']) },
  })
  const createAuthorization = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/students/${authorizationStudentId}/authorizations`, {
      title: authorizationTitle,
      text: authorizationText || null,
      category: authorizationCategory,
      dueDateUtc: authorizationDue ? `${authorizationDue}T23:59:59Z` : null,
    }),
    onSuccess: async () => {
      setAuthorizationTitle(''); setAuthorizationText(''); setAuthorizationDue('')
      await qc.invalidateQueries({ queryKey: ['edu-authorizations', slug, authorizationStudentId] })
    },
  })
  const cancelAuthorization = useMutation({
    mutationFn: (id: string) => apiService.del(`/api/educativa/${slug}/students/${authorizationStudentId}/authorizations/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['edu-authorizations', slug, authorizationStudentId] }),
  })

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Trámites, certificados y relaciones</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Gestión administrativa de solicitudes, emisión, revocación y catálogo familiar.</p>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {([['procedures', 'Trámites'], ['certificates', 'Certificados'], ['relationships', 'Relaciones familiares'], ['authorizations', 'Autorizaciones']] as [Tab, string][]).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold ${tab === id ? 'bg-violet-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'procedures' && (
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">Solicitudes y trámites</h2></div>
          {proceduresQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (proceduresQuery.data?.items ?? []).length === 0 ? <EmptyState icon="📋" title="Sin trámites" description="No hay solicitudes." /> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(proceduresQuery.data?.items ?? []).map((p) => (
                <div key={p.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{p.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{p.type} · {p.studentName ?? p.requesterName} · {p.assignedToName ?? 'Sin asignar'}</p>
                    </div>
                    {statusBadge(p.status)}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Select value={procedureStatus} onChange={(e) => setProcedureStatus(e.target.value)} className="max-w-[200px]">
                      <option value="">Nuevo estado</option>
                      <option value="InReview">En revisión</option>
                      <option value="RequiresInformation">Requiere información</option>
                      <option value="Approved">Aprobado</option>
                      <option value="Rejected">Rechazado</option>
                      <option value="Cancelled">Cancelado</option>
                    </Select>
                    <Input placeholder="Motivo / nota" value={procedureNote} onChange={(e) => setProcedureNote(e.target.value)} className="max-w-[260px]" />
                    <Button size="sm" variant="primary" disabled={!procedureStatus} onClick={() => setStatus.mutate({ id: p.id, status: procedureStatus })}>Actualizar</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'certificates' && (
        <div className="space-y-5">
          <Card className="p-4">
            <h3 className="font-black text-slate-900 dark:text-white">Nueva plantilla</h3>
            <div className="mt-2 grid gap-2 md:grid-cols-4">
              <Input placeholder="Nombre" value={templateName} onChange={(e) => setTemplateName(e.target.value)} />
              <Input placeholder="Texto / cuerpo" value={templateBody} onChange={(e) => setTemplateBody(e.target.value)} />
              <Select value={templateTypeId} onChange={(e) => setTemplateTypeId(e.target.value)}>
                <option value="">Tipo (opcional)</option>
                {(typesQuery.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
              <Button size="sm" variant="primary" disabled={!templateName || !templateBody} loading={createTemplate.isPending} onClick={() => createTemplate.mutate()}>Crear plantilla</Button>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Campos disponibles: {'{student}, {training}, {commission}, {institution}, {cycle}, {date}'}.</p>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">Solicitudes de certificados</h2></div>
            {certificatesQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (certificatesQuery.data?.items ?? []).length === 0 ? <EmptyState icon="🎓" title="Sin solicitudes" description="No hay certificados solicitados." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(certificatesQuery.data?.items ?? []).map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{c.studentName} · {c.certificateTypeName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{c.certificateNumber ?? 'Sin número'}{c.verificationCode ? ` · ${c.verificationCode}` : ''}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {statusBadge(c.revokedAtUtc ? 'Revocado' : c.status)}
                      {!c.emittedAtUtc && <Button size="sm" variant="primary" onClick={() => issueCertificate.mutate(c.id)}>Emitir</Button>}
                      {c.emittedAtUtc && !c.revokedAtUtc && <Button size="sm" variant="danger" onClick={() => revokeCertificate.mutate(c.id)}>Revocar</Button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">Plantillas</h2></div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(templatesQuery.data ?? []).map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2 px-4 py-3">
                  <div><p className="font-bold text-slate-800 dark:text-slate-100">{t.name}</p><p className="text-xs text-slate-500 dark:text-slate-400">{t.certificateTypeName ?? 'Todos los tipos'} · v{t.version}</p></div>
                  <Badge variant={t.isActive ? 'success' : 'default'}>{t.isActive ? 'Activa' : 'Inactiva'}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'relationships' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
              <Input placeholder="Código (ej. grandmother)" value={relationshipCode} onChange={(e) => setRelationshipCode(e.target.value)} />
              <Input placeholder="Nombre visible" value={relationshipName} onChange={(e) => setRelationshipName(e.target.value)} />
              <Button size="sm" variant="primary" disabled={!relationshipCode || !relationshipName} loading={createRelationship.isPending} onClick={() => createRelationship.mutate()}>Agregar</Button>
            </div>
          </Card>
          <Card className="overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(relationshipsQuery.data ?? []).map((r) => (
                <div key={r.id} className="flex items-center justify-between px-4 py-3">
                  <div><p className="font-bold text-slate-800 dark:text-slate-100">{r.name}</p><p className="text-xs text-slate-500 dark:text-slate-400">{r.code}</p></div>
                  <Badge variant={r.isActive ? 'success' : 'default'}>{r.isActive ? 'Activa' : 'Inactiva'}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'authorizations' && (
        <div className="space-y-5">
          <Card className="p-4">
            <h2 className="font-black text-slate-900 dark:text-white">Nueva autorización</h2>
            <div className="mt-2 grid gap-2 md:grid-cols-3">
              <Input placeholder="Buscar alumno" value={authorizationStudentSearch} onChange={(e) => setAuthorizationStudentSearch(e.target.value)} />
              <Select value={authorizationStudentId} onChange={(e) => setAuthorizationStudentId(e.target.value)}>
                <option value="">Alumno</option>
                {(authorizationStudentsQuery.data ?? []).map((s) => (
                  <option key={s.userId} value={s.userId}>
                    {s.fullName ?? (`${s.firstName ?? ''} ${s.lastName ?? ''}`.trim() || s.email || s.userId)}
                  </option>
                ))}
              </Select>
              <Select value={authorizationCategory} onChange={(e) => setAuthorizationCategory(e.target.value)}>
                <option value="General">General</option>
                <option value="EducationalTrip">Salida educativa</option>
                <option value="ImageUse">Uso de imagen</option>
                <option value="SpecialActivity">Actividad especial</option>
                <option value="Medical">Médica</option>
                <option value="Administrative">Administrativa</option>
                <option value="Custom">Otra</option>
              </Select>
            </div>
            <div className="mt-2 grid gap-2 md:grid-cols-[1fr_180px_auto]">
              <Input placeholder="Título" value={authorizationTitle} onChange={(e) => setAuthorizationTitle(e.target.value)} />
              <DatePicker value={authorizationDue} onChange={setAuthorizationDue} />
              <Button size="sm" variant="primary" disabled={!authorizationStudentId || !authorizationTitle} loading={createAuthorization.isPending} onClick={() => createAuthorization.mutate()}>Solicitar</Button>
            </div>
            <textarea
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              rows={3}
              placeholder="Texto / detalle de la autorización"
              value={authorizationText}
              onChange={(e) => setAuthorizationText(e.target.value)}
            />
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">Autorizaciones del alumno</h2></div>
            {!authorizationStudentId ? <EmptyState icon="✍️" title="Elegí un alumno" description="Seleccioná un alumno para ver sus autorizaciones." /> : authorizationsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (authorizationsQuery.data ?? []).length === 0 ? <EmptyState icon="✍️" title="Sin autorizaciones" description="No hay solicitudes para este alumno." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(authorizationsQuery.data ?? []).map((a) => (
                  <div key={a.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">{a.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{a.category} · v{a.version} · Vence {a.dueDateUtc ? new Date(a.dueDateUtc).toLocaleDateString('es-AR') : '—'}</p>
                        {a.text && <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{a.text}</p>}
                        {a.responseNote && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Respuesta: {a.responseNote}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        {statusBadge(a.status)}
                        {a.status === 'Pending' && <Button size="sm" variant="danger" onClick={() => cancelAuthorization.mutate(a.id)}>Cancelar</Button>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
