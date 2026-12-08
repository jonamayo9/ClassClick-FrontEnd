import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

let openDialogs = 0
let previousBodyOverflow = ''
const dialogStack: symbol[] = []

function visibleFocusable(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true' && el.offsetParent !== null,
  )
}

/**
 * Comportamiento compartido de diálogos y paneles modales:
 * - Escape cierra solo el diálogo superior de la pila.
 * - Bloquea el scroll del documento mientras haya un diálogo abierto.
 * - Lleva el foco al panel y lo devuelve al elemento previo al cerrar.
 * - Mantiene el foco dentro del panel con Tab / Shift+Tab.
 *
 * `onClose` se guarda en un ref para que los callbacks inline no reinicien
 * el foco ni el bloqueo de scroll en cada render.
 */
export function useDialogBehavior(
  open: boolean,
  onClose: () => void,
  panelRef: RefObject<HTMLElement | null>,
) {
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return

    const id = Symbol('dialog')
    dialogStack.push(id)
    const previouslyFocused = document.activeElement as HTMLElement | null

    if (openDialogs === 0) {
      previousBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    openDialogs += 1

    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current
      if (!panel) return
      const target = panel.querySelector<HTMLElement>('[data-autofocus]') ?? visibleFocusable(panel)[0] ?? panel
      target.focus({ preventScroll: true })
    }, 30)

    function onKeyDown(event: KeyboardEvent) {
      if (dialogStack[dialogStack.length - 1] !== id) return

      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onCloseRef.current()
        return
      }

      if (event.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return

      const focusable = visibleFocusable(panel)
      if (focusable.length === 0) {
        event.preventDefault()
        panel.focus({ preventScroll: true })
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement as HTMLElement | null
      const outside = !active || !panel.contains(active)

      if (event.shiftKey && (active === first || outside)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || outside)) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)

    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKeyDown, true)

      const index = dialogStack.indexOf(id)
      if (index >= 0) dialogStack.splice(index, 1)

      openDialogs = Math.max(0, openDialogs - 1)
      if (openDialogs === 0) document.body.style.overflow = previousBodyOverflow

      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus({ preventScroll: true })
      }
    }
  }, [open, panelRef])
}
