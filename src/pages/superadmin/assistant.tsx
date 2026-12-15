import { useState } from 'react'
import {
  Activity,
  BookOpen,
  Bot,
  Building2,
  Cog,
  Database,
  LifeBuoy,
  MessageSquareText,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Tabs } from '@/components/ui/tabs'
import { ClickMascot } from '@/features/assistant/components/click-mascot'
import { AuditTab } from '@/features/superadmin/assistant/audit-tab'
import { CompaniesTab } from '@/features/superadmin/assistant/companies-tab'
import { ConversationsTab } from '@/features/superadmin/assistant/conversations-tab'
import { KnowledgeTab } from '@/features/superadmin/assistant/knowledge-tab'
import { OverviewTab } from '@/features/superadmin/assistant/overview-tab'
import { ProvidersTab } from '@/features/superadmin/assistant/providers-tab'
import { SettingsTab } from '@/features/superadmin/assistant/settings-tab'
import { StatisticsTab } from '@/features/superadmin/assistant/statistics-tab'
import { SupportTab } from '@/features/superadmin/assistant/support-tab'
import type { AdminTab } from '@/features/superadmin/assistant/types'
import { cn } from '@/lib/utils'

const TABS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Resumen', icon: <Activity className="h-3.5 w-3.5" /> },
  { id: 'settings', label: 'Configuración', icon: <Cog className="h-3.5 w-3.5" /> },
  { id: 'companies', label: 'Instituciones', icon: <Building2 className="h-3.5 w-3.5" /> },
  { id: 'providers', label: 'Proveedores IA', icon: <Bot className="h-3.5 w-3.5" /> },
  { id: 'knowledge', label: 'Base de ayuda', icon: <BookOpen className="h-3.5 w-3.5" /> },
  { id: 'conversations', label: 'Conversaciones', icon: <MessageSquareText className="h-3.5 w-3.5" /> },
  { id: 'support', label: 'Soporte', icon: <LifeBuoy className="h-3.5 w-3.5" /> },
  { id: 'statistics', label: 'Estadísticas', icon: <Activity className="h-3.5 w-3.5" /> },
  { id: 'audit', label: 'Auditoría', icon: <Database className="h-3.5 w-3.5" /> },
]

const SECTIONS: { id: string; label: string; tabs: AdminTab[] }[] = [
  { id: 'summary', label: 'Resumen', tabs: ['overview', 'statistics'] },
  { id: 'companies', label: 'Empresas', tabs: ['companies'] },
  { id: 'settings', label: 'Configuración', tabs: ['settings', 'providers', 'knowledge'] },
  { id: 'history', label: 'Historial', tabs: ['conversations', 'support', 'audit'] },
]

export function SuperAdminAssistantPage() {
  const [section, setSection] = useState('summary')
  const [tab, setTab] = useState<AdminTab>('overview')
  const activeSection = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0]
  const visibleTabs = TABS.filter((t) => activeSection.tabs.includes(t.id))

  function selectSection(nextSection: string) {
    const found = SECTIONS.find((s) => s.id === nextSection)
    if (!found) return
    setSection(nextSection)
    if (!found.tabs.includes(tab)) setTab(found.tabs[0])
  }

  return (
    <div className="space-y-5 pb-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-5 text-white shadow-xl sm:p-6">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-[#F8FBFF] p-0.5 shadow-lg">
                  <ClickMascot variant="face" size={36} className="h-full w-full" />
                </span>
                <h1 className="text-xl font-black tracking-tight sm:text-2xl">Clicky Â· Asistente ClassClick</h1>
              </div>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
                Configuración global, proveedores de IA, base de conocimiento, conversaciones y trazabilidad.
              </p>
            </div>
            <Badge variant="info" className="border border-white/10 bg-white/10 text-blue-100">Solo SuperAdmin</Badge>
          </div>

          <Tabs
            className="mt-4"
            ariaLabel="Secciones Clicky"
            items={SECTIONS.map((sectionItem) => ({ id: sectionItem.id, label: sectionItem.label }))}
            value={section}
            onChange={selectSection}
          />

          <div className="mt-2 flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
            {visibleTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition',
                  tab === item.id ? 'bg-white text-slate-900 shadow' : 'bg-white/5 text-slate-300 hover:bg-white/10',
                )}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'overview' && <OverviewTab onTabChange={(nextTab) => {
        setTab(nextTab)
        const nextSection = SECTIONS.find((s) => s.tabs.includes(nextTab))
        if (nextSection) setSection(nextSection.id)
      }} />}
      {tab === 'settings' && <SettingsTab />}
      {tab === 'providers' && <ProvidersTab />}
      {tab === 'companies' && <CompaniesTab />}
      {tab === 'knowledge' && <KnowledgeTab />}
      {tab === 'conversations' && <ConversationsTab />}
      {tab === 'support' && <SupportTab />}
      {tab === 'statistics' && <StatisticsTab />}
      {tab === 'audit' && <AuditTab />}
    </div>
  )
}
