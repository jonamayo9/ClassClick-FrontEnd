/* Deterministic fictional datasets for the four verticals.
   Everything is generated from a fixed seed so "Reiniciar demo" returns the same world. */

import { seededRandom, iso, addDays, parseISO } from './core.js';

export const DEMO_TODAY = '2026-12-08';
const TODAY = parseISO(DEMO_TODAY);

const FIRST_F = ['Martina', 'Sofía', 'Valentina', 'Camila', 'Julieta', 'Malena', 'Agustina', 'Lucía', 'Catalina', 'Renata', 'Micaela', 'Paula', 'Florencia', 'Delfina', 'Emilia', 'Josefina', 'Milagros', 'Rocío', 'Antonella', 'Bianca', 'Carolina', 'Gabriela', 'Inés', 'Mariana', 'Natalia', 'Pilar', 'Solange', 'Verónica'];
const FIRST_M = ['Tomás', 'Mateo', 'Benjamín', 'Santiago', 'Joaquín', 'Lautaro', 'Thiago', 'Bruno', 'Facundo', 'Ignacio', 'Ramiro', 'Nicolás', 'Franco', 'Gonzalo', 'Emiliano', 'Federico', 'Leandro', 'Martín', 'Rodrigo', 'Sebastián', 'Andrés', 'Diego', 'Ezequiel', 'Javier', 'Lucas', 'Máximo', 'Pedro', 'Simón'];
const LAST = ['Gómez', 'Rodríguez', 'Fernández', 'López', 'Martínez', 'Pérez', 'García', 'Sánchez', 'Romero', 'Díaz', 'Torres', 'Ruiz', 'Álvarez', 'Moreno', 'Muñoz', 'Alonso', 'Gutiérrez', 'Navarro', 'Domínguez', 'Vázquez', 'Ramos', 'Gil', 'Serrano', 'Blanco', 'Molina', 'Morales', 'Suárez', 'Ortega', 'Delgado', 'Castro'];
const METHODS = ['Mercado Pago', 'Transferencia', 'Efectivo', 'Débito automático'];

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const int = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
const slugify = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');

function personName(rng, gender) {
  const first = pick(rng, gender === 'f' ? FIRST_F : FIRST_M);
  const last = pick(rng, LAST);
  return { first, last, full: `${first} ${last}` };
}

function makePeople(rng, count, prefix, opts = {}) {
  const list = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    const gender = rng() > 0.48 ? 'f' : 'm';
    let n;
    let attempts = 0;
    do {
      n = personName(rng, gender);
      attempts += 1;
    } while (used.has(n.full) && attempts < 60);
    used.add(n.full);
    const startYear = int(rng, 2022, 2026);
    const startMonth = int(rng, 0, 11);
    const joined = iso(new Date(startYear, startMonth, int(rng, 1, 28)));
    const statusRoll = rng();
    const status = statusRoll > 0.17 ? 'Activo' : statusRoll > 0.08 ? 'Inactivo' : 'Suspendido';
    list.push({
      id: `${prefix}${i + 1}`,
      name: n.full,
      first: n.first,
      last: n.last,
      gender,
      dni: String(int(rng, 28400000, 46900000)),
      email: `${slugify(n.first)}.${slugify(n.last)}${i + 1}@demo.classclick`,
      phone: `+54 9 11 ${int(rng, 2000, 7999)}-${int(rng, 1000, 9999)}`,
      birth: iso(new Date(int(rng, 1990, 2016), int(rng, 0, 11), int(rng, 1, 28))),
      memberNo: `${opts.memberPrefix || 'S'}-${String(1000 + i + 1)}`,
      status,
      joined,
      familyId: null,
      activityIds: [],
      planId: null,
      notes: '',
      guardian: null,
    });
  }
  return list;
}

function makeFamilies(rng, people, prefix) {
  const families = [];
  let idx = 0;
  let f = 0;
  while (idx < people.length) {
    const size = rng() > 0.62 ? int(rng, 2, 3) : 1;
    const members = people.slice(idx, idx + size);
    if (members.length === 1 && rng() > 0.55 && families.length) {
      // attach solo member to an existing family instead of creating single-person groups
      families[families.length - 1].memberIds.push(members[0].id);
      members[0].familyId = families[families.length - 1].id;
      idx += 1;
      continue;
    }
    f += 1;
    const family = {
      id: `${prefix}f${f}`,
      name: `Grupo ${members[0].last}`,
      memberIds: members.map((m) => m.id),
      discount: size > 1 ? int(rng, 10, 25) : 0,
      status: 'Activo',
      created: members[0].joined,
    };
    members.forEach((m) => {
      m.familyId = family.id;
    });
    families.push(family);
    idx += size;
  }
  return families;
}

function chargeSet(rng, people, opts) {
  const charges = [];
  const payments = [];
  const periods = [
    { key: '2026-10', due: '2026-10-10', label: 'Octubre 2026' },
    { key: '2026-11', due: '2026-11-10', label: 'Noviembre 2026' },
    { key: '2026-12', due: '2026-12-10', label: 'Diciembre 2026' },
  ];
  let cid = 0;
  let pid = 0;
  people.forEach((p, pi) => {
    if (p.status === 'Inactivo') return;
    periods.forEach((period, mi) => {
      const base = opts.amount(p, pi, mi);
      const discount = p.familyId && mi === 0 ? Math.round(base * 0.1) : 0;
      const amount = base - discount;
      const roll = rng();
      let status = 'Pagado';
      let paid = amount;
      if (mi === 2 && roll > 0.55) {
        status = 'Pendiente';
        paid = 0;
      } else if (mi <= 1 && roll > 0.87) {
        status = 'Vencida';
        paid = 0;
      } else if (roll > 0.95) {
        status = 'Parcial';
        paid = Math.round(amount * 0.5);
      }
      cid += 1;
      const charge = {
        id: `c${cid}`,
        personId: p.id,
        concept: opts.concept,
        period: period.key,
        periodLabel: period.label,
        due: period.due,
        amount: base,
        discount,
        total: amount,
        paid,
        balance: amount - paid,
        status,
      };
      charges.push(charge);
      if (paid > 0) {
        pid += 1;
        payments.push({
          id: `pay${pid}`,
          personId: p.id,
          chargeIds: [charge.id],
          amount: paid,
          method: pick(rng, METHODS),
          date: iso(addDays(parseISO(period.due), -int(rng, 0, 6))),
          status: status === 'Parcial' ? 'Parcial' : 'Aprobado',
          ref: `MP-${int(rng, 100000, 999999)}`,
          concept: opts.concept,
        });
      }
    });
  });
  return { charges, payments };
}

function commonState(company) {
  return {
    company,
    notifications: [
      { id: 'n1', title: 'Cuotas de diciembre generadas', body: 'Se generaron las cuotas del período. Revisá los vencimientos antes de notificar.', date: '2026-12-01 09:12', audience: 'Administración', read: false, type: 'finanzas' },
      { id: 'n2', title: 'Nuevo comprobante para revisar', body: 'Se presentó un comprobante de transferencia pendiente de aprobación.', date: '2026-12-05 18:40', audience: 'Administración', read: false, type: 'pagos' },
      { id: 'n3', title: 'Actualización de horarios', body: 'Se modificó un horario de la semana. Los inscriptos recibieron el aviso.', date: '2026-12-04 11:05', audience: 'General', read: true, type: 'horarios' },
      { id: 'n4', title: 'Recordatorio de documentación', body: 'Hay legajos con documentación pendiente de carga.', date: '2026-12-03 08:20', audience: 'Administración', read: true, type: 'documentos' },
      { id: 'n5', title: 'Pago acreditado por Mercado Pago', body: 'Se acreditó un pago y se actualizó el saldo de la cuota.', date: '2026-12-02 16:32', audience: 'Administración', read: true, type: 'pagos' },
    ],
    audit: [
      { id: 'au1', date: '2026-12-07 18:22', actor: 'Admin. Demo', action: 'Pago registrado', entity: 'Cuota', detail: 'Registro manual de pago' },
      { id: 'au2', date: '2026-12-07 12:10', actor: 'Admin. Demo', action: 'Alta de persona', entity: 'Socio', detail: 'Inscripción creada' },
      { id: 'au3', date: '2026-12-06 09:45', actor: 'Admin. Demo', action: 'Cambio de estado', entity: 'Actividad', detail: 'Actividad activada' },
      { id: 'au4', date: '2026-12-05 17:02', actor: 'Sistema', action: 'Generación de cuotas', entity: 'Finanzas', detail: 'Período 2026-12' },
      { id: 'au5', date: '2026-12-04 10:31', actor: 'Admin. Demo', action: 'Edición de horario', entity: 'Horario', detail: 'Cambio de profesor' },
    ],
    settings: {
      dueDay: 10,
      lateFee: 1500,
      graceDays: 5,
      autoCharges: true,
      receiptRequired: true,
      notifyEmail: true,
      notifyPush: true,
    },
  };
}

function ensureMemberDebt(charges, payments, personId) {
  const own = charges.filter((c) => c.personId === personId);
  if (!own.length || own.some((c) => c.balance > 0)) return;
  const target = own.find((c) => c.period === '2026-12') || own[own.length - 1];
  target.paid = 0;
  target.balance = target.total;
  target.status = 'Pendiente';
  for (let i = payments.length - 1; i >= 0; i -= 1) {
    if (payments[i].chargeIds.includes(target.id)) payments.splice(i, 1);
  }
}

/* ---------------- Natatorios ---------------- */
function seedNatatorios() {
  const rng = seededRandom(20261208);
  const people = makePeople(rng, 26, 'np', { memberPrefix: 'SOC' });
  const families = makeFamilies(rng, people, 'n');
  const staff = [
    { id: 'nt1', name: 'Sofía Aguirre', role: 'Profesora', email: 'sofia.aguirre@demo.classclick', phone: '+54 9 11 4412-8890', status: 'Activo', credential: 'PROF-2041' },
    { id: 'nt2', name: 'Lucas Benítez', role: 'Profesor', email: 'lucas.benitez@demo.classclick', phone: '+54 9 11 5567-2210', status: 'Activo', credential: 'PROF-2042' },
    { id: 'nt3', name: 'Camila Sosa', role: 'Profesora', email: 'camila.sosa@demo.classclick', phone: '+54 9 11 3390-4471', status: 'Activo', credential: 'PROF-2043' },
    { id: 'nt4', name: 'Diego Peralta', role: 'Profesor', email: 'diego.peralta@demo.classclick', phone: '+54 9 11 6678-1120', status: 'Inactivo', credential: 'PROF-2044' },
  ];
  const pools = [
    { id: 'pl1', name: 'Pileta principal', type: 'Semiolímpica', dimensions: '25 × 12,5 m', capacity: 60, spaces: '6 andariveles', status: 'Activa' },
    { id: 'pl2', name: 'Pileta de enseñanza', type: 'Recreativa', dimensions: '12 × 8 m', capacity: 28, spaces: '4 andariveles', status: 'Activa' },
    { id: 'pl3', name: 'Vaso de hidromasaje', type: 'Rehabilitación', dimensions: '6 × 4 m', capacity: 12, spaces: 'Sin andariveles', status: 'Mantenimiento' },
  ];
  const levels = [
    { id: 'lv1', name: 'Inicial 1', order: 1, description: 'Adaptación al medio acuático' },
    { id: 'lv2', name: 'Inicial 2', order: 2, description: 'Flotación y respiración' },
    { id: 'lv3', name: 'Intermedio 1', order: 3, description: 'Desplazamientos y estilo libre' },
    { id: 'lv4', name: 'Intermedio 2', order: 4, description: 'Espalda y pecho' },
    { id: 'lv5', name: 'Avanzado', order: 5, description: 'Perfeccionamiento de cuatro estilos' },
  ];
  const activities = [
    { id: 'na1', name: 'Natación infantil', levelId: 'lv1', teacherId: 'nt1', days: [1, 3], time: '17:00', duration: 45, capacity: 12, poolId: 'pl2', status: 'Activa' },
    { id: 'na2', name: 'Natación infantil', levelId: 'lv2', teacherId: 'nt1', days: [2, 4], time: '18:00', duration: 45, capacity: 12, poolId: 'pl2', status: 'Activa' },
    { id: 'na3', name: 'Escuela de natación', levelId: 'lv3', teacherId: 'nt2', days: [1, 3], time: '19:00', duration: 60, capacity: 14, poolId: 'pl1', status: 'Activa' },
    { id: 'na4', name: 'Natación adultos', levelId: 'lv4', teacherId: 'nt3', days: [2, 4], time: '20:00', duration: 60, capacity: 16, poolId: 'pl1', status: 'Activa' },
    { id: 'na5', name: 'Acuagym', levelId: 'lv2', teacherId: 'nt3', days: [1, 5], time: '09:00', duration: 45, capacity: 18, poolId: 'pl2', status: 'Activa' },
    { id: 'na6', name: 'Perfeccionamiento', levelId: 'lv5', teacherId: 'nt2', days: [3, 5], time: '07:00', duration: 60, capacity: 10, poolId: 'pl1', status: 'Activa' },
    { id: 'na7', name: 'Matronatación', levelId: 'lv1', teacherId: 'nt1', days: [6], time: '10:00', duration: 40, capacity: 10, poolId: 'pl2', status: 'Activa' },
  ];
  const plans = [
    { id: 'npl1', name: 'Abono 2 veces por semana', price: 42000, period: 'mensual', activityCount: 2, status: 'Activo', description: 'Dos clases semanales + natación libre' },
    { id: 'npl2', name: 'Abono 3 veces por semana', price: 56000, period: 'mensual', activityCount: 3, status: 'Activo', description: 'Tres clases semanales + natación libre' },
    { id: 'npl3', name: 'Libre / full', price: 72000, period: 'mensual', activityCount: 6, status: 'Activo', description: 'Todas las actividades + natación libre' },
    { id: 'npl4', name: 'Acuagym adulto', price: 38000, period: 'mensual', activityCount: 1, status: 'Activo', description: 'Dos sesiones de acuagym' },
  ];
  people.forEach((p, i) => {
    const act = activities[i % 5];
    p.activityIds = [act.id];
    if (i % 3 === 0) p.activityIds.push(activities[(i + 2) % 5].id);
    const planByActivity = { na1: 'npl1', na2: 'npl1', na3: 'npl2', na4: 'npl2', na5: 'npl4', na6: 'npl3', na7: 'npl1' };
    p.planId = planByActivity[act.id] || 'npl1';
    if (p.birth && parseISO(p.birth).getFullYear() > 2010) {
      const guardian = people.find((x) => x.familyId === p.familyId && x.id !== p.id && parseISO(x.birth).getFullYear() <= 2010);
      p.guardian = guardian ? guardian.name : null;
    }
  });
  const contracts = people.map((p, i) => ({
    id: `nc${i + 1}`,
    personId: p.id,
    planId: p.planId,
    start: p.joined,
    end: null,
    amount: plans.find((pl) => pl.id === p.planId).price,
    status: p.status === 'Activo' ? 'Vigente' : 'Finalizada',
    activityIds: p.activityIds,
  }));
  const { charges, payments } = chargeSet(rng, people, {
    concept: 'Cuota mensual',
    amount: (p) => plans.find((pl) => pl.id === p.planId).price,
  });
  ensureMemberDebt(charges, payments, people[0].id);
  const schedule = [];
  activities.forEach((a) => {
    a.days.forEach((d) => {
      const [h, m] = a.time.split(':').map(Number);
      const end = new Date(2026, 0, 1, h, m + a.duration);
      schedule.push({
        id: `ns${schedule.length + 1}`,
        activityId: a.id,
        day: d,
        start: a.time,
        end: `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`,
        poolId: a.poolId,
        levelId: a.levelId,
        teacherId: a.teacherId,
        capacity: a.capacity,
        enrolled: 0,
        status: 'Activo',
      });
    });
  });
  schedule.forEach((s) => {
    s.enrolled = people.filter((p) => p.activityIds.includes(s.activityId) && p.status === 'Activo').length;
  });

  const assessmentLevels = ['lv1', 'lv2', 'lv3', 'lv4', 'lv5'];
  const assessments = people.slice(0, 12).map((p, i) => ({
    id: `nev${i + 1}`,
    personId: p.id,
    activityId: p.activityIds[0],
    teacherId: activities.find((a) => a.id === p.activityIds[0]).teacherId,
    date: iso(addDays(TODAY, -int(rng, 4, 40))),
    levelId: assessmentLevels[i % 5],
    score: int(rng, 6, 10),
    status: i < 8 ? 'Aprobada' : 'Pendiente',
    notes: i % 3 === 0 ? 'Buena flotación, falta trabajo de respiración.' : 'Progreso acorde al nivel.',
  }));
  const recoveries = people.slice(0, 7).map((p, i) => ({
    id: `nr${i + 1}`,
    personId: p.id,
    activityId: p.activityIds[0],
    originalDate: iso(addDays(TODAY, -int(rng, 3, 14))),
    date: iso(addDays(TODAY, int(rng, 1, 9))),
    motive: ['Viaje', 'Enfermedad', 'Trámite', 'Certamen'][i % 4],
    status: i < 4 ? 'Aprobada' : 'Pendiente',
  }));
  const trials = [
    { id: 'ntr1', name: 'Emilia Rossi', phone: '+54 9 11 5566-1122', activityId: 'na1', date: '2026-12-09', time: '17:00', status: 'Confirmada', paid: true, source: 'Instagram' },
    { id: 'ntr2', name: 'Bautista Ledesma', phone: '+54 9 11 4477-9988', activityId: 'na2', date: '2026-12-10', time: '18:00', status: 'Pendiente', paid: false, source: 'Recomendación' },
    { id: 'ntr3', name: 'Olivia Méndez', phone: '+54 9 11 3322-7766', activityId: 'na5', date: '2026-12-11', time: '09:00', status: 'Confirmada', paid: true, source: 'Web' },
    { id: 'ntr4', name: 'Felipe Duarte', phone: '+54 9 11 2211-4455', activityId: 'na3', date: '2026-12-11', time: '19:00', status: 'Cancelada', paid: false, source: 'Mostrador' },
    { id: 'ntr5', name: 'Mía Cabrera', phone: '+54 9 11 6655-3322', activityId: 'na7', date: '2026-12-12', time: '10:00', status: 'Pendiente', paid: false, source: 'Instagram' },
  ];
  const freeSwim = [
    { id: 'nfs1', poolId: 'pl1', date: '2026-12-09', start: '10:00', end: '12:00', slots: 24, booked: 11, status: 'Abierta' },
    { id: 'nfs2', poolId: 'pl1', date: '2026-12-09', start: '14:00', end: '16:00', slots: 24, booked: 20, status: 'Abierta' },
    { id: 'nfs3', poolId: 'pl2', date: '2026-12-10', start: '09:00', end: '11:00', slots: 16, booked: 16, status: 'Completa' },
    { id: 'nfs4', poolId: 'pl1', date: '2026-12-10', start: '18:00', end: '20:00', slots: 24, booked: 8, status: 'Abierta' },
    { id: 'nfs5', poolId: 'pl2', date: '2026-12-12', start: '11:00', end: '13:00', slots: 16, booked: 5, status: 'Abierta' },
  ];
  const access = people.slice(0, 14).map((p, i) => ({
    id: `nac${i + 1}`,
    personId: p.id,
    date: `2026-12-0${7 - Math.floor(i / 4)} ${String(8 + (i % 9)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`,
    result: i === 3 ? 'Rechazado' : i === 6 ? 'Advertencia' : 'Autorizado',
    reason: i === 3 ? 'Cuota vencida' : i === 6 ? 'Sin actividad asignada' : 'Acceso habilitado',
    method: i % 2 === 0 ? 'Credencial QR' : 'Lector NFC',
  }));
  const documents = people.slice(0, 18).map((p, i) => ({
    id: `nd${i + 1}`,
    personId: p.id,
    type: ['Apto médico', 'Autorización de imagen', 'DNI', 'Ficha de salud'][i % 4],
    status: i % 5 === 0 ? 'Pendiente' : i % 5 === 1 ? 'Vencida' : 'Aprobado',
    requested: iso(addDays(TODAY, -int(rng, 20, 90))),
    presented: i % 5 < 2 ? null : iso(addDays(TODAY, -int(rng, 1, 30))),
    expires: i % 5 === 1 ? '2026-10-30' : iso(addDays(TODAY, int(rng, 40, 300))),
  }));
  const events = [
    { id: 'ne1', title: 'Muestra de fin de año', date: '2026-12-19', time: '18:30', place: 'Pileta principal', capacity: 220, sold: 164, price: 0, status: 'Confirmada' },
    { id: 'ne2', title: 'Copa Acuario de natación', date: '2027-02-14', time: '09:00', place: 'Pileta semiolímpica', capacity: 90, sold: 38, price: 5000, status: 'En curso' },
  ];
  const announcements = [
    { id: 'nan1', title: 'Horarios de verano', body: 'A partir del 15 de diciembre se modifican los horarios de la tarde. Consultá tu grilla actualizada.', date: '2026-12-05', audience: 'Todos', status: 'Activa', hasImage: false },
    { id: 'nan2', title: 'Muestra de fin de año', body: 'Ya están abiertas las acreditaciones para la muestra anual en la pileta principal.', date: '2026-12-02', audience: 'Familias', status: 'Activa', hasImage: true },
    { id: 'nan3', title: 'Mantenimiento del vaso de hidromasaje', body: 'El vaso permanecerá fuera de servicio durante la primera semana de diciembre.', date: '2026-11-28', audience: 'Todos', status: 'Inactiva', hasImage: false },
  ];
  const state = {
    ...commonState({
      id: 'natatorios',
      name: 'Acuario Centro Acuático',
      slug: 'acuario-demo',
      vertical: 'Natatorios',
      site: 'Sede Belgrano',
      plan: 'Institucional',
      accent: '#06b6d4',
      address: 'Av. del Libertador 5420, CABA',
      phone: '+54 11 4788-2210',
      email: 'hola@acuario.demo',
    }),
    people,
    families,
    staff,
    pools,
    levels,
    activities,
    plans,
    contracts,
    charges,
    payments,
    schedule,
    assessments,
    recoveries,
    trials,
    freeSwim,
    access,
    attendance: [],
    documents,
    events,
    announcements,
    reservations: [
      { id: 'nres1', personId: 'np1', poolId: 'pl1', date: '2026-12-09', start: '14:00', end: '16:00', places: 2, status: 'Confirmada' },
      { id: 'nres2', personId: 'np1', poolId: 'pl1', date: '2026-12-10', start: '18:00', end: '20:00', places: 1, status: 'Confirmada' },
    ],
    me: null,
  };
  state.me = people[0];
  state.me.guardian = null;
  state.me.familyName = families.find((f) => f.id === state.me.familyId)?.name || '';
  return state;
}

/* ---------------- Deportiva ---------------- */
function seedDeportiva() {
  const rng = seededRandom(20261209);
  const people = makePeople(rng, 28, 'dp', { memberPrefix: 'ALU' });
  const families = makeFamilies(rng, people, 'd');
  const staff = [
    { id: 'dt1', name: 'Gustavo Ríos', role: 'Profesor', email: 'gustavo.rios@demo.classclick', phone: '+54 9 11 4412-1000', status: 'Activo', credential: 'PROF-101' },
    { id: 'dt2', name: 'Mariana Ledesma', role: 'Profesora', email: 'mariana.ledesma@demo.classclick', phone: '+54 9 11 5567-2000', status: 'Activo', credential: 'PROF-102' },
    { id: 'dt3', name: 'Bruno Casas', role: 'Profesor', email: 'bruno.casas@demo.classclick', phone: '+54 9 11 3390-3000', status: 'Activo', credential: 'PROF-103' },
    { id: 'dt4', name: 'Ana Villalba', role: 'Delegada', email: 'ana.villalba@demo.classclick', phone: '+54 9 11 6678-4000', status: 'Activo', credential: 'DEL-201' },
    { id: 'dt5', name: 'Hernán Ponce', role: 'Delegado', email: 'hernan.ponce@demo.classclick', phone: '+54 9 11 2211-5000', status: 'Inactivo', credential: 'DEL-202' },
  ];
  const courses = [
    { id: 'dc1', name: 'Fútbol infantil 2014', category: 'Fútbol', teacherId: 'dt1', days: [1, 3], time: '17:30', duration: 60, capacity: 22, status: 'Activo', fee: 28000 },
    { id: 'dc2', name: 'Fútbol juvenil 2010', category: 'Fútbol', teacherId: 'dt1', days: [2, 4], time: '19:00', duration: 75, capacity: 24, status: 'Activo', fee: 30000 },
    { id: 'dc3', name: 'Básquet formativo', category: 'Básquet', teacherId: 'dt2', days: [1, 3], time: '18:30', duration: 75, capacity: 18, status: 'Activo', fee: 29000 },
    { id: 'dc4', name: 'Vóley femenino', category: 'Vóley', teacherId: 'dt2', days: [2, 4], time: '20:00', duration: 75, capacity: 20, status: 'Activo', fee: 29000 },
    { id: 'dc5', name: 'Hockey sub 16', category: 'Hockey', teacherId: 'dt3', days: [3, 5], time: '18:00', duration: 90, capacity: 18, status: 'Activo', fee: 32000 },
    { id: 'dc6', name: 'Escuelita de fútbol', category: 'Fútbol', teacherId: 'dt3', days: [6], time: '10:00', duration: 60, capacity: 26, status: 'Activo', fee: 24000 },
  ];
  people.forEach((p, i) => {
    const course = courses[i % courses.length];
    p.activityIds = [course.id];
    if (i % 4 === 0) p.activityIds.push(courses[(i + 3) % courses.length].id);
    p.planId = course.fee > 30000 ? 'dpl3' : course.fee > 27000 ? 'dpl2' : 'dpl1';
    p.courseId = course.id;
    if (p.birth && parseISO(p.birth).getFullYear() > 2010) {
      const guardian = people.find((x) => x.familyId === p.familyId && x.id !== p.id && parseISO(x.birth).getFullYear() <= 2010);
      p.guardian = guardian ? guardian.name : null;
    }
  });
  const plans = [
    { id: 'dpl1', name: 'Cuota escuelita', price: 24000, period: 'mensual', status: 'Activo', description: 'Una clase semanal' },
    { id: 'dpl2', name: 'Cuota 2 actividades', price: 29000, period: 'mensual', status: 'Activo', description: 'Dos clases semanales' },
    { id: 'dpl3', name: 'Cuota 3 actividades', price: 34000, period: 'mensual', status: 'Activo', description: 'Tres clases semanales' },
  ];
  const { charges, payments } = chargeSet(rng, people, {
    concept: 'Cuota de curso',
    amount: (p) => plans.find((pl) => pl.id === p.planId).price,
  });
  ensureMemberDebt(charges, payments, people[1].id);
  const schedule = [];
  courses.forEach((c) => {
    c.days.forEach((d) => {
      const [h, m] = c.time.split(':').map(Number);
      const end = new Date(2026, 0, 1, h, m + c.duration);
      schedule.push({
        id: `ds${schedule.length + 1}`,
        activityId: c.id,
        day: d,
        start: c.time,
        end: `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`,
        teacherId: c.teacherId,
        capacity: c.capacity,
        enrolled: people.filter((p) => p.activityIds.includes(c.id) && p.status === 'Activo').length,
        status: 'Activo',
      });
    });
  });
  const paymentsVar = payments;
  const documents = people.slice(0, 20).map((p, i) => ({
    id: `dd${i + 1}`,
    personId: p.id,
    type: ['Ficha médica', 'Autorización de imagen', 'DNI', 'Certificado de aptitud'][i % 4],
    status: i % 6 === 0 ? 'Pendiente' : i % 6 === 1 ? 'Vencida' : 'Aprobado',
    requested: iso(addDays(TODAY, -int(rng, 15, 80))),
    presented: i % 6 < 2 ? null : iso(addDays(TODAY, -int(rng, 1, 25))),
    expires: i % 6 === 1 ? '2026-11-01' : iso(addDays(TODAY, int(rng, 30, 260))),
  }));
  const events = [
    { id: 'de1', title: 'Torneo de fin de año', date: '2026-12-15', time: '09:00', place: 'Predio San Martín', capacity: 300, sold: 210, price: 0, status: 'Confirmada' },
    { id: 'de2', title: 'Cena de premiación', date: '2026-12-20', time: '21:00', place: 'Salón principal', capacity: 180, sold: 96, price: 18000, status: 'En curso' },
  ];
  const clothing = [
    { id: 'dcl1', name: 'Camiseta oficial', category: 'Indumentaria', price: 32000, stock: 42, status: 'Activo' },
    { id: 'dcl2', name: 'Short de juego', category: 'Indumentaria', price: 24000, stock: 38, status: 'Activo' },
    { id: 'dcl3', name: 'Campera institucional', category: 'Abrigo', price: 58000, stock: 12, status: 'Activo' },
    { id: 'dcl4', name: 'Bolso deportivo', category: 'Accesorios', price: 27000, stock: 0, status: 'Sin stock' },
  ];
  const announcements = [
    { id: 'dan1', title: 'Inscripciones abiertas 2027', body: 'Ya podés reservar la vacante para la temporada 2027 en todas las categorías.', date: '2026-12-04', audience: 'Todos', status: 'Activa', hasImage: true },
    { id: 'dan2', title: 'Cambio de horario de básquet', body: 'El entrenamiento del miércoles pasa a las 18:30 en el gimnasio principal.', date: '2026-12-01', audience: 'Básquet', status: 'Activa', hasImage: false },
  ];
  const siblings = people.slice(3, 6).map((p, i) => ({
    id: `dsb${i + 1}`,
    requester: people[i].name,
    target: p.name,
    date: iso(addDays(TODAY, -int(rng, 1, 10))),
    status: i === 0 ? 'Pendiente' : 'Aprobada',
  }));
  const state = {
    ...commonState({
      id: 'deportiva',
      name: 'Club Atlético San Martín',
      slug: 'san-martin-demo',
      vertical: 'Deportiva',
      site: 'Sede Central',
      plan: 'Pro',
      accent: '#00a884',
      address: 'Av. San Martín 1850, Morón',
      phone: '+54 11 4489-3300',
      email: 'info@clubsanmartin.demo',
    }),
    people,
    families,
    staff,
    activities: courses,
    courses,
    plans,
    charges,
    payments: paymentsVar,
    schedule,
    documents,
    events,
    clothing,
    announcements,
    siblings,
    sponsors: [
      { id: 'dsp1', name: 'Deportes del Oeste', order: 1, status: 'Activo' },
      { id: 'dsp2', name: 'Nutrición Integral', order: 2, status: 'Activo' },
      { id: 'dsp3', name: 'Seguros Rivadavia', order: 3, status: 'Inactivo' },
    ],
    access: people.slice(0, 12).map((p, i) => ({
      id: `dac${i + 1}`,
      personId: p.id,
      date: `2026-12-0${7 - Math.floor(i / 4)} ${String(17 + (i % 4)).padStart(2, '0')}:${String((i * 9) % 60).padStart(2, '0')}`,
      result: i === 2 ? 'Rechazado' : 'Autorizado',
      reason: i === 2 ? 'Cuota vencida' : 'Credencial habilitada',
      method: i % 2 ? 'Credencial QR' : 'Lector NFC',
    })),
    attendance: [],
    me: null,
  };
  state.me = people[1];
  state.me.familyName = families.find((f) => f.id === state.me.familyId)?.name || '';
  return state;
}

/* ---------------- Educativa ---------------- */
function seedEducativa() {
  const rng = seededRandom(20261210);
  const people = makePeople(rng, 30, 'ep', { memberPrefix: 'LEG' });
  const families = makeFamilies(rng, people, 'e');
  const staff = [
    { id: 'et1', name: 'Patricia Salas', role: 'Docente', email: 'patricia.salas@demo.classclick', phone: '+54 9 11 4412-7700', status: 'Activo', legajo: 'DOC-001' },
    { id: 'et2', name: 'Ricardo Vega', role: 'Docente', email: 'ricardo.vega@demo.classclick', phone: '+54 9 11 5567-7701', status: 'Activo', legajo: 'DOC-002' },
    { id: 'et3', name: 'Laura Miranda', role: 'Docente', email: 'laura.miranda@demo.classclick', phone: '+54 9 11 3390-7702', status: 'Activo', legajo: 'DOC-003' },
    { id: 'et4', name: 'Julián Costa', role: 'Administrativo', email: 'julian.costa@demo.classclick', phone: '+54 9 11 6678-7703', status: 'Activo', legajo: 'ADM-010' },
    { id: 'et5', name: 'Silvia Romero', role: 'Directora', email: 'silvia.romero@demo.classclick', phone: '+54 9 11 2211-7704', status: 'Activo', legajo: 'DIR-001' },
  ];
  const formations = [
    { id: 'ef1', name: 'Profesorado de Educación Física', type: 'Carrera', category: 'Superior', duration: '4 años', modality: 'Presencial', price: 68000, enrollmentFee: 35000, status: 'Activa' },
    { id: 'ef2', name: 'Tecnicatura en Deporte', type: 'Carrera', category: 'Superior', duration: '3 años', modality: 'Presencial', price: 62000, enrollmentFee: 30000, status: 'Activa' },
    { id: 'ef3', name: 'Curso de Arbitraje', type: 'Curso', category: 'Extensión', duration: '8 semanas', modality: 'Híbrido', price: 42000, enrollmentFee: 0, status: 'Activa' },
    { id: 'ef4', name: 'Taller de Recreación', type: 'Taller', category: 'Extensión', duration: '6 semanas', modality: 'Presencial', price: 28000, enrollmentFee: 0, status: 'Activa' },
    { id: 'ef5', name: 'Especialización en Entrenamiento', type: 'Posgrado', category: 'Superior', duration: '1 año', modality: 'Híbrido', price: 96000, enrollmentFee: 45000, status: 'Activa' },
  ];
  const commissions = [
    { id: 'ec1', formationId: 'ef1', name: '1° Año · Comisión A', teacherId: 'et1', schedule: 'Lun y Mié 18:00', start: '2026-03-02', end: '2026-12-18', capacity: 32, enrolled: 28, status: 'Activa' },
    { id: 'ec2', formationId: 'ef1', name: '2° Año · Comisión A', teacherId: 'et2', schedule: 'Mar y Jue 18:00', start: '2026-03-02', end: '2026-12-18', capacity: 30, enrolled: 24, status: 'Activa' },
    { id: 'ec3', formationId: 'ef2', name: '1° Año · Comisión B', teacherId: 'et3', schedule: 'Sáb 09:00', start: '2026-03-06', end: '2026-12-12', capacity: 28, enrolled: 26, status: 'Activa' },
    { id: 'ec4', formationId: 'ef3', name: 'Arbitraje · Cohorte 8', teacherId: 'et2', schedule: 'Sáb 11:00', start: '2026-08-08', end: '2026-10-03', capacity: 40, enrolled: 33, status: 'Activa' },
    { id: 'ec5', formationId: 'ef4', name: 'Recreación · Verano', teacherId: 'et3', schedule: 'Sáb 10:00', start: '2026-11-07', end: '2026-12-19', capacity: 24, enrolled: 19, status: 'Activa' },
  ];
  people.forEach((p, i) => {
    const c = commissions[i % commissions.length];
    p.activityIds = [c.id];
    p.commissionId = c.id;
    p.formationId = c.formationId;
    p.planId = formations.find((f) => f.id === c.formationId).id;
    p.career = formations.find((f) => f.id === c.formationId).name;
    p.year = Number(c.name[0]) || 1;
    if (p.birth && parseISO(p.birth).getFullYear() > 2010) {
      const guardian = people.find((x) => x.familyId === p.familyId && x.id !== p.id && parseISO(x.birth).getFullYear() <= 2010);
      p.guardian = guardian ? guardian.name : null;
    }
  });
  const { charges, payments } = chargeSet(rng, people, {
    concept: 'Cuota de formación',
    amount: (p) => formations.find((f) => f.id === p.planId)?.price || 68000,
  });
  ensureMemberDebt(charges, payments, people[2].id);
  const subjects = [
    { id: 'es1', name: 'Anatomía funcional', formationId: 'ef1', year: 1, hours: 96, status: 'Activa' },
    { id: 'es2', name: 'Didáctica de la Educación Física', formationId: 'ef1', year: 1, hours: 96, status: 'Activa' },
    { id: 'es3', name: 'Fisiología del ejercicio', formationId: 'ef1', year: 2, hours: 80, status: 'Activa' },
    { id: 'es4', name: 'Entrenamiento deportivo', formationId: 'ef2', year: 1, hours: 72, status: 'Activa' },
    { id: 'es5', name: 'Reglamento y arbitraje', formationId: 'ef3', year: 1, hours: 48, status: 'Activa' },
    { id: 'es6', name: 'Recreación y tiempo libre', formationId: 'ef4', year: 1, hours: 40, status: 'Activa' },
  ];
  const grades = people.slice(0, 18).map((p, i) => ({
    id: `eg${i + 1}`,
    personId: p.id,
    commissionId: p.commissionId,
    subjectId: subjects[i % subjects.length].id,
    exam: ['Parcial 1', 'Parcial 2', 'Trabajo práctico', 'Final'][i % 4],
    grade: int(rng, 4, 10),
    status: i % 9 === 0 ? 'Pendiente' : 'Aprobado',
    date: iso(addDays(TODAY, -int(rng, 5, 60))),
  }));
  const certificates = people.slice(0, 9).map((p, i) => ({
    id: `ecert${i + 1}`,
    personId: p.id,
    type: ['Certificado de alumno regular', 'Constancia de cursada', 'Título', 'Analítico'][i % 4],
    formationId: p.formationId,
    amount: i % 2 ? 0 : 8000,
    status: ['Aprobada', 'Pendiente', 'Emitida'][i % 3],
    requested: iso(addDays(TODAY, -int(rng, 2, 30))),
  }));
  const state = {
    ...commonState({
      id: 'educativa',
      name: 'Instituto Educativo Belgrano',
      slug: 'belgrano-demo',
      vertical: 'Educativa',
      site: 'Sede Central',
      plan: 'Institucional',
      accent: '#0b7ff0',
      address: 'Av. Cabildo 2210, CABA',
      phone: '+54 11 4780-9900',
      email: 'secretaria@belgrano.demo',
    }),
    people,
    families,
    staff,
    formations,
    activities: commissions,
    commissions,
    subjects,
    grades,
    certificates,
    plans: formations.map((f) => ({ id: f.id, name: f.name, price: f.price, period: 'mensual', status: f.status, description: `${f.type} · ${f.duration}` })),
    charges,
    payments,
    schedule: commissions.map((c, i) => ({
      id: `es${i + 1}`,
      activityId: c.id,
      day: (i % 5) + 1,
      start: c.schedule.includes('18:00') ? '18:00' : '09:00',
      end: c.schedule.includes('18:00') ? '22:00' : '13:00',
      teacherId: c.teacherId,
      capacity: c.capacity,
      enrolled: c.enrolled,
      status: 'Activo',
    })),
    documents: people.slice(0, 16).map((p, i) => ({
      id: `ed${i + 1}`,
      personId: p.id,
      type: ['DNI', 'Título secundario', 'Ficha médica', 'Autorización'][i % 4],
      status: i % 5 === 0 ? 'Pendiente' : i % 5 === 1 ? 'Vencida' : 'Aprobado',
      requested: iso(addDays(TODAY, -int(rng, 10, 70))),
      presented: i % 5 < 2 ? null : iso(addDays(TODAY, -int(rng, 1, 20))),
      expires: iso(addDays(TODAY, int(rng, 60, 400))),
    })),
    events: [
      { id: 'ee1', title: 'Acto de colación', date: '2026-12-18', time: '19:00', place: 'Auditorio principal', capacity: 260, sold: 198, price: 0, status: 'Confirmada' },
      { id: 'ee2', title: 'Jornada de actualización docente', date: '2027-02-20', time: '09:00', place: 'Aula magna', capacity: 120, sold: 44, price: 12000, status: 'En curso' },
    ],
    announcements: [
      { id: 'ean1', title: 'Mesa de finales de diciembre', body: 'Ya está disponible el calendario de mesas para todas las carreras.', date: '2026-12-06', audience: 'Estudiantes', status: 'Activa', hasImage: false },
      { id: 'ean2', title: 'Actualización de legajos', body: 'Recordá completar la documentación pendiente antes del cierre del ciclo.', date: '2026-12-02', audience: 'Todos', status: 'Activa', hasImage: false },
    ],
    access: people.slice(0, 10).map((p, i) => ({
      id: `eac${i + 1}`,
      personId: p.id,
      date: `2026-12-0${7 - Math.floor(i / 5)} ${String(8 + (i % 9)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`,
      result: 'Autorizado',
      reason: 'Credencial habilitada',
      method: 'Credencial QR',
    })),
    attendance: people.slice(0, 12).map((p, i) => ({
      id: `eatt${i + 1}`,
      personId: p.id,
      activityId: p.commissionId,
      date: iso(addDays(TODAY, -(i % 5))),
      status: ['Presente', 'Presente', 'Ausente', 'Tarde', 'Justificado'][i % 5],
    })),
    me: null,
  };
  state.me = people[2];
  state.me.familyName = families.find((f) => f.id === state.me.familyId)?.name || '';
  state.me.career = formations.find((f) => f.id === state.me.formationId)?.name;
  return state;
}

/* ---------------- Fitness ---------------- */
function seedFitness() {
  const rng = seededRandom(20261211);
  const people = makePeople(rng, 24, 'fp', { memberPrefix: 'SOC' });
  const families = makeFamilies(rng, people, 'f');
  const staff = [
    { id: 'ft1', name: 'Ramiro Quiroga', role: 'Profesor', email: 'ramiro.quiroga@demo.classclick', phone: '+54 9 11 4412-6600', status: 'Activo' },
    { id: 'ft2', name: 'Belén Navarro', role: 'Profesora', email: 'belen.navarro@demo.classclick', phone: '+54 9 11 5567-6601', status: 'Activo' },
    { id: 'ft3', name: 'Iván Sosa', role: 'Profesor', email: 'ivan.sosa@demo.classclick', phone: '+54 9 11 3390-6602', status: 'Activo' },
    { id: 'ft4', name: 'Carla Domínguez', role: 'Recepción', email: 'carla.dominguez@demo.classclick', phone: '+54 9 11 6678-6603', status: 'Activo' },
  ];
  const modalities = [
    { id: 'fm1', name: 'Musculación', status: 'Activa', plans: 3, order: 1 },
    { id: 'fm2', name: 'Funcional', status: 'Activa', plans: 2, order: 2 },
    { id: 'fm3', name: 'Cross Training', status: 'Activa', plans: 2, order: 3 },
    { id: 'fm4', name: 'Yoga', status: 'Activa', plans: 1, order: 4 },
    { id: 'fm5', name: 'Spinning', status: 'Activa', plans: 2, order: 5 },
    { id: 'fm6', name: 'Pilates', status: 'Inactiva', plans: 1, order: 6 },
  ];
  const plans = [
    { id: 'fpl1', name: 'Libre musculación', price: 36000, type: 'Mensual', modalityIds: ['fm1'], status: 'Activo', description: 'Acceso libre al salón' },
    { id: 'fpl2', name: 'Full 3 actividades', price: 52000, type: 'Mensual', modalityIds: ['fm1', 'fm2', 'fm3'], status: 'Activo', description: 'Tres actividades a elección' },
    { id: 'fpl3', name: 'Full ilimitado', price: 64000, type: 'Mensual', modalityIds: ['fm1', 'fm2', 'fm3', 'fm4', 'fm5'], status: 'Activo', description: 'Todas las actividades y horarios' },
    { id: 'fpl4', name: 'Pase diario', price: 6500, type: 'Diario', modalityIds: ['fm1'], status: 'Activo', description: 'Un día de acceso' },
  ];
  const schedules = [
    { id: 'fs1', modalityId: 'fm2', day: 1, start: '07:00', end: '08:00', teacherId: 'ft1', capacity: 20, waitlist: 4, status: 'Activo' },
    { id: 'fs2', modalityId: 'fm1', day: 1, start: '18:00', end: '20:00', teacherId: 'ft3', capacity: 40, waitlist: 0, status: 'Activo' },
    { id: 'fs3', modalityId: 'fm3', day: 2, start: '19:00', end: '20:00', teacherId: 'ft1', capacity: 16, waitlist: 6, status: 'Activo' },
    { id: 'fs4', modalityId: 'fm4', day: 3, start: '09:00', end: '10:00', teacherId: 'ft2', capacity: 14, waitlist: 1, status: 'Activo' },
    { id: 'fs5', modalityId: 'fm5', day: 4, start: '18:30', end: '19:20', teacherId: 'ft2', capacity: 18, waitlist: 2, status: 'Activo' },
    { id: 'fs6', modalityId: 'fm2', day: 5, start: '07:00', end: '08:00', teacherId: 'ft1', capacity: 20, waitlist: 0, status: 'Activo' },
    { id: 'fs7', modalityId: 'fm3', day: 6, start: '10:00', end: '11:00', teacherId: 'ft3', capacity: 16, waitlist: 0, status: 'Activo' },
  ];
  people.forEach((p, i) => {
    const plan = plans[i % 3];
    p.planId = plan.id;
    p.activityIds = plan.modalityIds;
    p.membershipId = `fmem${i + 1}`;
    p.memberNo = `SOC-${2100 + i}`;
  });
  const memberships = people.map((p, i) => ({
    id: p.membershipId,
    personId: p.id,
    planId: p.planId,
    start: iso(addDays(TODAY, -int(rng, 20, 400))),
    end: iso(addDays(TODAY, int(rng, 5, 120))),
    status: i % 11 === 0 ? 'Suspendida' : 'Activa',
    covers: plans.find((pl) => pl.id === p.planId).modalityIds,
    scheduleId: schedules[i % schedules.length].id,
    pendingSchedule: i % 8 === 0,
    cancellation: i % 13 === 0,
  }));
  const { charges, payments } = chargeSet(rng, people, {
    concept: 'Cuota de membresía',
    amount: (p) => plans.find((pl) => pl.id === p.planId).price,
  });
  ensureMemberDebt(charges, payments, people[5].id);
  const attendance = people.slice(0, 16).map((p, i) => ({
    id: `fatt${i + 1}`,
    personId: p.id,
    scheduleId: schedules[i % schedules.length].id,
    date: iso(addDays(TODAY, -(i % 6))),
    method: i % 2 ? 'Credencial QR' : 'Recepción',
    result: i % 9 === 0 ? 'Rechazado' : 'Ingreso',
  }));
  const waitlist = [
    { id: 'fw1', position: 1, personId: 'fp4', scheduleId: 'fs3', requested: '2026-12-05 09:12', status: 'Pendiente' },
    { id: 'fw2', position: 2, personId: 'fp7', scheduleId: 'fs3', requested: '2026-12-05 11:40', status: 'Pendiente' },
    { id: 'fw3', position: 3, personId: 'fp11', scheduleId: 'fs3', requested: '2026-12-06 08:02', status: 'Pendiente' },
    { id: 'fw4', position: 1, personId: 'fp2', scheduleId: 'fs1', requested: '2026-12-04 17:30', status: 'Aceptada' },
    { id: 'fw5', position: 2, personId: 'fp9', scheduleId: 'fs1', requested: '2026-12-06 12:11', status: 'Pendiente' },
  ];
  const overrides = [
    { id: 'fo1', personId: 'fp5', scheduleId: 'fs3', original: 16, places: 2, author: 'Admin. Demo', reason: 'Socio con discapacidad motriz', status: 'Aprobado' },
    { id: 'fo2', personId: 'fp8', scheduleId: 'fs1', original: 20, places: 1, author: 'Admin. Demo', reason: 'Reprogramación autorizada', status: 'Aprobado' },
  ];
  const state = {
    ...commonState({
      id: 'fitness',
      name: 'Estación Fitness Palermo',
      slug: 'estacion-demo',
      vertical: 'Fitness',
      site: 'Sede Palermo',
      plan: 'Pro',
      accent: '#7c3aed',
      address: 'Gorriti 4820, CABA',
      phone: '+54 11 4832-1100',
      email: 'hola@estacionfitness.demo',
    }),
    people,
    families,
    staff,
    modalities,
    plans,
    schedules,
    memberships,
    charges,
    payments,
    attendance,
    waitlist,
    overrides,
    documents: people.slice(0, 14).map((p, i) => ({
      id: `fd${i + 1}`,
      personId: p.id,
      type: ['Apto físico', 'Autorización', 'DNI'][i % 3],
      status: i % 5 === 0 ? 'Pendiente' : i % 7 === 0 ? 'Vencida' : 'Aprobado',
      requested: iso(addDays(TODAY, -int(rng, 10, 60))),
      presented: i % 5 === 0 ? null : iso(addDays(TODAY, -int(rng, 1, 20))),
      expires: iso(addDays(TODAY, int(rng, 20, 300))),
    })),
    events: [],
    access: attendance.map((a, i) => ({
      id: `fac${i + 1}`,
      personId: a.personId,
      date: `${a.date} 0${7 + (i % 3)}:${String((i * 11) % 60).padStart(2, '0')}`,
      result: a.result === 'Ingreso' ? 'Autorizado' : 'Rechazado',
      reason: a.result === 'Ingreso' ? 'Membresía activa' : 'Membresía suspendida',
      method: a.method,
    })),
    me: null,
  };
  state.me = people[5];
  state.me.membership = memberships[5];
  state.me.plan = plans.find((p) => p.id === state.me.planId);
  state.me.familyName = families.find((f) => f.id === state.me.familyId)?.name || '';
  return state;
}

export const seeds = {
  natatorios: seedNatatorios,
  deportiva: seedDeportiva,
  educativa: seedEducativa,
  fitness: seedFitness,
};

export const VERTICALS = {
  natatorios: { label: 'Natatorios', member: 'Socio', admin: 'Administrador', accent: '#06b6d4', demoCompany: 'Acuario Centro Acuático' },
  deportiva: { label: 'Deportiva', member: 'Alumno', admin: 'Administrador', accent: '#00a884', demoCompany: 'Club Atlético San Martín' },
  educativa: { label: 'Educativa', member: 'Alumno', admin: 'Administrador', accent: '#0b7ff0', demoCompany: 'Instituto Educativo Belgrano' },
  fitness: { label: 'Fitness', member: 'Socio', admin: 'Administrador', accent: '#7c3aed', demoCompany: 'Estación Fitness Palermo' },
};
