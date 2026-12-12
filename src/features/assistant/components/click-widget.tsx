import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { RotateCcw, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { ClickMascot } from './click-mascot'
import { AssistantChatView, type ClickyVerticalHint } from './assistant-chat-view'
import { useAssistantConversation } from '../use-assistant-conversation'
import { useClickyLayout } from '../clicky-layout-context'
import { clickyScreenForPath } from '../clicky-screen'
import {
  CLICKY_BOTTOM_GAP,
  clampClickyPosition,
  clearClickyPosition,
  clickyBottomReserve,
  isClickyInBottomZone,
  readClickyPosition,
  writeClickyPosition,
  type ClickyPosition,
} from '../clicky-position'
import { cn } from '@/lib/utils'
import { storage } from '@/lib/storage'

const BUBBLE_DISMISSED_KEY = 'classclick.clicky.bubble.dismissed'
const ADMIN_BUBBLE_DISMISSED_KEY = 'classclick.clicky.bubble.admin.dismissed'
const ADMIN_WELCOME_SHOWN_PREFIX = 'classclick.clicky.welcome.admin.'
const ADMIN_WELCOME_DELAY_MS = 700
const GREETING_INTERVAL_MS = 30_000
const DRAG_THRESHOLD_PX = 6
const SUPPRESS_CLICK_MS = 400

interface DragState {
  pointerId: number
  startX: number
  startY: number
  startRight: number
  startBottom: number
  moved: boolean
  lastPosition: ClickyPosition
}

function readBubbleDismissed(key: string) {
  if (typeof window === 'undefined') return false
  try {
    return window.sessionStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function storeBubbleDismissed(key: string) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(key, '1')
  } catch {
    // La sesión sigue funcionando aunque no haya sessionStorage.
  }
}

function adminWelcomeKey(sessionId: string | null) {
  return `${ADMIN_WELCOME_SHOWN_PREFIX}${sessionId ?? 'no-session'}`
}

function readAdminWelcomeShown(sessionId: string | null) {
  if (typeof window === 'undefined') return false
  try {
    return window.sessionStorage.getItem(adminWelcomeKey(sessionId)) === '1'
  } catch {
    return false
  }
}

function storeAdminWelcomeShown(sessionId: string | null) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(adminWelcomeKey(sessionId), '1')
  } catch {
    // La sesión sigue funcionando aunque no haya sessionStorage.
  }
}

function supportsHover() {
  return typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

interface ClickWidgetProps {
  mode: 'public' | 'company'
  companySlug?: string | null
  audience?: 'student' | 'admin' | 'instructor'
  verticalHint?: ClickyVerticalHint
  userName?: string
  userId?: string
  className?: string
}

export function ClickWidget({
  mode,
  companySlug,
  audience,
  verticalHint,
  userName,
  userId,
  className,
}: ClickWidgetProps) {
  const isPublic = mode === 'public'
  const location = useLocation()
  const screen = clickyScreenForPath(location.pathname)
  const isAdminWelcome = mode === 'company' && audience === 'admin'
  const canDrag = mode === 'company' && audience === 'admin'
  const canShowBubble = isPublic || isAdminWelcome
  const adminSessionId = isAdminWelcome ? storage.getBrowserSessionId() : null
  const bubbleDismissedKey = isPublic
    ? BUBBLE_DISMISSED_KEY
    : `${ADMIN_BUBBLE_DISMISSED_KEY}.${adminSessionId ?? 'no-session'}`
  const greetingName = (userName ?? '').trim()
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [bubbleVisible, setBubbleVisible] = useState(false)
  const [bubbleLeaving, setBubbleLeaving] = useState(false)
  const [bubbleHovered, setBubbleHovered] = useState(false)
  const [bubbleSource, setBubbleSource] = useState<'auto' | 'hover' | null>(null)
  const [bubbleDismissed, setBubbleDismissed] = useState(() => readBubbleDismissed(bubbleDismissedKey))
  const [canHover, setCanHover] = useState(supportsHover)
  const [viewport, setViewport] = useState({ height: 0, offsetTop: 0, width: 0, keyboardOpen: false })
  const [waving, setWaving] = useState(false)
  const [position, setPosition] = useState<ClickyPosition | null>(() =>
    canDrag ? readClickyPosition(userId) : null,
  )
  const [dragging, setDragging] = useState(false)
  const layoutControls = useClickyLayout()
  const setBottomReserve = layoutControls?.setBottomReserve
  const closeTimer = useRef<number | null>(null)
  const hideTimer = useRef<number | null>(null)
  const autoHideTimer = useRef<number | null>(null)
  const cycleTimer = useRef<number | null>(null)
  const waveTimer = useRef<number | null>(null)
  const waveFrame = useRef<number | null>(null)
  const autoShowTimer = useRef<number | null>(null)
  const launcherRef = useRef<HTMLDivElement>(null)
  const robotRef = useRef<HTMLButtonElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const draggingRef = useRef(false)
  const dragFrame = useRef<number | null>(null)
  const pendingPosition = useRef<ClickyPosition | null>(null)
  const suppressClick = useRef(false)
  const suppressClickTimer = useRef<number | null>(null)
  const bubbleStateRef = useRef({
    visible: false,
    open: false,
    dismissed: readBubbleDismissed(bubbleDismissedKey),
  })
  const chat = useAssistantConversation({
    mode,
    companySlug,
    resetKey: mode === 'company' ? companySlug ?? '' : 'public',
    moduleKey: mode === 'company' ? screen.moduleKey : null,
    routePath: mode === 'company' ? location.pathname : null,
    verticalHint: mode === 'public' ? verticalHint ?? null : null,
  })
  const clearChatError = chat.clearError

  useEffect(() => {
    const visualViewport = window.visualViewport
    const update = () => {
      const height = visualViewport?.height ?? window.innerHeight
      const width = visualViewport?.width ?? window.innerWidth
      const offsetTop = visualViewport?.offsetTop ?? 0
      setViewport({
        height,
        offsetTop,
        width,
        keyboardOpen: width < 640 && height < window.innerHeight * 0.72,
      })
    }

    update()
    visualViewport?.addEventListener('resize', update)
    visualViewport?.addEventListener('scroll', update)
    window.addEventListener('resize', update)
    return () => {
      visualViewport?.removeEventListener('resize', update)
      visualViewport?.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = () => setCanHover(media.matches)
    update()
    media.addEventListener?.('change', update)
    return () => media.removeEventListener?.('change', update)
  }, [])

  useEffect(() => {
    bubbleStateRef.current = {
      visible: bubbleVisible,
      open,
      dismissed: bubbleDismissed,
    }
  }, [bubbleDismissed, bubbleVisible, open])

  useEffect(() => {
    if (!viewport.keyboardOpen) return
    setBubbleVisible(false)
    setBubbleLeaving(false)
  }, [viewport.keyboardOpen])

  const clearTimers = useCallback(() => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    if (hideTimer.current) window.clearTimeout(hideTimer.current)
    if (autoHideTimer.current) window.clearTimeout(autoHideTimer.current)
    if (cycleTimer.current) window.clearInterval(cycleTimer.current)
    if (waveTimer.current) window.clearTimeout(waveTimer.current)
    if (waveFrame.current) window.cancelAnimationFrame(waveFrame.current)
    if (autoShowTimer.current) window.clearTimeout(autoShowTimer.current)
    closeTimer.current = null
    hideTimer.current = null
    autoHideTimer.current = null
    cycleTimer.current = null
    waveTimer.current = null
    waveFrame.current = null
    autoShowTimer.current = null
  }, [])

  const triggerGreeting = useCallback(() => {
    if (waveTimer.current) window.clearTimeout(waveTimer.current)
    if (waveFrame.current) window.cancelAnimationFrame(waveFrame.current)
    setWaving(false)
    waveFrame.current = window.requestAnimationFrame(() => {
      setWaving(true)
      waveTimer.current = window.setTimeout(() => {
        setWaving(false)
        waveTimer.current = null
      }, 1250)
    })
  }, [])

  useEffect(() => {
    triggerGreeting()
    return () => {
      if (waveTimer.current) window.clearTimeout(waveTimer.current)
      if (waveFrame.current) window.cancelAnimationFrame(waveFrame.current)
    }
  }, [triggerGreeting])

  // El panel administrativo repite únicamente la animación de saludo; el globo
  // de bienvenida se muestra una sola vez por inicio de sesión.
  useEffect(() => {
    if (!isAdminWelcome) return
    const timer = window.setInterval(triggerGreeting, GREETING_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [isAdminWelcome, triggerGreeting])

  const showBubble = useCallback((source: 'auto' | 'hover' = 'auto') => {
    if (!canShowBubble || bubbleStateRef.current.open || bubbleStateRef.current.dismissed) return
    if (draggingRef.current || dragRef.current?.moved) return
    if (source === 'auto' && bubbleStateRef.current.visible) return
    if (autoShowTimer.current) {
      window.clearTimeout(autoShowTimer.current)
      autoShowTimer.current = null
    }
    if (hideTimer.current) {
      window.clearTimeout(hideTimer.current)
      hideTimer.current = null
    }
    if (autoHideTimer.current) {
      window.clearTimeout(autoHideTimer.current)
      autoHideTimer.current = null
    }
    setBubbleLeaving(false)
    setBubbleSource(source)
    setBubbleVisible(true)
    bubbleStateRef.current.visible = true
  }, [canShowBubble])

  const hideBubble = useCallback(() => {
    if (!bubbleStateRef.current.visible) return
    setBubbleLeaving(true)
    setBubbleHovered(false)
    if (autoHideTimer.current) {
      window.clearTimeout(autoHideTimer.current)
      autoHideTimer.current = null
    }
    if (hideTimer.current) window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => {
      setBubbleVisible(false)
      setBubbleLeaving(false)
      setBubbleSource(null)
      bubbleStateRef.current.visible = false
      hideTimer.current = null
    }, 240)
  }, [])

  const dismissBubble = useCallback(() => {
    setBubbleDismissed(true)
    bubbleStateRef.current.dismissed = true
    storeBubbleDismissed(bubbleDismissedKey)
    if (autoShowTimer.current) {
      window.clearTimeout(autoShowTimer.current)
      autoShowTimer.current = null
    }
    if (cycleTimer.current) {
      window.clearInterval(cycleTimer.current)
      cycleTimer.current = null
    }
    hideBubble()
  }, [bubbleDismissedKey, hideBubble])

  const handlePointerEnter = useCallback(() => {
    if (!canHover || draggingRef.current) return
    setBubbleHovered(true)
    setBubbleSource('hover')
    if (!bubbleStateRef.current.visible) showBubble('hover')
  }, [canHover, showBubble])

  const handlePointerLeave = useCallback(() => {
    if (!canHover) return
    setBubbleHovered(false)
  }, [canHover])

  const handleFocus = useCallback(() => {
    if (draggingRef.current) return
    setBubbleHovered(true)
    setBubbleSource('hover')
    if (!bubbleStateRef.current.visible) showBubble('hover')
  }, [showBubble])

  const handleBlur = useCallback((event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
    setBubbleHovered(false)
  }, [])

  const openChat = useCallback(() => {
    if (autoShowTimer.current) {
      window.clearTimeout(autoShowTimer.current)
      autoShowTimer.current = null
    }
    if (autoHideTimer.current) {
      window.clearTimeout(autoHideTimer.current)
      autoHideTimer.current = null
    }
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
    bubbleStateRef.current.open = true
    clearChatError()
    setClosing(false)
    setOpen(true)
    setBubbleVisible(false)
    setBubbleLeaving(false)
    setBubbleSource(null)
    bubbleStateRef.current.visible = false
  }, [clearChatError])

  const closeChat = useCallback(() => {
    if (!open || closing) return
    setClosing(true)
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => {
      setOpen(false)
      setClosing(false)
      closeTimer.current = null
      bubbleStateRef.current.open = false
    }, 210)
  }, [closing, open])

  const measureLauncher = useCallback((): ClickyPosition | null => {
    const launcher = launcherRef.current
    if (!launcher) return null
    const rect = launcher.getBoundingClientRect()
    return {
      right: Math.max(0, window.innerWidth - rect.right),
      bottom: Math.max(0, window.innerHeight - rect.bottom),
    }
  }, [])

  const finishDrag = useCallback((persist: boolean) => {
    const drag = dragRef.current
    if (!drag) return
    dragRef.current = null
    draggingRef.current = false
    if (dragFrame.current !== null) {
      window.cancelAnimationFrame(dragFrame.current)
      dragFrame.current = null
    }

    const robot = robotRef.current
    if (drag.moved && robot) {
      const next = clampClickyPosition(pendingPosition.current ?? drag.lastPosition, {
        width: robot.offsetWidth,
        height: robot.offsetHeight,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      })
      pendingPosition.current = null
      setPosition(next)
      if (persist) writeClickyPosition(userId, next)
      suppressClick.current = true
      if (suppressClickTimer.current) window.clearTimeout(suppressClickTimer.current)
      suppressClickTimer.current = window.setTimeout(() => {
        suppressClick.current = false
        suppressClickTimer.current = null
      }, SUPPRESS_CLICK_MS)
    } else {
      pendingPosition.current = null
    }
    setDragging(false)
  }, [userId])

  const handleRobotPointerDown = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!canDrag || event.button !== 0) return
    // Un gesto nuevo cancela la supresión del clic anterior, pero el clic
    // sintético que sigue al mismo arrastre permanece bloqueado.
    if (suppressClick.current) {
      suppressClick.current = false
      if (suppressClickTimer.current) {
        window.clearTimeout(suppressClickTimer.current)
        suppressClickTimer.current = null
      }
    }
    const start = measureLauncher()
    if (!start) return
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startRight: start.right,
      startBottom: start.bottom,
      moved: false,
      lastPosition: start,
    }
    draggingRef.current = false
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Algunos navegadores no soportan captura de puntero para SVG/botones.
    }
  }, [canDrag, measureLauncher])

  const handleRobotPointerMove = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY

    if (!drag.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return
      drag.moved = true
      draggingRef.current = true
      setDragging(true)
      // Ocultar el globo al arrastrar evita que su ancho interfiera con el gesto.
      if (hideTimer.current) {
        window.clearTimeout(hideTimer.current)
        hideTimer.current = null
      }
      setBubbleVisible(false)
      setBubbleLeaving(false)
      setBubbleSource(null)
      bubbleStateRef.current.visible = false
    }

    const robot = robotRef.current
    if (!robot) return
    const next = clampClickyPosition(
      { right: drag.startRight - dx, bottom: drag.startBottom - dy },
      {
        width: robot.offsetWidth,
        height: robot.offsetHeight,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      },
    )

    drag.lastPosition = next
    pendingPosition.current = next
    if (dragFrame.current === null) {
      dragFrame.current = window.requestAnimationFrame(() => {
        dragFrame.current = null
        if (pendingPosition.current) setPosition(pendingPosition.current)
      })
    }
  }, [])

  const handleRobotPointerUp = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      // Sin captura activa; el gesto ya terminó.
    }
    finishDrag(true)
  }, [finishDrag])

  const handleRobotPointerCancel = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    finishDrag(true)
  }, [finishDrag])

  const handleRobotLostPointerCapture = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) finishDrag(true)
  }, [finishDrag])

  const handleLauncherClick = useCallback(() => {
    if (suppressClick.current) {
      suppressClick.current = false
      if (suppressClickTimer.current) {
        window.clearTimeout(suppressClickTimer.current)
        suppressClickTimer.current = null
      }
      return
    }
    openChat()
  }, [openChat])

  const resetPosition = useCallback(() => {
    clearClickyPosition(userId)
    if (dragFrame.current !== null) {
      window.cancelAnimationFrame(dragFrame.current)
      dragFrame.current = null
    }
    pendingPosition.current = null
    dragRef.current = null
    draggingRef.current = false
    setDragging(false)
    setPosition(null)
  }, [userId])

  useEffect(() => {
    if (!canDrag) {
      setPosition(null)
      return
    }
    setPosition(readClickyPosition(userId))
  }, [canDrag, userId])

  // Recalcular y sujetar la posición guardada ante cambios de resolución,
  // zoom u orientación.
  useEffect(() => {
    if (!canDrag || !position) return
    const robot = robotRef.current
    if (!robot) return
    const next = clampClickyPosition(position, {
      width: robot.offsetWidth,
      height: robot.offsetHeight,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    })
    if (next.right === position.right && next.bottom === position.bottom) return
    setPosition(next)
    writeClickyPosition(userId, next)
  }, [canDrag, position, userId, viewport.height, viewport.width])

  // Reserva dinámica al final del scroll administrativo. Solo existe mientras
  // Clicky está realmente en la zona inferior; si se arrastra hacia arriba, el
  // layout recupera su comportamiento normal.
  useEffect(() => {
    if (!setBottomReserve) return
    if (!canDrag) {
      setBottomReserve(0)
      return
    }
    if (dragging) return

    const updateReserve = () => {
      const launcher = launcherRef.current
      const robot = robotRef.current
      if (!launcher || !robot) {
        setBottomReserve(0)
        return
      }
      const rect = launcher.getBoundingClientRect()
      const bottomDistance = Math.max(0, window.innerHeight - rect.bottom)
      if (!isClickyInBottomZone(bottomDistance, window.innerHeight)) {
        setBottomReserve(0)
        return
      }
      setBottomReserve(clickyBottomReserve({
        robotHeight: robot.offsetHeight,
        bottomDistance,
        gap: CLICKY_BOTTOM_GAP,
      }))
    }

    updateReserve()
    window.addEventListener('resize', updateReserve)
    window.addEventListener('orientationchange', updateReserve)
    return () => {
      window.removeEventListener('resize', updateReserve)
      window.removeEventListener('orientationchange', updateReserve)
    }
  }, [canDrag, dragging, open, position, setBottomReserve, viewport.height, viewport.width])

  useEffect(() => {
    if (!isPublic || bubbleDismissed) return
    autoShowTimer.current = window.setTimeout(() => {
      autoShowTimer.current = null
      showBubble('auto')
    }, 480)
    return () => {
      if (autoShowTimer.current) window.clearTimeout(autoShowTimer.current)
      autoShowTimer.current = null
    }
  }, [bubbleDismissed, isPublic, showBubble])

  // Bienvenida del administrador: una sola vez por inicio de sesión. La clave
  // incluye el id de sesión para que un nuevo login vuelva a mostrar el saludo.
  useEffect(() => {
    if (!isAdminWelcome || bubbleDismissed) return
    const sessionId = adminSessionId
    if (readAdminWelcomeShown(sessionId)) return
    autoShowTimer.current = window.setTimeout(() => {
      autoShowTimer.current = null
      if (readAdminWelcomeShown(sessionId)) return
      storeAdminWelcomeShown(sessionId)
      showBubble('auto')
    }, ADMIN_WELCOME_DELAY_MS)
    return () => {
      if (autoShowTimer.current) window.clearTimeout(autoShowTimer.current)
      autoShowTimer.current = null
    }
  }, [adminSessionId, bubbleDismissed, isAdminWelcome, showBubble])

  useEffect(() => {
    if (!isPublic || bubbleDismissed) return
    cycleTimer.current = window.setInterval(() => {
      showBubble('auto')
    }, 50_000)
    return () => {
      if (cycleTimer.current) window.clearInterval(cycleTimer.current)
      cycleTimer.current = null
    }
  }, [bubbleDismissed, isPublic, showBubble])

  useEffect(() => {
    if (!canShowBubble || !bubbleVisible || bubbleLeaving || open || bubbleDismissed || bubbleHovered) return
    const delay = bubbleSource === 'hover' ? 3000 : 12_000
    autoHideTimer.current = window.setTimeout(() => {
      autoHideTimer.current = null
      hideBubble()
    }, delay)
    return () => {
      if (autoHideTimer.current) {
        window.clearTimeout(autoHideTimer.current)
        autoHideTimer.current = null
      }
    }
  }, [
    bubbleDismissed,
    bubbleHovered,
    bubbleLeaving,
    bubbleSource,
    bubbleVisible,
    canShowBubble,
    hideBubble,
    open,
  ])

  useEffect(() => () => clearTimers(), [clearTimers])

  useEffect(() => () => {
    if (dragFrame.current !== null) window.cancelAnimationFrame(dragFrame.current)
    if (suppressClickTimer.current) window.clearTimeout(suppressClickTimer.current)
    dragRef.current = null
    draggingRef.current = false
    setBottomReserve?.(0)
  }, [setBottomReserve])

  if (mode === 'company' && !companySlug) return null

  const launcherSize = isPublic
    ? 'h-[110px] w-[95px] sm:h-[164px] sm:w-[146px]'
    : 'h-[92px] w-[84px] sm:h-[120px] sm:w-[109px]'
  const defaultLauncherPosition = isPublic
    ? 'bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] right-2.5 sm:bottom-[18px] sm:right-7'
    : 'bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] right-4 md:bottom-6 md:right-6'
  const positionStyle = position ? { right: position.right, bottom: position.bottom } : undefined

  return (
    <div className={cn('pointer-events-none fixed inset-0 z-[90]', className)}>
      {open && (
        <>
          <div
            className="pointer-events-auto absolute inset-0 bg-slate-950/20 backdrop-blur-[1px] sm:hidden"
            onClick={closeChat}
          />
          <div
            style={isPublic && viewport.keyboardOpen ? { top: viewport.offsetTop + 4, height: Math.max(300, viewport.height - 8), bottom: 'auto' } : undefined}
            className={cn(
              'pointer-events-auto absolute flex flex-col overflow-hidden rounded-3xl border border-[#DCE6F5] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.25)] dark:border-slate-700 dark:bg-slate-900',
              closing ? 'click-chat-out' : 'click-chat-in',
              isPublic
                ? 'inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] top-[calc(env(safe-area-inset-top)+0.5rem)]'
                : 'inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] top-16',
              'sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-auto sm:h-[min(620px,calc(100dvh-32px))] sm:w-[430px]',
            )}
          >
            <AssistantChatView
              mode={mode}
              audience={audience ?? (isPublic ? undefined : 'student')}
              verticalHint={verticalHint}
              screenKey={screen.screen}
              chat={chat}
              variant="window"
              onClose={closeChat}
              onNewConversation={chat.resetConversation}
            />
          </div>
        </>
      )}

      {!open && !(isPublic && viewport.keyboardOpen) && (
        <div
          ref={launcherRef}
          data-clicky-draggable={canDrag ? 'true' : undefined}
          data-clicky-position={position ? 'custom' : 'default'}
          style={positionStyle}
          className={cn(
            'pointer-events-auto absolute flex flex-row items-end gap-2',
            !position && defaultLauncherPosition,
            dragging && 'select-none',
          )}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onFocus={handleFocus}
          onBlur={handleBlur}
        >
          {canShowBubble && bubbleVisible && (
            <div
              role="button"
              tabIndex={0}
              aria-label="Abrir chat con Clicky desde el saludo"
              onClick={openChat}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  openChat()
                }
              }}
              className={cn(
                'pointer-events-auto relative w-[196px] cursor-pointer rounded-[20px] border border-[#E2EBF8] bg-white p-3.5 pr-8 text-left text-[#0B1730] shadow-[0_12px_30px_rgba(0,0,0,0.16)] outline-none transition-colors hover:border-[#BFD7FF] focus-visible:ring-2 focus-visible:ring-[#3478FF] focus-visible:ring-offset-2 sm:mb-[72px] sm:w-[248px] sm:p-4 sm:pr-9',
                bubbleLeaving ? 'click-bubble-out' : 'click-bubble-in',
              )}
            >
              <p className="text-sm font-bold leading-snug sm:text-base">
                {isAdminWelcome && greetingName
                  ? <>¡Hola, {greetingName}! <span aria-hidden="true">👋</span> Soy Clicky.</>
                  : <>¡Hola! <span aria-hidden="true">👋</span> Soy Clicky.</>}
              </p>
              <p className="mt-1 text-xs font-medium leading-relaxed text-[#7185A5] sm:text-sm">
                {isAdminWelcome
                  ? '¿Te doy una mano con la gestión de tu institución?'
                  : verticalHint
                    ? `¿Querés ver cómo ClassClick ${verticalHint.charAt(0).toUpperCase()}${verticalHint.slice(1)} ayuda a tu institución?`
                    : '¿Administrás una escuela, un club, un gimnasio o un natatorio?'}
              </p>
              <span
                aria-hidden="true"
                className="absolute -right-[6px] bottom-6 h-3 w-3 rotate-45 border-r border-t border-[#E2EBF8] bg-white"
              />
              <button
                type="button"
                aria-label="Cerrar bienvenida de Clicky"
                onClick={(event) => {
                  event.stopPropagation()
                  dismissBubble()
                }}
                className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-[#7185A5] transition hover:bg-[#EDF3FC] hover:text-[#1762FF]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="click-widget-enter group relative">
            <button
              ref={robotRef}
              type="button"
              onClick={handleLauncherClick}
              onPointerDown={canDrag ? handleRobotPointerDown : undefined}
              onPointerMove={canDrag ? handleRobotPointerMove : undefined}
              onPointerUp={canDrag ? handleRobotPointerUp : undefined}
              onPointerCancel={canDrag ? handleRobotPointerCancel : undefined}
              onLostPointerCapture={canDrag ? handleRobotLostPointerCapture : undefined}
              data-clicky-position={position ? 'custom' : 'default'}
              aria-label="Abrir chat con Clicky"
              title={canDrag ? 'Arrastrá a Clicky para moverlo. Clic para abrir el asistente.' : undefined}
              className={cn(
                'click-robot-launcher pointer-events-auto group relative block rounded-[28px] outline-none transition-transform duration-300 hover:-rotate-2 hover:scale-105 focus-visible:scale-105 focus-visible:ring-2 focus-visible:ring-[#3478FF] focus-visible:ring-offset-4',
                launcherSize,
                canDrag && 'touch-none cursor-grab active:cursor-grabbing',
                dragging && 'scale-105 transition-none',
              )}
            >
              <span className="click-widget-float block h-full w-full drop-shadow-[0_16px_30px_rgba(7,27,52,0.18)]">
                <ClickMascot size={200} animated wave={waving} className="h-full w-full" />
              </span>
              <span aria-hidden="true" className="click-cliky-shadow" />
            </button>

            {canDrag && position && (
              <button
                type="button"
                aria-label="Restablecer posición de Clicky"
                title="Restablecer posición"
                onClick={(event) => {
                  event.stopPropagation()
                  resetPosition()
                }}
                className="pointer-events-auto absolute -right-1.5 -top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 opacity-0 shadow-md transition hover:border-[#BFD7FF] hover:text-[#1762FF] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3478FF] group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
