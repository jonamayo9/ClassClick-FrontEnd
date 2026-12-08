import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'

export interface CalendarItem {
  id?: string | null
  type: string
  title: string
  startsAtUtc: string
  endsAtUtc?: string | null
  isAllDay?: boolean
  location?: string | null
  commissionId?: string | null
  commissionSubjectId?: string | null
}

const typeLabel: Record<string, string> = {
  class: 'Clase',
  exam: 'Examen',
  assignment: 'Tarea',
  event: 'Evento',
  'academic-holiday': 'Feriado',
  'academic-recess': 'Receso',
  'academic-examdate': 'Examen',
  'academic-importantdate': 'Fecha importante',
}

const typeVariant = (type: string) => {
  if (type === 'exam') return 'danger'
  if (type === 'assignment') return 'warning'
  if (type === 'event') return 'violet'
  if (type === 'class') return 'info'
  return 'default'
}

export function EducativaCalendarView({ items }: { items: CalendarItem[] }) {
  if (items.length === 0)
    return <Card><EmptyState icon="🗓️" title="Sin eventos" description="No hay eventos en el rango seleccionado." /></Card>

  const groups = items.reduce<Record<string, CalendarItem[]>>((acc, item) => {
    const key = new Date(item.startsAtUtc).toLocaleDateString('es-AR', { weekday: 'long', day: '2-digit', month: 'long' })
    acc[key] = acc[key] ?? []
    acc[key].push(item)
    return acc
  }, {})

  return (
    <div className="space-y-4">
      {Object.entries(groups).map(([day, dayItems]) => (
        <Card key={day} className="overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-black uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            {day}
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {dayItems.map((item, index) => (
              <div key={`${item.type}-${item.id ?? index}-${item.startsAtUtc}`} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-100">{item.title}</p>
                  <p className="text-xs text-slate-500">
                    {item.isAllDay ? 'Todo el día' : new Date(item.startsAtUtc).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                    {item.endsAtUtc && !item.isAllDay ? ` - ${new Date(item.endsAtUtc).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}` : ''}
                    {item.location ? ` · ${item.location}` : ''}
                  </p>
                </div>
                <Badge variant={typeVariant(item.type) as 'default' | 'info' | 'warning' | 'danger' | 'success' | 'violet'}>
                  {typeLabel[item.type] ?? item.type}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}
