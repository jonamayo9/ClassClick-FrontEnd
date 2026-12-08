import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

interface LazyMountProps {
  children: ReactNode
  /** Alto reservado mientras el bloque está fuera del viewport (evita CLS). */
  minHeight?: number | string
  /** Se anticipa el montaje antes de entrar exactamente en pantalla. */
  rootMargin?: string
  className?: string
  fallback?: ReactNode
  /** Notifica cuando el bloque pasa a estar cerca del viewport. */
  onVisible?: () => void
}

/**
 * Monta un bloque costoso (gráficos, tablas secundarias) sólo cuando está por
 * entrar en viewport. Si el navegador no soporta IntersectionObserver, monta
 * después del primer idle para no romper la funcionalidad.
 */
export function LazyMount({
  children,
  minHeight = 300,
  rootMargin = '240px',
  className,
  fallback,
  onVisible,
}: LazyMountProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)
  const onVisibleRef = useRef(onVisible)

  useEffect(() => {
    onVisibleRef.current = onVisible
  }, [onVisible])

  useEffect(() => {
    if (mounted) return
    const element = containerRef.current
    if (!element) return

    if (typeof IntersectionObserver === 'undefined') {
      const timer = window.setTimeout(() => {
        onVisibleRef.current?.()
        setMounted(true)
      }, 250)
      return () => window.clearTimeout(timer)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onVisibleRef.current?.()
          setMounted(true)
          observer.disconnect()
        }
      },
      { rootMargin },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [mounted, rootMargin])

  const placeholderStyle: CSSProperties | undefined = mounted ? undefined : { minHeight }

  return (
    <div ref={containerRef} className={className} style={placeholderStyle}>
      {mounted ? children : (fallback ?? <div className="h-full w-full animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" style={{ minHeight }} aria-hidden="true" />)}
    </div>
  )
}
