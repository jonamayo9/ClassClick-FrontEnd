import { apiService } from './api'
import type {
  EducativaForm,
  EducativaFormAnswer,
  EducativaFormField,
  EducativaFormFieldType,
  EducativaFormPayload,
  EducativaFormSubmission,
  EducativaFormSubmitRequest,
  EducativaFormTarget,
  EducativaStudentHealth,
  EducativaStudentHealthPayload,
} from '@/types/educativa-forms'

type Raw = Record<string, unknown>

const asRecord = (value: unknown): Raw =>
  value && typeof value === 'object' ? (value as Raw) : {}

const asString = (value: unknown): string | null =>
  typeof value === 'string' && value.length > 0 ? value : null

const asNumber = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : Number(value) || 0

const asOptionalNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

function base(slug: string) {
  return `/api/educativa/${slug}/forms`
}

function studentBase(slug: string) {
  return `/api/educativa/student/${slug}/forms`
}

function normalizeTarget(value: unknown): EducativaFormTarget {
  const raw = String(value ?? 'Student').toLowerCase()
  if (raw === 'guardian' || raw === 'responsable' || raw === 'tutor') return 'Guardian'
  if (raw === 'enrollment' || raw === 'inscripcion' || raw === 'inscripción') return 'Enrollment'
  return 'Student'
}

function normalizeFieldType(value: unknown): EducativaFormFieldType {
  const raw = String(value ?? 'Text').toLowerCase().replace(/[^a-z]/g, '')
  if (raw === 'longtext' || raw === 'textarea' || raw === 'paragraph') return 'LongText'
  if (raw === 'number' || raw === 'numeric') return 'Number'
  if (raw === 'date' || raw === 'fecha') return 'Date'
  if (raw === 'singlechoice' || raw === 'select' || raw === 'single' || raw === 'radio') return 'SingleChoice'
  if (raw === 'multiplechoice' || raw === 'multiselect' || raw === 'multiple' || raw === 'checkboxgroup') return 'MultipleChoice'
  if (raw === 'checkbox' || raw === 'boolean' || raw === 'bool') return 'Checkbox'
  if (raw === 'file' || raw === 'upload' || raw === 'archivo') return 'File'
  return 'Text'
}

function normalizeOptions(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return item
        const rec = asRecord(item)
        return asString(rec.label) ?? asString(rec.value) ?? asString(rec.text) ?? ''
      })
      .filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

function normalizeField(rawValue: unknown, index: number): EducativaFormField {
  const raw = asRecord(rawValue)
  const label = asString(raw.label) ?? asString(raw.name) ?? asString(raw.title) ?? ''
  return {
    id: asString(raw.id),
    label,
    fieldType: normalizeFieldType(raw.fieldType ?? raw.type),
    isRequired: Boolean(raw.isRequired ?? raw.required ?? false),
    options: normalizeOptions(raw.options),
    sortOrder: asNumber(raw.sortOrder ?? raw.order ?? index),
    placeholder: asString(raw.placeholder),
    helpText: asString(raw.helpText),
    minLength: asOptionalNumber(raw.minLength),
    maxLength: asOptionalNumber(raw.maxLength),
    minValue: asOptionalNumber(raw.minValue),
    maxValue: asOptionalNumber(raw.maxValue),
    pattern: asString(raw.pattern),
    maxFileSizeMb: asOptionalNumber(raw.maxFileSizeMb),
  }
}

function normalizeFields(value: unknown): EducativaFormField[] {
  const list = Array.isArray(value) ? value : []
  return list
    .map((item, index) => normalizeField(item, index))
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

export function normalizeForm(rawValue: unknown): EducativaForm {
  const raw = asRecord(rawValue)
  const publishedRaw = raw.isPublished ?? raw.published ?? raw.isActive ?? raw.active ?? false
  const fields = normalizeFields(raw.fields ?? raw.formFields ?? raw.questions)
  const mySubmissionRaw = raw.mySubmission
  return {
    id: String(raw.id ?? ''),
    name: asString(raw.name) ?? asString(raw.title) ?? '',
    description: asString(raw.description),
    target: normalizeTarget(raw.target ?? raw.targetType),
    trainingId: asString(raw.trainingId),
    trainingName: asString(raw.trainingName),
    trainingLevelId: asString(raw.trainingLevelId),
    trainingLevelName: asString(raw.trainingLevelName),
    academicCycleId: asString(raw.academicCycleId),
    academicCycleName: asString(raw.academicCycleName),
    siteId: asString(raw.siteId),
    siteName: asString(raw.siteName),
    isRequired: Boolean(raw.isRequired ?? raw.required ?? false),
    dueDateUtc: asString(raw.dueDateUtc) ?? asString(raw.dueDate) ?? asString(raw.deadlineUtc),
    isPublished: Boolean(publishedRaw),
    submissionCount: asNumber(
      raw.submissionCount ?? raw.submissionsCount ?? raw.totalSubmissions ?? raw.submissions,
    ),
    fields,
    createdAtUtc: asString(raw.createdAtUtc) ?? asString(raw.createdAt),
    updatedAtUtc: asString(raw.updatedAtUtc) ?? asString(raw.updatedAt),
    status: asString(raw.status),
    statusLabel: asString(raw.statusLabel),
    isOverdue: Boolean(raw.isOverdue ?? false),
    submissionId: asString(raw.submissionId),
    submittedAtUtc: asString(raw.submittedAtUtc),
    canSubmit: typeof raw.canSubmit === 'boolean' ? raw.canSubmit : undefined,
    isAvailable: typeof raw.isAvailable === 'boolean' ? raw.isAvailable : undefined,
    enrollmentId: asString(raw.enrollmentId),
    mySubmission:
      mySubmissionRaw && typeof mySubmissionRaw === 'object'
        ? normalizeSubmission(mySubmissionRaw)
        : null,
  }
}

function normalizeList<T>(raw: unknown, mapper: (item: unknown) => T): T[] {
  if (Array.isArray(raw)) return raw.map(mapper)
  const rec = asRecord(raw)
  const items = rec.items ?? rec.data ?? rec.results
  return Array.isArray(items) ? items.map(mapper) : []
}

function normalizeAnswerValue(value: unknown): unknown {
  if (Array.isArray(value)) return value
  if (value && typeof value === 'object') {
    const rec = asRecord(value)
    if ('label' in rec || 'name' in rec) return rec.label ?? rec.name
    if ('value' in rec) return rec.value
  }
  return value
}

function normalizeAnswer(rawValue: unknown, key?: string): EducativaFormAnswer {
  const raw = asRecord(rawValue)
  const fieldType = asString(raw.fieldType) ?? asString(raw.type)
  const normalizedType = fieldType ? normalizeFieldType(fieldType) : null

  let value =
    raw.value ??
    raw.values ??
    raw.selectedOptions ??
    raw.text ??
    raw.textValue ??
    raw.answer ??
    raw.answerValue ??
    raw.option ??
    raw.numberValue ??
    raw.dateValueUtc ??
    raw.booleanValue

  if (normalizedType === 'Checkbox') {
    if (typeof raw.booleanValue === 'boolean') value = raw.booleanValue
    else if (value === true || value === 'true') value = true
    else if (value === false || value === 'false') value = false
  } else if (normalizedType === 'Number' && raw.numberValue !== undefined && raw.numberValue !== null) {
    value = raw.numberValue
  } else if (normalizedType === 'Date' && asString(raw.dateValueUtc)) {
    value = raw.dateValueUtc
  }

  return {
    fieldId: asString(raw.fieldId) ?? asString(raw.id) ?? key ?? null,
    fieldLabel:
      asString(raw.fieldLabel) ??
      asString(raw.label) ??
      asString(raw.fieldName) ??
      asString(raw.name) ??
      null,
    fieldType,
    value: normalizeAnswerValue(value),
    fileName: asString(raw.fileName),
    fileUrl: asString(raw.fileUrl) ?? asString(raw.url),
    fileContentType: asString(raw.fileContentType) ?? asString(raw.mimeType),
    fileSizeBytes: asOptionalNumber(raw.fileSizeBytes),
  }
}

function normalizeAnswers(raw: unknown): EducativaFormAnswer[] {
  if (Array.isArray(raw)) return raw.map((item) => normalizeAnswer(item))
  if (raw && typeof raw === 'object') {
    return Object.entries(raw as Raw).map(([key, value]) => normalizeAnswer(value, key))
  }
  return []
}

export function normalizeSubmission(rawValue: unknown): EducativaFormSubmission {
  const raw = asRecord(rawValue)
  return {
    id: String(raw.id ?? ''),
    formId: asString(raw.formId) ?? asString(raw.formDefinitionId),
    formTitle: asString(raw.formTitle),
    submittedAtUtc:
      asString(raw.submittedAtUtc) ?? asString(raw.submittedAt) ?? asString(raw.createdAtUtc) ?? asString(raw.createdAt),
    respondentName:
      asString(raw.respondentName) ??
      asString(raw.studentName) ??
      asString(raw.studentFullName) ??
      asString(raw.guardianName) ??
      asString(raw.submittedByName) ??
      asString(raw.userName),
    respondentEmail:
      asString(raw.respondentEmail) ?? asString(raw.email) ?? asString(raw.studentEmail),
    submittedByName: asString(raw.submittedByName),
    submittedByRole: asString(raw.submittedByRole),
    status: asString(raw.status),
    statusLabel: asString(raw.statusLabel),
    studentName: asString(raw.studentName) ?? asString(raw.studentFullName),
    studentEmail: asString(raw.studentEmail),
    studentUserId: asString(raw.studentUserId),
    enrollmentId: asString(raw.enrollmentId),
    targetLabel: asString(raw.targetLabel) ?? asString(raw.targetName) ?? asString(raw.target),
    answers: normalizeAnswers(raw.answers ?? raw.responses ?? raw.values ?? raw.fields),
  }
}

function normalizeHealth(rawValue: unknown): EducativaStudentHealth | null {
  if (!rawValue || typeof rawValue !== 'object') return null
  const raw = asRecord(rawValue)
  return {
    studentUserId: asString(raw.studentUserId),
    healthInsuranceName:
      asString(raw.healthInsuranceName) ??
      asString(raw.coverageName) ??
      asString(raw.coverage) ??
      asString(raw.insuranceName) ??
      null,
    healthInsuranceMemberNumber:
      asString(raw.healthInsuranceMemberNumber) ??
      asString(raw.healthInsuranceNumber) ??
      asString(raw.memberNumber) ??
      null,
    healthInsurancePlan: asString(raw.healthInsurancePlan) ?? asString(raw.plan) ?? null,
    emergencyContactName:
      asString(raw.emergencyContactName) ??
      asString(raw.emergencyContact) ??
      asString(raw.contactName) ??
      null,
    emergencyContactPhone:
      asString(raw.emergencyContactPhone) ??
      asString(raw.emergencyPhone) ??
      asString(raw.contactPhone) ??
      null,
    bloodType: asString(raw.bloodType) ?? null,
    allergies: asString(raw.allergies) ?? null,
    medications:
      asString(raw.medications) ??
      asString(raw.currentMedications) ??
      asString(raw.medication) ??
      null,
    conditions:
      asString(raw.conditions) ??
      asString(raw.medicalConditions) ??
      asString(raw.preExistingConditions) ??
      null,
    notes: asString(raw.notes) ?? asString(raw.additionalNotes) ?? null,
    updatedAtUtc: asString(raw.updatedAtUtc) ?? asString(raw.updatedAt) ?? null,
  }
}

function isNotFound(err: unknown): boolean {
  return Boolean(
    err &&
      typeof err === 'object' &&
      'response' in err &&
      (err as { response?: { status?: number } }).response?.status === 404,
  )
}

function toBackendFieldType(type: string): string {
  switch (type) {
    case 'LongText':
      return 'TextArea'
    case 'SingleChoice':
      return 'Select'
    case 'MultipleChoice':
      return 'Select'
    default:
      return type
  }
}

function toBackendPayload(payload: EducativaFormPayload) {
  return {
    title: payload.name,
    description: payload.description ?? null,
    target: payload.target,
    trainingId: payload.trainingId ?? null,
    trainingLevelId: payload.trainingLevelId ?? null,
    academicCycleId: payload.academicCycleId ?? null,
    siteId: payload.siteId ?? null,
    isRequired: payload.isRequired,
    dueDateUtc: payload.dueDateUtc ?? null,
    isActive: payload.isPublished ?? true,
    fields: payload.fields.map((field) => ({
      ...(field.id ? { id: field.id } : {}),
      label: field.label,
      fieldType: toBackendFieldType(field.fieldType),
      isRequired: field.isRequired,
      sortOrder: field.sortOrder,
      options: field.options ?? [],
      isActive: true,
    })),
  }
}

export const educativaFormsApi = {
  list: async (slug: string): Promise<EducativaForm[]> => {
    const data = await apiService.get<unknown>(base(slug))
    return normalizeList(data, normalizeForm)
  },
  get: async (slug: string, id: string): Promise<EducativaForm> => {
    const data = await apiService.get<unknown>(`${base(slug)}/${id}`)
    return normalizeForm(data)
  },
  create: async (slug: string, payload: EducativaFormPayload): Promise<EducativaForm> => {
    const data = await apiService.post<unknown>(base(slug), toBackendPayload(payload))
    return normalizeForm(data)
  },
  update: async (slug: string, id: string, payload: EducativaFormPayload): Promise<EducativaForm> => {
    const data = await apiService.put<unknown>(`${base(slug)}/${id}`, toBackendPayload(payload))
    return normalizeForm(data)
  },
  remove: (slug: string, id: string) => apiService.del(`${base(slug)}/${id}`),
  publish: async (slug: string, id: string, isPublished: boolean): Promise<void> => {
    await apiService.post(`${base(slug)}/${id}/${isPublished ? 'publish' : 'unpublish'}`, {})
  },
  submissions: async (slug: string, formId: string): Promise<EducativaFormSubmission[]> => {
    const data = await apiService.get<unknown>(`${base(slug)}/${formId}/submissions`)
    return normalizeList(data, normalizeSubmission)
  },
  submission: async (slug: string, submissionId: string): Promise<EducativaFormSubmission> => {
    const data = await apiService.get<unknown>(`/api/educativa/${slug}/submissions/${submissionId}`)
    return normalizeSubmission(data)
  },
  exportSubmissionsCsv: (slug: string, formId: string) =>
    apiService.getBlob(`${base(slug)}/${formId}/submissions/export`),
  /** Portal del alumno autenticado. */
  student: {
    list: async (slug: string): Promise<EducativaForm[]> => {
      const data = await apiService.get<unknown>(studentBase(slug))
      return normalizeList(data, normalizeForm)
    },
    get: async (slug: string, formId: string): Promise<EducativaForm> => {
      const data = await apiService.get<unknown>(`${studentBase(slug)}/${formId}`)
      return normalizeForm(data)
    },
    submit: async (
      slug: string,
      formId: string,
      request: EducativaFormSubmitRequest,
    ): Promise<EducativaFormSubmission> => {
      const data = await apiService.post<unknown>(
        `${studentBase(slug)}/${formId}/submissions`,
        request,
      )
      return normalizeSubmission(data)
    },
    submissions: async (
      slug: string,
      formId?: string | null,
    ): Promise<EducativaFormSubmission[]> => {
      const query = formId ? `?formId=${encodeURIComponent(formId)}` : ''
      const data = await apiService.get<unknown>(`${studentBase(slug)}/submissions${query}`)
      return normalizeList(data, normalizeSubmission)
    },
    submission: async (
      slug: string,
      submissionId: string,
    ): Promise<EducativaFormSubmission> => {
      const data = await apiService.get<unknown>(
        `${studentBase(slug)}/submissions/${submissionId}`,
      )
      return normalizeSubmission(data)
    },
  },
  health: {
    get: async (slug: string, studentId: string): Promise<EducativaStudentHealth | null> => {
      try {
        const data = await apiService.get<unknown>(`/api/educativa/${slug}/students/${studentId}/health`)
        return normalizeHealth(data)
      } catch (err) {
        if (isNotFound(err)) return null
        throw err
      }
    },
    update: async (
      slug: string,
      studentId: string,
      payload: EducativaStudentHealthPayload,
    ): Promise<EducativaStudentHealth | null> => {
      const data = await apiService.put<unknown>(
        `/api/educativa/${slug}/students/${studentId}/health`,
        payload,
      )
      return normalizeHealth(data)
    },
  },
}
