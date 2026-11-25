import { useId } from 'react'
import { cn } from '@/lib/utils'

interface ClickMascotProps {
  className?: string
  size?: number
  animated?: boolean
  wave?: boolean
  mood?: 'happy' | 'thinking'
  variant?: 'full' | 'face'
}

export function ClickMascot({
  className,
  size = 48,
  animated = false,
  wave = false,
  variant = 'full',
}: ClickMascotProps) {
  const uid = useId().replace(/:/g, '')
  const ids = {
    head: `${uid}-head`,
    ear: `${uid}-ear`,
    screen: `${uid}-screen`,
    body: `${uid}-body`,
    arm: `${uid}-arm`,
    glow: `${uid}-glow`,
    shade: `${uid}-shade`,
    reflection: `${uid}-reflection`,
  }

  const waveClass = wave && animated ? 'click-robot-wave' : undefined
  const blinkClass = animated ? 'click-robot-blink' : undefined

  const defs = (
    <defs>
      <linearGradient id={ids.head} x1="58" y1="24" x2="148" y2="100" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FFFFFF" />
        <stop offset="0.34" stopColor="#F8FBFF" />
        <stop offset="0.72" stopColor="#EAF1FA" />
        <stop offset="1" stopColor="#D6E2F2" />
      </linearGradient>

      <linearGradient id={ids.ear} x1="35" y1="53" x2="47" y2="82" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F8FBFF" />
        <stop offset="1" stopColor="#CFD9E8" />
      </linearGradient>

      <radialGradient id={ids.screen} cx="0" cy="0" r="1" gradientTransform="translate(100 62) rotate(90) scale(33 54)" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0A2340" />
        <stop offset="0.52" stopColor="#06172B" />
        <stop offset="1" stopColor="#020B19" />
      </radialGradient>

      <radialGradient id={ids.body} cx="0" cy="0" r="1" gradientTransform="translate(84 128) rotate(57) scale(74 84)" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FFFFFF" />
        <stop offset="0.48" stopColor="#F8FBFF" />
        <stop offset="0.8" stopColor="#E3ECF7" />
        <stop offset="1" stopColor="#C8D5E6" />
      </radialGradient>

      <linearGradient id={ids.arm} x1="45" y1="118" x2="54" y2="172" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FFFFFF" />
        <stop offset="0.58" stopColor="#F8FBFF" />
        <stop offset="1" stopColor="#DCE7F5" />
      </linearGradient>

      <linearGradient id={ids.shade} x1="100" y1="76" x2="100" y2="102" gradientUnits="userSpaceOnUse">
        <stop stopColor="#A9BAD0" stopOpacity="0" />
        <stop offset="1" stopColor="#A9BAD0" stopOpacity="0.34" />
      </linearGradient>

      <linearGradient id={ids.reflection} x1="68" y1="37" x2="128" y2="83" gradientUnits="userSpaceOnUse">
        <stop stopColor="#78BEFF" stopOpacity="0.28" />
        <stop offset="0.58" stopColor="#78BEFF" stopOpacity="0.05" />
        <stop offset="1" stopColor="#78BEFF" stopOpacity="0" />
      </linearGradient>

      <filter id={`${uid}-shadow`} x="-35%" y="-35%" width="170%" height="190%">
        <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#8FA8C4" floodOpacity="0.22" />
      </filter>

      <filter id={`${uid}-glow`} x="-120%" y="-120%" width="340%" height="340%">
        <feGaussianBlur stdDeviation="4.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      <filter id={`${uid}-soft`} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="6" />
      </filter>

      <clipPath id={`${uid}-head-clip`}>
        <rect x="44" y="22" width="112" height="78" rx="32" />
      </clipPath>
    </defs>
  )

  const antenna = (
    <g className={waveClass ? 'click-robot-antenna' : undefined}>
      <circle cx="100" cy="9" r="15" fill="#59E5F7" fillOpacity="0.2" filter={`url(#${uid}-soft)`} />
      <rect x="97.5" y="9" width="5" height="19" rx="2.5" fill="#F8FBFF" stroke="#CFD9E8" strokeWidth="1.2" />
      <circle cx="100" cy="8" r="5.2" fill="#59E5F7" stroke="#EAF7FF" strokeWidth="1.2" filter={`url(#${uid}-glow)`} />
      <circle cx="98.6" cy="6.4" r="1.35" fill="#FFFFFF" fillOpacity="0.9" />
    </g>
  )

  const head = (
    <g className={waveClass ? 'click-robot-head' : undefined}>
      <rect x="35" y="50" width="14" height="35" rx="7" fill={`url(#${ids.ear})`} stroke="#CFD9E8" strokeWidth="1.4" />
      <path d="M39 59h6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.85" />
      <path d="M39 66h5" stroke="#4A9BFF" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.35" />
      <rect x="151" y="50" width="14" height="35" rx="7" fill={`url(#${ids.ear})`} stroke="#CFD9E8" strokeWidth="1.4" />
      <path d="M155 59h6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.85" />
      <path d="M156 66h5" stroke="#4A9BFF" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.35" />

      <rect
        x="44"
        y="22"
        width="112"
        height="78"
        rx="32"
        fill={`url(#${ids.head})`}
        stroke="#CFD9E8"
        strokeWidth="1.8"
        filter={`url(#${uid}-shadow)`}
      />

      <g clipPath={`url(#${uid}-head-clip)`}>
        <rect x="44" y="75" width="112" height="25" fill={`url(#${ids.shade})`} />
        <path d="M54 30c12-7 27-9 43-8" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeOpacity="0.95" />
        <path d="M141 29c3 2 6 5 8 8" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.48" />
      </g>

      <rect x="56" y="34" width="88" height="54" rx="23" fill={`url(#${ids.screen})`} stroke="#020B19" strokeWidth="2.2" />
      <rect x="58" y="36" width="84" height="50" rx="21" stroke="#1762FF" strokeOpacity="0.18" strokeWidth="1.2" />
      <path d="M65 42c7-5 17-6 28-6" stroke={`url(#${ids.reflection})`} strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="100" cy="41" rx="31" ry="7" fill="#78BEFF" fillOpacity="0.09" filter={`url(#${uid}-soft)`} />

      <g className="click-robot-happy-eyes">
        <path d="M78 59c3.5-6 9.5-6 13 0" stroke="#59E5F7" strokeWidth="4" strokeLinecap="round" />
        <path d="M109 59c3.5-6 9.5-6 13 0" stroke="#59E5F7" strokeWidth="4" strokeLinecap="round" />
      </g>

      <g className={cn('click-robot-idle-eyes', blinkClass)}>
        <ellipse cx="84" cy="57" rx="7" ry="9" fill="#59E5F7" fillOpacity="0.34" filter={`url(#${uid}-glow)`} />
        <ellipse cx="116" cy="57" rx="7" ry="9" fill="#59E5F7" fillOpacity="0.34" filter={`url(#${uid}-glow)`} />
        <rect x="78" y="49" width="12" height="15" rx="6" fill="#59E5F7" />
        <rect x="110" y="49" width="12" height="15" rx="6" fill="#59E5F7" />
        <circle cx="81.5" cy="52.5" r="2" fill="#FFFFFF" fillOpacity="0.92" />
        <circle cx="113.5" cy="52.5" r="2" fill="#FFFFFF" fillOpacity="0.92" />
      </g>

      <path d="M92 71c3.3 3.2 12.7 3.2 16 0" stroke="#59E5F7" strokeWidth="3" strokeLinecap="round" />
      <circle cx="70" cy="69" r="3" fill="#59E5F7" fillOpacity="0.12" />
      <circle cx="130" cy="69" r="3" fill="#59E5F7" fillOpacity="0.12" />
    </g>
  )

  if (variant === 'face') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="28 0 144 108"
        fill="none"
        role="img"
        aria-label="Clicky, el asistente virtual de ClassClick"
        className={cn('shrink-0 overflow-visible', waveClass, className)}
      >
        {defs}
        {antenna}
        {head}
      </svg>
    )
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 220"
      fill="none"
      role="img"
      aria-label="Clicky, el asistente virtual de ClassClick"
      className={cn('shrink-0 overflow-visible', waveClass, className)}
    >
      {defs}
      {antenna}

      <g>
        <g transform="rotate(6 49 136)">
          <rect x="40" y="118" width="18" height="50" rx="9" fill={`url(#${ids.arm})`} stroke="#CFD9E8" strokeWidth="1.4" />
          <path d="M45 127v14" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.9" />
          <circle cx="49" cy="170" r="10" fill="#F8FBFF" stroke="#CFD9E8" strokeWidth="1.5" />
          <path d="M44.5 168.5c2.4-2.4 6.6-2.4 9 0" stroke="#3478FF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.5" />
        </g>

        <g className="click-robot-wave-arm">
          <g transform="rotate(-6 151 136)">
            <rect x="142" y="118" width="18" height="50" rx="9" fill={`url(#${ids.arm})`} stroke="#CFD9E8" strokeWidth="1.4" />
            <path d="M151 127v14" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.9" />
            <circle cx="151" cy="170" r="10" fill="#F8FBFF" stroke="#CFD9E8" strokeWidth="1.5" />
            <path d="M146.5 168.5c2.4-2.4 6.6-2.4 9 0" stroke="#3478FF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.5" />
          </g>
        </g>
      </g>

      <rect x="88" y="96" width="24" height="16" rx="7" fill="#EAF1FA" stroke="#CFD9E8" strokeWidth="1.4" />
      <path d="M92 99v7" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.9" />

      <path
        d="M100 107c-17 0-31 12-35 29-4 18 7 36 23 43 8 3 16 3 24 0 16-7 27-25 23-43-4-17-18-29-35-29z"
        fill={`url(#${ids.body})`}
        stroke="#CFD9E8"
        strokeWidth="1.8"
        filter={`url(#${uid}-shadow)`}
      />
      <path d="M78 122c5-6 12-9 20-10" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeOpacity="0.9" />
      <path d="M70 145c-1 8 1 16 6 23" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.5" />

      <circle cx="100" cy="147" r="16" fill="#F8FBFF" stroke="#DCE6F5" strokeWidth="1.4" />
      <circle cx="100" cy="147" r="11" fill="#1762FF" />
      <circle cx="100" cy="147" r="7" fill="#59E5F7" fillOpacity="0.4" filter={`url(#${uid}-glow)`} />
      <circle cx="100" cy="147" r="4" fill="#7DEAFF" />
      <circle cx="97.8" cy="144.6" r="1.4" fill="#FFFFFF" fillOpacity="0.95" />

      <path d="M87 181h26" stroke="#C8D5E6" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.72" />
      <circle cx="68" cy="162" r="2.2" fill="#3478FF" fillOpacity="0.22" />
      <circle cx="132" cy="162" r="2.2" fill="#3478FF" fillOpacity="0.22" />

      {head}
    </svg>
  )
}
