import { useCallback, useEffect, useRef, useState } from 'react'
import {
  addAssistantCompanyMessage,
  addAssistantPublicMessage,
  cancelAssistantOperation,
  closeAssistantCompanyConversation,
  closeAssistantPublicConversation,
  confirmAssistantOperation,
  createAssistantCompanyConversation,
  createAssistantPublicConversation,
  createAssistantSupportRequest,
  getAssistantCompanyConversation,
  getAssistantPublicConversation,
  resolveAssistantCompanyConversation,
  updateAssistantOperation,
} from './assistant-api'
import { getApiError } from '@/lib/api'
import type {
  AssistantConversationDetail,
  AssistantConversationStatus,
  AssistantCreateSupportRequest,
  AssistantMessage,
  AssistantPendingOperation,
  AssistantSupportRequest,
  AssistantSuggestedAction,
} from '@/types/assistant'

const PUBLIC_SESSION_STORAGE_KEY = 'classclick.assistant.public.session.v1'

interface PersistedPublicSession {
  conversationId: string
  anonymousToken: string
}

function readPersistedPublicSession(): PersistedPublicSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(PUBLIC_SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PersistedPublicSession> | null
    if (!parsed || typeof parsed.conversationId !== 'string' || typeof parsed.anonymousToken !== 'string') {
      return null
    }
    return { conversationId: parsed.conversationId, anonymousToken: parsed.anonymousToken }
  } catch {
    return null
  }
}

function savePersistedPublicSession(session: PersistedPublicSession) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(PUBLIC_SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // La conversación sigue funcionando en memoria.
  }
}

function clearPersistedPublicSession() {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(PUBLIC_SESSION_STORAGE_KEY)
  } catch {
    // Sin sessionStorage no hay nada que limpiar.
  }
}

function apiStatus(error: unknown) {
  return (error as { response?: { status?: number } } | null)?.response?.status
}

type AssistantChatMode = 'public' | 'company'

interface UseAssistantConversationOptions {
  mode: AssistantChatMode
  companySlug?: string | null
  initialConversationId?: string | null
  resetKey?: string
  moduleKey?: string | null
  routePath?: string | null
  verticalHint?: string | null
  onConversationCreated?: (conversationId: string) => void
}

export interface AssistantConversationController {
  conversationId: string | null
  detail: AssistantConversationDetail | null
  messages: AssistantMessage[]
  status: AssistantConversationStatus | null
  supportRequest: AssistantSupportRequest | null
  pendingOperation: AssistantPendingOperation | null
  suggestedActions: AssistantSuggestedAction[]
  requiresSupportConfirmation: boolean
  canSendMessages: boolean
  isLoading: boolean
  isSending: boolean
  isCreatingSupportRequest: boolean
  error: string | null
  sendMessage: (content: string) => Promise<boolean>
  updateOperation: (fields: Record<string, string>) => Promise<Record<string, string>>
  confirmOperation: (fields: Record<string, string>, password?: string) => Promise<boolean>
  cancelOperation: () => Promise<void>
  createSupportCase: (payload: Omit<AssistantCreateSupportRequest, 'confirmed'>) => Promise<boolean>
  resolveConversation: () => Promise<void>
  closeConversation: () => Promise<void>
  resetConversation: () => void
  clearError: () => void
}

function newClientRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function sortMessages(messages: AssistantMessage[]) {
  return [...messages].sort((a, b) => new Date(a.createdAtUtc).getTime() - new Date(b.createdAtUtc).getTime())
}

export function useAssistantConversation({
  mode,
  companySlug,
  initialConversationId,
  resetKey,
  moduleKey,
  routePath,
  verticalHint,
  onConversationCreated,
}: UseAssistantConversationOptions): AssistantConversationController {
  const [conversationId, setConversationId] = useState<string | null>(initialConversationId ?? null)
  const [anonymousToken, setAnonymousToken] = useState<string | null>(null)
  const [detail, setDetail] = useState<AssistantConversationDetail | null>(null)
  const [messages, setMessages] = useState<AssistantMessage[]>([])
  const [status, setStatus] = useState<AssistantConversationStatus | null>(null)
  const [supportRequest, setSupportRequest] = useState<AssistantSupportRequest | null>(null)
  const [pendingOperation, setPendingOperation] = useState<AssistantPendingOperation | null>(null)
  const [suggestedActions, setSuggestedActions] = useState<AssistantSuggestedAction[]>([])
  const [requiresSupportConfirmation, setRequiresSupportConfirmation] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isCreatingSupportRequest, setIsCreatingSupportRequest] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const conversationIdRef = useRef<string | null>(initialConversationId ?? null)
  const tokenRef = useRef<string | null>(null)
  const contextKeyRef = useRef<string | null>(null)
  const requestGenerationRef = useRef(0)
  const hydratedPublicSessionRef = useRef(false)

  const contextKey = `${mode}:${companySlug ?? ''}:${resetKey ?? ''}`

  useEffect(() => {
    conversationIdRef.current = conversationId
  }, [conversationId])

  useEffect(() => {
    tokenRef.current = anonymousToken
  }, [anonymousToken])

  const clearChatState = useCallback(() => {
    setDetail(null)
    setMessages([])
    setStatus(null)
    setSupportRequest(null)
    setPendingOperation(null)
    setSuggestedActions([])
    setRequiresSupportConfirmation(false)
    setError(null)
    setAnonymousToken(null)
    tokenRef.current = null
    setConversationId(null)
    conversationIdRef.current = null
  }, [])

  const loadConversation = useCallback(async (id: string) => {
    if (mode === 'company' && !companySlug) return
    const currentToken = tokenRef.current
    if (mode === 'public' && !currentToken) return

    const generation = ++requestGenerationRef.current
    setIsLoading(true)
    setError(null)
    try {
      const data = mode === 'public'
        ? await getAssistantPublicConversation(id, currentToken ?? '')
        : await getAssistantCompanyConversation(companySlug!, id)
      if (generation !== requestGenerationRef.current) return
      setConversationId(data.id)
      conversationIdRef.current = data.id
      setDetail(data)
      setMessages(sortMessages(data.messages.items))
      setStatus(data.status)
      setSupportRequest(
        data.supportRequestId && data.supportRequestPublicCaseId
          ? {
              id: data.supportRequestId,
              publicCaseId: data.supportRequestPublicCaseId,
              conversationId: data.id,
              status: data.supportRequestStatus ?? 'Open',
              category: '',
              summary: '',
              createdAtUtc: data.createdAtUtc,
              lastUpdatedAtUtc: data.lastActivityAtUtc,
            }
          : null,
      )
      setPendingOperation(data.pendingOperation ?? null)
    } catch (err) {
      if (generation !== requestGenerationRef.current) return
      const status = apiStatus(err)
      if (mode === 'public' && (status === 401 || status === 404 || status === 410)) {
        clearPersistedPublicSession()
        clearChatState()
        return
      }
      setError(getApiError(err))
    } finally {
      if (generation === requestGenerationRef.current) setIsLoading(false)
    }
  }, [clearChatState, companySlug, mode])

  useEffect(() => {
    const contextChanged = contextKeyRef.current !== contextKey
    const requestedId = initialConversationId ?? null
    const sameConversation = !!requestedId && requestedId === conversationIdRef.current

    if (!contextChanged && sameConversation) return
    if (!contextChanged && !requestedId) return

    contextKeyRef.current = contextKey
    requestGenerationRef.current++

    if (contextChanged || (!requestedId && conversationIdRef.current)) {
      clearChatState()
    }

    if (!requestedId) return

    setConversationId(requestedId)
    conversationIdRef.current = requestedId

    if (!sameConversation) {
      setStatus(null)
      setMessages([])
      setDetail(null)
      setSupportRequest(null)
      setSuggestedActions([])
      setRequiresSupportConfirmation(false)
      setError(null)
    }

    if (mode === 'company' || tokenRef.current) {
      void loadConversation(requestedId)
    }
  }, [clearChatState, contextKey, initialConversationId, loadConversation, mode])

  useEffect(() => {
    if (hydratedPublicSessionRef.current) return
    hydratedPublicSessionRef.current = true

    if (mode !== 'public' || initialConversationId) return
    const stored = readPersistedPublicSession()
    if (!stored) return

    tokenRef.current = stored.anonymousToken
    setAnonymousToken(stored.anonymousToken)
    conversationIdRef.current = stored.conversationId
    setConversationId(stored.conversationId)
    setStatus(null)
    void loadConversation(stored.conversationId)
  }, [initialConversationId, loadConversation, mode])

  const sendMessage = useCallback(async (content: string) => {
    const trimmed = content.trim()
    if (!trimmed || isSending) return false
    if (mode === 'company' && !companySlug) {
      setError('No hay una institución activa para consultar.')
      return false
    }

    setIsSending(true)
    setError(null)

    let currentConversationId = conversationIdRef.current
    const clientRequestId = newClientRequestId()
    const temporaryId = `pending-${clientRequestId}`
    const pendingMessage: AssistantMessage = {
      id: temporaryId,
      senderType: 'User',
      content: trimmed,
      status: 'Stored',
      createdAtUtc: new Date().toISOString(),
    }

    try {
      if (!currentConversationId) {
        const created = mode === 'public'
          ? await createAssistantPublicConversation({ verticalHint: verticalHint ?? null })
          : await createAssistantCompanyConversation(companySlug!)
        currentConversationId = created.id
        setConversationId(created.id)
        conversationIdRef.current = created.id
        setStatus(created.status)
        if (mode === 'public' && created.anonymousToken) {
          setAnonymousToken(created.anonymousToken)
          tokenRef.current = created.anonymousToken
          savePersistedPublicSession({
            conversationId: created.id,
            anonymousToken: created.anonymousToken,
          })
        }
        onConversationCreated?.(created.id)
      }

      setMessages((previous) => [...previous, pendingMessage])

      const response = mode === 'public'
        ? await addAssistantPublicMessage(currentConversationId, tokenRef.current ?? '', {
            content: trimmed,
            clientRequestId,
            moduleKey: moduleKey ?? undefined,
            routePath: routePath ?? undefined,
          })
        : await addAssistantCompanyMessage(companySlug!, currentConversationId, {
            content: trimmed,
            clientRequestId,
            moduleKey: moduleKey ?? undefined,
            routePath: routePath ?? undefined,
          })

      setMessages((previous) => sortMessages([
        ...previous.filter((message) => message.id !== temporaryId),
        response.userMessage,
        response.assistantMessage,
      ]))
      setStatus(response.status)
      setSuggestedActions(response.suggestedActions ?? [])
      setRequiresSupportConfirmation(response.requiresSupportConfirmation)
      setPendingOperation(response.pendingOperation ?? null)
      if (response.supportRequestId) {
        setSupportRequest((previous) => previous ?? {
          id: response.supportRequestId!,
          publicCaseId: '',
          conversationId: currentConversationId!,
          status: 'Open',
          category: '',
          summary: '',
          createdAtUtc: new Date().toISOString(),
          lastUpdatedAtUtc: new Date().toISOString(),
        })
      }
      return true
    } catch (err) {
      setMessages((previous) => previous.filter((message) => message.id !== temporaryId))
      setError(getApiError(err))
      return false
    } finally {
      setIsSending(false)
    }
  }, [companySlug, isSending, mode, moduleKey, onConversationCreated, routePath, verticalHint])

  const updateOperation = useCallback(async (fields: Record<string, string>) => {
    if (mode !== 'company' || !companySlug || !conversationIdRef.current || !pendingOperation) {
      return {}
    }

    try {
      const result = await updateAssistantOperation(
        companySlug,
        conversationIdRef.current,
        pendingOperation.id,
        { fields, version: pendingOperation.version },
      )
      setPendingOperation(result.operation)
      return result.errors ?? {}
    } catch (err) {
      setError(getApiError(err))
      return {}
    }
  }, [companySlug, mode, pendingOperation])

  const confirmOperation = useCallback(async (
    fields: Record<string, string>,
    password?: string,
  ) => {
    if (mode !== 'company' || !companySlug || !conversationIdRef.current || !pendingOperation) {
      return false
    }

    setIsSending(true)
    setError(null)

    try {
      const result = await confirmAssistantOperation(
        companySlug,
        conversationIdRef.current,
        pendingOperation.id,
        {
          fields,
          password: password ?? null,
          confirmed: true,
          version: pendingOperation.version,
        },
      )

      if (!result.success) {
        setError(result.message)
        return false
      }

      setPendingOperation(null)
      const message: AssistantMessage = {
        id: `operation-${result.operationId}`,
        senderType: 'Assistant',
        content: result.message,
        status: 'Processed',
        createdAtUtc: new Date().toISOString(),
      }
      setMessages((previous) => sortMessages([...previous, message]))
      return true
    } catch (err) {
      setError(getApiError(err))
      return false
    } finally {
      setIsSending(false)
    }
  }, [companySlug, mode, pendingOperation])

  const cancelOperation = useCallback(async () => {
    if (mode !== 'company' || !companySlug || !conversationIdRef.current || !pendingOperation) {
      return
    }

    try {
      await cancelAssistantOperation(
        companySlug,
        conversationIdRef.current,
        pendingOperation.id,
      )
      setPendingOperation(null)
      const message: AssistantMessage = {
        id: `operation-cancel-${pendingOperation.id}`,
        senderType: 'Assistant',
        content: 'Cancelé el borrador. No se ejecutó nada.',
        status: 'Processed',
        createdAtUtc: new Date().toISOString(),
      }
      setMessages((previous) => sortMessages([...previous, message]))
    } catch (err) {
      setError(getApiError(err))
    }
  }, [companySlug, mode, pendingOperation])

  const createSupportCase = useCallback(async (
    payload: Omit<AssistantCreateSupportRequest, 'confirmed'>,
  ) => {
    if (!conversationIdRef.current) {
      setError('Primero enviá un mensaje para crear la conversación.')
      return false
    }
    if (mode !== 'company' || !companySlug) {
      setError('Las solicitudes de soporte requieren una sesión con institución.')
      return false
    }

    setIsCreatingSupportRequest(true)
    setError(null)
    try {
      const created = await createAssistantSupportRequest(companySlug, conversationIdRef.current, {
        ...payload,
        confirmed: true,
      })
      setSupportRequest(created)
      setRequiresSupportConfirmation(false)
      setStatus('PendingSupport')
      setDetail((previous) => previous ? {
        ...previous,
        status: 'PendingSupport',
        canSendMessages: false,
        canCreateSupportRequest: false,
        supportRequestId: created.id,
        supportRequestStatus: created.status,
        supportRequestPublicCaseId: created.publicCaseId,
      } : previous)
      return true
    } catch (err) {
      setError(getApiError(err))
      return false
    } finally {
      setIsCreatingSupportRequest(false)
    }
  }, [companySlug, mode])

  const resolveConversation = useCallback(async () => {
    if (!conversationIdRef.current || mode !== 'company' || !companySlug) return
    setIsLoading(true)
    setError(null)
    try {
      const data = await resolveAssistantCompanyConversation(companySlug, conversationIdRef.current)
      setDetail(data)
      setMessages(sortMessages(data.messages.items))
      setStatus(data.status)
      setRequiresSupportConfirmation(false)
      setSuggestedActions([])
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setIsLoading(false)
    }
  }, [companySlug, mode])

  const closeConversation = useCallback(async () => {
    if (!conversationIdRef.current) return
    if (mode === 'company' && !companySlug) return
    if (mode === 'public' && !tokenRef.current) return

    setIsLoading(true)
    setError(null)
    try {
      const data = mode === 'public'
        ? await closeAssistantPublicConversation(conversationIdRef.current, tokenRef.current ?? '')
        : await closeAssistantCompanyConversation(companySlug!, conversationIdRef.current)
      setDetail(data)
      setMessages(sortMessages(data.messages.items))
      setStatus(data.status)
      setRequiresSupportConfirmation(false)
      setSuggestedActions([])
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setIsLoading(false)
    }
  }, [companySlug, mode])

  const resetConversation = useCallback(() => {
    requestGenerationRef.current++
    if (mode === 'public') clearPersistedPublicSession()
    clearChatState()
  }, [clearChatState, mode])

  const clearError = useCallback(() => setError(null), [])

  const canSendMessages = !isLoading && (status === null || (status === 'Active' && (detail?.canSendMessages ?? true)))

  return {
    conversationId,
    detail,
    messages,
    status,
    supportRequest,
    pendingOperation,
    suggestedActions,
    requiresSupportConfirmation,
    canSendMessages,
    isLoading,
    isSending,
    isCreatingSupportRequest,
    error,
    sendMessage,
    updateOperation,
    confirmOperation,
    cancelOperation,
    createSupportCase,
    resolveConversation,
    closeConversation,
    resetConversation,
    clearError,
  }
}
