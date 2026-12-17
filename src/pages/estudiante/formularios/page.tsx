import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { educativaFormsApi } from '@/lib/educativa-forms-api'
import { getApiError } from '@/lib/api'
import { useAuth } from '@/stores/auth'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { ToastProvider, useToast } from '@/components/ui/toast'
import type {
  EducativaForm,
  EducativaFormAnswer,
  EducativaFormField,
  EducativaFormSubmission,
  EducativaFormSubmitAnswer,
} from '@/types/educativa-forms'

type FieldValue = string | boolean | File | null
type FieldValues = Record<string, FieldValue>
type FieldErrors = Record<string, string>
type StatusVariant = 'warning' | 'success' | 'danger'

const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]

const EXTENSION_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.txt': 'text/plain',
}

const FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.txt'
const MAX_FILE_MB_FALLBACK = 10

const fieldKey = (field: EducativaFormField, index: number) => field.id ?? `index-${index}`

function statusMeta(form: Pick<EducativaForm, 'status' | 'statusLabel' | 'isOverdue' | 'submissionId'>): {
  label: string
  variant: StatusVariant
  submitted: boolean
  overdue: boolean
} {
  const raw = (form.status ?? '').toLowerCase()
  if (raw === 'submitted' || raw === 'respondido' || form.submissionId) {
    return { label: 'Enviado', variant: 'success', submitted: true, overdue: false }
  }
  if (raw === 'overdue' || raw === 'vencido' || form.isOverdue) {
    return { label: 'Vencido', variant: 'danger', submitted: false, overdue: true }
  }
  return { label: 'Pendiente', variant: 'warning', submitted: false, overdue: false }
}

function errorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined
  const response = (err as { response?: { status?: number } }).response
  if (typeof response?.status === 'number') return response.status
  const direct = (err as { status?: number }).status
  return typeof direct === 'number' ? direct : undefined
}

function formatDate(value?: string | null, fallback = '—'): string {
  if (!value) return fallback
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value.slice(0, 10)
  return date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function formatDateTime(value?: string | null, fallback = '—'): string {
  if (!value) return fallback
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function resolveFileContentType(file: File): string {
  const type = (file.type || '').toLowerCase()
  if (type) return type
  const dot = file.name.lastIndexOf('.')
  const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : ''
  return EXTENSION_MIME[ext] ?? 'application/octet-stream'
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : ''
      const comma = result.indexOf(',')
      resolve(comma >= 0 ? result.slice(comma + 1) : result)
    }
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'))
    reader.readAsDataURL(file)
  })
}

function initialValues(fields: EducativaFormField[]): FieldValues {
  const values: FieldValues = {}
  fields.forEach((field, index) => {
    const key = fieldKey(field, index)
    values[key] = field.fieldType === 'Checkbox' ? false : field.fieldType === 'File' ? null : ''
  })
  return values
}

function validateField(field: EducativaFormField, value: FieldValue | undefined): string | null {
  const type = field.fieldType

  if (type === 'Checkbox') {
    if (field.isRequired && value !== true) return 'Debés marcar esta opción.'
    return null
  }

  if (type === 'File') {
    const file = value instanceof File ? value : null
    if (!file) return field.isRequired ? 'Adjuntá un archivo.' : null
    if (file.size <= 0) return 'El archivo está vacío.'
    const maxMb = Math.min(field.maxFileSizeMb ?? MAX_FILE_MB_FALLBACK, MAX_FILE_MB_FALLBACK)
    if (file.size > maxMb * 1024 * 1024) return `El archivo supera los ${maxMb} MB permitidos.`
    const contentType = resolveFileContentType(file)
    if (!ALLOWED_FILE_TYPES.includes(contentType)) {
      return 'Tipo de archivo no permitido. Usá PDF, JPG, PNG, WEBP, DOC, DOCX o TXT.'
    }
    return null
  }

  const raw = typeof value === 'string' ? value.trim() : ''

  if (type === 'Number') {
    if (!raw) return field.isRequired ? 'Este campo es obligatorio.' : null
    const numeric = Number(raw.replace(',', '.'))
    if (!Number.isFinite(numeric)) return 'Ingresá un número válido.'
    if (field.minValue !== null && field.minValue !== undefined && numeric < field.minValue) {
      return `Debe ser mayor o igual a ${field.minValue}.`
    }
    if (field.maxValue !== null && field.maxValue !== undefined && numeric > field.maxValue) {
      return `Debe ser menor o igual a ${field.maxValue}.`
    }
    return null
  }

  if (type === 'Date') {
    if (!raw) return field.isRequired ? 'Este campo es obligatorio.' : null
    if (Number.isNaN(new Date(raw).getTime())) return 'Ingresá una fecha válida.'
    return null
  }

  if (type === 'SingleChoice' || type === 'MultipleChoice') {
    if (!raw) return field.isRequired ? 'Seleccioná una opción.' : null
    if (
      field.options.length > 0 &&
      !field.options.some((option) => option.toLowerCase() === raw.toLowerCase())
    ) {
      return 'Seleccioná una opción válida.'
    }
    return null
  }

  if (!raw) return field.isRequired ? 'Este campo es obligatorio.' : null
  if (field.minLength !== null && field.minLength !== undefined && raw.length < field.minLength) {
    return `Ingresá al menos ${field.minLength} caracteres.`
  }
  if (field.maxLength !== null && field.maxLength !== undefined && raw.length > field.maxLength) {
    return `Admite hasta ${field.maxLength} caracteres.`
  }
  if (field.pattern) {
    try {
      if (!new RegExp(field.pattern).test(raw)) return 'El valor no cumple el formato requerido.'
    } catch {
      return 'El formato configurado para este campo no es válido.'
    }
  }
  return null
}

function fieldHints(field: EducativaFormField): string | null {
  const parts: string[] = []
  if (field.minLength !== null && field.minLength !== undefined) parts.push(`Mínimo ${field.minLength} caracteres`)
  if (field.maxLength !== null && field.maxLength !== undefined) parts.push(`Máximo ${field.maxLength} caracteres`)
  if (field.minValue !== null && field.minValue !== undefined) parts.push(`Mínimo ${field.minValue}`)
  if (field.maxValue !== null && field.maxValue !== undefined) parts.push(`Máximo ${field.maxValue}`)
  return parts.length > 0 ? parts.join(' · ') : null
}

function formatAnswerValue(answer: EducativaFormAnswer): string {
  const value = answer.value
  const type = (answer.fieldType ?? '').toLowerCase()
  if (value === null || value === undefined || value === '') {
    return answer.fileName ?? '—'
  }
  if (type.includes('checkbox') || typeof value === 'boolean') {
    const bool = typeof value === 'boolean' ? value : String(value).toLowerCase() === 'true'
    return bool ? 'Sí' : 'No'
  }
  if (type.includes('date')) {
    return formatDate(String(value))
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
  if (typeof value === 'object') {
    const rec = value as Record<string, unknown>
    return String(rec.label ?? rec.name ?? rec.value ?? JSON.stringify(value))
  }
  return String(value)
}

function AnswerList({
  answers,
  fields,
}: {
  answers: EducativaFormAnswer[]
  fields?: EducativaFormField[]
}) {
  if (answers.length === 0) {
    return (
      <p className="rounded-xl border border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        Sin respuestas registradas.
      </p>
    )
  }

  return (
    <dl className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
      {answers.map((answer, index) => {
        const field = fields?.find((item) => item.id && item.id === answer.fieldId)
        const label = answer.fieldLabel ?? field?.label ?? `Campo ${index + 1}`
        const isFile = (answer.fieldType ?? '').toLowerCase().includes('file')
        const fileName = answer.fileName ?? (isFile && typeof answer.value === 'string' ? answer.value : null)
        const size = formatBytes(answer.fileSizeBytes)
        return (
          <div
            key={`${answer.fieldId ?? 'field'}-${index}`}
            className="p-3 sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:gap-4"
          >
            <dt className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {label}
            </dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800 sm:mt-0 dark:text-slate-200">
              {isFile ? (
                <span className="inline-flex flex-wrap items-center gap-2">
                  <span className="break-all">{fileName ?? formatAnswerValue(answer)}</span>
                  {size && <span className="text-xs text-slate-500 dark:text-slate-400">({size})</span>}
                  {answer.fileUrl && (
                    <a
                      href={answer.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-violet-600 underline dark:text-violet-400"
                    >
                      Abrir archivo
                    </a>
                  )}
                </span>
              ) : (
                <>{formatAnswerValue(answer)}</>
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

function FormulariosInner() {
  const slug = useAuth((s) => s.activeCompanySlug ?? '')
  const toast = useToast()
  const qc = useQueryClient()

  const [selectedFormId, setSelectedFormId] = useState<string | null>(null)
  const [values, setValues] = useState<FieldValues>({})
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [historySubmission, setHistorySubmission] = useState<EducativaFormSubmission | null>(null)

  const formsQuery = useQuery({
    queryKey: ['estudiante-formularios', slug],
    queryFn: () => educativaFormsApi.student.list(slug),
    enabled: !!slug,
    retry: false,
  })

  const historialQuery = useQuery({
    queryKey: ['estudiante-formularios-historial', slug],
    queryFn: () => educativaFormsApi.student.submissions(slug),
    enabled: !!slug,
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['estudiante-formulario-detalle', slug, selectedFormId],
    queryFn: () => educativaFormsApi.student.get(slug, selectedFormId!),
    enabled: !!slug && !!selectedFormId,
    retry: false,
  })

  const detail = detailQuery.data

  useEffect(() => {
    if (!detail) return
    setValues(initialValues(detail.fields))
    setErrors({})
    setSubmitError('')
  }, [detail])

  const submitMutation = useMutation({
    mutationFn: async (args: {
      detail: EducativaForm
      fields: EducativaFormField[]
      values: FieldValues
    }) => {
      const answers: EducativaFormSubmitAnswer[] = []
      for (const field of args.fields) {
        if (!field.id) continue
        const value = args.values[field.id]

        if (field.fieldType === 'Checkbox') {
          if (value === true) answers.push({ fieldId: field.id, booleanValue: true })
          continue
        }

        if (field.fieldType === 'File') {
          const file = value instanceof File ? value : null
          if (!file) continue
          const fileContentBase64 = await fileToBase64(file)
          answers.push({
            fieldId: field.id,
            fileName: file.name,
            fileContentType: resolveFileContentType(file),
            fileContentBase64,
          })
          continue
        }

        const raw = typeof value === 'string' ? value.trim() : ''
        if (!raw) continue

        if (field.fieldType === 'Number') {
          const numeric = Number(raw.replace(',', '.'))
          answers.push({ fieldId: field.id, numberValue: numeric, value: String(numeric) })
        } else if (field.fieldType === 'Date') {
          answers.push({
            fieldId: field.id,
            value: raw,
            dateValueUtc: new Date(`${raw}T00:00:00.000Z`).toISOString(),
          })
        } else {
          answers.push({ fieldId: field.id, value: raw })
        }
      }

      return educativaFormsApi.student.submit(slug, args.detail.id, {
        enrollmentId: args.detail.enrollmentId ?? null,
        answers,
      })
    },
    onSuccess: async () => {
      toast('Respuestas enviadas correctamente.')
      setConfirmOpen(false)
      setSubmitError('')
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['estudiante-formularios', slug] }),
        qc.invalidateQueries({ queryKey: ['estudiante-formularios-historial', slug] }),
        qc.invalidateQueries({ queryKey: ['estudiante-formulario-detalle', slug, selectedFormId] }),
      ])
    },
    onError: async (err) => {
      const message = getApiError(err) || 'No se pudieron enviar las respuestas.'
      setConfirmOpen(false)
      setSubmitError(message)
      toast(message, 'error')
      if (errorStatus(err) === 409) {
        await Promise.all([
          qc.invalidateQueries({ queryKey: ['estudiante-formularios', slug] }),
          qc.invalidateQueries({ queryKey: ['estudiante-formularios-historial', slug] }),
          qc.invalidateQueries({ queryKey: ['estudiante-formulario-detalle', slug, selectedFormId] }),
        ])
      }
    },
  })

  function openForm(formId: string) {
    setSelectedFormId(formId)
    setValues({})
    setErrors({})
    setSubmitError('')
    setConfirmOpen(false)
  }

  function backToList() {
    setSelectedFormId(null)
    setValues({})
    setErrors({})
    setSubmitError('')
    setConfirmOpen(false)
  }

  function setFieldValue(key: string, value: FieldValue) {
    setValues((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  function validateAll(fields: EducativaFormField[]): FieldErrors {
    const next: FieldErrors = {}
    fields.forEach((field, index) => {
      const key = fieldKey(field, index)
      const message = validateField(field, values[key])
      if (message) next[key] = message
    })
    return next
  }

  function handleSubmitRequest() {
    if (!detail) return
    const validation = validateAll(detail.fields)
    setErrors(validation)
    const firstKey = Object.keys(validation)[0]
    if (firstKey) {
      toast('Revisá los campos marcados.', 'error')
      requestAnimationFrame(() => {
        document.getElementById(`form-field-${firstKey}`)?.focus()
      })
      return
    }
    setSubmitError('')
    setConfirmOpen(true)
  }

  function renderField(field: EducativaFormField, index: number) {
    const key = fieldKey(field, index)
    const controlId = `form-field-${key}`
    const error = errors[key]
    const value = values[key]
    const describedBy = [
      field.helpText ? `${controlId}-help` : null,
      error ? `${controlId}-error` : null,
    ]
      .filter(Boolean)
      .join(' ')
    const hints = fieldHints(field)
    const inputErrorClass = error ? 'border-rose-400 dark:border-rose-500/70' : ''

    const control = (() => {
      switch (field.fieldType) {
        case 'LongText':
          return (
            <Textarea
              id={controlId}
              rows={4}
              value={typeof value === 'string' ? value : ''}
              placeholder={field.placeholder ?? undefined}
              maxLength={field.maxLength ?? undefined}
              aria-invalid={!!error}
              aria-describedby={describedBy || undefined}
              className={inputErrorClass}
              onChange={(e) => setFieldValue(key, e.target.value)}
            />
          )
        case 'Number':
          return (
            <Input
              id={controlId}
              type="number"
              inputMode="decimal"
              step="any"
              min={field.minValue ?? undefined}
              max={field.maxValue ?? undefined}
              value={typeof value === 'string' ? value : ''}
              placeholder={field.placeholder ?? undefined}
              error={!!error}
              aria-invalid={!!error}
              aria-describedby={describedBy || undefined}
              onChange={(e) => setFieldValue(key, e.target.value)}
            />
          )
        case 'Date':
          return (
            <Input
              id={controlId}
              type="date"
              value={typeof value === 'string' ? value : ''}
              error={!!error}
              aria-invalid={!!error}
              aria-describedby={describedBy || undefined}
              onChange={(e) => setFieldValue(key, e.target.value)}
            />
          )
        case 'SingleChoice':
        case 'MultipleChoice':
          return (
            <select
              id={controlId}
              value={typeof value === 'string' ? value : ''}
              aria-invalid={!!error}
              aria-describedby={describedBy || undefined}
              onChange={(e) => setFieldValue(key, e.target.value)}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white ${
                error
                  ? 'border-rose-400 dark:border-rose-500/70'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <option value="">{field.placeholder || 'Seleccioná una opción'}</option>
              {field.options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          )
        case 'File': {
          const file = value instanceof File ? value : null
          const maxMb = Math.min(field.maxFileSizeMb ?? MAX_FILE_MB_FALLBACK, MAX_FILE_MB_FALLBACK)
          return (
            <div className="space-y-1.5">
              <input
                id={controlId}
                type="file"
                accept={FILE_ACCEPT}
                aria-invalid={!!error}
                aria-describedby={describedBy || undefined}
                onChange={(e) => setFieldValue(key, e.target.files?.[0] ?? null)}
                className={`block w-full rounded-xl border border-slate-200 p-2 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:file:bg-slate-700 dark:file:text-slate-100 ${
                  error ? 'border-rose-400 dark:border-rose-500/70' : ''
                }`}
              />
              {file && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                  <span className="min-w-0 truncate">
                    {file.name}
                    {file.size > 0 ? ` · ${formatBytes(file.size)}` : ''}
                  </span>
                  <button
                    type="button"
                    className="shrink-0 font-semibold text-rose-700 hover:underline dark:text-rose-400"
                    onClick={() => {
                      setFieldValue(key, null)
                      const input = document.getElementById(controlId) as HTMLInputElement | null
                      if (input) input.value = ''
                    }}
                  >
                    Quitar
                  </button>
                </div>
              )}
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Hasta {maxMb} MB · PDF, JPG, PNG, WEBP, DOC, DOCX o TXT.
              </p>
            </div>
          )
        }
        default:
          return (
            <Input
              id={controlId}
              type="text"
              value={typeof value === 'string' ? value : ''}
              placeholder={field.placeholder ?? undefined}
              maxLength={field.maxLength ?? undefined}
              error={!!error}
              aria-invalid={!!error}
              aria-describedby={describedBy || undefined}
              onChange={(e) => setFieldValue(key, e.target.value)}
            />
          )
      }
    })()

    if (field.fieldType === 'Checkbox') {
      return (
        <div key={key} className="space-y-1.5">
          <div
            className={`flex items-start gap-3 rounded-xl border p-3 ${
              error
                ? 'border-rose-400 dark:border-rose-500/70'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <Switch
              id={controlId}
              checked={value === true}
              onCheckedChange={(checked) => setFieldValue(key, checked)}
              aria-label={field.label}
              aria-invalid={!!error}
              aria-describedby={describedBy || undefined}
            />
            <label htmlFor={controlId} className="min-w-0 break-words text-sm text-slate-700 dark:text-slate-200">
              {field.label}
              {field.isRequired && <span className="text-rose-500"> *</span>}
            </label>
          </div>
          {field.helpText && (
            <p id={`${controlId}-help`} className="text-[11px] text-slate-500 dark:text-slate-400">
              {field.helpText}
            </p>
          )}
          {error && (
            <p id={`${controlId}-error`} role="alert" className="text-xs text-rose-700 dark:text-rose-400">
              {error}
            </p>
          )}
        </div>
      )
    }

    return (
      <div key={key} className="space-y-1.5">
        <label
          htmlFor={controlId}
          className="block break-words text-xs font-semibold text-slate-600 dark:text-slate-300"
        >
          {field.label}
          {field.isRequired && <span className="text-rose-500"> *</span>}
        </label>
        {control}
        {field.helpText && (
          <p id={`${controlId}-help`} className="text-[11px] text-slate-500 dark:text-slate-400">
            {field.helpText}
          </p>
        )}
        {hints && <p className="text-[11px] text-slate-500 dark:text-slate-400">{hints}</p>}
        {error && (
          <p id={`${controlId}-error`} role="alert" className="text-xs text-rose-700 dark:text-rose-400">
            {error}
          </p>
        )}
      </div>
    )
  }

  if (!slug) {
    return (
      <div className="w-full max-w-none space-y-4">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Mis formularios</h1>
        <Card>
          <EmptyState
            icon="🏫"
            title="Sin institución activa"
            description="Iniciá sesión con una institución educativa para ver tus formularios."
          />
        </Card>
      </div>
    )
  }

  if (selectedFormId) {
    const detailErrorStatus = errorStatus(detailQuery.error)
    return (
      <div className="w-full max-w-none space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={backToList}>
            ← Volver a mis formularios
          </Button>
        </div>

        {detailQuery.isLoading && (
          <Card className="flex justify-center py-12">
            <Spinner />
          </Card>
        )}

        {detailQuery.isError && (
          <Card className="p-8 text-center">
            {detailErrorStatus === 403 ? (
              <EmptyState
                icon="🔒"
                title="Sin permisos"
                description="Tu cuenta no tiene acceso a este formulario."
              />
            ) : detailErrorStatus === 404 ? (
              <EmptyState
                icon="🔎"
                title="Formulario no disponible"
                description="El formulario no existe o no está disponible para tu perfil."
              />
            ) : (
              <>
                <p className="text-sm text-rose-700 dark:text-rose-400">
                  No se pudo cargar el formulario.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => {
                    void detailQuery.refetch()
                  }}
                >
                  Reintentar
                </Button>
              </>
            )}
          </Card>
        )}

        {detail && !detailQuery.isError && (
          <>
            <Card className="space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="break-words text-xl font-black tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                      {detail.name || 'Formulario'}
                    </h1>
                    {detail.isRequired && <Badge variant="warning">Obligatorio</Badge>}
                    <Badge variant={statusMeta(detail).variant}>{statusMeta(detail).label}</Badge>
                  </div>
                  {detail.description && (
                    <p className="mt-2 whitespace-pre-line break-words text-sm text-slate-500 dark:text-slate-400">
                      {detail.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {detail.dueDateUtc
                    ? `Fecha límite: ${formatDate(detail.dueDateUtc)}`
                    : 'Sin fecha límite'}
                </span>
                {detail.siteName && <span>Sede: {detail.siteName}</span>}
                {detail.mySubmission?.submittedAtUtc && (
                  <span>Enviado el {formatDateTime(detail.mySubmission.submittedAtUtc)}</span>
                )}
              </div>
            </Card>

            {detail.mySubmission ? (
              <Card className="space-y-4 p-4 sm:p-5">
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-black text-white">
                    ✓
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                      Respuestas enviadas
                    </h2>
                    <p className="mt-0.5 break-words text-xs text-emerald-700 dark:text-emerald-300">
                      Enviaste este formulario el {formatDateTime(detail.mySubmission.submittedAtUtc)}.
                      Las respuestas enviadas no se pueden editar.
                    </p>
                  </div>
                </div>
                <AnswerList answers={detail.mySubmission.answers} fields={detail.fields} />
              </Card>
            ) : detail.canSubmit === false || detail.isAvailable === false ? (
              <Card>
                <EmptyState
                  icon="🔒"
                  title="No disponible para responder"
                  description="Este formulario no está habilitado para recibir respuestas en este momento."
                />
              </Card>
            ) : (
              <Card className="p-4 sm:p-5">
                <form
                  noValidate
                  className="space-y-5"
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleSubmitRequest()
                  }}
                >
                  {detail.fields.length === 0 ? (
                    <p className="rounded-xl border border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      Este formulario no tiene campos para responder.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {detail.fields.map((field, index) => renderField(field, index))}
                    </div>
                  )}

                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                    >
                      {submitError}
                    </div>
                  )}

                  {detail.fields.length > 0 && (
                    <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Los campos marcados con * son obligatorios.
                      </p>
                      <Button type="submit" variant="violet" className="w-full sm:w-auto">
                        Enviar respuestas
                      </Button>
                    </div>
                  )}
                </form>
              </Card>
            )}
          </>
        )}

        <ConfirmModal
          open={confirmOpen}
          onClose={() => {
            if (!submitMutation.isPending) setConfirmOpen(false)
          }}
          title="Confirmar envío"
          message={`¿Enviar las respuestas de "${detail?.name ?? 'este formulario'}"? Una vez enviadas no se pueden editar.`}
          confirmText="Enviar respuestas"
          variant="primary"
          loading={submitMutation.isPending}
          onConfirm={() => {
            if (!detail) return
            void submitMutation
              .mutateAsync({ detail, fields: detail.fields, values })
              .catch(() => undefined)
          }}
        />
      </div>
    )
  }

  const forms = formsQuery.data ?? []
  const submissions = historialQuery.data ?? []
  const listErrorStatus = errorStatus(formsQuery.error)

  const pendingCount = forms.filter((form) => {
    const meta = statusMeta(form)
    return !meta.submitted && !meta.overdue
  }).length
  const sentCount = forms.filter((form) => statusMeta(form).submitted).length
  const overdueCount = forms.filter((form) => statusMeta(form).overdue).length

  return (
    <div className="w-full max-w-none space-y-5">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
          Mis formularios
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Completá los formularios que te solicite tu institución y consultá tus respuestas.
        </p>
      </div>

      {formsQuery.isLoading && (
        <Card className="flex justify-center py-12">
          <Spinner />
        </Card>
      )}

      {formsQuery.isError && (
        <Card className="p-8 text-center">
          {listErrorStatus === 403 ? (
            <EmptyState
              icon="🔒"
              title="Sin permisos"
              description="Tu cuenta no tiene acceso a los formularios de esta institución."
            />
          ) : (
            <>
              <p className="text-sm text-rose-700 dark:text-rose-400">
                No se pudieron cargar los formularios.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => {
                  void formsQuery.refetch()
                }}
              >
                Reintentar
              </Button>
            </>
          )}
        </Card>
      )}

      {!formsQuery.isLoading && !formsQuery.isError && (
        <>
          {forms.length > 0 && (
            <section className="grid grid-cols-3 gap-3">
              <Card className="p-3 sm:p-4">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 sm:text-xs">Pendientes</p>
                <p className="mt-1 text-xl font-black text-amber-700 sm:text-2xl dark:text-amber-400">
                  {pendingCount}
                </p>
              </Card>
              <Card className="p-3 sm:p-4">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 sm:text-xs">Enviados</p>
                <p className="mt-1 text-xl font-black text-emerald-700 sm:text-2xl dark:text-emerald-400">
                  {sentCount}
                </p>
              </Card>
              <Card className="p-3 sm:p-4">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 sm:text-xs">Vencidos</p>
                <p className="mt-1 text-xl font-black text-red-600 sm:text-2xl dark:text-red-400">
                  {overdueCount}
                </p>
              </Card>
            </section>
          )}

          {forms.length === 0 ? (
            <Card>
              <EmptyState
                icon="📝"
                title="Sin formularios"
                description="No tenés formularios disponibles para tu perfil en este momento."
              />
            </Card>
          ) : (
            <div className="space-y-3">
              {forms.map((form) => {
                const meta = statusMeta(form)
                const canRespond = !meta.submitted && (form.canSubmit ?? true)
                return (
                  <Card key={form.id} className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="break-words text-base font-bold text-slate-900 dark:text-white">
                            {form.name || 'Formulario'}
                          </h2>
                          {form.isRequired && <Badge variant="warning">Obligatorio</Badge>}
                        </div>
                        {form.description && (
                          <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-500 dark:text-slate-400">
                            {form.description}
                          </p>
                        )}
                      </div>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {form.dueDateUtc
                          ? `Fecha límite: ${formatDate(form.dueDateUtc)}`
                          : 'Sin fecha límite'}
                      </span>
                      {form.siteName && <span>Sede: {form.siteName}</span>}
                      {meta.submitted && form.submittedAtUtc && (
                        <span>Enviado el {formatDateTime(form.submittedAtUtc)}</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canRespond ? (
                        <Button size="sm" variant="violet" onClick={() => openForm(form.id)}>
                          Responder
                        </Button>
                      ) : meta.submitted ? (
                        <Button size="sm" variant="outline" onClick={() => openForm(form.id)}>
                          Ver respuestas
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => openForm(form.id)}>
                          Ver detalle
                        </Button>
                      )}
                      {form.isRequired && !meta.submitted && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Requerido por la institución
                        </span>
                      )}
                    </div>
                  </Card>
                )
              })}
            </div>
          )}

          {historialQuery.isLoading && (
            <div className="flex items-center justify-center gap-2 py-2 text-xs text-slate-500 dark:text-slate-400">
              <Spinner className="h-4 w-4" /> Cargando historial…
            </div>
          )}

          {historialQuery.isError && (
            <p className="text-xs text-rose-700 dark:text-rose-400">
              No se pudo cargar el historial de respuestas.{' '}
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => {
                  void historialQuery.refetch()
                }}
              >
                Reintentar
              </button>
            </p>
          )}

          {submissions.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Historial de respuestas
              </h2>
              <Card className="divide-y divide-slate-100 overflow-hidden p-0 dark:divide-slate-800">
                {submissions.map((submission) => (
                  <div
                    key={submission.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {submission.formTitle ?? 'Formulario'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDateTime(submission.submittedAtUtc)}
                        {submission.statusLabel ? ` · ${submission.statusLabel}` : ''}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setHistorySubmission(submission)}
                    >
                      Ver respuestas
                    </Button>
                  </div>
                ))}
              </Card>
            </section>
          )}
        </>
      )}

      {historySubmission && (
        <Modal
          open
          onClose={() => setHistorySubmission(null)}
          title="Respuesta enviada"
          description={historySubmission.formTitle ?? 'Formulario'}
          className="sm:max-w-2xl"
        >
          <div className="space-y-4 px-5 py-4 sm:px-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-800/60">
              <p className="break-words font-bold text-slate-800 dark:text-white">
                {historySubmission.studentName ??
                  historySubmission.submittedByName ??
                  historySubmission.respondentName ??
                  'Alumno'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enviado el {formatDateTime(historySubmission.submittedAtUtc)}
                {historySubmission.statusLabel ? ` · ${historySubmission.statusLabel}` : ''}
              </p>
            </div>
            <AnswerList answers={historySubmission.answers} />
          </div>
        </Modal>
      )}
    </div>
  )
}

export function EstudianteFormulariosPage() {
  return (
    <ToastProvider>
      <FormulariosInner />
    </ToastProvider>
  )
}
