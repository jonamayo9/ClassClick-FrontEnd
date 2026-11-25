import { cn } from '@/lib/utils'
import { shiftMonthIso, addDaysIso, startOfWeekIso, monthRangeLabel, isoToDate } from './calendar-utils'

const WEEKDAY_HEADERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

interface MiniCalendarProps {
  anchor: string
  today: string
  selectedDay: string
  countsByDate: Map<string, number>
  onSelectDay: (date: string) => void
  onShiftMonth: (anchor: string) => void
}

export function MiniCalendar({
  anchor,
  today,
  selectedDay,
  countsByDate,
  onSelectDay,
  onShiftMonth,
}: MiniCalendarProps) {
  const gridStart = startOfWeekIso(`${anchor.slice(0, 8)}01`)
  const anchorMonth = isoToDate(anchor).getMonth()
  const cells = Array.from({ length: 42 }, (_, index) => addDaysIso(gridStart, index))

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900/60">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onShiftMonth(shiftMonthIso(anchor, -1))}
          className="rounded-lg px-2 py-1 text-sm text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          aria-label="Mes anterior"
        >
          ‹
        </button>
        <span className="text-xs font-bold capitalize text-slate-700 dark:text-slate-200">
          {monthRangeLabel(anchor)}
        </span>
        <button
          type="button"
          onClick={() => onShiftMonth(shiftMonthIso(anchor, 1))}
          className="rounded-lg px-2 py-1 text-sm text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          aria-label="Mes siguiente"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {WEEKDAY_HEADERS.map((label, index) => (
          <span key={`${label}-${index}`} className="py-1 text-center text-[10px] font-bold text-slate-400">
            {label}
          </span>
        ))}

        {cells.map((day) => {
          const date = isoToDate(day)
          const outside = date.getMonth() !== anchorMonth
          const count = countsByDate.get(day) ?? 0

          return (
            <button
              key={day}
              type="button"
              onClick={() => onSelectDay(day)}
              className={cn(
                'relative flex h-7 flex-col items-center justify-center rounded-md text-[11px] font-medium transition',
                outside ? 'text-slate-300 dark:text-slate-600' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                day === selectedDay && 'bg-[#3478FF] text-white hover:bg-[#3478FF]',
                day === today && day !== selectedDay && 'ring-1 ring-inset ring-[#3478FF]/60',
              )}
            >
              {date.getDate()}
              {count > 0 && (
                <span
                  className={cn(
                    'absolute bottom-0.5 h-1 w-1 rounded-full',
                    day === selectedDay ? 'bg-white' : 'bg-cyan-500',
                  )}
                />
              )}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => onSelectDay(today)}
        className="mt-2 w-full rounded-lg border border-slate-200 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        Ir a hoy
      </button>
    </div>
  )
}


