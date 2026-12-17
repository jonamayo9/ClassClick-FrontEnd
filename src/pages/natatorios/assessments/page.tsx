import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { DatePicker } from '@/components/ui/date-picker'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { MemberRemoteCombobox } from '../components/member-combobox'
import { usePermission } from '@/hooks/usePermission'
import { FieldLabel, FormError, shortDate } from '../components/finance-ui'
import { localTodayIso } from '../lib'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { remoteLookups } from '../remote-lookups'
import type {
  NatatoriosActivity,
  NatatoriosAssessment,
  NatatoriosAssessmentCriterion,
  NatatoriosAssessmentStatus,
  NatatoriosMemberLookup,
} from '@/types/natatorios'
import { CheckCircle2, ClipboardCheck, Pencil, Plus, Settings2, TrendingUp, XCircle } from 'lucide-react'

const STATUS_LABELS: Record<NatatoriosAssessmentStatus, string> = {
  Draft: 'Borrador',
  Submitted: 'Enviada',
  Approved: 'Aprobada',
  Rejected: 'Rechazada',
}

const STATUS_TONE: Record<NatatoriosAssessmentStatus, 'default' | 'warning' | 'success' | 'danger'> = {
  Draft: 'default',
  Submitted: 'warning',
  Approved: 'success',
  Rejected: 'danger',
}

interface AssessmentForm {
  memberId: string
  activityId: string
  enrollmentId: string
  assessmentDate: string
  generalResult: string
  recommendedLevelId: string
  observationsVisibleToMember: boolean
  notes: string
  items: { criterionId?: string | null; criterionName: string; score: string; achieved: boolean; notes: string }[]
}

const createEmptyForm = (): AssessmentForm => ({
  memberId: '',
  activityId: '',
  enrollmentId: '',
  assessmentDate: localTodayIso(),
  generalResult: '',
  recommendedLevelId: '',
  observationsVisibleToMember: false,
  notes: '',
  items: [],
})

export function NatatoriosAssessmentsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const queryClient = useQueryClient()
  const canManage = usePermission('natatorios-assessments-manage')
  const canAuthorize = usePermission('natatorios-level-changes-authorize')

  const [activeTab, setActiveTab] = useState<'assessments' | 'evolution' | 'pending' | 'criteria'>('assessments')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [evolutionMemberId, setEvolutionMemberId] = useState('')
  const [evolutionActivityId, setEvolutionActivityId] = useState('')
  const [evolutionPage, setEvolutionPage] = useState(1)

  const listStatus = activeTab === 'pending' ? 'Submitted' : statusFilter

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<NatatoriosAssessment | null>(null)
  const [form, setForm] = useState<AssessmentForm>(createEmptyForm)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [selectedMember, setSelectedMember] = useState<NatatoriosMemberLookup | null>(null)
  const [selectedActivity, setSelectedActivity] = useState<NatatoriosActivity | null>(null)

  const [detailTarget, setDetailTarget] = useState<NatatoriosAssessment | null>(null)
  const [approveTarget, setApproveTarget] = useState<NatatoriosAssessment | null>(null)
  const [approveLevelId, setApproveLevelId] = useState('')
  const [approveDate, setApproveDate] = useState(localTodayIso())
  const [approveScheduleId, setApproveScheduleId] = useState('')
  const [approveNotes, setApproveNotes] = useState('')
  const [approveError, setApproveError] = useState('')
  const [approving, setApproving] = useState(false)

  const [rejectTarget, setRejectTarget] = useState<NatatoriosAssessment | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejecting, setRejecting] = useState(false)

  const [criterionName, setCriterionName] = useState('')
  const [criterionDescription, setCriterionDescription] = useState('')
  const [criterionActivityId, setCriterionActivityId] = useState('')
  const [criterionBusy, setCriterionBusy] = useState(false)

  const [historyTarget, setHistoryTarget] = useState<NatatoriosAssessment | null>(null)
  const [historyPage, setHistoryPage] = useState(1)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const selectedActivityQuery = useQuery({
    queryKey: ['natatorios-assessment-selected-activity', slug, form.activityId],
    queryFn: () => apiService.get<NatatoriosActivity>(`/api/admin/${slug}/natatorios/activities/${form.activityId}`),
    enabled: !!slug && !!form.activityId && !selectedActivity,
    retry: false,
  })

  const formCriteriaQuery = useQuery({
    queryKey: ['natatorios-assessment-form-criteria', slug, form.activityId],
    queryFn: () => natatoriosApi.assessments.criteria(slug, form.activityId || undefined),
    enabled: !!slug && formOpen,
    retry: false,
  })

  const criteriaModalQuery = useQuery({
    queryKey: ['natatorios-assessment-modal-criteria', slug, criterionActivityId],
    queryFn: () => natatoriosApi.assessments.criteria(slug, criterionActivityId || undefined),
    enabled: !!slug && activeTab === 'criteria',
    retry: false,
  })

  const evolutionQuery = useQuery({
    queryKey: ['natatorios-assessment-evolution', slug, evolutionMemberId, evolutionActivityId, evolutionPage],
    queryFn: () =>
      natatoriosApi.assessments.levelHistory(slug, {
        memberId: evolutionMemberId || undefined,
        activityId: evolutionActivityId || undefined,
        page: evolutionPage,
        pageSize: 20,
      }),
    enabled: !!slug && activeTab === 'evolution',
    retry: false,
  })

  const historyQuery = useQuery({
    queryKey: ['natatorios-assessment-level-history', slug, historyTarget?.memberId, historyTarget?.activityId, historyPage],
    queryFn: () =>
      natatoriosApi.assessments.levelHistory(slug, {
        memberId: historyTarget!.memberId,
        activityId: historyTarget!.activityId,
        page: historyPage,
        pageSize: 20,
      }),
    enabled: !!slug && !!historyTarget,
    retry: false,
  })

  const listQuery = useQuery({
    queryKey: ['natatorios-assessments', slug, search, listStatus, page, pageSize],
    queryFn: () =>
      natatoriosApi.assessments.list(slug, {
        search: search || undefined,
        status: listStatus || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const criteria = formCriteriaQuery.data ?? []
  const modalCriteria = criteriaModalQuery.data ?? []
  const assessments = listQuery.data?.items ?? []
  const activeActivity = selectedActivity ?? selectedActivityQuery.data ?? null

  // Una aprobación impacta la evaluación, la inscripción/nivel del socio, el
  // historial de evolución, las aprobaciones pendientes, la ficha del socio y
  // los indicadores del dashboard. Se invalidan todas las consultas Natatorios
  // para que cada pantalla se actualice de inmediato.
  async function refreshNatatoriosData() {
    await queryClient.invalidateQueries({
      predicate: (query) =>
        Array.isArray(query.queryKey) &&
        typeof query.queryKey[0] === 'string' &&
        query.queryKey[0].startsWith('natatorios'),
    })
  }

  useEffect(() => {
    if (!formOpen || editing) return
    setForm((current) => ({
      ...current,
      items: (formCriteriaQuery.data ?? []).map((criterion) => ({
        criterionId: criterion.id,
        criterionName: criterion.name,
        score: '',
        achieved: false,
        notes: '',
      })),
    }))
  }, [formCriteriaQuery.data, formOpen, editing])

  function openCreate() {
    setEditing(null)
    setForm(createEmptyForm())
    setSelectedMember(null)
    setSelectedActivity(null)
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(assessment: NatatoriosAssessment) {
    setEditing(assessment)
    setSelectedMember({
      id: assessment.memberId,
      fullName: assessment.memberFullName,
      dni: assessment.memberDni,
      status: 'Active',
    } as NatatoriosMemberLookup)
    setForm({
      memberId: assessment.memberId,
      activityId: assessment.activityId,
      enrollmentId: assessment.enrollmentId ?? '',
      assessmentDate: assessment.assessmentDate,
      generalResult: assessment.generalResult ?? '',
      recommendedLevelId: assessment.recommendedLevelId ?? '',
      observationsVisibleToMember: assessment.observationsVisibleToMember ?? false,
      notes: assessment.notes ?? '',
      items: assessment.items.map((item) => ({
        criterionId: item.criterionId,
        criterionName: item.criterionName,
        score: item.score != null ? String(item.score) : '',
        achieved: item.achieved,
        notes: item.notes ?? '',
      })),
    })
    setFormError('')
    setFormOpen(true)
  }

  async function save(submit: boolean) {
    if (!form.memberId || !form.activityId) {
      setFormError('Seleccioná socio y actividad.')
      return
    }

    setSaving(true)
    setFormError('')
    try {
      const body = {
        memberId: form.memberId,
        activityId: form.activityId,
        enrollmentId: form.enrollmentId || null,
        assessmentDate: form.assessmentDate,
        generalResult: form.generalResult.trim() || null,
        observationsVisibleToMember: form.observationsVisibleToMember,
        recommendedLevelId: form.recommendedLevelId || null,
        notes: form.notes.trim() || null,
        submit,
        items: form.items
          .filter((item) => item.criterionName.trim())
          .map((item) => ({
            criterionId: item.criterionId || null,
            criterionName: item.criterionName,
            score: item.score.trim() ? Number(item.score) : null,
            achieved: item.achieved,
            notes: item.notes.trim() || null,
          })),
      }

      if (editing) {
        await natatoriosApi.assessments.update(slug, editing.id, body)
      } else {
        await natatoriosApi.assessments.create(slug, body)
      }
      toast(submit ? 'Evaluación enviada.' : 'Borrador guardado.')
      setFormOpen(false)
      await refreshNatatoriosData()
    } catch (error) {
      setFormError(getApiError(error) || 'No se pudo guardar la evaluación.')
    } finally {
      setSaving(false)
    }
  }

  function openApprove(assessment: NatatoriosAssessment) {
    setApproveTarget(assessment)
    setApproveLevelId(assessment.recommendedLevelId ?? '')
    setApproveDate(localTodayIso())
    setApproveScheduleId('')
    setApproveNotes('')
    setApproveError('')
  }

  async function approve() {
    if (!approveTarget) return
    setApproving(true)
    setApproveError('')
    try {
      const approved = await natatoriosApi.assessments.approve(slug, approveTarget.id, {
        approvedLevelId: approveLevelId || null,
        effectiveDate: approveDate,
        scheduleId: approveScheduleId || null,
        notes: approveNotes.trim() || null,
      })

      const previousLevel = approveTarget.currentLevelName?.trim() || 'Sin nivel'
      const newLevel = approved.approvedLevelName?.trim() || approved.currentLevelName?.trim()

      if (newLevel && newLevel !== previousLevel) {
        toast(
          `Evaluación aprobada correctamente. El socio cambió del nivel ${previousLevel} al nivel ${newLevel}.`,
        )
      } else {
        toast('Evaluación aprobada correctamente.')
      }

      setApproveTarget(null)
      await refreshNatatoriosData()
    } catch (error) {
      setApproveError(getApiError(error) || 'No se pudo aprobar la evaluación.')
    } finally {
      setApproving(false)
    }
  }

  async function reject() {
    if (!rejectTarget) return
    if (!rejectReason.trim()) return
    setRejecting(true)
    try {
      await natatoriosApi.assessments.reject(slug, rejectTarget.id, rejectReason.trim())
      toast('Evaluación rechazada. El nivel del socio no cambió.')
      setRejectTarget(null)
      setRejectReason('')
      await refreshNatatoriosData()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo rechazar la evaluación.', 'error')
    } finally {
      setRejecting(false)
    }
  }

  async function createCriterion() {
    if (!criterionName.trim()) return
    setCriterionBusy(true)
    try {
      await natatoriosApi.assessments.createCriterion(slug, {
        activityId: criterionActivityId || null,
        name: criterionName.trim(),
        description: criterionDescription.trim() || null,
        sortOrder: 0,
        isActive: true,
      })
      setCriterionName('')
      setCriterionDescription('')
      toast('Criterio agregado.')
      await criteriaModalQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo agregar el criterio.', 'error')
    } finally {
      setCriterionBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Evaluaciones"
        description="Evaluación de socios, recomendación de nivel y aprobación administrativa."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate} disabled={!canManage}>
            <Plus className="h-4 w-4" /> Nueva evaluación
          </Button>
        }
      />

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        {([
          ['assessments', 'Evaluaciones', ClipboardCheck],
          ['evolution', 'Evolución de niveles', TrendingUp],
          ['pending', 'Aprobaciones pendientes', CheckCircle2],
          ['criteria', 'Criterios', Settings2],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => { setActiveTab(key); setPage(1); setEvolutionPage(1) }}
            className={
              activeTab === key
                ? 'flex shrink-0 items-center gap-2 rounded-lg bg-[#3478FF] px-3 py-2 text-xs font-semibold text-white'
                : 'flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {activeTab === 'evolution' ? (
        <Card className="p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Socio</FieldLabel>
              <MemberRemoteCombobox
                slug={slug}
                value={evolutionMemberId}
                onSelect={(member) => {
                  setEvolutionMemberId(member?.id ?? '')
                  setEvolutionPage(1)
                }}
                placeholder="Todos los socios"
              />
            </div>
            <div>
              <FieldLabel>Actividad</FieldLabel>
              <RemoteCombobox
                value={evolutionActivityId}
                onValueChange={(value: string) => { setEvolutionActivityId(value); setEvolutionPage(1) }}
                remoteKey={`activities:${slug}:active`}
                fetchPage={(search, page) => remoteLookups.activities(slug, search, page, { isActive: true })}
                placeholder="Todas las actividades"
                searchPlaceholder="Buscar actividad..."
              />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Registro histórico de cambios de nivel aprobados. Cada fila muestra el nivel anterior, el nuevo, la fecha efectiva y quién lo autorizó.
          </p>
        </Card>
      ) : activeTab === 'criteria' ? (
        <Card className="p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Actividad</FieldLabel>
              <RemoteCombobox
                value={criterionActivityId}
                onValueChange={setCriterionActivityId}
                remoteKey={`activities:${slug}:active`}
                fetchPage={(search, page) => remoteLookups.activities(slug, search, page, { isActive: true })}
                placeholder="Todos / criterio general"
                searchPlaceholder="Buscar actividad..."
              />
            </div>
            <div>
              <FieldLabel required>Nombre del criterio</FieldLabel>
              <Input value={criterionName} onChange={(event) => setCriterionName(event.target.value)} placeholder="Ej: Flotación" />
            </div>
          </div>
          <div className="mt-3">
            <FieldLabel>Descripción</FieldLabel>
            <Input value={criterionDescription} onChange={(event) => setCriterionDescription(event.target.value)} placeholder="Qué se evalúa y cómo se mide" />
          </div>
          <div className="mt-3 flex justify-end">
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={criterionBusy} onClick={createCriterion} disabled={!criterionName.trim()}>
              <Plus className="h-4 w-4" /> Agregar criterio
            </Button>
          </div>
          <div className="mt-4 space-y-2">
            {criteriaModalQuery.isError ? (
              <NatatoriosQueryError error={criteriaModalQuery.error} fallback="No se pudieron cargar los criterios." onRetry={() => void criteriaModalQuery.refetch()} />
            ) : criteriaModalQuery.isLoading ? (
              <div className="flex justify-center py-12"><Spinner /></div>
            ) : modalCriteria.length === 0 ? (
              <EmptyState
                icon={<Settings2 className="h-10 w-10 text-slate-400" />}
                title="Sin criterios configurados"
                description="Agregá el primero para que los profesores puedan evaluar con una escala común."
              />
            ) : (
              <div className="max-h-[420px] space-y-2 overflow-y-auto">
                {modalCriteria.map((criterion: NatatoriosAssessmentCriterion) => (
                  <div key={criterion.id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                    <p className="font-semibold text-slate-800 dark:text-slate-100">{criterion.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{criterion.activityName || 'General'}{criterion.description ? ` · ${criterion.description}` : ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      ) : (
        <>
        <Card className="p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <FieldLabel>Buscar</FieldLabel>
              <Input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Socio, DNI o actividad..." />
            </div>
            <div>
              <FieldLabel>Estado</FieldLabel>
              <Select
                value={listStatus}
                disabled={activeTab === 'pending'}
                onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}
              >
                <option value="">Todos</option>
                {(Object.keys(STATUS_LABELS) as NatatoriosAssessmentStatus[]).map((status) => (
                  <option key={status} value={status}>{STATUS_LABELS[status]}</option>
                ))}
              </Select>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          {listQuery.isError ? (
            <NatatoriosQueryError error={listQuery.error} fallback="No se pudieron cargar las evaluaciones." onRetry={() => void listQuery.refetch()} />
          ) : listQuery.isLoading ? (
            <div className="flex justify-center py-16"><Spinner /></div>
          ) : assessments.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="h-10 w-10 text-slate-400" />}
              title={activeTab === 'pending' ? 'Sin aprobaciones pendientes' : 'Sin evaluaciones'}
              description={
                activeTab === 'pending'
                  ? 'No hay evaluaciones enviadas esperando aprobación administrativa.'
                  : 'Las evaluaciones de profesores aparecerán acá. Creá la primera para recomendar un cambio de nivel.'
              }
              action={canManage ? { label: 'Nueva evaluación', onClick: openCreate } : undefined}
              actionClassName="bg-[#3478FF] hover:bg-[#2563EB]"
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-sm">
                  <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-3">Socio</th>
                      <th className="px-4 py-3">Actividad</th>
                      <th className="px-4 py-3">Fecha</th>
                      <th className="px-4 py-3">Nivel actual</th>
                      <th className="px-4 py-3">Recomendado</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {assessments.map((assessment) => (
                      <tr key={assessment.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800 dark:text-slate-100">{assessment.memberFullName}</p>
                          <p className="text-[11px] text-slate-400">DNI {assessment.memberDni}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{assessment.activityName}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(assessment.assessmentDate)}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{assessment.currentLevelName || '-'}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{assessment.recommendedLevelName || '-'}</td>
                        <td className="px-4 py-3"><Badge variant={STATUS_TONE[assessment.status]}>{STATUS_LABELS[assessment.status]}</Badge></td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => setDetailTarget(assessment)}>Ver</Button>
                            {canManage && assessment.status === 'Draft' && (
                              <Button variant="ghost" size="sm" onClick={() => openEdit(assessment)}><Pencil className="h-4 w-4" /></Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Ver historial de evolución de niveles"
                              onClick={() => { setHistoryPage(1); setHistoryTarget(assessment) }}
                            >
                              <TrendingUp className="h-4 w-4" /> Historial
                            </Button>
                            {canAuthorize && assessment.status === 'Submitted' && (
                              <>
                                <Button variant="ghost" size="sm" onClick={() => openApprove(assessment)}><CheckCircle2 className="h-4 w-4" /> Aprobar</Button>
                                <Button variant="ghost" size="sm" onClick={() => { setRejectTarget(assessment); setRejectReason('') }}><XCircle className="h-4 w-4" /> Rechazar</Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-3">
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  totalCount={listQuery.data?.totalCount ?? 0}
                  onPageChange={setPage}
                  pageSizeOptions={[10, 20, 50, 100]}
                  onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
                  showPageNumbers
                  loading={listQuery.isFetching}
                />
              </div>
            </>
          )}
        </Card>
        </>
      )}

      {activeTab === 'evolution' && (
        <Card className="overflow-hidden p-0">
          {evolutionQuery.isError ? (
            <NatatoriosQueryError error={evolutionQuery.error} fallback="No se pudo cargar la evolución de niveles." onRetry={() => void evolutionQuery.refetch()} />
          ) : evolutionQuery.isLoading ? (
            <div className="flex justify-center py-16"><Spinner /></div>
          ) : (evolutionQuery.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              icon={<TrendingUp className="h-10 w-10 text-slate-400" />}
              title="Sin cambios de nivel registrados"
              description="Cuando una evaluación se apruebe, el cambio de nivel quedará registrado acá con su fecha y responsable."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-3">Socio</th>
                      <th className="px-4 py-3">Actividad</th>
                      <th className="px-4 py-3">Nivel anterior</th>
                      <th className="px-4 py-3">Nivel nuevo</th>
                      <th className="px-4 py-3">Fecha efectiva</th>
                      <th className="px-4 py-3">Autorizó</th>
                      <th className="px-4 py-3">Motivo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {evolutionQuery.data?.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800 dark:text-slate-100">{item.memberFullName}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{item.activityName}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{item.fromLevelName || 'Sin nivel'}</td>
                        <td className="px-4 py-3 text-xs font-semibold text-slate-700 dark:text-slate-200">{item.toLevelName}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(item.effectiveDate)}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{item.changedByName || 'Sistema'}</td>
                        <td className="max-w-[240px] truncate px-4 py-3 text-xs text-slate-500 dark:text-slate-400" title={item.reason ?? undefined}>{item.reason || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-3">
                <Pagination
                  page={evolutionPage}
                  pageSize={20}
                  totalCount={evolutionQuery.data?.totalCount ?? 0}
                  onPageChange={setEvolutionPage}
                  showPageNumbers
                  loading={evolutionQuery.isFetching}
                />
              </div>
            </>
          )}
        </Card>
      )}

      <Modal open={formOpen} onClose={() => { if (!saving) setFormOpen(false) }} title={editing ? 'Editar evaluación' : 'Nueva evaluación'} className="sm:max-w-3xl">
        <div className="space-y-3 p-5 sm:p-6">
          {formError && <FormError message={formError} />}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel required>Socio</FieldLabel>
              <MemberRemoteCombobox
                slug={slug}
                value={selectedMember?.id ?? ''}
                selectedMember={selectedMember}
                onSelect={(member) => {
                  setSelectedMember(member ?? null)
                  setForm((current) => ({
                    ...current,
                    memberId: member?.id ?? '',
                    enrollmentId: '',
                  }))
                }}
              />
            </div>
            <div>
              <FieldLabel required>Actividad</FieldLabel>
              <RemoteCombobox
                value={form.activityId}
                onValueChange={(value) => {
                  if (!value) setSelectedActivity(null)
                  setForm({ ...form, activityId: value, enrollmentId: '', recommendedLevelId: '', items: [] })
                }}
                onSelectOption={(option) => setSelectedActivity((option?.data as NatatoriosActivity | undefined) ?? null)}
                selectedOption={activeActivity ? { value: activeActivity.id, label: activeActivity.name, data: activeActivity } : null}
                remoteKey={`activities:${slug}:active`}
                fetchPage={(search, page) => remoteLookups.activities(slug, search, page, { isActive: true })}
                placeholder="Seleccionar actividad"
              />
            </div>
            <div>
              <FieldLabel>Inscripción</FieldLabel>
              <RemoteCombobox
                value={form.enrollmentId}
                onValueChange={(value) => setForm({ ...form, enrollmentId: value })}
                selectedOption={
                  form.enrollmentId
                    ? {
                        value: form.enrollmentId,
                        label: `${editing?.activityName ?? activeActivity?.name ?? 'Inscripción'}${editing?.currentLevelName ? ` · ${editing.currentLevelName}` : ''}`,
                      }
                    : null
                }
                remoteKey={`assessments:enrollments:${slug}:${form.memberId}:${form.activityId}:active`}
                fetchPage={(search, page) =>
                  remoteLookups.enrollments(slug, search, page, {
                    memberId: form.memberId,
                    activityId: form.activityId || undefined,
                    status: 'Active',
                  })
                }
                enabled={!!form.memberId}
                placeholder="Sin inscripción"
                searchPlaceholder="Buscar inscripción..."
              />
            </div>
            <div>
              <FieldLabel>Fecha</FieldLabel>
              <DatePicker value={form.assessmentDate} onChange={(value) => setForm({ ...form, assessmentDate: value })} />
            </div>
            <div>
              <FieldLabel>Nivel recomendado</FieldLabel>
              <RemoteCombobox
                value={form.recommendedLevelId}
                onValueChange={(value) => setForm({ ...form, recommendedLevelId: value })}
                selectedOption={
                  form.recommendedLevelId
                    ? {
                        value: form.recommendedLevelId,
                        label: editing?.recommendedLevelName ?? 'Nivel seleccionado',
                      }
                    : null
                }
                remoteKey={`levels:${slug}:active`}
                fetchPage={(search, page) => remoteLookups.levels(slug, search, page, { isActive: true })}
                enabled={!!activeActivity?.usesLevels}
                placeholder="Sin recomendación"
                searchPlaceholder="Buscar nivel..."
              />
            </div>
            <div>
              <FieldLabel>Resultado general</FieldLabel>
              <Input value={form.generalResult} onChange={(event) => setForm({ ...form, generalResult: event.target.value })} />
            </div>
          </div>
          <div>
            <FieldLabel>Observaciones</FieldLabel>
            <Textarea rows={3} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
            <label className="mt-2 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300"
                checked={form.observationsVisibleToMember}
                onChange={(event) => setForm({ ...form, observationsVisibleToMember: event.target.checked })}
              />
              Visible para el socio o responsable
            </label>
            <p className="mt-1 text-[11px] text-slate-500">Por defecto las observaciones son internas.</p>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <FieldLabel>Criterios de evaluación</FieldLabel>
              <span className="text-[11px] text-slate-400">{criteria.length} criterio(s)</span>
            </div>
            {form.items.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-400 dark:border-slate-700">
                Configurá criterios desde el botón “Criterios” o guardá la evaluación con resultado general.
              </p>
            ) : (
              <div className="space-y-2">
                {form.items.map((item, index) => (
                  <div key={`${item.criterionId}-${index}`} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800 sm:grid-cols-[1fr_90px_110px_1.3fr] sm:items-center">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{item.criterionName}</p>
                    <Input type="number" min="0" max="10" placeholder="Puntaje" value={item.score} onChange={(event) => {
                      const items = [...form.items]
                      items[index] = { ...item, score: event.target.value }
                      setForm({ ...form, items })
                    }} />
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <input type="checkbox" checked={item.achieved} onChange={(event) => {
                        const items = [...form.items]
                        items[index] = { ...item, achieved: event.target.checked }
                        setForm({ ...form, items })
                      }} />
                      Logrado
                    </label>
                    <Input placeholder="Observación" value={item.notes} onChange={(event) => {
                      const items = [...form.items]
                      items[index] = { ...item, notes: event.target.value }
                      setForm({ ...form, items })
                    }} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>Cancelar</Button>
          <Button variant="outline" loading={saving} onClick={() => save(false)}>Guardar borrador</Button>
          <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={saving} onClick={() => save(true)}>Enviar evaluación</Button>
        </div>
      </Modal>

      <Modal open={!!detailTarget} onClose={() => setDetailTarget(null)} title="Detalle de evaluación" description={detailTarget ? `${detailTarget.memberFullName} · ${detailTarget.activityName}` : undefined}>
        {detailTarget && (
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={STATUS_TONE[detailTarget.status]}>{STATUS_LABELS[detailTarget.status]}</Badge>
              <span className="text-xs text-slate-500 dark:text-slate-400">{shortDate(detailTarget.assessmentDate)}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">{detailTarget.evaluatorName || 'Sin evaluador'}</span>
            </div>
            <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              <p><span className="text-slate-400">Nivel actual:</span> {detailTarget.currentLevelName || '-'}</p>
              <p><span className="text-slate-400">Nivel recomendado:</span> {detailTarget.recommendedLevelName || '-'}</p>
              <p><span className="text-slate-400">Resultado:</span> {detailTarget.generalResult || '-'}</p>
              <p><span className="text-slate-400">Revisión:</span> {detailTarget.reviewReason || '-'}</p>
            </div>
            {detailTarget.notes && <p className="text-sm text-slate-600 dark:text-slate-300">{detailTarget.notes}</p>}
            <div className="space-y-2">
              {detailTarget.items.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{item.criterionName}</span>
                  <span className={item.achieved ? 'text-emerald-600' : 'text-slate-400'}>{item.achieved ? 'Logrado' : 'No logrado'}</span>
                  <span className="tabular-nums text-slate-500">{item.score ?? '-'}</span>
                  <span className="text-slate-400">{item.notes || ''}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!approveTarget} onClose={() => { if (!approving) setApproveTarget(null) }} title="Aprobar evaluación" description={approveTarget ? `${approveTarget.memberFullName} · ${approveTarget.activityName}` : undefined}>
        <div className="space-y-3 p-5 sm:p-6">
          {approveError && <FormError message={approveError} />}
          {approveTarget?.recommendedLevelName && (
            <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
              El profesor recomendó <strong>{approveTarget.recommendedLevelName}</strong>. Al aprobar,
              el socio pasa automáticamente a ese nivel y el cambio queda en su historial.
            </p>
          )}
          <div>
            <FieldLabel>Nivel aprobado</FieldLabel>
            <RemoteCombobox
              value={approveLevelId}
              onValueChange={(value) => {
                setApproveLevelId(value)
                setApproveScheduleId('')
              }}
              remoteKey={`levels:${slug}:active`}
              fetchPage={(search, page) => remoteLookups.levels(slug, search, page, { isActive: true })}
              placeholder="Seleccionar nivel"
              searchPlaceholder="Buscar nivel..."
            />
          </div>
          <div>
            <FieldLabel>Fecha efectiva</FieldLabel>
            <DatePicker value={approveDate} onChange={setApproveDate} />
          </div>
          <div>
            <FieldLabel>Horario compatible</FieldLabel>
            <RemoteCombobox
              value={approveScheduleId}
              onValueChange={setApproveScheduleId}
              remoteKey={`schedules:${slug}:${approveTarget?.activityId}:${approveLevelId}:active`}
              fetchPage={(search, page) =>
                remoteLookups.schedules(slug, search, page, {
                  activityId: approveTarget?.activityId,
                  levelId: approveLevelId || undefined,
                  isActive: true,
                })
              }
              enabled={!!approveLevelId}
              placeholder="Mantener horario actual / sin cambio"
              searchPlaceholder="Buscar horario..."
            />
          </div>
          <div>
            <FieldLabel>Notas / motivo</FieldLabel>
            <Textarea rows={2} value={approveNotes} onChange={(event) => setApproveNotes(event.target.value)} />
          </div>
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500 dark:bg-slate-800/60">
            Si elegís un nivel, se aplica al confirmar. Si no hay recomendación y lo dejás vacío,
            la evaluación se aprueba sin modificar el nivel actual. Se validará cupo y disponibilidad del horario.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setApproveTarget(null)} disabled={approving}>Cancelar</Button>
          <Button className="bg-emerald-600 text-white hover:bg-emerald-700" loading={approving} onClick={approve}>Aprobar evaluación</Button>
        </div>
      </Modal>

      <Modal open={!!rejectTarget} onClose={() => setRejectTarget(null)} title="Rechazar evaluación" description={rejectTarget ? `${rejectTarget.memberFullName} · ${rejectTarget.activityName}` : undefined}>
        <div className="space-y-3 p-5 sm:p-6">
          <FieldLabel required>Motivo</FieldLabel>
          <Textarea rows={3} value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} />
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setRejectTarget(null)} disabled={rejecting}>Cancelar</Button>
          <Button variant="danger" loading={rejecting} onClick={reject} disabled={!rejectReason.trim()}>Rechazar</Button>
        </div>
      </Modal>

      <Modal open={!!historyTarget} onClose={() => setHistoryTarget(null)} title="Evolución de nivel" description={historyTarget ? `${historyTarget.memberFullName} · ${historyTarget.activityName}` : undefined}>
        <div className="space-y-3 p-5 sm:p-6">
          {historyQuery.isLoading ? <div className="flex justify-center py-8"><Spinner /></div> : (historyQuery.data?.items.length ?? 0) === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">Sin cambios de nivel registrados.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {historyQuery.data?.items.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {item.fromLevelName || 'Sin nivel'} → {item.toLevelName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.reason || 'Sin motivo'} · {item.changedByName || 'Sistema'}</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{shortDate(item.effectiveDate)}</span>
                </div>
              ))}
            </div>
          )}
          <Pagination
            page={historyPage}
            pageSize={20}
            totalCount={historyQuery.data?.totalCount ?? 0}
            onPageChange={setHistoryPage}
            loading={historyQuery.isFetching}
          />
        </div>
      </Modal>
    </div>
  )
}
