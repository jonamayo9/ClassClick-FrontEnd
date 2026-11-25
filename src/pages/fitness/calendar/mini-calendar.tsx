import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  monthGridDates,
  shiftMonthIso,
} from './occurrences'

const WEEKDAY_HEADERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

interface MiniCalendarProps {
  anchor: string
  selectedDay: string
  today: string
  daysWithEvents: Set<string>
  onMonthChange: (iso: string) => void
  onSelectDay: (iso: string) => void
}

export function MiniCalendar({
  anchor,
  selectedDay,
  today,
  daysWithEvents,
  onMonthChange,
  onSelectDay,
}: MiniCalendarProps) {
  const cells = monthGridDates(anchor)
  const anchorDate = new Date(Number(anchor.slice(0, 4)), Number(anchor.slice(5, 7)) - 1, 1)
  const label = anchorDate.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
  const currentMonth = anchorDate.getMonth()

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900/60 sm:p-4">
      <div className="mb-2 flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          aria-label="Mes anterior"
          onClick={() => onMonthChange(shiftMonthIso(anchor, -1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <p className="text-sm font-bold capitalize text-slate-800 dark:text-slate-100">{label}</p>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Mes siguiente"
          onClick={() => onMonthChange(shiftMonthIso(anchor, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-0.5 text-center">
        {WEEKDAY_HEADERS.map((header) => (
          <span key={header} className="py-1 text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
            {header}
          </span>
        ))}
        {cells.map((cell) => {
          const cellDate = new Date(
            Number(cell.slice(0, 4)),
            Number(cell.slice(5, 7)) - 1,
            Number(cell.slice(8, 10)),
          )
          const outside = cellDate.getMonth() !== currentMonth
          const isToday = cell === today
          const isSelected = cell === selectedDay
          const hasEvents = daysWithEvents.has(cell)
          return (
            <button
              key={cell}
              type="button"
              onClick={() => onSelectDay(cell)}
              className={cn(
                'relative flex h-8 items-center justify-center rounded-lg text-xs font-semibold transition',
                outside ? 'text-slate-300 dark:text-slate-600' : 'text-slate-700 dark:text-slate-200',
                'hover:bg-slate-100 dark:hover:bg-slate-800',
                isToday && 'text-[#2563EB] dark:text-[#3B9EFF]',
                isSelected && 'bg-[#3478FF] text-white hover:bg-[#3478FF]',
              )}
            >
              {cellDate.getDate()}
              {hasEvents && !isSelected && (
                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#3B9EFF]" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}


