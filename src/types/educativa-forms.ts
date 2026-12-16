/** Tipos del contrato de formularios dinámicos de Educativa. */

export type EducativaFormTarget = 'Student' | 'Guardian' | 'Enrollment'

export type EducativaFormFieldType =
  | 'Text'
  | 'LongText'
  | 'Number'
  | 'Date'
  | 'SingleChoice'
  | 'MultipleChoice'
  | 'Checkbox'
  | 'File'

export interface EducativaFormField {
  id?: string | null
  label: string
  fieldType: EducativaFormFieldType
  isRequired: boolean
  options: string[]
  sortOrder: number
  placeholder?: string | null
  helpText?: string | null
  minLength?: number | null
  maxLength?: number | null
  minValue?: number | null
  maxValue?: number | null
  pattern?: string | null
  maxFileSizeMb?: number | null
}

export interface EducativaForm {
  id: string
  name: string
  description?: string | null
  target: EducativaFormTarget
  trainingId?: string | null
  trainingName?: string | null
  trainingLevelId?: string | null
  trainingLevelName?: string | null
  academicCycleId?: string | null
  academicCycleName?: string | null
  siteId?: string | null
  siteName?: string | null
  isRequired: boolean
  dueDateUtc?: string | null
  isPublished: boolean
  submissionCount: number
  fields: EducativaFormField[]
  createdAtUtc?: string | null
  updatedAtUtc?: string | null
  /** Estado del formulario para el alumno: Pending | Submitted | Overdue. */
  status?: string | null
  statusLabel?: string | null
  isOverdue?: boolean
  submissionId?: string | null
  submittedAtUtc?: string | null
  canSubmit?: boolean
  /** Detalle del formulario para el alumno. */
  isAvailable?: boolean
  enrollmentId?: string | null
  mySubmission?: EducativaFormSubmission | null
}

export interface EducativaFormFieldPayload {
  id?: string | null
  label: string
  fieldType: EducativaFormFieldType
  isRequired: boolean
  options: string[]
  sortOrder: number
}

export interface EducativaFormPayload {
  name: string
  description?: string | null
  target: EducativaFormTarget
  trainingId?: string | null
  trainingLevelId?: string | null
  academicCycleId?: string | null
  siteId?: string | null
  isRequired: boolean
  dueDateUtc?: string | null
  isPublished?: boolean
  fields: EducativaFormFieldPayload[]
}

export interface EducativaFormAnswer {
  fieldId?: string | null
  fieldLabel?: string | null
  fieldType?: string | null
  value: unknown
  fileName?: string | null
  fileUrl?: string | null
  fileContentType?: string | null
  fileSizeBytes?: number | null
}

export interface EducativaFormSubmission {
  id: string
  formId?: string | null
  formTitle?: string | null
  submittedAtUtc?: string | null
  respondentName?: string | null
  respondentEmail?: string | null
  submittedByName?: string | null
  submittedByRole?: string | null
  status?: string | null
  statusLabel?: string | null
  studentName?: string | null
  studentEmail?: string | null
  studentUserId?: string | null
  enrollmentId?: string | null
  targetLabel?: string | null
  answers: EducativaFormAnswer[]
}

/** Respuesta a un campo desde el portal del alumno (contrato backend). */
export interface EducativaFormSubmitAnswer {
  fieldId: string
  value?: string | null
  numberValue?: number | null
  dateValueUtc?: string | null
  booleanValue?: boolean | null
  fileName?: string | null
  fileContentType?: string | null
  fileContentBase64?: string | null
}

export interface EducativaFormSubmitRequest {
  enrollmentId?: string | null
  answers: EducativaFormSubmitAnswer[]
}

/** Ficha de salud clínica del alumno en su legajo. */
export interface EducativaStudentHealth {
  studentUserId?: string | null
  healthInsuranceName?: string | null
  healthInsuranceMemberNumber?: string | null
  healthInsurancePlan?: string | null
  emergencyContactName?: string | null
  emergencyContactPhone?: string | null
  bloodType?: string | null
  allergies?: string | null
  medications?: string | null
  conditions?: string | null
  notes?: string | null
  updatedAtUtc?: string | null
}

export type EducativaStudentHealthPayload = Omit<
  EducativaStudentHealth,
  'studentUserId' | 'updatedAtUtc'
>
