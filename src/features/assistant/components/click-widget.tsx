import { useCallback, useEffect, useRef, useState, type FocusEvent } from 'react'
import { X } from 'lucide-react'
import { ClickMascot } from './click-mascot'
import { AssistantChatView, type ClickyVerticalHint } from './assistant-chat-view'
import { useAssistantConversation } from '../use-assistant-conversation'
import { cn } from '@/lib/utils'

const BUBBLE_DISMISSED_KEY = 'classclick.clicky.bubble.dismissed'

function readBubbleDismissed() {
  if (typeof window === 'undefined') return false
  try {
    return window.sessionStorage.getItem(BUBBLE_DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

function storeBubbleDismissed() {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(BUBBLE_DISMISSED_KEY, '1')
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
  audience?: 'student' | 'admin'
  verticalHint?: ClickyVerticalHint
  className?: string
}

export function ClickWidget({ mode, companySlug, audience, verticalHint, className }: ClickWidgetProps) {
  const isPublic = mode === 'public'
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [bubbleVisible, setBubbleVisible] = useState(false)
  const [bubbleLeaving, setBubbleLeaving] = useState(false)
  const [bubbleHovered, setBubbleHovered] = useState(false)
  const [bubbleSource, setBubbleSource] = useState<'auto' | 'hover' | null>(null)
  const [bubbleDismissed, setBubbleDismissed] = useState(readBubbleDismissed)
  const [canHover, setCanHover] = useState(supportsHover)
  const [viewport, setViewport] = useState({ height: 0, offsetTop: 0, width: 0, keyboardOpen: false })
  const [waving, setWaving] = useState(false)
  const closeTimer = useRef<number | null>(null)
  const hideTimer = useRef<number | null>(null)
  const autoHideTimer = useRef<number | null>(null)
  const cycleTimer = useRef<number | null>(null)
  const waveTimer = useRef<number | null>(null)
  const waveFrame = useRef<number | null>(null)
  const autoShowTimer = useRef<number | null>(null)
  const bubbleStateRef = useRef({ visible: false, open: false, dismissed: readBubbleDismissed() })
  const chat = useAssistantConversation({
    mode,
    companySlug,
    resetKey: mode === 'company' ? companySlug ?? '' : 'public',
  })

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

  const showBubble = useCallback((source: 'auto' | 'hover' = 'auto') => {
    if (!isPublic || bubbleStateRef.current.open || bubbleStateRef.current.dismissed) return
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
  }, [isPublic])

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
    storeBubbleDismissed()
    if (autoShowTimer.current) {
      window.clearTimeout(autoShowTimer.current)
      autoShowTimer.current = null
    }
    if (cycleTimer.current) {
      window.clearInterval(cycleTimer.current)
      cycleTimer.current = null
    }
    hideBubble()
  }, [hideBubble])

  const handlePointerEnter = useCallback(() => {
    if (!canHover) return
    setBubbleHovered(true)
    setBubbleSource('hover')
    if (!bubbleStateRef.current.visible) showBubble('hover')
  }, [canHover, showBubble])

  const handlePointerLeave = useCallback(() => {
    if (!canHover) return
    setBubbleHovered(false)
  }, [canHover])

  const handleFocus = useCallback(() => {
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
    setClosing(false)
    setOpen(true)
    setBubbleVisible(false)
    setBubbleLeaving(false)
    setBubbleSource(null)
    bubbleStateRef.current.visible = false
  }, [])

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
    if (!isPublic || !bubbleVisible || bubbleLeaving || open || bubbleDismissed || bubbleHovered) return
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
    hideBubble,
    isPublic,
    open,
  ])

  useEffect(() => () => clearTimers(), [clearTimers])

  if (mode === 'company' && !companySlug) return null

  const launcherSize = isPublic
    ? 'h-[110px] w-[95px] sm:h-[164px] sm:w-[146px]'
    : 'h-[92px] w-[84px] sm:h-[120px] sm:w-[109px]'
  const launcherPosition = isPublic
    ? 'bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] right-2.5 sm:bottom-[18px] sm:right-7'
    : 'bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] right-4 md:bottom-6 md:right-6'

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
          className={cn('pointer-events-auto absolute flex flex-row items-end gap-2', launcherPosition)}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onFocus={handleFocus}
          onBlur={handleBlur}
        >
          {isPublic && bubbleVisible && (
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
                ¡Hola! <span aria-hidden="true">👋</span> Soy Clicky.
              </p>
              <p className="mt-1 text-xs font-medium leading-relaxed text-[#7185A5] sm:text-sm">
                {verticalHint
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

          <div className="click-widget-enter relative">
            <button
              type="button"
              onClick={openChat}
              aria-label="Abrir chat con Clicky"
              className={cn(
                'click-robot-launcher pointer-events-auto group relative block rounded-[28px] outline-none transition-transform duration-300 hover:-rotate-2 hover:scale-105 focus-visible:scale-105 focus-visible:ring-2 focus-visible:ring-[#3478FF] focus-visible:ring-offset-4',
                launcherSize,
              )}
            >
              <span className="click-widget-float block h-full w-full drop-shadow-[0_16px_30px_rgba(7,27,52,0.18)]">
                <ClickMascot size={200} animated wave={waving} className="h-full w-full" />
              </span>
              <span aria-hidden="true" className="click-cliky-shadow" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
