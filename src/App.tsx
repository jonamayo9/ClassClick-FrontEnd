import { BrowserRouter, Routes, Route, Outlet, Navigate, useParams } from 'react-router-dom'
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query'
import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { useAuth } from '@/stores/auth'
import { resolveHomePath } from '@/lib/auth-route'
import { storage } from '@/lib/storage'
import { PublicClickyHost } from '@/features/assistant/components/public-clicky-host'
import { apiService } from '@/lib/api'
import { PwaInstallPrompt } from '@/components/pwa-install'
import { IosPwaPrompt } from '@/components/ios-pwa-prompt'
import { PwaUpdateNotice } from '@/components/pwa-update-notice'
import { OfflineNotice } from '@/components/offline-notice'
import { BiometricAppLock } from '@/components/biometric-app-lock'
import { LegalGate } from '@/components/legal-gate'
import { ModuleGuard } from '@/components/module-guard'
import { PermissionGuard } from '@/components/permission-guard'
import { useAnyPermission } from '@/hooks/usePermission'
import { ClothingSlugBinder } from '@/lib/clothing-context'
import { PlaceholderPage } from '@/pages/admin/_placeholder'

function lazyDefault(loader: () => Promise<{ default: ComponentType<any> }>) {
  return lazy(loader)
}

function lazyNamed(loader: () => Promise<Record<string, any>>, name: string) {
  return lazy(() => loader().then((module) => ({ default: module[name] as ComponentType<any> })))
}

function DemoRedirect() {
  useEffect(() => {
    window.location.replace(`/demo/index.html${window.location.hash || ''}`)
  }, [])
  return null
}

const AppLayout = lazyNamed(() => import('@/components/layouts/app-layout'), 'AppLayout')
const SuperAdminLayout = lazyNamed(() => import('@/components/layouts/superadmin-layout'), 'SuperAdminLayout')

// Las páginas públicas se cargan solo al visitarlas. Mantenerlas fuera del
// bundle principal evita que un usuario autenticado descargue todo el sitio
// de marketing al abrir el dashboard.
const LandingPage = lazyNamed(() => import('@/pages/landing'), 'LandingPage')
const EducativaLandingPage = lazyNamed(() => import('@/pages/landing/educativa'), 'EducativaLandingPage')
const DeportivaLandingPage = lazyNamed(() => import('@/pages/landing/deportiva'), 'DeportivaLandingPage')
const FitnessLandingPage = lazyNamed(() => import('@/pages/landing/fitness'), 'FitnessLandingPage')
const NatatoriosLandingPage = lazyNamed(() => import('@/pages/landing/natatorios'), 'NatatoriosLandingPage')
const FeaturesCatalogPage = lazyNamed(() => import('@/pages/landing/features'), 'FeaturesCatalogPage')
const FeatureDetailPage = lazyNamed(() => import('@/pages/landing/features/detail'), 'FeatureDetailPage')
const ResourcesIndexPage = lazyNamed(() => import('@/pages/landing/resources'), 'ResourcesIndexPage')
const ResourceDetailPage = lazyNamed(() => import('@/pages/landing/resources/detail'), 'ResourceDetailPage')
const CompareSolutionsPage = lazyNamed(() => import('@/pages/landing/compare'), 'CompareSolutionsPage')
const ContactPage = lazyNamed(() => import('@/pages/landing/contact'), 'ContactPage')
const PublicNotFoundPage = lazyNamed(() => import('@/pages/landing/not-found'), 'PublicNotFoundPage')
const TrialSignupPage = lazyNamed(() => import('@/pages/landing/trial-signup'), 'TrialSignupPage')
const PrivacyPage = lazyNamed(() => import('@/pages/landing/legal'), 'PrivacyPage')
const TermsPage = lazyNamed(() => import('@/pages/landing/legal'), 'TermsPage')

const LoginPage = lazyNamed(() => import('@/pages/auth/login'), 'LoginPage')
const VideoTestPage = lazyDefault(() => import('@/pages/video-test/page'))
const ForgotPasswordPage = lazyNamed(() => import('@/pages/auth/forgot-password'), 'ForgotPasswordPage')
const ResetPasswordPage = lazyNamed(() => import('@/pages/auth/reset-password'), 'ResetPasswordPage')
const LegalAcceptPage = lazyDefault(() => import('@/pages/legal/accept'))

const FitnessPermissionsPage = lazyNamed(() => import('@/pages/fitness/permissions/page'), 'FitnessPermissionsPage')
const FitnessDashboardPage = lazyNamed(() => import('@/pages/fitness/dashboard/page'), 'FitnessDashboardPage')
const FitnessSettingsPage = lazyNamed(() => import('@/pages/fitness/settings/page'), 'FitnessSettingsPage')
const FitnessModalitiesPage = lazyNamed(() => import('@/pages/fitness/modalities/page'), 'FitnessModalitiesPage')
const FitnessPlansPage = lazyNamed(() => import('@/pages/fitness/plans/page'), 'FitnessPlansPage')
const FitnessMembersPage = lazyNamed(() => import('@/pages/fitness/members/page'), 'FitnessMembersPage')
const FitnessMemberDetailPage = lazyNamed(() => import('@/pages/fitness/members/detail'), 'FitnessMemberDetailPage')
const FitnessMembershipsPage = lazyNamed(() => import('@/pages/fitness/memberships/page'), 'FitnessMembershipsPage')
const FitnessNewMembershipPage = lazyNamed(() => import('@/pages/fitness/memberships/new/page'), 'FitnessNewMembershipPage')
const FitnessMembershipDetailPage = lazyNamed(() => import('@/pages/fitness/memberships/detail'), 'FitnessMembershipDetailPage')
const FitnessChargesPage = lazyNamed(() => import('@/pages/fitness/charges/page'), 'FitnessChargesPage')
const FitnessFamiliesPage = lazyNamed(() => import('@/pages/fitness/families/page'), 'FitnessFamiliesPage')
const FitnessPaymentsPage = lazyNamed(() => import('@/pages/fitness/payments/page'), 'FitnessPaymentsPage')
const FitnessStudentPaymentsPage = lazyNamed(() => import('@/pages/fitness/student-payments/page'), 'FitnessStudentPaymentsPage')
const FitnessStudentMercadoPagoResultPage = lazyNamed(() => import('@/pages/fitness/student-payments/mercadopago-result'), 'FitnessStudentMercadoPagoResultPage')
const FitnessSchedulesPage = lazyNamed(() => import('@/pages/fitness/schedules/page'), 'FitnessSchedulesPage')
const FitnessCalendarPage = lazyNamed(() => import('@/pages/fitness/calendar/page'), 'FitnessCalendarPage')
const FitnessWaitlistPage = lazyNamed(() => import('@/pages/fitness/waitlist/page'), 'FitnessWaitlistPage')
const FitnessCapacityOverridesPage = lazyNamed(() => import('@/pages/fitness/capacity-overrides/page'), 'FitnessCapacityOverridesPage')
const FitnessAttendancePage = lazyNamed(() => import('@/pages/fitness/attendance/page'), 'FitnessAttendancePage')
const FitnessDocumentsPage = lazyNamed(() => import('@/pages/fitness/documents/page'), 'FitnessDocumentsPage')
const FitnessStudentHomePage = lazyNamed(() => import('@/pages/fitness/student/home'), 'FitnessStudentHomePage')
const FitnessStudentMembershipsPage = lazyNamed(() => import('@/pages/fitness/student/memberships'), 'FitnessStudentMembershipsPage')
const FitnessStudentSchedulesPage = lazyNamed(() => import('@/pages/fitness/student/schedules'), 'FitnessStudentSchedulesPage')
const FitnessStudentAttendancePage = lazyNamed(() => import('@/pages/fitness/student/attendance'), 'FitnessStudentAttendancePage')
const FitnessStudentCredentialPage = lazyNamed(() => import('@/pages/fitness/student/credential'), 'FitnessStudentCredentialPage')

const NatatoriosDashboardPage = lazyNamed(() => import('@/pages/natatorios/dashboard/page'), 'NatatoriosDashboardPage')
const NatatoriosPermissionsPage = lazyNamed(() => import('@/pages/natatorios/permissions/page'), 'NatatoriosPermissionsPage')
const NatatoriosStudentPendingPage = lazyNamed(() => import('@/pages/natatorios/student/pending'), 'NatatoriosStudentPendingPage')
const NatatoriosPoolsPage = lazyNamed(() => import('@/pages/natatorios/pools/page'), 'NatatoriosPoolsPage')
const NatatoriosActivitiesPage = lazyNamed(() => import('@/pages/natatorios/activities/page'), 'NatatoriosActivitiesPage')
const NatatoriosLevelsPage = lazyNamed(() => import('@/pages/natatorios/levels/page'), 'NatatoriosLevelsPage')
const NatatoriosInstructorsPage = lazyNamed(() => import('@/pages/natatorios/instructors/page'), 'NatatoriosInstructorsPage')
const NatatoriosSchedulesPage = lazyNamed(() => import('@/pages/natatorios/schedules/page'), 'NatatoriosSchedulesPage')
const NatatoriosCalendarPage = lazyNamed(() => import('@/pages/natatorios/calendar/page'), 'NatatoriosCalendarPage')
const NatatoriosMembersPage = lazyNamed(() => import('@/pages/natatorios/members/page'), 'NatatoriosMembersPage')
const NatatoriosMemberDetailPage = lazyNamed(() => import('@/pages/natatorios/members/detail'), 'NatatoriosMemberDetailPage')
const NatatoriosFamiliesPage = lazyNamed(() => import('@/pages/natatorios/families/page'), 'NatatoriosFamiliesPage')
const NatatoriosEnrollmentsPage = lazyNamed(() => import('@/pages/natatorios/enrollments/page'), 'NatatoriosEnrollmentsPage')
const NatatoriosPlansPage = lazyNamed(() => import('@/pages/natatorios/plans/page'), 'NatatoriosPlansPage')
const NatatoriosContractsPage = lazyNamed(() => import('@/pages/natatorios/contracts/page'), 'NatatoriosContractsPage')
const NatatoriosBillingPage = lazyNamed(() => import('@/pages/natatorios/billing/page'), 'NatatoriosBillingPage')
const NatatoriosPaymentsPage = lazyNamed(() => import('@/pages/natatorios/payments/page'), 'NatatoriosPaymentsPage')
const NatatoriosPaymentSubmissionsPage = lazyNamed(() => import('@/pages/natatorios/payment-submissions/page'), 'NatatoriosPaymentSubmissionsPage')
const NatatoriosDiscountsPage = lazyNamed(() => import('@/pages/natatorios/discounts/page'), 'NatatoriosDiscountsPage')
const NatatoriosBalancesPage = lazyNamed(() => import('@/pages/natatorios/balances/page'), 'NatatoriosBalancesPage')
const NatatoriosDebtPage = lazyNamed(() => import('@/pages/natatorios/debt/page'), 'NatatoriosDebtPage')
const NatatoriosFinanceSettingsPage = lazyNamed(() => import('@/pages/natatorios/finance/settings/page'), 'NatatoriosFinanceSettingsPage')
const NatatoriosAttendancePage = lazyNamed(() => import('@/pages/natatorios/attendance/page'), 'NatatoriosAttendancePage')
const NatatoriosAttendanceSettingsPage = lazyNamed(() => import('@/pages/natatorios/attendance/settings/page'), 'NatatoriosAttendanceSettingsPage')
const NatatoriosAccessPage = lazyNamed(() => import('@/pages/natatorios/access/page'), 'NatatoriosAccessPage')
const NatatoriosCredentialsPage = lazyNamed(() => import('@/pages/natatorios/credentials/page'), 'NatatoriosCredentialsPage')
const NatatoriosRecoveriesPage = lazyNamed(() => import('@/pages/natatorios/recoveries/page'), 'NatatoriosRecoveriesPage')
const NatatoriosAuditPage = lazyNamed(() => import('@/pages/natatorios/audit/page'), 'NatatoriosAuditPage')
const NatatoriosInstructorWorkspacePage = lazyNamed(() => import('@/pages/natatorios/instructor/workspace'), 'NatatoriosInstructorWorkspacePage')
const NatatoriosAssessmentsPage = lazyNamed(() => import('@/pages/natatorios/assessments/page'), 'NatatoriosAssessmentsPage')
const NatatoriosTrialClassesPage = lazyNamed(() => import('@/pages/natatorios/trial-classes/page'), 'NatatoriosTrialClassesPage')
const NatatoriosFreeSwimPage = lazyNamed(() => import('@/pages/natatorios/free-swim/page'), 'NatatoriosFreeSwimPage')
const NatatoriosReportsPage = lazyNamed(() => import('@/pages/natatorios/reports/page'), 'NatatoriosReportsPage')

const AdminDashboard = lazyNamed(() => import('@/pages/admin/dashboard'), 'AdminDashboard')
const PaymentsPage = lazyDefault(() => import('@/pages/admin/payments/page'))
const StudentsPage = lazyDefault(() => import('@/pages/admin/students/page'))
const CoursesPage = lazyDefault(() => import('@/pages/admin/courses/page'))
const AdminCourseDetailPage = lazyDefault(() => import('@/pages/admin/courses/detail'))
const TeachersPage = lazyDefault(() => import('@/pages/admin/teachers/page'))
const ClassesPage = lazyDefault(() => import('@/pages/admin/classes/page'))
const RecordsPage = lazyDefault(() => import('@/pages/admin/records/page'))
const SiblingsPage = lazyDefault(() => import('@/pages/admin/siblings/page'))
const PricingPage = lazyDefault(() => import('@/pages/admin/pricing/page'))
const ChargeSettingsPage = lazyDefault(() => import('@/pages/admin/charge-settings/page'))
const CompanyPage = lazyDefault(() => import('@/pages/admin/company/page'))
const ProfilePage = lazyDefault(() => import('@/pages/admin/profile/page'))
const SponsorsPage = lazyDefault(() => import('@/pages/admin/sponsors/page'))
const AnnouncementsPage = lazyDefault(() => import('@/pages/admin/announcements/page'))
const EventsPage = lazyDefault(() => import('@/pages/admin/events/page'))
const EventCheckInPage = lazyDefault(() => import('@/pages/admin/events/check-in'))
const EventReportPage = lazyDefault(() => import('@/pages/admin/events/report'))
const AdminEventManagementPage = lazyDefault(() => import('@/pages/admin/events/manage'))
const EventOperatorsPage = lazyDefault(() => import('@/pages/admin/events/operators'))
const AccessSettingsPage = lazyDefault(() => import('@/pages/admin/access/page'))
const AccessReceptionPage = lazyDefault(() => import('@/pages/access-reception/reception'))
const AccessMonitorPage = lazyDefault(() => import('@/pages/access-reception/monitor'))
const OperatorLayout = lazyNamed(() => import('@/pages/event-operator/layout'), 'OperatorLayout')
const OperatorEventsPage = lazyDefault(() => import('@/pages/event-operator/events'))
const OperatorProfilePage = lazyDefault(() => import('@/pages/event-operator/profile'))
const ClothingPage = lazyDefault(() => import('@/pages/admin/clothing/page'))
const CategoriesPage = lazyDefault(() => import('@/pages/admin/clothing/categories/page'))
const ProductsPage = lazyDefault(() => import('@/pages/admin/clothing/products/page'))
const StockPage = lazyDefault(() => import('@/pages/admin/clothing/stock/page'))
const OrdersPage = lazyDefault(() => import('@/pages/admin/clothing/orders/page'))
const PaymentProofsPage = lazyDefault(() => import('@/pages/admin/clothing/payment-proofs/page'))
const CancellationsPage = lazyDefault(() => import('@/pages/admin/clothing/cancellations/page'))
const SettingsPage = lazyDefault(() => import('@/pages/admin/clothing/settings/page'))
const DeliveryZonesPage = lazyDefault(() => import('@/pages/admin/clothing/delivery-zones/page'))
const PublicClothingStorePage = lazyDefault(() => import('@/pages/public/clothing-store/page'))
const PublicClothingOrderPage = lazyDefault(() => import('@/pages/public/clothing-store/order'))
const AttendancePage = lazyDefault(() => import('@/pages/admin/attendance/page'))
const AdminQrScanPage = lazyDefault(() => import('@/pages/admin/attendance/qr-scan'))
const StaffAttendancePage = lazyDefault(() => import('@/pages/admin/attendance/staff'))
const TeacherAttendancePage = lazyDefault(() => import('@/pages/teacher/attendance/page'))
const TeacherQrScanPage = lazyDefault(() => import('@/pages/teacher/attendance/qr-scan'))
const TeacherHomePage = lazyDefault(() => import('@/pages/teacher/home'))
const TeacherCoursesPage = lazyDefault(() => import('@/pages/teacher/courses'))
const TeacherCourseDetailPage = lazyDefault(() => import('@/pages/teacher/course-detail'))
const TeacherProfilePage = lazyDefault(() => import('@/pages/teacher/profile'))
const RegistrationPage = lazyDefault(() => import('@/pages/student/registration/page'))
const DelegateHomePage = lazyDefault(() => import('@/pages/delegate/home'))
const DelegateStudentsPage = lazyDefault(() => import('@/pages/delegate/students/page'))
const DelegateStudentDetailPage = lazyDefault(() => import('@/pages/delegate/students/detail'))
const DelegateDocumentsPage = lazyDefault(() => import('@/pages/delegate/documents/page'))
const DelegatePaymentsPage = lazyDefault(() => import('@/pages/delegate/payments/page'))
const DelegateAttendancePage = lazyDefault(() => import('@/pages/delegate/attendance/page'))
const StudentHome = lazyNamed(() => import('@/pages/student/home'), 'StudentHome')
const StudentCoursesPage = lazyDefault(() => import('@/pages/student/courses/page'))
const CourseDetailPage = lazyDefault(() => import('@/pages/student/courses/detail'))
const StudentEventsPage = lazyDefault(() => import('@/pages/student/events/page'))
const StudentEventDetailPage = lazyDefault(() => import('@/pages/student/events/detail'))
const StudentEventPaymentResultPage = lazyDefault(() => import('@/pages/student/events/payment-result'))
const StudentEventsHistoryPage = lazyDefault(() => import('@/pages/student/events/history'))
const StudentPaymentsPage = lazyDefault(() => import('@/pages/student/payments/page'))
const MercadoPagoResultPage = lazyDefault(() => import('@/pages/student/payments/result'))
const StudentProfilePage = lazyDefault(() => import('@/pages/student/profile/page'))
const StudentAccessCredentialPage = lazyDefault(() => import('@/pages/student/access-credential'))
const StudentSiblingsPage = lazyDefault(() => import('@/pages/student/siblings/page'))
const StudentDocumentsPage = lazyDefault(() => import('@/pages/student/documents/page'))
const StudentClothingCatalog = lazyDefault(() => import('@/pages/student/clothing/page'))
const StudentClothingOrders = lazyDefault(() => import('@/pages/student/clothing/orders/page'))
const StudentClothingOrderDetail = lazyDefault(() => import('@/pages/student/clothing/order-detail'))
const PublicPageAdmin = lazyDefault(() => import('@/pages/admin/public-page/page'))
const PublicEventPage = lazyDefault(() => import('@/pages/public-events/event'))
const PublicEventAccessPage = lazyDefault(() => import('@/pages/public-events/access'))
const AdminBillingPage = lazyDefault(() => import('@/pages/admin/billing/page'))
const PublicLandingPage = lazyDefault(() => import('@/pages/public/landing'))
const NatatoriosPublicTrialPage = lazyDefault(() => import('@/pages/public/natatorios-trial/page'))
const MercadoPagoMobileReturnPage = lazyDefault(() => import('@/pages/app/mercadopago-return'))
const SuperAdminDashboard = lazyNamed(() => import('@/pages/superadmin/dashboard'), 'SuperAdminDashboard')
const SuperAdminCompaniesPage = lazyDefault(() => import('@/pages/superadmin/companies'))
const SuperAdminAdminsPage = lazyDefault(() => import('@/pages/superadmin/admins'))
const SuperAdminBillingPage = lazyDefault(() => import('@/pages/superadmin/billing'))
const SuperAdminBillingInvoicesPage = lazyDefault(() => import('@/pages/superadmin/billing-invoices'))
const SuperAdminBillingSettingsPage = lazyDefault(() => import('@/pages/superadmin/billing-settings'))
const SuperAdminDocumentTypesPage = lazyDefault(() => import('@/pages/superadmin/document-types'))
const SuperAdminNewsPage = lazyDefault(() => import('@/pages/superadmin/news'))
const SuperAdminPriceIncreasesPage = lazyDefault(() => import('@/pages/superadmin/price-increases'))
const SuperAdminAssistantPage = lazyNamed(() => import('@/pages/superadmin/assistant'), 'SuperAdminAssistantPage')
const SuperAdminAuditPage = lazyDefault(() => import('@/pages/superadmin/audit'))
const SuperAdminInfrastructurePage = lazyDefault(() => import('@/pages/superadmin/infrastructure'))
const SuperAdminStorageDocumentsPage = lazyDefault(() => import('@/pages/superadmin/storage-documents'))
const SuperAdminBillingExclusionsPage = lazyDefault(() => import('@/pages/superadmin/billing-exclusions'))
const SuperAdminGroupsPage = lazyDefault(() => import('@/pages/superadmin/groups'))
const SuperAdminModulesPage = lazyDefault(() => import('@/pages/superadmin/modules'))
const SuperAdminCompanyDetailPage = lazyDefault(() => import('@/pages/superadmin/company-detail'))
const SuperAdminMonitoringPage = lazyDefault(() => import('@/pages/superadmin/monitoring'))
const SuperAdminCommercialBillingPage = lazyDefault(() => import('@/pages/superadmin/billing-commercial'))
const SuperAdminStudentsPage = lazyDefault(() => import('@/pages/superadmin/students'))
const AssistantPage = lazyNamed(() => import('@/features/assistant/pages/assistant-page'), 'AssistantPage')
const GroupAdminPage = lazyNamed(() => import('@/pages/group-admin/page'), 'GroupAdminPage')
const EducativaCommissionsPage = lazyNamed(() => import('@/pages/educativa/commissions/page'), 'EducativaCommissionsPage')
const EducativaEnrollmentsPage = lazyNamed(() => import('@/pages/educativa/enrollments/page'), 'EducativaEnrollmentsPage')
const EducativaEnrollmentDetailPage = lazyNamed(() => import('@/pages/educativa/enrollment-detail/page'), 'EducativaEnrollmentDetailPage')
const EstudianteHomePage = lazyNamed(() => import('@/pages/estudiante/home/page'), 'EstudianteHomePage')
const EstudianteFormacionesPage = lazyNamed(() => import('@/pages/estudiante/formaciones/page'), 'EstudianteFormacionesPage')
const EstudianteFormacionDetailPage = lazyNamed(() => import('@/pages/estudiante/formaciones/[enrollmentId]/page'), 'EstudianteFormacionDetailPage')
const EstudiantePagosPage = lazyNamed(() => import('@/pages/estudiante/pagos/page'), 'EstudiantePagosPage')
const EstudianteMercadoPagoResultPage = lazyNamed(() => import('@/pages/estudiante/pagos/mercadopago-result'), 'EstudianteMercadoPagoResultPage')
const EstudianteCertificacionesPage = lazyNamed(() => import('@/pages/estudiante/certificaciones/page'), 'EstudianteCertificacionesPage')
const EducativaDashboardPage = lazyNamed(() => import('@/pages/educativa/dashboard/page'), 'EducativaDashboardPage')
const EducativaCertificacionesPage = lazyNamed(() => import('@/pages/educativa/certificaciones/page'), 'EducativaCertificacionesPage')
const EducativaFormacionesPage = lazyNamed(() => import('@/pages/educativa/formaciones/page'), 'EducativaFormacionesPage')
const EducativaCommissionClassesPage = lazyNamed(() => import('@/pages/educativa/commissions/classes/page'), 'EducativaCommissionClassesPage')
const EducativaAsistenciasPage = lazyNamed(() => import('@/pages/educativa/asistencias/page'), 'EducativaAsistenciasPage')
const PagosPage = lazyDefault(() => import('@/pages/educativa/pagos/page'))
const AlumnosPage = lazyDefault(() => import('@/pages/educativa/alumnos/page'))
const EducativaExpedientePage = lazyNamed(() => import('@/pages/educativa/expediente/page'), 'EducativaExpedientePage')
const DocentesPage = lazyDefault(() => import('@/pages/educativa/docentes/page'))
const EducativaClasesPage = lazyNamed(() => import('@/pages/educativa/clases/page'), 'EducativaClasesPage')
const ConfigPagosPage = lazyDefault(() => import('@/pages/educativa/config-pagos/page'))
const ConfigCuotasPage = lazyDefault(() => import('@/pages/educativa/config-cuotas/page'))
const ConfigFinanzasPage = lazyDefault(() => import('@/pages/educativa/config-finanzas/page'))
const ConfigVideoPage = lazyDefault(() => import('@/pages/educativa/config-video/page'))
const EducativaVideoRoomPage = lazyNamed(() => import('@/pages/educativa/video/page'), 'EducativaVideoRoomPage')
const EducativaVideoAccessPage = lazyNamed(() => import('@/pages/educativa/video/access-page'), 'EducativaVideoAccessPage')
const VideollamadasPage = lazyDefault(() => import('@/pages/educativa/videollamadas/page'))
const GraduadosPage = lazyDefault(() => import('@/pages/educativa/graduados/page'))
const EducativaBoletinesPage = lazyNamed(() => import('@/pages/educativa/boletines/page'), 'EducativaBoletinesPage')
const EducativaPromocionesAcademicasPage = lazyNamed(() => import('@/pages/educativa/promociones-academicas/page'), 'EducativaPromocionesAcademicasPage')
const EducativaReinscripcionesPage = lazyNamed(() => import('@/pages/educativa/reinscripciones/page'), 'EducativaReinscripcionesPage')
const EducativaComprobantesPage = lazyNamed(() => import('@/pages/educativa/comprobantes/page'), 'EducativaComprobantesPage')
const EducativaRecordatoriosPage = lazyNamed(() => import('@/pages/educativa/recordatorios/page'), 'EducativaRecordatoriosPage')
const EducativaJustificacionesPage = lazyNamed(() => import('@/pages/educativa/justificaciones/page'), 'EducativaJustificacionesPage')
const EducativaAulaPage = lazyNamed(() => import('@/pages/educativa/aula/page'), 'EducativaAulaPage')
const EducativaConvivenciaPage = lazyNamed(() => import('@/pages/educativa/convivencia/page'), 'EducativaConvivenciaPage')
const EducativaRequisitosPage = lazyNamed(() => import('@/pages/educativa/requisitos-documentales/page'), 'EducativaRequisitosPage')
const EducativaFormsPage = lazyNamed(() => import('@/pages/educativa/formularios/page'), 'EducativaFormsPage')
const PromocionesPage = lazyDefault(() => import('@/pages/educativa/promociones/page'))
const EducativaPermissionsPage = lazyNamed(() => import('@/pages/educativa/permissions/page'), 'EducativaPermissionsPage')
const EducativaSitesPage = lazyNamed(() => import('@/pages/educativa/sites/page'), 'EducativaSitesPage')
const EducativaStaffPage = lazyNamed(() => import('@/pages/educativa/staff/page'), 'EducativaStaffPage')
const EducativaInstitutionSettingsPage = lazyNamed(() => import('@/pages/educativa/institution-settings/page'), 'EducativaInstitutionSettingsPage')
const EducativaAuditPage = lazyNamed(() => import('@/pages/educativa/audit/page'), 'EducativaAuditPage')
const EducativaFamiliesPage = lazyNamed(() => import('@/pages/educativa/familias/page'), 'EducativaFamiliesPage')
const EducativaCommissionAcademicPage = lazyNamed(() => import('@/pages/educativa/commissions/academic/page'), 'EducativaCommissionAcademicPage')
const EducativaAcademicPage = lazyNamed(() => import('@/pages/educativa/academic/page'), 'EducativaAcademicPage')
const EducativaFinancePage = lazyNamed(() => import('@/pages/educativa/finanzas/page'), 'EducativaFinancePage')
const EducativaCommunicationsPage = lazyNamed(() => import('@/pages/educativa/comunicaciones/page'), 'EducativaCommunicationsPage')
const EducativaManagementPage = lazyNamed(() => import('@/pages/educativa/gestion/page'), 'EducativaManagementPage')
const FamiliaDocumentsPage = lazyNamed(() => import('@/pages/familia/documents/page'), 'FamiliaDocumentsPage')
const FamiliaProceduresPage = lazyNamed(() => import('@/pages/familia/procedures/page'), 'FamiliaProceduresPage')
const FamiliaAuthorizationsPage = lazyNamed(() => import('@/pages/familia/authorizations/page'), 'FamiliaAuthorizationsPage')
const CertificateValidationPage = lazyNamed(() => import('@/pages/public/certificate-validation/page'), 'CertificateValidationPage')
const MessagesPage = lazyNamed(() => import('@/pages/messages/page'), 'MessagesPage')
const EducativaAcademicExceptionsPage = lazyNamed(() => import('@/pages/educativa/academic-exceptions/page'), 'EducativaAcademicExceptionsPage')
const EducativaLibraryPage = lazyNamed(() => import('@/pages/educativa/biblioteca/page'), 'EducativaLibraryPage')
const EducativaAssignmentsPage = lazyNamed(() => import('@/pages/educativa/tareas/page'), 'EducativaAssignmentsPage')
const EducativaEventsAdminPage = lazyNamed(() => import('@/pages/educativa/eventos/page'), 'EducativaEventsAdminPage')
const EducativaCalendarPage = lazyNamed(() => import('@/pages/educativa/calendario/page'), 'EducativaCalendarPage')
const EducativaTrajectoryPage = lazyNamed(() => import('@/pages/educativa/trayectoria/page'), 'EducativaTrajectoryPage')
const EstudianteLibraryPage = lazyNamed(() => import('@/pages/estudiante/biblioteca/page'), 'EstudianteLibraryPage')
const EstudianteAssignmentsPage = lazyNamed(() => import('@/pages/estudiante/tareas/page'), 'EstudianteAssignmentsPage')
const FamiliaPaymentsPage = lazyNamed(() => import('@/pages/familia/payments/page'), 'FamiliaPaymentsPage')
const FamiliaMercadoPagoResultPage = lazyNamed(() => import('@/pages/familia/payments/mercadopago-result'), 'FamiliaMercadoPagoResultPage')
const DocentePortalPage = lazyNamed(() => import('@/pages/docente/portal/page'), 'DocentePortalPage')
const EstudianteAcademicoPage = lazyNamed(() => import('@/pages/estudiante/academico/page'), 'EstudianteAcademicoPage')
const EstudianteJustificacionesPage = lazyNamed(() => import('@/pages/estudiante/justificaciones/page'), 'EstudianteJustificacionesPage')
const EstudianteAulaPage = lazyNamed(() => import('@/pages/estudiante/aula/page'), 'EstudianteAulaPage')
const EstudianteDocumentosPage = lazyNamed(() => import('@/pages/estudiante/documentos/page'), 'EstudianteDocumentosPage')
const EstudianteFormulariosPage = lazyNamed(() => import('@/pages/estudiante/formularios/page'), 'EstudianteFormulariosPage')
const FamiliaHomePage = lazyNamed(() => import('@/pages/familia/home/page'), 'FamiliaHomePage')
const FamiliaChildPage = lazyNamed(() => import('@/pages/familia/child/page'), 'FamiliaChildPage')
const FamiliaJustificacionesPage = lazyNamed(() => import('@/pages/familia/justificaciones/page'), 'FamiliaJustificacionesPage')
const FamiliaAulaPage = lazyNamed(() => import('@/pages/familia/aula/page'), 'FamiliaAulaPage')
const FamiliaConvivenciaPage = lazyNamed(() => import('@/pages/familia/convivencia/page'), 'FamiliaConvivenciaPage')
const EducativaPublicRegistrationPage = lazyNamed(() => import('@/pages/public/educativa-register/page'), 'EducativaPublicRegistrationPage')
const EducativaInvitationsPage = lazyNamed(() => import('@/pages/educativa/invitaciones/page'), 'EducativaInvitationsPage')
const EducativaInvitationAcceptPage = lazyNamed(() => import('@/pages/public/educativa-invitation/page'), 'EducativaInvitationAcceptPage')
const DocenteMisClasesPage = lazyNamed(() => import('@/pages/docente/mis-clases/page'), 'DocenteMisClasesPage')

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Evita refetch inmediato al montar/volver a una pantalla: los datos de
      // dashboards y listados no necesitan ser tiempo real al segundo.
      staleTime: 30_000,
      retry: 1,
    },
  },
})

function AuthGate() {
  const hydrate = useAuth((s) => s.hydrate)
  const invalidateLocalSession = useAuth((s) => s.invalidateLocalSession)
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== 'classclick_browser_session_id') return
      if (storage.isSessionReplaced()) {
        queryClient.clear()
        invalidateLocalSession()
        window.location.replace('/login?reason=session-replaced')
        return
      }
      hydrate()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [hydrate, invalidateLocalSession])
  return null
}

function RoleRedirect() {
  const { token, user } = useAuth()
  if (!token || !user) return <Navigate to="/login" replace />
  return <Navigate to={resolveHomePath()} replace />
}

function LandingRoute() {
  const { token, user } = useAuth()
  if (token && user) return <Navigate to={resolveHomePath()} replace />
  return <LandingPage />
}

function PublicLandingOrAppRoute({
  publicPage,
  authenticatedPage,
}: {
  publicPage: React.ReactNode
  authenticatedPage: React.ReactNode
}) {
  const { token, user } = useAuth()
  if (!token || !user) return <>{publicPage}</>
  return <>{authenticatedPage}</>
}

function NotFoundRoute() {
  const { token, user } = useAuth()
  if (token && user) return <Navigate to={resolveHomePath()} replace />
  return <PublicNotFoundPage />
}

function GuardedRoute({ moduleCode, children }: { moduleCode?: string; children: React.ReactNode }) {
  return <ModuleGuard moduleCode={moduleCode}>{children}</ModuleGuard>
}

function PermissionedRoute({ code, children }: { code: string; children: React.ReactNode }) {
  return <PermissionGuard code={code}>{children}</PermissionGuard>
}

function PermissionAnyRoute({ codes, children }: { codes: string[]; children: React.ReactNode }) {
  const enabled = useAnyPermission(codes)
  if (enabled) return <>{children}</>
  if (codes.length === 0) return <PermissionGuard enabled={false}>{children}</PermissionGuard>
  return <PermissionGuard code={codes[0]}>{children}</PermissionGuard>
}

function RoleGuard({ roles, children }: { roles?: string[]; children: React.ReactNode }) {
  const { token, user, activeRole } = useAuth()
  const role = (activeRole?.toLowerCase() ?? user?.systemRole?.toLowerCase() ?? '') as string
  if (!token || !user) return <Navigate to="/login" replace />
  if (roles && roles.length > 0 && !roles.includes(role)) return <Navigate to={`/${role}`} replace />
  return <>{children}</>
}

/**
 * Evita que un Admin con contexto Group o empresa Educativa renderice /admin
 * (Dashboard Deportivo). Redirige al área correcta. El SuperAdmin no se restringe.
 */
function CompanyContextGuard({ children }: { children: React.ReactNode }) {
  const { activeCompanySlug, companies, mode, activeRole, user } = useAuth()
  const role = (activeRole?.toLowerCase() ?? user?.systemRole?.toLowerCase() ?? '') as string
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === activeCompanySlug)
  const isWrongContext = role === 'admin' && (
    mode === 'group' ||
    company?.structureType === 'Group' ||
    company?.vertical === 'Educativa' ||
    company?.vertical === 'Fitness' ||
    company?.vertical === 'Natatorios'
  )
  if (isWrongContext) return <Navigate to={resolveHomePath()} replace />
  return <>{children}</>
}

/** Impide que una empresa Fitness renderice pantallas Deportivas/Educativas por URL directa. */
function FitnessIsolationGate({ children }: { children: React.ReactNode }) {
  const { activeCompanySlug, companies } = useAuth()
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === activeCompanySlug)
  if (company?.vertical === 'Fitness') return <Navigate to="/fitness" replace />
  return <>{children}</>
}

function FitnessComingSoonRoute() {
  const { activeCompanySlug, activeRole, user, companies } = useAuth()
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === activeCompanySlug)
  const role = (activeRole?.toLowerCase() ?? user?.systemRole?.toLowerCase() ?? '')
  if (company?.vertical !== 'Fitness') return <Navigate to={resolveHomePath()} replace />
  if (role === 'student' && activeCompanySlug) {
    return <Navigate to={`/fitness/${activeCompanySlug}/student`} replace />
  }
  if ((role === 'admin' || role === 'superadmin') && activeCompanySlug) {
    return <Navigate to={`/fitness/${activeCompanySlug}/dashboard`} replace />
  }
  return <Navigate to={resolveHomePath()} replace />
}

function FitnessStudentRoute({ children }: { children: React.ReactNode }) {
  const { companySlug } = useParams<{ companySlug: string }>()
  const { activeCompanySlug, activeRole, user, companies } = useAuth()
  const role = (activeRole?.toLowerCase() ?? user?.systemRole?.toLowerCase() ?? '')
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === companySlug)
  if (role !== 'student') return <Navigate to={resolveHomePath()} replace />
  if (company?.vertical !== 'Fitness' || activeCompanySlug !== companySlug) {
    return <Navigate to="/fitness" replace />
  }
  return <>{children}</>
}

function FitnessAdminRoute({ children }: { children: React.ReactNode }) {
  const { companySlug } = useParams<{ companySlug: string }>()
  const { activeCompanySlug, activeRole, user, companies } = useAuth()
  const role = (activeRole?.toLowerCase() ?? user?.systemRole?.toLowerCase() ?? '') as string
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === companySlug)

  // El SuperAdmin puede administrar directamente por slug; el backend valida vertical y permisos.
  if (role === 'superadmin') return <>{children}</>

  if (company?.vertical !== 'Fitness' || activeCompanySlug !== companySlug) {
    return <Navigate to="/fitness" replace />
  }

  return <>{children}</>
}

function NatatoriosIndexRoute() {
  const { activeCompanySlug, activeRole, user, companies, fetchCompanies } = useAuth()
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === activeCompanySlug)
  const role = (activeRole?.toLowerCase() ?? user?.systemRole?.toLowerCase() ?? '')
  const home = resolveHomePath()

  if (company?.vertical !== 'Natatorios') return <Navigate to={home} replace />
  if ((role === 'student' || role === 'delegate') && activeCompanySlug) {
    return <Navigate to={`/natatorios/${activeCompanySlug}/student`} replace />
  }
  if ((role === 'admin' || role === 'superadmin') && activeCompanySlug) {
    if (role === 'admin' && home === '/natatorios') {
      return (
        <PermissionGuard enabled={false} onRetry={() => void fetchCompanies()}>
          <div />
        </PermissionGuard>
      )
    }

    return <Navigate to={home} replace />
  }
  return <Navigate to={home} replace />
}

function NatatoriosStudentRoute({ children }: { children: React.ReactNode }) {
  const { companySlug } = useParams<{ companySlug: string }>()
  const { activeCompanySlug, companies } = useAuth()
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === companySlug)

  // El portal de Natatorios no se autoriza por rol: el backend valida el
  // vínculo con el socio o responsable. Un responsable puede tener además
  // otro rol institucional (Admin, Delegate, etc.). Si no tiene vínculo,
  // la API del portal devuelve 403 y la pantalla lo informa.
  if (company?.vertical !== 'Natatorios' || activeCompanySlug !== companySlug) {
    return <Navigate to="/natatorios" replace />
  }
  return <>{children}</>
}

function NatatoriosInstructorRoute({ children }: { children: React.ReactNode }) {
  const { companySlug } = useParams<{ companySlug: string }>()
  const { activeCompanySlug, activeRole, user, companies } = useAuth()
  const role = (activeRole?.toLowerCase() ?? user?.systemRole?.toLowerCase() ?? '')
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === companySlug)
  if (role !== 'natatoriosinstructor') return <Navigate to={resolveHomePath()} replace />
  if (company?.vertical !== 'Natatorios' || activeCompanySlug !== companySlug) {
    return <Navigate to="/natatorios" replace />
  }
  return <>{children}</>
}
function NatatoriosAdminRoute({ children }: { children: React.ReactNode }) {
  const { companySlug } = useParams<{ companySlug: string }>()
  const { activeCompanySlug, activeRole, user, companies } = useAuth()
  const role = (activeRole?.toLowerCase() ?? user?.systemRole?.toLowerCase() ?? '') as string
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === companySlug)

  // El SuperAdmin puede administrar directamente por slug; el backend valida vertical y permisos.
  if (role === 'superadmin') return <>{children}</>

  if (company?.vertical !== 'Natatorios' || activeCompanySlug !== companySlug) {
    return <Navigate to="/natatorios" replace />
  }

  return <>{children}</>
}

function NatatoriosIsolationGate({ children }: { children: React.ReactNode }) {
  const { activeCompanySlug, companies } = useAuth()
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === activeCompanySlug)
  if (company?.vertical === 'Natatorios') return <Navigate to="/natatorios" replace />
  return <>{children}</>
}

function StudentVerticalGate({ children }: { children: React.ReactNode }) {
  const { activeCompanySlug, companies, token, user, activeRole } = useAuth()
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === activeCompanySlug)
  const role = (activeRole?.toLowerCase() ?? user?.systemRole?.toLowerCase() ?? '')

  const isEducativa = company?.vertical === 'Educativa'
  const isFitness = company?.vertical === 'Fitness'
  const isNatatorios = company?.vertical === 'Natatorios'

  const statusQuery = useQuery({
    queryKey: ['registration-status', activeCompanySlug],
    queryFn: () => apiService.get<{ registrationCompleted?: boolean }>(
      `/api/student/${activeCompanySlug}/registration/status`,
    ),
    enabled: !isEducativa && !isFitness && !isNatatorios && !!token && !!user && role === 'student' && !!activeCompanySlug,
    retry: false,
  })

  if (isEducativa) return <Navigate to="/estudiante" replace />
  if (isFitness) return <Navigate to="/fitness" replace />
  if (isNatatorios && activeCompanySlug) return <Navigate to={`/natatorios/${activeCompanySlug}/student`} replace />

  // Registro obligatorio del alumno (Deportiva): fuera de /register no se accede a /student/*
  // con el registro incompleto. El estado se comparte con RegistrationGate y StudentHome.
  if (statusQuery.isLoading && !statusQuery.data) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-white text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Validando registro...
      </div>
    )
  }
  if (statusQuery.data?.registrationCompleted === false) return <Navigate to="/register" replace />

  return <>{children}</>
}

function RegistrationGate() {
  const { token, user, activeRole, activeCompanySlug, companies } = useAuth()
  const role = (activeRole?.toLowerCase() ?? user?.systemRole?.toLowerCase() ?? '')
  const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === activeCompanySlug)
  const isFitness = company?.vertical === 'Fitness'
  const statusQuery = useQuery({
    queryKey: ['registration-status', activeCompanySlug],
    queryFn: () => apiService.get<{ registrationCompleted?: boolean }>(
      `/api/student/${activeCompanySlug}/registration/status`,
    ),
    enabled: !isFitness && !!token && !!user && role === 'student' && !!activeCompanySlug,
    retry: false,
  })

  if (!token || !user) return <Navigate to="/login" replace />
  if (role !== 'student') return <Navigate to="/home" replace />
  if (!activeCompanySlug) return <Navigate to="/login" replace />
  if (isFitness) return <Navigate to="/fitness" replace />
  if (statusQuery.isLoading) {
    return <div className="flex min-h-dvh items-center justify-center bg-white text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">Validando registro...</div>
  }
  if (statusQuery.isError) return <Navigate to="/login" replace />
  if (statusQuery.data?.registrationCompleted) {
    const company = (companies ?? []).find((c) => (c.slug ?? c.companySlug) === activeCompanySlug)
    return <Navigate to={company?.vertical === 'Educativa' ? '/estudiante' : '/student'} replace />
  }
  return <RegistrationPage />
}

function RouteFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 dark:bg-slate-950">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
    </div>
  )
}

function RouteSuspense({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<RouteFallback />}>{children}</Suspense>
}

/**
 * Mantiene frescos los datos del dashboard después de cualquier escritura.
 *
 * Las consultas del dashboard usan staleTime para no repetirse al cambiar de
 * pestaña, pero una mutación exitosa (pago, alumno, cuota, curso, etc.) debe
 * invalidar sus claves para que el usuario vea los valores actualizados al
 * volver al panel. Incluye las claves del dashboard Deportiva y los resúmenes
 * de avisos/indumentaria que alimentan sus tarjetas.
 */
function DashboardCacheInvalidation() {
  const queryClient = useQueryClient()

  useEffect(() => {
    return queryClient.getMutationCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'success') return
      void queryClient.invalidateQueries({
        predicate: (query) => {
          const key = query.queryKey[0]
          if (typeof key !== 'string') return false
          return key.startsWith('dashboard-') ||
            key === 'admin-overdue-invoices' ||
            key === 'admin-news' ||
            key === 'reviews-pending-summary' ||
            key === 'clothing-dashboard-summary' ||
            key === 'clothing-financial-summary'
        },
      })
    })
  }, [queryClient])

  return null
}

function PermissionsRefresh() {
  const token = useAuth((state) => state.token)

  useEffect(() => {
    if (!token) return

    let running = false
    let lastFocusRefreshAt = 0

    const refresh = (force = false) => {
      if (running || document.visibilityState === 'hidden') return

      // En foco/visibilidad se limita a una sincronización por minuto; el
      // evento de permisos (403) siempre fuerza el refresco.
      const now = Date.now()
      if (!force && now - lastFocusRefreshAt < 60_000) return
      lastFocusRefreshAt = now

      running = true
      void useAuth
        .getState()
        .fetchCompanies()
        .finally(() => {
          running = false
        })
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refresh()
    }

    const onFocus = () => refresh()
    const onPermissionsChanged = () => refresh(true)

    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('classclick-permissions-changed', onPermissionsChanged)

    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('classclick-permissions-changed', onPermissionsChanged)
    }
  }, [token])

  return null
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthGate />
        <LegalGate />
        <PermissionsRefresh />
        <DashboardCacheInvalidation />
          <>
            <BiometricAppLock />
            <PwaInstallPrompt />
            <IosPwaPrompt />
            <PwaUpdateNotice />
            <OfflineNotice />
            <PublicClickyHost />
              <Routes>
                <Route path="/" element={<LandingRoute />} />
                <Route path="demo" element={<DemoRedirect />} />
                <Route path="demo/*" element={<DemoRedirect />} />
                <Route path="educativa" element={<EducativaLandingPage />} />
                <Route path="deportiva" element={<DeportivaLandingPage />} />
                <Route path="fitness" element={<PublicLandingOrAppRoute publicPage={<FitnessLandingPage />} authenticatedPage={<FitnessComingSoonRoute />} />} />
                <Route path="natatorios" element={<PublicLandingOrAppRoute publicPage={<NatatoriosLandingPage />} authenticatedPage={<NatatoriosIndexRoute />} />} />
                <Route path="funcionalidades" element={<FeaturesCatalogPage />} />
                <Route path="funcionalidades/:slug" element={<FeatureDetailPage />} />
                <Route path="recursos" element={<ResourcesIndexPage />} />
                <Route path="recursos/:slug" element={<ResourceDetailPage />} />
                <Route path="comparar" element={<CompareSolutionsPage />} />
                <Route path="contacto" element={<ContactPage />} />

                <Route path="prueba-gratis" element={<TrialSignupPage />} />
                <Route path="home" element={<RoleRedirect />} />
                <Route path="privacidad" element={<PrivacyPage />} />
                <Route path="terminos" element={<TermsPage />} />

                <Route path="login" element={<RouteSuspense><LoginPage /></RouteSuspense>} />
                <Route path="video-test" element={<VideoTestPage />} />
                <Route path="registro/educativa/:companySlug" element={<RouteSuspense><EducativaPublicRegistrationPage /></RouteSuspense>} />
                <Route path="invitacion/educativa/:companySlug" element={<RouteSuspense><EducativaInvitationAcceptPage /></RouteSuspense>} />
                <Route path="validar-certificado/:code" element={<RouteSuspense><CertificateValidationPage /></RouteSuspense>} />
                <Route element={<RouteSuspense><Outlet /></RouteSuspense>}>
                <Route path="fitness/:companySlug/dashboard" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_memberships"><PermissionedRoute code="fitness-dashboard"><FitnessDashboardPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/permissions" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<PermissionedRoute code="fitness-admin-management"><FitnessPermissionsPage /></PermissionedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/settings" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<PermissionedRoute code="fitness-settings"><FitnessSettingsPage /></PermissionedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/modalities" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_modalities"><PermissionedRoute code="fitness-modalities"><FitnessModalitiesPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/plans" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_modalities"><PermissionedRoute code="fitness-plans"><FitnessPlansPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/members" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_memberships"><PermissionedRoute code="fitness-members"><FitnessMembersPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/members/:memberId" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_memberships"><PermissionedRoute code="fitness-members"><FitnessMemberDetailPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/memberships" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_memberships"><PermissionedRoute code="fitness-memberships"><FitnessMembershipsPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/memberships/new" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_memberships"><PermissionedRoute code="fitness-memberships"><FitnessNewMembershipPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/memberships/:membershipId" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_memberships"><PermissionedRoute code="fitness-memberships"><FitnessMembershipDetailPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/charges" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_memberships"><PermissionedRoute code="fitness-charges"><FitnessChargesPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/families" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_memberships"><PermissionedRoute code="fitness-memberships"><FitnessFamiliesPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/payments" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_memberships"><PermissionedRoute code="fitness-payments"><FitnessPaymentsPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/student" element={<RoleGuard roles={['student']}><FitnessStudentRoute><AppLayout /></FitnessStudentRoute></RoleGuard>}>
                  <Route index element={<FitnessStudentHomePage />} />
                </Route>
                <Route path="fitness/:companySlug/student/memberships" element={<RoleGuard roles={['student']}><FitnessStudentRoute><AppLayout /></FitnessStudentRoute></RoleGuard>}>
                  <Route index element={<FitnessStudentMembershipsPage />} />
                </Route>
                <Route path="fitness/:companySlug/student/schedules" element={<RoleGuard roles={['student']}><FitnessStudentRoute><AppLayout /></FitnessStudentRoute></RoleGuard>}>
                  <Route index element={<FitnessStudentSchedulesPage />} />
                </Route>
                <Route path="fitness/:companySlug/student/attendance" element={<RoleGuard roles={['student']}><FitnessStudentRoute><AppLayout /></FitnessStudentRoute></RoleGuard>}>
                  <Route index element={<FitnessStudentAttendancePage />} />
                </Route>
                <Route path="fitness/:companySlug/student/credential" element={<RoleGuard roles={['student']}><FitnessStudentRoute><AppLayout /></FitnessStudentRoute></RoleGuard>}>
                  <Route index element={<FitnessStudentCredentialPage />} />
                </Route>
                <Route path="fitness/:companySlug/student/documents" element={<RoleGuard roles={['student']}><FitnessStudentRoute><AppLayout /></FitnessStudentRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="documents"><StudentDocumentsPage /></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/student/payments" element={<RoleGuard roles={['student']}><FitnessStudentRoute><AppLayout /></FitnessStudentRoute></RoleGuard>}>
                  <Route index element={<FitnessStudentPaymentsPage />} />
                </Route>
                <Route path="fitness/:companySlug/student/payments/mp-result" element={<RoleGuard roles={['student']}><FitnessStudentRoute><AppLayout /></FitnessStudentRoute></RoleGuard>}>
                  <Route index element={<FitnessStudentMercadoPagoResultPage />} />
                </Route>
                <Route path="fitness/:companySlug/schedules" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_modalities"><PermissionedRoute code="fitness-schedules"><FitnessSchedulesPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/calendar" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_modalities"><PermissionedRoute code="fitness-schedules"><FitnessCalendarPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/waitlist" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_waitlist"><PermissionedRoute code="fitness-waitlist"><FitnessWaitlistPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/capacity-overrides" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_modalities"><PermissionedRoute code="fitness-capacity-override"><FitnessCapacityOverridesPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/attendance" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="fitness_attendance"><PermissionedRoute code="fitness-attendance"><FitnessAttendancePage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/documents" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="documents"><PermissionedRoute code="fitness-documents"><FitnessDocumentsPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="fitness/:companySlug/company" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<PermissionedRoute code="fitness-settings"><CompanyPage /></PermissionedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_dashboard"><PermissionedRoute code="natatorios-dashboard"><NatatoriosDashboardPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/pools" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_facilities"><PermissionedRoute code="natatorios-facilities"><NatatoriosPoolsPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/activities" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_activities"><PermissionedRoute code="natatorios-activities"><NatatoriosActivitiesPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/levels" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_levels"><PermissionedRoute code="natatorios-levels"><NatatoriosLevelsPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/instructors" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_instructors"><PermissionedRoute code="natatorios-instructors"><NatatoriosInstructorsPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/schedules" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_schedules"><PermissionedRoute code="natatorios-schedules"><NatatoriosSchedulesPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/calendar" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_calendar"><PermissionedRoute code="natatorios-calendar"><NatatoriosCalendarPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/attendance" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_attendance"><PermissionAnyRoute codes={['natatorios-attendance', 'natatorios-attendance-view', 'natatorios-attendance-justify']}><NatatoriosAttendancePage /></PermissionAnyRoute></GuardedRoute>} />
                  <Route path="settings" element={<GuardedRoute moduleCode="natatorios_attendance"><PermissionedRoute code="natatorios-attendance-settings"><NatatoriosAttendanceSettingsPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/access" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_attendance"><PermissionAnyRoute codes={['natatorios-access-validate', 'natatorios-access-view']}><NatatoriosAccessPage /></PermissionAnyRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/credentials" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_attendance"><PermissionedRoute code="natatorios-credentials"><NatatoriosCredentialsPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/recoveries" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_makeups"><PermissionAnyRoute codes={['natatorios-recoveries', 'natatorios-recoveries-view']}><NatatoriosRecoveriesPage /></PermissionAnyRoute></GuardedRoute>} />
                </Route>                <Route path="natatorios/:companySlug/members" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_members"><PermissionedRoute code="natatorios-members"><NatatoriosMembersPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/members/:memberId" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_members"><PermissionedRoute code="natatorios-members"><NatatoriosMemberDetailPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/families" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_families"><PermissionedRoute code="natatorios-families"><NatatoriosFamiliesPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/enrollments" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_members"><PermissionedRoute code="natatorios-members"><NatatoriosEnrollmentsPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/plans" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_plans"><PermissionedRoute code="natatorios-plans"><NatatoriosPlansPage /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/contracts" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<PermissionAnyRoute codes={['natatorios-plans', 'natatorios-members']}><NatatoriosContractsPage /></PermissionAnyRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/billing" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_payments"><PermissionAnyRoute codes={['natatorios-charges', 'natatorios-charges-view']}><NatatoriosBillingPage /></PermissionAnyRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/payments" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_payments"><PermissionAnyRoute codes={['natatorios-payments', 'natatorios-payments-view']}><NatatoriosPaymentsPage /></PermissionAnyRoute></GuardedRoute>} />
                </Route>

                <Route path="natatorios/:companySlug/payment-submissions" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_payments"><PermissionAnyRoute codes={['natatorios-payments', 'natatorios-payments-view']}><NatatoriosPaymentSubmissionsPage /></PermissionAnyRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/discounts" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<PermissionedRoute code="natatorios-discounts"><NatatoriosDiscountsPage /></PermissionedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/balances" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<PermissionAnyRoute codes={['natatorios-credits', 'natatorios-payments', 'natatorios-charges', 'natatorios-payments-view', 'natatorios-charges-view']}><NatatoriosBalancesPage /></PermissionAnyRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/debt" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<PermissionedRoute code="natatorios-debt"><NatatoriosDebtPage /></PermissionedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/finance/settings" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<PermissionedRoute code="natatorios-finance-settings"><NatatoriosFinanceSettingsPage /></PermissionedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/assessments" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_assessments"><PermissionAnyRoute codes={['natatorios-assessments-view', 'natatorios-assessments-manage', 'natatorios-assessments-teacher', 'natatorios-level-changes-authorize']}><NatatoriosAssessmentsPage /></PermissionAnyRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/trial-classes" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_trial_classes"><PermissionAnyRoute codes={['natatorios-trial-classes-view', 'natatorios-trial-classes-manage', 'natatorios-trial-classes-teacher']}><NatatoriosTrialClassesPage /></PermissionAnyRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/free-swim" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_free_swim"><PermissionAnyRoute codes={['natatorios-free-swim-view', 'natatorios-free-swim-manage', 'natatorios-free-swim-checkin', 'natatorios-free-swim-policies']}><NatatoriosFreeSwimPage /></PermissionAnyRoute></GuardedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/reports" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="natatorios_reports"><PermissionedRoute code="natatorios-reports"><NatatoriosReportsPage /></PermissionedRoute></GuardedRoute>} />
                </Route>                <Route path="natatorios/:companySlug/audit" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<PermissionedRoute code="natatorios-admin-management"><NatatoriosAuditPage /></PermissionedRoute>} />
                </Route>                <Route path="natatorios/:companySlug/permissions" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<PermissionedRoute code="natatorios-admin-management"><NatatoriosPermissionsPage /></PermissionedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/company" element={<RoleGuard roles={['admin', 'superadmin']}><NatatoriosAdminRoute><AppLayout /></NatatoriosAdminRoute></RoleGuard>}>
                  <Route index element={<PermissionedRoute code="natatorios-settings"><CompanyPage /></PermissionedRoute>} />
                </Route>
                <Route path="natatorios/:companySlug/instructor" element={<RoleGuard roles={['natatoriosinstructor']}><NatatoriosInstructorRoute><AppLayout /></NatatoriosInstructorRoute></RoleGuard>}>
                  <Route index element={<NatatoriosInstructorWorkspacePage />} />
                </Route>
                <Route path="natatorios/:companySlug/student" element={<RoleGuard><NatatoriosStudentRoute><AppLayout /></NatatoriosStudentRoute></RoleGuard>}>
                  <Route index element={<NatatoriosStudentPendingPage />} />
                </Route>
                <Route path="fitness/:companySlug/public-page" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessAdminRoute><AppLayout /></FitnessAdminRoute></RoleGuard>}>
                  <Route index element={<GuardedRoute moduleCode="public_page"><PermissionedRoute code="fitness-settings"><PublicPageAdmin /></PermissionedRoute></GuardedRoute>} />
                </Route>
                <Route path="legal/accept" element={<LegalAcceptPage />} />
                <Route path="e/:publicSlug" element={<PublicEventPage />} />
                <Route path="e/access/:token" element={<PublicEventAccessPage />} />
                <Route path="forgot-password" element={<ForgotPasswordPage />} />
                <Route path="reset-password" element={<ResetPasswordPage />} />
                <Route path="register" element={<RegistrationGate />} />
                <Route path="c/:companySlug" element={<PublicLandingPage />} />
                <Route path="natatorios/:companySlug/clase-de-prueba" element={<NatatoriosPublicTrialPage />} />
                <Route path="tienda/:companySlug" element={<PublicClothingStorePage />} />
                <Route path="tienda/:companySlug/pedido/:publicToken" element={<PublicClothingOrderPage />} />
                <Route path="access/reception/:companySlug" element={<AccessReceptionPage />} />
                <Route path="access/monitor/:companySlug" element={<AccessMonitorPage />} />
                <Route path="app/mercadopago/return" element={<MercadoPagoMobileReturnPage />} />

                <Route path="admin" element={<RoleGuard roles={['admin', 'superadmin']}><CompanyContextGuard><AppLayout /></CompanyContextGuard></RoleGuard>}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="students" element={<StudentsPage />} />
                  <Route path="records" element={<GuardedRoute moduleCode="documents"><RecordsPage /></GuardedRoute>} />
                  <Route path="teachers" element={<TeachersPage />} />
                  <Route path="courses" element={<CoursesPage />} />
                  <Route path="courses/:id" element={<AdminCourseDetailPage />} />
                  <Route path="classes" element={<ClassesPage />} />
                  <Route path="payments" element={<GuardedRoute moduleCode="payments"><PaymentsPage /></GuardedRoute>} />
                  <Route path="siblings" element={<GuardedRoute moduleCode="payments"><SiblingsPage /></GuardedRoute>} />
                  <Route path="pricing" element={<GuardedRoute moduleCode="payments"><PricingPage /></GuardedRoute>} />
                  <Route path="charge-settings" element={<GuardedRoute moduleCode="payments"><ChargeSettingsPage /></GuardedRoute>} />
                  <Route path="access" element={<GuardedRoute moduleCode="access"><AccessSettingsPage /></GuardedRoute>} />
                  <Route path="matches" element={<GuardedRoute moduleCode="matches"><PlaceholderPage title="Partidos" description="Programación de partidos" /></GuardedRoute>} />
                  <Route path="tournaments" element={<GuardedRoute moduleCode="tournaments"><PlaceholderPage title="Torneos" description="Gestión de torneos" /></GuardedRoute>} />
                  <Route path="teams" element={<GuardedRoute moduleCode="tournaments"><PlaceholderPage title="Equipos" description="Formación de equipos" /></GuardedRoute>} />
                  <Route path="clothing" element={<GuardedRoute moduleCode="clothing"><Outlet /></GuardedRoute>}>
                    <Route index element={<ClothingPage />} />
                    <Route path="categories" element={<CategoriesPage />} />
                    <Route path="products" element={<ProductsPage />} />
                    <Route path="stock" element={<StockPage />} />
                    <Route path="orders" element={<OrdersPage />} />
                    <Route path="payment-proofs" element={<PaymentProofsPage />} />
                    <Route path="cancellations" element={<CancellationsPage />} />
                    <Route path="delivery-zones" element={<DeliveryZonesPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>
                  <Route path="announcements" element={<GuardedRoute moduleCode="news"><AnnouncementsPage /></GuardedRoute>} />
                  <Route path="sponsors" element={<GuardedRoute moduleCode="sponsors"><SponsorsPage /></GuardedRoute>} />
                  <Route path="events" element={<GuardedRoute moduleCode="events"><EventsPage /></GuardedRoute>} />
                  <Route path="events/operators" element={<GuardedRoute moduleCode="events"><EventOperatorsPage /></GuardedRoute>} />
                  <Route path="events/:id" element={<GuardedRoute moduleCode="events"><AdminEventManagementPage /></GuardedRoute>} />
                  <Route path="events/:id/check-in" element={<GuardedRoute moduleCode="events"><EventCheckInPage /></GuardedRoute>} />
                  <Route path="events/:id/report" element={<GuardedRoute moduleCode="events"><EventReportPage /></GuardedRoute>} />
                  <Route path="attendance" element={<AttendancePage />} />
                  <Route path="attendance/staff" element={<StaffAttendancePage />} />
                  <Route path="attendance/students" element={<Navigate to="/admin/attendance" replace />} />
                  <Route path="attendance/qr-scan" element={<AdminQrScanPage />} />
                  <Route path="attendance/qr-scan/:classId" element={<AdminQrScanPage />} />
                  <Route path="company" element={<CompanyPage />} />
                  <Route path="public-page" element={<PublicPageAdmin />} />
                  <Route path="billing" element={<AdminBillingPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                </Route>

                <Route path="assistant" element={<RoleGuard roles={['admin', 'student']}><AppLayout /></RoleGuard>}>
                  <Route index element={<AssistantPage />} />
                  <Route path=":conversationId" element={<AssistantPage />} />
                </Route>

                <Route path="student" element={<RoleGuard roles={['student']}><StudentVerticalGate><AppLayout /></StudentVerticalGate></RoleGuard>}>
                  <Route index element={<StudentHome />} />
                  <Route path="courses" element={<StudentCoursesPage />} />
                  <Route path="courses/:id" element={<CourseDetailPage />} />
                  <Route path="payments" element={<GuardedRoute moduleCode="payments"><StudentPaymentsPage /></GuardedRoute>} />
                  <Route path="payments/mercadopago/result" element={<MercadoPagoResultPage />} />
                  <Route path="profile" element={<StudentProfilePage />} />
                  <Route path="access" element={<GuardedRoute moduleCode="access"><StudentAccessCredentialPage /></GuardedRoute>} />
                  <Route path="siblings" element={<GuardedRoute moduleCode="payments"><StudentSiblingsPage /></GuardedRoute>} />
                  <Route path="documents" element={<GuardedRoute moduleCode="documents"><StudentDocumentsPage /></GuardedRoute>} />
                  <Route path="clothing" element={<GuardedRoute moduleCode="clothing"><StudentClothingCatalog /></GuardedRoute>} />
                  <Route path="clothing/orders" element={<GuardedRoute moduleCode="clothing"><StudentClothingOrders /></GuardedRoute>} />
                  <Route path="clothing/order/:id" element={<GuardedRoute moduleCode="clothing"><StudentClothingOrderDetail /></GuardedRoute>} />
                  <Route path="matches" element={<GuardedRoute moduleCode="matches"><PlaceholderPage title="Partidos" /></GuardedRoute>} />
                  <Route path="events" element={<GuardedRoute moduleCode="events"><StudentEventsPage /></GuardedRoute>} />
                  <Route path="events/history" element={<GuardedRoute moduleCode="events"><StudentEventsHistoryPage /></GuardedRoute>} />
                  <Route path="events/:id" element={<GuardedRoute moduleCode="events"><StudentEventDetailPage /></GuardedRoute>} />
                  <Route path="events/payment-result" element={<GuardedRoute moduleCode="events"><StudentEventPaymentResultPage /></GuardedRoute>} />
                </Route>

                <Route path="estudiante" element={<RoleGuard roles={['student']}><FitnessIsolationGate><NatatoriosIsolationGate><AppLayout /></NatatoriosIsolationGate></FitnessIsolationGate></RoleGuard>}>
                  <Route index element={<EstudianteHomePage />} />
                  <Route path="formaciones" element={<EstudianteFormacionesPage />} />
                  <Route path="formaciones/:enrollmentId" element={<EstudianteFormacionDetailPage />} />
                  <Route path="pagos" element={<EstudiantePagosPage />} />
                  <Route path="pagos/mercadopago/result" element={<EstudianteMercadoPagoResultPage />} />
                  <Route path="certificaciones" element={<EstudianteCertificacionesPage />} />
                  <Route path="academico" element={<EstudianteAcademicoPage />} />
                  <Route path="justificaciones" element={<EstudianteJustificacionesPage />} />
                  <Route path="aula" element={<EstudianteAulaPage />} />
                  <Route path="video" element={<EducativaVideoAccessPage portal="estudiante" />} />
                  <Route path="video/:roomId" element={<EducativaVideoRoomPage />} />
                  <Route path="mensajes" element={<MessagesPage />} />
                  <Route path="documentos" element={<GuardedRoute moduleCode="documents"><EstudianteDocumentosPage /></GuardedRoute>} />
                  <Route path="formularios" element={<EstudianteFormulariosPage />} />
                  <Route path="biblioteca" element={<EstudianteLibraryPage />} />
                  <Route path="tareas" element={<EstudianteAssignmentsPage />} />
                  <Route path="calendario" element={<EducativaCalendarPage mode="student" title="Mi calendario" />} />
                  <Route path="trayectoria" element={<EducativaTrajectoryPage mode="student" />} />
                  <Route path="perfil" element={<StudentProfilePage />} />
                  <Route path="acceso" element={<GuardedRoute moduleCode="access"><StudentAccessCredentialPage /></GuardedRoute>} />
                  <Route path="tienda" element={<GuardedRoute moduleCode="clothing"><ClothingSlugBinder><StudentClothingCatalog /></ClothingSlugBinder></GuardedRoute>} />
                  <Route path="tienda/pedidos" element={<GuardedRoute moduleCode="clothing"><ClothingSlugBinder><StudentClothingOrders /></ClothingSlugBinder></GuardedRoute>} />
                  <Route path="tienda/pedido/:id" element={<GuardedRoute moduleCode="clothing"><ClothingSlugBinder><StudentClothingOrderDetail /></ClothingSlugBinder></GuardedRoute>} />
                </Route>

                <Route path="superadmin" element={<RoleGuard roles={['superadmin']}><SuperAdminLayout /></RoleGuard>}>
                  <Route index element={<SuperAdminDashboard />} />
                  <Route path="companies" element={<SuperAdminCompaniesPage />} />
                  <Route path="companies/:companyId/detail" element={<SuperAdminCompanyDetailPage />} />
                  <Route path="admins" element={<SuperAdminAdminsPage />} />
                  <Route path="assistant" element={<SuperAdminAssistantPage />} />
                  <Route path="billing" element={<SuperAdminBillingPage />} />
                  <Route path="billing/invoices" element={<SuperAdminBillingInvoicesPage />} />
                  <Route path="billing/commercial" element={<SuperAdminCommercialBillingPage />} />
                  <Route path="billing/exclusions" element={<SuperAdminBillingExclusionsPage />} />
                  <Route path="billing/settings" element={<SuperAdminBillingSettingsPage />} />
                  <Route path="document-types" element={<SuperAdminDocumentTypesPage />} />
                  <Route path="news" element={<SuperAdminNewsPage />} />
                  <Route path="price-increases" element={<SuperAdminPriceIncreasesPage />} />
                  <Route path="audit" element={<SuperAdminAuditPage />} />
                  <Route path="infrastructure" element={<SuperAdminInfrastructurePage />} />
                  <Route path="storage/documents" element={<SuperAdminStorageDocumentsPage />} />
                  <Route path="monitoring" element={<SuperAdminMonitoringPage />} />
                  <Route path="students" element={<SuperAdminStudentsPage />} />
                  <Route path="groups" element={<SuperAdminGroupsPage />} />
                  <Route path="modules" element={<SuperAdminModulesPage />} />
                </Route>

                <Route path="group-admin/:companySlug" element={<RoleGuard roles={['admin', 'superadmin']}><AppLayout /></RoleGuard>}>
                  <Route index element={<GroupAdminPage />} />
                </Route>

                <Route path="familia/:companySlug" element={<RoleGuard roles={['guardian']}><AppLayout /></RoleGuard>}>
                  <Route index element={<FamiliaHomePage />} />
                  <Route path="alumno/:studentId" element={<FamiliaChildPage />} />
                  <Route path="alumno/:studentId/justificaciones" element={<FamiliaJustificacionesPage />} />
                  <Route path="alumno/:studentId/aula" element={<FamiliaAulaPage />} />
                  <Route path="alumno/:studentId/convivencia" element={<FamiliaConvivenciaPage />} />
                  <Route path="alumno/:studentId/calendario" element={<EducativaCalendarPage mode="family" title="Calendario del alumno" />} />
                  <Route path="alumno/:studentId/trayectoria" element={<EducativaTrajectoryPage mode="family" />} />
                  <Route path="pagos" element={<FamiliaPaymentsPage />} />
                  <Route path="pagos/mercadopago/result" element={<FamiliaMercadoPagoResultPage />} />
                  <Route path="documentos" element={<FamiliaDocumentsPage />} />
                  <Route path="tramites" element={<FamiliaProceduresPage />} />
                  <Route path="autorizaciones" element={<FamiliaAuthorizationsPage />} />
                  <Route path="mensajes" element={<MessagesPage />} />
                </Route>

                <Route path="educativa/:companySlug" element={<RoleGuard roles={['admin', 'superadmin']}><FitnessIsolationGate><NatatoriosIsolationGate><AppLayout /></NatatoriosIsolationGate></FitnessIsolationGate></RoleGuard>}>
                  <Route index element={<PermissionedRoute code="dashboard"><EducativaDashboardPage /></PermissionedRoute>} />
                  <Route path="commissions" element={<PermissionedRoute code="commissions"><EducativaCommissionsPage /></PermissionedRoute>} />
                  <Route path="commissions/:commissionId/academico" element={<PermissionAnyRoute codes={['commissions', 'teachers']}><EducativaCommissionAcademicPage /></PermissionAnyRoute>} />
                  <Route path="familias" element={<PermissionAnyRoute codes={['students', 'records']}><EducativaFamiliesPage /></PermissionAnyRoute>} />
                  <Route path="invitaciones" element={<PermissionAnyRoute codes={['students', 'admin-management']}><EducativaInvitationsPage /></PermissionAnyRoute>} />
                  <Route path="commissions/:commissionId/classes" element={<PermissionedRoute code="commissions"><EducativaCommissionClassesPage /></PermissionedRoute>} />
                  <Route path="commissions/:commissionId/enrollments" element={<PermissionedRoute code="commissions"><EducativaEnrollmentsPage /></PermissionedRoute>} />
                  <Route path="commissions/:commissionId/enrollments/:enrollmentId" element={<PermissionedRoute code="commissions"><EducativaEnrollmentDetailPage /></PermissionedRoute>} />
                  <Route path="formaciones" element={<PermissionedRoute code="trainings"><EducativaFormacionesPage /></PermissionedRoute>} />
                  <Route path="academic" element={<PermissionAnyRoute codes={['institution-settings', 'commissions', 'teachers']}><EducativaAcademicPage /></PermissionAnyRoute>} />
                  <Route path="academic/exceptions" element={<PermissionAnyRoute codes={['students', 'institution-settings', 'commissions']}><EducativaAcademicExceptionsPage /></PermissionAnyRoute>} />
                  <Route path="asistencias" element={<PermissionedRoute code="attendance"><EducativaAsistenciasPage /></PermissionedRoute>} />
                  <Route path="alumnos" element={<PermissionedRoute code="students"><AlumnosPage /></PermissionedRoute>} />
                  <Route path="alumnos/:studentId/expediente" element={<PermissionAnyRoute codes={['students', 'records']}><EducativaExpedientePage /></PermissionAnyRoute>} />
                  <Route path="records" element={<PermissionedRoute code="records"><RecordsPage /></PermissionedRoute>} />
                  <Route path="docentes" element={<PermissionedRoute code="teachers"><DocentesPage /></PermissionedRoute>} />
                  <Route path="classes" element={<PermissionedRoute code="commissions"><EducativaClasesPage /></PermissionedRoute>} />
                  <Route path="config-pagos" element={<PermissionedRoute code="institution-settings"><ConfigPagosPage /></PermissionedRoute>} />
                  <Route path="config-cuotas" element={<PermissionedRoute code="institution-settings"><ConfigCuotasPage /></PermissionedRoute>} />
                  <Route path="config-finanzas" element={<PermissionedRoute code="institution-settings"><ConfigFinanzasPage /></PermissionedRoute>} />
                  <Route path="config-video" element={<PermissionedRoute code="institution-settings"><ConfigVideoPage /></PermissionedRoute>} />
                  <Route path="video/:roomId" element={<PermissionedRoute code="commissions"><EducativaVideoRoomPage /></PermissionedRoute>} />
                  <Route path="videollamadas" element={<PermissionedRoute code="commissions"><VideollamadasPage /></PermissionedRoute>} />
                  <Route path="access" element={<GuardedRoute moduleCode="access"><PermissionedRoute code="institution-settings"><AccessSettingsPage /></PermissionedRoute></GuardedRoute>} />
                  <Route path="graduados" element={<PermissionedRoute code="graduates"><GraduadosPage /></PermissionedRoute>} />
                  <Route path="boletines" element={<PermissionAnyRoute codes={['commissions', 'teachers', 'institution-settings']}><EducativaBoletinesPage /></PermissionAnyRoute>} />
                  <Route path="promociones-academicas" element={<PermissionAnyRoute codes={['commissions', 'students', 'institution-settings']}><EducativaPromocionesAcademicasPage /></PermissionAnyRoute>} />
                  <Route path="reinscripciones" element={<PermissionAnyRoute codes={['commissions', 'students', 'institution-settings']}><EducativaReinscripcionesPage /></PermissionAnyRoute>} />
                  <Route path="comprobantes" element={<PermissionAnyRoute codes={['cuotas', 'institution-settings']}><EducativaComprobantesPage /></PermissionAnyRoute>} />
                  <Route path="recordatorios" element={<PermissionAnyRoute codes={['cuotas', 'institution-settings']}><EducativaRecordatoriosPage /></PermissionAnyRoute>} />
                  <Route path="justificaciones" element={<PermissionAnyRoute codes={['attendance', 'students']}><EducativaJustificacionesPage /></PermissionAnyRoute>} />
                  <Route path="aula" element={<PermissionAnyRoute codes={['commissions', 'teachers', 'institution-settings']}><EducativaAulaPage /></PermissionAnyRoute>} />
                  <Route path="convivencia" element={<PermissionAnyRoute codes={['coexistence', 'students', 'institution-settings']}><EducativaConvivenciaPage /></PermissionAnyRoute>} />
                  <Route path="requisitos-documentales" element={<PermissionAnyRoute codes={['students', 'institution-settings', 'records']}><EducativaRequisitosPage /></PermissionAnyRoute>} />
                  <Route path="formularios" element={<PermissionedRoute code="institution-settings"><EducativaFormsPage /></PermissionedRoute>} />
                  <Route path="promociones" element={<PermissionedRoute code="promotions"><PromocionesPage /></PermissionedRoute>} />
                  <Route path="certificaciones" element={<PermissionedRoute code="certifications"><EducativaCertificacionesPage /></PermissionedRoute>} />
                  <Route path="pagos" element={<PermissionedRoute code="cuotas"><PagosPage /></PermissionedRoute>} />
                  <Route path="finanzas" element={<PermissionedRoute code="cuotas"><EducativaFinancePage /></PermissionedRoute>} />
                  <Route path="comunicaciones" element={<PermissionAnyRoute codes={['news', 'admin-management', 'institution-settings']}><EducativaCommunicationsPage /></PermissionAnyRoute>} />
                  <Route path="gestion" element={<PermissionAnyRoute codes={['records', 'certifications', 'institution-settings', 'students']}><EducativaManagementPage /></PermissionAnyRoute>} />
                  <Route path="biblioteca" element={<PermissionAnyRoute codes={['commissions', 'institution-settings', 'teachers', 'students']}><EducativaLibraryPage /></PermissionAnyRoute>} />
                  <Route path="tareas" element={<PermissionAnyRoute codes={['commissions', 'institution-settings', 'teachers']}><EducativaAssignmentsPage /></PermissionAnyRoute>} />
                  <Route path="eventos" element={<PermissionAnyRoute codes={['news', 'institution-settings', 'admin-management']}><EducativaEventsAdminPage /></PermissionAnyRoute>} />
                  <Route path="calendario" element={<EducativaCalendarPage mode="admin" title="Calendario institucional" />} />
                  <Route path="alumnos/:studentId/trayectoria" element={<PermissionAnyRoute codes={['students', 'records']}><EducativaTrajectoryPage mode="admin" /></PermissionAnyRoute>} />
                  <Route path="mensajes" element={<PermissionAnyRoute codes={['news', 'admin-management', 'institution-settings', 'teachers', 'students']}><MessagesPage /></PermissionAnyRoute>} />
                  <Route path="permissions" element={<PermissionedRoute code="admin-management"><EducativaPermissionsPage /></PermissionedRoute>} />
                  <Route path="sites" element={<PermissionedRoute code="institution-settings"><EducativaSitesPage /></PermissionedRoute>} />
                  <Route path="staff" element={<PermissionAnyRoute codes={['teachers', 'admin-management']}><EducativaStaffPage /></PermissionAnyRoute>} />
                  <Route path="institution-settings" element={<PermissionedRoute code="institution-settings"><EducativaInstitutionSettingsPage /></PermissionedRoute>} />
                  <Route path="audit" element={<PermissionedRoute code="admin-management"><EducativaAuditPage /></PermissionedRoute>} />
                  <Route path="company" element={<PermissionedRoute code="institution-settings"><CompanyPage /></PermissionedRoute>} />
                  <Route path="public-page" element={<PermissionedRoute code="institution-settings"><PublicPageAdmin /></PermissionedRoute>} />
                  <Route path="billing" element={<PermissionedRoute code="billing"><AdminBillingPage /></PermissionedRoute>} />
                  <Route path="announcements" element={<PermissionedRoute code="news"><AnnouncementsPage /></PermissionedRoute>} />
                  <Route path="clothing" element={<GuardedRoute moduleCode="clothing"><ClothingSlugBinder><Outlet /></ClothingSlugBinder></GuardedRoute>}>
                    <Route index element={<ClothingPage />} />
                    <Route path="categories" element={<CategoriesPage />} />
                    <Route path="products" element={<ProductsPage />} />
                    <Route path="stock" element={<StockPage />} />
                    <Route path="orders" element={<OrdersPage />} />
                    <Route path="payment-proofs" element={<PaymentProofsPage />} />
                    <Route path="cancellations" element={<CancellationsPage />} />
                    <Route path="delivery-zones" element={<DeliveryZonesPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>
                  <Route path="profile" element={<ProfilePage />} />
                </Route>

                <Route path="docente" element={<RoleGuard roles={['docente', 'teacher']}><AppLayout /></RoleGuard>}>
                  <Route index element={<DocentePortalPage />} />
                  <Route path="comisiones" element={<DocentePortalPage />} />
                  <Route path="horarios" element={<DocentePortalPage />} />
                  <Route path="planificacion" element={<DocentePortalPage />} />
                  <Route path="notas" element={<DocentePortalPage />} />
                  <Route path="examenes" element={<DocentePortalPage />} />
                  <Route path="disponibilidad" element={<DocentePortalPage />} />
                  <Route path="asistencia" element={<DocenteMisClasesPage />} />
                  <Route path="mensajes" element={<MessagesPage />} />
                  <Route path="biblioteca" element={<EducativaLibraryPage />} />
                  <Route path="video" element={<EducativaVideoAccessPage portal="docente" />} />
                  <Route path="video/:roomId" element={<EducativaVideoRoomPage />} />
                  <Route path="tareas" element={<EducativaAssignmentsPage />} />
                  <Route path="calendario" element={<EducativaCalendarPage mode="teacher" title="Mi calendario docente" />} />
                </Route>

                <Route path="event-operator" element={<RoleGuard roles={['eventoperator']}><OperatorLayout /></RoleGuard>}>
                  <Route index element={<OperatorEventsPage />} />
                  <Route path="events/:eventId/check-in" element={<GuardedRoute moduleCode="events"><EventCheckInPage backPath="/event-operator" /></GuardedRoute>} />
                  <Route path="profile" element={<OperatorProfilePage />} />
                </Route>

                <Route path="teacher" element={<RoleGuard roles={['teacher']}><AppLayout /></RoleGuard>}>
                  <Route index element={<TeacherHomePage />} />
                  <Route path="courses" element={<TeacherCoursesPage />} />
                  <Route path="courses/:id" element={<TeacherCourseDetailPage />} />
                  <Route path="attendance" element={<TeacherAttendancePage />} />
                  <Route path="attendance/qr-scan" element={<TeacherQrScanPage />} />
                  <Route path="attendance/qr-scan/:classId" element={<TeacherQrScanPage />} />
                  <Route path="profile" element={<TeacherProfilePage />} />
                </Route>

                <Route path="delegate" element={<RoleGuard roles={['delegate']}><AppLayout /></RoleGuard>}>
                  <Route index element={<DelegateHomePage />} />
                  <Route path="students" element={<DelegateStudentsPage />} />
                  <Route path="students/:id" element={<DelegateStudentDetailPage />} />
                  <Route path="documents" element={<DelegateDocumentsPage />} />
                  <Route path="payments" element={<DelegatePaymentsPage />} />
                  <Route path="attendance" element={<DelegateAttendancePage />} />
                  <Route path="profile" element={<PlaceholderPage title="Mi perfil" description="Próximamente: perfil del delegado" />} />
                </Route>

                <Route path="src/pages/student/home/index.html" element={<Navigate to="/student" replace />} />
                <Route path="src/pages/student/profile/index.html" element={<Navigate to="/student/siblings" replace />} />
                <Route path="src/pages/student/payments/index.html" element={<Navigate to="/student/payments" replace />} />
                <Route path="src/pages/student/documents/index.html" element={<Navigate to="/student/documents" replace />} />
                <Route path="src/pages/student/files/index.html" element={<Navigate to="/student/documents" replace />} />
                <Route path="src/pages/admin/payments/index.html" element={<Navigate to="/admin/payments" replace />} />
                <Route path="src/pages/admin/student-files/index.html" element={<Navigate to="/admin/records" replace />} />
                <Route path="src/pages/admin/students/sibling-links/index.html" element={<Navigate to="/admin/siblings" replace />} />
                </Route>
                <Route path="*" element={<NotFoundRoute />} />
              </Routes>
          </>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
