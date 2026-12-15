import { useState, useRef, useEffect, useCallback, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Check,
  Network,
  Plus,
  Search,
  Store,
  X,
} from 'lucide-react'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Spinner } from '@/components/ui/spinner'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { FilterBar } from '@/components/ui/filter-bar'
import { Pagination } from '@/components/ui/pagination'
import { CardsSkeleton } from '@/components/ui/skeleton'
import { apiService, getApiError } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { CompanyStructureType, CompanyVertical } from '@/types/auth'
import { NatatoriosGeneralAdminPanel } from './natatorios-general-admin'

interface Company {
  id: string
  name: string
  slug: string
  email?: string
  phone?: string
  whatsapp?: string
  description?: string
  addressLine1?: string
  addressLine2?: string
  city?: string
  stateOrProvince?: string
  postalCode?: string
  country?: string
  isActive: boolean
  operationalStatus?: 'Configuration' | 'Active' | 'Suspended'
  isMatchOrganizationEnabled?: boolean
  emailNotificationsEnabled?: boolean
  companySlugLanding?: string
  createdAtUtc: string
  structureType?: CompanyStructureType
  vertical?: CompanyVertical | null
  parentCompanyId?: string | null
  parentCompanyName?: string | null
}

interface CompaniesPage {
  items: Company[]
  total: number
  page: number
  pageSize: number
  totalCompanies: number
}

const COMPANIES_PAGE_SIZE = 15

interface GroupChildItem {
  id: string
  name: string
  slug: string
}

interface PendingNatatoriosGeneralAdmin {
  companyId: string
  companySlug: string
  companyName: string
  adminCount: number
}

interface PendingNatatoriosGeneralAdminPage {
  items: PendingNatatoriosGeneralAdmin[]
  totalCount: number
  totalPages: number
  page: number
  pageSize: number
}

const FITNESS_MODULE_KEYS = [
  'fitness_modalities',
  'fitness_memberships',
  'fitness_attendance',
  'fitness_waitlist',
  'fitness_credits',
  'fitness_reports',
]

const NATATORIOS_MODULE_KEYS = [
  'natatorios_dashboard',
  'natatorios_members',
  'natatorios_families',
  'natatorios_facilities',
  'natatorios_activities',
  'natatorios_levels',
  'natatorios_instructors',
  'natatorios_schedules',
  'natatorios_calendar',
  'natatorios_plans',
  'natatorios_payments',
  'natatorios_attendance',
  'natatorios_makeups',
  'natatorios_free_swim',
  'natatorios_assessments',
  'natatorios_trial_classes',
  'natatorios_reports',
]

const DEFAULT_MODULES: Record<string, boolean> = {
  payments: true, documents: true, news: true, sponsors: false,
  matches: false, clothing: false, tournaments: false, notifications: true,
  qr_attendance: false, public_page: false, events: false, access: false,
  fitness_modalities: true, fitness_memberships: true, fitness_attendance: true,
  fitness_waitlist: true, fitness_credits: true, fitness_reports: true,
  natatorios_dashboard: true, natatorios_members: true, natatorios_families: true,
  natatorios_facilities: true, natatorios_activities: true, natatorios_levels: true,
  natatorios_instructors: true, natatorios_schedules: true, natatorios_calendar: true,
  natatorios_plans: true, natatorios_payments: true, natatorios_attendance: true,
  natatorios_makeups: true, natatorios_free_swim: true, natatorios_assessments: true,
  natatorios_trial_classes: true, natatorios_reports: true,
}

const MODULE_LABELS: Record<string, string> = {
  payments: 'Pagos', documents: 'Documentos', news: 'Novedades', sponsors: 'Sponsors',
  matches: 'Partidos', clothing: 'Indumentaria', tournaments: 'Torneos',
  notifications: 'Notificaciones', qr_attendance: 'Asistencia QR', events: 'Eventos',
  access: 'Access', fitness_modalities: 'Fitness: Modalidades',
  fitness_memberships: 'Fitness: Membresías', fitness_attendance: 'Fitness: Asistencias',
  fitness_waitlist: 'Fitness: Lista de espera', fitness_credits: 'Fitness: Saldos',
  fitness_reports: 'Fitness: Reportes',
  natatorios_dashboard: 'Natatorios: Inicio', natatorios_members: 'Natatorios: Socios',
  natatorios_families: 'Natatorios: Grupos familiares', natatorios_facilities: 'Natatorios: Piletas y espacios',
  natatorios_activities: 'Natatorios: Actividades', natatorios_levels: 'Natatorios: Niveles',
  natatorios_instructors: 'Natatorios: Profesores', natatorios_schedules: 'Natatorios: Horarios',
  natatorios_calendar: 'Natatorios: Calendario', natatorios_plans: 'Natatorios: Planes',
  natatorios_payments: 'Natatorios: Cuotas y pagos', natatorios_attendance: 'Natatorios: Asistencias',
  natatorios_makeups: 'Natatorios: Recuperaciones', natatorios_free_swim: 'Natatorios: Natación libre',
  natatorios_assessments: 'Natatorios: Evaluaciones', natatorios_trial_classes: 'Natatorios: Clases de prueba',
  natatorios_reports: 'Natatorios: Reportes',
}

const STRUCTURE_LABEL: Record<CompanyStructureType, string> = {
  Individual: 'Individual',
  Group: 'Empresa Grupo',
  Child: 'Empresa hija / Sede',
}

const VERTICAL_LABEL: Record<CompanyVertical, string> = {
  Deportiva: 'Deportiva',
  Educativa: 'Educativa',
  Fitness: 'Fitness',
  Natatorios: 'Natatorios',
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  Transfer: 'Transferencia',
  DebitCard: 'Tarjeta de débito',
  CreditCard: 'Tarjeta de crédito',
  MercadoPago: 'Mercado Pago',
  Cash: 'Efectivo',
}

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'default' | 'violet'

const STRUCTURE_VARIANT: Record<CompanyStructureType, BadgeVariant> = {
  Individual: 'default',
  Group: 'violet',
  Child: 'info',
}

const FIELD_LABEL_CLASS = 'mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400'
const SECTION_CLASS = 'border-t border-slate-200 pt-4 dark:border-slate-700'
const FOCUS_RING_CLASS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900'

function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className={FIELD_LABEL_CLASS}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{hint}</p>}
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-2 last:border-0 dark:border-slate-800">
      <dt className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="min-w-0 break-words text-right text-xs font-medium text-slate-800 dark:text-slate-200">
        {value ?? '-'}
      </dd>
    </div>
  )
}

function statusBadgeVariant(c: Company): BadgeVariant {
  if (c.operationalStatus === 'Configuration') return 'warning'
  if (c.operationalStatus === 'Suspended' || !c.isActive) return 'default'
  return 'success'
}

function CompaniesInner() {
  const toast = useToast()
  const qc = useQueryClient()

  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const { data: companiesPage, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: ['superadmin-companies', page, search],
    queryFn: () => apiService.get<CompaniesPage>(
      `/api/superadmin/companies/paged?page=${page}&pageSize=${COMPANIES_PAGE_SIZE}&search=${encodeURIComponent(search)}`,
    ),
    placeholderData: (prev) => prev,
  })
  const companies = companiesPage?.items ?? []
  const totalRoots = companiesPage?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(totalRoots / COMPANIES_PAGE_SIZE))

  // Lista completa y liviana para el selector de "asignar empresa hija":
  // no debe limitarse a la página visible.
  const { data: companyOptions = [] } = useQuery({
    queryKey: ['superadmin-company-options'],
    queryFn: () => apiService.get<Company[]>('/api/superadmin/companies/options'),
  })

  const pendingGeneralAdminsQuery = useQuery({
    queryKey: ['natatorios-general-admin-pending'],
    queryFn: () =>
      apiService.get<PendingNatatoriosGeneralAdminPage>(
        '/api/superadmin/natatorios/general-admin/pending?page=1&pageSize=100',
      ),
    retry: false,
  })

  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [slugTouched, setSlugTouched] = useState(false)
  const [form, setForm] = useState({
    name: '', slug: '', description: '', email: '', phone: '', whatsapp: '',
    addressLine1: '', addressLine2: '', city: '', stateOrProvince: '', postalCode: '', country: '',
    isMatchOrganizationEnabled: false, isActive: true, emailNotificationsEnabled: false,
    companySlugLanding: '',
    structureType: 'Individual' as CompanyStructureType,
    vertical: '' as CompanyVertical | '',
    parentCompanyId: '',
    principalAdminFirstName: '', principalAdminLastName: '', principalAdminEmail: '', principalAdminPassword: '',
  })
  const [modules, setModules] = useState<Record<string, boolean>>({ ...DEFAULT_MODULES })
  const [clothing, setClothing] = useState({ manualProof: true, mercadoPago: false, alias: '', aliasHolder: '' })
  const [paymentMethods, setPaymentMethods] = useState<Record<string, { enabled: boolean; autoCollection: boolean; onlinePayments: boolean }>>({
    Transfer: { enabled: false, autoCollection: false, onlinePayments: false },
    DebitCard: { enabled: false, autoCollection: false, onlinePayments: false },
    CreditCard: { enabled: false, autoCollection: false, onlinePayments: false },
    MercadoPago: { enabled: false, autoCollection: false, onlinePayments: false },
    Cash: { enabled: false, autoCollection: false, onlinePayments: false },
  })
  const [detailTarget, setDetailTarget] = useState<Company | null>(null)
  const [toggleTarget, setToggleTarget] = useState<Company | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Company | null>(null)

  // Children management
  const [childrenGroup, setChildrenGroup] = useState<Company | null>(null)
  const [children, setChildren] = useState<GroupChildItem[]>([])
  const [childrenLoading, setChildrenLoading] = useState(false)
  const [assignChildId, setAssignChildId] = useState('')
  const [childrenError, setChildrenError] = useState('')

  // Slug validation for landing page
  const [slugStatus, setSlugStatus] = useState<'idle' | 'invalid' | 'checking' | 'available' | 'unavailable'>('idle')
  const [slugMsg, setSlugMsg] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  const checkSlug = useCallback(async (slug: string) => {
    if (!slug || slug.length < 3) { setSlugStatus('idle'); setSlugMsg(''); return }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) { setSlugStatus('invalid'); setSlugMsg('Usá letras minúsculas, números y guiones.'); return }
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setSlugStatus('checking')
    try {
      const res = await apiService.get<{ available: boolean }>(`/api/superadmin/companies/landing-slug-availability?landingSlug=${slug}&excludeCompanyId=${editId ?? ''}`)
      if (controller.signal.aborted) return
      if (res.available) { setSlugStatus('available'); setSlugMsg('Dirección disponible') }
      else { setSlugStatus('unavailable'); setSlugMsg('Esta dirección ya está siendo utilizada.') }
    } catch { if (!controller.signal.aborted) { setSlugStatus('idle'); setSlugMsg('') } }
  }, [editId])

  useEffect(() => {
    return () => { if (abortRef.current) abortRef.current.abort() }
  }, [])
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  function buildModulesPayload() {
    const payload = { ...modules }

    if (form.structureType === 'Group') delete payload.access

    if (form.vertical === 'Fitness') {
      for (const key of FITNESS_MODULE_KEYS) {
        if (payload[key] === undefined) payload[key] = true
      }
    } else {
      for (const key of FITNESS_MODULE_KEYS) delete payload[key]
    }

    if (form.vertical === 'Natatorios') {
      for (const key of NATATORIOS_MODULE_KEYS) {
        if (payload[key] === undefined) payload[key] = true
      }
    } else {
      for (const key of NATATORIOS_MODULE_KEYS) delete payload[key]
    }

    return payload
  }

  function buildPayload() {
    const isGroup = form.structureType === 'Group'
    const isChild = form.structureType === 'Child'
    const p: Record<string, unknown> = {
      ...form,
      structureType: form.structureType,
      vertical: isGroup ? null : (form.vertical || 'Deportiva'),
      parentCompanyId: isChild ? (form.parentCompanyId || null) : null,
      isMatchOrganizationEnabled: form.isMatchOrganizationEnabled,
    }
    // Send null for empty optional strings to avoid [EmailAddress] validation errors
    for (const key of ['email', 'phone', 'whatsapp', 'description', 'addressLine1', 'addressLine2', 'city', 'stateOrProvince', 'postalCode', 'country']) {
      if (p[key] === '') p[key] = null
    }

    if (editId || (form.vertical !== 'Fitness' && form.vertical !== 'Natatorios' && form.vertical !== 'Educativa')) {
      delete p.principalAdminFirstName
      delete p.principalAdminLastName
      delete p.principalAdminEmail
      delete p.principalAdminPassword
    }

    return p
  }

  const createMutation = useMutation({
    mutationFn: () => apiService.post('/api/superadmin/companies', buildPayload()),
    onSuccess: async (data: unknown) => {
      const companyId = (data as Record<string, unknown>)?.id as string
      // Save modules
      await apiService.put(`/api/superadmin/companies/${companyId}/clothing/modules`, { modules: buildModulesPayload() })
      // Save clothing settings
      await apiService.put(`/api/superadmin/companies/${companyId}/clothing/settings`, {
        allowsManualProof: clothing.manualProof, allowsMercadoPago: clothing.mercadoPago,
        paymentAlias: clothing.alias || null, paymentAliasHolder: clothing.aliasHolder || null,
      })
      // Save payment methods
      const pmValues: Record<string, number> = { Transfer: 1, DebitCard: 2, CreditCard: 3, MercadoPago: 4, Cash: 5 }
      const pmList = Object.entries(paymentMethods).map(([key, val]) => ({
        paymentMethod: pmValues[key] ?? 0,
        enabledBySuperAdmin: val.enabled,
        autoCollectionEnabledBySuperAdmin: val.autoCollection,
        mercadoPagoOnlinePaymentsEnabledBySuperAdmin: val.onlinePayments,
      }))
      await apiService.put(`/api/superadmin/companies/${companyId}/payment-methods`, pmList)
      // Upload logo if selected
      if (logoFile) {
        const fd = new FormData(); fd.append('file', logoFile)
        await apiService.postForm(`/api/superadmin/companies/${companyId}/logo`, fd)
      }
      qc.invalidateQueries({ queryKey: ['superadmin-companies'] })
      qc.invalidateQueries({ queryKey: ['natatorios-general-admin-pending'] }); closeForm(); toast('Empresa creada.')
    },
    onError: (err) => toast(getApiError(err) || 'Error al crear.', 'error'),
  })
  const updateMutation = useMutation({
    mutationFn: () => apiService.put(`/api/superadmin/companies/${editId}`, { ...buildPayload(), isActive: form.isActive }),
    onSuccess: async () => {
      if (editId) {
        await apiService.put(`/api/superadmin/companies/${editId}/clothing/modules`, { modules: buildModulesPayload() })
        await apiService.put(`/api/superadmin/companies/${editId}/clothing/settings`, {
          allowsManualProof: clothing.manualProof, allowsMercadoPago: clothing.mercadoPago,
          paymentAlias: clothing.alias, paymentAliasHolder: clothing.aliasHolder,
        })
        const pmValues: Record<string, number> = { Transfer: 1, DebitCard: 2, CreditCard: 3, MercadoPago: 4, Cash: 5 }
        const pmList = Object.entries(paymentMethods).map(([key, val]) => ({
          paymentMethod: pmValues[key] ?? 0,
          enabledBySuperAdmin: val.enabled,
          autoCollectionEnabledBySuperAdmin: val.autoCollection,
          mercadoPagoOnlinePaymentsEnabledBySuperAdmin: val.onlinePayments,
        }))
        await apiService.put(`/api/superadmin/companies/${editId}/payment-methods`, pmList)
        if (logoFile) {
          const fd = new FormData(); fd.append('file', logoFile)
          await apiService.postForm(`/api/superadmin/companies/${editId}/logo`, fd)
        }
      }
      qc.invalidateQueries({ queryKey: ['superadmin-companies'] })
      qc.invalidateQueries({ queryKey: ['natatorios-general-admin-pending'] }); closeForm(); toast('Empresa actualizada.')
    },
    onError: (err) => toast(getApiError(err) || 'Error al actualizar.', 'error'),
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiService.del(`/api/superadmin/companies/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['superadmin-companies'] }); setDeleteTarget(null); toast('Empresa eliminada.') },
    onError: (err) => toast(getApiError(err) || 'Error al eliminar.', 'error'),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => apiService.post(`/api/superadmin/companies/${id}/status`, { isActive }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['superadmin-companies'] }); setToggleTarget(null); toast('Estado actualizado.') },
    onError: () => toast('Error al cambiar estado.', 'error'),
  })

  const activateMutation = useMutation({
    mutationFn: ({ id, reactivate }: { id: string; reactivate: boolean }) =>
      apiService.post(`/api/superadmin/companies/${id}/${reactivate ? 'reactivate' : 'activate'}`, {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['superadmin-companies'] }); toast('Institución activada.') },
    onError: (err) => toast(getApiError(err) || 'No se pudo activar la institución.', 'error'),
  })

  function statusLabel(c: Company) {
    if (c.operationalStatus === 'Configuration') return 'Configuración'
    if (c.operationalStatus === 'Suspended') return 'Suspendida'
    return c.isActive ? 'Activa' : 'Inactiva'
  }

  function closeForm() { setShowForm(false); setEditId(null); setSlugTouched(false); setLogoFile(null); setLogoPreview(null) }
  function resetForm() {
    setForm({ name: '', slug: '', description: '', email: '', phone: '', whatsapp: '', addressLine1: '', addressLine2: '', city: '', stateOrProvince: '', postalCode: '', country: '', isMatchOrganizationEnabled: false, isActive: true, emailNotificationsEnabled: false, companySlugLanding: '', structureType: 'Individual', vertical: 'Deportiva', parentCompanyId: '', principalAdminFirstName: '', principalAdminLastName: '', principalAdminEmail: '', principalAdminPassword: '' })
    setModules({ ...DEFAULT_MODULES })
    setClothing({ manualProof: true, mercadoPago: false, alias: '', aliasHolder: '' })
    setPaymentMethods({
      Transfer: { enabled: false, autoCollection: false, onlinePayments: false },
      DebitCard: { enabled: false, autoCollection: false, onlinePayments: false },
      CreditCard: { enabled: false, autoCollection: false, onlinePayments: false },
      MercadoPago: { enabled: false, autoCollection: false, onlinePayments: false },
      Cash: { enabled: false, autoCollection: false, onlinePayments: false },
    })
    setSlugTouched(false); setLogoFile(null); setLogoPreview(null)
    setSlugStatus('idle'); setSlugMsg('')
  }

  function openEdit(c: Company) {
    setEditId(c.id)
    setForm({ name: c.name, slug: c.slug, description: c.description ?? '', email: c.email ?? '', phone: c.phone ?? '', whatsapp: c.whatsapp ?? '', addressLine1: c.addressLine1 ?? '', addressLine2: c.addressLine2 ?? '', city: c.city ?? '', stateOrProvince: c.stateOrProvince ?? '', postalCode: c.postalCode ?? '', country: c.country ?? '', isMatchOrganizationEnabled: c.isMatchOrganizationEnabled ?? false, isActive: c.isActive, emailNotificationsEnabled: c.emailNotificationsEnabled ?? false, companySlugLanding: c.companySlugLanding ?? '', structureType: c.structureType ?? 'Individual', vertical: c.vertical ?? 'Deportiva', parentCompanyId: c.parentCompanyId ?? '', principalAdminFirstName: '', principalAdminLastName: '', principalAdminEmail: '', principalAdminPassword: '' })
    setShowForm(true)
    setSlugStatus('idle'); setSlugMsg('')
    // Reset to defaults before loading the selected company so previous state never leaks.
    setModules({ ...DEFAULT_MODULES })
    setClothing({ manualProof: true, mercadoPago: false, alias: '', aliasHolder: '' })
    setPaymentMethods({
      Transfer: { enabled: false, autoCollection: false, onlinePayments: false },
      DebitCard: { enabled: false, autoCollection: false, onlinePayments: false },
      CreditCard: { enabled: false, autoCollection: false, onlinePayments: false },
      MercadoPago: { enabled: false, autoCollection: false, onlinePayments: false },
      Cash: { enabled: false, autoCollection: false, onlinePayments: false },
    })
    // Load existing modules so editing doesn't reset or disable them
    apiService.get<{ modules: Record<string, boolean> }>(`/api/superadmin/companies/${c.id}/clothing/modules`).then((res) => {
      setModules({ ...DEFAULT_MODULES, ...(res?.modules ?? {}) })
    }).catch(() => {})
    // Load existing clothing settings so saving doesn't overwrite them with defaults.
    apiService.get<{ allowsManualProof?: boolean; allowsMercadoPago?: boolean; paymentAlias?: string | null; paymentAliasHolder?: string | null }>(`/api/superadmin/companies/${c.id}/clothing/settings`).then((res) => {
      setClothing({
        manualProof: res?.allowsManualProof ?? true,
        mercadoPago: res?.allowsMercadoPago ?? false,
        alias: res?.paymentAlias ?? '',
        aliasHolder: res?.paymentAliasHolder ?? '',
      })
    }).catch(() => {})
    // Load existing payment methods
    apiService.get<{ paymentMethod: string | number; enabledBySuperAdmin: boolean; autoCollectionEnabledBySuperAdmin?: boolean; mercadoPagoOnlinePaymentsEnabledBySuperAdmin?: boolean }[]>(`/api/superadmin/companies/${c.id}/payment-methods`).then((pms) => {
      const nameMap: Record<string, string> = { 'Transfer': 'Transfer', 'DebitCard': 'DebitCard', 'CreditCard': 'CreditCard', 'MercadoPago': 'MercadoPago', 'Cash': 'Cash' }
      const intMap: Record<number, string> = { 1: 'Transfer', 2: 'DebitCard', 3: 'CreditCard', 4: 'MercadoPago', 5: 'Cash' }
      setPaymentMethods((prev) => {
        const updated = { ...prev }
        for (const pm of pms) {
          const key = typeof pm.paymentMethod === 'string' ? nameMap[pm.paymentMethod] : intMap[pm.paymentMethod]
          if (key) updated[key] = {
            enabled: pm.enabledBySuperAdmin,
            autoCollection: pm.autoCollectionEnabledBySuperAdmin ?? false,
            onlinePayments: pm.mercadoPagoOnlinePaymentsEnabledBySuperAdmin ?? false,
          }
        }
        return updated
      })
    }).catch(() => {})
  }

  function handleNameChange(name: string) {
    setForm((prev) => ({ ...prev, name }))
    if (!slugTouched && !editId) {
      const slug = name.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-')
      setForm((prev) => ({ ...prev, slug }))
    }
  }

  function handleSlugChange(slug: string) {
    setSlugTouched(true)
    const clean = slug.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-')
    setForm((prev) => ({ ...prev, slug: clean }))
  }

  function childCountOf(id: string) {
    return companies.filter((c) => c.parentCompanyId === id).length
  }

  function openCompanyDetail(companyId: string) {
    const company = companies.find((c) => c.id === companyId)
    if (company) setDetailTarget(company)
  }
  function hasChildren(id: string) {
    return childCountOf(id) > 0
  }

  async function openChildren(group: Company) {
    setChildrenGroup(group)
    setChildren([])
    setAssignChildId('')
    setChildrenError('')
    setChildrenLoading(true)
    try {
      const items = await apiService.get<GroupChildItem[]>(`/api/superadmin/companies/${group.id}/children`)
      setChildren(items)
    } catch {
      setChildrenError('No se pudieron cargar las empresas hijas.')
    } finally {
      setChildrenLoading(false)
    }
  }

  async function assignChild() {
    if (!childrenGroup || !assignChildId) return
    setChildrenError('')
    try {
      await apiService.post(`/api/superadmin/companies/${childrenGroup.id}/children`, { childCompanyId: assignChildId })
      setAssignChildId('')
      qc.invalidateQueries({ queryKey: ['superadmin-companies'] })
      qc.invalidateQueries({ queryKey: ['natatorios-general-admin-pending'] })
      await openChildren(childrenGroup)
      toast('Empresa hija asignada.')
    } catch (err) {
      setChildrenError(getApiError(err) || 'No se pudo asignar.')
    }
  }

  async function unassignChild(childId: string) {
    if (!childrenGroup) return
    setChildrenError('')
    try {
      await apiService.del(`/api/superadmin/companies/${childrenGroup.id}/children/${childId}`)
      qc.invalidateQueries({ queryKey: ['superadmin-companies'] })
      qc.invalidateQueries({ queryKey: ['natatorios-general-admin-pending'] })
      await openChildren(childrenGroup)
      toast('Empresa hija desasignada.')
    } catch (err) {
      setChildrenError(getApiError(err) || 'No se pudo desasignar.')
    }
  }

  // Companies elegibles para ser hijas: Individual (todavía sin grupo padre).
  const assignable = companyOptions.filter((c) => c.structureType === 'Individual' && c.isActive && c.id !== childrenGroup?.id)

  const formSubmitting = createMutation.isPending || updateMutation.isPending

  function openCreate() {
    resetForm()
    setShowForm(true)
  }

  return (
    <div className="space-y-5 pb-8">
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-5 text-white shadow-sm sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-500/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 left-1/3 h-36 w-36 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">SuperAdmin · Empresas</p>
            <h1 className="mt-1 text-xl font-black sm:text-2xl">Empresas</h1>
            <p className="mt-1 text-sm text-slate-400">Gestión de empresas, grupos y sedes</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={openCreate}
            className={cn('w-full shrink-0 sm:w-auto', FOCUS_RING_CLASS)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nueva empresa
          </Button>
        </div>
      </header>

      {(pendingGeneralAdminsQuery.data?.totalCount ?? 0) > 0 && (
        <Card className="border-amber-200 bg-amber-50/70 p-4 dark:border-amber-500/20 dark:bg-amber-500/[0.06]">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Natatorios sin administrador general
              </p>
              <p className="mt-0.5 text-xs text-amber-700/80 dark:text-amber-400/80">
                Asigná explícitamente un administrador general. No se completa automáticamente.
              </p>
            </div>
            <Badge variant="warning" className="shrink-0">
              {pendingGeneralAdminsQuery.data?.totalCount}
            </Badge>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {pendingGeneralAdminsQuery.data?.items.map((item) => (
              <button
                key={item.companyId}
                type="button"
                onClick={() => openCompanyDetail(item.companyId)}
                className={cn(
                  'rounded-lg border border-amber-300/70 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-500/30 dark:bg-[#0D1A2E] dark:text-amber-300 dark:hover:bg-amber-500/10',
                  FOCUS_RING_CLASS,
                )}
              >
                {item.companyName} · {item.adminCount} admin{item.adminCount === 1 ? '' : 's'}
              </button>
            ))}
          </div>
        </Card>
      )}

      <FilterBar>
        <div className="w-full min-w-[200px] flex-1 sm:max-w-md">
          <label htmlFor="companies-search" className={FIELD_LABEL_CLASS}>
            Buscar empresa
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <Input
              id="companies-search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar empresa..."
              className="pl-10 pr-10"
              aria-label="Buscar empresa"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setSearchInput('')}
                className={cn(
                  'absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200',
                  FOCUS_RING_CLASS,
                )}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </FilterBar>

      {isError ? (
        <Card className="space-y-3 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudieron cargar las empresas.</p>
              <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">{getApiError(error)}</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </Card>
      ) : (
        <Card className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Listado</h2>
              <span className="text-[11px] font-normal text-slate-400">
                {totalRoots} {totalRoots === 1 ? 'grupo/empresa' : 'grupos/empresas'}
              </span>
              {search && (
                <span className="text-[11px] text-slate-400">· Búsqueda: “{search}”</span>
              )}
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
              Página {page} de {totalPages}
            </span>
          </div>

          {isLoading ? (
            <CardsSkeleton count={6} />
          ) : companies.length === 0 ? (
            <EmptyState
              icon={<Building2 className="h-10 w-10 text-slate-400" aria-hidden="true" />}
              title={search ? 'Sin resultados' : 'Sin empresas registradas.'}
              description={search ? 'Probá con otro nombre, slug o limpiá la búsqueda.' : 'Creá la primera empresa para empezar a gestionar grupos y sedes.'}
              action={{ label: 'Nueva empresa', onClick: openCreate }}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {companies.map((c) => {
                const type: CompanyStructureType = c.structureType ?? 'Individual'
                const childrenCount = childCountOf(c.id)
                return (
                  <Card key={c.id} className="flex h-full flex-col gap-3 p-4 transition hover:border-slate-300 hover:shadow-md dark:hover:border-slate-600">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                            type === 'Group'
                              ? 'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300'
                              : type === 'Child'
                                ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                          )}
                        >
                          {type === 'Group'
                            ? <Network className="h-5 w-5" />
                            : type === 'Child'
                              ? <Store className="h-5 w-5" />
                              : <Building2 className="h-5 w-5" />}
                        </span>
                        <div className="min-w-0">
                          <h3 className="break-words text-sm font-bold text-slate-900 dark:text-white">{c.name}</h3>
                          <p className="truncate font-mono text-[11px] text-slate-400" title={c.slug}>{c.slug}</p>
                        </div>
                      </div>
                      <Badge variant={statusBadgeVariant(c)} className="shrink-0">
                        {statusLabel(c)}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={STRUCTURE_VARIANT[type]}>{STRUCTURE_LABEL[type]}</Badge>
                      {type !== 'Group' && c.vertical && (
                        <Badge variant="default">{VERTICAL_LABEL[c.vertical] ?? c.vertical}</Badge>
                      )}
                      {type === 'Child' && c.parentCompanyName && (
                        <Badge variant="warning">Padre: {c.parentCompanyName}</Badge>
                      )}
                      {type === 'Group' && (
                        <Badge variant="default">Hijas: {childrenCount}</Badge>
                      )}
                    </div>

                    <div className="mt-auto flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <Button type="button" variant="outline" size="sm" onClick={() => setDetailTarget(c)}>
                        Ver detalle
                      </Button>
                      <Link
                        to={`/superadmin/companies/${c.id}/detail`}
                        className={cn(
                          'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800',
                          FOCUS_RING_CLASS,
                        )}
                      >
                        Ficha completa
                      </Link>
                      {type === 'Group' && (
                        <Button type="button" variant="outline" size="sm" onClick={() => openChildren(c)}>
                          Hijas ({childrenCount})
                        </Button>
                      )}
                      <Button type="button" variant="outline" size="sm" onClick={() => openEdit(c)}>
                        Editar
                      </Button>
                      {c.vertical === 'Educativa' && c.operationalStatus !== 'Active' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          loading={activateMutation.isPending}
                          onClick={() => activateMutation.mutate({ id: c.id, reactivate: c.operationalStatus === 'Suspended' })}
                        >
                          {c.operationalStatus === 'Suspended' ? 'Reactivar' : 'Activar institución'}
                        </Button>
                      ) : (
                        <Button type="button" variant="outline" size="sm" onClick={() => setToggleTarget(c)}>
                          {c.isActive ? 'Desactivar' : 'Activar'}
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                        onClick={() => setDeleteTarget(c)}
                      >
                        Eliminar
                      </Button>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}

          {!isLoading && (
            <Pagination
              page={page}
              pageSize={COMPANIES_PAGE_SIZE}
              totalCount={totalRoots}
              onPageChange={setPage}
              loading={isFetching}
            />
          )}
        </Card>
      )}

      <Modal
        open={showForm}
        onClose={closeForm}
        title={editId ? 'Editar empresa' : 'Nueva empresa'}
        description={editId ? 'Actualizá los datos, módulos y medios de pago de la empresa.' : 'Completá los datos para registrar una nueva empresa.'}
        className="sm:max-w-2xl"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={closeForm}>
              Cancelar
            </Button>
            <Button
              type="button"
              loading={formSubmitting}
              onClick={() => editId ? updateMutation.mutate() : createMutation.mutate()}
              className="bg-slate-800 text-white hover:bg-slate-700"
            >
              {editId ? 'Guardar' : 'Crear'}
            </Button>
          </div>
        }
      >
        <div className="space-y-5 px-5 py-4 sm:px-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Nombre *" htmlFor="company-name">
              <Input id="company-name" value={form.name} onChange={(e) => handleNameChange(e.target.value)} />
            </Field>
            <Field label="Slug *" htmlFor="company-slug">
              <Input id="company-slug" value={form.slug} onChange={(e) => handleSlugChange(e.target.value)} className="font-mono" />
            </Field>
          </div>

          {/* Tipo de empresa */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Tipo de empresa *" htmlFor="company-structure-type">
              <Select
                aria-label="Tipo de empresa"
                value={form.structureType}
                disabled={!!editId && form.structureType === 'Group' && hasChildren(editId)}
                onChange={(e) => {
                  const type = e.target.value as CompanyStructureType
                  setForm((prev) => ({
                    ...prev,
                    structureType: type,
                    parentCompanyId: type === 'Child' ? prev.parentCompanyId : '',
                    vertical: type === 'Group' ? '' : prev.vertical || 'Deportiva',
                  }))
                }}
                className="w-full"
              >
                <option value="Individual">Individual</option>
                <option value="Group">Empresa Grupo</option>
                <option value="Child">Empresa hija / Sede</option>
              </Select>
              {!!editId && form.structureType === 'Group' && hasChildren(editId) && (
                <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                  Este Grupo tiene empresas hijas: no puede cambiar de tipo hasta desasignarlas.
                </p>
              )}
            </Field>

            {/* Vertical: solo Individual/Child */}
            {form.structureType !== 'Group' && (
              <Field label="Vertical *" htmlFor="company-vertical">
                <Select
                  aria-label="Vertical"
                  value={form.vertical}
                  onChange={(e) => setForm({ ...form, vertical: e.target.value as CompanyVertical })}
                  className="w-full"
                >
                  <option value="Deportiva">Deportiva</option>
                  <option value="Educativa">Educativa</option>
                  <option value="Fitness">Fitness</option>
                  <option value="Natatorios">Natatorios</option>
                </Select>
              </Field>
            )}
          </div>

          {/* Administrador principal: alta de institución Fitness o Natatorios */}
          {!editId && (form.vertical === 'Fitness' || form.vertical === 'Natatorios' || form.vertical === 'Educativa') && form.structureType !== 'Group' && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Administrador principal {form.vertical === 'Natatorios' ? 'Natatorios' : form.vertical === 'Educativa' ? 'Educativa' : 'Fitness'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Recibirá explícitamente todos los permisos {form.vertical === 'Natatorios' ? 'Natatorios' : form.vertical === 'Educativa' ? 'Educativa' : 'Fitness'}. Podés ajustarlos luego desde Roles y Permisos.
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  aria-label="Nombre del administrador principal"
                  placeholder="Nombre"
                  autoComplete="given-name"
                  value={form.principalAdminFirstName}
                  onChange={(e) => setForm({ ...form, principalAdminFirstName: e.target.value })}
                />
                <Input
                  aria-label="Apellido del administrador principal"
                  placeholder="Apellido"
                  autoComplete="family-name"
                  value={form.principalAdminLastName}
                  onChange={(e) => setForm({ ...form, principalAdminLastName: e.target.value })}
                />
                <Input
                  aria-label="Email del administrador principal"
                  type="email"
                  autoComplete="email"
                  placeholder="Email"
                  value={form.principalAdminEmail}
                  onChange={(e) => setForm({ ...form, principalAdminEmail: e.target.value })}
                />
                <Input
                  aria-label="Contraseña del administrador principal"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Contraseña"
                  value={form.principalAdminPassword}
                  onChange={(e) => setForm({ ...form, principalAdminPassword: e.target.value })}
                />
              </div>
            </div>
          )}

          {/* Grupo padre: solo hija */}
          {form.structureType === 'Child' && (
            <Field
              label="Empresa Grupo (padre) *"
              htmlFor="company-parent"
              hint="Al guardar, la empresa hija se mueve directamente al grupo elegido."
            >
              <Select
                aria-label="Empresa Grupo padre"
                value={form.parentCompanyId}
                onChange={(e) => setForm({ ...form, parentCompanyId: e.target.value })}
                className="w-full"
              >
                <option value="">Seleccionar grupo…</option>
                {companies.filter((c) => c.structureType === 'Group').map((g) => (
                  <option key={g.id} value={g.id}>{g.name}{g.isActive ? '' : ' (inactivo)'}</option>
                ))}
              </Select>
            </Field>
          )}

          <Field label="Descripción" htmlFor="company-description">
            <Textarea
              id="company-description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="resize-y"
            />
          </Field>

          <div className={SECTION_CLASS}>
            <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Contacto y ubicación</h3>
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Email" htmlFor="company-email">
                  <Input id="company-email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </Field>
                <Field label="Teléfono" htmlFor="company-phone">
                  <Input id="company-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </Field>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="WhatsApp" htmlFor="company-whatsapp">
                  <Input id="company-whatsapp" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
                </Field>
                <Field label="País" htmlFor="company-country">
                  <Input id="company-country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
                </Field>
              </div>
              <Field label="Dirección" htmlFor="company-address1">
                <Input id="company-address1" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} />
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Dirección 2" htmlFor="company-address2">
                  <Input id="company-address2" value={form.addressLine2} onChange={(e) => setForm({ ...form, addressLine2: e.target.value })} />
                </Field>
                <Field label="Ciudad" htmlFor="company-city">
                  <Input id="company-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                </Field>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Provincia / Estado" htmlFor="company-state">
                  <Input id="company-state" value={form.stateOrProvince} onChange={(e) => setForm({ ...form, stateOrProvince: e.target.value })} />
                </Field>
                <Field label="Código postal" htmlFor="company-postal">
                  <Input id="company-postal" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
                </Field>
              </div>
            </div>
          </div>

          {editId && (
            <div className={SECTION_CLASS}>
              <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Estado y notificaciones</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Estado" htmlFor="company-status">
                  <Select
                    aria-label="Estado de la empresa"
                    value={String(form.isActive)}
                    onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })}
                    className="w-full"
                  >
                    <option value="true">Activa</option>
                    <option value="false">Inactiva</option>
                  </Select>
                </Field>
              </div>
              <label htmlFor="company-email-notifications" className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  id="company-email-notifications"
                  type="checkbox"
                  checked={form.emailNotificationsEnabled}
                  onChange={(e) => setForm({ ...form, emailNotificationsEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 accent-slate-800 focus:ring-slate-500 dark:border-slate-600"
                />
                Notificaciones por email habilitadas
              </label>
            </div>
          )}

          {editId && (
            <div className={SECTION_CLASS}>
              <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Presencia Digital</h3>
              <Field label="Dirección de la página pública" htmlFor="company-landing-slug">
                <div className="flex items-center gap-2">
                  <span className="shrink-0 whitespace-nowrap text-xs text-slate-400">classclick.com.ar/</span>
                  <Input
                    id="company-landing-slug"
                    value={form.companySlugLanding}
                    onChange={(e) => {
                      const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/^-+/, '').replace(/-+/g, '-')
                      setForm({ ...form, companySlugLanding: val })
                      clearTimeout(debounceRef.current)
                      if (!val || val.length < 3) { setSlugStatus('idle'); setSlugMsg(''); return }
                      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val)) { setSlugStatus('invalid'); setSlugMsg('Usá letras minúsculas, números y guiones.'); return }
                      setSlugStatus('checking')
                      debounceRef.current = setTimeout(() => checkSlug(val), 500)
                    }}
                    onBlur={() => {
                      const val = form.companySlugLanding
                      if (val && val.length >= 3 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val)) checkSlug(val)
                    }}
                    placeholder="la-florida-fc"
                    className="font-mono text-sm"
                  />
                </div>
                <div className="mt-1 flex min-h-5 items-center gap-1.5" aria-live="polite">
                  {slugStatus === 'checking' && <Spinner className="h-3.5 w-3.5 text-indigo-600" />}
                  {slugStatus === 'available' && <Check className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />}
                  {slugStatus === 'unavailable' && <X className="h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />}
                  {slugStatus === 'invalid' && <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />}
                  <span className={cn(
                    'text-xs',
                    slugStatus === 'available'
                      ? 'text-emerald-600'
                      : slugStatus === 'unavailable'
                        ? 'text-red-600'
                        : slugStatus === 'invalid'
                          ? 'text-amber-600'
                          : 'text-slate-400',
                  )}>
                    {slugStatus === 'checking' ? 'Comprobando disponibilidad...' : slugMsg || 'Elegí una dirección corta y fácil de compartir.'}
                  </span>
                </div>
                {slugStatus === 'available' && form.companySlugLanding && (
                  <p className="mt-0.5 text-xs text-slate-400">Tu página será: /c/{form.companySlugLanding}</p>
                )}
              </Field>
            </div>
          )}

          {/* Logo */}
          <div className={SECTION_CLASS}>
            <label htmlFor="company-logo" className={FIELD_LABEL_CLASS}>Logo</label>
            <input
              id="company-logo"
              ref={fileRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.svg"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null; setLogoFile(f)
                if (f) setLogoPreview(URL.createObjectURL(f)); else setLogoPreview(null)
              }}
              className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:file:bg-slate-700 dark:file:text-slate-200 dark:hover:file:bg-slate-600"
            />
            {logoPreview && (
              <img
                src={logoPreview}
                alt="Vista previa del logo"
                className="mt-2 h-16 w-32 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
              />
            )}
          </div>

          {/* Modules */}
          <div className={SECTION_CLASS}>
            <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Módulos habilitados</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Object.entries(modules)
                .filter(([key]) => key !== 'public_page')
                .filter(([key]) => form.vertical === 'Fitness' || !FITNESS_MODULE_KEYS.includes(key))
                .filter(([key]) => form.vertical === 'Natatorios' || !NATATORIOS_MODULE_KEYS.includes(key))
                .map(([key, val]) => {
                  const accessOnGroup = key === 'access' && form.structureType === 'Group'
                  return (
                    <label
                      key={key}
                      className={cn(
                        'flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 transition',
                        accessOnGroup
                          ? 'cursor-not-allowed opacity-60'
                          : 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800',
                        'dark:border-slate-700',
                      )}
                    >
                      <input
                        type="checkbox"
                        disabled={accessOnGroup}
                        checked={accessOnGroup ? false : val}
                        onChange={(e) => setModules({ ...modules, [key]: e.target.checked })}
                        className="h-4 w-4 shrink-0 rounded border-slate-300 accent-slate-800 focus:ring-slate-500 dark:border-slate-600"
                      />
                      <span className="min-w-0 break-words text-xs font-medium">{MODULE_LABELS[key] ?? key}</span>
                      {accessOnGroup && <span className="ml-auto shrink-0 text-[10px] text-slate-400">Solo operativas</span>}
                    </label>
                  )
                })}
            </div>
            <p className="mt-2 text-[11px] leading-snug text-slate-400">
              Access solo puede habilitarse en empresas Individual o Empresa hija / Sede.
            </p>
            <label className="mt-2 flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200 px-3 py-2.5 transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
              <input
                type="checkbox"
                checked={modules.public_page}
                onChange={(e) => setModules({ ...modules, public_page: e.target.checked })}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-slate-800 focus:ring-slate-500 dark:border-slate-600"
              />
              <span className="min-w-0">
                <span className="block text-xs font-medium">Página Pública</span>
                <span className="block text-[11px] leading-snug text-slate-400">
                  Permite a la empresa publicar su página institucional accesible mediante una URL pública.
                </span>
              </span>
            </label>
          </div>

          {/* Clothing settings */}
          <div className={SECTION_CLASS}>
            <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-white">Configuración de indumentaria</h3>
            <p className="mb-3 text-xs text-slate-400">Aplica solo si el módulo de indumentaria está habilitado.</p>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={clothing.manualProof}
                    onChange={(e) => setClothing({ ...clothing, manualProof: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 accent-slate-800 dark:border-slate-600"
                  />
                  Comprobantes manuales
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={clothing.mercadoPago}
                    onChange={(e) => setClothing({ ...clothing, mercadoPago: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 accent-slate-800 dark:border-slate-600"
                  />
                  MercadoPago
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Alias indumentaria" htmlFor="company-clothing-alias">
                  <Input
                    id="company-clothing-alias"
                    value={clothing.alias}
                    onChange={(e) => setClothing({ ...clothing, alias: e.target.value })}
                  />
                </Field>
                <Field label="Titular / referencia" htmlFor="company-clothing-holder">
                  <Input
                    id="company-clothing-holder"
                    value={clothing.aliasHolder}
                    onChange={(e) => setClothing({ ...clothing, aliasHolder: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          </div>

          {/* Payment methods */}
          <div className={SECTION_CLASS}>
            <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-white">Medios de pago habilitados</h3>
            <p className="mb-3 text-xs text-slate-400">Definí qué medios podrá configurar esta empresa.</p>
            <div className="space-y-2">
              {Object.entries(paymentMethods).map(([key, val]) => {
                const label = PAYMENT_METHOD_LABELS[key] || key
                return (
                  <div
                    key={key}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{label}</p>
                      <p className="text-xs text-slate-400">{key}</p>
                      {key === 'MercadoPago' && val.enabled && (
                        <div className="mt-2 flex flex-col gap-1.5">
                          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                            <input
                              type="checkbox"
                              checked={val.autoCollection}
                              onChange={(e) => setPaymentMethods({ ...paymentMethods, [key]: { ...val, autoCollection: e.target.checked } })}
                              className="h-4 w-4 rounded border-slate-300 accent-slate-800 dark:border-slate-600"
                            />
                            Permitir sincronización automática
                          </label>
                          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                            <input
                              type="checkbox"
                              checked={val.onlinePayments}
                              onChange={(e) => setPaymentMethods({ ...paymentMethods, [key]: { ...val, onlinePayments: e.target.checked } })}
                              className="h-4 w-4 rounded border-slate-300 accent-slate-800 dark:border-slate-600"
                            />
                            Permitir pagos online con Mercado Pago
                          </label>
                        </div>
                      )}
                    </div>
                    <input
                      type="checkbox"
                      aria-label={`Habilitar ${label}`}
                      checked={val.enabled}
                      onChange={(e) => setPaymentMethods({ ...paymentMethods, [key]: { ...val, enabled: e.target.checked } })}
                      className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 accent-slate-800 dark:border-slate-600"
                    />
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </Modal>

      {childrenGroup && (
        <Modal
          open={true}
          onClose={() => setChildrenGroup(null)}
          title={`Empresas hijas · ${childrenGroup.name}`}
          description="Asigná o desasigná empresas individuales a este grupo."
          className="sm:max-w-lg"
        >
          <div className="space-y-4 px-5 py-4 sm:px-6">
            {childrenError && (
              <p className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950/40 dark:text-red-400">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">{childrenError}</span>
              </p>
            )}
            {childrenLoading ? (
              <div className="flex justify-center py-6 text-slate-400"><Spinner /></div>
            ) : (
              <>
                {children.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                    <EmptyState
                      icon={<Building2 className="h-9 w-9 text-slate-400" aria-hidden="true" />}
                      title="Sin empresas hijas"
                      description="Este grupo todavía no tiene empresas hijas."
                      className="py-4"
                    />
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {children.map((child) => (
                      <li
                        key={child.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">{child.name}</p>
                          <p className="truncate font-mono text-xs text-slate-400">{child.slug}</p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="shrink-0 border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                          onClick={() => unassignChild(child.id)}
                        >
                          Desasignar
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="border-t border-slate-200 pt-3 dark:border-slate-700">
                  <label htmlFor="assign-child-select" className={FIELD_LABEL_CLASS}>Asignar empresa hija</label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Select
                      aria-label="Asignar empresa hija"
                      value={assignChildId}
                      onChange={(e) => setAssignChildId(e.target.value)}
                      className="w-full"
                    >
                      <option value="">Seleccionar empresa…</option>
                      {assignable.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </Select>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!assignChildId}
                      className="shrink-0"
                      onClick={assignChild}
                    >
                      Asignar
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}

      {detailTarget && (
        <Modal
          open={true}
          onClose={() => setDetailTarget(null)}
          title={detailTarget.name}
          description={detailTarget.slug}
          className="sm:max-w-lg"
        >
          <div className="space-y-3 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant={statusBadgeVariant(detailTarget)}>{statusLabel(detailTarget)}</Badge>
              <Badge variant={STRUCTURE_VARIANT[detailTarget.structureType ?? 'Individual']}>
                {detailTarget.structureType ? STRUCTURE_LABEL[detailTarget.structureType] : 'Individual'}
              </Badge>
              {detailTarget.vertical && detailTarget.structureType !== 'Group' && (
                <Badge variant="default">{VERTICAL_LABEL[detailTarget.vertical] ?? detailTarget.vertical}</Badge>
              )}
            </div>

            <dl className="rounded-xl border border-slate-200 px-3 py-1 dark:border-slate-700">
              <DetailRow label="Tipo" value={detailTarget.structureType ? STRUCTURE_LABEL[detailTarget.structureType] : 'Individual'} />
              {detailTarget.structureType !== 'Group' && <DetailRow label="Vertical" value={detailTarget.vertical ? VERTICAL_LABEL[detailTarget.vertical] : '—'} />}
              {detailTarget.structureType === 'Group' && <DetailRow label="Empresas hijas" value={String(childCountOf(detailTarget.id))} />}
              {detailTarget.structureType === 'Child' && <DetailRow label="Grupo padre" value={detailTarget.parentCompanyName ?? '—'} />}
              <DetailRow label="Slug" value={detailTarget.slug} />
              <DetailRow label="Email" value={detailTarget.email} />
              <DetailRow label="Teléfono" value={detailTarget.phone} />
              <DetailRow label="WhatsApp" value={detailTarget.whatsapp} />
              <DetailRow label="Descripción" value={detailTarget.description} />
              <DetailRow label="Dirección" value={detailTarget.addressLine1} />
              <DetailRow label="Ciudad" value={detailTarget.city} />
              <DetailRow label="Provincia" value={detailTarget.stateOrProvince} />
              <DetailRow label="País" value={detailTarget.country} />
              <DetailRow label="CP" value={detailTarget.postalCode} />
              <DetailRow label="Estado" value={detailTarget.isActive ? 'Activa' : 'Inactiva'} />
            </dl>

            {detailTarget.vertical === 'Natatorios' && detailTarget.structureType !== 'Group' && (
              <div className="pt-1">
                <NatatoriosGeneralAdminPanel
                  companySlug={detailTarget.slug}
                />
              </div>
            )}
          </div>
        </Modal>
      )}

      <ConfirmModal open={!!toggleTarget} onClose={() => setToggleTarget(null)}
        title={toggleTarget?.isActive ? 'Desactivar empresa' : 'Activar empresa'}
        message={toggleTarget ? `¿${toggleTarget.isActive ? 'Desactivar' : 'Activar'} ${toggleTarget.name}?` : ''}
        confirmText={toggleTarget?.isActive ? 'Desactivar' : 'Activar'} variant="danger"
        loading={toggleMutation.isPending}
        onConfirm={() => { if (toggleTarget) toggleMutation.mutate({ id: toggleTarget.id, isActive: !toggleTarget.isActive }) }} />

      <ConfirmModal open={!!deleteTarget} onClose={() => setDeleteTarget(null)}
        title="Eliminar empresa"
        message={deleteTarget ? `¿Eliminar permanentemente "${deleteTarget.name}"? Se borrarán todos los datos asociados (alumnos, cursos, pagos, etc.). Esta acción no se puede deshacer.` : ''}
        confirmText="Eliminar empresa" variant="danger" loading={deleteMutation.isPending}
        onConfirm={() => { if (deleteTarget) deleteMutation.mutate(deleteTarget.id) }} />
    </div>
  )
}

export default function CompaniesPage() { return <ToastProvider><CompaniesInner /></ToastProvider> }
