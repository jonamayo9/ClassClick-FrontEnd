/* Admin demo: sidebar, list engine, module registry and row actions. */

import { esc, ico, money, num, fmtDate, todayISO, toast, openModal, closeModal, statusBadge, donut, bars, monthGrid, monthName, monthShort, parseISO, iso, initials, downloadCSV, byId, sum } from './core.js';
import { DEMO_TODAY } from './seed.js';
import { VIEWS } from './admin-views.js';

const C = (label, get, opts = {}) => ({ label, get, ...opts });

const personName = (s, id) => byId(s.people, id)?.name || '—';
const activityName = (s, id) => byId(s.activities || s.courses || s.commissions || [], id)?.name || byId(s.activities, id)?.name || '—';
const planName = (s, id) => byId(s.plans || [], id)?.name || '—';
const staffName = (s, id) => byId(s.staff, id)?.name || '—';
const familyName = (s, id) => byId(s.families, id)?.name || '—';
const countFamily = (s, id) => (byId(s.families, id)?.memberIds || []).length;

/* ---------------- Navigation ---------------- */
const NAV = {
  natatorios: [
    { group: '', items: [['inicio', 'Inicio', 'home']] },
    {
      group: 'Gestión',
      items: [
        ['socios', 'Socios', 'users'],
        ['familias', 'Grupos familiares', 'family'],
        ['inscripciones', 'Inscripciones', 'list'],
      ],
    },
    {
      group: 'Operación',
      items: [
        ['piletas', 'Piletas y espacios', 'waves'],
        ['actividades', 'Actividades', 'swim'],
        ['niveles', 'Niveles', 'award'],
        ['profesores', 'Profesores', 'user'],
        ['horarios', 'Horarios', 'clock'],
        ['calendario', 'Calendario', 'calendar'],
        ['asistencias', 'Asistencias', 'check'],
        ['config-asistencia', 'Config. de asistencia', 'settings'],
        ['acceso', 'Control de acceso', 'lock'],
        ['credenciales', 'Métodos de asistencia', 'qr'],
        ['recuperaciones', 'Recuperaciones', 'refresh'],
        ['evaluaciones', 'Evaluaciones', 'award'],
        ['pruebas', 'Clases de prueba', 'sparkles'],
        ['natacion-libre', 'Natación libre', 'waves'],
        ['evolucion', 'Evolución de niveles', 'chart'],
      ],
    },
    {
      group: 'Administración financiera',
      items: [
        ['planes', 'Planes', 'card'],
        ['contratos', 'Planes contratados', 'doc'],
        ['cuotas', 'Cuotas', 'receipt'],
        ['pagos', 'Pagos', 'money'],
        ['comprobantes', 'Comprobantes', 'doc'],
        ['descuentos', 'Descuentos', 'filter'],
        ['saldos', 'Saldos a favor', 'card'],
        ['deuda', 'Deuda', 'alert'],
        ['finanzas', 'Configuración financiera', 'settings'],
      ],
    },
    { group: 'Análisis', items: [['reportes', 'Reportes', 'chart'], ['auditoria', 'Auditoría', 'shield']] },
    { group: 'Institución', items: [['permisos', 'Roles y permisos', 'key'], ['empresa', 'Mi empresa', 'settings']] },
  ],
  deportiva: [
    { group: '', items: [['inicio', 'Inicio', 'home']] },
    {
      group: 'Gestión',
      items: [
        ['alumnos', 'Alumnos', 'users'],
        ['legajos', 'Legajos', 'doc'],
        ['personal', 'Profesores y delegados', 'user'],
        ['cursos', 'Cursos', 'dumbbell'],
        ['clases', 'Clases', 'calendar'],
        ['hermanos', 'Hermanos', 'family'],
      ],
    },
    {
      group: 'Operación',
      items: [
        ['asistencias', 'Asistencia', 'check'],
        ['asistencia-personal', 'Asistencia del personal', 'user'],
        ['eventos', 'Eventos', 'calendar'],
        ['novedades', 'Novedades', 'bell'],
        ['indumentaria', 'Indumentaria', 'shirt'],
        ['sponsors', 'Sponsors', 'award'],
        ['pagina-publica', 'Página pública', 'grid'],
      ],
    },
    {
      group: 'Finanzas',
      items: [
        ['pagos', 'Pagos y cuotas', 'money'],
        ['config-pagos', 'Configuración de pagos', 'settings'],
        ['config-cuotas', 'Configuración de cuotas', 'receipt'],
      ],
    },
    {
      group: 'Administración',
      items: [
        ['acceso', 'ClassClick Access', 'lock'],
        ['empresa', 'Mi empresa', 'settings'],
        ['facturacion', 'Plan y facturación', 'card'],
        ['perfil', 'Mi perfil', 'user'],
      ],
    },
  ],
  educativa: [
    { group: '', items: [['inicio', 'Resumen ejecutivo', 'home']] },
    {
      group: 'Académico',
      items: [
        ['alumnos', 'Alumnos', 'users'],
        ['familias', 'Familias', 'family'],
        ['legajos', 'Legajos', 'doc'],
        ['formaciones', 'Formaciones', 'grad'],
        ['comisiones', 'Comisiones', 'users'],
        ['academico', 'Gestión académica', 'book'],
        ['calendario', 'Calendario', 'calendar'],
        ['asistencias', 'Asistencias', 'check'],
        ['docentes', 'Docentes', 'user'],
        ['clases', 'Clases', 'clock'],
        ['graduados', 'Graduados', 'award'],
        ['certificaciones', 'Certificaciones', 'doc'],
        ['biblioteca', 'Biblioteca', 'book'],
        ['tareas', 'Tareas y entregas', 'list'],
        ['promociones', 'Promociones', 'award'],
        ['excepciones', 'Excepciones académicas', 'alert'],
      ],
    },
    {
      group: 'Finanzas',
      items: [
        ['pagos', 'Pagos y cuotas', 'money'],
        ['finanzas', 'Finanzas integrales', 'chart'],
        ['config-pagos', 'Configuración de pagos', 'settings'],
        ['config-cuotas', 'Configuración de cuotas', 'receipt'],
      ],
    },
    {
      group: 'Comunicación',
      items: [
        ['comunicaciones', 'Comunicaciones', 'bell'],
        ['mensajes', 'Mensajes', 'mail'],
        ['tramites', 'Trámites y certificados', 'list'],
        ['novedades', 'Novedades', 'sparkles'],
      ],
    },
    {
      group: 'Institución',
      items: [
        ['sedes', 'Sedes', 'map'],
        ['personal', 'Personal', 'user'],
        ['acceso', 'ClassClick Access', 'lock'],
        ['permisos', 'Roles y permisos', 'key'],
        ['auditoria', 'Auditoría', 'shield'],
        ['empresa', 'Mi empresa', 'settings'],
      ],
    },
  ],
  fitness: [
    { group: '', items: [['inicio', 'Dashboard', 'home']] },
    {
      group: 'Gestión',
      items: [
        ['socios', 'Socios', 'users'],
        ['membresias', 'Membresías', 'card'],
        ['documentacion', 'Documentación', 'doc'],
        ['familias', 'Familias', 'family'],
      ],
    },
    {
      group: 'Actividades',
      items: [
        ['modalidades', 'Modalidades', 'dumbbell'],
        ['planes', 'Planes', 'card'],
        ['horarios', 'Clases y horarios', 'clock'],
        ['calendario', 'Calendario', 'calendar'],
        ['asistencias', 'Asistencia', 'check'],
        ['lista-espera', 'Lista de espera', 'list'],
        ['sobrecupos', 'Sobrecupos', 'plus'],
      ],
    },
    {
      group: 'Finanzas',
      items: [
        ['cuotas', 'Cuotas', 'receipt'],
        ['pagos', 'Pagos', 'money'],
      ],
    },
    {
      group: 'Administración',
      items: [
        ['configuracion', 'Configuración', 'settings'],
        ['permisos', 'Roles y permisos', 'key'],
        ['empresa', 'Mi empresa', 'settings'],
        ['pagina-publica', 'Página pública', 'grid'],
      ],
    },
  ],
};

/* ---------------- Module registry ---------------- */
const L = (title, subtitle, cfg) => ({ kind: 'list', title, subtitle, ...cfg });
const V = (title, subtitle, view) => ({ kind: 'view', title, subtitle, view });

const MODULES = {
  natatorios: {
    inicio: V('Inicio', 'Panel administrativo de ClassClick Natatorios.', 'dashboard'),
    socios: L('Socios', 'Personas inscriptas en la institución.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.dni)}</span>`, { html: true }),
        C('Contacto', (r) => `${esc(r.email)}<span class="sub">${esc(r.phone)}</span>`, { html: true }),
        C('Actividades', (r, s) => r.activityIds.map((a) => esc(activityName(s, a))).join(', ') || '—'),
        C('Plan', (r, s) => esc(planName(s, r.planId)), { html: true }),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
        C('Alta', (r) => fmtDate(r.joined)),
      ],
      search: (r) => `${r.name} ${r.dni} ${r.email} ${r.phone}`,
      filters: [{ key: 'status', label: 'Estado', options: ['Activo', 'Inactivo', 'Suspendido'] }],
      actions: (r) => `<button class="btn btn--sm" data-act="person" data-id="${r.id}">Ver</button><button class="btn btn--sm" data-act="edit-person" data-id="${r.id}">Editar</button>`,
      primary: { label: 'Nuevo socio', act: 'new-person' },
      count: (s) => `${num(s.people.length)} socios`,
    }),
    familias: L('Grupos familiares', 'Vínculos y descuentos por grupo.', {
      columns: [
        C('Grupo', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Integrantes', (r, s) => r.memberIds.map((id) => esc(personName(s, id))).join(', ')),
        C('Descuento', (r) => `${r.discount}%`),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
        C('Creado', (r) => fmtDate(r.created)),
      ],
      search: (r, s) => `${r.name} ${r.memberIds.map((id) => personName(s, id)).join(' ')}`,
      actions: (r) => `<button class="btn btn--sm" data-act="detail-family" data-id="${r.id}">Ver integrantes</button>`,
      count: (s) => `${num(s.families.length)} grupos`,
    }),
    inscripciones: L('Inscripciones', 'Actividades y niveles por socio.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Actividad', (r, s) => esc(byId(s.activities, r.activityId)?.name || '—')),
        C('Nivel', (r, s) => esc(byId(s.levels, byId(s.activities, r.activityId)?.levelId)?.name || '—')),
        C('Inicio', (r) => fmtDate(r.start)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      search: (r, s) => `${personName(s, r.personId)} ${byId(s.activities, r.activityId)?.name || ''}`,
      rows: (s) =>
        s.people.flatMap((p) =>
          p.activityIds.map((a) => ({ id: `${p.id}-${a}`, personId: p.id, activityId: a, start: p.joined, status: p.status === 'Activo' ? 'Activa' : 'Inactiva' })),
        ),
      actions: (r) => `<button class="btn btn--sm" data-act="person" data-id="${r.personId}">Ver socio</button>`,
      count: (s) => `${num(s.people.reduce((a, p) => a + p.activityIds.length, 0))} inscripciones`,
    }),
    piletas: L('Piletas y espacios', 'Capacidad física y disponibilidad.', {
      columns: [
        C('Pileta', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Tipo', (r) => esc(r.type)),
        C('Dimensiones', (r) => esc(r.dimensions)),
        C('Capacidad', (r) => `${r.capacity} personas`),
        C('Espacios', (r) => esc(r.spaces)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      search: (r) => `${r.name} ${r.type}`,
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="pools" data-id="${r.id}">${r.status === 'Activa' ? 'Poner en mantenimiento' : 'Activar'}</button>`,
      primary: { label: 'Nueva pileta', act: 'new-pool' },
    }),
    actividades: L('Actividades', 'Oferta académica y deportiva del natatorio.', {
      columns: [
        C('Actividad', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Nivel', (r, s) => esc(byId(s.levels, r.levelId)?.name || '—')),
        C('Profesor', (r, s) => esc(staffName(s, r.teacherId))),
        C('Días', (r) => r.days.map((d) => ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][d - 1]).join(' · ')),
        C('Horario', (r) => esc(r.time)),
        C('Cupo', (r, s) => `${s.people.filter((p) => p.activityIds.includes(r.id) && p.status === 'Activo').length}/${r.capacity}`),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      search: (r) => `${r.name} ${staffName({ staff: [] }, r.teacherId)}`,
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="activities" data-id="${r.id}">${r.status === 'Activa' ? 'Desactivar' : 'Activar'}</button>`,
      primary: { label: 'Nueva actividad', act: 'new-activity' },
    }),
    niveles: L('Niveles', 'Progresión pedagógica de la escuela.', {
      columns: [
        C('Orden', (r) => String(r.order).padStart(2, '0')),
        C('Nivel', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Descripción', (r) => esc(r.description)),
        C('Socios', (r, s) => num(s.people.filter((p) => p.activityIds.some((a) => byId(s.activities, a)?.levelId === r.id)).length)),
      ],
      search: (r) => r.name,
      actions: (r) => `<button class="btn btn--sm" data-act="noop" data-msg="El orden de niveles se edita desde la configuración de la actividad.">Editar</button>`,
    }),
    profesores: L('Profesores', 'Equipo docente del natatorio.', {
      columns: [
        C('Profesor', (r) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.credential)}</span>`, { html: true }),
        C('Email', (r) => esc(r.email)),
        C('Teléfono', (r) => esc(r.phone)),
        C('Actividades', (r, s) => s.activities.filter((a) => a.teacherId === r.id).map((a) => esc(a.name)).join(', ') || '—'),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      search: (r) => `${r.name} ${r.email}`,
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="staff" data-id="${r.id}">${r.status === 'Activo' ? 'Desactivar' : 'Activar'}</button>`,
      primary: { label: 'Nuevo profesor', act: 'new-staff' },
    }),
    horarios: L('Horarios', 'Grilla semanal y control de superposiciones.', {
      columns: [
        C('Actividad', (r, s) => `<span class="name">${esc(byId(s.activities, r.activityId)?.name || '—')}</span>`, { html: true }),
        C('Día', (r) => ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][r.day - 1]),
        C('Horario', (r) => `${esc(r.start)} – ${esc(r.end)}`),
        C('Nivel', (r, s) => esc(byId(s.levels, r.levelId)?.name || '—')),
        C('Profesor', (r, s) => esc(staffName(s, r.teacherId))),
        C('Pileta', (r, s) => esc(byId(s.pools, r.poolId)?.name || '—')),
        C('Cupo', (r) => `${r.enrolled}/${r.capacity}`),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.schedule,
      search: (r, s) => `${byId(s.activities, r.activityId)?.name || ''} ${staffName(s, r.teacherId)}`,
      filters: [{ key: 'day', label: 'Día', options: ['1', '2', '3', '4', '5', '6'] }],
      onFilter: (row, filters) => !filters.day || String(row.day) === filters.day,
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="schedule" data-id="${r.id}">${r.status === 'Activo' ? 'Desactivar' : 'Activar'}</button>`,
      primary: { label: 'Nuevo horario', act: 'new-schedule' },
    }),
    calendario: V('Calendario', 'Vista mensual de clases, excepciones y ausencias.', 'calendar'),
    asistencias: V('Asistencias', 'Pase de lista por actividad y fecha.', 'attendance'),
    'config-asistencia': V('Configuración de asistencia', 'Reglas del pase de lista y tolerancias.', 'settings'),
    acceso: V('Control de acceso', 'Ingresos, rechazos y dispositivos.', 'access'),
    credenciales: L('Métodos de asistencia', 'Credenciales y métodos emitidos.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Método', (r) => esc(r.method)),
        C('Credencial', (r) => esc(r.credential)),
        C('Emitida', (r) => fmtDate(r.issued)),
        C('Último uso', (r) => fmtDate(r.lastUse)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) =>
        s.people.slice(0, 18).map((p, i) => ({
          id: p.id,
          personId: p.id,
          method: i % 3 === 0 ? 'Credencial física' : 'QR en la app',
          credential: `CRD-${4100 + i}`,
          issued: iso(parseISO(p.joined)),
          lastUse: iso(parseISO(DEMO_TODAY)),
          status: i % 7 === 0 ? 'Suspendida' : 'Activa',
        })),
      search: (r, s) => personName(s, r.personId),
      actions: (r) => `<button class="btn btn--sm" data-act="revoke" data-id="${r.personId}">Revocar</button>`,
      count: (s) => `${s.people.length * 0 + 18} credenciales`,
    }),
    recuperaciones: L('Recuperaciones', 'Clases recuperadas y solicitudes pendientes.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Actividad', (r, s) => esc(activityName(s, r.activityId))),
        C('Clase original', (r) => fmtDate(r.originalDate)),
        C('Recupera', (r) => fmtDate(r.date)),
        C('Motivo', (r) => esc(r.motive)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.recoveries,
      search: (r, s) => personName(s, r.personId),
      actionLabel: 'Aprobar',
      actions: (r) =>
        r.status === 'Pendiente'
          ? `<button class="btn btn--sm btn--soft" data-act="approve" data-collection="recoveries" data-id="${r.id}">Aprobar</button>`
          : `<button class="btn btn--sm" data-act="detail-recovery" data-id="${r.id}">Ver</button>`,
      primary: { label: 'Nueva recuperación', act: 'new-recovery' },
    }),
    evaluaciones: V('Evaluaciones', 'Niveles, aprobaciones y evolución.', 'assessments'),
    pruebas: L('Clases de prueba', 'Interesados y conversión a socio.', {
      columns: [
        C('Interesado', (r) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.phone)}</span>`, { html: true }),
        C('Actividad', (r, s) => esc(activityName(s, r.activityId))),
        C('Fecha', (r) => `${fmtDate(r.date)} · ${esc(r.time)}`),
        C('Pago', (r) => statusBadge(r.paid ? 'Pagado' : 'Pendiente'), { html: true }),
        C('Origen', (r) => esc(r.source)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.trials,
      search: (r) => `${r.name} ${r.phone}`,
      actions: (r) =>
        r.status === 'Pendiente'
          ? `<button class="btn btn--sm btn--soft" data-act="approve" data-collection="trials" data-id="${r.id}">Confirmar</button><button class="btn btn--sm" data-act="reject" data-collection="trials" data-id="${r.id}">Cancelar</button>`
          : `<button class="btn btn--sm" data-act="convert-trial" data-id="${r.id}">Convertir en socio</button>`,
      primary: { label: 'Nueva clase de prueba', act: 'new-trial' },
    }),
    'natacion-libre': V('Natación libre', 'Disponibilidad por franja y reservas.', 'freeSwim'),
    evolucion: V('Evolución de niveles', 'Progreso de socios por nivel.', 'evolution'),
    planes: L('Planes', 'Abonos y precios vigentes.', {
      columns: [
        C('Plan', (r) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.description)}</span>`, { html: true }),
        C('Precio', (r) => money(r.price)),
        C('Período', (r) => esc(r.period)),
        C('Actividades', (r) => `${r.activityCount} por semana`),
        C('Contratos', (r, s) => num(s.contracts.filter((c) => c.planId === r.id).length)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      search: (r) => r.name,
      actions: (r) => `<button class="btn btn--sm" data-act="edit-price" data-collection="plans" data-id="${r.id}">Cambiar precio</button>`,
      primary: { label: 'Nuevo plan', act: 'new-plan' },
    }),
    contratos: L('Planes contratados', 'Vigencia y cobertura por socio.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Plan', (r, s) => esc(planName(s, r.planId))),
        C('Actividades', (r, s) => r.activityIds.map((a) => esc(activityName(s, a))).join(', ')),
        C('Inicio', (r) => fmtDate(r.start)),
        C('Importe', (r) => money(r.amount)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.contracts,
      search: (r, s) => `${personName(s, r.personId)} ${planName(s, r.planId)}`,
      actions: (r) => `<button class="btn btn--sm" data-act="person" data-id="${r.personId}">Ver socio</button>`,
      count: (s) => `${s.contracts.filter((c) => c.status === 'Vigente').length} vigentes`,
    }),
    cuotas: L('Cuotas', 'Generación, vencimientos y saldos.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span><span class="sub">${esc(r.periodLabel)}</span>`, { html: true }),
        C('Concepto', (r) => esc(r.concept)),
        C('Importe', (r) => money(r.total), { cls: 'num' }),
        C('Pagado', (r) => money(r.paid), { cls: 'num' }),
        C('Saldo', (r) => `<b style="color:${r.balance > 0 ? 'var(--p-red)' : 'var(--p-green)'}">${money(r.balance)}</b>`, { html: true, cls: 'num' }),
        C('Vence', (r) => fmtDate(r.due)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.charges,
      search: (r, s) => `${personName(s, r.personId)} ${r.periodLabel}`,
      filters: [
        { key: 'status', label: 'Estado', options: ['Pagado', 'Pendiente', 'Vencida', 'Parcial'] },
        { key: 'period', label: 'Período', options: ['2026-10', '2026-11', '2026-12'], labels: ['Octubre', 'Noviembre', 'Diciembre'] },
      ],
      onFilter: (row, f) => (!f.status || row.status === f.status) && (!f.period || row.period === f.period),
      actions: (r) =>
        r.balance > 0
          ? `<button class="btn btn--sm btn--soft" data-act="register-payment" data-id="${r.id}">Registrar pago</button>`
          : `<button class="btn btn--sm" data-act="charge-detail" data-id="${r.id}">Ver</button>`,
      primary: { label: 'Generar cuotas', act: 'generate-charges' },
      secondary: { label: 'Exportar', act: 'export-charges' },
      kpis: (s) => {
        const pending = s.charges.filter((c) => c.balance > 0);
        return [
          ['Facturado del período', money(sum(s.charges.filter((c) => c.period === '2026-12'), (c) => c.total)), 'Diciembre 2026', 'money'],
          ['Cobrado', money(sum(s.payments, (p) => p.amount)), 'Pagos acreditados', 'check', 'ok'],
          ['Saldo pendiente', money(sum(pending, (c) => c.balance)), `${pending.length} cuotas`, 'alert', 'alert'],
          ['Vencidas', String(s.charges.filter((c) => c.status === 'Vencida').length), 'Requieren seguimiento', 'clock', 'warn'],
        ];
      },
    }),
    pagos: L('Pagos', 'Cobros registrados y medios de pago.', {
      columns: [
        C('Fecha', (r) => fmtDate(r.date)),
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Método', (r) => esc(r.method)),
        C('Importe', (r) => money(r.amount), { cls: 'num' }),
        C('Referencia', (r) => `<span class="num">${esc(r.ref)}</span>`, { html: true }),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.payments,
      search: (r, s) => `${personName(s, r.personId)} ${r.ref} ${r.method}`,
      filters: [{ key: 'method', label: 'Método', options: ['Mercado Pago', 'Transferencia', 'Efectivo', 'Débito automático'] }],
      onFilter: (row, f) => !f.method || row.method === f.method,
      actions: (r) => `<button class="btn btn--sm" data-act="payment-detail" data-id="${r.id}">Ver</button>`,
      primary: { label: 'Registrar cobro', act: 'register-manual-payment' },
      secondary: { label: 'Exportar', act: 'export-payments' },
    }),
    comprobantes: L('Comprobantes', 'Transferencias presentadas por socios.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Cuota', (r, s) => esc(byId(s.charges, r.chargeId)?.periodLabel || '—')),
        C('Importe', (r) => money(r.amount), { cls: 'num' }),
        C('Presentado', (r) => fmtDate(r.date)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.charges.filter((c) => c.status === 'Pendiente' && c.balance > 0).slice(0, 5).map((c, i) => ({
        id: `sub${i + 1}`,
        personId: c.personId,
        chargeId: c.id,
        amount: c.balance,
        date: iso(parseISO(DEMO_TODAY)),
        status: 'En revisión',
      })),
      search: (r, s) => personName(s, r.personId),
      actions: (r) => `<button class="btn btn--sm btn--soft" data-act="approve-receipt" data-id="${r.id}">Aprobar</button>`,
    }),
    descuentos: L('Descuentos', 'Beneficios individuales y familiares.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Tipo', (r) => esc(r.type)),
        C('Valor', (r) => `${r.value}%`),
        C('Vigencia', (r) => `${fmtDate(r.from)} – ${fmtDate(r.to)}`),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) =>
        s.people.slice(0, 10).map((p, i) => ({
          id: `disc${i + 1}`,
          personId: p.id,
          type: i % 2 ? 'Familiar' : 'Individual',
          value: i % 3 === 0 ? 20 : 10,
          from: '2026-09-01',
          to: '2026-12-31',
          status: i % 4 === 0 ? 'Finalizada' : 'Activa',
        })),
      search: (r, s) => personName(s, r.personId),
      primary: { label: 'Nuevo descuento', act: 'new-discount' },
    }),
    saldos: L('Saldos a favor', 'Créditos y aplicaciones.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Saldo', (r) => money(r.amount), { cls: 'num' }),
        C('Origen', (r) => esc(r.origin)),
        C('Actualizado', (r) => fmtDate(r.date)),
      ],
      rows: (s) =>
        s.people.slice(3, 8).map((p, i) => ({
          id: `bal${i + 1}`,
          personId: p.id,
          amount: (i + 1) * 4200,
          origin: i % 2 ? 'Pago a favor' : 'Devolución pendiente',
          date: iso(parseISO(DEMO_TODAY)),
        })),
      search: (r, s) => personName(s, r.personId),
      actions: (r) => `<button class="btn btn--sm" data-act="noop" data-msg="El saldo se aplica al generar la próxima cuota.">Aplicar</button>`,
      primary: { label: 'Registrar crédito', act: 'new-balance' },
    }),
    deuda: V('Deuda', 'Cuotas vencidas por antigüedad.', 'debt'),
    finanzas: V('Configuración financiera', 'Vencimientos, mora y generación automática.', 'settings', 'finance'),
    reportes: V('Reportes', 'Indicadores operativos y exportables.', 'reports'),
    auditoria: L('Auditoría', 'Historial de cambios administrativos.', {
      columns: [
        C('Fecha', (r) => esc(r.date)),
        C('Actor', (r) => esc(r.actor)),
        C('Acción', (r) => `<span class="name">${esc(r.action)}</span>`, { html: true }),
        C('Entidad', (r) => esc(r.entity)),
        C('Detalle', (r) => esc(r.detail)),
      ],
      rows: (s) => s.audit,
      search: (r) => `${r.actor} ${r.action} ${r.entity}`,
      count: (s) => `${s.audit.length} eventos`,
    }),
    permisos: V('Roles y permisos', 'Matriz de acceso por módulo y rol.', 'permissions'),
    empresa: V('Mi empresa', 'Datos de la institución y la sede.', 'company'),
  },

  deportiva: {
    inicio: V('Hola, Carolina', 'Panel administrativo de ClassClick Deportiva.', 'dashboard'),
    alumnos: L('Alumnos', 'Alumnos activos, registrados y pendientes.', {
      columns: [
        C('Alumno', (r) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.dni)}</span>`, { html: true }),
        C('Contacto', (r) => `${esc(r.email)}<span class="sub">${esc(r.phone)}</span>`, { html: true }),
        C('Curso', (r, s) => esc(byId(s.courses, r.courseId)?.name || '—')),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
        C('Registro', (r) => fmtDate(r.joined)),
      ],
      search: (r) => `${r.name} ${r.dni} ${r.email}`,
      filters: [{ key: 'status', label: 'Estado', options: ['Activo', 'Inactivo', 'Suspendido'] }],
      actions: (r) => `<button class="btn btn--sm" data-act="person" data-id="${r.id}">Ver</button><button class="btn btn--sm" data-act="edit-person" data-id="${r.id}">Editar</button>`,
      primary: { label: 'Nuevo alumno', act: 'new-person' },
      secondary: { label: 'Importar Excel', act: 'noop-file' },
      kpis: (s) => [
        ['Alumnos activos', String(s.people.filter((p) => p.status === 'Activo').length), 'Sobre ' + s.people.length + ' registrados', 'users', 'ok'],
        ['Cursos activos', String(s.courses.length), 'Con cupo disponible', 'dumbbell'],
        ['Cuotas del mes', money(sum(s.charges.filter((c) => c.period === '2026-12'), (c) => c.total)), 'Diciembre 2026', 'money'],
        ['Documentación', `${Math.round((s.documents.filter((d) => d.status === 'Aprobado').length / Math.max(1, s.documents.length)) * 100)}%`, 'Legajos completos', 'doc', 'warn'],
      ],
    }),
    legajos: L('Legajos', 'Documentación por alumno.', {
      columns: [
        C('Alumno', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Curso', (r, s) => esc(byId(s.courses, byId(s.people, r.personId)?.courseId)?.name || '—')),
        C('Documento', (r) => esc(r.type)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
        C('Vence', (r) => fmtDate(r.expires)),
      ],
      rows: (s) => s.documents,
      search: (r, s) => `${personName(s, r.personId)} ${r.type}`,
      filters: [{ key: 'status', label: 'Estado', options: ['Aprobado', 'Pendiente', 'Vencida'] }],
      actions: (r) => `<button class="btn btn--sm" data-act="document" data-id="${r.id}">Ver documento</button>`,
      secondary: { label: 'Descargar ZIP', act: 'noop-zip' },
    }),
    personal: L('Profesores y delegados', 'Equipo deportivo y administrativo.', {
      columns: [
        C('Persona', (r) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.credential)}</span>`, { html: true }),
        C('Rol', (r) => esc(r.role)),
        C('Email', (r) => esc(r.email)),
        C('Teléfono', (r) => esc(r.phone)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.staff,
      search: (r) => `${r.name} ${r.role} ${r.email}`,
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="staff" data-id="${r.id}">${r.status === 'Activo' ? 'Desactivar' : 'Activar'}</button>`,
      primary: { label: 'Nuevo personal', act: 'new-staff' },
    }),
    cursos: L('Cursos', 'Oferta deportiva y cupos.', {
      columns: [
        C('Curso', (r) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.category)}</span>`, { html: true }),
        C('Días y horarios', (r) => `${r.days.map((d) => ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][d - 1]).join(' · ')} · ${esc(r.time)}`),
        C('Profesor', (r, s) => esc(staffName(s, r.teacherId))),
        C('Alumnos', (r, s) => `${s.people.filter((p) => p.activityIds.includes(r.id)).length}/${r.capacity}`),
        C('Cuota', (r) => money(r.fee)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.courses,
      search: (r) => `${r.name} ${r.category}`,
      actions: (r) => `<button class="btn btn--sm" data-act="course" data-id="${r.id}">Ver curso</button>`,
      primary: { label: 'Nuevo curso', act: 'new-course' },
    }),
    clases: L('Clases', 'Clases programadas por curso.', {
      columns: [
        C('Curso', (r, s) => `<span class="name">${esc(byId(s.courses, r.activityId)?.name || '—')}</span>`, { html: true }),
        C('Día', (r) => ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][r.day - 1] || '—'),
        C('Horario', (r) => `${esc(r.start)} – ${esc(r.end)}`),
        C('Profesor', (r, s) => esc(staffName(s, r.teacherId))),
        C('Inscriptos', (r) => String(r.enrolled)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.schedule,
      search: (r, s) => byId(s.courses, r.activityId)?.name || '',
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="schedule" data-id="${r.id}">${r.status === 'Activo' ? 'Desactivar' : 'Activar'}</button>`,
    }),
    hermanos: L('Hermanos', 'Solicitudes de vínculo entre alumnos.', {
      columns: [
        C('Solicitante', (r) => esc(r.requester)),
        C('Destinatario', (r) => esc(r.target)),
        C('Fecha', (r) => fmtDate(r.date)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.siblings,
      search: (r) => `${r.requester} ${r.target}`,
      actions: (r) =>
        r.status === 'Pendiente'
          ? `<button class="btn btn--sm btn--soft" data-act="approve" data-collection="siblings" data-id="${r.id}">Aprobar</button><button class="btn btn--sm" data-act="reject" data-collection="siblings" data-id="${r.id}">Rechazar</button>`
          : `<button class="btn btn--sm" data-act="noop" data-msg="El vínculo entre hermanos quedó registrado.">Ver</button>`,
    }),
    asistencias: V('Asistencia', 'Pase de lista por curso y fecha.', 'attendance'),
    'asistencia-personal': V('Asistencia del personal', 'Planilla mensual del equipo.', 'staffAttendance'),
    eventos: L('Eventos', 'Cartelera, entradas y check-in.', {
      columns: [
        C('Evento', (r) => `<span class="name">${esc(r.title)}</span>`, { html: true }),
        C('Fecha', (r) => `${fmtDate(r.date)} · ${esc(r.time)}`),
        C('Lugar', (r) => esc(r.place)),
        C('Entradas', (r) => `${r.sold}/${r.capacity}`),
        C('Precio', (r) => (r.price ? money(r.price) : 'Sin cargo')),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.events,
      search: (r) => r.title,
      actions: (r) => `<button class="btn btn--sm" data-act="event" data-id="${r.id}">Administrar</button>`,
      primary: { label: 'Nuevo evento', act: 'new-event' },
    }),
    novedades: L('Novedades', 'Avisos para alumnos y familias.', {
      columns: [
        C('Novedad', (r) => `<span class="name">${esc(r.title)}</span><span class="sub">${esc(r.body)}</span>`, { html: true }),
        C('Alcance', (r) => esc(r.audience)),
        C('Fecha', (r) => fmtDate(r.date)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.announcements,
      search: (r) => r.title,
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="announcements" data-id="${r.id}">${r.status === 'Activa' ? 'Desactivar' : 'Activar'}</button>`,
      primary: { label: 'Nueva novedad', act: 'new-announcement' },
    }),
    indumentaria: L('Indumentaria', 'Catálogo, stock y pedidos.', {
      columns: [
        C('Producto', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Categoría', (r) => esc(r.category)),
        C('Precio', (r) => money(r.price)),
        C('Stock', (r) => String(r.stock)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.clothing,
      search: (r) => r.name,
      actions: (r) => `<button class="btn btn--sm" data-act="noop" data-msg="La edición de stock se realiza desde el detalle del producto.">Editar</button>`,
      primary: { label: 'Nuevo producto', act: 'new-product' },
    }),
    sponsors: L('Sponsors', 'Marcas visibles en el portal.', {
      columns: [
        C('Sponsor', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Orden', (r) => String(r.order)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.sponsors,
      search: (r) => r.name,
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="sponsors" data-id="${r.id}">${r.status === 'Activo' ? 'Ocultar' : 'Mostrar'}</button>`,
    }),
    'pagina-publica': V('Página pública', 'Contenido de la página institucional.', 'publicPage'),
    pagos: L('Pagos y cuotas', 'Cobranza del club.', {
      columns: [
        C('Alumno', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span><span class="sub">${esc(r.periodLabel)}</span>`, { html: true }),
        C('Curso', (r, s) => esc(byId(s.courses, byId(s.people, r.personId)?.courseId)?.name || '—')),
        C('Total', (r) => money(r.total), { cls: 'num' }),
        C('Saldo', (r) => `<b style="color:${r.balance > 0 ? 'var(--p-red)' : 'var(--p-green)'}">${money(r.balance)}</b>`, { html: true, cls: 'num' }),
        C('Vence', (r) => fmtDate(r.due)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.charges,
      search: (r, s) => personName(s, r.personId),
      filters: [
        { key: 'status', label: 'Estado', options: ['Pagado', 'Pendiente', 'Vencida', 'Parcial'] },
        { key: 'period', label: 'Período', options: ['2026-10', '2026-11', '2026-12'], labels: ['Octubre', 'Noviembre', 'Diciembre'] },
      ],
      onFilter: (row, f) => (!f.status || row.status === f.status) && (!f.period || row.period === f.period),
      actions: (r) =>
        r.balance > 0
          ? `<button class="btn btn--sm btn--soft" data-act="register-payment" data-id="${r.id}">Registrar pago</button>`
          : `<button class="btn btn--sm" data-act="charge-detail" data-id="${r.id}">Ver</button>`,
      primary: { label: 'Generar cuotas', act: 'generate-charges' },
      kpis: (s) => [
        ['Cobranza del mes', money(sum(s.charges.filter((c) => c.period === '2026-12'), (c) => c.total)), 'Diciembre 2026', 'money'],
        ['Cobrado', money(sum(s.payments, (p) => p.amount)), 'Pagos acreditados', 'check', 'ok'],
        ['Deuda pendiente', money(sum(s.charges, (c) => c.balance)), `${s.charges.filter((c) => c.balance > 0).length} cuotas`, 'alert', 'alert'],
      ],
    }),
    'config-pagos': V('Configuración de pagos', 'Precios, descuentos y automatización.', 'settings', 'payments'),
    'config-cuotas': L('Configuración de cuotas', 'Tipos de cuota y mora.', {
      columns: [
        C('Nombre', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Monto', (r) => money(r.amount)),
        C('Mora', (r) => money(r.lateFee)),
        C('Descuento', (r) => `${r.discount}%`),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: () => [
        { id: 'ct1', name: 'Cuota mensual', amount: 29000, lateFee: 1500, discount: 0, status: 'Activa' },
        { id: 'ct2', name: 'Matrícula anual', amount: 18000, lateFee: 0, discount: 10, status: 'Activa' },
        { id: 'ct3', name: 'Cuota hermanos', amount: 26000, lateFee: 1500, discount: 15, status: 'Activa' },
      ],
      actions: () => `<button class="btn btn--sm" data-act="noop" data-msg="Los tipos de cuota se editan desde Configuración de pagos.">Editar</button>`,
      primary: { label: 'Nuevo tipo', act: 'new-charge-type' },
    }),
    acceso: V('ClassClick Access', 'Dispositivos, credenciales e ingresos.', 'access'),
    empresa: V('Mi empresa', 'Datos del club y la sede.', 'company'),
    facturacion: V('Plan y facturación', 'Suscripción de ClassClick.', 'billing'),
    perfil: V('Mi perfil', 'Cuenta del administrador.', 'profile'),
  },

  educativa: {
    inicio: V('Resumen ejecutivo', 'Panel académico y financiero del instituto.', 'dashboard'),
    alumnos: L('Alumnos', 'Legajos y estado de inscripción.', {
      columns: [
        C('Alumno', (r) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.email)}</span>`, { html: true }),
        C('DNI', (r) => esc(r.dni)),
        C('Formación', (r, s) => esc(byId(s.formations, r.formationId)?.name || '—')),
        C('Estado', (r) => statusBadge(r.status === 'Activo' ? 'Activo' : 'Inactivo'), { html: true }),
        C('Registro', (r) => fmtDate(r.joined)),
      ],
      search: (r) => `${r.name} ${r.dni} ${r.email}`,
      filters: [{ key: 'status', label: 'Estado', options: ['Activo', 'Inactivo'] }],
      actions: (r) => `<button class="btn btn--sm" data-act="person" data-id="${r.id}">Ver legajo</button>`,
      primary: { label: 'Inscribir alumno', act: 'new-person' },
    }),
    familias: L('Familias', 'Grupos familiares y vínculos.', {
      columns: [
        C('Grupo', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Integrantes', (r, s) => r.memberIds.map((id) => esc(personName(s, id))).join(', ')),
        C('Descuento', (r) => `${r.discount}%`),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.families,
      search: (r, s) => `${r.name} ${r.memberIds.map((id) => personName(s, id)).join(' ')}`,
      actions: (r) => `<button class="btn btn--sm" data-act="detail-family" data-id="${r.id}">Ver grupo</button>`,
    }),
    legajos: L('Legajos', 'Documentación académica.', {
      columns: [
        C('Alumno', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Formación', (r, s) => esc(byId(s.formations, byId(s.people, r.personId)?.formationId)?.name || '—')),
        C('Documento', (r) => esc(r.type)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
        C('Vence', (r) => fmtDate(r.expires)),
      ],
      rows: (s) => s.documents,
      search: (r, s) => `${personName(s, r.personId)} ${r.type}`,
      filters: [{ key: 'status', label: 'Estado', options: ['Aprobado', 'Pendiente', 'Vencida'] }],
      actions: (r) => `<button class="btn btn--sm" data-act="document" data-id="${r.id}">Ver</button>`,
    }),
    formaciones: L('Formaciones', 'Carreras, cursos y talleres.', {
      columns: [
        C('Formación', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Tipo', (r) => esc(r.type)),
        C('Duración', (r) => esc(r.duration)),
        C('Modalidad', (r) => esc(r.modality)),
        C('Precio', (r) => money(r.price)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.formations,
      search: (r) => `${r.name} ${r.type}`,
      actions: (r) => `<button class="btn btn--sm" data-act="noop" data-msg="La edición de la formación se realiza desde el plan académico.">Ver</button>`,
      primary: { label: 'Nueva formación', act: 'new-formation' },
    }),
    comisiones: L('Comisiones', 'Cursadas, docentes y ocupación.', {
      columns: [
        C('Comisión', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Formación', (r, s) => esc(byId(s.formations, r.formationId)?.name || '—')),
        C('Docente', (r, s) => esc(staffName(s, r.teacherId))),
        C('Cursada', (r) => esc(r.schedule)),
        C('Ocupación', (r) => `${r.enrolled}/${r.capacity}`),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.commissions,
      search: (r, s) => `${r.name} ${byId(s.formations, r.formationId)?.name || ''}`,
      actions: (r) => `<button class="btn btn--sm" data-act="commission" data-id="${r.id}">Ver comisión</button>`,
      primary: { label: 'Nueva comisión', act: 'new-commission' },
    }),
    academico: V('Gestión académica', 'Materias, planes, calificaciones y mesas.', 'academic'),
    calendario: V('Calendario institucional', 'Clases, mesas y eventos académicos.', 'calendar'),
    asistencias: V('Asistencias', 'Presentes, ausentes y justificados.', 'attendance'),
    docentes: L('Docentes', 'Equipo docente y comisiones asignadas.', {
      columns: [
        C('Docente', (r) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.legajo)}</span>`, { html: true }),
        C('Email', (r) => esc(r.email)),
        C('Comisiones', (r, s) => s.commissions.filter((c) => c.teacherId === r.id).map((c) => esc(c.name)).join(', ') || '—'),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.staff.filter((p) => p.role === 'Docente'),
      search: (r) => `${r.name} ${r.email}`,
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="staff" data-id="${r.id}">${r.status === 'Activo' ? 'Desactivar' : 'Activar'}</button>`,
    }),
    clases: L('Clases', 'Clases programadas por comisión.', {
      columns: [
        C('Comisión', (r, s) => `<span class="name">${esc(byId(s.commissions, r.activityId)?.name || '—')}</span>`, { html: true }),
        C('Día', (r) => ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][r.day - 1] || '—'),
        C('Horario', (r) => `${esc(r.start)} – ${esc(r.end)}`),
        C('Docente', (r, s) => esc(staffName(s, r.teacherId))),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.schedule,
      search: (r, s) => byId(s.commissions, r.activityId)?.name || '',
    }),
    graduados: L('Graduados', 'Egresados y certificados emitidos.', {
      columns: [
        C('Alumno', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Formación', (r, s) => esc(byId(s.formations, r.formationId)?.name || '—')),
        C('Comisión', (r, s) => esc(byId(s.commissions, r.commissionId)?.name || '—')),
        C('Graduación', (r) => fmtDate(r.date)),
        C('Certificado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.people.slice(-5).map((p, i) => ({ id: `grad${i + 1}`, personId: p.id, formationId: p.formationId, commissionId: p.commissionId, date: '2026-12-18', status: i % 2 ? 'Emitida' : 'Pendiente' })),
      search: (r, s) => personName(s, r.personId),
    }),
    certificaciones: L('Certificaciones', 'Solicitudes y emisión.', {
      columns: [
        C('Alumno', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Certificado', (r) => esc(r.type)),
        C('Formación', (r, s) => esc(byId(s.formations, r.formationId)?.name || '—')),
        C('Importe', (r) => money(r.amount)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.certificates,
      search: (r, s) => `${personName(s, r.personId)} ${r.type}`,
      actions: (r) => `<button class="btn btn--sm btn--soft" data-act="approve" data-collection="certificates" data-id="${r.id}">Aprobar</button>`,
      primary: { label: 'Nuevo tipo', act: 'new-cert-type' },
    }),
    biblioteca: L('Biblioteca', 'Materiales de estudio por formación.', {
      columns: [
        C('Material', (r) => `<span class="name">${esc(r.title)}</span>`, { html: true }),
        C('Tipo', (r) => esc(r.type)),
        C('Formación', (r, s) => esc(byId(s.formations, r.formationId)?.name || '—')),
        C('Publicado', (r) => fmtDate(r.date)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: () => [
        { id: 'bib1', title: 'Apunte de anatomía funcional', type: 'PDF', formationId: 'ef1', date: '2026-08-12', status: 'Activo' },
        { id: 'bib2', title: 'Guía de planificación de clases', type: 'Documento', formationId: 'ef1', date: '2026-09-03', status: 'Activo' },
        { id: 'bib3', title: 'Video: técnica de carrera', type: 'Video', formationId: 'ef2', date: '2026-09-18', status: 'Activo' },
        { id: 'bib4', title: 'Reglamento de arbitraje 2026', type: 'PDF', formationId: 'ef3', date: '2026-10-02', status: 'Activo' },
        { id: 'bib5', title: 'Ficha de evaluación física', type: 'Planilla', formationId: 'ef2', date: '2026-10-20', status: 'Activo' },
        { id: 'bib6', title: 'Material de recreación', type: 'Documento', formationId: 'ef4', date: '2026-11-05', status: 'Inactivo' },
      ],
      search: (r) => `${r.title} ${r.type}`,
      actions: (r) => `<button class="btn btn--sm" data-act="noop" data-msg="El material se abre desde el aula virtual.">Ver material</button>`,
    }),
    tareas: L('Tareas y entregas', 'Trabajos prácticos y fechas de entrega.', {
      columns: [
        C('Tarea', (r) => `<span class="name">${esc(r.title)}</span>`, { html: true }),
        C('Comisión', (r, s) => esc(byId(s.commissions, r.commissionId)?.name || '—')),
        C('Entrega', (r) => fmtDate(r.due)),
        C('Entregas', (r) => `${r.delivered}/${r.total}`),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: () => [
        { id: 'tar1', title: 'Planificación de una clase', commissionId: 'ec1', due: '2026-11-28', delivered: 24, total: 28, status: 'Activa' },
        { id: 'tar2', title: 'Análisis de video técnico', commissionId: 'ec1', due: '2026-12-12', delivered: 11, total: 28, status: 'Activa' },
        { id: 'tar3', title: 'Trabajo de fisiología', commissionId: 'ec2', due: '2026-12-05', delivered: 20, total: 24, status: 'Activa' },
        { id: 'tar4', title: 'Propuesta de entrenamiento', commissionId: 'ec3', due: '2026-12-15', delivered: 8, total: 26, status: 'Activa' },
        { id: 'tar5', title: 'Informe de arbitraje', commissionId: 'ec4', due: '2026-10-03', delivered: 31, total: 33, status: 'Finalizada' },
      ],
      search: (r) => r.title,
      actions: (r) => `<button class="btn btn--sm" data-act="noop" data-msg="La entrega se revisa desde el aula de la comisión.">Ver entregas</button>`,
    }),
    promociones: L('Promociones', 'Agrupaciones de egreso por ciclo.', {
      columns: [
        C('Promoción', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Formación', (r, s) => esc(byId(s.formations, r.formationId)?.name || '—')),
        C('Egreso', (r) => fmtDate(r.date)),
        C('Alumnos', (r) => String(r.count)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: () => [
        { id: 'prom1', name: 'Promoción 2026 · Educación Física', formationId: 'ef1', date: '2026-12-18', count: 28, status: 'Activa' },
        { id: 'prom2', name: 'Promoción 2026 · Tecnicatura', formationId: 'ef2', date: '2026-12-18', count: 24, status: 'Activa' },
        { id: 'prom3', name: 'Cohorte Arbitraje 8', formationId: 'ef3', date: '2026-10-03', count: 33, status: 'Finalizada' },
      ],
      search: (r) => r.name,
      actions: (r) => `<button class="btn btn--sm" data-act="noop" data-msg="La promoción se administra junto con graduados.">Ver promoción</button>`,
    }),
    excepciones: L('Excepciones académicas', 'Correlatividades y requisitos especiales.', {
      columns: [
        C('Alumno', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Materia', (r) => esc(r.subject)),
        C('Tipo', (r) => esc(r.type)),
        C('Solicitada', (r) => fmtDate(r.date)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.people.slice(8, 13).map((p, i) => ({ id: `exc${i + 1}`, personId: p.id, subject: ['Anatomía funcional', 'Fisiología del ejercicio', 'Didáctica'][i % 3], type: ['Correlatividad', 'Requisito', 'Equivalencia'][i % 3], date: '2026-11-20', status: i % 2 ? 'Aprobada' : 'Pendiente' })),
      search: (r, s) => `${personName(s, r.personId)} ${r.subject}`,
      actions: (r) => `<button class="btn btn--sm btn--soft" data-act="noop" data-msg="La excepción queda registrada para revisión académica.">Aprobar</button>`,
    }),
    mensajes: L('Mensajes', 'Bandeja compartida de la institución.', {
      columns: [
        C('De', (r) => `<span class="name">${esc(r.from)}</span>`, { html: true }),
        C('Asunto', (r) => esc(r.subject)),
        C('Fecha', (r) => fmtDate(r.date)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.people.slice(0, 6).map((p, i) => ({ id: `msg${i + 1}`, from: p.name, subject: ['Consulta por cuota', 'Justificación de ausencia', 'Certificado', 'Cambio de comisión', 'Documentación', 'Consulta general'][i], date: '2026-12-07', status: i < 3 ? 'Pendiente' : 'Resuelto' })),
      search: (r) => `${r.from} ${r.subject}`,
      actions: (r) => `<button class="btn btn--sm" data-act="noop" data-msg="La conversación se abre en el módulo de mensajería.">Abrir</button>`,
    }),
    pagos: L('Pagos y cuotas', 'Obligaciones y cobros.', {
      columns: [
        C('Alumno', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span><span class="sub">${esc(r.periodLabel)}</span>`, { html: true }),
        C('Formación', (r, s) => esc(byId(s.formations, byId(s.people, r.personId)?.formationId)?.name || '—')),
        C('Total', (r) => money(r.total), { cls: 'num' }),
        C('Saldo', (r) => money(r.balance), { cls: 'num' }),
        C('Vence', (r) => fmtDate(r.due)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.charges,
      search: (r, s) => personName(s, r.personId),
      filters: [{ key: 'status', label: 'Estado', options: ['Pagado', 'Pendiente', 'Vencida', 'Parcial'] }],
      actions: (r) => (r.balance > 0 ? `<button class="btn btn--sm btn--soft" data-act="register-payment" data-id="${r.id}">Registrar cobro</button>` : `<button class="btn btn--sm" data-act="charge-detail" data-id="${r.id}">Ver</button>`),
      primary: { label: 'Generar cuotas', act: 'generate-charges' },
    }),
    finanzas: V('Finanzas integrales', 'Operaciones, becas, mora y reportes.', 'finance', 'finance'),
    'config-pagos': V('Configuración de pagos', 'Mora y medios de pago.', 'settings', 'payments'),
    'config-cuotas': V('Configuración de cuotas', 'Tipos, generación y facturación.', 'settings', 'charges'),
    comunicaciones: V('Comunicaciones', 'Comunicados, mensajería y notificaciones.', 'communications'),
    tramites: L('Trámites y certificados', 'Solicitudes y autorizaciones.', {
      columns: [
        C('Alumno', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Trámite', (r) => esc(r.type)),
        C('Solicitado', (r) => fmtDate(r.requested)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.certificates.map((c) => ({ ...c, type: c.type, requested: c.requested })),
      search: (r, s) => personName(s, r.personId),
      actions: (r) => `<button class="btn btn--sm" data-act="noop" data-msg="El trámite quedó registrado en el legajo del alumno.">Gestionar</button>`,
      primary: { label: 'Nuevo trámite', act: 'new-tramite' },
    }),
    novedades: L('Novedades', 'Avisos institucionales.', {
      columns: [
        C('Novedad', (r) => `<span class="name">${esc(r.title)}</span><span class="sub">${esc(r.body)}</span>`, { html: true }),
        C('Alcance', (r) => esc(r.audience)),
        C('Fecha', (r) => fmtDate(r.date)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.announcements,
      search: (r) => r.title,
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="announcements" data-id="${r.id}">${r.status === 'Activa' ? 'Desactivar' : 'Activar'}</button>`,
      primary: { label: 'Nueva novedad', act: 'new-announcement' },
    }),
    sedes: L('Sedes', 'Sedes y su operación.', {
      columns: [
        C('Sede', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Código', (r) => esc(r.code)),
        C('Ubicación', (r) => esc(r.location)),
        C('Comisiones', (r) => String(r.commissions)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: () => [
        { id: 'sd1', name: 'Sede Central', code: 'CEN', location: 'Av. Cabildo 2210, CABA', commissions: 5, status: 'Activa' },
        { id: 'sd2', name: 'Sede Norte', code: 'NOR', location: 'Av. Maipú 1450, Vicente López', commissions: 2, status: 'Activa' },
      ],
      search: (r) => r.name,
      actions: () => `<button class="btn btn--sm" data-act="noop" data-msg="La sede se administra desde Configuración institucional.">Editar</button>`,
    }),
    personal: L('Personal', 'Equipo administrativo y docente.', {
      columns: [
        C('Persona', (r) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.legajo)}</span>`, { html: true }),
        C('Rol', (r) => esc(r.role)),
        C('Email', (r) => esc(r.email)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.staff,
      search: (r) => `${r.name} ${r.role}`,
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="staff" data-id="${r.id}">${r.status === 'Activo' ? 'Desactivar' : 'Activar'}</button>`,
      primary: { label: 'Nuevo personal', act: 'new-staff' },
    }),
    acceso: V('ClassClick Access', 'Ingresos y credenciales del instituto.', 'access'),
    permisos: V('Roles y permisos', 'Matriz de acceso por rol.', 'permissions'),
    auditoria: L('Auditoría', 'Historial de cambios.', {
      columns: [
        C('Fecha', (r) => esc(r.date)),
        C('Actor', (r) => esc(r.actor)),
        C('Acción', (r) => `<span class="name">${esc(r.action)}</span>`, { html: true }),
        C('Entidad', (r) => esc(r.entity)),
      ],
      rows: (s) => s.audit,
      search: (r) => `${r.actor} ${r.action}`,
    }),
    empresa: V('Mi empresa', 'Datos del instituto.', 'company'),
  },

  fitness: {
    inicio: V('Dashboard', 'Estado operativo de socios, membresías y cobranza.', 'dashboard'),
    socios: L('Socios', 'Personas con membresía en el gimnasio.', {
      columns: [
        C('Socio', (r) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.dni)}</span>`, { html: true }),
        C('Contacto', (r) => `${esc(r.email)}<span class="sub">${esc(r.phone)}</span>`, { html: true }),
        C('Plan', (r, s) => esc(planName(s, r.planId))),
        C('Membresía', (r, s) => statusBadge(byId(s.memberships, r.membershipId)?.status || 'Activa'), { html: true }),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      search: (r) => `${r.name} ${r.dni} ${r.email}`,
      actions: (r) => `<button class="btn btn--sm" data-act="person" data-id="${r.id}">Ver ficha</button>`,
      primary: { label: 'Nuevo socio', act: 'new-person' },
    }),
    membresias: L('Membresías', 'Vigencias y coberturas.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Plan', (r, s) => esc(planName(s, r.planId))),
        C('Vigencia', (r) => `${fmtDate(r.start)} – ${fmtDate(r.end)}`),
        C('Cobertura', (r, s) => r.covers.map((m) => esc(byId(s.modalities, m)?.name)).join(', ')),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.memberships,
      search: (r, s) => `${personName(s, r.personId)} ${planName(s, r.planId)}`,
      actions: (r) => `<button class="btn btn--sm" data-act="membership" data-id="${r.id}">Gestionar</button>`,
      filters: [{ key: 'status', label: 'Estado', options: ['Activa', 'Suspendida'] }],
      primary: { label: 'Nueva membresía', act: 'new-membership' },
      kpis: (s) => [
        ['Membresías activas', String(s.memberships.filter((m) => m.status === 'Activa').length), 'Sobre ' + s.memberships.length + ' totales', 'card', 'ok'],
        ['Por vencer', String(s.memberships.filter((m) => m.end < '2027-01-15').length), 'Próximos 30 días', 'clock', 'warn'],
        ['Suspendidas', String(s.memberships.filter((m) => m.status === 'Suspendida').length), 'Requieren seguimiento', 'alert', 'alert'],
      ],
    }),
    documentacion: L('Documentación', 'Aptos físicos y autorizaciones.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Documento', (r) => esc(r.type)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
        C('Presentado', (r) => fmtDate(r.presented)),
        C('Vence', (r) => fmtDate(r.expires)),
      ],
      rows: (s) => s.documents,
      search: (r, s) => `${personName(s, r.personId)} ${r.type}`,
      actions: (r) => `<button class="btn btn--sm" data-act="document" data-id="${r.id}">Ver</button>`,
    }),
    familias: L('Familias', 'Grupos con descuento.', {
      columns: [
        C('Grupo', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Integrantes', (r, s) => r.memberIds.map((id) => esc(personName(s, id))).join(', ')),
        C('Descuento', (r) => `${r.discount}%`),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.families,
      search: (r, s) => `${r.name} ${r.memberIds.map((id) => personName(s, id)).join(' ')}`,
      actions: (r) => `<button class="btn btn--sm" data-act="detail-family" data-id="${r.id}">Ver grupo</button>`,
    }),
    modalidades: L('Modalidades', 'Disciplinas del gimnasio.', {
      columns: [
        C('Modalidad', (r) => `<span class="name">${esc(r.name)}</span>`, { html: true }),
        C('Planes', (r) => String(r.plans)),
        C('Orden', (r) => String(r.order)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.modalities,
      search: (r) => r.name,
      actions: (r) => `<button class="btn btn--sm" data-act="toggle" data-collection="modalities" data-id="${r.id}">${r.status === 'Activa' ? 'Desactivar' : 'Activar'}</button>`,
      primary: { label: 'Nueva modalidad', act: 'new-modality' },
    }),
    planes: L('Planes', 'Precios y coberturas.', {
      columns: [
        C('Plan', (r) => `<span class="name">${esc(r.name)}</span><span class="sub">${esc(r.description)}</span>`, { html: true }),
        C('Tipo', (r) => esc(r.type)),
        C('Modalidades', (r, s) => r.modalityIds.map((m) => esc(byId(s.modalities, m)?.name)).join(', ')),
        C('Precio', (r) => money(r.price), { cls: 'num' }),
        C('Socios', (r, s) => num(s.people.filter((p) => p.planId === r.id).length)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.plans,
      search: (r) => r.name,
      actions: (r) => `<button class="btn btn--sm" data-act="edit-price" data-collection="plans" data-id="${r.id}">Cambiar precio</button>`,
      primary: { label: 'Nuevo plan', act: 'new-plan' },
    }),
    horarios: L('Clases y horarios', 'Cupos, docentes y superposiciones.', {
      columns: [
        C('Día', (r) => ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][r.day - 1]),
        C('Horario', (r) => `${esc(r.start)} – ${esc(r.end)}`),
        C('Modalidad', (r, s) => esc(byId(s.modalities, r.modalityId)?.name || '—')),
        C('Profesor', (r, s) => esc(staffName(s, r.teacherId))),
        C('Cupo', (r) => `${r.capacity - r.waitlist}/${r.capacity}`),
        C('Lista de espera', (r) => String(r.waitlist)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.schedules,
      search: (r, s) => byId(s.modalities, r.modalityId)?.name || '',
      actions: (r) => `<button class="btn btn--sm" data-act="noop" data-msg="La edición de horarios se realiza desde la planificación semanal.">Editar</button>`,
      primary: { label: 'Nuevo horario', act: 'new-fit-schedule' },
    }),
    calendario: V('Calendario de clases', 'Semana, mes y excepciones.', 'calendar'),
    asistencias: L('Asistencia', 'Ingresos registrados por clase.', {
      columns: [
        C('Fecha', (r) => fmtDate(r.date)),
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Clase', (r, s) => esc(byId(s.modalities, byId(s.schedules, r.scheduleId)?.modalityId)?.name || '—')),
        C('Método', (r) => esc(r.method)),
        C('Resultado', (r) => statusBadge(r.result === 'Ingreso' ? 'Presente' : 'Rechazado'), { html: true }),
      ],
      rows: (s) => s.attendance,
      search: (r, s) => personName(s, r.personId),
      primary: { label: 'Registrar ingreso', act: 'fit-checkin' },
    }),
    'lista-espera': V('Lista de espera', 'Posiciones y asignación manual.', 'waitlist'),
    sobrecupos: V('Sobrecupos', 'Autorizaciones por encima del cupo.', 'overrides'),
    cuotas: L('Cuotas', 'Facturación de membresías.', {
      columns: [
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span><span class="sub">${esc(r.periodLabel)}</span>`, { html: true }),
        C('Plan', (r, s) => esc(planName(s, byId(s.people, r.personId)?.planId))),
        C('Importe', (r) => money(r.total), { cls: 'num' }),
        C('Saldo', (r) => money(r.balance), { cls: 'num' }),
        C('Vence', (r) => fmtDate(r.due)),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.charges,
      search: (r, s) => personName(s, r.personId),
      filters: [{ key: 'status', label: 'Estado', options: ['Pagado', 'Pendiente', 'Vencida', 'Parcial'] }],
      actions: (r) => (r.balance > 0 ? `<button class="btn btn--sm btn--soft" data-act="register-payment" data-id="${r.id}">Registrar pago</button>` : `<button class="btn btn--sm" data-act="charge-detail" data-id="${r.id}">Ver</button>`),
      primary: { label: 'Generar cuotas', act: 'generate-charges' },
      kpis: (s) => [
        ['Facturado del período', money(sum(s.charges.filter((c) => c.period === '2026-12'), (c) => c.total)), 'Diciembre 2026', 'money'],
        ['Cobrado', money(sum(s.payments, (p) => p.amount)), 'Pagos acreditados', 'check', 'ok'],
        ['Deuda', money(sum(s.charges, (c) => c.balance)), `${s.charges.filter((c) => c.balance > 0).length} cuotas`, 'alert', 'alert'],
        ['Moras', money(sum(s.charges.filter((c) => c.status === 'Vencida'), (c) => c.balance)), 'Cuotas vencidas', 'clock', 'warn'],
      ],
    }),
    pagos: L('Pagos', 'Cobros y conciliación.', {
      columns: [
        C('Fecha', (r) => fmtDate(r.date)),
        C('Socio', (r, s) => `<span class="name">${esc(personName(s, r.personId))}</span>`, { html: true }),
        C('Método', (r) => esc(r.method)),
        C('Importe', (r) => money(r.amount), { cls: 'num' }),
        C('Estado', (r) => statusBadge(r.status), { html: true }),
      ],
      rows: (s) => s.payments,
      search: (r, s) => `${personName(s, r.personId)} ${r.method}`,
      filters: [{ key: 'method', label: 'Método', options: ['Mercado Pago', 'Transferencia', 'Efectivo', 'Débito automático'] }],
      actions: (r) => `<button class="btn btn--sm" data-act="payment-detail" data-id="${r.id}">Ver</button>`,
      primary: { label: 'Registrar cobro', act: 'register-manual-payment' },
    }),
    configuracion: V('Configuración', 'Parámetros de Fitness.', 'settings', 'fitness'),
    permisos: V('Roles y permisos', 'Matriz de acceso por rol.', 'permissions'),
    empresa: V('Mi empresa', 'Datos del gimnasio.', 'company'),
    'pagina-publica': V('Página pública', 'Contenido institucional.', 'publicPage'),
  },
};

export const ADMIN_NAV = NAV;

/* ---------------- Render ---------------- */
export function renderAdmin(vertical, state, ui) {
  const nav = NAV[vertical];
  const modules = MODULES[vertical];
  const current = modules[ui.module] ? ui.module : Object.keys(modules)[0];
  const cfg = modules[current];
  const company = state.company;

  const sidebar = nav
    .map(
      (group) => `
      <div class="admin__group">${group.group ? esc(group.group) : ''}</div>
      ${group.items
        .map(
          ([id, label, icon]) =>
            `<button type="button" class="admin__link${id === current ? ' is-active' : ''}" data-act="admin-nav" data-module="${id}"${id === current ? ' aria-current="page"' : ''}>${ico(icon)}<span>${esc(label)}</span></button>`,
        )
        .join('')}`,
    )
    .join('');

  const content = cfg.kind === 'view' ? VIEWS[cfg.view](vertical, state, ui, cfg) : renderList(vertical, state, ui, cfg);

  return `
  <div class="web-app" data-vertical="${vertical}">
    <aside class="admin__side" id="adminSide">
      <div class="admin__brand">
        <div class="admin__brand-logo">${esc(company.name.slice(0, 1))}</div>
        <div><b>${esc(company.name)}</b><small>${esc(company.vertical)} · Demo</small></div>
      </div>
      <nav class="admin__nav" aria-label="Módulos del panel">${sidebar}</nav>
    </aside>
    <div class="admin__main">
      <div class="admin__top">
        <button class="mobile-nav-btn" type="button" data-act="toggle-admin-nav" aria-label="Abrir menú de módulos">${ico('menu')}</button>
        <span class="admin__top-title">Panel administrativo · ${esc(company.name)}</span>
        <div class="admin__top-spacer"></div>
        <button class="top-icon" type="button" data-act="admin-notifications" aria-label="Notificaciones">${ico('bell')}<span class="dot"></span></button>
        <button class="top-icon" type="button" data-act="noop" data-msg="La ayuda contextual está disponible en el producto completo." aria-label="Ayuda">${ico('info')}</button>
        <span class="admin__user"><span class="admin__avatar">AD</span> Administración</span>
      </div>
      <div class="admin__content" id="adminContent">${content}</div>
    </div>
  </div>`;
}

const COLLECTION = {
  socios: 'people',
  alumnos: 'people',
  familias: 'families',
  piletas: 'pools',
  actividades: 'activities',
  niveles: 'levels',
  profesores: 'staff',
  personal: 'staff',
  docentes: 'staff',
  planes: 'plans',
  modalidades: 'modalities',
  sponsors: 'sponsors',
  cursos: 'courses',
  comisiones: 'commissions',
  formaciones: 'formations',
  membresias: 'memberships',
  sedes: 'sites',
};

function renderList(vertical, state, ui, cfg) {
  const rows = (cfg.rows ? cfg.rows(state) : state[cfg.collection || COLLECTION[ui.module] || ui.module] || []).filter((row) => {
    if (cfg.onFilter && !cfg.onFilter(row, ui.filters || {})) return false;
    if (ui.query) {
      const hay = (cfg.search ? cfg.search(row, state) : JSON.stringify(row)).toLowerCase();
      if (!hay.includes(ui.query.toLowerCase())) return false;
    }
    if (cfg.filters) {
      for (const f of cfg.filters) {
        if (ui.filters?.[f.key] && f.key !== 'period' && !cfg.onFilter) {
          const value = row[f.key] ?? row[f.key === 'day' ? 'day' : f.key];
          if (value != null && String(value) !== String(ui.filters[f.key])) return false;
        }
      }
    }
    return true;
  });

  const limit = ui.limit || 12;
  const shown = rows.slice(0, limit);

  const kpis = cfg.kpis ? kpiRow(cfg.kpis(state)) : '';

  const head = `
    <div class="page-head">
      <div>
        <h1>${esc(cfg.title)}</h1>
        <p>${esc(cfg.subtitle || '')}</p>
      </div>
      <div class="page-head__actions">
        ${cfg.secondary ? `<button class="btn" type="button" data-act="${cfg.secondary.act}">${cfg.secondary.label}</button>` : ''}
        ${cfg.primary ? `<button class="btn btn--primary" type="button" data-act="${cfg.primary.act}">${ico('plus')}${cfg.primary.label}</button>` : ''}
      </div>
    </div>`;

  const toolbar = `
    <div class="toolbar">
      <label class="search">
        ${ico('search')}
        <input type="search" placeholder="Buscar…" value="${esc(ui.query || '')}" data-act="admin-search" aria-label="Buscar" />
      </label>
      ${
        cfg.filters
          ? cfg.filters
              .map(
                (f) => `<select data-act="admin-filter" data-key="${f.key}" aria-label="${esc(f.label)}">
            <option value="">${esc(f.label)}: todos</option>
            ${f.options.map((o, i) => `<option value="${esc(o)}"${ui.filters?.[f.key] === o ? ' selected' : ''}>${esc(f.labels?.[i] || o)}</option>`).join('')}
          </select>`,
              )
              .join('')
          : ''
      }
      <span class="count">${cfg.count ? esc(cfg.count(state)) : `${rows.length} registros`}</span>
    </div>`;

  const table = rows.length
    ? `<div class="table-wrap"><table class="tbl">
        <thead><tr>${cfg.columns.map((c) => `<th>${esc(c.label)}</th>`).join('')}${cfg.actions ? '<th style="text-align:right">Acciones</th>' : ''}</tr></thead>
        <tbody>
          ${shown
            .map(
              (row) => `<tr>${cfg.columns
                .map((c) => {
                  const value = c.get(row, state);
                  return `<td class="${c.cls || ''}">${c.html ? value : esc(value)}</td>`;
                })
                .join('')}${cfg.actions ? `<td><div class="cell-actions">${cfg.actions(row, state)}</div></td>` : ''}</tr>`,
            )
            .join('')}
        </tbody>
      </table></div>
      ${
        rows.length > limit
          ? `<div style="display:flex;justify-content:center;margin-top:12px"><button class="btn btn--sm" type="button" data-act="admin-more">Mostrar ${Math.min(12, rows.length - limit)} más de ${rows.length}</button></div>`
          : ''
      }`
    : `<div class="card"><div class="empty"><b>Sin resultados</b>Probá con otro término o quitá los filtros.<div style="margin-top:10px"><button class="btn btn--sm" type="button" data-act="admin-clear">Limpiar filtros</button></div></div></div>`;

  return `${head}${kpis}${toolbar}${table}`;
}

export function kpiRow(items) {
  return `<div class="kpis">${items
    .map(
      ([label, value, note, icon, tone]) => `
      <div class="kpi${tone ? ` kpi--${tone}` : ''}">
        <span class="kpi__icon">${ico(icon || 'chart')}</span>
        <div><b>${value}</b><span>${esc(label)}</span>${note ? `<em>${esc(note)}</em>` : ''}</div>
      </div>`,
    )
    .join('')}</div>`;
}

function defaultCollection(module) {
  return module;
}

/* ---------------- Actions ---------------- */
export function handleAdminAction(act, el, vertical, refresh) {
  const state = storeRef.get(vertical);
  const id = el?.dataset?.id;
  const collection = el?.dataset?.collection;

  const toggleCollections = ['pools', 'activities', 'staff', 'schedule', 'announcements', 'sponsors', 'modalities', 'certificates'];
  if (act === 'toggle' && collection) {
    const list = state[collection];
    const item = byId(list, id);
    if (!item) return;
    const key = item.status !== undefined ? 'status' : 'status';
    const activeValues = ['Activo', 'Activa', 'Vigente', 'Confirmada'];
    const isActive = activeValues.includes(item[key]);
    item[key] = collection === 'pools' ? (isActive ? 'Mantenimiento' : 'Activa') : isActive ? 'Inactivo' : 'Activo';
    if (collection === 'activities') item.status = isActive ? 'Inactiva' : 'Activa';
    if (collection === 'modalities') item.status = isActive ? 'Inactiva' : 'Activa';
    if (collection === 'announcements') item.status = isActive ? 'Inactiva' : 'Activa';
    if (collection === 'sponsors') item.status = isActive ? 'Inactivo' : 'Activo';
    if (collection === 'schedule') item.status = isActive ? 'Inactivo' : 'Activo';
    if (collection === 'staff') item.status = isActive ? 'Inactivo' : 'Activo';
    if (collection === 'certificates') item.status = isActive ? 'Pendiente' : 'Aprobada';
    storeRef.save();
    toast('Estado actualizado');
    refresh();
    return;
  }

  if (act === 'approve' || act === 'reject') {
    const list = state[collection];
    const item = byId(list, id);
    if (!item) return;
    if (act === 'approve') {
      item.status = collection === 'certificates' ? 'Aprobada' : collection === 'trials' ? 'Confirmada' : 'Aprobada';
      if (collection === 'trials') item.paid = true;
      toast('Registro aprobado');
    } else {
      item.status = 'Rechazada';
      toast('Registro rechazado', 'warn');
    }
    storeRef.save();
    refresh();
    return;
  }

  if (act === 'approve-receipt') {
    toast('Comprobante aprobado: la cuota se marca como pagada.');
    refresh();
    return;
  }

  if (act === 'noop') {
    toast(el.dataset.msg || 'Acción de demostración');
    return;
  }

  if (act === 'document') {
    const doc = byId(state.documents, id);
    if (!doc) return;
    openModal({
      title: doc.type,
      subtitle: `${personName(state, doc.personId)} · ${doc.status}`,
      body: `<div class="detail-list">
        <div><dt>Persona</dt><dd>${esc(personName(state, doc.personId))}</dd></div>
        <div><dt>Tipo</dt><dd>${esc(doc.type)}</dd></div>
        <div><dt>Solicitado</dt><dd>${fmtDate(doc.requested)}</dd></div>
        <div><dt>Presentado</dt><dd>${fmtDate(doc.presented)}</dd></div>
        <div><dt>Vencimiento</dt><dd>${fmtDate(doc.expires)}</dd></div>
      </div>
      <div class="card" style="text-align:center;padding:26px 16px;background:var(--p-surface-2)">
        ${ico('doc')}
        <p style="font-size:11px;color:var(--p-muted);margin-top:8px">Vista previa de demostración. El archivo real se sirve con visor autenticado.</p>
      </div>`,
      footer: `<button class="btn" data-act="close-modal">Cerrar</button>`,
    });
    return;
  }

  if (act === 'edit-price' && collection) {
    const plan = byId(state[collection], id);
    openModal({
      title: 'Cambiar precio',
      subtitle: plan.name,
      body: `<div class="field"><label for="newPrice">Precio mensual</label><input id="newPrice" type="number" value="${plan.price}" /></div>
        <p style="font-size:11px;color:var(--p-muted)">El cambio queda registrado en el historial de precios. No afecta cuotas ya generadas.</p>`,
      footer: `<button class="btn" data-act="close-modal">Cancelar</button><button class="btn btn--primary" data-act="save-price" data-id="${id}" data-collection="${collection}">Guardar</button>`,
    });
    return;
  }

  if (act === 'save-price') {
    const value = Number(document.getElementById('newPrice')?.value);
    if (value > 0) {
      byId(state[collection], id).price = value;
      storeRef.save();
      toast('Precio actualizado');
      closeModal();
      refresh();
    }
  }
}

/* Store reference injected by app.js to avoid circular imports. */
export const storeRef = { get: null, save: null };

/* Exports used by views */
export { personName, activityName, planName, staffName, familyName, countFamily, MODULES, kpiRow as kpis };

