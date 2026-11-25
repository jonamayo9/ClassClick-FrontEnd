import type { PlanContent } from '@/content/site'
import { plans as planContent } from '@/content/site'

export type DivisionTheme = 'educativa' | 'deportiva' | 'fitness' | 'natatorios'

export interface DivisionThemeStyles {
  eyebrow: string
  accentText: string
  accentLightText: string
  iconTile: string
  gradientText: string
  primaryButton: string
  secondaryButton: string
  cardBorder: string
  cardHover: string
  cardGlow: string
  softBadge: string
  check: string
  line: string
  glow: string
  focusRing: string
}

const buttonBase =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-[9px] px-5 py-2.5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-cc-bg'

export const divisionStyles: Record<DivisionTheme, DivisionThemeStyles> = {
  educativa: {
    eyebrow: 'border-cc-blue/25 bg-cc-blue/10 text-cc-blue-light',
    accentText: 'text-cc-blue',
    accentLightText: 'text-cc-blue-light',
    iconTile: 'border-cc-blue/25 bg-cc-blue/10 text-cc-blue-light',
    gradientText: 'bg-[linear-gradient(92deg,#32B9FF_0%,#008CFF_100%)] bg-clip-text text-transparent',
    primaryButton: `${buttonBase} bg-[linear-gradient(135deg,#0069D9_0%,#00A8FF_100%)] text-white shadow-[0_14px_38px_-16px_rgba(0,140,255,0.8)] hover:brightness-110 focus-visible:ring-cc-blue-light`,
    secondaryButton: `${buttonBase} border border-cc-blue/45 bg-white/[0.02] text-white hover:border-cc-blue hover:bg-cc-blue/10 focus-visible:ring-cc-blue-light`,
    cardBorder: 'border-cc-blue/35',
    cardHover: 'hover:border-cc-blue/70',
    cardGlow: 'hover:shadow-[0_24px_70px_-38px_rgba(0,140,255,0.7)]',
    softBadge: 'border-cc-blue/20 bg-cc-blue/[0.07] text-cc-blue-light',
    check: 'bg-cc-blue/15 text-cc-blue-light',
    line: 'via-cc-blue/60',
    glow: 'bg-[radial-gradient(circle,rgba(0,140,255,0.22),transparent_68%)]',
    focusRing: 'focus-visible:ring-cc-blue-light',
  },
  deportiva: {
    eyebrow: 'border-cc-green/25 bg-cc-green/10 text-cc-green-bright',
    accentText: 'text-cc-green',
    accentLightText: 'text-cc-green-bright',
    iconTile: 'border-cc-green/25 bg-cc-green/10 text-cc-green-bright',
    gradientText: 'bg-[linear-gradient(92deg,#00E6B2_0%,#00CFA5_100%)] bg-clip-text text-transparent',
    primaryButton: `${buttonBase} bg-[linear-gradient(135deg,#009E88_0%,#00D7B2_100%)] text-[#02231e] shadow-[0_14px_38px_-16px_rgba(0,207,165,0.75)] hover:brightness-110 focus-visible:ring-cc-green-bright`,
    secondaryButton: `${buttonBase} border border-cc-green/45 bg-white/[0.02] text-white hover:border-cc-green hover:bg-cc-green/10 focus-visible:ring-cc-green-bright`,
    cardBorder: 'border-cc-green/35',
    cardHover: 'hover:border-cc-green/70',
    cardGlow: 'hover:shadow-[0_24px_70px_-38px_rgba(0,207,165,0.65)]',
    softBadge: 'border-cc-green/20 bg-cc-green/[0.07] text-cc-green-bright',
    check: 'bg-cc-green/15 text-cc-green-bright',
    line: 'via-cc-green/60',
    glow: 'bg-[radial-gradient(circle,rgba(0,207,165,0.18),transparent_68%)]',
    focusRing: 'focus-visible:ring-cc-green-bright',
  },
  fitness: {
    eyebrow: 'border-cc-violet/30 bg-cc-violet/10 text-cc-violet-bright',
    accentText: 'text-cc-violet',
    accentLightText: 'text-cc-violet-bright',
    iconTile: 'border-cc-violet/30 bg-cc-violet/10 text-cc-violet-bright',
    gradientText: 'bg-[linear-gradient(92deg,#C4B5FD_0%,#8B5CF6_100%)] bg-clip-text text-transparent',
    primaryButton: `${buttonBase} bg-[linear-gradient(135deg,#7C3AED_0%,#A855F7_100%)] text-white shadow-[0_14px_38px_-16px_rgba(139,92,246,0.75)] hover:brightness-110 focus-visible:ring-cc-violet-bright`,
    secondaryButton: `${buttonBase} border border-cc-violet/45 bg-white/[0.02] text-white hover:border-cc-violet hover:bg-cc-violet/10 focus-visible:ring-cc-violet-bright`,
    cardBorder: 'border-cc-violet/35',
    cardHover: 'hover:border-cc-violet/70',
    cardGlow: 'hover:shadow-[0_24px_70px_-38px_rgba(139,92,246,0.65)]',
    softBadge: 'border-cc-violet/25 bg-cc-violet/[0.08] text-cc-violet-bright',
    check: 'bg-cc-violet/15 text-cc-violet-bright',
    line: 'via-cc-violet/60',
    glow: 'bg-[radial-gradient(circle,rgba(139,92,246,0.2),transparent_68%)]',
    focusRing: 'focus-visible:ring-cc-violet-bright',
  },
  natatorios: {
    eyebrow: 'border-cc-cyan/30 bg-cc-cyan/10 text-cc-cyan-bright',
    accentText: 'text-cc-cyan',
    accentLightText: 'text-cc-cyan-bright',
    iconTile: 'border-cc-cyan/30 bg-cc-cyan/10 text-cc-cyan-bright',
    gradientText: 'bg-[linear-gradient(92deg,#67E8F9_0%,#06B6D4_100%)] bg-clip-text text-transparent',
    primaryButton: `${buttonBase} bg-[linear-gradient(135deg,#0891B2_0%,#22D3EE_100%)] text-[#04252b] shadow-[0_14px_38px_-16px_rgba(34,211,238,0.7)] hover:brightness-110 focus-visible:ring-cc-cyan-bright`,
    secondaryButton: `${buttonBase} border border-cc-cyan/45 bg-white/[0.02] text-white hover:border-cc-cyan hover:bg-cc-cyan/10 focus-visible:ring-cc-cyan-bright`,
    cardBorder: 'border-cc-cyan/35',
    cardHover: 'hover:border-cc-cyan/70',
    cardGlow: 'hover:shadow-[0_24px_70px_-38px_rgba(34,211,238,0.6)]',
    softBadge: 'border-cc-cyan/25 bg-cc-cyan/[0.08] text-cc-cyan-bright',
    check: 'bg-cc-cyan/15 text-cc-cyan-bright',
    line: 'via-cc-cyan/60',
    glow: 'bg-[radial-gradient(circle,rgba(34,211,238,0.18),transparent_68%)]',
    focusRing: 'focus-visible:ring-cc-cyan-bright',
  },
}

export const plans: PlanContent[] = planContent
