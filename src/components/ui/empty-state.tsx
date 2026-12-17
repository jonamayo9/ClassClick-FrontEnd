import type { ReactNode } from 'react'
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  CircleCheckBig,
  CircleX,
  ClipboardList,
  Compass,
  CreditCard,
  FilePenLine,
  FileSignature,
  FileText,
  FolderOpen,
  Gift,
  GraduationCap,
  History,
  IdCard,
  Inbox,
  Lock,
  Mail,
  Megaphone,
  MessageSquare,
  Package,
  PartyPopper,
  Receipt,
  RefreshCw,
  School,
  Search,
  Shirt,
  ShoppingCart,
  Tags,
  Tent,
  TrendingUp,
  TriangleAlert,
  UserCog,
  UserRound,
  Users,
  UsersRound,
  Waves,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './button'

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: { label: string; onClick: () => void }
  actionClassName?: string
  className?: string
}

// Homologación de iconografía: los emojis históricos de EmptyState se resuelven
// con la librería compartida (lucide-react) sin tocar el contrato del componente.
const LEGACY_EMOJI_ICONS: Record<string, typeof FileText> = {
  '📝': FilePenLine,
  '📚': BookOpen,
  '🧾': Receipt,
  '🎓': GraduationCap,
  '🗓️': CalendarDays,
  '🗓': CalendarDays,
  '✍️': FileSignature,
  '✍': FileSignature,
  '📅': CalendarDays,
  '👥': Users,
  '✅': CircleCheckBig,
  '📄': FileText,
  '📋': ClipboardList,
  '🎉': PartyPopper,
  '📊': BarChart3,
  '🎖️': Award,
  '🎖': Award,
  '🕘': History,
  '💬': MessageSquare,
  '⚠️': TriangleAlert,
  '🏫': School,
  '📘': BookOpen,
  '👨‍👩‍👧': UsersRound,
  '💳': CreditCard,
  '🔒': Lock,
  '🏷️': Tags,
  '🏷': Tags,
  '👕': Shirt,
  '🎪': Tent,
  '👫': UsersRound,
  '🔔': Bell,
  '📣': Megaphone,
  '📢': Megaphone,
  '❌': CircleX,
  '🛒': ShoppingCart,
  '📦': Package,
  '🪪': IdCard,
  '📩': Mail,
  '🗂️': FolderOpen,
  '🗂': FolderOpen,
  '📈': TrendingUp,
  '🧭': Compass,
  '👨‍🏫': UserCog,
  '👤': UserRound,
  '🔄': RefreshCw,
  '🎁': Gift,
  '🧑‍💼': UserCog,
  '📥': Inbox,
  '🔎': Search,
  '🏊': Waves,
  '🧑‍🏫': UserCog,
  '🌊': Waves,
  '🧥': Shirt,
}

function resolveIcon(icon: ReactNode): ReactNode {
  if (typeof icon === 'string') {
    const Icon = LEGACY_EMOJI_ICONS[icon.trim()]
    if (Icon) return <Icon className="h-10 w-10 text-slate-500 dark:text-slate-400" strokeWidth={1.6} aria-hidden="true" />
  }
  return icon
}

export function EmptyState({ icon = '📄', title, description, action, actionClassName, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 text-center', className)}>
      <span className="flex items-center justify-center text-4xl text-slate-500 dark:text-slate-400 [&>svg]:h-10 [&>svg]:w-10">
        {resolveIcon(icon)}
      </span>
      <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">{title}</p>
      {description && <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">{description}</p>}
      {action && (
        <Button size="sm" className={cn('mt-4 bg-violet-600 text-white hover:bg-violet-700', actionClassName)} onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  )
}
