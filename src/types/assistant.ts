export type AssistantMode = 'Anonymous' | 'Student' | 'Admin'

export type AssistantConversationStatus = 'Active' | 'PendingSupport' | 'Resolved' | 'Closed'

export type AssistantConversationOrigin = 'WebPublic' | 'PWA' | 'Mobile'

export type AssistantMessageSenderType = 'User' | 'Assistant' | 'System' | 'Support'

export type AssistantMessageStatus = 'Stored' | 'Processed' | 'Failed'

export type AssistantSupportRequestStatus = 'Open' | 'InProgress' | 'Resolved' | 'Closed'

export type AssistantKnowledgeAudience = 'Public' | 'Student' | 'Admin'

export type AssistantAuditEventType =
  | 'ConversationCreated'
  | 'UserMessageProcessed'
  | 'AssistantMessageCreated'
  | 'ConversationResolved'
  | 'ConversationClosed'
  | 'SupportRequestCreated'
  | 'SupportRequestUpdated'
  | 'GlobalSettingsUpdated'
  | 'ProviderConfigurationUpdated'
  | 'ProviderEnabledChanged'
  | 'ProviderSelected'
  | 'AdminAccess'
  | 'ProcessingError'
  | 'SecurityViolation'
  | 'ToolExecuted'
  | 'KnowledgeArticleChanged'
  | 'ProviderConnectionTested'
  | 'ProviderCredentialUpdated'
  | 'ProviderCredentialDeleted'

export type CompanyVertical = 'Deportiva' | 'Educativa' | 'Fitness' | 'Natatorios'

export interface AssistantPagedResult<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

export interface AssistantPublicCapabilities {
  mode: AssistantMode
  chatbotEnabled: boolean
  landingEnabled: boolean
  studentsEnabled: boolean
  adminsEnabled: boolean
  canExplainClassClick: boolean
  canHelpWithLogin: boolean
  requiresAuthenticationForInstitutionData: boolean
  teacherSupported: boolean
  supportedModes: AssistantMode[]
  supportedVerticals: string[]
}

export interface AssistantQueryScope {
  id: string
  displayName: string
  readOnly: boolean
  requiredModule: string | null
  requiredPermissions: string[]
}

export interface AssistantExecutionContext {
  mode: AssistantMode
  companySlug: string
  companyName: string
  vertical: string
  role: string
  enabledModules: string[]
  effectivePermissions: string[]
  allowedReadOnlyScopes: AssistantQueryScope[]
  teacherSupported: boolean
}

export interface CreateAssistantConversationRequest {
  origin?: AssistantConversationOrigin
  title?: string | null
  verticalHint?: string | null
}

export interface CreateAssistantConversationResponse {
  id: string
  title: string
  status: AssistantConversationStatus
  mode: AssistantMode
  origin: AssistantConversationOrigin
  createdAtUtc: string
  lastActivityAtUtc: string
  canSendMessages: boolean
  anonymousToken?: string | null
  anonymousTokenExpiresAtUtc?: string | null
}

export interface AssistantConversationListItem {
  id: string
  title: string
  status: AssistantConversationStatus
  mode: AssistantMode
  origin: AssistantConversationOrigin
  createdAtUtc: string
  lastActivityAtUtc: string
  closedAtUtc?: string | null
  messageCount: number
  lastMessagePreview?: string | null
  canSendMessages: boolean
  supportRequestId?: string | null
  supportRequestStatus?: AssistantSupportRequestStatus | null
  supportRequestPublicCaseId?: string | null
}

export interface AssistantMessage {
  id: string
  senderType: AssistantMessageSenderType
  content: string
  status: AssistantMessageStatus
  createdAtUtc: string
  replyToMessageId?: string | null
  providerId?: string | null
  modelId?: string | null
  inputTokens?: number | null
  outputTokens?: number | null
  totalTokens?: number | null
  estimatedCost?: number | null
  currency?: string | null
}

export interface AssistantConversationDetail {
  id: string
  title: string
  status: AssistantConversationStatus
  mode: AssistantMode
  origin: AssistantConversationOrigin
  createdAtUtc: string
  lastActivityAtUtc: string
  closedAtUtc?: string | null
  closeReason?: string | null
  supportRequestId?: string | null
  supportRequestStatus?: AssistantSupportRequestStatus | null
  supportRequestPublicCaseId?: string | null
  canSendMessages: boolean
  canClose: boolean
  canCreateSupportRequest: boolean
  messages: AssistantPagedResult<AssistantMessage>
  pendingOperation?: AssistantPendingOperation | null
}

export interface AssistantAddMessageRequest {
  content: string
  clientRequestId: string
  moduleKey?: string
  routePath?: string
}

export interface AssistantSuggestedAction {
  key: string
  label: string
}

export interface AssistantAddMessageResponse {
  conversationId: string
  status: AssistantConversationStatus
  supportRequestId?: string | null
  requiresSupportConfirmation: boolean
  hadRecoverableError: boolean
  userMessage: AssistantMessage
  assistantMessage: AssistantMessage
  suggestedActions: AssistantSuggestedAction[]
  pendingOperation?: AssistantPendingOperation | null
}

export interface AssistantOperationField {
  key: string
  label: string
  type: 'text' | 'email' | 'password' | 'select' | string
  required: boolean
  secure: boolean
  value?: string | null
  hint?: string | null
  options?: string[] | null
}

export interface AssistantPendingOperation {
  id: string
  tool: string
  title: string
  status: 'collecting' | 'review' | 'confirmed' | 'cancelled' | 'expired' | string
  version: number
  expiresAtUtc: string
  requiresPassword: boolean
  canExecute?: boolean
  fields: AssistantOperationField[]
  message?: string | null
}

export interface AssistantOperationPatchResponse {
  operation: AssistantPendingOperation
  errors: Record<string, string>
}

export interface AssistantOperationConfirmation {
  success: boolean
  message: string
  errorCode?: string | null
  studentId?: string | null
  memberNumber?: string | null
  operationId: string
  auditId: string
}

export interface AssistantConversationCounts {
  active: number
  pendingSupport: number
  resolved: number
  closed: number
  total: number
}

export interface AssistantCloseConversationRequest {
  reason?: string | null
}

export interface AssistantCreateSupportRequest {
  category: string
  summary: string
  description?: string | null
  confirmed: boolean
}

export interface AssistantSupportRequest {
  id: string
  publicCaseId: string
  conversationId: string
  status: AssistantSupportRequestStatus
  category: string
  summary: string
  description?: string | null
  createdAtUtc: string
  resolvedAtUtc?: string | null
  lastUpdatedAtUtc: string
}

export interface AssistantAdminConversationListItem extends AssistantConversationListItem {
  userId?: string | null
  userFullName?: string | null
  userEmail?: string | null
  companyId?: string | null
  companyName?: string | null
  companySlug?: string | null
  vertical?: string | null
  closeReason?: string | null
}

export interface AssistantAdminConversationDetail {
  conversation: AssistantAdminConversationListItem
  messages: AssistantPagedResult<AssistantMessage>
}

export interface AssistantAdminSupportRequest extends AssistantSupportRequest {
  userId?: string | null
  userFullName?: string | null
  userEmail?: string | null
  companyId?: string | null
  companyName?: string | null
}

export interface AssistantGlobalSettings {
  chatbotEnabled: boolean
  aiEnabled: boolean
  landingEnabled: boolean
  studentsEnabled: boolean
  adminsEnabled: boolean
  activeProviderId?: string | null
  activeModelId?: string | null
  timeoutSeconds: number
  maxTokens: number
  userDailyMessageLimit: number
  companyDailyMessageLimit: number
  monthlyBudget?: number | null
  currency: string
  supportEmail?: string | null
  historyRetentionDays: number
  updatedAtUtc?: string | null
  updatedByUserId?: string | null
}

export interface UpdateAssistantGlobalSettingsRequest {
  chatbotEnabled: boolean
  aiEnabled: boolean
  landingEnabled: boolean
  studentsEnabled: boolean
  adminsEnabled: boolean
  timeoutSeconds: number
  maxTokens: number
  userDailyMessageLimit: number
  companyDailyMessageLimit: number
  monthlyBudget?: number | null
  currency: string
  supportEmail?: string | null
  historyRetentionDays: number
}

export interface AssistantProviderConfiguration {
  id: string
  providerId: string
  modelId: string
  isEnabled: boolean
  isDefault: boolean
  timeoutSeconds: number
  parametersJson?: string | null
  inputCostPer1KTokens?: number | null
  outputCostPer1KTokens?: number | null
  currency: string
  hasCredentialReference: boolean
  hasCredential: boolean
  createdAtUtc: string
  updatedAtUtc: string
  updatedByUserId?: string | null
}

export interface CreateAssistantProviderConfigurationRequest {
  providerId: string
  modelId: string
  isEnabled: boolean
  timeoutSeconds: number
  parametersJson?: string | null
  inputCostPer1KTokens?: number | null
  outputCostPer1KTokens?: number | null
  currency: string
  credentialReference?: string | null
}

export interface UpdateAssistantProviderConfigurationRequest {
  modelId: string
  isEnabled: boolean
  timeoutSeconds: number
  parametersJson?: string | null
  inputCostPer1KTokens?: number | null
  outputCostPer1KTokens?: number | null
  currency: string
  credentialReference?: string | null
  clearCredentialReference: boolean
}

export interface AssistantProviderCatalog {
  version: string
  providers: AssistantProviderCatalogItem[]
}

export interface AssistantProviderCatalogItem {
  providerId: string
  displayName: string
  description: string
  models: AssistantModelCatalogItem[]
}

export interface AssistantModelCatalogItem {
  modelId: string
  displayName: string
  description: string
  recommended: boolean
  defaultTimeoutSeconds: number
}

export interface TestAssistantProviderConnectionRequest {
  providerConfigurationId?: string | null
  providerId?: string | null
  modelId?: string | null
  credentialReference?: string | null
}

export interface AssistantProviderConnectionTestResult {
  success: boolean
  code?: string | null
  message: string
  latencyMs?: number | null
  providerDisplayName?: string | null
  modelDisplayName?: string | null
}

export interface SaveAssistantProviderCredentialRequest {
  apiKey: string
}

export interface AssistantProviderCredentialStatus {
  providerId: string
  hasCredential: boolean
}

export interface AssistantKnowledgeArticle {
  id: string
  category: string
  domain: string
  featureKey: string
  actionType: string
  vertical?: string | null
  audience: AssistantKnowledgeAudience
  title: string
  question: string
  answer: string
  routePath?: string | null
  requiredModulesJson?: string | null
  requiredPermissionsJson?: string | null
  keywords?: string | null
  sourceFilesJson?: string | null
  status: string
  publishedAtUtc?: string | null
  isActive: boolean
  priority: number
  version: number
  createdAtUtc: string
  updatedAtUtc: string
  updatedByUserId?: string | null
}

export interface AssistantKnowledgeRequest {
  category: string
  domain: string
  featureKey: string
  actionType: string
  vertical?: CompanyVertical | null
  audience: AssistantKnowledgeAudience
  title: string
  question: string
  answer: string
  routePath?: string | null
  requiredModulesJson?: string | null
  requiredPermissionsJson?: string | null
  keywords?: string | null
  sourceFilesJson?: string | null
  status: string
  publishedAtUtc?: string | null
  isActive: boolean
  priority: number
}

export interface AssistantKnowledgeVersion {
  id: string
  articleId: string
  versionNumber: number
  category: string
  domain: string
  featureKey: string
  actionType: string
  vertical?: string | null
  audience: AssistantKnowledgeAudience
  title: string
  question: string
  answer: string
  routePath?: string | null
  requiredModulesJson?: string | null
  requiredPermissionsJson?: string | null
  keywords?: string | null
  sourceFilesJson?: string | null
  status: string
  publishedAtUtc?: string | null
  isActive: boolean
  priority: number
  createdAtUtc: string
  createdByUserId?: string | null
}

export interface AssistantKnowledgeSeedResult {
  dryRun: boolean
  total: number
  verified: number
  drafts: number
  created: number
  updated: number
  unchanged: number
  archived: number
  published: number
}

export interface AssistantStatistics {
  fromUtc: string
  toUtc: string
  totalConversations: number
  activeConversations: number
  pendingSupportConversations: number
  resolvedConversations: number
  closedConversations: number
  totalMessages: number
  userMessages: number
  assistantMessages: number
  supportRequestsOpen: number
  supportRequestsInProgress: number
  supportRequestsResolved: number
  supportRequestsClosed: number
  totalTokens: number
  estimatedCost: number
  currency: string
  aiRequests: number
  knowledgeDirectAnswers: number
  fallbacks: number
  providerErrors: number
  operationsConfirmed: number
  averageLatencyMs: number
  usageBySource: AssistantUsageBreakdown[]
  usageByProvider: AssistantUsageBreakdown[]
}

export interface AssistantUsageBreakdown {
  key: string
  requests: number
  tokens: number
  cost: number
}

export interface AssistantCompanySettings {
  companyId: string
  companyName: string
  companySlug: string
  isAiEnabled?: boolean | null
  monthlyBudget?: number | null
  currency?: string | null
  userDailyMessageLimit?: number | null
  companyDailyMessageLimit?: number | null
  enabledTools: Record<string, boolean>
  alertThresholdPercent?: number | null
  lastAlertSentAtUtc?: string | null
  updatedAtUtc?: string | null
  version: number
}

export interface UpdateAssistantCompanySettingsRequest {
  isAiEnabled?: boolean | null
  monthlyBudget?: number | null
  currency?: string | null
  userDailyMessageLimit?: number | null
  companyDailyMessageLimit?: number | null
  enabledTools?: Record<string, boolean> | null
  alertThresholdPercent?: number | null
}

export interface AssistantAuditEvent {
  id: string
  eventType: AssistantAuditEventType
  conversationId?: string | null
  companyId?: string | null
  companyName?: string | null
  userId?: string | null
  actorUserId?: string | null
  metadataJson?: string | null
  createdAtUtc: string
}
