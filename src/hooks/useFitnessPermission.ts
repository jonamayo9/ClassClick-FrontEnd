/** Permisos funcionales de la vertical Fitness. Mismo set que el backend. */
export const FITNESS_PERMISSIONS: { code: string; label: string; description: string }[] = [
  { code: 'fitness-dashboard', label: 'Dashboard', description: 'Permite visualizar el dashboard general de la institución Fitness.' },
  { code: 'fitness-members', label: 'Socios', description: 'Permite consultar, crear y editar socios de la institución.' },
  { code: 'fitness-modalities', label: 'Modalidades', description: 'Permite gestionar las modalidades ofrecidas por la institución.' },
  { code: 'fitness-plans', label: 'Planes', description: 'Permite gestionar los planes y precios de cada modalidad.' },
  { code: 'fitness-schedules', label: 'Horarios', description: 'Permite configurar horarios, turnos y cupos.' },
  { code: 'fitness-memberships', label: 'Membresías', description: 'Permite contratar, suspender, reactivar y dar de baja membresías.' },
  { code: 'fitness-membership-changes', label: 'Cambios y unificaciones', description: 'Permite cambiar planes y unificar membresías.' },
  { code: 'fitness-charges', label: 'Cuotas', description: 'Permite consultar, generar y ajustar cuotas.' },
  { code: 'fitness-payments', label: 'Pagos', description: 'Permite registrar y revisar pagos de membresías.' },
  { code: 'fitness-attendance', label: 'Asistencias', description: 'Permite consultar, registrar y corregir asistencias.' },
  { code: 'fitness-waitlist', label: 'Lista de espera', description: 'Permite gestionar la lista de espera de horarios.' },
  { code: 'fitness-capacity-override', label: 'Autorizar sobrecupos', description: 'Permite autorizar asignaciones por encima del cupo del horario.' },
  { code: 'fitness-credits', label: 'Saldos a favor', description: 'Permite administrar saldos a favor y sus movimientos.' },
  { code: 'fitness-refunds', label: 'Reembolsos', description: 'Permite autorizar y registrar reembolsos.' },
  { code: 'fitness-settings', label: 'Configuración', description: 'Permite administrar la configuración de la institución Fitness.' },
  { code: 'fitness-admin-management', label: 'Gestión de administradores', description: 'Permite administrar usuarios y permisos de la institución.' },
  { code: 'fitness-documents', label: 'Documentos', description: 'Permite gestionar documentación de socios y requisitos.' },
  { code: 'fitness-access', label: 'Accesos y credenciales', description: 'Permite administrar accesos, credenciales y dispositivos.' },
  { code: 'fitness-reports', label: 'Reportes', description: 'Permite consultar y exportar reportes de Fitness.' },
]

export const FITNESS_PERMISSION_LABELS: Record<string, string> = Object.fromEntries(
  FITNESS_PERMISSIONS.map((permission) => [permission.code, permission.label]),
)
