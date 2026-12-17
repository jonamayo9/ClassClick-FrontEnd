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
import { usePermission } from '@/hooks/usePermission'
import { fmtDate, type EducativaCommission, type EducativaStudentListItem } from '../types'

interface GuardianLink {
  id: string
  guardianUserId: string
  fullName: string
  email: string
  phone?: string | null
  relationshipType: string
  canViewAcademic: boolean
  canViewAttendance: boolean
  canViewGrades: boolean
  canViewPayments: boolean
  canPay: boolean
  canViewDocuments: boolean
  canUploadDocuments: boolean
  canAuthorize: boolean
  isActive: boolean
  validUntilUtc?: string | null
  revokedAtUtc?: string | null
}

interface Movement {
  id: string
  type: string
  fromCommissionName?: string | null
  toCommissionName?: string | null
  fromSiteName?: string | null
  toSiteName?: string | null
  reason?: string | null
  actorName?: string | null
  createdAtUtc: string
}

interface Authorization {
  id: string
  title: string
  description?: string | null
  status: string
  dueDateUtc?: string | null
  guardianName?: string | null
  respondedAtUtc?: string | null
  responseNote?: string | null
}

interface StudentDetail {
  enrollments: {
    id: string
    commissionId: string
    trainingName: string
    commissionName: string
    status: string
  }[]
}

interface SiteOption {
  id: string
  name: string
  isActive: boolean
}

const movementLabel: Record<string, string> = {
  EnrollmentCreated: 'Inscripción creada',
  EnrollmentCancelled: 'Inscripción cancelada',
  EnrollmentCompleted: 'Inscripción finalizada',
  SiteChanged: 'Cambio de sede',
  CommissionChanged: 'Cambio de comisión',
  MembershipDeactivated: 'Baja institucional',
  MembershipReactivated: 'Reactivación',
  GuardianLinked: 'Responsable vinculado',
  GuardianRevoked: 'Responsable desvinculado',
  GradePublished: 'Calificación publicada',
  AuthorizationRequested: 'Autorización solicitada',
  AuthorizationResponded: 'Autorización respondida',
}

const relationshipOptions = [
  { value: 'Mother', label: 'Madre' },
  { value: 'Father', label: 'Padre' },
  { value: 'Guardian', label: 'Tutor/a' },
  { value: 'Other', label: 'Otro' },
]

export function EducativaFamiliesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const canManageGuardians = usePermission('students')
  const canTransfer = usePermission('commissions')

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<EducativaStudentListItem | null>(null)
  const [showLinkForm, setShowLinkForm] = useState(false)
  const [linkForm, setLinkForm] = useState({
    email: '', firstName: '', lastName: '', password: '', phone: '',
    relationshipType: 'Guardian', canViewAcademic: true, canViewAttendance: true,
    canViewGrades: true, canViewPayments: true, canPay: false, canViewDocuments: true, canUploadDocuments: true, canAuthorize: false,
  })
  const [transferCommissionId, setTransferCommissionId] = useState('')
  const [transferEnrollmentId, setTransferEnrollmentId] = useState('')
  const [transferReason, setTransferReason] = useState('')
  const [siteId, setSiteId] = useState('')
  const [siteReason, setSiteReason] = useState('')
  const [authTitle, setAuthTitle] = useState('')
  const [authDescription, setAuthDescription] = useState('')

  const studentsQuery = useQuery({
    queryKey: ['familias-students', slug, page, search],
    queryFn: () => apiService.get<{ total: number; items: EducativaStudentListItem[] }>(
      `/api/educativa/${slug}/students?page=${page}&pageSize=20&search=${encodeURIComponent(search)}`,
    ),
    enabled: !!slug,
  })

  const students = studentsQuery.data?.items ?? []
  const total = studentsQuery.data?.total ?? 0

  const commissionsQuery = useQuery({
    queryKey: ['familias-commissions', slug],
    queryFn: () => apiService.get<EducativaCommission[]>(`/api/educativa/${slug}/commissions`),
    enabled: !!slug && !!selected && canTransfer,
  })

  const detailQuery = useQuery({
    queryKey: ['familias-detail', slug, selected?.userId],
    queryFn: () => apiService.get<StudentDetail>(`/api/educativa/${slug}/students/${selected!.userId}/detail`),
    enabled: !!slug && !!selected,
  })

  const sitesQuery = useQuery({
    queryKey: ['familias-sites', slug],
    queryFn: () => apiService.get<SiteOption[]>(`/api/educativa/${slug}/sites?includeInactive=false`),
    enabled: !!slug && !!selected,
  })

  const guardiansQuery = useQuery({
    queryKey: ['familias-guardians', slug, selected?.userId],
    queryFn: () => apiService.get<{ links: GuardianLink[] }>(
      `/api/educativa/${slug}/students/${selected!.userId}/guardians`,
    ),
    enabled: !!slug && !!selected,
  })

  const movementsQuery = useQuery({
    queryKey: ['familias-movements', slug, selected?.userId],
    queryFn: () => apiService.get<Movement[]>(
      `/api/educativa/${slug}/students/${selected!.userId}/movements?take=100`,
    ),
    enabled: !!slug && !!selected,
  })

  const authorizationsQuery = useQuery({
    queryKey: ['familias-authorizations', slug, selected?.userId],
    queryFn: () => apiService.get<Authorization[]>(
      `/api/educativa/${slug}/students/${selected!.userId}/authorizations`,
    ),
    enabled: !!slug && !!selected,
  })

  const invalidateSelected = async () => {
    if (!selected) return
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['familias-guardians', slug, selected.userId] }),
      qc.invalidateQueries({ queryKey: ['familias-movements', slug, selected.userId] }),
      qc.invalidateQueries({ queryKey: ['familias-authorizations', slug, selected.userId] }),
    ])
  }

  const linkMutation = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/students/${selected!.userId}/guardians`, {
      ...linkForm,
      firstName: linkForm.firstName || null,
      lastName: linkForm.lastName || null,
      password: linkForm.password || null,
      phone: linkForm.phone || null,
    }),
    onSuccess: async () => {
      setShowLinkForm(false)
      setLinkForm({
        email: '', firstName: '', lastName: '', password: '', phone: '',
        relationshipType: 'Guardian', canViewAcademic: true, canViewAttendance: true,
        canViewGrades: true, canViewPayments: true, canPay: false, canViewDocuments: true, canUploadDocuments: true, canAuthorize: false,
      })
      await invalidateSelected()
    },
  })

  const revokeMutation = useMutation({
    mutationFn: (linkId: string) => apiService.del(`/api/educativa/${slug}/students/${selected!.userId}/guardians/${linkId}`),
    onSuccess: invalidateSelected,
  })

  const transferMutation = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/students/${selected!.userId}/transfer`, {
      commissionId: transferCommissionId,
      commissionEnrollmentId: transferEnrollmentId || null,
      reason: transferReason || null,
    }),
    onSuccess: async () => {
      setTransferCommissionId('')
      setTransferEnrollmentId('')
      setTransferReason('')
      await invalidateSelected()
      await qc.invalidateQueries({ queryKey: ['familias-detail', slug, selected!.userId] })
    },
  })

  const siteMutation = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/students/${selected!.userId}/site`, {
      siteId,
      reason: siteReason || null,
    }),
    onSuccess: async () => {
      setSiteId('')
      setSiteReason('')
      await invalidateSelected()
      await qc.invalidateQueries({ queryKey: ['familias-detail', slug, selected!.userId] })
    },
  })

  const createAuthMutation = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/students/${selected!.userId}/authorizations`, {
      title: authTitle,
      description: authDescription || null,
    }),
    onSuccess: async () => {
      setAuthTitle('')
      setAuthDescription('')
      await invalidateSelected()
    },
  })

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Familias y alumnos</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Responsables, vínculos, movimientos académicos, traslados y autorizaciones.
        </p>
      </div>

      <Card className="p-4">
        <Input
          placeholder="Buscar alumno por nombre, apellido, correo o DNI…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
        />
        <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {studentsQuery.isLoading ? (
            <div className="flex justify-center p-6"><Spinner /></div>
          ) : students.length === 0 ? (
            <p className="p-4 text-sm text-slate-500 dark:text-slate-400">No se encontraron alumnos.</p>
          ) : students.map((student) => (
            <button
              key={student.userId}
              onClick={() => setSelected(student)}
              className={`flex w-full items-center justify-between gap-3 px-2 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                selected?.userId === student.userId ? 'bg-violet-50 dark:bg-violet-950/30' : ''
              }`}
            >
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-100">{student.fullName}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{student.email}{student.dni ? ` · DNI ${student.dni}` : ''}</p>
              </div>
              <Badge variant={student.isActive ? 'success' : 'danger'}>{student.isActive ? 'Activo' : 'Inactivo'}</Badge>
            </button>
          ))}
        </div>
        {total > 20 && (
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{total} alumnos</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Anterior</Button>
              <Button size="sm" variant="outline" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Siguiente</Button>
            </div>
          </div>
        )}
      </Card>

      {!selected ? (
        <Card><EmptyState icon="👨‍👩‍👧" title="Elegí un alumno" description="Seleccioná un alumno para gestionar su familia y movimientos." /></Card>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">{selected.fullName}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{selected.email}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setSelected(null)}>Cerrar ficha</Button>
          </div>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Responsables vinculados</h3>
              {canManageGuardians && (
                <Button size="sm" variant="primary" onClick={() => setShowLinkForm((v) => !v)}>
                  {showLinkForm ? 'Cancelar' : 'Vincular responsable'}
                </Button>
              )}
            </div>

            {showLinkForm && canManageGuardians && (
              <div className="space-y-3 border-b border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input placeholder="Correo *" value={linkForm.email} onChange={(e) => setLinkForm({ ...linkForm, email: e.target.value })} />
                  <Select value={linkForm.relationshipType} onChange={(e) => setLinkForm({ ...linkForm, relationshipType: e.target.value })}>
                    {relationshipOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </Select>
                  <Input placeholder="Nombre (cuenta nueva)" value={linkForm.firstName} onChange={(e) => setLinkForm({ ...linkForm, firstName: e.target.value })} />
                  <Input placeholder="Apellido (cuenta nueva)" value={linkForm.lastName} onChange={(e) => setLinkForm({ ...linkForm, lastName: e.target.value })} />
                  <Input placeholder="Contraseña (cuenta nueva, mín. 8)" type="password" value={linkForm.password} onChange={(e) => setLinkForm({ ...linkForm, password: e.target.value })} />
                  <Input placeholder="Teléfono" value={linkForm.phone} onChange={(e) => setLinkForm({ ...linkForm, phone: e.target.value })} />
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
                  {([
                    ['canViewAcademic', 'Ver académico'],
                    ['canViewAttendance', 'Ver asistencia'],
                    ['canViewGrades', 'Ver calificaciones'],
                    ['canViewPayments', 'Ver pagos'],
                    ['canPay', 'Pagar'],
                    ['canViewDocuments', 'Ver documentos'],
                    ['canUploadDocuments', 'Cargar documentos'],
                    ['canAuthorize', 'Autorizar'],
                  ] as const).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={linkForm[key]}
                        onChange={(e) => setLinkForm({ ...linkForm, [key]: e.target.checked })}
                      />
                      {label}
                    </label>
                  ))}
                </div>
                {linkMutation.isError && <p className="text-xs text-red-600">No se pudo vincular. Verificá el correo y la contraseña.</p>}
                <Button size="sm" variant="primary" loading={linkMutation.isPending} onClick={() => linkMutation.mutate()}>
                  Guardar vínculo
                </Button>
              </div>
            )}

            {guardiansQuery.isLoading ? (
              <div className="flex justify-center p-6"><Spinner /></div>
            ) : (guardiansQuery.data?.links ?? []).length === 0 ? (
              <EmptyState icon="👤" title="Sin responsables" description="Todavía no hay cuentas de responsables vinculadas." />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(guardiansQuery.data?.links ?? []).map((link) => (
                  <div key={link.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{link.fullName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{link.email} · {relationshipOptions.find((r) => r.value === link.relationshipType)?.label ?? link.relationshipType}</p>
                      <div className="mt-1 flex flex-wrap gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                        {link.canViewAcademic && <Badge variant="info">Académico</Badge>}
                        {link.canViewAttendance && <Badge variant="info">Asistencia</Badge>}
                        {link.canViewGrades && <Badge variant="info">Notas</Badge>}
                        {link.canViewPayments && <Badge variant="info">Pagos</Badge>}
                        {link.canViewDocuments && <Badge variant="info">Documentos</Badge>}
                        {link.canUploadDocuments && <Badge variant="info">Carga docs.</Badge>}
                        {link.canAuthorize && <Badge variant="violet">Autoriza</Badge>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={link.isActive ? 'success' : 'danger'}>{link.isActive ? 'Activo' : 'Revocado'}</Badge>
                      {link.isActive && canManageGuardians && (
                        <Button
                          size="sm"
                          variant="danger"
                          loading={revokeMutation.isPending}
                          onClick={() => {
                            if (window.confirm('¿Revocar el acceso de este responsable al alumno?')) revokeMutation.mutate(link.id)
                          }}
                        >
                          Revocar
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {canTransfer && (
            <Card className="p-5">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Traslado de comisión</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Conserva la inscripción, pagos e historial. Sólo se permite dentro de la misma formación.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Select value={transferEnrollmentId} onChange={(e) => setTransferEnrollmentId(e.target.value)}>
                  <option value="">Inscripción activa (automática)</option>
                  {(detailQuery.data?.enrollments ?? []).filter((e) => e.status === 'Active').map((e) => (
                    <option key={e.id} value={e.id}>{e.trainingName} · {e.commissionName}</option>
                  ))}
                </Select>
                <Select value={transferCommissionId} onChange={(e) => setTransferCommissionId(e.target.value)}>
                  <option value="">Comisión destino</option>
                  {(commissionsQuery.data ?? []).filter((c) => c.isActive).map((c) => (
                    <option key={c.id} value={c.id}>{c.trainingName} · {c.name}{c.siteName ? ` · ${c.siteName}` : ''}</option>
                  ))}
                </Select>
                <Input placeholder="Motivo (opcional)" value={transferReason} onChange={(e) => setTransferReason(e.target.value)} />
              </div>
              {transferMutation.isError && <p className="mt-2 text-xs text-red-600">No se pudo trasladar. Revisá la comisión destino.</p>}
              <Button
                className="mt-3"
                size="sm"
                variant="primary"
                disabled={!transferCommissionId}
                loading={transferMutation.isPending}
                onClick={() => transferMutation.mutate()}
              >
                Trasladar
              </Button>
            </Card>
          )}

          {canTransfer && (
            <Card className="p-5">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Cambio de sede</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Actualiza la sede principal del alumno sin modificar inscripciones ni pagos.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Select value={siteId} onChange={(e) => setSiteId(e.target.value)}>
                  <option value="">Sede destino</option>
                  {(sitesQuery.data ?? []).filter((s) => s.isActive).map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </Select>
                <Input placeholder="Motivo (opcional)" value={siteReason} onChange={(e) => setSiteReason(e.target.value)} />
              </div>
              {siteMutation.isError && <p className="mt-2 text-xs text-red-600">No se pudo cambiar la sede.</p>}
              <Button
                className="mt-3"
                size="sm"
                variant="primary"
                disabled={!siteId}
                loading={siteMutation.isPending}
                onClick={() => siteMutation.mutate()}
              >
                Cambiar sede
              </Button>
            </Card>
          )}

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Historial de movimientos</h3>
            </div>
            {movementsQuery.isLoading ? (
              <div className="flex justify-center p-6"><Spinner /></div>
            ) : (movementsQuery.data ?? []).length === 0 ? (
              <EmptyState icon="🕘" title="Sin movimientos" description="Todavía no se registraron movimientos." />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(movementsQuery.data ?? []).map((movement) => (
                  <div key={movement.id} className="px-5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{movementLabel[movement.type] ?? movement.type}</p>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{fmtDate(movement.createdAtUtc)}</span>
                    </div>
                    {(movement.fromCommissionName || movement.toCommissionName || movement.fromSiteName || movement.toSiteName) && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {movement.fromCommissionName && `Desde ${movement.fromCommissionName}`}
                        {movement.toCommissionName && ` → ${movement.toCommissionName}`}
                        {movement.fromSiteName && ` · Sede ${movement.fromSiteName}`}
                        {movement.toSiteName && ` → ${movement.toSiteName}`}
                      </p>
                    )}
                    {movement.reason && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{movement.reason}</p>}
                    {movement.actorName && <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Por {movement.actorName}</p>}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Autorizaciones</h3>
            </div>
            {canManageGuardians && (
              <div className="grid gap-3 border-b border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/40 sm:grid-cols-2">
                <Input placeholder="Título de la autorización" value={authTitle} onChange={(e) => setAuthTitle(e.target.value)} />
                <Input placeholder="Descripción (opcional)" value={authDescription} onChange={(e) => setAuthDescription(e.target.value)} />
                <Button size="sm" variant="primary" disabled={!authTitle.trim()} loading={createAuthMutation.isPending} onClick={() => createAuthMutation.mutate()}>
                  Solicitar autorización
                </Button>
              </div>
            )}
            {(authorizationsQuery.data ?? []).length === 0 ? (
              <EmptyState icon="✍️" title="Sin autorizaciones" description="No hay autorizaciones registradas." />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(authorizationsQuery.data ?? []).map((authorization) => (
                  <div key={authorization.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{authorization.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {authorization.dueDateUtc ? `Vence ${fmtDate(authorization.dueDateUtc)}` : 'Sin vencimiento'}
                        {authorization.guardianName ? ` · ${authorization.guardianName}` : ''}
                      </p>
                      {authorization.responseNote && <p className="text-xs text-slate-500 dark:text-slate-400">{authorization.responseNote}</p>}
                    </div>
                    <Badge variant={authorization.status === 'Approved' ? 'success' : authorization.status === 'Rejected' ? 'danger' : 'warning'}>
                      {authorization.status}
                    </Badge>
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
