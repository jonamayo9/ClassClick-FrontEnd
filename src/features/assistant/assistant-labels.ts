import type {
  AssistantAuditEventType,
  AssistantConversationStatus,
  AssistantKnowledgeAudience,
  AssistantMessageSenderType,
  AssistantSupportRequestStatus,
} from '@/types/assistant'

export const CONVERSATION_STATUS_LABEL: Record<AssistantConversationStatus, string> = {
  Active: 'Activa',
  PendingSupport: 'Con soporte',
  Resolved: 'Resuelta',
  Closed: 'Cerrada',
}

export const CONVERSATION_STATUS_VARIANT: Record<AssistantConversationStatus, 'success' | 'warning' | 'info' | 'default' | 'danger'> = {
  Active: 'success',
  PendingSupport: 'warning',
  Resolved: 'info',
  Closed: 'default',
}

export const SUPPORT_STATUS_LABEL: Record<AssistantSupportRequestStatus, string> = {
  Open: 'Abierta',
  InProgress: 'En proceso',
  Resolved: 'Resuelta',
  Closed: 'Cerrada',
}

export const SUPPORT_STATUS_VARIANT: Record<AssistantSupportRequestStatus, 'success' | 'warning' | 'info' | 'default' | 'danger'> = {
  Open: 'warning',
  InProgress: 'info',
  Resolved: 'success',
  Closed: 'default',
}

export const SUPPORT_CATEGORY_LABEL: Record<string, string> = {
  login: 'Acceso / inicio de sesión',
  access: 'Permisos y accesos',
  payments: 'Pagos y cuotas',
  academic: 'Académico',
  technical: 'Problema técnico',
  other: 'Otro',
}

export const SUPPORT_CATEGORY_OPTIONS = Object.entries(SUPPORT_CATEGORY_LABEL).map(([value, label]) => ({
  value,
  label,
}))

export const KNOWLEDGE_AUDIENCE_LABEL: Record<AssistantKnowledgeAudience, string> = {
  Public: 'Público',
  Student: 'Alumno',
  Admin: 'Administrador',
}

export const KNOWLEDGE_CATEGORY_LABEL: Record<string, string> = {
  general: 'General',
  access: 'Acceso',
  profile: 'Perfil',
  institutions: 'Instituciones',
  courses: 'Cursos',
  enrollments: 'Inscripciones',
  cuotas: 'Cuotas',
  payments: 'Pagos',
  documents: 'Documentos',
  attendance: 'Asistencia',
  credentials: 'Credenciales',
  certificates: 'Certificados',
  notifications: 'Notificaciones',
  clothing: 'Indumentaria',
  technical: 'Técnico',
  announcements: 'Novedades',
  billing: 'Facturación',
  events: 'Eventos',
  tournaments: 'Torneos',
  sponsors: 'Sponsors',
  public_page: 'Página pública',
  assistant: 'Asistente',
  platform: 'Plataforma',
  plans: 'Planes',
  contracts: 'Planes contratados',
  families: 'Grupos familiares',
  facilities: 'Piletas y espacios',
  levels: 'Niveles',
  assessments: 'Evaluaciones',
  trials: 'Clases de prueba',
  free_swim: 'Natación libre',
  recoveries: 'Recuperaciones',
  memberships: 'Membresías',
  modalities: 'Modalidades',
  schedules: 'Horarios',
  calendar: 'Calendario',
  instructors: 'Profesores',
  members: 'Socios',
  settings: 'Configuración',
  dashboard: 'Dashboard',
}

export const KNOWLEDGE_CATEGORY_OPTIONS = Object.entries(KNOWLEDGE_CATEGORY_LABEL).map(([value, label]) => ({
  value,
  label,
}))

export const AUDIT_EVENT_LABEL: Record<AssistantAuditEventType, string> = {
  ConversationCreated: 'Conversación creada',
  UserMessageProcessed: 'Mensaje de usuario procesado',
  AssistantMessageCreated: 'Respuesta del asistente',
  ConversationResolved: 'Conversación resuelta',
  ConversationClosed: 'Conversación cerrada',
  SupportRequestCreated: 'Solicitud de soporte creada',
  SupportRequestUpdated: 'Solicitud de soporte actualizada',
  GlobalSettingsUpdated: 'Configuración actualizada',
  ProviderConfigurationUpdated: 'Proveedor actualizado',
  ProviderEnabledChanged: 'Estado de proveedor',
  ProviderSelected: 'Proveedor activado',
  AdminAccess: 'Acceso de administración',
  ProcessingError: 'Error de procesamiento',
  SecurityViolation: 'Evento de seguridad',
  ToolExecuted: 'Consulta ejecutada',
  KnowledgeArticleChanged: 'Artículo de ayuda modificado',
  ProviderConnectionTested: 'Prueba de conexión de proveedor',
  ProviderCredentialUpdated: 'Credencial de proveedor actualizada',
  ProviderCredentialDeleted: 'Credencial de proveedor eliminada',
}

export const MESSAGE_SENDER_LABEL: Record<AssistantMessageSenderType, string> = {
  User: 'Vos',
  Assistant: 'Clicky',
  System: 'Sistema',
  Support: 'Soporte',
}

export function formatAssistantDate(value?: string | null) {
  if (!value) return '—'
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

export function formatAssistantTime(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
}
