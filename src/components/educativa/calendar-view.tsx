import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { isHttpsUrl, isRemoteModality, modalityLabel } from './calendar-utils'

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
  /** Campos que expone /academic/schedule para clases recurrentes. */
  classId?: string | null
  subjectName?: string | null
  roomName?: string | null
  teacherName?: string | null
  modality?: number | string | null
  externalUrl?: string | null
  status?: string | null
  date?: string | null
  siteId?: string | null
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

export function EducativaCalendarView({ items, onManage, manageLabel = 'Gestionar clase' }: {
  items: CalendarItem[]
  onManage?: (item: CalendarItem) => void
  manageLabel?: string
}) {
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
            {dayItems.map((item, index) => {
              const label = modalityLabel(item.modality)
              const remote = isRemoteModality(item.modality)
              const link = remote && isHttpsUrl(item.externalUrl) ? item.externalUrl : null
              const details = [item.subjectName, item.teacherName, item.roomName ?? item.location].filter(Boolean)
              return (
                <div key={`${item.type}-${item.classId ?? item.id ?? index}-${item.startsAtUtc}`} className="min-w-0 px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words font-bold text-slate-800 dark:text-slate-100">{item.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.isAllDay ? 'Todo el día' : new Date(item.startsAtUtc).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                        {item.endsAtUtc && !item.isAllDay ? ` - ${new Date(item.endsAtUtc).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}` : ''}
                        {details.length > 0 ? ` · ${details.join(' · ')}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {label && <Badge variant={remote ? 'violet' : 'default'}>{label}</Badge>}
                      <Badge variant={typeVariant(item.type) as 'default' | 'info' | 'warning' | 'danger' | 'success' | 'violet'}>
                        {typeLabel[item.type] ?? item.type}
                      </Badge>
                    </div>
                  </div>
                  {(link || (onManage && item.classId)) && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {link && (
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1 break-all rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-300"
                        >
                          Abrir enlace externo
                        </a>
                      )}
                      {onManage && item.classId && (
                        <Button size="sm" variant="outline" onClick={() => onManage(item)}>{manageLabel}</Button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </Card>
      ))}
    </div>
  )
}
