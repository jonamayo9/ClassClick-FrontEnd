import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/stores/auth'
import { useTheme } from '@/stores/theme'
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import {
  AlertTriangle,
  Award,
  BadgePercent,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Compass,
  CreditCard,
  FileCheck2,
  FileText,
  FolderOpen,
  Gift,
  Globe,
  GraduationCap,
  HeartHandshake,
  History,
  House,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  Library,
  LifeBuoy,
  ListChecks,
  LogOut,
  Mail,
  Megaphone,
  MessageSquare,
  Monitor,
  Moon,
  MoreHorizontal,
  PartyPopper,
  Presentation,
  QrCode,
  Receipt,
  RefreshCw,
  RotateCcw,
  ScanLine,
  School,
  Settings,
  Settings2,
  ShieldCheck,
  Shirt,
  Sparkles,
  Sun,
  UserCog,
  UserRound,
  Users,
  UsersRound,
  Video,
  Wallet,
  WalletCards,
  Waves,
} from 'lucide-react'
import type { ThemeMode, Company, CompanyContextMode } from '@/types/auth'
import { imgUrl } from '@/lib/media'
import { NotificationsBell } from '@/components/notifications-bell'
import { CompanyBillingBanner } from '@/components/billing/company-billing-banner'
import { ToastProvider } from '@/components/ui/toast'
import { hasModule } from '@/hooks/useModule'
import { hasPermission } from '@/hooks/usePermission'
import { useDialogBehavior } from '@/hooks/useDialogBehavior'
import { useAfterFirstPaint } from '@/hooks/useAfterFirstPaint'
import { NoIndex } from '@/components/no-index'
import { ClickyGate } from '@/features/assistant/components/clicky-gate'
import { ClickyLayoutContext } from '@/features/assistant/clicky-layout-context'
import type { ClickyVerticalHint } from '@/features/assistant/components/assistant-chat-view'

// Widget de ayuda y carnet digital: no son necesarios para el primer render
// del panel. Se descargan cuando corresponde usarlos.
const StudentCarnetModal = lazy(() => import('@/pages/student/student-carnet').then((module) => ({ default: module.StudentCarnetModal })))

interface NavItem { label: string; path: string; icon: ReactNode; module?: string; permission?: string; permissionAny?: string[]; comingSoon?: boolean }
interface NavGroup { name: string; key: string; items: NavItem[] }

function verticalBadge(vertical?: Company['vertical']): { label: string; className: string } {
  if (vertical === 'Educativa') {
    return { label: 'Educativa', className: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300' }
  }
  if (vertical === 'Natatorios') {
    return { label: 'Natatorios', className: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300' }
  }
  // Comportamiento previo conservado para Deportiva/Fitness/null.
  return { label: 'Deportiva', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' }
}

const adminGroups: NavGroup[] = [
  { name: 'Inicio', key: 'home', items: [{ label: 'Dashboard', path: '/admin', icon: '📊' }] },
  { name: 'Alumnos', key: 'students', items: [
    { label: 'Alumnos', path: '/admin/students', icon: '👥' },
    { label: 'Legajos', path: '/admin/records', icon: '📄', module: 'documents' },
  ]},
  { name: 'Académico', key: 'academic', items: [
    { label: 'Cursos', path: '/admin/courses', icon: '📚' },
    { label: 'Profesores / Delegados', path: '/admin/teachers', icon: '👨‍🏫' },
    { label: 'Clases', path: '/admin/classes', icon: '📅' },
    { label: 'Asistencia', path: '/admin/attendance', icon: '✅' },
  ]},
  { name: 'Financiero', key: 'financial', items: [
    { label: 'Pagos', path: '/admin/payments', icon: '💳', module: 'payments' },
    { label: 'Hermanos', path: '/admin/siblings', icon: '👫', module: 'payments' },
    { label: 'Config. pagos', path: '/admin/pricing', icon: '⚙️', module: 'payments' },
    { label: 'Config. cuotas', path: '/admin/charge-settings', icon: '📋', module: 'payments' },
  ]},
  { name: 'Deportes', key: 'sports', items: [
    { label: 'Partidos', path: '/admin/matches', icon: '⚽', module: 'matches' },
    { label: 'Torneos', path: '/admin/tournaments', icon: '🏆', module: 'tournaments' },
    { label: 'Equipos', path: '/admin/teams', icon: '👕', module: 'tournaments' },
  ]},
  { name: 'Extras', key: 'extras', items: [
    { label: 'Indumentaria', path: '/admin/clothing', icon: '🧥', module: 'clothing' },
    { label: 'Novedades', path: '/admin/announcements', icon: '📢', module: 'news' },
    { label: 'Sponsors', path: '/admin/sponsors', icon: '🤝', module: 'sponsors' },
    { label: 'Eventos', path: '/admin/events', icon: '🎪', module: 'events' },
  ]},
  { name: 'Configuración', key: 'settings', items: [
    { label: 'Página pública', path: '/admin/public-page', icon: '🌐' },
    { label: 'Mi empresa', path: '/admin/company', icon: '🏢' },
    { label: 'Plan y facturación', path: '/admin/billing', icon: '🧾' },
    { label: 'Mi perfil', path: '/admin/profile', icon: '👤' },
  ]},
  { name: 'Access', key: 'access', items: [
    { label: 'Access', path: '/admin/access', icon: '🔑', module: 'access' },
  ]},
  { name: 'Ayuda', key: 'help', items: [
    { label: 'Centro de ayuda Clicky', path: '/assistant', icon: '✨' },
  ]},
]

const superadminNav: NavItem[] = [
  { label: 'Dashboard', path: '/superadmin', icon: '📊' },
  { label: 'Empresas', path: '/superadmin/companies', icon: '🏢' },
  { label: 'Grupos', path: '/superadmin/groups', icon: '🏢' },
  { label: 'Monitoreo', path: '/superadmin/monitoring', icon: '📊' },
  { label: 'Alumnos', path: '/superadmin/students', icon: '🎓' },
  { label: 'Módulos', path: '/superadmin/modules', icon: '🧩' },
  { label: 'Admins', path: '/superadmin/admins', icon: '👤' },
  { label: 'Asistente Clicky', path: '/superadmin/assistant', icon: '✨' },
  { label: 'Tipos doc.', path: '/superadmin/document-types', icon: '📄' },
  { label: 'Consumo y usuarios', path: '/superadmin/billing', icon: '💰' },
  { label: 'Config. comercial', path: '/superadmin/billing/commercial', icon: '📋' },
  { label: 'Cobros de empresas', path: '/superadmin/billing/invoices', icon: '🧾' },
  { label: 'Exclusiones', path: '/superadmin/billing/exclusions', icon: '🚫' },
  { label: 'Aumentos programados', path: '/superadmin/price-increases', icon: '📈' },
  { label: 'Novedades', path: '/superadmin/news', icon: '📢' },
  { label: 'Config. ClassClick', path: '/superadmin/billing/settings', icon: '⚙️' },
  { label: 'Auditoría', path: '/superadmin/audit', icon: '📜' },
  { label: 'Infraestructura', path: '/superadmin/infrastructure', icon: '🖥️' },
]

// Accesos principales del SuperAdmin para la bottom nav mobile (el resto vive en el menú hamburguesa / "Más").
const superadminSidebarGroups: { name: string; paths: string[] }[] = [
  { name: 'Operación', paths: ['/superadmin', '/superadmin/monitoring', '/superadmin/companies', '/superadmin/groups', '/superadmin/students', '/superadmin/admins'] },
  { name: 'Facturación', paths: ['/superadmin/billing', '/superadmin/billing/commercial', '/superadmin/billing/invoices', '/superadmin/billing/exclusions', '/superadmin/price-increases'] },
  { name: 'Contenido', paths: ['/superadmin/assistant', '/superadmin/news', '/superadmin/document-types'] },
  { name: 'Sistema', paths: ['/superadmin/modules', '/superadmin/billing/settings', '/superadmin/audit', '/superadmin/infrastructure'] },
]

const superadminBottomNav: NavItem[] = [
  { label: 'Dashboard', path: '/superadmin', icon: '📊' },
  { label: 'Empresas', path: '/superadmin/companies', icon: '🏢' },
  { label: 'Cobros', path: '/superadmin/billing/invoices', icon: '🧾' },
  { label: 'Novedades', path: '/superadmin/news', icon: '📢' },
]

const teacherNav: NavItem[] = [
  { label: 'Inicio', path: '/teacher', icon: '🏠' },
  { label: 'Mis cursos', path: '/teacher/courses', icon: '📚' },
  { label: 'Asistencia', path: '/teacher/attendance', icon: '✅' },
  { label: 'Perfil', path: '/teacher/profile', icon: '👤' },
]

const delegateNav: NavItem[] = [
  { label: 'Inicio', path: '/delegate', icon: '🏠' },
  { label: 'Alumnos', path: '/delegate/students', icon: '👥' },
  { label: 'Documentos', path: '/delegate/documents', icon: '📄', module: 'documents' },
  { label: 'Pagos', path: '/delegate/payments', icon: '💳', module: 'payments' },
  { label: 'Asistencia', path: '/delegate/attendance', icon: '✅' },
  { label: 'Perfil', path: '/delegate/profile', icon: '👤' },
]

const studentNav: NavItem[] = [
  { label: 'Mi credencial', path: '/student/access', icon: '🔑', module: 'access' },
  { label: 'Inicio', path: '/student', icon: '🏠' },
  { label: 'Cursos', path: '/student/courses', icon: '📚' },
  { label: 'Pagos', path: '/student/payments', icon: '💳', module: 'payments' },
  { label: 'Perfil', path: '/student/profile', icon: '👤' },
  { label: 'Hermanos', path: '/student/siblings', icon: '👫', module: 'payments' },
  { label: 'Documentos', path: '/student/documents', icon: '📄', module: 'documents' },
  { label: 'Indumentaria', path: '/student/clothing', icon: '🧥', module: 'clothing' },
  { label: 'Partidos', path: '/student/matches', icon: '⚽', module: 'matches' },
  { label: 'Eventos', path: '/student/events', icon: '🎪', module: 'events' },
  { label: 'Ayuda Clicky', path: '/assistant', icon: '✨' },
]

const bottomPrimary: NavItem[] = [
  { label: 'Inicio', path: '/admin', icon: '📊' },
  { label: 'Alumnos', path: '/admin/students', icon: '👥' },
  { label: 'Cursos', path: '/admin/courses', icon: '📚' },
  { label: 'Pagos', path: '/admin/payments', icon: '💳' },
]

function getFilteredGroups(enabled: (moduleCode?: string) => boolean): NavGroup[] {
  return adminGroups
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.module || enabled(i.module)) }))
    .filter((g) => g.items.length > 0)
}

const themeIcons: Record<ThemeMode, ReactNode> = {
  light: <Sun className="h-4 w-4" aria-hidden="true" />,
  dark: <Moon className="h-4 w-4" aria-hidden="true" />,
  system: <Monitor className="h-4 w-4" aria-hidden="true" />,
}
const themeNext: Record<ThemeMode, ThemeMode> = { light: 'dark', dark: 'system', system: 'light' }

function companyDisplayName(c: { name?: string; companyName?: string; slug?: string; companySlug?: string }): string {
  return c.name?.trim() || c.companyName?.trim() || c.slug || c.companySlug || 'Empresa'
}

function companyInitial(c: { name?: string; companyName?: string; slug?: string; companySlug?: string }): string {
  return companyDisplayName(c).charAt(0).toUpperCase()
}

function companySlugValue(c: { slug?: string; companySlug?: string }): string {
  return c.slug ?? c.companySlug ?? ''
}

export function AppLayout() {
  const { token, user, companies, activeRole, activeCompanySlug, mode: contextMode, switchCompany, logout, fetchCompanies } = useAuth()
  const { mode, setMode } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [companyOpen, setCompanyOpen] = useState(false)
  const [carnetOpen, setCarnetOpen] = useState(false)
  const [attendanceOpen, setAttendanceOpen] = useState(false)
  const [attendanceChoice, setAttendanceChoice] = useState(false)
  const [clickyBottomReserve, setClickyBottomReserve] = useState(0)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('classclick.sidebar.collapsed') === '1'
    } catch {
      return false
    }
  })
  const [openNavGroups, setOpenNavGroups] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem('classclick.educativa.nav.open')
      if (raw) return JSON.parse(raw) as Record<string, boolean>
    } catch { /* sin persistencia */ }
    return {}
  })

  function toggleSidebar() {
    setSidebarCollapsed((current) => {
      const next = !current
      try {
        window.localStorage.setItem('classclick.sidebar.collapsed', next ? '1' : '0')
      } catch {
        // Sin persistencia disponible.
      }
      return next
    })
  }
  const clickyLayoutControls = useMemo(() => ({ setBottomReserve: setClickyBottomReserve }), [setClickyBottomReserve])
  const assistantReady = useAfterFirstPaint()
  const drawerRef = useRef<HTMLElement>(null)
  const moreRef = useRef<HTMLDivElement>(null)
  useDialogBehavior(drawerOpen, () => setDrawerOpen(false), drawerRef)
  useDialogBehavior(moreOpen, () => setMoreOpen(false), moreRef)

  const companyList = useMemo(
    () => ((companies ?? []).length > 0 ? (companies ?? []) : (user?.companies ?? [])),
    [companies, user?.companies],
  )
  const activeCompany = useMemo(() => {
    if (!companyList.length || !activeCompanySlug) return null
    return companyList.find(
      (c) => (c.slug ?? c.companySlug) === activeCompanySlug
    ) ?? null
  }, [companyList, activeCompanySlug])

  const assistantUserName = (user?.name ?? user?.firstName ?? '').trim()
  const assistantUserId = (user?.id ?? user?.email ?? '').trim()
  const assistantVerticalHint = activeCompany?.vertical
    ? (activeCompany.vertical.toLowerCase() as ClickyVerticalHint)
    : undefined
  const moduleEnabled = (moduleCode?: string) => {
    if (!moduleCode) return true
    const modules = activeCompany?.modules as Record<string, boolean> | undefined
    if (modules && moduleCode in modules) return modules[moduleCode] === true
    return hasModule(moduleCode)
  }

  const permissionEnabled = (code?: string) => {
    if (!code) return true
    return hasPermission(code)
  }

  const role = (activeRole?.toLowerCase() ?? user?.systemRole?.toLowerCase() ?? '') as string
  const isAdmin = role === 'admin'
  const isStudent = role === 'student'
  const isGuardian = role === 'guardian'
  const isNatatoriosInstructor = role === 'natatoriosinstructor'
  const isTeacher = role === 'teacher'
  const isDocente = role === 'docente'
  const isDelegate = role === 'delegate'
  const isSuperAdmin = role === 'superadmin'
  const companyName = isSuperAdmin
    ? 'ClassClick'
    : (companyDisplayName(activeCompany ?? { name: activeCompanySlug ?? '' }) || activeCompanySlug || 'ClassClick')
  const companyLogo = isSuperAdmin ? '' : (activeCompany?.logoUrl || activeCompany?.LogoUrl || '')

  const isGroupContext = contextMode === 'group' || activeCompany?.structureType === 'Group'
  const isEducativaContext = isAdmin && !isGroupContext && activeCompany?.vertical === 'Educativa' && activeCompany?.structureType !== 'Group'
  const isFitnessContext =
    !isGroupContext &&
    activeCompany?.vertical === 'Fitness' &&
    activeCompany?.structureType !== 'Group' &&
    (isAdmin || isStudent)
  const isNatatoriosPortalRoute = /^\/natatorios\/[^/]+\/student(?:\/|$)/.test(location.pathname)
  const isNatatoriosContext =
    !isGroupContext &&
    activeCompany?.vertical === 'Natatorios' &&
    activeCompany?.structureType !== 'Group' &&
    (isAdmin || isStudent || isNatatoriosInstructor || (isDelegate && isNatatoriosPortalRoute))
  const isStudentEducativaContext = isStudent && !isSuperAdmin && !isGroupContext && activeCompany?.vertical === 'Educativa' && activeCompany?.structureType !== 'Group'
  const isFamilyEducativaContext = isGuardian && !isGroupContext && activeCompany?.vertical === 'Educativa' && activeCompany?.structureType !== 'Group'
  const showAdminArea = isAdmin && !isGroupContext && !isEducativaContext && !isFitnessContext && !isNatatoriosContext
  // Ruta EXACTA del Dashboard Deportivo (solo "/admin", sin subrutas ni trailing slash).
  // En "/admin" el banner de facturación se alinea al mismo contenedor de 1320px del Dashboard.
  const isDashboardRoute = location.pathname.replace(/\/+$/, '') === '/admin'
  const navMode = isSuperAdmin ? 'superadmin' : isGroupContext ? 'group' : isFitnessContext ? 'fitness' : isNatatoriosContext ? 'natatorios' : isEducativaContext ? 'educativa' : isAdmin ? 'admin' : isTeacher ? 'teacher' : isDocente ? 'docente' : isDelegate ? 'delegate' : isFamilyEducativaContext ? 'family' : isStudentEducativaContext ? 'studentEducativa' : 'student'

  // Marca la sección activa también en rutas hijas (detalle, edición, subpestañas).
  // Las rutas "raíz" de cada panel sólo se marcan con coincidencia exacta.
  const isItemActive = (path: string) => {
    const target = path.split('?')[0]
    if (location.pathname === target) return true
    const isRoot =
      ['/admin', '/student', '/superadmin', '/teacher', '/delegate', '/docente', '/assistant', '/event-operator', '/estudiante'].includes(target) ||
      /^\/(educativa|fitness|natatorios|familia|group-admin)\/[^/]+$/.test(target) ||
      /^\/(fitness|natatorios)\/[^/]+\/(student|instructor)$/.test(target)
    if (isRoot) return false
    return location.pathname.startsWith(`${target}/`)
  }

  const groupItems: NavItem[] = isGroupContext && activeCompanySlug
    ? [
        { label: 'Inicio del grupo', path: `/group-admin/${activeCompanySlug}`, icon: <House size={17} /> },
        ...(activeCompany?.vertical === 'Deportiva' || activeCompany?.vertical === 'Educativa'
          ? [{ label: 'Centro de ayuda Clicky', path: '/assistant', icon: <Sparkles size={17} /> }]
          : []),
      ]
    : []

  const educativaGroups: NavGroup[] = isEducativaContext && activeCompanySlug
    ? [
        { name: 'Inicio', key: 'e-home', items: [{ label: 'Dashboard', path: `/educativa/${activeCompanySlug}`, icon: <LayoutDashboard size={17} />, permission: 'dashboard' }] },
        { name: 'Alumnos', key: 'e-students', items: [
          { label: 'Alumnos', path: `/educativa/${activeCompanySlug}/alumnos`, icon: <Users size={17} />, permission: 'students' },
          { label: 'Familias', path: `/educativa/${activeCompanySlug}/familias`, icon: <UsersRound size={17} />, permissionAny: ['students', 'records'] },
          { label: 'Invitaciones', path: `/educativa/${activeCompanySlug}/invitaciones`, icon: <Mail size={17} />, permissionAny: ['students', 'admin-management'] },
          { label: 'Legajos', path: `/educativa/${activeCompanySlug}/records`, icon: <FolderOpen size={17} />, permission: 'records' },
        ] },
        { name: 'Académico', key: 'e-academic', items: [
          { label: 'Formaciones', path: `/educativa/${activeCompanySlug}/formaciones`, icon: <BookOpen size={17} />, permission: 'trainings' },
          { label: 'Comisiones', path: `/educativa/${activeCompanySlug}/commissions`, icon: <GraduationCap size={17} />, permission: 'commissions' },
          { label: 'Académico integral', path: `/educativa/${activeCompanySlug}/academic`, icon: <Compass size={17} />, permissionAny: ['institution-settings', 'commissions', 'teachers'] },
          { label: 'Boletines', path: `/educativa/${activeCompanySlug}/boletines`, icon: <FileText size={17} />, permissionAny: ['commissions', 'teachers', 'institution-settings'] },
          { label: 'Promover alumnos', path: `/educativa/${activeCompanySlug}/promociones-academicas`, icon: <GraduationCap size={17} />, permissionAny: ['commissions', 'students', 'institution-settings'] },
          { label: 'Reinscribir alumnos', path: `/educativa/${activeCompanySlug}/reinscripciones`, icon: <RefreshCw size={17} />, permissionAny: ['commissions', 'students', 'institution-settings'] },
          { label: 'Biblioteca', path: `/educativa/${activeCompanySlug}/biblioteca`, icon: <Library size={17} />, permissionAny: ['commissions', 'institution-settings', 'teachers', 'students'] },
          { label: 'Tareas y entregas', path: `/educativa/${activeCompanySlug}/tareas`, icon: <ClipboardList size={17} />, permissionAny: ['commissions', 'institution-settings', 'teachers'] },
          { label: 'Calendario', path: `/educativa/${activeCompanySlug}/calendario`, icon: <CalendarDays size={17} />, permissionAny: ['dashboard', 'commissions', 'institution-settings', 'teachers'] },
          { label: 'Excepciones académicas', path: `/educativa/${activeCompanySlug}/academic/exceptions`, icon: <FileText size={17} />, permissionAny: ['students', 'institution-settings', 'commissions'] },
          { label: 'Docentes', path: `/educativa/${activeCompanySlug}/docentes`, icon: <UserCog size={17} />, permission: 'teachers' },
          { label: 'Clases', path: `/educativa/${activeCompanySlug}/classes`, icon: <CalendarClock size={17} />, permission: 'commissions' },
          { label: 'Asistencia', path: `/educativa/${activeCompanySlug}/asistencias`, icon: <ClipboardCheck size={17} />, permission: 'attendance' },
          { label: 'Justificaciones', path: `/educativa/${activeCompanySlug}/justificaciones`, icon: <FileText size={17} />, permissionAny: ['attendance', 'students'] },
          { label: 'Aula virtual', path: `/educativa/${activeCompanySlug}/aula`, icon: <Presentation size={17} />, permissionAny: ['commissions', 'teachers', 'institution-settings'] },
          { label: 'Convivencia', path: `/educativa/${activeCompanySlug}/convivencia`, icon: <HeartHandshake size={17} />, permissionAny: ['coexistence', 'students', 'institution-settings'] },
          { label: 'Requisitos documentales', path: `/educativa/${activeCompanySlug}/requisitos-documentales`, icon: <FileCheck2 size={17} />, permissionAny: ['students', 'institution-settings', 'records'] },
          { label: 'Certificaciones', path: `/educativa/${activeCompanySlug}/certificaciones`, icon: <Award size={17} />, permission: 'certifications' },
          { label: 'Graduados', path: `/educativa/${activeCompanySlug}/graduados`, icon: <GraduationCap size={17} />, permission: 'graduates' },
          { label: 'Promociones', path: `/educativa/${activeCompanySlug}/promociones`, icon: <Gift size={17} />, permission: 'promotions' },
        ] },
        { name: 'Financiero', key: 'e-financial', items: [
          { label: 'Pagos y Cuotas', path: `/educativa/${activeCompanySlug}/pagos`, icon: <CreditCard size={17} />, permission: 'cuotas' },
          { label: 'Finanzas integrales', path: `/educativa/${activeCompanySlug}/finanzas`, icon: <Landmark size={17} />, permission: 'cuotas' },
          { label: 'Config. pagos', path: `/educativa/${activeCompanySlug}/config-pagos`, icon: <Settings2 size={17} />, permission: 'institution-settings' },
          { label: 'Config. cuotas', path: `/educativa/${activeCompanySlug}/config-cuotas`, icon: <ClipboardList size={17} />, permission: 'institution-settings' },
          { label: 'Config. finanzas', path: `/educativa/${activeCompanySlug}/config-finanzas`, icon: <Settings size={17} />, permission: 'institution-settings' },
          { label: 'Videollamadas', path: `/educativa/${activeCompanySlug}/videollamadas`, icon: <Video size={17} />, permission: 'commissions' },
          { label: 'Comprobantes', path: `/educativa/${activeCompanySlug}/comprobantes`, icon: <Receipt size={17} />, permissionAny: ['cuotas', 'institution-settings'] },
          { label: 'Recordatorios', path: `/educativa/${activeCompanySlug}/recordatorios`, icon: <Bell size={17} />, permissionAny: ['cuotas', 'institution-settings'] },
        ] },
        { name: 'Extras', key: 'e-extras', items: [
          { label: 'Tienda', path: `/educativa/${activeCompanySlug}/clothing`, icon: <Shirt size={17} />, module: 'clothing' },
          { label: 'Novedades', path: `/educativa/${activeCompanySlug}/announcements`, icon: <Megaphone size={17} />, module: 'news', permission: 'news' },
          { label: 'Comunicaciones', path: `/educativa/${activeCompanySlug}/comunicaciones`, icon: <Mail size={17} />, permissionAny: ['news', 'admin-management', 'institution-settings'] },
          { label: 'Mensajería', path: `/educativa/${activeCompanySlug}/mensajes`, icon: <MessageSquare size={17} />, permissionAny: ['news', 'admin-management', 'institution-settings', 'teachers', 'students'] },
          { label: 'Eventos', path: `/educativa/${activeCompanySlug}/eventos`, icon: <PartyPopper size={17} />, permissionAny: ['news', 'institution-settings', 'admin-management'] },
          { label: 'Trámites y certificados', path: `/educativa/${activeCompanySlug}/gestion`, icon: <FileCheck2 size={17} />, permissionAny: ['records', 'certifications', 'institution-settings', 'students'] },
        ] },
        { name: 'Configuración', key: 'e-settings', items: [
          { label: 'Página pública', path: `/educativa/${activeCompanySlug}/public-page`, icon: <Globe size={17} />, module: 'public_page', permission: 'institution-settings' },
          { label: 'Sedes', path: `/educativa/${activeCompanySlug}/sites`, icon: <School size={17} />, permission: 'institution-settings' },
          { label: 'Personal', path: `/educativa/${activeCompanySlug}/staff`, icon: <UserCog size={17} />, permissionAny: ['teachers', 'admin-management'] },
          { label: 'Config. institucional', path: `/educativa/${activeCompanySlug}/institution-settings`, icon: <Settings size={17} />, permission: 'institution-settings' },
          { label: 'Formularios dinámicos', path: `/educativa/${activeCompanySlug}/formularios`, icon: <ListChecks size={17} />, permission: 'institution-settings' },
          { label: 'Roles y Permisos', path: `/educativa/${activeCompanySlug}/permissions`, icon: <ShieldCheck size={17} />, permission: 'admin-management' },
          { label: 'Auditoría', path: `/educativa/${activeCompanySlug}/audit`, icon: <History size={17} />, permission: 'admin-management' },
          { label: 'Mi empresa', path: `/educativa/${activeCompanySlug}/company`, icon: <Building2 size={17} />, permission: 'institution-settings' },
          { label: 'Plan y facturación', path: `/educativa/${activeCompanySlug}/billing`, icon: <Receipt size={17} />, permission: 'billing' },
          { label: 'Mi perfil', path: `/educativa/${activeCompanySlug}/profile`, icon: <UserRound size={17} /> },
        ] },
        { name: 'Access', key: 'e-access', items: [
          { label: 'Access', path: `/educativa/${activeCompanySlug}/access`, icon: <KeyRound size={17} />, module: 'access', permission: 'institution-settings' },
        ] },
        { name: 'Ayuda', key: 'e-help', items: [
          { label: 'Centro de ayuda Clicky', path: '/assistant', icon: <LifeBuoy size={17} /> },
        ] },
      ]
    : []

  const visibleEducativaGroups = educativaGroups
    .map((g) => ({ ...g, items: g.items.filter((i) =>
      (!i.module || moduleEnabled(i.module)) &&
      (!i.permission || permissionEnabled(i.permission)) &&
      (!i.permissionAny || i.permissionAny.some((code) => permissionEnabled(code))),
    ) }))
    .filter((g) => g.items.length > 0)

  const educativaItems: NavItem[] = visibleEducativaGroups.flatMap((g) => g.items)
  // La barra inferior admite como máximo 5 accesos; el resto vive en "Más" y en el menú lateral.
  const educativaBottomItems = educativaItems.slice(0, 5)

  // Sección activa: se abre automáticamente y el estado de las secciones se persiste.
  const activeEducativaGroupKey = visibleEducativaGroups.find((g) => g.items.some((i) => isItemActive(i.path)))?.key
  useEffect(() => {
    if (!activeEducativaGroupKey) return
    setOpenNavGroups((prev) => (prev[activeEducativaGroupKey] === true ? prev : { ...prev, [activeEducativaGroupKey]: true }))
  }, [activeEducativaGroupKey])

  function toggleNavGroup(key: string) {
    setOpenNavGroups((prev) => {
      const current = prev[key] ?? (key === activeEducativaGroupKey)
      const next = { ...prev, [key]: !current }
      try { window.localStorage.setItem('classclick.educativa.nav.open', JSON.stringify(next)) } catch { /* */ }
      return next
    })
  }

  const fitnessGroups: NavGroup[] = isFitnessContext && isStudent && activeCompanySlug
    ? [
        { name: 'Mi Fitness', key: 'f-student-home', items: [
          { label: 'Inicio', path: `/fitness/${activeCompanySlug}/student`, icon: '\uD83C\uDFE0' },
          { label: 'Mis membresías', path: `/fitness/${activeCompanySlug}/student/memberships`, icon: '\uD83C\uDFAB' },
          { label: 'Horarios', path: `/fitness/${activeCompanySlug}/student/schedules`, icon: '\uD83D\uDCC5' },
          { label: 'Asistencia', path: `/fitness/${activeCompanySlug}/student/attendance`, icon: '\u2705' },
          { label: 'Credencial', path: `/fitness/${activeCompanySlug}/student/credential`, icon: '\uD83D\uDCF1' },
        ] },
        { name: 'Pagos y documentos', key: 'f-student', items: [
          { label: 'Cuotas y pagos', path: `/fitness/${activeCompanySlug}/student/payments`, icon: '\uD83D\uDCB3' },
          { label: 'Documentos', path: `/fitness/${activeCompanySlug}/student/documents`, icon: '\uD83D\uDCC4', module: 'documents' },
        ] },
        { name: 'Ayuda', key: 'f-student-help', items: [
          { label: 'Ayuda Clicky', path: '/assistant', icon: '✨' },
        ] },
      ]
    : isFitnessContext && isAdmin && activeCompanySlug
    ? [
        { name: 'Inicio', key: 'f-home', items: [
          { label: 'Dashboard', path: `/fitness/${activeCompanySlug}/dashboard`, icon: '📊', module: 'fitness_memberships', permission: 'fitness-dashboard' },
        ] },
        { name: 'Gestión', key: 'f-management', items: [
          { label: 'Socios', path: `/fitness/${activeCompanySlug}/members`, icon: '🧑‍🤝‍🧑', module: 'fitness_memberships', permission: 'fitness-members' },
          { label: 'Membresías', path: `/fitness/${activeCompanySlug}/memberships`, icon: '💳', module: 'fitness_memberships', permission: 'fitness-memberships' },
          { label: 'Documentación', path: `/fitness/${activeCompanySlug}/documents`, icon: '📄', module: 'documents', permission: 'fitness-documents' },
        ] },
        { name: 'Actividades', key: 'f-activities', items: [
          { label: 'Modalidades', path: `/fitness/${activeCompanySlug}/modalities`, icon: '🏋️', module: 'fitness_modalities', permission: 'fitness-modalities' },
          { label: 'Planes', path: `/fitness/${activeCompanySlug}/plans`, icon: '🎟️', module: 'fitness_modalities', permission: 'fitness-plans' },
          { label: 'Clases y horarios', path: `/fitness/${activeCompanySlug}/schedules`, icon: <CalendarClock size={17} />, module: 'fitness_modalities', permission: 'fitness-schedules' },
          { label: 'Calendario', path: `/fitness/${activeCompanySlug}/calendar`, icon: <CalendarDays size={17} />, module: 'fitness_modalities', permission: 'fitness-schedules' },
        ] },
        { name: 'Operaciones', key: 'f-operations', items: [
          { label: 'Asistencia', path: `/fitness/${activeCompanySlug}/attendance`, icon: '\u2705', module: 'fitness_attendance', permission: 'fitness-attendance' },
          { label: 'Lista de espera', path: `/fitness/${activeCompanySlug}/waitlist`, icon: '\u23F3', module: 'fitness_waitlist', permission: 'fitness-waitlist' },
          { label: 'Sobrecupos', path: `/fitness/${activeCompanySlug}/capacity-overrides`, icon: '\u2795', module: 'fitness_modalities', permission: 'fitness-capacity-override' },
        ] },
        { name: 'Finanzas', key: 'f-finance', items: [
          { label: 'Cuotas', path: `/fitness/${activeCompanySlug}/charges`, icon: '🧾', module: 'fitness_memberships', permission: 'fitness-charges' },
          { label: 'Pagos', path: `/fitness/${activeCompanySlug}/payments`, icon: '💳', module: 'fitness_memberships', permission: 'fitness-payments' },
          { label: 'Familias', path: `/fitness/${activeCompanySlug}/families`, icon: '👨‍👩‍👧', module: 'fitness_memberships', permission: 'fitness-memberships' },
        ] },
        { name: 'Administración', key: 'f-settings', items: [
          { label: 'Configuración Fitness', path: `/fitness/${activeCompanySlug}/settings`, icon: '⚙️', permission: 'fitness-settings' },
          { label: 'Mi empresa', path: `/fitness/${activeCompanySlug}/company`, icon: '🏢', permission: 'fitness-settings' },
          { label: 'Página pública', path: `/fitness/${activeCompanySlug}/public-page`, icon: '🌐', module: 'public_page', permission: 'fitness-settings' },
          { label: 'Roles y Permisos', path: `/fitness/${activeCompanySlug}/permissions`, icon: '🔐', permission: 'fitness-admin-management' },
        ] },
        { name: 'Ayuda', key: 'f-help', items: [
          { label: 'Centro de ayuda Clicky', path: '/assistant', icon: '✨' },
        ] },
      ]
    : []

  const visibleFitnessGroups = fitnessGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        (!item.module || moduleEnabled(item.module)) &&
        (!item.permission || permissionEnabled(item.permission)) &&
        (!item.permissionAny || item.permissionAny.some((code) => permissionEnabled(code))),
      ),
    }))
    .filter((group) => group.items.length > 0)

  const fitnessItems: NavItem[] = visibleFitnessGroups.flatMap((group) => group.items)
  const fitnessBottomItems = fitnessItems.slice(0, 5)

  // Natatorios: la navegación solo enlaza las pantallas realmente implementadas en esta etapa.
  // Las secciones planificadas se listan con comingSoon=true (no navegables, sin pantallas falsas).
  const natatoriosGroups: NavGroup[] = isNatatoriosContext && isNatatoriosInstructor && activeCompanySlug
    ? [
        { name: 'Profesor', key: 'n-teacher', items: [
          { label: 'Mi agenda', path: `/natatorios/${activeCompanySlug}/instructor`, icon: <CalendarDays size={17} /> },
          { label: 'Asistencias', path: `/natatorios/${activeCompanySlug}/instructor?tab=attendance`, icon: <ClipboardList size={17} /> },
          { label: 'Evaluaciones', path: `/natatorios/${activeCompanySlug}/instructor?tab=assessments`, icon: <ClipboardCheck size={17} /> },
          { label: 'Clases de prueba', path: `/natatorios/${activeCompanySlug}/instructor?tab=trials`, icon: <CalendarCheck size={17} /> },
        ] },
      ]
    : isNatatoriosContext && (isStudent || (isDelegate && isNatatoriosPortalRoute)) && activeCompanySlug
    ? [
        { name: 'Natatorios', key: 'n-student', items: [
          { label: 'Inicio', path: `/natatorios/${activeCompanySlug}/student`, icon: '🏠' },
        ] },
      ]
    : isNatatoriosContext && isAdmin && activeCompanySlug
    ? [
        { name: 'Inicio', key: 'n-home', items: [
          { label: 'Inicio', path: `/natatorios/${activeCompanySlug}`, icon: <Waves size={17} />, module: 'natatorios_dashboard', permission: 'natatorios-dashboard' },
        ] },
        { name: 'Socios', key: 'n-members', items: [
          { label: 'Socios', path: `/natatorios/${activeCompanySlug}/members`, icon: <Users size={17} />, module: 'natatorios_members', permission: 'natatorios-members' },
          { label: 'Grupos familiares', path: `/natatorios/${activeCompanySlug}/families`, icon: <UsersRound size={17} />, module: 'natatorios_families', permission: 'natatorios-families' },
          { label: 'Inscripciones', path: `/natatorios/${activeCompanySlug}/enrollments`, icon: <ClipboardList size={17} />, module: 'natatorios_members', permission: 'natatorios-members' },
          { label: 'Planes contratados', path: `/natatorios/${activeCompanySlug}/contracts`, icon: <FileCheck2 size={17} />, permissionAny: ['natatorios-plans', 'natatorios-members'] },
        ] },
        { name: 'Actividades', key: 'n-activities', items: [
          { label: 'Actividades', path: `/natatorios/${activeCompanySlug}/activities`, icon: <Waves size={17} />, module: 'natatorios_activities', permission: 'natatorios-activities' },
          { label: 'Niveles', path: `/natatorios/${activeCompanySlug}/levels`, icon: <Layers size={17} />, module: 'natatorios_levels', permission: 'natatorios-levels' },
          { label: 'Piletas y espacios', path: `/natatorios/${activeCompanySlug}/pools`, icon: <Waves size={17} />, module: 'natatorios_facilities', permission: 'natatorios-facilities' },
          { label: 'Profesores', path: `/natatorios/${activeCompanySlug}/instructors`, icon: <UsersRound size={17} />, module: 'natatorios_instructors', permission: 'natatorios-instructors' },
        ] },
        { name: 'Horarios y calendario', key: 'n-schedule', items: [
          { label: 'Horarios', path: `/natatorios/${activeCompanySlug}/schedules`, icon: <CalendarClock size={17} />, module: 'natatorios_schedules', permission: 'natatorios-schedules' },
          { label: 'Calendario', path: `/natatorios/${activeCompanySlug}/calendar`, icon: <CalendarDays size={17} />, module: 'natatorios_calendar', permission: 'natatorios-calendar' },
        ] },
        { name: 'Operación diaria', key: 'n-operations', items: [
          { label: 'Asistencias', path: `/natatorios/${activeCompanySlug}/attendance`, icon: <ClipboardList size={17} />, module: 'natatorios_attendance', permissionAny: ['natatorios-attendance', 'natatorios-attendance-view', 'natatorios-attendance-justify'] },
          { label: 'Control de acceso', path: `/natatorios/${activeCompanySlug}/access`, icon: <ScanLine size={17} />, module: 'natatorios_attendance', permissionAny: ['natatorios-access-validate', 'natatorios-access-view'] },
          { label: 'Recuperaciones', path: `/natatorios/${activeCompanySlug}/recoveries`, icon: <RotateCcw size={17} />, module: 'natatorios_makeups', permissionAny: ['natatorios-recoveries', 'natatorios-recoveries-view'] },
          { label: 'Natación libre', path: `/natatorios/${activeCompanySlug}/free-swim`, icon: <Waves size={17} />, module: 'natatorios_free_swim', permissionAny: ['natatorios-free-swim-view', 'natatorios-free-swim-manage', 'natatorios-free-swim-checkin', 'natatorios-free-swim-policies'] },
        ] },
        { name: 'Evaluaciones', key: 'n-assessments', items: [
          { label: 'Evaluaciones', path: `/natatorios/${activeCompanySlug}/assessments`, icon: <ClipboardCheck size={17} />, module: 'natatorios_assessments', permissionAny: ['natatorios-assessments-view', 'natatorios-assessments-manage', 'natatorios-assessments-teacher', 'natatorios-level-changes-authorize'] },
        ] },
        { name: 'Clases de prueba', key: 'n-trials', items: [
          { label: 'Clases de prueba', path: `/natatorios/${activeCompanySlug}/trial-classes`, icon: <CalendarCheck size={17} />, module: 'natatorios_trial_classes', permissionAny: ['natatorios-trial-classes-view', 'natatorios-trial-classes-manage', 'natatorios-trial-classes-teacher'] },
        ] },
        { name: 'Finanzas', key: 'n-finance', items: [
          { label: 'Planes', path: `/natatorios/${activeCompanySlug}/plans`, icon: <Layers size={17} />, module: 'natatorios_plans', permission: 'natatorios-plans' },
          { label: 'Cuotas y cobranzas', path: `/natatorios/${activeCompanySlug}/billing`, icon: <Receipt size={17} />, module: 'natatorios_payments', permissionAny: ['natatorios-charges', 'natatorios-charges-view'] },
          { label: 'Pagos', path: `/natatorios/${activeCompanySlug}/payments`, icon: <Wallet size={17} />, module: 'natatorios_payments', permissionAny: ['natatorios-payments', 'natatorios-payments-view'] },
          { label: 'Comprobantes', path: `/natatorios/${activeCompanySlug}/payment-submissions`, icon: <FileCheck2 size={17} />, module: 'natatorios_payments', permissionAny: ['natatorios-payments', 'natatorios-payments-view'] },
          { label: 'Descuentos', path: `/natatorios/${activeCompanySlug}/discounts`, icon: <BadgePercent size={17} />, permission: 'natatorios-discounts' },
          { label: 'Saldos y créditos', path: `/natatorios/${activeCompanySlug}/balances`, icon: <WalletCards size={17} />, permissionAny: ['natatorios-credits', 'natatorios-payments', 'natatorios-charges', 'natatorios-payments-view', 'natatorios-charges-view'] },
          { label: 'Deudores', path: `/natatorios/${activeCompanySlug}/debt`, icon: <AlertTriangle size={17} />, permission: 'natatorios-debt' },
          { label: 'Configuración financiera', path: `/natatorios/${activeCompanySlug}/finance/settings`, icon: <Settings2 size={17} />, permission: 'natatorios-finance-settings' },
        ] },
        { name: 'Administración', key: 'n-settings', items: [
          { label: 'Reportes', path: `/natatorios/${activeCompanySlug}/reports`, icon: <FileCheck2 size={17} />, module: 'natatorios_reports', permission: 'natatorios-reports' },
          { label: 'Auditoría', path: `/natatorios/${activeCompanySlug}/audit`, icon: <History size={17} />, permission: 'natatorios-admin-management' },
          { label: 'Roles y permisos', path: `/natatorios/${activeCompanySlug}/permissions`, icon: <Settings2 size={17} />, permission: 'natatorios-admin-management' },
          { label: 'Mi empresa', path: `/natatorios/${activeCompanySlug}/company`, icon: <Building2 size={17} />, permission: 'natatorios-settings' },
          { label: 'Centro de ayuda', path: '/assistant', icon: <LifeBuoy size={17} /> },
        ] },
      ]
    : []

  const visibleNatatoriosGroups = natatoriosGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        (!item.module || moduleEnabled(item.module)) &&
        (!item.permission || permissionEnabled(item.permission)) &&
        (!item.permissionAny || item.permissionAny.some((code) => permissionEnabled(code))),
      ),
    }))
    .filter((group) => group.items.length > 0)

  const natatoriosItems: NavItem[] = visibleNatatoriosGroups.flatMap((group) => group.items)
  const natatoriosAvailableItems = natatoriosItems.filter((item) => !item.comingSoon)
  const natatoriosPortalBottomItems: NavItem[] = activeCompanySlug && isNatatoriosPortalRoute
    ? [
        { label: 'Inicio', path: `/natatorios/${activeCompanySlug}/student?tab=home`, icon: <House size={18} /> },
        { label: 'Horarios', path: `/natatorios/${activeCompanySlug}/student?tab=schedules`, icon: <CalendarDays size={18} /> },
        { label: 'Carnet', path: `/natatorios/${activeCompanySlug}/student?tab=credential`, icon: <QrCode size={18} /> },
        { label: 'Cuotas', path: `/natatorios/${activeCompanySlug}/student?tab=charges`, icon: <Receipt size={18} /> },
        { label: 'Perfil', path: `/natatorios/${activeCompanySlug}/student?tab=profile`, icon: <UserRound size={18} /> },
      ]
    : []

  const natatoriosBottomItems = isNatatoriosPortalRoute
    ? natatoriosPortalBottomItems
    : natatoriosAvailableItems.slice(0, 5)

  const docenteNav: NavItem[] = isDocente
    ? [
        { label: 'Inicio', path: '/docente', icon: <House size={17} /> },
        { label: 'Mis cursos', path: '/docente/comisiones', icon: <School size={17} /> },
        { label: 'Horarios', path: '/docente/horarios', icon: <CalendarClock size={17} /> },
        { label: 'Planificación', path: '/docente/planificacion', icon: <ClipboardList size={17} /> },
        { label: 'Notas', path: '/docente/notas', icon: <BarChart3 size={17} /> },
        { label: 'Exámenes', path: '/docente/examenes', icon: <GraduationCap size={17} /> },
        { label: 'Asistencia', path: '/docente/asistencia', icon: <ClipboardCheck size={17} /> },
        { label: 'Disponibilidad', path: '/docente/disponibilidad', icon: <CalendarDays size={17} /> },
        { label: 'Biblioteca', path: '/docente/biblioteca', icon: <Library size={17} /> },
        { label: 'Tareas', path: '/docente/tareas', icon: <ClipboardList size={17} /> },
        { label: 'Calendario', path: '/docente/calendario', icon: <CalendarDays size={17} /> },
        { label: 'Videollamadas', path: '/docente/video', icon: <Video size={17} /> },
        { label: 'Mensajes', path: '/docente/mensajes', icon: <MessageSquare size={17} /> },
      ]
    : []

  const studentEducativaItems: NavItem[] = (isStudentEducativaContext
    ? [
        { label: 'Mi credencial', path: '/estudiante/acceso', icon: <KeyRound size={17} />, module: 'access' },
        { label: 'Inicio', path: '/estudiante', icon: <House size={17} /> },
        { label: 'Mis formaciones', path: '/estudiante/formaciones', icon: <GraduationCap size={17} /> },
        { label: 'Académico', path: '/estudiante/academico', icon: <BookOpen size={17} /> },
        { label: 'Justificaciones', path: '/estudiante/justificaciones', icon: <FileText size={17} /> },
        { label: 'Aula virtual', path: '/estudiante/aula', icon: <Presentation size={17} /> },
        { label: 'Videollamadas', path: '/estudiante/video', icon: <Video size={17} /> },
        { label: 'Biblioteca', path: '/estudiante/biblioteca', icon: <Library size={17} /> },
        { label: 'Tareas', path: '/estudiante/tareas', icon: <ClipboardList size={17} /> },
        { label: 'Calendario', path: '/estudiante/calendario', icon: <CalendarDays size={17} /> },
        { label: 'Trayectoria', path: '/estudiante/trayectoria', icon: <Compass size={17} /> },
        { label: 'Pagos', path: '/estudiante/pagos', icon: <CreditCard size={17} /> },
        { label: 'Certificaciones', path: '/estudiante/certificaciones', icon: <Award size={17} /> },
        { label: 'Mensajes', path: '/estudiante/mensajes', icon: <MessageSquare size={17} /> },
        { label: 'Tienda', path: '/estudiante/tienda', icon: <Shirt size={17} />, module: 'clothing' },
        { label: 'Perfil', path: '/estudiante/perfil', icon: <UserRound size={17} /> },
        { label: 'Ayuda Clicky', path: '/assistant', icon: <LifeBuoy size={17} /> },
      ]
    : []).filter((i) => !i.module || moduleEnabled(i.module))

  const groups = showAdminArea ? getFilteredGroups(moduleEnabled) : []
  const familyItems: NavItem[] = isFamilyEducativaContext && activeCompanySlug
    ? [
        { label: 'Inicio', path: `/familia/${activeCompanySlug}`, icon: <House size={17} /> },
        { label: 'Pagos', path: `/familia/${activeCompanySlug}/pagos`, icon: <CreditCard size={17} /> },
        { label: 'Documentos', path: `/familia/${activeCompanySlug}/documentos`, icon: <FileText size={17} /> },
        { label: 'Trámites', path: `/familia/${activeCompanySlug}/tramites`, icon: <ClipboardList size={17} /> },
        { label: 'Autorizaciones', path: `/familia/${activeCompanySlug}/autorizaciones`, icon: <ShieldCheck size={17} /> },
        { label: 'Mensajes', path: `/familia/${activeCompanySlug}/mensajes`, icon: <MessageSquare size={17} /> },
        { label: 'Ayuda Clicky', path: '/assistant', icon: <LifeBuoy size={17} /> },
      ]
    : []
  const studentItems = navMode === 'student' ? studentNav.filter((item) => moduleEnabled(item.module)) : []
  const teacherItems = isTeacher ? teacherNav : []
  const delegateItems = isDelegate ? delegateNav.filter((item) => moduleEnabled(item.module)) : []
  const delegateBottomItems = isDelegate ? delegateItems.filter((item) => item.path !== '/delegate/profile') : []
  const superadminItems = isSuperAdmin ? superadminNav : []
  const superadminCrumb = navMode === 'superadmin'
    ? (location.pathname.match(/^\/superadmin\/companies\/[^/]+\/detail/)
        ? 'Empresas / Detalle'
        : location.pathname === '/superadmin'
          ? 'Dashboard'
          : superadminItems
              .filter((item) => item.path !== '/superadmin')
              .sort((a, b) => b.path.length - a.path.length)
              .find((item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`))?.label ?? 'Panel')
    : null
  const superadminBottomItems = isSuperAdmin ? superadminBottomNav : []
  const superadminMoreItems = isSuperAdmin ? superadminItems.filter((i) => !superadminBottomNav.some((b) => b.path === i.path)) : []
  const allItems = navMode === 'superadmin' ? superadminItems
    : navMode === 'group' ? groupItems
    : navMode === 'fitness' ? fitnessItems
    : navMode === 'natatorios' ? natatoriosItems
    : navMode === 'educativa' ? educativaItems
    : navMode === 'admin' ? groups.flatMap((g) => g.items)
    : navMode === 'delegate' ? delegateItems
    : navMode === 'teacher' ? teacherItems
    : navMode === 'docente' ? docenteNav
    : navMode === 'family' ? familyItems
    : navMode === 'studentEducativa' ? studentEducativaItems
    : studentItems
  const primaryItems = navMode === 'admin'
    ? bottomPrimary.filter((p) => allItems.some((i) => i.path === p.path))
    : allItems
  const showStudentPayments = !isAdmin && !isTeacher && !isDelegate && !isSuperAdmin && moduleEnabled('payments')

  // Contenido del panel "Más": se adapta a la vertical/rol activo.
  const moreSections: NavGroup[] =
    navMode === 'superadmin' ? superadminSidebarGroups
      .map((group) => ({
        name: group.name,
        key: `sa-${group.name}`,
        items: superadminMoreItems.filter((item) => group.paths.includes(item.path)),
      }))
      .filter((group) => group.items.length > 0)
    : navMode === 'educativa' ? visibleEducativaGroups
    : navMode === 'fitness' ? visibleFitnessGroups
    : navMode === 'natatorios' ? visibleNatatoriosGroups
    : navMode === 'admin' ? groups
    : navMode === 'group' ? (groupItems.length ? [{ name: 'Grupo', key: 'g-more', items: groupItems }] : [])
    : navMode === 'teacher' ? [{ name: 'Navegación', key: 't-more', items: teacherItems }]
    : navMode === 'docente' ? [{ name: 'Navegación', key: 'd-more', items: docenteNav }]
    : navMode === 'delegate' ? [{ name: 'Navegación', key: 'dl-more', items: delegateItems }]
    : navMode === 'family' ? [{ name: 'Navegación', key: 'f-more', items: familyItems }]
    : navMode === 'studentEducativa' ? [{ name: 'Navegación', key: 'se-more', items: studentEducativaItems }]
    : [{ name: 'Navegación', key: 's-more', items: studentItems }]

  const bottomPaths = new Set(
    (isSuperAdmin ? superadminBottomItems
      : isEducativaContext ? educativaBottomItems
      : isFitnessContext ? fitnessBottomItems
      : isNatatoriosContext ? natatoriosBottomItems
      : navMode === 'admin' ? primaryItems
      : navMode === 'group' ? groupItems
      : navMode === 'delegate' ? delegateBottomItems
      : navMode === 'teacher' ? teacherItems
      : familyItems
    ).map((item) => item.path),
  )

  const educativaHasMore = educativaItems.length > educativaBottomItems.length
  const fitnessHasMore = fitnessItems.length > fitnessBottomItems.length
  const natatoriosHasMore = !isNatatoriosPortalRoute && natatoriosAvailableItems.length > natatoriosBottomItems.length

  // Hijas del Group activo (acceso heredado): aparecen como Company con parentCompanyId == group.
  const groupChildren = navMode === 'group' && activeCompany
    ? (companies ?? []).filter((c) => c.parentCompanyId === (activeCompany.id ?? activeCompany.companyId ?? ''))
    : []

  const enterChildCompany = (child: Company) => {
    switchCompany(child, 'direct')
    if (child.vertical === 'Educativa') {
      navigate(`/educativa/${companySlugValue(child)}`)
    } else if (child.vertical === 'Fitness') {
      navigate('/fitness')
    } else if (child.vertical === 'Natatorios') {
      navigate('/natatorios')
    } else {
      navigate('/admin')
    }
  }

  const selectCompany = (company: Company, selMode: 'direct' | 'group') => {
    switchCompany(company, selMode)
    setCompanyOpen(false)
    setMoreOpen(false)
    const slug = companySlugValue(company)
    if (selMode === 'group') {
      navigate(`/group-admin/${slug}`)
    } else if (company.vertical === 'Educativa' && company.structureType !== 'Group') {
      navigate(`/educativa/${slug}/commissions`)
    } else if (company.vertical === 'Fitness') {
      navigate('/fitness')
    } else if (company.vertical === 'Natatorios') {
      navigate('/natatorios')
    } else if (location.pathname.startsWith('/group-admin')) {
      navigate('/admin')
    }
  }

  useEffect(() => {
    if (!token || !user) navigate('/login', { replace: true })
  }, [token, user, navigate])

  useEffect(() => {
    if (token) fetchCompanies()
  }, [token, fetchCompanies])

  useEffect(() => { setDrawerOpen(false); setMoreOpen(false); setCompanyOpen(false) }, [location.pathname])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setCompanyOpen(false)
      setAttendanceChoice(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  if (!token || !user) return null

  const handleLogout = async () => { await logout(); navigate('/login') }

  const navLink = (item: NavItem, cls: string) => {
    if (item.comingSoon) {
      return (
        <div
          key={`${item.label}-planned`}
          className={`${cls} cursor-default items-center justify-between text-slate-500 dark:text-slate-400 opacity-70 dark:text-slate-600`}
          aria-disabled="true"
          title="Disponible en próximas etapas"
        >
          <span className="flex items-center gap-3">
            <span className="flex shrink-0 items-center justify-center text-base [&>svg]:h-[17px] [&>svg]:w-[17px]">{item.icon}</span>
            {item.label}
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            Próximamente
          </span>
        </div>
      )
    }

    const active = isItemActive(item.path)
    return (
      <Link key={`${item.path}-${item.label}`} to={item.path}
        aria-current={active ? 'page' : undefined}
        className={`${cls} ${active ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'}`}>
        <span className="flex shrink-0 items-center justify-center text-base [&>svg]:h-[17px] [&>svg]:w-[17px]">{item.icon}</span>
        {item.label}
      </Link>
    )
  }

  const isAttendanceRoute = location.pathname === '/admin/attendance' || location.pathname.startsWith('/admin/attendance/')

  // Item "Asistencia" expandible: Alumnos / Personal. Se mantiene activo en cualquiera de las dos rutas.
  const renderAdminItem = (item: NavItem, cls: string) => {
    if (item.path !== '/admin/attendance') return navLink(item, cls)

    const open = attendanceOpen || isAttendanceRoute

    return (
      <div key={item.path}>
        <button
          type="button"
          onClick={() => setAttendanceOpen((v) => !v)}
          className={`w-full ${cls} ${isAttendanceRoute ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'}`}>
          <span className="text-base">{item.icon}</span>
          {item.label}
          <svg className={`ml-auto h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        {open && (
          <div className="ml-4 mt-0.5 flex flex-col gap-0.5 border-l border-slate-200 pl-2 dark:border-slate-700">
            <Link to="/admin/attendance" onClick={() => setAttendanceOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${location.pathname === '/admin/attendance' ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'}`}>
              <span className="text-sm">👥</span>
              Alumnos
            </Link>
            <Link to="/admin/attendance/staff" onClick={() => setAttendanceOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${location.pathname === '/admin/attendance/staff' ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'}`}>
              <span className="text-sm">✅</span>
              Personal
            </Link>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 dark:bg-slate-950">
      <NoIndex />
      {/* Top bar */}
      <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center border-b border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 sm:h-16">
        <div className="flex w-full items-center justify-between gap-2 px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button onClick={() => setDrawerOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Menú">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            {(isSuperAdmin || isEducativaContext) && (
              <button
                type="button"
                onClick={toggleSidebar}
                className="hidden h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:flex"
                aria-label={sidebarCollapsed ? 'Mostrar menú lateral' : 'Ocultar menú lateral'}
                title={sidebarCollapsed ? 'Mostrar menú lateral' : 'Ocultar menú lateral'}
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={sidebarCollapsed ? 'M4 6h16M4 12h16M4 18h16' : 'M4 6h10M4 12h10M4 18h10M18 6l-4 6 4 6'} />
                </svg>
              </button>
            )}
            {isSuperAdmin ? (
              <Link to="/superadmin" className="flex min-w-0 items-center gap-2.5 rounded-xl px-1 py-1">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-blue-700 text-xs font-black text-white shadow-sm">CC</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-black tracking-tight sm:text-base">ClassClick</span>
                  <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Centro de control</span>
                </span>
              </Link>
            ) : companyList.length > 1 ? (
              <div className="relative min-w-0">
                <button onClick={() => setCompanyOpen(!companyOpen)}
                  className="flex items-center gap-2 rounded-xl px-1 py-1 transition hover:bg-slate-50 dark:hover:bg-slate-800">
                  <LogoOrFallback src={imgUrl(companyLogo)} alt={companyName} />
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="truncate text-base font-black tracking-tight sm:text-lg">{companyName}</span>
                    <svg className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>

                {companyOpen && (
                  <>
                    <div className="fixed inset-0 z-50" onClick={() => setCompanyOpen(false)} />
                    <div className="absolute left-0 top-full z-50 mt-1 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                      <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Cambiar empresa</p>
                      <CompanySwitcherList
                        companies={companyList}
                        activeCompanySlug={activeCompanySlug}
                        onSelect={selectCompany}
                      />
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link to="/" className="flex items-center gap-2 min-w-0">
                <LogoOrFallback src={imgUrl(companyLogo)} alt={companyName} />
                <span className="truncate text-base font-black tracking-tight sm:text-lg">{companyName}</span>
              </Link>
            )}
            {superadminCrumb && (
              <div className="hidden items-center gap-1.5 border-l border-slate-200 pl-3 text-xs text-slate-500 dark:text-slate-400 dark:border-slate-700 md:flex">
                <span>SuperAdmin</span>
                <span aria-hidden="true">/</span>
                <span className="max-w-[220px] truncate font-semibold text-slate-700 dark:text-slate-200">{superadminCrumb}</span>
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <NotificationsBell />
            <button onClick={() => setMode(themeNext[mode])}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-xs transition hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 sm:h-9 sm:w-9 sm:text-sm [&>svg]:h-4 [&>svg]:w-4"
              aria-label={`Cambiar tema (actual: ${mode})`}
              title={`Tema: ${mode}`}>{themeIcons[mode]}</button>
            <span className="hidden text-sm text-slate-500 dark:text-slate-400 sm:inline">{user.name ?? user.email}</span>
            <button type="button" onClick={handleLogout}
              aria-label="Cerrar sesión"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 sm:h-9 sm:w-auto sm:px-3.5 sm:text-sm">
              <svg className="h-4 w-4 sm:hidden" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H9m4 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1" />
              </svg>
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 pb-[calc(env(safe-area-inset-bottom)+96px)] lg:pb-0">
        {/* Desktop sidebar */}
        <aside className={`hidden shrink-0 overflow-y-auto scrollbar-hide border-r border-slate-200 bg-white transition-all duration-200 dark:border-slate-800 dark:bg-slate-900 lg:block ${isSuperAdmin && sidebarCollapsed ? 'w-0 overflow-hidden border-r-0' : isEducativaContext && sidebarCollapsed ? 'w-[68px]' : 'w-60'}`}>
          <nav className="flex flex-col gap-4 p-3 pb-8">
            {navMode === 'superadmin' ? (
              <div className="flex flex-col gap-4">
                <Link to="/superadmin" className="rounded-2xl bg-gradient-to-br from-slate-900 to-blue-950 px-4 py-3 text-white transition hover:opacity-95">
                  <p className="text-sm font-black">Panel SuperAdmin</p>
                  <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">Control central ClassClick</p>
                </Link>
                {superadminSidebarGroups.map((group) => {
                  const items = superadminItems.filter((item) => group.paths.includes(item.path))
                  if (items.length === 0) return null
                  return (
                    <div key={group.name}>
                      <h3 className="mb-1 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{group.name}</h3>
                      <div className="flex flex-col gap-0.5">
                        {items.map((item) => navLink(item,
                          'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )
            : navMode === 'group' ? (
              <div className="flex flex-col gap-0.5">
                {groupItems.map((item) => navLink(item,
                  'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))}
                {groupChildren.length > 0 && (
                  <>
                    <h3 className="mb-1 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Empresas</h3>
                    {groupChildren.map((child) => (
                      <button key={child.parentCompanyId ?? child.companyId ?? child.slug} type="button" onClick={() => enterChildCompany(child)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800">
                        <span className="truncate">{child.name}</span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${verticalBadge(child.vertical).className}`}>
                          {verticalBadge(child.vertical).label}
                        </span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )
            : navMode === 'fitness' ? visibleFitnessGroups.map((group) => (
              <div key={group.key}>
                <h3 className="mb-1 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{group.name}</h3>
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => navLink(item,
                    'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))}
                </div>
              </div>
            ))
            : navMode === 'natatorios' ? visibleNatatoriosGroups.map((group) => (
              <div key={group.key}>
                <h3 className="mb-1 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{group.name}</h3>
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => navLink(item,
                    'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))}
                </div>
              </div>
            ))
            : navMode === 'educativa' ? (sidebarCollapsed ? (
              <div className="flex flex-col items-center gap-0.5">
                {visibleEducativaGroups.map((group) => (
                  <div key={group.key} className="flex w-full flex-col items-center gap-0.5 border-b border-slate-100 py-1.5 last:border-0 dark:border-slate-800">
                    {group.items.map((item) => {
                      const active = isItemActive(item.path)
                      return (
                        <Link
                          key={`${item.path}-${item.label}`}
                          to={item.path}
                          title={item.label}
                          aria-label={item.label}
                          aria-current={active ? 'page' : undefined}
                          className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${active ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'}`}
                        >
                          <span className="flex h-5 w-5 items-center justify-center [&>svg]:h-[18px] [&>svg]:w-[18px]">{item.icon}</span>
                        </Link>
                      )
                    })}
                  </div>
                ))}
              </div>
            ) : visibleEducativaGroups.map((group) => {
              const hasActive = group.items.some((item) => isItemActive(item.path))
              const open = openNavGroups[group.key] ?? (group.key === activeEducativaGroupKey)
              return (
                <div key={group.key}>
                  <button
                    type="button"
                    onClick={() => toggleNavGroup(group.key)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <span className="flex items-center gap-1.5">
                      {group.name}
                      {hasActive && <span className="h-1.5 w-1.5 rounded-full bg-blue-500" aria-hidden="true" />}
                    </span>
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? '' : '-rotate-90'}`} aria-hidden="true" />
                  </button>
                  {open && (
                    <div className="flex flex-col gap-0.5">
                      {group.items.map((item) => navLink(item,
                        'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))}
                    </div>
                  )}
                </div>
              )
            }))
            : navMode === 'admin' ? groups.map((group) => (
              <div key={group.key}>
                <h3 className="mb-1 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  {group.name}
                </h3>
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => renderAdminItem(item,
                    'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))}
                </div>
              </div>
            )) : navMode === 'teacher' ? teacherItems.map((item) => navLink(item,
              'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))
            : navMode === 'docente' ? docenteNav.map((item) => navLink(item,
              'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))
            : navMode === 'delegate' ? delegateItems.map((item) => navLink(item,
              'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))
            : navMode === 'family' ? familyItems.map((item) => navLink(item,
              'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))
            : navMode === 'studentEducativa' ? studentEducativaItems.map((item) => navLink(item,
              'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))
            : studentItems.map((item) => navLink(item,
              'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition'))}
          </nav>
        </aside>

        {/* Mobile drawer overlay */}
        {drawerOpen && (
          <>
            <div className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
            <aside
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Menú de navegación"
              tabIndex={-1}
              className="fixed bottom-0 left-0 top-14 z-40 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 lg:hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Menú</p>
                <button type="button" onClick={() => setDrawerOpen(false)} data-autofocus
                  aria-label="Cerrar menú"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
                {navMode === 'admin' ? groups.map((group) => (
                  <div key={group.key} className="mb-4">
                    <h3 className="mb-1 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                      {group.name}
                    </h3>
                    <div className="flex flex-col gap-0.5">
                      {group.items.map((item) => renderAdminItem(item,
                        'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))}
                    </div>
                  </div>
                )) : navMode === 'superadmin' ? superadminItems.map((item) => navLink(item,
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))
                : navMode === 'group' ? (
                  <div className="flex flex-col gap-0.5">
                    {groupItems.map((item) => navLink(item,
                      'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))}
                    {groupChildren.length > 0 && (
                      <>
                        <h3 className="mb-1 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Empresas</h3>
                        {groupChildren.map((child) => (
                          <button key={child.parentCompanyId ?? child.companyId ?? child.slug} type="button" onClick={() => enterChildCompany(child)}
                            className="flex w-full items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800">
                            <span className="truncate">{child.name}</span>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${verticalBadge(child.vertical).className}`}>
                              {verticalBadge(child.vertical).label}
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                )
                : navMode === 'fitness' ? visibleFitnessGroups.map((group) => (
                  <div key={group.key}>
                    <h3 className="mb-1 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{group.name}</h3>
                    <div className="flex flex-col gap-0.5">
                      {group.items.map((item) => navLink(item,
                        'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))}
                    </div>
                  </div>
                ))
                : navMode === 'natatorios' ? visibleNatatoriosGroups.map((group) => (
                  <div key={group.key}>
                    <h3 className="mb-1 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{group.name}</h3>
                    <div className="flex flex-col gap-0.5">
                      {group.items.map((item) => navLink(item,
                        'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))}
                    </div>
                  </div>
                ))
                : navMode === 'educativa' ? visibleEducativaGroups.map((group) => {
                  const hasActive = group.items.some((item) => isItemActive(item.path))
                  const open = openNavGroups[group.key] ?? (group.key === activeEducativaGroupKey)
                  return (
                    <div key={group.key}>
                      <button
                        type="button"
                        onClick={() => toggleNavGroup(group.key)}
                        aria-expanded={open}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <span className="flex items-center gap-1.5">
                          {group.name}
                          {hasActive && <span className="h-1.5 w-1.5 rounded-full bg-blue-500" aria-hidden="true" />}
                        </span>
                        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? '' : '-rotate-90'}`} aria-hidden="true" />
                      </button>
                      {open && (
                        <div className="flex flex-col gap-0.5">
                          {group.items.map((item) => navLink(item,
                            'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))}
                        </div>
                      )}
                    </div>
                  )
                })
                : navMode === 'teacher' ? teacherItems.map((item) => navLink(item,
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))
                : navMode === 'docente' ? docenteNav.map((item) => navLink(item,
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))
                : navMode === 'delegate' ? delegateItems.map((item) => navLink(item,
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))
                : navMode === 'family' ? familyItems.map((item) => navLink(item,
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))
                : navMode === 'studentEducativa' ? studentEducativaItems.map((item) => navLink(item,
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))
                : studentItems.map((item) => navLink(item,
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition'))}
              </nav>
              <div className="border-t border-slate-200 p-3 dark:border-slate-800">
                <button onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50 dark:hover:bg-red-950/50">
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Cerrar sesión
                </button>
              </div>
            </aside>
          </>
        )}

        {/* Main */}
        <main className="min-w-0 flex-1 overflow-x-auto px-3 py-4 sm:px-5 sm:py-6 lg:px-8 lg:py-8">
          {showAdminArea && (
            <div className={isDashboardRoute ? 'mx-auto w-full max-w-[1320px] px-4 sm:px-6' : ''}>
              <CompanyBillingBanner />
            </div>
          )}
          <ToastProvider>
            <Outlet key={activeCompanySlug ?? 'none'} />
            {clickyBottomReserve > 0 && (
              <div
                aria-hidden="true"
                data-clicky-bottom-reserve={clickyBottomReserve}
                style={{ height: clickyBottomReserve }}
              />
            )}
          </ToastProvider>
        </main>
      </div>
        {/* Mobile bottom nav */}
        {isSuperAdmin ? (
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center border-t border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          {superadminBottomItems.map((item) => {
            const active = isItemActive(item.path)
            return (
              <Link key={`${item.path}-${item.label}`} to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition sm:text-xs ${
                  active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                <span className="text-lg sm:text-xl">{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
          {superadminMoreItems.length > 0 && (
            <button onClick={() => setMoreOpen(true)}
              className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-300 sm:text-xs">
              <span className="text-lg sm:text-xl">⋯</span>
              Más
            </button>
          )}
        </nav>
      ) : isGroupContext ? (
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center border-t border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          {groupItems.map((item) => {
            const active = isItemActive(item.path)
            return (
              <Link key={`${item.path}-${item.label}`} to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition sm:text-xs ${
                  active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                <span className="text-lg sm:text-xl">{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
        </nav>
      ) : isEducativaContext ? (
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center border-t border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          {educativaBottomItems.map((item) => {
            const active = isItemActive(item.path)
            return (
              <Link key={`${item.path}-${item.label}`} to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition sm:text-xs ${
                  active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                <span className="flex items-center justify-center text-lg sm:text-xl [&>svg]:h-5 [&>svg]:w-5">{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
          {educativaHasMore && (
            <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog"
              className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold text-slate-500 transition hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 sm:text-xs">
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
              Más
            </button>
          )}
        </nav>
      ) : isFitnessContext ? (
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center border-t border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          {fitnessBottomItems.map((item) => {
            const active = isItemActive(item.path)
            return (
              <Link key={`${item.path}-${item.label}`} to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition sm:text-xs ${
                  active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                <span className="text-lg sm:text-xl">{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
          {fitnessHasMore && (
            <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog"
              className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-300 sm:text-xs">
              <span className="text-lg sm:text-xl">⋯</span>
              Más
            </button>
          )}
        </nav>
      ) : isNatatoriosContext ? (
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center border-t border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          {natatoriosBottomItems.map((item) => {
            const active = (() => { const [itemPath, itemQuery] = item.path.split('?'); if (!itemQuery) return isItemActive(item.path); const current = new URLSearchParams(location.search).get('tab') ?? 'home'; return location.pathname === itemPath && current === new URLSearchParams(itemQuery).get('tab'); })()
            return (
              <Link key={`${item.path}-${item.label}`} to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition sm:text-xs ${
                  active ? 'text-[#3478FF] dark:text-[#3B9EFF]' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                <span className="text-lg sm:text-xl">{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
          {natatoriosHasMore && (
            <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog"
              className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-300 sm:text-xs">
              <span className="text-lg sm:text-xl">⋯</span>
              Más
            </button>
          )}
        </nav>
      ) : navMode === 'admin' ? (
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center border-t border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          {primaryItems.map((item) => {
            const active = isItemActive(item.path)
            return (
              <Link key={`${item.path}-${item.label}`} to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition sm:text-xs ${
                  active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                <span className="text-lg sm:text-xl">{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
          {allItems.length > primaryItems.length && (
            <button onClick={() => setMoreOpen(true)}
              className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-300 sm:text-xs">
              <span className="text-lg sm:text-xl">⋯</span>
              Más
            </button>
          )}
        </nav>
      ) : isDelegate ? (
        /* Floating pill nav for delegate */
        <>
          <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] md:hidden pointer-events-none">
            <div className="pointer-events-auto mx-auto w-full max-w-md rounded-[30px] border border-slate-200 bg-white/95 backdrop-blur-xl px-3 py-2 shadow-[0_16px_40px_rgba(15,23,42,0.18)] dark:border-slate-700 dark:bg-slate-900/95">
              <div className="grid grid-cols-5 items-end gap-1">
                {delegateBottomItems.map((item) => {
                  const active = isItemActive(item.path)
                  return (
                    <Link key={`${item.path}-${item.label}`} to={item.path}
                      className={`flex flex-col items-center justify-center py-1 rounded-2xl transition ${
                        active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                      <span className="text-xl">{item.icon}</span>
                      <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          </nav>
        </>
      ) : isFamilyEducativaContext ? (
        /* Floating pill nav for educativa families */
        <>
          <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] md:hidden pointer-events-none">
            <div className="pointer-events-auto mx-auto w-full max-w-md rounded-[30px] border border-slate-200 bg-white/95 backdrop-blur-xl px-2 py-2 shadow-[0_16px_40px_rgba(15,23,42,0.18)] dark:border-slate-700 dark:bg-slate-900/95">
              <div className="grid grid-cols-2 items-end gap-1">
                {familyItems.map((item) => {
                  const active = isItemActive(item.path)
                  return (
                    <Link key={`${item.path}-${item.label}`} to={item.path}
                      className={`flex flex-col items-center justify-center py-1 rounded-2xl transition ${
                        active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                      <span className="flex items-center justify-center text-xl [&>svg]:h-5 [&>svg]:w-5">{item.icon}</span>
                      <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          </nav>
        </>
      ) : isStudentEducativaContext ? (
        /* Floating pill nav for educativa student */
        <>
          <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] md:hidden pointer-events-none">
            <div className="pointer-events-auto mx-auto w-full max-w-md rounded-[30px] border border-slate-200 bg-white/95 backdrop-blur-xl px-2 py-2 shadow-[0_16px_40px_rgba(15,23,42,0.18)] dark:border-slate-700 dark:bg-slate-900/95">
              <div className="grid grid-cols-6 items-end gap-1">
                {studentEducativaItems.map((item) => {
                  const active = isItemActive(item.path) || (item.path !== '/estudiante' && location.pathname.startsWith(item.path))
                  return (
                    <Link key={`${item.path}-${item.label}`} to={item.path}
                      className={`flex flex-col items-center justify-center py-1 rounded-2xl transition ${
                        active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                      <span className="flex items-center justify-center text-xl [&>svg]:h-5 [&>svg]:w-5">{item.icon}</span>
                      <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          </nav>
        </>
      ) : isTeacher ? (
        /* Floating pill nav for teacher */
        <>
          <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] md:hidden pointer-events-none">
            <div className="pointer-events-auto mx-auto w-full max-w-md rounded-[30px] border border-slate-200 bg-white/95 backdrop-blur-xl px-3 py-2 shadow-[0_16px_40px_rgba(15,23,42,0.18)] dark:border-slate-700 dark:bg-slate-900/95">
              <div className="grid grid-cols-4 items-end gap-1">
                {teacherItems.map((item) => {
                  const active = isItemActive(item.path)
                  return (
                    <Link key={`${item.path}-${item.label}`} to={item.path}
                      className={`flex flex-col items-center justify-center py-1 rounded-2xl transition ${
                        active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                      <span className="text-xl">{item.icon}</span>
                      <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          </nav>
        </>
      ) : (
        /* Floating pill nav for students */
        <>
          <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] md:hidden pointer-events-none">
            <div className="pointer-events-auto mx-auto w-full max-w-md rounded-[30px] border border-slate-200 bg-white/95 backdrop-blur-xl px-3 py-2 shadow-[0_16px_40px_rgba(15,23,42,0.18)] dark:border-slate-700 dark:bg-slate-900/95">
              <div className={`grid ${showStudentPayments ? 'grid-cols-5 items-end' : 'grid-cols-4 items-center'} gap-1`}>
                <Link to="/student"
                  className={`flex flex-col items-center justify-center py-1 rounded-2xl transition ${location.pathname === '/student' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                  <span className="text-[10px] font-medium mt-0.5">Inicio</span>
                </Link>
                <Link to="/student/courses"
                  className={`flex flex-col items-center justify-center py-1 rounded-2xl transition ${location.pathname.startsWith('/student/courses') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                  <span className="text-[10px] font-medium mt-0.5">Cursos</span>
                </Link>
                <button onClick={() => setCarnetOpen(true)}
                  className={showStudentPayments
                    ? 'flex flex-col items-center justify-center'
                    : 'flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'}>
                  <span className={showStudentPayments
                    ? '-mt-10 flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white bg-slate-950 text-white shadow-[0_12px_28px_rgba(15,23,42,0.24)] dark:border-slate-950 dark:bg-slate-100 dark:text-slate-950'
                    : 'flex h-7 w-7 items-center justify-center'}>
                    <svg className={showStudentPayments ? 'h-8 w-8' : 'h-5 w-5'} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0" /></svg>
                  </span>
                  <span className={showStudentPayments ? 'text-[10px] font-semibold text-slate-900 dark:text-white -mt-0.5' : 'text-[10px] font-medium mt-0.5'}>Carnet</span>
                </button>
                {showStudentPayments && (
                  <Link to="/student/payments"
                    className={`flex flex-col items-center justify-center py-1 rounded-2xl transition ${location.pathname.startsWith('/student/payments') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                    <span className="text-[10px] font-medium mt-0.5">Pagos</span>
                  </Link>
                )}
                <Link to="/student/profile"
                  className={`flex flex-col items-center justify-center py-1 rounded-2xl transition ${location.pathname === '/student/profile' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                  <span className="text-[10px] font-medium mt-0.5">Perfil</span>
                </Link>
              </div>
            </div>
          </nav>
          {carnetOpen && (
            <Suspense fallback={null}>
              <StudentCarnetModal open onClose={() => setCarnetOpen(false)} />
            </Suspense>
          )}
        </>
      )}

      {/* "Más" overlay - full screen grid */}
      {moreOpen && (
        <>
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={() => setMoreOpen(false)} aria-hidden="true" />
          <div
            ref={moreRef}
            role="dialog"
            aria-modal="true"
            aria-label="Todos los módulos"
            tabIndex={-1}
            className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5 pb-8 shadow-2xl supports-[height:100dvh]:max-h-[85dvh] dark:bg-slate-900"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 2rem)' }}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-black">Todos los módulos</h2>
              <button type="button" onClick={() => setMoreOpen(false)} aria-label="Cerrar" data-autofocus
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {isSuperAdmin ? (
              <div>
                <h3 className="mb-2 px-1 text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Todas las opciones
                </h3>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {superadminMoreItems.map((item) => {
                    const active = isItemActive(item.path)
                    return (
                      <Link key={`${item.path}-${item.label}`} to={item.path} onClick={() => setMoreOpen(false)}
                        aria-current={active ? 'page' : undefined}                        className={`flex flex-col items-center justify-center gap-1 rounded-2xl p-3 text-center transition ${
                          active ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'}`}>
                        <span className="text-2xl">{item.icon}</span>
                        <span className="text-[10px] font-semibold leading-tight sm:text-xs">{item.label}</span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            ) : navMode === 'admin' ? groups.map((group) => {
              // Skip group if all items are already in bottom bar
              if (group.items.every((i) => primaryItems.some((p) => p.path === i.path))) return null
              return (
                <div key={group.key} className="mb-4">
                  <h3 className="mb-2 px-1 text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    {group.name}
                  </h3>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {group.items.map((item) => {
                      if (primaryItems.some((p) => p.path === item.path)) return null
                      const active = isItemActive(item.path)
                      const tileCls = `flex flex-col items-center justify-center gap-1 rounded-2xl p-3 text-center transition ${
                        active ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'}`
                      if (item.path === '/admin/attendance') {
                        return (
                          <button key={item.path} type="button" onClick={() => { setMoreOpen(false); setAttendanceChoice(true) }} className={tileCls}>
                            <span className="text-2xl">{item.icon}</span>
                            <span className="text-[10px] font-semibold leading-tight sm:text-xs">{item.label}</span>
                          </button>
                        )
                      }
                      return (
                        <Link key={`${item.path}-${item.label}`} to={item.path} onClick={() => setMoreOpen(false)} aria-current={active ? 'page' : undefined} className={tileCls}>
                          <span className="text-2xl">{item.icon}</span>
                          <span className="text-[10px] font-semibold leading-tight sm:text-xs">{item.label}</span>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )
            }) : moreSections.map((group) => {
              const items = group.items.filter((item) => !bottomPaths.has(item.path))
              if (items.length === 0) return null
              return (
                <div key={group.key} className="mb-4">
                  <h3 className="mb-2 px-1 text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    {group.name}
                  </h3>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {items.map((item) => {
                      const active = isItemActive(item.path)
                      const tileCls = `flex flex-col items-center justify-center gap-1 rounded-2xl p-3 text-center transition ${
                        active ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'}`
                      return (
                        <Link key={`${item.path}-${item.label}`} to={item.path} onClick={() => setMoreOpen(false)} aria-current={active ? 'page' : undefined} className={tileCls}>
                          <span className="text-2xl">{item.icon}</span>
                          <span className="text-[10px] font-semibold leading-tight sm:text-xs">{item.label}</span>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )
            })}
            {!isSuperAdmin && companyList.length > 1 && (
              <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <p className="mb-2 px-1 text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Cambiar empresa</p>
                <div className="grid grid-cols-1 gap-1">
                  <CompanySwitcherList
                    companies={companyList}
                    activeCompanySlug={activeCompanySlug}
                    onSelect={selectCompany}
                  />
                </div>
              </div>
            )}
            <div className="mt-2 border-t border-slate-200 pt-4 dark:border-slate-800">
              <button onClick={() => { setMoreOpen(false); handleLogout() }}
                className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50 dark:hover:bg-red-950/50">
                <span>🚪</span>
                Cerrar sesión
              </button>
            </div>
          </div>
        </>
      )}

      {/* Chooser móvil: Asistencia -> Alumnos / Personal */}
      {attendanceChoice && (
        <>
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={() => setAttendanceChoice(false)} aria-hidden="true" />
          <div role="dialog" aria-modal="true" aria-label="Elegir tipo de asistencia"
            className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5 pb-8 shadow-2xl supports-[height:100dvh]:max-h-[85dvh] dark:bg-slate-900"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 2rem)' }}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-black">Asistencia</h2>
              <button type="button" onClick={() => setAttendanceChoice(false)} aria-label="Cerrar"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => { setAttendanceChoice(false); navigate('/admin/attendance') }}
                className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 p-4 text-center transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                <span className="text-3xl">👥</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">Asistencia de alumnos</span>
              </button>
              <button
                onClick={() => { setAttendanceChoice(false); navigate('/admin/attendance/staff') }}
                className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 p-4 text-center transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                <span className="text-3xl">✅</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">Asistencia del personal</span>
              </button>
            </div>
          </div>
        </>
      )}

      <ClickyLayoutContext.Provider value={clickyLayoutControls}>
        {(isAdmin || isStudent || isNatatoriosInstructor || (isNatatoriosPortalRoute && (isDelegate || isNatatoriosContext))) && !isSuperAdmin && (!isGroupContext || !!activeCompany?.vertical) && activeCompanySlug && !location.pathname.startsWith('/assistant') && assistantReady && (
          <ClickyGate
            surface={isAdmin || isNatatoriosInstructor ? 'admins' : 'students'}
            mode="company"
            companySlug={activeCompanySlug}
            audience={isAdmin ? 'admin' : isNatatoriosInstructor ? 'instructor' : 'student'}
            verticalHint={assistantVerticalHint}
            userName={assistantUserName}
            userId={assistantUserId}
          />
        )}
      </ClickyLayoutContext.Provider>
    </div>
  )
}

function LogoOrFallback({ src, alt }: { src: string | null; alt: string }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-[10px] font-bold text-white sm:h-8 sm:w-8">
        {alt.charAt(0).toUpperCase()}
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="h-7 w-7 rounded-lg bg-white object-cover p-0.5 sm:h-8 sm:w-8"
    />
  )
}

function CompanySwitcherList({
  companies,
  activeCompanySlug,
  onSelect,
}: {
  companies: Company[]
  activeCompanySlug: string | null
  onSelect: (company: Company, mode: CompanyContextMode) => void
}) {
  const groups = companies.filter((c) => c.structureType === 'Group')
  const groupChildSlugs = new Set(
    groups.flatMap((g) => g.children?.map((ch) => companySlugValue(ch)) ?? [])
  )

  // Evita duplicar una hija: si el usuario ya pertenece a su Grupo (entrada en companies),
  // la hija se muestra únicamente dentro del nodo Grupo.
  const topLevel = companies.filter((c) => {
    if (c.structureType === 'Group') return false
    if (c.structureType === 'Child' && groupChildSlugs.has(companySlugValue(c))) return false
    return true
  })

  const rowCls = (active: boolean) =>
    `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
      active
        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
    }`

  return (
    <>
      {topLevel.map((c) => {
        const slug = companySlugValue(c)
        const isActive = slug === activeCompanySlug
        return (
          <button key={slug} onClick={() => onSelect(c, 'direct')} className={rowCls(isActive)}>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-[10px] font-bold text-white">
              {companyInitial(c)}
            </div>
            <span className="truncate">{companyDisplayName(c)}</span>
            {isActive && <span className="ml-auto text-xs text-blue-600 dark:text-blue-400">✓</span>}
          </button>
        )
      })}

      {groups.map((g) => {
        const groupSlug = companySlugValue(g)
        const groupActive = groupSlug === activeCompanySlug
        const children = g.children ?? []
        return (
          <div key={groupSlug} className="mt-1">
            <button onClick={() => onSelect(g, 'group')} className={rowCls(groupActive)}>
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-700 text-[10px] font-bold text-white">
                {companyInitial(g)}
              </div>
              <span className="truncate">{companyDisplayName(g)}</span>
              {groupActive && <span className="ml-auto text-xs text-blue-600 dark:text-blue-400">✓</span>}
            </button>

            {children.length > 0 && (
              <div className="ml-5 mt-0.5 border-l border-slate-200 pl-2 dark:border-slate-700">
                {children.map((child) => {
                  const childSlug = companySlugValue(child)
                  const direct = companies.find((c) => companySlugValue(c) === childSlug)
                  const hasDirect = !!direct
                  const childActive = hasDirect && childSlug === activeCompanySlug
                  return (
                    <button
                      key={childSlug}
                      onClick={() => hasDirect && onSelect({ ...direct, slug: childSlug, companySlug: childSlug }, 'direct')}
                      disabled={!hasDirect}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                        childActive
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                          : hasDirect
                            ? 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                            : 'cursor-not-allowed text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-200 text-[9px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {companyInitial(child)}
                      </div>
                      <span className="truncate">{companyDisplayName(child)}</span>
                      <span className="ml-auto shrink-0 text-[10px] font-semibold">
                        {hasDirect ? 'Acceso directo' : 'Vía grupo'}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}

