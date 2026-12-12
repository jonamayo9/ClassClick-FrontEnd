import api from '@/lib/api'
import type {
  AssistantAddMessageRequest,
  AssistantAddMessageResponse,
  AssistantAdminConversationDetail,
  AssistantAdminConversationListItem,
  AssistantAdminSupportRequest,
  AssistantAuditEvent,
  AssistantCloseConversationRequest,
  AssistantConversationCounts,
  AssistantConversationDetail,
  AssistantConversationListItem,
  AssistantConversationStatus,
  AssistantCreateSupportRequest,
  AssistantExecutionContext,
  AssistantGlobalSettings,
  AssistantKnowledgeArticle,
  AssistantKnowledgeRequest,
  AssistantKnowledgeSeedResult,
  AssistantKnowledgeVersion,
  AssistantCompanySettings,
  AssistantOperationConfirmation,
  AssistantOperationPatchResponse,
  AssistantPagedResult,
  AssistantPendingOperation,
  AssistantProviderCatalog,
  AssistantProviderConfiguration,
  AssistantProviderConnectionTestResult,
  AssistantProviderCredentialStatus,
  AssistantPublicCapabilities,
  AssistantStatistics,
  AssistantSupportRequest,
  AssistantSupportRequestStatus,
  CreateAssistantConversationRequest,
  CreateAssistantConversationResponse,
  CreateAssistantProviderConfigurationRequest,
  TestAssistantProviderConnectionRequest,
  UpdateAssistantCompanySettingsRequest,
  UpdateAssistantGlobalSettingsRequest,
  UpdateAssistantProviderConfigurationRequest,
} from '@/types/assistant'

const PUBLIC_TOKEN_HEADER = 'X-Assistant-Anonymous-Token'

function companyBase(companySlug: string) {
  return `/api/assistant/company/${encodeURIComponent(companySlug)}`
}

function publicTokenConfig(anonymousToken: string) {
  return { headers: { [PUBLIC_TOKEN_HEADER]: anonymousToken } }
}

export async function getAssistantPublicCapabilities() {
  return api.get<AssistantPublicCapabilities>('/api/assistant/public/capabilities').then((r) => r.data)
}

export async function createAssistantPublicConversation(request: CreateAssistantConversationRequest = {}) {
  return api.post<CreateAssistantConversationResponse>('/api/assistant/public/conversations', {
    origin: 'WebPublic',
    ...request,
  }).then((r) => r.data)
}

export async function getAssistantPublicConversation(
  conversationId: string,
  anonymousToken: string,
  page = 1,
  pageSize = 50,
) {
  return api.get<AssistantConversationDetail>(
    `/api/assistant/public/conversations/${conversationId}`,
    { ...publicTokenConfig(anonymousToken), params: { page, pageSize } },
  ).then((r) => r.data)
}

export async function addAssistantPublicMessage(
  conversationId: string,
  anonymousToken: string,
  request: AssistantAddMessageRequest,
) {
  return api.post<AssistantAddMessageResponse>(
    `/api/assistant/public/conversations/${conversationId}/messages`,
    request,
    publicTokenConfig(anonymousToken),
  ).then((r) => r.data)
}

export async function closeAssistantPublicConversation(
  conversationId: string,
  anonymousToken: string,
  request: AssistantCloseConversationRequest = {},
) {
  return api.post<AssistantConversationDetail>(
    `/api/assistant/public/conversations/${conversationId}/close`,
    request,
    publicTokenConfig(anonymousToken),
  ).then((r) => r.data)
}

export async function getAssistantCompanyContext(companySlug: string) {
  return api.get<AssistantExecutionContext>(`${companyBase(companySlug)}/context`).then((r) => r.data)
}

export async function createAssistantCompanyConversation(companySlug: string, title?: string) {
  return api.post<CreateAssistantConversationResponse>(`${companyBase(companySlug)}/conversations`, {
    origin: 'PWA',
    title: title ?? null,
  }).then((r) => r.data)
}

export async function listAssistantCompanyConversations(
  companySlug: string,
  status?: AssistantConversationStatus,
  page = 1,
  pageSize = 20,
) {
  return api.get<AssistantPagedResult<AssistantConversationListItem>>(
    `${companyBase(companySlug)}/conversations`,
    { params: { status, page, pageSize } },
  ).then((r) => r.data)
}

export async function getAssistantCompanyConversationCounts(companySlug: string) {
  return api.get<AssistantConversationCounts>(`${companyBase(companySlug)}/conversations/counts`).then((r) => r.data)
}

export async function getAssistantCompanyConversation(
  companySlug: string,
  conversationId: string,
  page = 1,
  pageSize = 100,
) {
  return api.get<AssistantConversationDetail>(
    `${companyBase(companySlug)}/conversations/${conversationId}`,
    { params: { page, pageSize } },
  ).then((r) => r.data)
}

export async function addAssistantCompanyMessage(
  companySlug: string,
  conversationId: string,
  request: AssistantAddMessageRequest,
) {
  return api.post<AssistantAddMessageResponse>(
    `${companyBase(companySlug)}/conversations/${conversationId}/messages`,
    request,
  ).then((r) => r.data)
}

export async function resolveAssistantCompanyConversation(
  companySlug: string,
  conversationId: string,
  request: AssistantCloseConversationRequest = {},
) {
  return api.post<AssistantConversationDetail>(
    `${companyBase(companySlug)}/conversations/${conversationId}/resolve`,
    request,
  ).then((r) => r.data)
}

export async function closeAssistantCompanyConversation(
  companySlug: string,
  conversationId: string,
  request: AssistantCloseConversationRequest = {},
) {
  return api.post<AssistantConversationDetail>(
    `${companyBase(companySlug)}/conversations/${conversationId}/close`,
    request,
  ).then((r) => r.data)
}

export async function updateAssistantOperation(
  companySlug: string,
  conversationId: string,
  operationId: string,
  request: { fields: Record<string, string>; version?: number },
) {
  return api.patch<AssistantOperationPatchResponse>(
    `${companyBase(companySlug)}/conversations/${conversationId}/operations/${operationId}`,
    request,
  ).then((r) => r.data)
}

export async function confirmAssistantOperation(
  companySlug: string,
  conversationId: string,
  operationId: string,
  request: { fields: Record<string, string>; password?: string | null; confirmed: boolean; version?: number },
) {
  return api.post<AssistantOperationConfirmation>(
    `${companyBase(companySlug)}/conversations/${conversationId}/operations/${operationId}/confirm`,
    request,
  ).then((r) => r.data)
}

export async function cancelAssistantOperation(
  companySlug: string,
  conversationId: string,
  operationId: string,
) {
  return api.post<AssistantPendingOperation>(
    `${companyBase(companySlug)}/conversations/${conversationId}/operations/${operationId}/cancel`,
    {},
  ).then((r) => r.data)
}

export async function createAssistantSupportRequest(  companySlug: string,
  conversationId: string,
  request: AssistantCreateSupportRequest,
) {
  return api.post<AssistantSupportRequest>(
    `${companyBase(companySlug)}/conversations/${conversationId}/support-requests`,
    request,
  ).then((r) => r.data)
}

export async function listAssistantCompanySupportRequests(
  companySlug: string,
  status?: AssistantSupportRequestStatus,
  page = 1,
  pageSize = 20,
) {
  return api.get<AssistantPagedResult<AssistantSupportRequest>>(
    `${companyBase(companySlug)}/support-requests`,
    { params: { status, page, pageSize } },
  ).then((r) => r.data)
}

export async function getAssistantCompanySupportRequest(companySlug: string, id: string) {
  return api.get<AssistantSupportRequest>(
    `${companyBase(companySlug)}/support-requests/${id}`,
  ).then((r) => r.data)
}

export async function getAssistantSettings() {
  return api.get<AssistantGlobalSettings>('/api/assistant/admin/settings').then((r) => r.data)
}

export async function updateAssistantSettings(request: UpdateAssistantGlobalSettingsRequest) {
  return api.put<AssistantGlobalSettings>('/api/assistant/admin/settings', request).then((r) => r.data)
}

export async function listAssistantCompanySettings() {
  return api.get<AssistantCompanySettings[]>('/api/assistant/admin/companies').then((r) => r.data)
}

export async function updateAssistantCompanySettings(
  companyId: string,
  request: UpdateAssistantCompanySettingsRequest,
) {
  return api.put<AssistantCompanySettings>(
    `/api/assistant/admin/companies/${companyId}`,
    request,
  ).then((r) => r.data)
}

export async function listAssistantProviders() {
  return api.get<AssistantProviderConfiguration[]>('/api/assistant/admin/providers').then((r) => r.data)
}

export async function getAssistantProviderCatalog() {
  return api.get<AssistantProviderCatalog>('/api/assistant/admin/providers/catalog').then((r) => r.data)
}

export async function testAssistantProviderConnection(
  request: TestAssistantProviderConnectionRequest,
) {
  return api.post<AssistantProviderConnectionTestResult>(
    '/api/assistant/admin/providers/test-connection',
    request,
  ).then((r) => r.data)
}

export async function getAssistantProvider(id: string) {
  return api.get<AssistantProviderConfiguration>(`/api/assistant/admin/providers/${id}`).then((r) => r.data)
}

export async function createAssistantProvider(request: CreateAssistantProviderConfigurationRequest) {
  return api.post<AssistantProviderConfiguration>('/api/assistant/admin/providers', request).then((r) => r.data)
}

export async function updateAssistantProvider(
  id: string,
  request: UpdateAssistantProviderConfigurationRequest,
) {
  return api.put<AssistantProviderConfiguration>(`/api/assistant/admin/providers/${id}`, request).then((r) => r.data)
}

export async function setAssistantProviderEnabled(id: string, enabled: boolean) {
  return api.post<AssistantProviderConfiguration>(
    `/api/assistant/admin/providers/${id}/enabled`,
    { enabled },
  ).then((r) => r.data)
}

export async function activateAssistantProvider(id: string) {
  return api.post<AssistantProviderConfiguration>(
    `/api/assistant/admin/providers/${id}/activate`,
    {},
  ).then((r) => r.data)
}

export async function getAssistantProviderCredentialStatus(id: string) {
  return api.get<AssistantProviderCredentialStatus>(
    `/api/assistant/admin/providers/${id}/credential`,
  ).then((r) => r.data)
}

export async function saveAssistantProviderCredential(id: string, apiKey: string) {
  return api.put<AssistantProviderCredentialStatus>(
    `/api/assistant/admin/providers/${id}/credential`,
    { apiKey },
  ).then((r) => r.data)
}

export async function deleteAssistantProviderCredential(id: string) {
  return api.delete<AssistantProviderCredentialStatus>(
    `/api/assistant/admin/providers/${id}/credential`,
  ).then((r) => r.data)
}

export async function listAssistantAdminConversations(params: {
  companyId?: string
  userId?: string
  mode?: string
  vertical?: string
  origin?: string
  status?: string
  fromUtc?: string
  toUtc?: string
  search?: string
  page?: number
  pageSize?: number
} = {}) {
  return api.get<AssistantPagedResult<AssistantAdminConversationListItem>>(
    '/api/assistant/admin/conversations',
    { params },
  ).then((r) => r.data)
}

export async function getAssistantAdminConversation(id: string, page = 1, pageSize = 100) {
  return api.get<AssistantAdminConversationDetail>(
    `/api/assistant/admin/conversations/${id}`,
    { params: { page, pageSize } },
  ).then((r) => r.data)
}

export async function listAssistantAdminSupportRequests(params: {
  companyId?: string
  userId?: string
  status?: string
  fromUtc?: string
  toUtc?: string
  page?: number
  pageSize?: number
} = {}) {
  return api.get<AssistantPagedResult<AssistantAdminSupportRequest>>(
    '/api/assistant/admin/support-requests',
    { params },
  ).then((r) => r.data)
}

export async function getAssistantAdminSupportRequest(id: string) {
  return api.get<AssistantAdminSupportRequest>(`/api/assistant/admin/support-requests/${id}`).then((r) => r.data)
}

export async function listAssistantKnowledge(params: {
  category?: string
  domain?: string
  status?: string
  search?: string
  vertical?: string
  audience?: string
  isActive?: boolean
  page?: number
  pageSize?: number
} = {}) {
  return api.get<AssistantPagedResult<AssistantKnowledgeArticle>>(
    '/api/assistant/admin/knowledge',
    { params },
  ).then((r) => r.data)
}

export async function getAssistantKnowledge(id: string) {
  return api.get<AssistantKnowledgeArticle>(`/api/assistant/admin/knowledge/${id}`).then((r) => r.data)
}

export async function getAssistantKnowledgeHistory(id: string) {
  return api.get<AssistantKnowledgeVersion[]>(`/api/assistant/admin/knowledge/${id}/history`).then((r) => r.data)
}

export async function createAssistantKnowledge(request: AssistantKnowledgeRequest) {
  return api.post<AssistantKnowledgeArticle>('/api/assistant/admin/knowledge', request).then((r) => r.data)
}

export async function updateAssistantKnowledge(id: string, request: AssistantKnowledgeRequest) {
  return api.put<AssistantKnowledgeArticle>(`/api/assistant/admin/knowledge/${id}`, request).then((r) => r.data)
}

export async function setAssistantKnowledgeActive(id: string, active: boolean) {
  return api.post<AssistantKnowledgeArticle>(
    `/api/assistant/admin/knowledge/${id}/active`,
    undefined,
    { params: { active } },
  ).then((r) => r.data)
}

export async function importAssistantKnowledgeSeed(request: {
  verticalFilter?: string | null
  confirm: boolean
  publishDrafts?: boolean
  archiveMissing?: boolean
}) {
  return api.post<AssistantKnowledgeSeedResult>(
    '/api/assistant/admin/knowledge/seed',
    request,
  ).then((r) => r.data)
}

export async function getAssistantStatistics(fromUtc?: string, toUtc?: string) {
  return api.get<AssistantStatistics>('/api/assistant/admin/statistics', {
    params: { fromUtc, toUtc },
  }).then((r) => r.data)
}

export async function listAssistantAudit(params: {
  eventType?: string
  companyId?: string
  userId?: string
  conversationId?: string
  fromUtc?: string
  toUtc?: string
  page?: number
  pageSize?: number
} = {}) {
  return api.get<AssistantPagedResult<AssistantAuditEvent>>(
    '/api/assistant/admin/audit',
    { params },
  ).then((r) => r.data)
}
