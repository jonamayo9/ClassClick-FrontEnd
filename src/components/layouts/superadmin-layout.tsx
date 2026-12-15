import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  Bot,
  Building2,
  CreditCard,
  FileText,
  HardDrive,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  ScrollText,
  Server,
  Settings,
  ShieldOff,
  TrendingUp,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useAuth } from '@/stores/auth'
import { useTheme } from '@/stores/theme'
import { apiService } from '@/lib/api'
import { NotificationsBell } from '@/components/notifications-bell'
import { useDialogBehavior } from '@/hooks/useDialogBehavior'
import {
  EMPTY_SUPERADMIN_FILTERS,
  SUPERADMIN_RANGE_LABELS,
  SUPERADMIN_VERTICALS,
  SuperAdminFiltersContext,
  type SuperAdminFiltersState,
} from './superadmin-filters'
import './superadmin-layout.css'

interface NavItem {
  id: string
  label: string
  path: string
  icon: LucideIcon
  badge?: string
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Principal',
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/superadmin', icon: LayoutDashboard },
      { id: 'monitoring', label: 'Monitoreo', path: '/superadmin/monitoring', icon: Activity, badge: 'Live' },
    ],
  },
  {
    label: 'Gestión',
    items: [
      { id: 'companies', label: 'Empresas', path: '/superadmin/companies', icon: Building2 },
      { id: 'groups', label: 'Grupos empresariales', path: '/superadmin/groups', icon: Layers },
      { id: 'students', label: 'Alumnos', path: '/superadmin/students', icon: Users },
      { id: 'modules', label: 'Módulos', path: '/superadmin/modules', icon: LayoutGrid },
    ],
  },
  {
    label: 'Facturación',
    items: [
      { id: 'billing', label: 'Facturación ClassClick', path: '/superadmin/billing', icon: Receipt },
      { id: 'invoices', label: 'Cobros y comprobantes', path: '/superadmin/billing/invoices', icon: CreditCard },
      { id: 'increases', label: 'Aumentos programados', path: '/superadmin/price-increases', icon: TrendingUp },
      { id: 'commercial', label: 'Configuración comercial', path: '/superadmin/billing/commercial', icon: Settings },
      { id: 'exclusions', label: 'Exclusiones', path: '/superadmin/billing/exclusions', icon: ShieldOff },
    ],
  },
  {
    label: 'Plataforma',
    items: [
      { id: 'assistant', label: 'Clicky', path: '/superadmin/assistant', icon: Bot },
      { id: 'audit', label: 'Auditoría', path: '/superadmin/audit', icon: ScrollText },
      { id: 'infrastructure', label: 'Infraestructura', path: '/superadmin/infrastructure', icon: Server },
      { id: 'storageDocuments', label: 'Documentos en Azure', path: '/superadmin/storage/documents', icon: HardDrive },
    ],
  },
  {
    label: 'Administración',
    items: [
      { id: 'admins', label: 'Usuarios y admins', path: '/superadmin/admins', icon: UserCog },
      { id: 'documentTypes', label: 'Tipos documentales', path: '/superadmin/document-types', icon: FileText },
      { id: 'news', label: 'Novedades', path: '/superadmin/news', icon: Megaphone },
      { id: 'settings', label: 'Configuración ClassClick', path: '/superadmin/billing/settings', icon: Settings },
    ],
  },
]

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items)

const BOTTOM_ITEMS: Array<{ id: string; label: string; path: string; icon: LucideIcon; matches: string[] }> = [
  { id: 'dashboard', label: 'Inicio', path: '/superadmin', icon: LayoutDashboard, matches: ['dashboard'] },
  { id: 'companies', label: 'Empresas', path: '/superadmin/companies', icon: Building2, matches: ['companies', 'groups'] },
  { id: 'students', label: 'Alumnos', path: '/superadmin/students', icon: Users, matches: ['students'] },
  {
    id: 'invoices',
    label: 'Cobros',
    path: '/superadmin/billing/invoices',
    icon: CreditCard,
    matches: ['invoices', 'billing', 'increases', 'commercial', 'exclusions'],
  },
]

function findActiveNavItem(pathname: string): NavItem | null {
  let best: NavItem | null = null
  for (const item of ALL_NAV_ITEMS) {
    const exact = pathname === item.path || pathname === `${item.path}/`
    const child = item.path !== '/superadmin' && pathname.startsWith(`${item.path}/`)
    if (!exact && !child) continue
    if (!best || item.path.length > best.path.length) best = item
  }
  return best
}

function resolveBreadcrumb(pathname: string, activeItem: NavItem | null): string {
  if (/^\/superadmin\/companies\/[^/]+\/detail/.test(pathname)) return 'Empresas / Detalle'
  return activeItem?.label ?? 'Panel'
}

function initialsOf(value: string): string {
  const parts = value.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'SA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

interface CompanyOption {
  id: string
  name: string
  isActive?: boolean
}

interface GroupOption {
  companyId: string
  name: string
}

export function SuperAdminLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useAuth((state) => state.user)
  const logout = useAuth((state) => state.logout)
  const { resolved, setMode } = useTheme()

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('classclick.superadmin.sidebar.collapsed') === '1'
    } catch {
      return false
    }
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [filters, setFilters] = useState<SuperAdminFiltersState>(EMPTY_SUPERADMIN_FILTERS)

  const profileRef = useRef<HTMLDivElement>(null)
  const moreRef = useRef<HTMLDivElement>(null)
  useDialogBehavior(profileOpen, () => setProfileOpen(false), profileRef)
  useDialogBehavior(moreOpen, () => setMoreOpen(false), moreRef)

  const { data: companies = [] } = useQuery({
    queryKey: ['superadmin-filter-company-options'],
    queryFn: () => apiService.get<CompanyOption[]>('/api/superadmin/companies/options'),
  })
  const { data: groups = [] } = useQuery({
    queryKey: ['superadmin-filter-groups'],
    queryFn: () => apiService.get<GroupOption[]>('/api/superadmin/groups'),
  })

  useEffect(() => {
    setMobileOpen(false)
    setFiltersOpen(false)
    setMoreOpen(false)
  }, [location.pathname])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && mobileOpen) setMobileOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen])

  const activeNavItem = useMemo(() => findActiveNavItem(location.pathname), [location.pathname])
  const activeNavId = activeNavItem?.id ?? ''
  const breadcrumb = resolveBreadcrumb(location.pathname, activeNavItem)

  const displayName = useMemo(() => {
    const full = (user?.name ?? `${user?.firstName ?? ''} ${user?.lastName ?? ''}`).trim()
    return full || user?.email || 'SuperAdmin'
  }, [user])
  const initials = useMemo(() => initialsOf(displayName), [displayName])

  const activeChips = useMemo(() => {
    const chips: Array<{ key: keyof SuperAdminFiltersState; label: string }> = []
    if (filters.companyId) {
      const company = companies.find((c) => c.id === filters.companyId)
      chips.push({ key: 'companyId', label: `Empresa: ${company?.name ?? 'Seleccionada'}` })
    }
    if (filters.groupId) {
      const group = groups.find((g) => g.companyId === filters.groupId)
      chips.push({ key: 'groupId', label: `Grupo: ${group?.name ?? 'Seleccionado'}` })
    }
    if (filters.vertical) chips.push({ key: 'vertical', label: `Vertical: ${filters.vertical}` })
    if (filters.range && filters.range !== '30') {
      chips.push({ key: 'range', label: `Período: ${SUPERADMIN_RANGE_LABELS[filters.range] ?? filters.range}` })
    }
    return chips
  }, [filters, companies, groups])

  const filtersActive = activeChips.length > 0

  const filtersValue = useMemo(
    () => ({
      filters,
      isActive: filtersActive,
      setFilter: (key: keyof SuperAdminFiltersState, value: string) => {
        setFilters((prev) => ({ ...prev, [key]: value }))
        setFiltersOpen(false)
      },
      clearFilter: (key: keyof SuperAdminFiltersState) => {
        setFilters((prev) => ({ ...prev, [key]: key === 'range' ? '30' : '' }))
      },
      clearAll: () => setFilters(EMPTY_SUPERADMIN_FILTERS),
    }),
    [filters, filtersActive],
  )

  const toggleCollapsed = () => {
    setCollapsed((current) => {
      const next = !current
      try {
        window.localStorage.setItem('classclick.superadmin.sidebar.collapsed', next ? '1' : '0')
      } catch {
        // Sin persistencia disponible.
      }
      return next
    })
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const isBottomActive = (id: string) => {
    if (id === 'more') {
      return !BOTTOM_ITEMS.some((item) => item.matches.includes(activeNavId))
    }
    return BOTTOM_ITEMS.find((item) => item.id === id)?.matches.includes(activeNavId) ?? false
  }

  const rootClassName = [
    'sa-root',
    collapsed ? 'sa-collapsed' : '',
    mobileOpen ? 'sa-sidebar-open' : '',
  ].filter(Boolean).join(' ')

  return (
    <SuperAdminFiltersContext.Provider value={filtersValue}>
      <div className={rootClassName}>
        <a className="sa-skip-link" href="#sa-main-content">Saltar al contenido principal</a>

        <div className="sa-app-shell">
          <aside className="sa-sidebar" id="sa-sidebar" aria-label="Navegación SuperAdmin">
            <div className="sa-sidebar-brand">
              <div className="sa-brand-mark" aria-hidden="true">CC</div>
              <div className="sa-brand-copy">
                <strong>ClassClick</strong>
                <span>Centro de control</span>
              </div>
              <button
                className="sa-icon-btn sa-sidebar-close"
                type="button"
                aria-label="Cerrar menú"
                onClick={() => setMobileOpen(false)}
              >
                <X size={18} aria-hidden />
              </button>
            </div>

            <nav className="sa-sidebar-nav" aria-label="Secciones SuperAdmin">
              {NAV_GROUPS.map((group) => (
                <div className="sa-nav-group" key={group.label}>
                  <div className="sa-nav-group-label">{group.label}</div>
                  {group.items.map((item) => {
                    const active = item.id === activeNavId
                    const Icon = item.icon
                    return (
                      <Link
                        key={item.id}
                        to={item.path}
                        className={`sa-nav-item${active ? ' active' : ''}`}
                        aria-current={active ? 'page' : undefined}
                        title={collapsed ? item.label : undefined}
                      >
                        <span className="sa-nav-ico" aria-hidden="true">
                          <Icon size={17} aria-hidden />
                        </span>
                        <span className="sa-nav-label">{item.label}</span>
                        {item.badge ? <span className="sa-nav-badge">{item.badge}</span> : null}
                      </Link>
                    )
                  })}
                </div>
              ))}
            </nav>

            <div className="sa-sidebar-foot">
              <div className="sa-sidebar-user">
                <div className="sa-avatar" aria-hidden="true">{initials}</div>
                <div className="sa-sidebar-user-copy">
                  <strong title={displayName}>{displayName}</strong>
                  <span>SuperAdmin global</span>
                </div>
                <button
                  className="sa-icon-btn"
                  type="button"
                  title="Cerrar sesión"
                  aria-label="Cerrar sesión"
                  onClick={() => void handleLogout()}
                >
                  <LogOut size={17} aria-hidden />
                </button>
              </div>
            </div>
          </aside>

          {mobileOpen ? (
            <button
              type="button"
              className="sa-sidebar-backdrop"
              aria-label="Cerrar menú"
              onClick={() => setMobileOpen(false)}
            />
          ) : null}

          <div className="sa-main-column">
            <header className="sa-topbar">
              <div className="sa-topbar-left">
                <button
                  className="sa-icon-btn sa-mobile-menu-btn"
                  type="button"
                  aria-label="Abrir menú"
                  aria-controls="sa-sidebar"
                  aria-expanded={mobileOpen}
                  onClick={() => setMobileOpen(true)}
                >
                  <Menu size={19} aria-hidden />
                </button>
                <button
                  className="sa-icon-btn sa-collapse-btn"
                  type="button"
                  aria-label={collapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
                  title={collapsed ? 'Expandir menú' : 'Colapsar menú'}
                  onClick={toggleCollapsed}
                >
                  {collapsed ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
                </button>
                <div className="sa-breadcrumbs" aria-label="Ubicación">
                  <span>SuperAdmin</span>
                  <span className="sa-breadcrumb-sep">/</span>
                  <strong>{breadcrumb}</strong>
                </div>
              </div>
              <div className="sa-topbar-right">
                <button
                  className="sa-btn sa-btn-secondary sa-btn-sm sa-filters-toggle"
                  type="button"
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen((value) => !value)}
                >
                  Filtros
                </button>
                <button
                  className="sa-icon-btn"
                  type="button"
                  aria-label="Cambiar tema claro/oscuro"
                  title="Cambiar tema"
                  onClick={() => setMode(resolved === 'dark' ? 'light' : 'dark')}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none" />
                  </svg>
                </button>
                <div className="sa-notif-bell">
                  <NotificationsBell />
                </div>
                <button
                  className="sa-avatar sa-avatar-btn"
                  type="button"
                  aria-label="Menú de perfil"
                  onClick={() => setProfileOpen(true)}
                >
                  {initials}
                </button>
              </div>
            </header>

            <div className={`sa-global-filters${filtersOpen ? ' open' : ''}`} aria-label="Filtros globales">
              <span className="sa-filters-label">Filtros globales</span>
              <select
                className="sa-select sa-select-sm"
                aria-label="Filtrar por empresa"
                value={filters.companyId}
                onChange={(event) => filtersValue.setFilter('companyId', event.target.value)}
              >
                <option value="">Todas las empresas</option>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>{company.name}</option>
                ))}
              </select>
              <select
                className="sa-select sa-select-sm"
                aria-label="Filtrar por grupo empresarial"
                value={filters.groupId}
                onChange={(event) => filtersValue.setFilter('groupId', event.target.value)}
              >
                <option value="">Todos los grupos</option>
                {groups.map((group) => (
                  <option key={group.companyId} value={group.companyId}>{group.name}</option>
                ))}
              </select>
              <select
                className="sa-select sa-select-sm"
                aria-label="Filtrar por vertical"
                value={filters.vertical}
                onChange={(event) => filtersValue.setFilter('vertical', event.target.value)}
              >
                <option value="">Todas las verticales</option>
                {SUPERADMIN_VERTICALS.map((vertical) => (
                  <option key={vertical} value={vertical}>{vertical}</option>
                ))}
              </select>
              <select
                className="sa-select sa-select-sm"
                aria-label="Rango de fechas"
                value={filters.range}
                onChange={(event) => filtersValue.setFilter('range', event.target.value)}
              >
                {Object.entries(SUPERADMIN_RANGE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <button
                className="sa-btn sa-btn-ghost sa-btn-sm"
                type="button"
                onClick={filtersValue.clearAll}
              >
                Limpiar
              </button>
            </div>

            <div className={`sa-filter-chips${activeChips.length > 0 ? ' has-chips' : ''}`} aria-live="polite">
              {activeChips.map((chip) => (
                <span className="sa-chip" key={chip.key}>
                  {chip.label}
                  <button
                    type="button"
                    aria-label={`Quitar filtro ${chip.label}`}
                    onClick={() => filtersValue.clearFilter(chip.key)}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <main className="sa-page" id="sa-main-content" tabIndex={-1}>
              <div className="sa-view-root">
                <Outlet />
              </div>
            </main>
          </div>
        </div>

        <nav className="sa-bottom-nav" aria-label="Accesos rápidos">
          {BOTTOM_ITEMS.map((item) => {
            const active = isBottomActive(item.id)
            const Icon = item.icon
            return (
              <Link
                key={item.id}
                to={item.path}
                className={active ? 'active' : undefined}
                aria-current={active ? 'page' : undefined}
              >
                <span className="sa-bn-ico" aria-hidden="true"><Icon size={19} /></span>
                {item.label}
              </Link>
            )
          })}
          <button
            type="button"
            className={isBottomActive('more') ? 'active' : undefined}
            aria-current={isBottomActive('more') ? 'page' : undefined}
            onClick={() => setMoreOpen(true)}
          >
            <span className="sa-bn-ico" aria-hidden="true"><LayoutGrid size={19} /></span>
            Más
          </button>
        </nav>

        {profileOpen ? (
          <div
            className="sa-modal-overlay"
            onClick={(event) => { if (event.target === event.currentTarget) setProfileOpen(false) }}
          >
            <div
              className="sa-modal sa-modal-sm"
              role="dialog"
              aria-modal="true"
              aria-label="Perfil SuperAdmin"
              ref={profileRef}
              tabIndex={-1}
            >
              <div className="sa-modal-head">
                <div>
                  <h2>Perfil SuperAdmin</h2>
                  <p>Identidad global de plataforma</p>
                </div>
                <button className="sa-icon-btn" type="button" aria-label="Cerrar" onClick={() => setProfileOpen(false)}>
                  <X size={18} aria-hidden />
                </button>
              </div>
              <div className="sa-modal-body">
                <div className="sa-gap-8">
                  <div className="sa-avatar" style={{ width: 48, height: 48, flexBasis: 48, fontSize: 15 }} aria-hidden="true">{initials}</div>
                  <div>
                    <strong>{displayName}</strong>
                    <div className="sa-small sa-muted">SuperAdmin · Identidad global</div>
                  </div>
                </div>
                <div className="sa-kv-list">
                  <div className="sa-kv-row"><span>Rol</span><strong>SuperAdmin</strong></div>
                  <div className="sa-kv-row"><span>Email</span><strong>{user?.email ?? '—'}</strong></div>
                  <div className="sa-kv-row"><span>Tenant</span><strong>Acceso global de plataforma</strong></div>
                  <div className="sa-kv-row"><span>Sesión</span><strong>Sesión autenticada</strong></div>
                </div>
                <div className="sa-alert sa-alert-info">
                  <span className="sa-alert-icon" aria-hidden="true">i</span>
                  <div>
                    <strong>Alcance global</strong>
                    <p>El rol y los permisos se validan en el backend en cada solicitud.</p>
                  </div>
                </div>
              </div>
              <div className="sa-modal-foot">
                <button className="sa-btn sa-btn-secondary" type="button" onClick={() => setProfileOpen(false)}>Cerrar</button>
              </div>
            </div>
          </div>
        ) : null}

        {moreOpen ? (
          <div
            className="sa-modal-overlay"
            onClick={(event) => { if (event.target === event.currentTarget) setMoreOpen(false) }}
          >
            <div
              className="sa-modal"
              role="dialog"
              aria-modal="true"
              aria-label="Todos los módulos"
              ref={moreRef}
              tabIndex={-1}
            >
              <div className="sa-modal-head">
                <div>
                  <h2>Todos los módulos</h2>
                  <p>Navegación SuperAdmin</p>
                </div>
                <button className="sa-icon-btn" type="button" aria-label="Cerrar" onClick={() => setMoreOpen(false)}>
                  <X size={18} aria-hidden />
                </button>
              </div>
              <div className="sa-modal-body">
                {NAV_GROUPS.map((group) => (
                  <div key={`more-${group.label}`}>
                    <div className="sa-nav-group-label" style={{ color: 'var(--sa-muted)', paddingLeft: 0 }}>{group.label}</div>
                    <div style={{ display: 'grid', gap: 6 }}>
                      {group.items.map((item) => {
                        const Icon = item.icon
                        return (
                          <button
                            key={`more-${item.id}`}
                            type="button"
                            className="sa-btn sa-btn-secondary"
                            style={{ justifyContent: 'flex-start' }}
                            onClick={() => {
                              setMoreOpen(false)
                              navigate(item.path)
                            }}
                          >
                            <Icon size={16} aria-hidden />
                            {item.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="sa-modal-foot">
                <button className="sa-btn sa-btn-secondary" type="button" onClick={() => setMoreOpen(false)}>Cerrar</button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </SuperAdminFiltersContext.Provider>
  )
}
