import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  CircleHelp,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutGrid,
  LifeBuoy,
  Loader2,
  Minus,
  Receipt,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import { ClickMascot } from './click-mascot'
import { PendingOperationForm } from './pending-operation-form'
import { SupportRequestForm } from './support-request-form'
import { whatsappLink } from '@/content/site'
import type { AssistantConversationController } from '../use-assistant-conversation'
import type { AssistantMessage } from '@/types/assistant'
import {
  CONVERSATION_STATUS_LABEL,
  SUPPORT_STATUS_LABEL,
  SUPPORT_STATUS_VARIANT,
  formatAssistantTime,
} from '../assistant-labels'
import { cn } from '@/lib/utils'
import type { ClickyScreenKey } from '../clicky-screen'

const DemoRequestForm = lazy(() =>
  import('@/components/landing/site/demo-request-form').then((module) => ({
    default: module.DemoRequestForm,
  })),
)

type ChatAudience = 'public' | 'student' | 'admin' | 'instructor'
export type ClickyVerticalHint = 'deportiva' | 'educativa' | 'fitness' | 'natatorios'

interface QuickAction {
  label: string
  prompt: string
  icon: LucideIcon
  action?: 'demo'
  verticalPrompt?: (vertical: string) => string
}

const VERTICAL_LABEL: Record<ClickyVerticalHint, string> = {
  deportiva: 'Deportiva',
  educativa: 'Educativa',
  fitness: 'Fitness',
  natatorios: 'Natatorios',
}

const PUBLIC_COMMERCIAL_ACTIONS: QuickAction[] = [
  {
    label: '¿Qué es ClassClick?',
    prompt: '¿Qué es ClassClick?',
    icon: CircleHelp,
    verticalPrompt: (vertical) => `¿Qué es ClassClick ${vertical}?`,
  },
  {
    label: 'Ver soluciones',
    prompt: '¿Qué soluciones ofrece ClassClick?',
    icon: LayoutGrid,
    verticalPrompt: (vertical) => `¿Qué soluciones ofrece ClassClick para ${vertical}?`,
  },
  {
    label: 'Consultar precios',
    prompt: '¿Cuánto cuesta ClassClick?',
    icon: Wallet,
    verticalPrompt: (vertical) => `¿Cuánto cuesta ClassClick para ${vertical}?`,
  },
  { label: 'Solicitar demo', prompt: '', icon: CalendarCheck, action: 'demo' },
  {
    label: 'Quiero contratar',
    prompt: 'Quiero contratar',
    icon: CheckCircle2,
    verticalPrompt: (vertical) => `Quiero contratar para ${vertical}`,
  },
]

function publicQuickActions(verticalHint?: ClickyVerticalHint): QuickAction[] {
  if (!verticalHint) return PUBLIC_COMMERCIAL_ACTIONS
  const vertical = VERTICAL_LABEL[verticalHint]
  return PUBLIC_COMMERCIAL_ACTIONS.map((action) => ({
    ...action,
    prompt: action.verticalPrompt ? action.verticalPrompt(vertical) : action.prompt,
  }))
}

const STUDENT_QUICK_ACTIONS: QuickAction[] = [
  { label: 'Mis cuotas', prompt: '¿Cómo están mis cuotas?', icon: Wallet },
  { label: 'Mis pagos', prompt: 'Quiero consultar mis pagos.', icon: CreditCard },
  { label: 'Mis cursos', prompt: '¿Cuáles son mis cursos?', icon: GraduationCap },
  { label: 'Mi asistencia', prompt: 'Quiero consultar mi asistencia.', icon: CalendarCheck },
  { label: 'Mis documentos', prompt: '¿Qué documentos tengo disponibles?', icon: FileText },
]

const ADMIN_QUICK_ACTIONS: QuickAction[] = [
  { label: 'Resumen de alumnos', prompt: 'Dame un resumen de los alumnos.', icon: Users },
  { label: 'Cobranzas', prompt: 'Quiero consultar las cobranzas.', icon: Receipt },
  { label: 'Documentos pendientes', prompt: '¿Qué documentos están pendientes?', icon: FileText },
  { label: 'Asistencias', prompt: 'Quiero consultar las asistencias.', icon: CalendarCheck },
]

const NATATORIOS_ADMIN_QUICK_ACTIONS: QuickAction[] = [
  { label: 'Alta de socio', prompt: '¿Cómo doy de alta un socio en Natatorios?', icon: Users },
  { label: 'Cuotas y pagos', prompt: '¿Cómo genero y cobro una cuota en Natatorios?', icon: Receipt },
  { label: 'Control de acceso', prompt: '¿Cómo registro un ingreso manual en Natatorios?', icon: ShieldCheck },
  { label: 'Clase de prueba', prompt: '¿Cómo configuro una clase de prueba en Natatorios?', icon: CalendarCheck },
]

const NATATORIOS_STUDENT_QUICK_ACTIONS: QuickAction[] = [
  { label: 'Mis cuotas', prompt: '¿Cómo consulto mis cuotas en el portal de Natatorios?', icon: Wallet },
  { label: 'Presentar comprobante', prompt: '¿Cómo presento un comprobante de pago en Natatorios?', icon: FileText },
  { label: 'Natación libre', prompt: '¿Cómo reservo natación libre en Natatorios?', icon: CalendarCheck },
  { label: 'Recuperaciones', prompt: '¿Cómo solicito una recuperación en Natatorios?', icon: RotateCcw },
]

const INSTRUCTOR_QUICK_ACTIONS: QuickAction[] = [
  { label: 'Mi agenda', prompt: '¿Cómo veo mi agenda de clases en Natatorios?', icon: CalendarCheck },
  { label: 'Tomar asistencia', prompt: '¿Cómo tomo asistencia de mi clase en Natatorios?', icon: CheckCircle2 },
  { label: 'Crear evaluación', prompt: '¿Cómo registro una evaluación de un alumno en Natatorios?', icon: GraduationCap },
  { label: 'Criterios', prompt: '¿Cómo funcionan los criterios de evaluación en Natatorios?', icon: LayoutGrid },
  { label: 'Recuperaciones', prompt: '¿Cómo funciona una recuperación en Natatorios?', icon: RotateCcw },
]

const SCREEN_QUICK_ACTIONS: Partial<Record<ClickyScreenKey, QuickAction[]>> = {
  dashboard: [
    { label: 'Ocupación', prompt: '¿Qué significa el porcentaje de ocupación?', icon: LayoutGrid },
    { label: 'Cobranza', prompt: '¿Cómo se calcula la cobranza?', icon: Receipt },
    { label: 'Ingresos y deuda', prompt: '¿Cuál es la diferencia entre ingresos y deuda?', icon: Wallet },
  ],
  members: [
    { label: 'Alta de socio', prompt: '¿Cómo doy de alta un socio?', icon: Users },
    { label: 'Inscribir', prompt: '¿Cómo inscribo un socio en una actividad?', icon: CalendarCheck },
    { label: 'Grupo familiar', prompt: '¿Cómo creo un grupo familiar?', icon: Users },
  ],
  families: [
    { label: 'Crear grupo', prompt: '¿Cómo creo un grupo familiar?', icon: Users },
    { label: 'Agregar responsable', prompt: '¿Cómo agrego un responsable familiar y habilito su portal?', icon: Users },
    { label: 'Pago familiar', prompt: '¿Puede pagar la madre?', icon: Wallet },
  ],
  enrollments: [
    { label: 'Inscribir socio', prompt: '¿Cómo inscribo un socio paso a paso?', icon: CalendarCheck },
    { label: 'Cupos', prompt: '¿Cómo funcionan los cupos y la capacidad física?', icon: Users },
    { label: 'Contratar plan', prompt: '¿Cómo contrato un plan para un socio?', icon: Receipt },
  ],
  plans: [
    { label: 'Crear plan', prompt: '¿Cómo configuro los planes?', icon: Receipt },
    { label: 'Cambiar precio', prompt: '¿Cómo cambio el precio de un plan?', icon: Wallet },
    { label: 'Descuento familiar', prompt: '¿Cómo aplico un descuento familiar?', icon: Users },
  ],
  contracts: [
    { label: 'Asignar plan', prompt: '¿Cómo le asigno un plan a un socio?', icon: Receipt },
    { label: 'Cancelar', prompt: '¿Cómo cancelo o suspendo una contratación?', icon: RotateCcw },
  ],
  billing: [
    { label: 'Generar cuotas', prompt: '¿Cómo genero las cuotas del mes?', icon: Receipt },
    { label: 'Regenerar', prompt: '¿Cómo cancelo o regenero una cuota?', icon: RotateCcw },
    { label: 'Vencimientos', prompt: '¿Cómo funcionan el vencimiento y la mora?', icon: CalendarCheck },
  ],
  payments: [
    { label: 'Registrar pago', prompt: '¿Cómo registro un pago?', icon: CreditCard },
    { label: 'Devolución', prompt: '¿Cómo registro una devolución o reverso de pago?', icon: RotateCcw },
    { label: 'Mercado Pago', prompt: '¿Cómo funciona Mercado Pago en Natatorios?', icon: Wallet },
  ],
  submissions: [
    { label: 'Aprobar comprobante', prompt: '¿Cómo apruebo un comprobante de transferencia?', icon: CheckCircle2 },
    { label: 'Datos bancarios', prompt: '¿Dónde configuro el alias?', icon: FileText },
  ],
  debt: [
    { label: 'Quién debe', prompt: '¿Cómo veo quién debe plata?', icon: Users },
    { label: 'Política de deuda', prompt: '¿Cómo funciona la política ante deuda?', icon: ShieldCheck },
    { label: 'Cuotas vencidas', prompt: '¿Cómo veo el detalle de las cuotas vencidas?', icon: Receipt },
  ],
  discounts: [
    { label: 'Descuento familiar', prompt: '¿Cómo aplico un descuento familiar?', icon: Users },
    { label: 'Descuento individual', prompt: '¿Cómo aplico un descuento individual?', icon: Wallet },
  ],
  'finance-settings': [
    { label: 'Vencimientos y mora', prompt: '¿Cómo configuro vencimientos y mora?', icon: CalendarCheck },
    { label: 'Política de deuda', prompt: '¿Cómo funciona la política ante deuda?', icon: ShieldCheck },
    { label: 'Saldo a favor', prompt: '¿Cómo funciona el saldo a favor?', icon: Wallet },
  ],
  pools: [
    { label: 'Crear pileta', prompt: '¿Cómo creo una pileta?', icon: LayoutGrid },
    { label: 'Carriles', prompt: '¿Cómo creo carriles y sectores?', icon: LayoutGrid },
  ],
  activities: [
    { label: 'Crear actividad', prompt: '¿Cómo configuro las actividades?', icon: LayoutGrid },
    { label: 'Niveles', prompt: '¿Cómo creo y ordeno los niveles?', icon: GraduationCap },
    { label: 'Horarios', prompt: '¿Cómo creo los horarios?', icon: CalendarCheck },
  ],
  levels: [
    { label: 'Crear niveles', prompt: '¿Cómo creo y ordeno los niveles?', icon: GraduationCap },
    { label: 'Cambio de nivel', prompt: '¿Cómo cambio a un socio de nivel?', icon: CheckCircle2 },
  ],
  instructors: [
    { label: 'Crear profesor', prompt: '¿Cómo creo un profesor?', icon: Users },
    { label: 'Qué puede hacer', prompt: '¿Puede hacerlo directamente el profesor?', icon: ShieldCheck },
  ],
  schedules: [
    { label: 'Crear horario', prompt: '¿Cómo creo los horarios?', icon: CalendarCheck },
    { label: 'Agenda del profesor', prompt: '¿Cómo ve sus horarios un profesor?', icon: CalendarCheck },
  ],
  calendar: [
    { label: 'Excepción', prompt: '¿Cómo creo una excepción de calendario?', icon: CalendarCheck },
    { label: 'Ausencia de profesor', prompt: '¿Cómo registro la ausencia de un profesor?', icon: Users },
  ],
  attendance: [
    { label: 'Tomar asistencia', prompt: '¿Cómo registro una asistencia?', icon: CheckCircle2 },
    { label: 'Justificar ausencia', prompt: '¿Cómo justifico una ausencia?', icon: FileText },
    { label: 'Configuración', prompt: '¿Cómo configuro asistencias y recuperaciones?', icon: ShieldCheck },
  ],
  access: [
    { label: 'Validar credencial', prompt: '¿Cómo registro el ingreso de un socio?', icon: ShieldCheck },
    { label: 'Sin QR', prompt: '¿Y si no tiene QR?', icon: FileText },
    { label: 'Deuda', prompt: '¿Qué pasa si tiene deuda?', icon: Wallet },
  ],
  credentials: [
    { label: 'Emitir credencial', prompt: '¿Cómo genero su credencial?', icon: CreditCard },
    { label: 'Revocar', prompt: '¿Cómo revoco una credencial?', icon: RotateCcw },
  ],
  recoveries: [
    { label: 'Registrar', prompt: '¿Cómo registro una recuperación?', icon: RotateCcw },
    { label: 'Aprobar', prompt: '¿Cómo apruebo una recuperación?', icon: CheckCircle2 },
    { label: 'Reglas', prompt: '¿Cómo configuro las reglas de recuperación?', icon: ShieldCheck },
  ],
  assessments: [
    { label: 'Registrar evaluación', prompt: '¿Cómo evalúo a un socio?', icon: GraduationCap },
    { label: 'Criterios', prompt: '¿Cómo configuro los criterios?', icon: LayoutGrid },
    { label: 'Cambiar nivel', prompt: '¿Cómo cambio a un socio de nivel?', icon: CheckCircle2 },
  ],
  trials: [
    { label: 'Configurar', prompt: '¿Cómo configuro una clase de prueba?', icon: CalendarCheck },
    { label: 'Convertir en socio', prompt: '¿Cómo convierto al interesado en socio?', icon: Users },
    { label: 'Pago sin cupo', prompt: '¿Qué sucede si paga y no hay cupo?', icon: Wallet },
  ],
  'free-swim': [
    { label: 'Configurar', prompt: '¿Cómo configuro natación libre?', icon: LayoutGrid },
    { label: 'Reservar', prompt: '¿Cómo reservo natación libre?', icon: CalendarCheck },
  ],
  reports: [
    { label: 'Reportes', prompt: '¿Qué reportes puedo exportar?', icon: FileText },
  ],
  audit: [
    { label: 'Auditoría', prompt: '¿Cómo consulto la auditoría?', icon: FileText },
  ],
  permissions: [
    { label: 'Roles y permisos', prompt: '¿Cómo administro roles y permisos?', icon: ShieldCheck },
  ],
  company: [
    { label: 'Mi empresa', prompt: '¿Cómo edito los datos de Mi empresa?', icon: FileText },
    { label: 'Datos bancarios', prompt: '¿Dónde configuro el alias?', icon: Wallet },
  ],
  student: NATATORIOS_STUDENT_QUICK_ACTIONS,
  instructor: INSTRUCTOR_QUICK_ACTIONS,
  generic: NATATORIOS_ADMIN_QUICK_ACTIONS,
}

function quickActionsFor(
  audience: ChatAudience,
  verticalHint?: ClickyVerticalHint,
  screenKey?: ClickyScreenKey,
): QuickAction[] {
  if (audience === 'public') return publicQuickActions(verticalHint)
  if (verticalHint === 'natatorios') {
    if (audience === 'instructor') return INSTRUCTOR_QUICK_ACTIONS
    const screenActions = screenKey ? SCREEN_QUICK_ACTIONS[screenKey] : undefined
    if (screenActions) return screenActions
  }
  if (verticalHint === 'natatorios') {
    return audience === 'admin' ? NATATORIOS_ADMIN_QUICK_ACTIONS : NATATORIOS_STUDENT_QUICK_ACTIONS
  }
  return audience === 'admin' ? ADMIN_QUICK_ACTIONS : STUDENT_QUICK_ACTIONS
}

interface AssistantChatViewProps {
  mode: 'public' | 'company'
  chat: AssistantConversationController
  variant?: 'window' | 'page'
  audience?: ChatAudience
  verticalHint?: ClickyVerticalHint
  screenKey?: ClickyScreenKey
  onRequestDemo?: () => void
  onNewConversation?: () => void
  onClose?: () => void
  className?: string
}

export function AssistantChatView({
  mode,
  chat,
  variant = 'page',
  audience,
  verticalHint,
  screenKey,
  onRequestDemo,
  onNewConversation,
  onClose,
  className,
}: AssistantChatViewProps) {
  const [input, setInput] = useState('')
  const [supportFormOpen, setSupportFormOpen] = useState(false)
  const [showCloseConfirm, setShowCloseConfirm] = useState(false)
  const [leadOpen, setLeadOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const stickToBottomRef = useRef(true)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const activeAudience: ChatAudience = audience ?? (mode === 'public' ? 'public' : 'student')

  const lastUserMessage = useMemo(
    () => [...chat.messages].reverse().find((message) => message.senderType === 'User')?.content ?? '',
    [chat.messages],
  )
  const showWelcome = chat.messages.length === 0 && !chat.isLoading
  const canCreateSupportCase = mode === 'company' && !!chat.conversationId && !chat.supportRequest &&
    (chat.detail?.canCreateSupportRequest ?? chat.status === 'Active')

  useEffect(() => {
    stickToBottomRef.current = true
    setInput('')
    setSupportFormOpen(false)
    setShowCloseConfirm(false)
  }, [chat.conversationId])

  useEffect(() => {
    const node = scrollRef.current
    if (!node || !stickToBottomRef.current) return
    node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' })
  }, [chat.messages.length, chat.isSending, chat.isLoading, chat.suggestedActions.length, chat.requiresSupportConfirmation, chat.pendingOperation?.version])

  useEffect(() => {
    if (!chat.canSendMessages) return
    if (!window.matchMedia('(min-width: 640px)').matches) return
    const timer = window.setTimeout(() => textareaRef.current?.focus(), 120)
    return () => window.clearTimeout(timer)
  }, [chat.canSendMessages, chat.conversationId])

  async function submitMessage(content = input) {
    const trimmed = content.trim()
    if (!trimmed || chat.isSending) return
    const sent = await chat.sendMessage(trimmed)
    if (sent) {
      setInput('')
      if (textareaRef.current) textareaRef.current.style.height = 'auto'
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void submitMessage()
    }
  }

  function handleScroll() {
    const node = scrollRef.current
    if (!node) return
    stickToBottomRef.current = node.scrollHeight - node.scrollTop - node.clientHeight < 80
  }

  function resizeTextarea(event: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(event.target.value)
    event.target.style.height = 'auto'
    event.target.style.height = `${Math.min(event.target.scrollHeight, 120)}px`
  }

  async function handleSupportSubmit(payload: { category: string; summary: string; description?: string | null }) {
    const created = await chat.createSupportCase(payload)
    if (created) setSupportFormOpen(false)
    return created
  }

  const panel = variant === 'window'

  return (
    <div
      data-testid="clicky-chat"
      className={cn(
        'flex min-h-0 flex-col bg-white dark:bg-slate-900',
        panel ? 'h-full' : 'h-full overflow-hidden rounded-[24px] border border-[#DCE6F5] shadow-[0_20px_60px_rgba(0,0,0,0.12)] dark:border-slate-700',
        className,
      )}
    >
      <header className="relative flex h-20 shrink-0 items-center gap-3 overflow-hidden bg-[linear-gradient(135deg,#1762FF_0%,#0750EA_100%)] px-4 text-white">
        <div className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/70 bg-[#F8FBFF] p-1 shadow-[0_6px_16px_rgba(2,20,70,0.28)]">
          <ClickMascot variant="face" size={40} className="h-full w-full" />
        </div>
        <div className="relative min-w-0 flex-1">
          <p className="truncate text-xl font-bold leading-tight">Clicky</p>
          <p className="truncate text-xs font-medium text-white/80">Asistente virtual de ClassClick</p>
        </div>
        {mode === 'public' && (
          <button
            type="button"
            onClick={() => {
              setLeadOpen(true)
              onRequestDemo?.()
            }}
            aria-label="Solicitar demo"
            className="relative flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-2.5 text-xs font-semibold text-white transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:px-3"
          >
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Demo</span>
          </button>
        )}
        {onClose && (
          <div className="relative flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onClose}
              aria-label="Minimizar chat"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <Minus className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar chat"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
      </header>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white dark:bg-slate-900"
      >
        <div className={cn('flex flex-col gap-3.5', panel ? 'p-4' : 'p-4 sm:p-5')}>
          {showWelcome && (
            <WelcomeMessage
              audience={activeAudience}
              verticalHint={verticalHint}
              screenKey={screenKey}
              onPick={(prompt) => void submitMessage(prompt)}
              onRequestDemo={() => {
                setLeadOpen(true)
                onRequestDemo?.()
              }}
            />
          )}

          {chat.isLoading && chat.messages.length === 0 && <ConversationSkeleton />}

          {chat.messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}

          {chat.pendingOperation && (
            <PendingOperationForm
              operation={chat.pendingOperation}
              busy={chat.isSending}
              onSave={chat.updateOperation}
              onConfirm={chat.confirmOperation}
              onCancel={chat.cancelOperation}
            />
          )}

          {chat.isSending && <TypingBubble />}

          {chat.error && (
            <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{chat.error}</p>
                <button type="button" className="mt-1 font-bold underline underline-offset-2" onClick={chat.clearError}>
                  Cerrar aviso
                </button>
              </div>
            </div>
          )}

          {chat.supportRequest && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:text-emerald-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <p className="font-bold">Solicitud de soporte enviada</p>
              </div>
              <p className="mt-1.5 leading-relaxed">
                {chat.supportRequest.publicCaseId
                  ? <>Caso <span className="font-bold">{chat.supportRequest.publicCaseId}</span>. </>
                  : null}
                Un integrante del equipo de ClassClick va a revisar la conversación.
              </p>
              {chat.supportRequest.status && (
                <Badge variant={SUPPORT_STATUS_VARIANT[chat.supportRequest.status]} className="mt-2">
                  {SUPPORT_STATUS_LABEL[chat.supportRequest.status]}
                </Badge>
              )}
            </div>
          )}

          {chat.requiresSupportConfirmation && canCreateSupportCase && !supportFormOpen && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/60 dark:bg-amber-950/20">
              <div className="flex items-start gap-2">
                <LifeBuoy className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-200">¿Querés que lo revise una persona?</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-amber-800/80 dark:text-amber-300/80">
                    Puedo derivar esta conversación al equipo de soporte con todo el contexto.
                  </p>
                </div>
              </div>
              <Button size="sm" className="mt-2.5 bg-amber-600 text-white hover:bg-amber-500" onClick={() => setSupportFormOpen(true)}>
                Preparar solicitud
              </Button>
            </div>
          )}

          {supportFormOpen && (
            <SupportRequestForm
              defaultSummary={lastUserMessage || 'Necesito ayuda con mi cuenta'}
              loading={chat.isCreatingSupportRequest}
              onSubmit={handleSupportSubmit}
              onCancel={() => setSupportFormOpen(false)}
            />
          )}

          {chat.suggestedActions.length > 0 && chat.canSendMessages && (
            <div className="flex flex-wrap gap-2">
              {chat.suggestedActions.map((action) => (
                <button
                  key={action.key}
                  type="button"
                  onClick={() => void submitMessage(action.label)}
                  disabled={chat.isSending}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE6F5] bg-white px-3 py-2 text-xs font-semibold text-[#0B1730] transition hover:bg-[#F0F5FF] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#3478FF]" />
                  {action.label}
                </button>
              ))}
            </div>
          )}

          {!chat.canSendMessages && chat.status === 'Active' && chat.detail && !chat.detail.canSendMessages && (
            <div className="rounded-2xl border border-[#DCE6F5] bg-[#F8FAFE] p-3 text-xs leading-relaxed text-[#7185A5] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
              Esta conversación se creó con otro rol o modalidad. Podés leerla, pero para seguir consultando iniciá una nueva.
              {onNewConversation && (
                <button type="button" onClick={onNewConversation} className="ml-1 font-bold text-[#1762FF] underline underline-offset-2 dark:text-blue-400">
                  Nueva conversación
                </button>
              )}
            </div>
          )}

          {!chat.canSendMessages && chat.status && chat.status !== 'Active' && !chat.supportRequest && (
            <div className="rounded-2xl border border-[#DCE6F5] bg-[#F8FAFE] p-3 text-xs text-[#7185A5] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
              Esta conversación está {CONVERSATION_STATUS_LABEL[chat.status].toLowerCase()} y ya no admite mensajes.
              {onNewConversation && (
                <button type="button" onClick={onNewConversation} className="ml-1 font-bold text-[#1762FF] underline underline-offset-2 dark:text-blue-400">
                  Iniciar una nueva
                </button>
              )}
            </div>
          )}

          {!chat.canSendMessages && chat.status && chat.status !== 'Active' && chat.supportRequest && (
            <div className="flex flex-wrap items-center gap-2">
              {onNewConversation && (
                <Button size="sm" variant="outline" onClick={onNewConversation}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Nueva conversación
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-[#DCE6F5] bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900 sm:p-4">
        <div className="flex items-end gap-2">
          <div className="flex min-h-[48px] flex-1 items-end rounded-[24px] border border-[#DCE6F5] bg-[#F8FAFE] px-2 py-1.5 transition focus-within:border-[#3478FF] focus-within:ring-2 focus-within:ring-[#1762FF]/15 dark:border-slate-700 dark:bg-slate-800">
            <textarea
              ref={textareaRef}
              value={input}
              rows={1}
              maxLength={2000}
              disabled={!chat.canSendMessages || chat.isSending}
              onChange={resizeTextarea}
              onKeyDown={handleKeyDown}
              placeholder={chat.canSendMessages ? 'Escribí tu consulta...' : 'Conversación en pausa'}
              aria-label="Mensaje para Clicky"
              className="max-h-[120px] min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-[#0B1730] outline-none placeholder:text-[#7185A5] disabled:cursor-not-allowed dark:text-white dark:placeholder:text-slate-500"
            />
          </div>
          <button
            type="button"
            onClick={() => void submitMessage()}
            disabled={!input.trim() || !chat.canSendMessages || chat.isSending}
            aria-label="Enviar mensaje"
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-[#1762FF] text-white shadow-[0_8px_20px_rgba(23,98,255,0.28)] transition hover:bg-[#0750EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1762FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {chat.isSending ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <Send className="h-[18px] w-[18px]" />}
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="flex items-center gap-1 text-[10px] leading-tight text-[#7185A5] dark:text-slate-400">
            <ShieldCheck className="h-3 w-3" />
            No compartas contraseñas ni datos sensibles.
          </p>
          {chat.conversationId && chat.status === 'Active' && mode === 'company' && (chat.detail?.canClose ?? true) && (
            showCloseConfirm ? (
              <span className="flex items-center gap-1 text-[10px]">
                <button type="button" onClick={() => void chat.closeConversation()} className="font-bold text-red-600 dark:text-red-400">Confirmar cierre</button>
                <span className="text-slate-300">·</span>
                <button type="button" onClick={() => setShowCloseConfirm(false)} className="text-[#7185A5]">Cancelar</button>
              </span>
            ) : (
              <button type="button" onClick={() => setShowCloseConfirm(true)} className="text-[10px] font-semibold text-[#7185A5] transition hover:text-[#1762FF] dark:hover:text-blue-300">
                Cerrar conversación
              </button>
            )
          )}
        </div>
      </div>

      {mode === 'public' && (
        <Modal
          open={leadOpen}
          onClose={() => setLeadOpen(false)}
          title="Solicitar demo"
          description="Dejanos tus datos y el equipo comercial coordina una demo o una cotización."
          className="dark !bg-cc-bg sm:max-w-2xl"
          portal
        >
          <div className="bg-cc-bg p-3 sm:p-5">
            <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-cc-card" aria-hidden="true" />}>
              <DemoRequestForm
                source="clicky"
                initialVertical={verticalHint ? VERTICAL_LABEL[verticalHint] : undefined}
                compact
                onCancel={() => setLeadOpen(false)}
              />
              <p className="mt-4 text-center text-xs text-slate-300">
                ¿Preferís WhatsApp?{' '}
                <a
                  className="font-semibold text-cc-blue-light underline underline-offset-2 hover:text-white"
                  href={whatsappLink(
                    `Hola, quiero consultar por ClassClick${verticalHint ? ` ${VERTICAL_LABEL[verticalHint]}` : ''}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Escribinos por acá
                </a>
              </p>
            </Suspense>
          </div>
        </Modal>
      )}
    </div>
  )
}

function WelcomeMessage({
  audience,
  verticalHint,
  screenKey,
  onPick,
  onRequestDemo,
}: {
  audience: ChatAudience
  verticalHint?: ClickyVerticalHint
  screenKey?: ClickyScreenKey
  onPick: (prompt: string) => void
  onRequestDemo: () => void
}) {
  const solution = verticalHint ? VERTICAL_LABEL[verticalHint] : null
  const intro = audience === 'public'
    ? solution
      ? `Veo que te interesa ClassClick ${solution}. Puedo contarte cómo resuelve la gestión de tu institución y ayudarte a pedir una demo o una cotización.`
      : '¿Qué tipo de institución administrás?'
    : audience === 'instructor'
      ? 'Puedo ayudarte con tu agenda, asistencias, evaluaciones, criterios y recuperaciones dentro de Natatorios. No tengo acceso a datos financieros ni administrativos.'
    : audience === 'admin'
      ? verticalHint === 'natatorios'
        ? 'Puedo explicarte socios, inscripciones, planes contratados, cuotas, accesos, evaluaciones, clases de prueba y natación libre. También puedo preparar un caso de soporte.'
        : 'Puedo ayudarte con consultas de gestión, cobranzas, documentos y asistencias según tus permisos.'
      : verticalHint === 'natatorios'
        ? 'Puedo ayudarte con tus cuotas, comprobantes, reservas de natación libre, recuperaciones y credencial según los permisos de tu portal.'
        : 'Puedo ayudarte con tus cursos, pagos, cuotas, asistencias y documentos según tus permisos.'

  const actions = quickActionsFor(audience, verticalHint, screenKey)

  const headline = audience === 'public'
    ? '¡Hola! Soy Clicky, el asistente de ClassClick. Puedo ayudarte a conocer nuestras soluciones, funcionalidades, precios y cómo contratar.'
    : audience === 'instructor'
      ? '¡Hola! Soy Clicky, tu ayuda para el día a día en Natatorios.'
    : audience === 'admin'
      ? '¡Hola! Soy Clicky, la Mesa de Ayuda de ClassClick. Puedo explicarte cómo usar el sistema según tu rol, tu institución y tus permisos.'
      : '¡Hola! Soy Clicky. Puedo ayudarte con tu cuenta, tus cuotas, tus reservas y tus trámites según los permisos de tu portal.'

  return (
    <div className="space-y-3">
      <div className="flex items-end gap-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DCE6F5] bg-white p-0.5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <ClickMascot variant="face" size={32} className="h-full w-full" />
        </div>
        <div className="max-w-[86%] rounded-[18px] rounded-bl-md bg-[#EDF3FC] px-4 py-3 text-sm leading-relaxed text-[#0B1730] dark:bg-slate-800 dark:text-slate-100">
          <p className="font-bold">{headline}</p>
          <p className="mt-1.5">{intro}</p>
        </div>
      </div>

      <div className="pl-11">
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => {
            const Icon = action.icon
            return (
              <button
                key={action.label}
                type="button"
                onClick={() => action.action === 'demo' ? onRequestDemo() : onPick(action.prompt)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE6F5] bg-white px-3 py-2 text-xs font-semibold text-[#0B1730] transition hover:bg-[#F0F5FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1762FF] focus-visible:ring-offset-1 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Icon className="h-3.5 w-3.5 text-[#3478FF]" />
                {action.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function ConversationSkeleton() {
  return (
    <div className="space-y-4 py-3" aria-label="Cargando conversación">
      <div className="flex items-end gap-2">
        <div className="h-9 w-9 animate-pulse rounded-full bg-[#EDF3FC] dark:bg-slate-800" />
        <div className="w-[68%] animate-pulse rounded-[18px] rounded-bl-md bg-[#EDF3FC] p-4 dark:bg-slate-800">
          <div className="h-2.5 w-4/5 rounded-full bg-[#DCE6F5] dark:bg-slate-700" />
          <div className="mt-2 h-2.5 w-3/5 rounded-full bg-[#DCE6F5] dark:bg-slate-700" />
        </div>
      </div>
      <div className="flex justify-end">
        <div className="w-[48%] animate-pulse rounded-[18px] rounded-br-md bg-[#1762FF]/15 p-4">
          <div className="h-2.5 w-3/4 rounded-full bg-[#1762FF]/20" />
        </div>
      </div>
    </div>
  )
}

function TypingBubble() {
  return (
    <div className="flex items-end gap-2" aria-label="Clicky está respondiendo">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DCE6F5] bg-white p-0.5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <ClickMascot variant="face" size={32} className="h-full w-full" />
      </div>
      <div className="flex items-center gap-1.5 rounded-[18px] rounded-bl-md bg-[#EDF3FC] px-4 py-3 dark:bg-slate-800">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1762FF] [animation-delay:-0.3s] dark:bg-blue-400" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1762FF] [animation-delay:-0.15s] dark:bg-blue-400" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1762FF] dark:bg-blue-400" />
      </div>
    </div>
  )
}

function MessageBubble({ message }: { message: AssistantMessage }) {
  if (message.senderType === 'System') {
    return (
      <div className="flex justify-center py-0.5">
        <p className="max-w-[90%] rounded-full bg-[#F8FAFE] px-3 py-1 text-center text-[10px] font-medium text-[#7185A5] dark:bg-slate-800 dark:text-slate-400">
          {message.content}
        </p>
      </div>
    )
  }

  const isUser = message.senderType === 'User'
  const isSupport = message.senderType === 'Support'

  return (
    <div className={cn('flex items-end gap-2', isUser ? 'flex-row-reverse' : 'flex-row')}>
      {!isUser && (
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border p-0.5 shadow-sm',
            isSupport
              ? 'border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30'
              : 'border-[#DCE6F5] bg-white dark:border-slate-700 dark:bg-slate-800',
          )}
        >
          {isSupport
            ? <LifeBuoy className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            : <ClickMascot variant="face" size={32} className="h-full w-full" />}
        </div>
      )}

      <div className={cn('flex max-w-[85%] flex-col gap-1', isUser ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'whitespace-pre-wrap break-words rounded-[18px] px-3.5 py-3 text-sm leading-relaxed',
            isUser
              ? 'rounded-br-md bg-[#1762FF] text-white'
              : isSupport
                ? 'rounded-bl-md border border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100'
                : 'rounded-bl-md bg-[#EDF3FC] text-[#0B1730] dark:bg-slate-800 dark:text-slate-100',
          )}
        >
          {message.content}
        </div>
        <span className={cn('flex items-center gap-1 text-[11px] text-[#7185A5] dark:text-slate-400', isUser ? 'pr-0.5' : 'pl-0.5')}>
          {message.createdAtUtc && formatAssistantTime(message.createdAtUtc)}
          {message.status === 'Failed' && <span className="font-bold text-red-500">· No enviado</span>}
        </span>
      </div>
    </div>
  )
}
