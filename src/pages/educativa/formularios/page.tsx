import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { educativaFormsApi } from '@/lib/educativa-forms-api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { DatePicker } from '@/components/ui/date-picker'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { ActionMenu } from '@/components/ui/action-menu'
import { ToastProvider, useToast } from '@/components/ui/toast'
import type {
  EducativaForm,
  EducativaFormAnswer,
  EducativaFormFieldType,
  EducativaFormPayload,
  EducativaFormTarget,
} from '@/types/educativa-forms'
import type { EducativaTraining, PagedResult } from '../types'

interface ScopeTraining {
  id: string
  name: string
}
interface ScopeCycle {
  id: string
  name: string
  year: number
}
interface ScopeSite {
  id: string
  name: string
}
interface ScopeLevel {
  id: string
  name: string
  sequence: number
}

const TARGET_LABELS: Record<EducativaFormTarget, string> = {
  Student: 'Alumno',
  Guardian: 'Responsable',
  Enrollment: 'Inscripción',
}

const FIELD_TYPE_LABELS: Record<EducativaFormFieldType, string> = {
  Text: 'Texto',
  LongText: 'Texto largo',
  Number: 'Número',
  Date: 'Fecha',
  SingleChoice: 'Opción única',
  MultipleChoice: 'Opción múltiple',
  Checkbox: 'Checkbox',
  File: 'Archivo',
}

const FIELD_TYPES: EducativaFormFieldType[] = [
  'Text',
  'LongText',
  'Number',
  'Date',
  'SingleChoice',
  'MultipleChoice',
  'Checkbox',
  'File',
]

const TARGETS: EducativaFormTarget[] = ['Student', 'Guardian', 'Enrollment']

const needsOptions = (type: EducativaFormFieldType) =>
  type === 'SingleChoice' || type === 'MultipleChoice'

interface FieldDraft {
  key: string
  id?: string | null
  label: string
  fieldType: EducativaFormFieldType
  isRequired: boolean
  optionsText: string
}

interface FormDraft {
  name: string
  description: string
  target: EducativaFormTarget
  trainingId: string
  trainingLevelId: string
  academicCycleId: string
  siteId: string
  isRequired: boolean
  dueDate: string
  fields: FieldDraft[]
}

interface DraftErrors {
  name?: string
  fields?: string
  fieldErrors?: Record<string, string>
}

const newKey = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `field-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const emptyField = (): FieldDraft => ({
  key: newKey(),
  label: '',
  fieldType: 'Text',
  isRequired: false,
  optionsText: '',
})

const emptyDraft = (): FormDraft => ({
  name: '',
  description: '',
  target: 'Student',
  trainingId: '',
  trainingLevelId: '',
  academicCycleId: '',
  siteId: '',
  isRequired: false,
  dueDate: '',
  fields: [emptyField()],
})

const fmtDate = (value?: string | null) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value.slice(0, 10) : date.toLocaleDateString('es-AR')
}

const splitOptions = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

function draftFromForm(form: EducativaForm): FormDraft {
  return {
    name: form.name,
    description: form.description ?? '',
    target: form.target,
    trainingId: form.trainingId ?? '',
    trainingLevelId: form.trainingLevelId ?? '',
    academicCycleId: form.academicCycleId ?? '',
    siteId: form.siteId ?? '',
    isRequired: form.isRequired,
    dueDate: form.dueDateUtc ? form.dueDateUtc.slice(0, 10) : '',
    fields:
      form.fields.length > 0
        ? form.fields.map((field) => ({
            key: field.id ?? newKey(),
            id: field.id ?? null,
            label: field.label,
            fieldType: field.fieldType,
            isRequired: field.isRequired,
            optionsText: field.options.join('\n'),
          }))
        : [emptyField()],
  }
}

function scopeLabel(form: EducativaForm): string {
  const parts = [
    form.trainingName ?? form.trainingId ?? null,
    form.trainingLevelName ?? form.trainingLevelId ?? null,
    form.academicCycleName ?? form.academicCycleId ?? null,
    form.siteName ?? form.siteId ?? null,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : 'Todos'
}

function formatAnswerValue(answer: EducativaFormAnswer): string {
  const value = answer.value
  if (value === null || value === undefined || value === '') {
    return answer.fileName ?? '—'
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '—'
    return value
      .map((item) => {
        if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>
          return String(rec.label ?? rec.name ?? rec.value ?? '')
        }
        return String(item)
      })
      .filter(Boolean)
      .join(', ')
  }
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'
  if (typeof value === 'object') {
    const rec = value as Record<string, unknown>
    return String(rec.label ?? rec.name ?? rec.value ?? JSON.stringify(value))
  }
  return String(value)
}

function slugifyFilename(text: string) {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'formulario'
  )
}

function SubmissionsModal({
  slug,
  form,
  onClose,
}: {
  slug: string
  form: EducativaForm
  onClose: () => void
}) {
  const toast = useToast()
  const [submissionId, setSubmissionId] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    setSubmissionId(null)
  }, [form.id])

  const submissionsQuery = useQuery({
    queryKey: ['educativa-form-submissions', slug, form.id],
    queryFn: () => educativaFormsApi.submissions(slug, form.id),
    enabled: !!slug && !!form.id,
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['educativa-form-submission', slug, submissionId],
    queryFn: () => educativaFormsApi.submission(slug, submissionId!),
    enabled: !!slug && !!submissionId,
    retry: false,
  })

  const submissions = submissionsQuery.data ?? []

  async function exportCsv() {
    setExporting(true)
    try {
      const blob = await educativaFormsApi.exportSubmissionsCsv(slug, form.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `envios-${slugifyFilename(form.name)}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      toast('CSV exportado.', 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudo exportar el CSV.', 'error')
    } finally {
      setExporting(false)
    }
  }

  if (submissionId) {
    const detail = detailQuery.data
    const listItem = submissions.find((item) => item.id === submissionId)
    return (
      <Modal
        open
        onClose={onClose}
        title="Detalle de respuestas"
        description={form.name}
        className="sm:max-w-3xl"
      >
        <div className="space-y-4 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={() => setSubmissionId(null)}
            className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-400"
          >
            ← Volver a envíos
          </button>

          {detailQuery.isLoading && (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          )}
          {detailQuery.isError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              No se pudo cargar el detalle del envío.
            </p>
          )}
          {detail && (
            <>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-800/60">
                <p className="font-bold text-slate-800 dark:text-white">
                  {detail.respondentName ?? detail.studentName ?? listItem?.respondentName ?? 'Sin destinatario informado'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {detail.respondentEmail ?? detail.targetLabel ?? '—'} · Enviado el {fmtDate(detail.submittedAtUtc)}
                </p>
              </div>
              {detail.answers.length === 0 ? (
                <p className="rounded-xl border border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  El envío no tiene respuestas registradas.
                </p>
              ) : (
                <dl className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                  {detail.answers.map((answer, index) => (
                    <div key={answer.fieldId ?? `${index}`} className="p-3 sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:gap-4">
                      <dt className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {answer.fieldLabel ?? `Campo ${index + 1}`}
                      </dt>
                      <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800 sm:mt-0 dark:text-slate-200">
                        {formatAnswerValue(answer)}
                        {answer.fileUrl && (
                          <>
                            {' '}
                            <a
                              href={answer.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="font-semibold text-violet-600 underline dark:text-violet-400"
                            >
                              Abrir archivo
                            </a>
                          </>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </>
          )}
        </div>
      </Modal>
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Envíos · ${form.name}`}
      description={`${submissions.length} envío${submissions.length === 1 ? '' : 's'}`}
      className="sm:max-w-4xl"
    >
      <div className="space-y-4 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Responde al target <b>{TARGET_LABELS[form.target]}</b>. Alcance: {scopeLabel(form)}.
          </p>
          <Button size="sm" variant="outline" loading={exporting} onClick={() => { void exportCsv() }}>
            Exportar CSV
          </Button>
        </div>

        {submissionsQuery.isLoading && (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        )}
        {submissionsQuery.isError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            <p>No se pudieron cargar los envíos.</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => { void submissionsQuery.refetch() }}>
              Reintentar
            </Button>
          </div>
        )}
        {!submissionsQuery.isLoading && !submissionsQuery.isError && submissions.length === 0 && (
          <EmptyState
            title="Sin envíos"
            description="Todavía no hay respuestas registradas para este formulario."
          />
        )}
        {submissions.length > 0 && (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
            {submissions.map((submission) => (
              <div
                key={submission.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                    {submission.respondentName ?? submission.studentName ?? 'Sin destinatario informado'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {fmtDate(submission.submittedAtUtc)}
                    {submission.targetLabel ? ` · ${submission.targetLabel}` : ''}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setSubmissionId(submission.id)}>
                  Ver respuestas
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}

function FormulariosInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const toast = useToast()

  const [editorOpen, setEditorOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<FormDraft>(emptyDraft)
  const [errors, setErrors] = useState<DraftErrors>({})
  const [saving, setSaving] = useState(false)
  const [publishingId, setPublishingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<EducativaForm | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [submissionsForm, setSubmissionsForm] = useState<EducativaForm | null>(null)

  const formsQuery = useQuery({
    queryKey: ['educativa-forms', slug],
    queryFn: () => educativaFormsApi.list(slug),
    enabled: !!slug,
    retry: false,
  })

  const editQuery = useQuery({
    queryKey: ['educativa-form', slug, editingId],
    queryFn: () => educativaFormsApi.get(slug, editingId!),
    enabled: editorOpen && !!slug && !!editingId,
    retry: false,
  })

  const trainingsQuery = useQuery({
    queryKey: ['educativa-form-trainings', slug],
    queryFn: () => apiService.get<PagedResult<EducativaTraining>>(`/api/educativa/${slug}/trainings?pageSize=200`),
    enabled: editorOpen && !!slug,
    retry: false,
  })
  const cyclesQuery = useQuery({
    queryKey: ['educativa-form-cycles', slug],
    queryFn: () => apiService.get<ScopeCycle[]>(`/api/educativa/${slug}/academic/cycles?includeInactive=true`),
    enabled: editorOpen && !!slug,
    retry: false,
  })
  const sitesQuery = useQuery({
    queryKey: ['educativa-form-sites', slug],
    queryFn: () => apiService.get<ScopeSite[]>(`/api/educativa/${slug}/sites`),
    enabled: editorOpen && !!slug,
    retry: false,
  })
  const levelsQuery = useQuery({
    queryKey: ['educativa-form-levels', slug, draft.trainingId],
    queryFn: () => apiService.get<ScopeLevel[]>(`/api/educativa/${slug}/trainings/${draft.trainingId}/levels`),
    enabled: editorOpen && !!slug && !!draft.trainingId,
    retry: false,
  })

  const trainings = useMemo(
    () => (trainingsQuery.data?.items ?? []).map((t) => ({ id: t.id, name: t.name })),
    [trainingsQuery.data],
  ) as ScopeTraining[]
  const cycles = cyclesQuery.data ?? []
  const sites = sitesQuery.data ?? []
  const levels = levelsQuery.data ?? []
  const forms = formsQuery.data ?? []

  useEffect(() => {
    if (!editorOpen) return
    if (!editingId) {
      setDraft(emptyDraft())
      setErrors({})
      return
    }
    if (editQuery.data) {
      setDraft(draftFromForm(editQuery.data))
      setErrors({})
    }
  }, [editorOpen, editingId, editQuery.data])

  function openCreate() {
    setEditingId(null)
    setDraft(emptyDraft())
    setErrors({})
    setEditorOpen(true)
  }

  function openEdit(form: EducativaForm) {
    setEditingId(form.id)
    setDraft(draftFromForm(form))
    setErrors({})
    setEditorOpen(true)
  }

  function closeEditor() {
    setEditorOpen(false)
    setEditingId(null)
    setDraft(emptyDraft())
    setErrors({})
  }

  function updateField(key: string, patch: Partial<FieldDraft>) {
    setDraft((prev) => ({
      ...prev,
      fields: prev.fields.map((field) => (field.key === key ? { ...field, ...patch } : field)),
    }))
  }

  function addField() {
    setDraft((prev) => ({ ...prev, fields: [...prev.fields, emptyField()] }))
  }

  function removeField(key: string) {
    setDraft((prev) => ({
      ...prev,
      fields: prev.fields.length > 1 ? prev.fields.filter((field) => field.key !== key) : prev.fields,
    }))
  }

  function moveField(index: number, direction: -1 | 1) {
    setDraft((prev) => {
      const target = index + direction
      if (target < 0 || target >= prev.fields.length) return prev
      const fields = [...prev.fields]
      const [moved] = fields.splice(index, 1)
      fields.splice(target, 0, moved)
      return { ...prev, fields }
    })
  }

  function validate(): DraftErrors {
    const next: DraftErrors = {}
    if (!draft.name.trim()) next.name = 'El nombre es obligatorio.'
    if (draft.target !== 'Student' && draft.target !== 'Guardian' && draft.target !== 'Enrollment') {
      next.fields = 'Seleccioná un target válido.'
    }
    if (draft.fields.length === 0) next.fields = 'Agregá al menos un campo.'
    const fieldErrors: Record<string, string> = {}
    for (const field of draft.fields) {
      if (!field.label.trim()) {
        fieldErrors[field.key] = 'La etiqueta del campo es obligatoria.'
        continue
      }
      if (needsOptions(field.fieldType) && splitOptions(field.optionsText).length === 0) {
        fieldErrors[field.key] = 'Agregá al menos una opción (una por línea).'
      }
    }
    if (Object.keys(fieldErrors).length > 0) next.fieldErrors = fieldErrors
    return next
  }

  async function save() {
    const validation = validate()
    setErrors(validation)
    if (validation.name || validation.fields || validation.fieldErrors) return

    const payload: EducativaFormPayload = {
      name: draft.name.trim(),
      description: draft.description.trim() || null,
      target: draft.target,
      trainingId: draft.trainingId || null,
      trainingLevelId: draft.trainingId && draft.trainingLevelId ? draft.trainingLevelId : null,
      academicCycleId: draft.academicCycleId || null,
      siteId: draft.siteId || null,
      isRequired: draft.isRequired,
      dueDateUtc: draft.dueDate ? new Date(`${draft.dueDate}T23:59:59`).toISOString() : null,
      isPublished: editingId ? (editQuery.data?.isPublished ?? true) : true,
      fields: draft.fields.map((field, index) => ({
        ...(field.id ? { id: field.id } : {}),
        label: field.label.trim(),
        fieldType: field.fieldType,
        isRequired: field.isRequired,
        options: needsOptions(field.fieldType) ? splitOptions(field.optionsText) : [],
        sortOrder: index,
      })),
    }

    setSaving(true)
    try {
      if (editingId) {
        await educativaFormsApi.update(slug, editingId, payload)
        toast('Formulario actualizado.', 'success')
      } else {
        await educativaFormsApi.create(slug, payload)
        toast('Formulario creado.', 'success')
      }
      await qc.invalidateQueries({ queryKey: ['educativa-forms', slug] })
      if (editingId) {
        await qc.invalidateQueries({ queryKey: ['educativa-form', slug, editingId] })
      }
      closeEditor()
    } catch (err) {
      const message = getApiError(err) || 'No se pudo guardar el formulario.'
      setErrors({ fields: message })
      toast(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function togglePublish(form: EducativaForm) {
    setPublishingId(form.id)
    try {
      await educativaFormsApi.publish(slug, form.id, !form.isPublished)
      toast(form.isPublished ? 'Formulario despublicado.' : 'Formulario publicado.', 'success')
      await qc.invalidateQueries({ queryKey: ['educativa-forms', slug] })
      await qc.invalidateQueries({ queryKey: ['educativa-form', slug, form.id] })
    } catch (err) {
      toast(getApiError(err) || 'No se pudo cambiar el estado de publicación.', 'error')
    } finally {
      setPublishingId(null)
    }
  }

  async function deleteForm() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await educativaFormsApi.remove(slug, deleteTarget.id)
      toast('Formulario eliminado.', 'success')
      setDeleteTarget(null)
      await qc.invalidateQueries({ queryKey: ['educativa-forms', slug] })
    } catch (err) {
      toast(getApiError(err) || 'No se pudo eliminar el formulario.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            Educativa · Administración
          </p>
          <h1 className="text-2xl font-black text-slate-800 dark:text-white">Formularios dinámicos</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Creá formularios para alumnos, responsables o inscripciones, con alcance por formación, nivel, ciclo o sede.
          </p>
        </div>
        <Button variant="violet" onClick={openCreate}>
          + Nuevo formulario
        </Button>
      </div>

      <Card className="overflow-hidden p-0">
        {formsQuery.isLoading && (
          <div className="flex justify-center p-10">
            <Spinner />
          </div>
        )}

        {formsQuery.isError && (
          <div className="p-6 text-sm text-rose-700 dark:text-rose-300">
            <p>No se pudieron cargar los formularios.</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => { void formsQuery.refetch() }}>
              Reintentar
            </Button>
          </div>
        )}

        {!formsQuery.isLoading && !formsQuery.isError && forms.length === 0 && (
          <EmptyState
            icon="📝"
            title="Sin formularios"
            description="Creá el primer formulario dinámico para tu institución."
            action={{ label: 'Nuevo formulario', onClick: openCreate }}
          />
        )}

        {!formsQuery.isLoading && !formsQuery.isError && forms.length > 0 && (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <th className="px-4 py-3">Formulario</th>
                    <th className="px-4 py-3">Target</th>
                    <th className="px-4 py-3">Alcance</th>
                    <th className="px-4 py-3 text-center">Obligatorio</th>
                    <th className="px-4 py-3">Vencimiento</th>
                    <th className="px-4 py-3 text-right">Envíos</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {forms.map((form) => (
                    <tr key={form.id} className="bg-white dark:bg-slate-900/40">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-800 dark:text-slate-100">{form.name}</p>
                        {form.description && (
                          <p className="mt-0.5 line-clamp-2 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                            {form.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {TARGET_LABELS[form.target]}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {scopeLabel(form)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant={form.isRequired ? 'warning' : 'default'}>
                          {form.isRequired ? 'Sí' : 'No'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {fmtDate(form.dueDateUtc)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-700 dark:text-slate-200">
                        {form.submissionCount}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant={form.isPublished ? 'success' : 'default'}>
                          {form.isPublished ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end">
                          <ActionMenu
                            actions={[
                              { label: 'Editar', onClick: () => openEdit(form) },
                              { label: 'Ver envíos', onClick: () => setSubmissionsForm(form) },
                              {
                                label: publishingId === form.id
                                  ? 'Procesando…'
                                  : form.isPublished
                                    ? 'Despublicar'
                                    : 'Publicar',
                                onClick: () => { void togglePublish(form) },
                              },
                              { label: 'Eliminar', onClick: () => setDeleteTarget(form), danger: true },
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 p-3 md:hidden">
              {forms.map((form) => (
                <div
                  key={form.id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{form.name}</p>
                      {form.description && (
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {form.description}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={form.isPublished ? 'success' : 'default'}>
                        {form.isPublished ? 'Activo' : 'Inactivo'}
                      </Badge>
                      <ActionMenu
                        actions={[
                          { label: 'Editar', onClick: () => openEdit(form) },
                          { label: 'Ver envíos', onClick: () => setSubmissionsForm(form) },
                          {
                            label: form.isPublished ? 'Despublicar' : 'Publicar',
                            onClick: () => { void togglePublish(form) },
                          },
                          { label: 'Eliminar', onClick: () => setDeleteTarget(form), danger: true },
                        ]}
                      />
                    </div>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">Target</dt>
                      <dd className="font-semibold text-slate-700 dark:text-slate-200">
                        {TARGET_LABELS[form.target]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">Obligatorio</dt>
                      <dd className="font-semibold text-slate-700 dark:text-slate-200">
                        {form.isRequired ? 'Sí' : 'No'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">Vencimiento</dt>
                      <dd className="font-semibold text-slate-700 dark:text-slate-200">
                        {fmtDate(form.dueDateUtc)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-slate-400">Envíos</dt>
                      <dd className="font-semibold text-slate-700 dark:text-slate-200">
                        {form.submissionCount}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-slate-500 dark:text-slate-400">Alcance</dt>
                      <dd className="font-semibold text-slate-700 dark:text-slate-200">
                        {scopeLabel(form)}
                      </dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      <Modal
        open={editorOpen}
        onClose={closeEditor}
        title={editingId ? 'Editar formulario' : 'Nuevo formulario'}
        description="Definí target, alcance, vencimiento y campos dinámicos."
        className="sm:max-w-3xl"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={closeEditor} disabled={saving}>
              Cancelar
            </Button>
            <Button
              variant="violet"
              loading={saving}
              disabled={editingId ? editQuery.isLoading || editQuery.isError : false}
              onClick={() => { void save() }}
            >
              {editingId ? 'Guardar cambios' : 'Crear formulario'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 px-5 py-4 sm:px-6">
          {editingId && editQuery.isLoading && (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          )}
          {editingId && editQuery.isError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              No se pudo cargar el formulario para editar.
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => { void editQuery.refetch() }}
              >
                Reintentar
              </Button>
            </div>
          )}

          {!editingId || (!editQuery.isLoading && !editQuery.isError) ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">
                  Nombre *
                  <Input
                    className="mt-1"
                    value={draft.name}
                    error={!!errors.name}
                    aria-invalid={!!errors.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="Ej: Ficha médica anual"
                  />
                  {errors.name && <span className="mt-1 block text-xs text-rose-700 dark:text-rose-400">{errors.name}</span>}
                </label>

                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">
                  Descripción
                  <Textarea
                    className="mt-1"
                    rows={2}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    placeholder="Texto que verá el destinatario al completar el formulario."
                  />
                </label>

                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Target *
                  <Select
                    className="mt-1"
                    aria-label="Target"
                    value={draft.target}
                    onChange={(e) => setDraft({ ...draft, target: e.target.value as EducativaFormTarget })}
                  >
                    {TARGETS.map((target) => (
                      <option key={target} value={target}>{TARGET_LABELS[target]}</option>
                    ))}
                  </Select>
                </label>

                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <Switch
                      checked={draft.isRequired}
                      onCheckedChange={(checked) => setDraft({ ...draft, isRequired: checked })}
                      aria-label="Formulario obligatorio"
                    />
                    Obligatorio
                  </label>
                </div>

                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Formación (alcance)
                  <Select
                    className="mt-1"
                    aria-label="Formación de alcance"
                    value={draft.trainingId}
                    onChange={(e) => setDraft({ ...draft, trainingId: e.target.value, trainingLevelId: '' })}
                  >
                    <option value="">Todas</option>
                    {trainings.map((training) => (
                      <option key={training.id} value={training.id}>{training.name}</option>
                    ))}
                  </Select>
                </label>

                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Nivel
                  <Select
                    className="mt-1"
                    aria-label="Nivel de alcance"
                    value={draft.trainingLevelId}
                    disabled={!draft.trainingId}
                    onChange={(e) => setDraft({ ...draft, trainingLevelId: e.target.value })}
                  >
                    <option value="">Todos</option>
                    {levels.map((level) => (
                      <option key={level.id} value={level.id}>
                        {level.sequence}. {level.name}
                      </option>
                    ))}
                  </Select>
                </label>

                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Ciclo académico
                  <Select
                    className="mt-1"
                    aria-label="Ciclo académico de alcance"
                    value={draft.academicCycleId}
                    onChange={(e) => setDraft({ ...draft, academicCycleId: e.target.value })}
                  >
                    <option value="">Todos</option>
                    {cycles.map((cycle) => (
                      <option key={cycle.id} value={cycle.id}>
                        {cycle.year} · {cycle.name}
                      </option>
                    ))}
                  </Select>
                </label>

                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Sede
                  <Select
                    className="mt-1"
                    aria-label="Sede de alcance"
                    value={draft.siteId}
                    onChange={(e) => setDraft({ ...draft, siteId: e.target.value })}
                  >
                    <option value="">Todas</option>
                    {sites.map((site) => (
                      <option key={site.id} value={site.id}>{site.name}</option>
                    ))}
                  </Select>
                </label>

                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Fecha límite
                  <div className="mt-1">
                    <DatePicker
                      value={draft.dueDate}
                      onChange={(value) => setDraft({ ...draft, dueDate: value })}
                      placeholder="Sin vencimiento"
                      presentation="dialog"
                    />
                  </div>
                  {draft.dueDate && (
                    <button
                      type="button"
                      className="mt-1 text-[11px] font-semibold text-violet-600 hover:underline dark:text-violet-400"
                      onClick={() => setDraft({ ...draft, dueDate: '' })}
                    >
                      Quitar vencimiento
                    </button>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 dark:border-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-slate-800 dark:text-white">Campos dinámicos</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Ordená con las flechas. Los tipos de opción requieren una opción por línea.
                    </p>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={addField}>
                    + Agregar campo
                  </Button>
                </div>

                {errors.fields && (
                  <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                    {errors.fields}
                  </p>
                )}

                <div className="mt-3 space-y-3">
                  {draft.fields.map((field, index) => (
                    <div
                      key={field.key}
                      className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Campo {index + 1}
                        </p>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            aria-label={`Subir campo ${index + 1}`}
                            disabled={index === 0}
                            onClick={() => moveField(index, -1)}
                          >
                            ↑
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            aria-label={`Bajar campo ${index + 1}`}
                            disabled={index === draft.fields.length - 1}
                            onClick={() => moveField(index, 1)}
                          >
                            ↓
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            aria-label={`Quitar campo ${index + 1}`}
                            disabled={draft.fields.length === 1}
                            onClick={() => removeField(field.key)}
                            className="text-rose-700 dark:text-rose-400"
                          >
                            ✕
                          </Button>
                        </div>
                      </div>

                      <div className="mt-2 grid gap-3 sm:grid-cols-2">
                        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          Etiqueta *
                          <Input
                            className="mt-1"
                            value={field.label}
                            error={!!errors.fieldErrors?.[field.key]}
                            aria-invalid={!!errors.fieldErrors?.[field.key]}
                            onChange={(e) => updateField(field.key, { label: e.target.value })}
                            placeholder="Ej: Alergias"
                          />
                        </label>
                        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          Tipo
                          <Select
                            className="mt-1"
                            aria-label={`Tipo de campo ${index + 1}`}
                            value={field.fieldType}
                            onChange={(e) =>
                              updateField(field.key, {
                                fieldType: e.target.value as EducativaFormFieldType,
                              })
                            }
                          >
                            {FIELD_TYPES.map((type) => (
                              <option key={type} value={type}>{FIELD_TYPE_LABELS[type]}</option>
                            ))}
                          </Select>
                        </label>
                      </div>

                      {errors.fieldErrors?.[field.key] && (
                        <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                          {errors.fieldErrors[field.key]}
                        </p>
                      )}

                      {needsOptions(field.fieldType) && (
                        <label className="mt-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                          Opciones (una por línea) *
                          <Textarea
                            className="mt-1"
                            rows={3}
                            value={field.optionsText}
                            onChange={(e) => updateField(field.key, { optionsText: e.target.value })}
                            placeholder={'Opción 1\nOpción 2'}
                          />
                        </label>
                      )}

                      <div className="mt-2">
                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          <Switch
                            checked={field.isRequired}
                            onCheckedChange={(checked) => updateField(field.key, { isRequired: checked })}
                            aria-label={`Campo ${index + 1} obligatorio`}
                          />
                          Requerido
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </Modal>

      {submissionsForm && (
        <SubmissionsModal
          slug={slug}
          form={submissionsForm}
          onClose={() => setSubmissionsForm(null)}
        />
      )}

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => { if (!deleting) setDeleteTarget(null) }}
        title="Eliminar formulario"
        message={`¿Eliminar "${deleteTarget?.name ?? ''}"? Se hará una eliminación lógica; los envíos existentes se conservan.`}
        confirmText="Eliminar"
        variant="danger"
        loading={deleting}
        onConfirm={() => { void deleteForm() }}
      />
    </div>
  )
}

export function EducativaFormsPage() {
  return (
    <ToastProvider>
      <FormulariosInner />
    </ToastProvider>
  )
}
