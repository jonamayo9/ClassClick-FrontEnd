import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTheme } from '@/stores/theme'
import type { NatatoriosDashboardEvolutionPoint } from '@/types/natatorios-dashboard'

interface MembersEvolutionChartProps {
  joined: NatatoriosDashboardEvolutionPoint[]
  left: NatatoriosDashboardEvolutionPoint[]
  loading?: boolean
  error?: boolean
  onPointClick?: (period: string) => void
}

function monthLabel(period: string) {
  const [year, month] = period.split('-').map(Number)
  if (!year || !month) return period
  return new Date(year, month - 1, 1).toLocaleDateString('es-AR', { month: 'short' })
}

export function MembersEvolutionChart({ joined, left, loading, error, onPointClick }: MembersEvolutionChartProps) {
  const resolved = useTheme((state) => state.resolved)
  const isDark = resolved === 'dark'
  const grid = isDark ? 'rgba(148,163,184,0.14)' : '#e2e8f0'
  const axis = isDark ? '#94a3b8' : '#64748b'

  if (loading) {
    return <div className="h-[260px] animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
  }

  if (error) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-xl border border-slate-200 text-xs text-rose-500 dark:border-slate-700">
        No se pudo cargar la evolución de socios.
      </div>
    )
  }

  const data = joined.map((point, index) => ({
    period: point.period,
    label: monthLabel(point.period),
    altas: point.value,
    bajas: left[index]?.value ?? 0,
  }))

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="nat-joined" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 10, fill: axis }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: axis }} axisLine={false} tickLine={false} width={30} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
              background: isDark ? '#0f172a' : '#ffffff',
              fontSize: 12,
            }}
            formatter={(value, name) => [value, name === 'altas' ? 'Altas' : 'Bajas/suspensiones']}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.period ?? ''}
          />
          <Area
            type="monotone"
            dataKey="altas"
            stroke="#8b5cf6"
            strokeWidth={2.5}
            fill="url(#nat-joined)"
            style={onPointClick ? { cursor: 'pointer' } : undefined}
            onClick={(data: any) => {
              const period = data?.payload?.period ?? data?.period
              if (period) onPointClick?.(period)
            }}
          />
          <Area
            type="monotone"
            dataKey="bajas"
            stroke="#94a3b8"
            strokeWidth={2}
            fill="transparent"
            strokeDasharray="4 3"
            style={onPointClick ? { cursor: 'pointer' } : undefined}
            onClick={(data: any) => {
              const period = data?.payload?.period ?? data?.period
              if (period) onPointClick?.(period)
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
