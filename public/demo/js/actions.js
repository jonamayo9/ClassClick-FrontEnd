/* ---------------- Generic creators ---------------- */
const CREATORS = {
  'new-pool': { title: 'Nueva pileta', collection: 'pools', fields: [['name', 'Nombre', 'text', true], ['type', 'Tipo', 'text'], ['dimensions', 'Dimensiones', 'text'], ['capacity', 'Capacidad', 'number']], base: { status: 'Activa', spaces: '—' } },
  'new-activity': { title: 'Nueva actividad', collection: 'activities', fields: [['name', 'Nombre', 'text', true], ['levelId', 'Nivel', 'levels'], ['teacherId', 'Profesor', 'staff'], ['time', 'Horario', 'time'], ['capacity', 'Cupo', 'number']], base: { days: [1, 3], duration: 60, status: 'Activa', poolId: 'pl1' } },
  'new-staff': { title: 'Nuevo personal', collection: 'staff', fields: [['name', 'Nombre', 'text', true], ['role', 'Rol', 'text'], ['email', 'Email', 'email'], ['phone', 'Teléfono', 'text']], base: { status: 'Activo', credential: 'DEMO' } },
  'new-schedule': { title: 'Nuevo horario', collection: 'schedule', fields: [['activityId', 'Actividad', 'activities'], ['day', 'Día', 'day'], ['start', 'Inicio', 'time'], ['end', 'Fin', 'time'], ['capacity', 'Cupo', 'number']], base: { enrolled: 0, status: 'Activo' } },
  'new-recovery': { title: 'Nueva recuperación', collection: 'recoveries', fields: [['personId', 'Socio', 'people'], ['activityId', 'Actividad', 'activities'], ['date', 'Fecha de recuperación', 'date'], ['motive', 'Motivo', 'text']], base: { originalDate: DEMO_TODAY, status: 'Pendiente' } },
  'new-trial': { title: 'Nueva clase de prueba', collection: 'trials', fields: [['name', 'Interesado', 'text', true], ['phone', 'Teléfono', 'text'], ['activityId', 'Actividad', 'activities'], ['date', 'Fecha', 'date'], ['time', 'Horario', 'time']], base: { status: 'Pendiente', paid: false, source: 'Demo' } },
  'new-plan': { title: 'Nuevo plan', collection: 'plans', fields: [['name', 'Nombre', 'text', true], ['price', 'Precio', 'number'], ['period', 'Período', 'text'], ['description', 'Descripción', 'text']], base: { status: 'Activo', activityCount: 2, modalityIds: [] } },
  'new-course': { title: 'Nuevo curso', collection: 'courses', fields: [['name', 'Nombre', 'text', true], ['category', 'Categoría', 'text'], ['teacherId', 'Profesor', 'staff'], ['time', 'Horario', 'time'], ['capacity', 'Cupo', 'number'], ['fee', 'Cuota', 'number']], base: { days: [1, 3], duration: 60, status: 'Activo' } },
  'new-event': { title: 'Nuevo evento', collection: 'events', fields: [['title', 'Título', 'text', true], ['date', 'Fecha', 'date'], ['time', 'Horario', 'time'], ['place', 'Lugar', 'text'], ['capacity', 'Capacidad', 'number']], base: { sold: 0, price: 0, status: 'En curso' } },
  'new-announcement': { title: 'Nueva novedad', collection: 'announcements', fields: [['title', 'Título', 'text', true], ['body', 'Contenido', 'textarea'], ['audience', 'Alcance', 'text']], base: { status: 'Activa', date: DEMO_TODAY, hasImage: false } },
  'new-product': { title: 'Nuevo producto', collection: 'clothing', fields: [['name', 'Producto', 'text', true], ['category', 'Categoría', 'text'], ['price', 'Precio', 'number'], ['stock', 'Stock', 'number']], base: { status: 'Activo' } },
  'new-formation': { title: 'Nueva formación', collection: 'formations', fields: [['name', 'Nombre', 'text', true], ['type', 'Tipo', 'text'], ['duration', 'Duración', 'text'], ['modality', 'Modalidad', 'text'], ['price', 'Precio', 'number']], base: { status: 'Activa', category: 'Superior', enrollmentFee: 0 } },
  'new-commission': { title: 'Nueva comisión', collection: 'commissions', fields: [['name', 'Nombre', 'text', true], ['formationId', 'Formación', 'formations'], ['teacherId', 'Docente', 'staff'], ['schedule', 'Cursada', 'text'], ['capacity', 'Cupo', 'number']], base: { enrolled: 0, status: 'Activa', start: DEMO_TODAY, end: '2027-06-30' } },
  'new-modality': { title: 'Nueva modalidad', collection: 'modalities', fields: [['name', 'Nombre', 'text', true], ['plans', 'Planes', 'number']], base: { status: 'Activa', order: 7 } },
  'new-membership': { title: 'Nueva membresía', collection: 'memberships', fields: [['personId', 'Socio', 'people'], ['planId', 'Plan', 'plans'], ['start', 'Inicio', 'date'], ['end', 'Fin', 'date']], base: { status: 'Activa', covers: ['fm1'], scheduleId: 'fs1' } },
  'new-fit-schedule': { title: 'Nuevo horario', collection: 'schedules', fields: [['modalityId', 'Modalidad', 'modalities'], ['day', 'Día', 'day'], ['start', 'Inicio', 'time'], ['end', 'Fin', 'time'], ['teacherId', 'Profesor', 'staff'], ['capacity', 'Cupo', 'number']], base: { waitlist: 0, status: 'Activo' } },
  'new-assessment': { title: 'Nueva evaluación', collection: 'assessments', fields: [['personId', 'Socio', 'people'], ['levelId', 'Nivel', 'levels'], ['score', 'Nota', 'number'], ['notes', 'Observaciones', 'textarea']], base: { status: 'Pendiente', date: DEMO_TODAY, activityId: 'na1', teacherId: 'nt1' } },
  'new-free-swim': { title: 'Nueva franja', collection: 'freeSwim', fields: [['date', 'Fecha', 'date'], ['start', 'Inicio', 'time'], ['end', 'Fin', 'time'], ['slots', 'Lugares', 'number']], base: { booked: 0, status: 'Abierta', poolId: 'pl1' } },
  'new-discount': { title: 'Nuevo descuento', collection: 'discounts', fields: [['personId', 'Socio', 'people'], ['value', 'Valor (%)', 'number'], ['type', 'Tipo', 'text']], base: { status: 'Activa', from: DEMO_TODAY, to: '2026-12-31' } },
  'new-override': { title: 'Nuevo sobrecupo', collection: 'overrides', fields: [['personId', 'Socio', 'people'], ['scheduleId', 'Horario', 'schedules'], ['places', 'Lugares', 'number'], ['reason', 'Motivo', 'text']], base: { status: 'Aprobado', original: 16, author: 'Admin. Demo' } },
  'new-balance': { title: 'Registrar crédito', collection: null, fields: [['personId', 'Socio', 'people'], ['amount', 'Importe', 'number'], ['origin', 'Origen', 'text']], base: {} },
  'new-charge-type': { title: 'Nuevo tipo de cuota', collection: null, fields: [['name', 'Nombre', 'text'], ['amount', 'Monto', 'number'], ['lateFee', 'Mora', 'number']], base: {} },
  'new-cert-type': { title: 'Nuevo tipo de certificado', collection: null, fields: [['name', 'Nombre', 'text'], ['amount', 'Importe', 'number']], base: {} },
  'new-tramite': { title: 'Nuevo trámite', collection: 'certificates', fields: [['personId', 'Alumno', 'people'], ['type', 'Trámite', 'text'], ['amount', 'Importe', 'number']], base: { status: 'Pendiente', requested: DEMO_TODAY, formationId: 'ef1' } },
};

function creatorOptions(state, kind) {
  const map = {
    levels: state.levels || [],
    staff: state.staff || [],
    activities: state.activities || state.courses || state.commissions || [],
    people: state.people || [],
    plans: state.plans || [],
    formations: state.formations || [],
    modalities: state.modalities || [],
    schedules: state.schedules || state.schedule || [],
  };
  return (map[kind] || []).slice(0, 40).map((x) => [x.id, x.name || `${x.start} ${x.end}`]);
}

function openCreator(state, act, refresh) {
  const cfg = CREATORS[act];
  if (!cfg) return;
  const form = cfg.fields
    .map(([key, label, type, required]) => {
      const id = `cf_${key}`;
      let input;
      if (['levels', 'staff', 'activities', 'people', 'plans', 'formations', 'modalities', 'schedules'].includes(type)) {
        input = `<select id="${id}">${creatorOptions(state, type).map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select>`;
      } else if (type === 'day') {
        input = `<select id="${id}">${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((d, i) => `<option value="${i + 1}">${d}</option>`).join('')}</select>`;
      } else if (type === 'textarea') {
        input = `<textarea id="${id}"></textarea>`;
      } else {
        const value = type === 'date' ? DEMO_TODAY : type === 'time' ? '18:00' : type === 'number' ? '0' : '';
        input = `<input id="${id}" type="${type === 'email' ? 'email' : type === 'number' ? 'number' : type === 'date' ? 'date' : type === 'time' ? 'time' : 'text'}" value="${value}"${required ? ' required' : ''} />`;
      }
      return `<div class="field"><label for="${id}">${esc(label)}${required ? ' *' : ''}</label>${input}</div>`;
    })
    .join('');
  openModal({
    title: cfg.title,
    subtitle: 'Alta simulada en los datos de la demo',
    body: `<div class="modal__grid">${form}</div>`,
    footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="create-entity" data-kind="${act}">Crear</button>`,
  });
}

function createEntity(state, act, refresh) {
  const cfg = CREATORS[act];
  if (!cfg) return;
  const record = { id: `${act.replace('new-', '')}${Date.now()}`, ...cfg.base };
  let invalid = false;
  cfg.fields.forEach(([key, label, type, required]) => {
    const el = document.getElementById(`cf_${key}`);
    if (!el) return;
    let value = el.value;
    if (type === 'number') value = Number(value) || 0;
    if (type === 'day') value = Number(value);
    if (required && !String(value).trim()) invalid = true;
    record[key] = value;
  });
  if (invalid) {
    toast('Completá los campos obligatorios', 'warn');
    return;
  }
  if (cfg.collection) {
    if (!state[cfg.collection]) state[cfg.collection] = [];
    state[cfg.collection].push(record);
  }
  window.__ccdemoSave();
  toast('Registro creado en la demo');
  closeModal();
  refresh();
}

/* ---------------- Record-level interactions for the demo: modals, simulated operations, exports. */

import { esc, ico, money, num, fmtDate, openModal, closeModal, toast, statusBadge, downloadCSV, byId, sum, iso, parseISO, initials, todayISO } from './core.js';
import { DEMO_TODAY } from './seed.js';

const name = (s, id) => byId(s.people, id)?.name || '—';
const activity = (s, id) => byId(s.activities || s.courses || s.commissions || [], id);

function requirePerson(state, id) {
  const p = byId(state.people, id);
  if (!p) {
    toast('No se encontró el registro', 'error');
    return null;
  }
  return p;
}

function detailRows(rows) {
  return `<div class="detail-list">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</div>`;
}

function personModal(state, person, refresh) {
  const acts = (person.activityIds || []).map((a) => activity(state, a)?.name).filter(Boolean);
  const charges = state.charges.filter((c) => c.personId === person.id);
  const balance = sum(charges, (c) => c.balance);
  const family = byId(state.families, person.familyId);
  openModal({
    title: person.name,
    subtitle: `${person.memberNo} · ${person.status}`,
    wide: true,
    body: `
      <div style="display:flex;gap:12px;align-items:center">
        <div class="admin__avatar" style="width:48px;height:48px;border-radius:12px;font-size:15px">${esc(initials(person.name))}</div>
        <div style="font-size:12px;color:var(--p-muted)">
          ${esc(person.email)}<br/>${esc(person.phone)}
        </div>
        <div style="margin-left:auto">${statusBadge(person.status)}</div>
      </div>
      <div class="modal__grid" style="grid-template-columns:repeat(3,1fr)">
        <div class="card" style="padding:11px"><span style="font-size:10px;color:var(--p-faint)">DNI</span><div style="font-weight:600;font-size:12px">${esc(person.dni)}</div></div>
        <div class="card" style="padding:11px"><span style="font-size:10px;color:var(--p-faint)">Alta</span><div style="font-weight:600;font-size:12px">${fmtDate(person.joined)}</div></div>
        <div class="card" style="padding:11px"><span style="font-size:10px;color:var(--p-faint)">Saldo</span><div style="font-weight:600;font-size:12px;color:${balance > 0 ? 'var(--p-red)' : 'var(--p-green)'}">${money(balance)}</div></div>
      </div>
      ${detailRows([
        ['Actividades', esc(acts.join(', ') || 'Sin actividades')],
        ['Plan', esc(byId(state.plans, person.planId)?.name || '—')],
        ['Grupo familiar', family ? `${esc(family.name)} (${family.memberIds.length} integrantes)` : 'Sin grupo'],
        ['Responsable', esc(person.guardian || 'Cuenta propia')],
        ['Nacimiento', fmtDate(person.birth)],
      ])}
      <div class="card" style="background:var(--p-surface-2)">
        <div class="card__head"><h2>Cuotas</h2><button class="btn btn--sm" type="button" data-act="person-charges" data-id="${person.id}">Ver todas</button></div>
        <div class="table-wrap" style="max-height:190px"><table class="tbl" style="min-width:420px">
          <thead><tr><th>Período</th><th>Total</th><th>Saldo</th><th>Estado</th></tr></thead>
          <tbody>${charges.slice(-3).map((c) => `<tr><td>${esc(c.periodLabel)}</td><td class="num">${money(c.total)}</td><td class="num">${money(c.balance)}</td><td>${statusBadge(c.status)}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>`,
    footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>
      <button class="btn" type="button" data-act="edit-person" data-id="${person.id}">Editar datos</button>
      <button class="btn btn--primary" type="button" data-act="register-for-person" data-id="${person.id}">Registrar pago</button>`,
  });
}

function paymentForm(state, charge, refresh) {
  const person = byId(state.people, charge.personId);
  openModal({
    title: 'Registrar pago',
    subtitle: `${person?.name || ''} · ${charge.periodLabel}`,
    body: `
      ${detailRows([
        ['Concepto', esc(charge.concept)],
        ['Importe', money(charge.total)],
        ['Pagado', money(charge.paid)],
        ['Saldo pendiente', `<b>${money(charge.balance)}</b>`],
      ])}
      <div class="modal__grid">
        <div class="field"><label for="payAmount">Importe a registrar</label><input id="payAmount" type="number" value="${charge.balance}" min="1" max="${charge.balance}" /></div>
        <div class="field"><label for="payMethod">Medio de pago</label><select id="payMethod"><option>Mercado Pago</option><option>Transferencia</option><option>Efectivo</option><option>Débito automático</option></select></div>
        <div class="field"><label for="payDate">Fecha</label><input id="payDate" type="date" value="${DEMO_TODAY}" /></div>
        <div class="field"><label for="payRef">Referencia</label><input id="payRef" value="MP-${Math.floor(Math.random() * 900000 + 100000)}" /></div>
      </div>
      <p style="font-size:11px;color:var(--p-muted)">La operación es simulada. Actualiza el saldo de la cuota y el resumen del panel en esta sesión.</p>`,
    footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button>
      <button class="btn btn--primary" type="button" data-act="confirm-payment" data-id="${charge.id}">Confirmar pago</button>`,
  });
}

export function runAction(act, el, vertical, refresh) {
  const state = window.__ccdemoState(vertical);
  const id = el?.dataset?.id;

  if (CREATORS[act]) {
    openCreator(state, act, refresh);
    return true;
  }
  if (act === 'create-entity') {
    createEntity(state, el?.dataset?.kind, refresh);
    return true;
  }

  if (act === 'fit-checkin') {
    openModal({
      title: 'Registrar ingreso',
      subtitle: 'Asistencia manual en recepción',
      body: `<div class="modal__grid">
        <div class="field"><label for="fcPerson">Socio</label><select id="fcPerson">${state.people.filter((p) => p.status === 'Activo').map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="fcMethod">Método</label><select id="fcMethod"><option>Recepción</option><option>Credencial QR</option></select></div>
      </div>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="save-fit-checkin">Registrar</button>`,
    });
    return true;
  }
  if (act === 'save-fit-checkin') {
    const pid = document.getElementById('fcPerson').value;
    state.attendance.unshift({
      id: `fatt${Date.now()}`,
      personId: pid,
      scheduleId: state.schedules[0]?.id,
      date: DEMO_TODAY,
      method: document.getElementById('fcMethod').value,
      result: 'Ingreso',
    });
    window.__ccdemoSave();
    toast('Ingreso registrado');
    closeModal();
    refresh();
    return true;
  }

  if (act === 'new-exception' || act === 'new-absence') {
    openModal({
      title: act === 'new-exception' ? 'Nueva excepción' : 'Registrar ausencia',
      subtitle: 'Se aplica al calendario de la demo',
      body: `<div class="modal__grid">
        <div class="field"><label for="exDate">Fecha</label><input id="exDate" type="date" value="${DEMO_TODAY}" /></div>
        <div class="field"><label for="exType">Motivo</label><select id="exType"><option>Feriado</option><option>Mantenimiento</option><option>Ausencia del docente</option><option>Evento institucional</option></select></div>
        <div class="field" style="grid-column:1/-1"><label for="exNote">Nota</label><input id="exNote" placeholder="Detalle opcional" /></div>
      </div>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="save-exception">Guardar</button>`,
    });
    return true;
  }
  if (act === 'save-exception') {
    toast('Excepción registrada en el calendario');
    closeModal();
    refresh();
    return true;
  }

  if (act === 'export-event') {
    const ev = byId(state.events, id);
    downloadCSV(`evento-${ev.id}.csv`, [['Evento', 'Fecha', 'Lugar', 'Capacidad', 'Inscriptos'], [ev.title, ev.date, ev.place, ev.capacity, ev.sold]]);
    toast('Evento exportado');
    return true;
  }

  switch (act) {
    case 'person': {
      const p = requirePerson(state, id);
      if (p) personModal(state, p, refresh);
      return true;
    }
    case 'person-charges': {
      const charges = state.charges.filter((c) => c.personId === id);
      openModal({
        title: 'Cuotas del socio',
        subtitle: name(state, id),
        wide: true,
        body: `<div class="table-wrap"><table class="tbl"><thead><tr><th>Período</th><th>Concepto</th><th>Total</th><th>Pagado</th><th>Saldo</th><th>Estado</th><th></th></tr></thead>
          <tbody>${charges.map((c) => `<tr><td>${esc(c.periodLabel)}</td><td>${esc(c.concept)}</td><td class="num">${money(c.total)}</td><td class="num">${money(c.paid)}</td><td class="num">${money(c.balance)}</td><td>${statusBadge(c.status)}</td><td>${c.balance > 0 ? `<button class="btn btn--sm" type="button" data-act="register-payment" data-id="${c.id}">Cobrar</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
      });
      return true;
    }
    case 'edit-person': {
      const p = requirePerson(state, id);
      if (!p) return true;
      openModal({
        title: 'Editar datos',
        subtitle: p.name,
        body: `<div class="modal__grid">
          <div class="field"><label for="epName">Nombre</label><input id="epName" value="${esc(p.name)}" /></div>
          <div class="field"><label for="epDni">DNI</label><input id="epDni" value="${esc(p.dni)}" /></div>
          <div class="field"><label for="epEmail">Email</label><input id="epEmail" value="${esc(p.email)}" /></div>
          <div class="field"><label for="epPhone">Teléfono</label><input id="epPhone" value="${esc(p.phone)}" /></div>
          <div class="field"><label for="epStatus">Estado</label><select id="epStatus">${['Activo', 'Inactivo', 'Suspendido'].map((st) => `<option${p.status === st ? ' selected' : ''}>${st}</option>`).join('')}</select></div>
        </div>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="save-person" data-id="${p.id}">Guardar</button>`,
      });
      return true;
    }
    case 'save-person': {
      const p = byId(state.people, id);
      p.name = document.getElementById('epName').value || p.name;
      p.dni = document.getElementById('epDni').value;
      p.email = document.getElementById('epEmail').value;
      p.phone = document.getElementById('epPhone').value;
      p.status = document.getElementById('epStatus').value;
      window.__ccdemoSave();
      toast('Datos actualizados');
      closeModal();
      refresh();
      return true;
    }
    case 'new-person': {
      const acts = state.activities || state.courses || state.commissions || [];
      openModal({
        title: 'Nuevo registro',
        subtitle: 'Alta simulada en la institución',
        body: `<div class="modal__grid">
          <div class="field"><label for="npName">Nombre y apellido</label><input id="npName" placeholder="Nombre completo" /></div>
          <div class="field"><label for="npDni">DNI</label><input id="npDni" placeholder="30123456" /></div>
          <div class="field"><label for="npEmail">Email</label><input id="npEmail" placeholder="nombre@correo.com" /></div>
          <div class="field"><label for="npPhone">Teléfono</label><input id="npPhone" placeholder="+54 9 11 …" /></div>
          <div class="field"><label for="npAct">Actividad</label><select id="npAct">${acts.map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select></div>
          <div class="field"><label for="npStatus">Estado</label><select id="npStatus"><option>Activo</option><option>Inactivo</option></select></div>
        </div>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="create-person">Crear registro</button>`,
      });
      return true;
    }
    case 'create-person': {
      const nameVal = document.getElementById('npName').value.trim();
      if (nameVal.length < 3) {
        toast('Ingresá un nombre válido', 'warn');
        return true;
      }
      const newId = `new${Date.now()}`;
      const actId = document.getElementById('npAct').value;
      const plan = state.plans?.[0];
      state.people.push({
        id: newId,
        name: nameVal,
        first: nameVal.split(' ')[0],
        last: nameVal.split(' ').slice(1).join(' ') || '—',
        gender: 'f',
        dni: document.getElementById('npDni').value || '30000000',
        email: document.getElementById('npEmail').value || 'nuevo@demo.classclick',
        phone: document.getElementById('npPhone').value || '+54 9 11 0000-0000',
        birth: '2000-01-01',
        memberNo: `NUE-${state.people.length + 1}`,
        status: document.getElementById('npStatus').value,
        joined: DEMO_TODAY,
        familyId: null,
        activityIds: actId ? [actId] : [],
        planId: plan?.id || null,
        notes: '',
        guardian: null,
      });
      if (plan) {
        state.charges.push({
          id: `cnew${Date.now()}`,
          personId: newId,
          concept: 'Cuota mensual',
          period: '2026-12',
          periodLabel: 'Diciembre 2026',
          due: '2026-12-10',
          amount: plan.price,
          discount: 0,
          total: plan.price,
          paid: 0,
          balance: plan.price,
          status: 'Pendiente',
        });
      }
      window.__ccdemoSave();
      toast('Registro creado con una cuota pendiente');
      closeModal();
      refresh();
      return true;
    }
    case 'detail-family': {
      const f = byId(state.families, id);
      openModal({
        title: f.name,
        subtitle: `Descuento familiar ${f.discount}%`,
        body: `<div class="table-wrap"><table class="tbl"><thead><tr><th>Integrante</th><th>Actividades</th><th>Estado</th><th></th></tr></thead>
          <tbody>${f.memberIds.map((pid) => { const p = byId(state.people, pid); return `<tr><td class="name">${esc(p?.name || '—')}</td><td>${esc((p?.activityIds || []).map((a) => activity(state, a)?.name).filter(Boolean).join(', ') || '—')}</td><td>${statusBadge(p?.status || '—')}</td><td><button class="btn btn--sm" type="button" data-act="person" data-id="${pid}">Ver</button></td></tr>`; }).join('')}</tbody></table></div>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
      });
      return true;
    }
    case 'course': {
      const c = byId(state.courses, id);
      const students = state.people.filter((p) => p.activityIds.includes(id));
      openModal({
        title: c.name,
        subtitle: `${c.category} · ${c.time} · ${byId(state.staff, c.teacherId)?.name || ''}`,
        wide: true,
        body: `${detailRows([
          ['Días', c.days.map((d) => ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][d - 1]).join(' · ')],
          ['Cupo', `${students.length}/${c.capacity}`],
          ['Cuota mensual', money(c.fee)],
          ['Estado', statusBadge(c.status)],
        ])}
        <div class="card"><div class="card__head"><h2>Alumnos inscriptos</h2><button class="btn btn--sm" type="button" data-act="noop" data-msg="La inscripción se gestiona desde el legajo del alumno.">Inscribir</button></div>
        <div class="table-wrap" style="max-height:220px"><table class="tbl" style="min-width:400px"><thead><tr><th>Alumno</th><th>Estado</th><th>Saldo</th></tr></thead><tbody>${students.slice(0, 10).map((p) => `<tr><td class="name">${esc(p.name)}</td><td>${statusBadge(p.status)}</td><td class="num">${money(sum(state.charges.filter((c2) => c2.personId === p.id), (c2) => c2.balance))}</td></tr>`).join('')}</tbody></table></div></div>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
      });
      return true;
    }
    case 'commission': {
      const c = byId(state.commissions, id);
      const students = state.people.filter((p) => p.activityIds.includes(id));
      openModal({
        title: c.name,
        subtitle: `${byId(state.formations, c.formationId)?.name || ''} · ${c.schedule}`,
        wide: true,
        body: `${detailRows([
          ['Docente', byId(state.staff, c.teacherId)?.name || '—'],
          ['Inicio', fmtDate(c.start)],
          ['Fin', fmtDate(c.end)],
          ['Ocupación', `${c.enrolled}/${c.capacity}`],
          ['Estado', statusBadge(c.status)],
        ])}
        <div class="card"><div class="card__head"><h2>Alumnos</h2><button class="btn btn--sm" type="button" data-act="noop" data-msg="Las inscripciones se gestionan desde la comisión en el producto completo.">Ver inscripciones</button></div>
        <div class="table-wrap" style="max-height:200px"><table class="tbl" style="min-width:380px"><thead><tr><th>Alumno</th><th>Estado</th></tr></thead><tbody>${students.slice(0, 8).map((p) => `<tr><td class="name">${esc(p.name)}</td><td>${statusBadge(p.status)}</td></tr>`).join('')}</tbody></table></div></div>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
      });
      return true;
    }
    case 'membership': {
      const m = byId(state.memberships, id);
      openModal({
        title: 'Membresía',
        subtitle: `${name(state, m.personId)} · ${byId(state.plans, m.planId)?.name || ''}`,
        body: `${detailRows([
          ['Vigencia', `${fmtDate(m.start)} – ${fmtDate(m.end)}`],
          ['Cobertura', m.covers.map((c) => esc(byId(state.modalities, c)?.name)).join(', ')],
          ['Horario asignado', esc(byId(state.schedules, m.scheduleId)?.start || 'Sin asignar')],
          ['Estado', statusBadge(m.status)],
        ])}`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>
          <button class="btn" type="button" data-act="membership-suspend" data-id="${m.id}">${m.status === 'Activa' ? 'Suspender' : 'Reactivar'}</button>
          <button class="btn btn--primary" type="button" data-act="membership-plan" data-id="${m.id}">Cambiar plan</button>`,
      });
      return true;
    }
    case 'membership-suspend': {
      const m = byId(state.memberships, id);
      m.status = m.status === 'Activa' ? 'Suspendida' : 'Activa';
      window.__ccdemoSave();
      toast(`Membresía ${m.status === 'Activa' ? 'reactivada' : 'suspendida'}`);
      closeModal();
      refresh();
      return true;
    }
    case 'membership-plan': {
      const m = byId(state.memberships, id);
      openModal({
        title: 'Cambiar plan',
        subtitle: name(state, m.personId),
        body: `<div class="field"><label for="newPlan">Nuevo plan</label><select id="newPlan">${state.plans.map((p) => `<option value="${p.id}"${p.id === m.planId ? ' selected' : ''}>${esc(p.name)} · ${money(p.price)}</option>`).join('')}</select></div>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="save-membership-plan" data-id="${m.id}">Guardar</button>`,
      });
      return true;
    }
    case 'save-membership-plan': {
      const m = byId(state.memberships, id);
      m.planId = document.getElementById('newPlan').value;
      window.__ccdemoSave();
      toast('Plan actualizado');
      closeModal();
      refresh();
      return true;
    }
    case 'event': {
      const ev = byId(state.events, id);
      openModal({
        title: ev.title,
        subtitle: `${fmtDate(ev.date)} · ${ev.time} · ${ev.place}`,
        wide: true,
        body: `${detailRows([
          ['Capacidad', `${ev.capacity} personas`],
          ['Inscriptos', `${ev.sold}`],
          ['Precio', ev.price ? money(ev.price) : 'Sin cargo'],
          ['Estado', statusBadge(ev.status)],
        ])}
        <div class="grid-3">
          <div class="card"><b>${ev.sold}</b><div style="font-size:10px;color:var(--p-faint)">Entradas emitidas</div></div>
          <div class="card"><b>${Math.max(0, ev.capacity - ev.sold)}</b><div style="font-size:10px;color:var(--p-faint)">Disponibles</div></div>
          <div class="card"><b>${money(ev.sold * ev.price)}</b><div style="font-size:10px;color:var(--p-faint)">Recaudado</div></div>
        </div>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button><button class="btn" type="button" data-act="export-event" data-id="${ev.id}">Exportar</button><button class="btn btn--primary" type="button" data-act="noop" data-msg="El check-in de eventos se realiza desde el operador designado.">Abrir check-in</button>`,
      });
      return true;
    }
    case 'charge-detail': {
      const c = byId(state.charges, id);
      openModal({
        title: 'Detalle de cuota',
        subtitle: `${name(state, c.personId)} · ${c.periodLabel}`,
        body: `${detailRows([
          ['Concepto', c.concept],
          ['Importe', money(c.amount)],
          ['Descuento', money(c.discount)],
          ['Total', money(c.total)],
          ['Pagado', money(c.paid)],
          ['Saldo', money(c.balance)],
          ['Vencimiento', fmtDate(c.due)],
          ['Estado', statusBadge(c.status)],
        ])}`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>${c.balance > 0 ? `<button class="btn btn--primary" type="button" data-act="register-payment" data-id="${c.id}">Registrar pago</button>` : ''}`,
      });
      return true;
    }
    case 'register-payment':
    case 'register-for-person': {
      if (act === 'register-for-person') {
        const charge = state.charges.filter((c) => c.personId === id && c.balance > 0)[0];
        if (!charge) {
          toast('Ese socio no tiene saldo pendiente', 'warn');
          return true;
        }
        closeModal();
        paymentForm(state, charge, refresh);
      } else {
        const c = byId(state.charges, id);
        if (c) paymentForm(state, c, refresh);
      }
      return true;
    }
    case 'confirm-payment': {
      const c = byId(state.charges, id);
      const amount = Math.min(Number(document.getElementById('payAmount').value) || 0, c.balance);
      if (amount <= 0) {
        toast('El importe debe ser mayor a cero', 'warn');
        return true;
      }
      const method = document.getElementById('payMethod').value;
      c.paid += amount;
      c.balance = c.total - c.paid;
      c.status = c.balance <= 0 ? 'Pagado' : 'Parcial';
      state.payments.push({
        id: `pay${Date.now()}`,
        personId: c.personId,
        chargeIds: [c.id],
        amount,
        method,
        date: document.getElementById('payDate').value || DEMO_TODAY,
        status: 'Aprobado',
        ref: document.getElementById('payRef').value || 'DEMO',
        concept: c.concept,
      });
      window.__ccdemoSave();
      toast(`Pago de ${money(amount)} registrado`);
      closeModal();
      refresh();
      return true;
    }
    case 'register-manual-payment': {
      const pending = state.charges.filter((c) => c.balance > 0);
      openModal({
        title: 'Registrar cobro',
        subtitle: 'Seleccioná la cuota a cobrar',
        body: `<div class="field"><label for="mpCharge">Cuota</label><select id="mpCharge">${pending.slice(0, 40).map((c) => `<option value="${c.id}">${esc(name(state, c.personId))} · ${esc(c.periodLabel)} · ${money(c.balance)}</option>`).join('')}</select></div>
          <p style="font-size:11px;color:var(--p-muted)">El cobro impacta en la cuota, el historial de pagos y los indicadores del panel.</p>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="open-charge-payment">Continuar</button>`,
      });
      return true;
    }
    case 'open-charge-payment': {
      const cid = document.getElementById('mpCharge').value;
      const c = byId(state.charges, cid);
      closeModal();
      paymentForm(state, c, refresh);
      return true;
    }
    case 'payment-detail': {
      const p = byId(state.payments, id);
      openModal({
        title: 'Detalle de pago',
        subtitle: `${name(state, p.personId)} · ${fmtDate(p.date)}`,
        body: `${detailRows([
          ['Importe', money(p.amount)],
          ['Método', p.method],
          ['Referencia', p.ref],
          ['Cuotas', p.chargeIds.map((cid) => byId(state.charges, cid)?.periodLabel).join(', ')],
          ['Estado', statusBadge(p.status)],
          ['Concepto', p.concept || '—'],
        ])}`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
      });
      return true;
    }
    case 'generate-charges': {
      const period = '2027-01';
      if (state.charges.some((c) => c.period === period)) {
        toast('Las cuotas de enero ya fueron generadas', 'warn');
        return true;
      }
      const active = state.people.filter((p) => p.status === 'Activo');
      active.forEach((p, i) => {
        const plan = byId(state.plans, p.planId);
        const base = plan?.price || plan?.fee || 42000;
        state.charges.push({
          id: `cjan${i}`,
          personId: p.id,
          concept: 'Cuota mensual',
          period,
          periodLabel: 'Enero 2027',
          due: '2027-01-10',
          amount: base,
          discount: 0,
          total: base,
          paid: 0,
          balance: base,
          status: 'Pendiente',
        });
      });
      window.__ccdemoSave();
      toast(`${active.length} cuotas de enero generadas`);
      refresh();
      return true;
    }
    case 'approve-assessment': {
      const a = byId(state.assessments, id);
      a.status = 'Aprobada';
      window.__ccdemoSave();
      toast('Evaluación aprobada y nivel actualizado');
      refresh();
      return true;
    }
    case 'assessment-detail': {
      const a = byId(state.assessments, id);
      openModal({
        title: 'Evaluación',
        subtitle: name(state, a.personId),
        body: `${detailRows([
          ['Actividad', esc(activity(state, a.activityId)?.name || '—')],
          ['Nivel', esc(byId(state.levels, a.levelId)?.name || '—')],
          ['Nota', `${a.score}/10`],
          ['Fecha', fmtDate(a.date)],
          ['Docente', esc(byId(state.staff, a.teacherId)?.name || '—')],
          ['Observaciones', esc(a.notes)],
          ['Estado', statusBadge(a.status)],
        ])}`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
      });
      return true;
    }
    case 'confirm-attendance': {
      toast('Asistencias confirmadas y guardadas en el historial');
      refresh();
      return true;
    }
    case 'att-mark': {
      const status = el.dataset.status;
      const actId = window.__ccdemoAttendanceActivity(vertical);
      const date = window.__ccdemoAttendanceDate(vertical);
      const records = state.attendance;
      const existing = records.find((r) => r.personId === id && r.activityId === actId && r.date === date);
      if (existing) existing.status = status;
      else records.push({ id: `att${Date.now()}`, personId: id, activityId: actId, date, status });
      window.__ccdemoSave();
      refresh();
      return true;
    }
    case 'att-all': {
      const actId = window.__ccdemoAttendanceActivity(vertical);
      const date = window.__ccdemoAttendanceDate(vertical);
      const roster = state.people.filter((p) => p.activityIds?.includes(actId));
      roster.forEach((p) => {
        const existing = state.attendance.find((r) => r.personId === p.id && r.activityId === actId && r.date === date);
        if (existing) existing.status = 'Presente';
        else state.attendance.push({ id: `att${Date.now()}${p.id}`, personId: p.id, activityId: actId, date, status: 'Presente' });
      });
      window.__ccdemoSave();
      toast(`${roster.length} asistencias marcadas`);
      refresh();
      return true;
    }
    case 'access-scan': {
      openModal({
        title: 'Simular ingreso',
        subtitle: 'Validación de credencial en puerta',
        body: `<div class="modal__grid">
          <div class="field"><label for="scanPerson">Socio</label><select id="scanPerson">${state.people.slice(0, 30).map((p) => `<option value="${p.id}">${esc(p.name)} · ${esc(p.memberNo)}</option>`).join('')}</select></div>
          <div class="field"><label for="scanMethod">Método</label><select id="scanMethod"><option>Credencial QR</option><option>Lector NFC</option><option>Credencial física</option></select></div>
        </div>
        <p style="font-size:11px;color:var(--p-muted)">La validación es simulada: si el socio tiene deuda vencida, el ingreso se rechaza.</p>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="do-scan">Validar ingreso</button>`,
      });
      return true;
    }
    case 'do-scan': {
      const pid = document.getElementById('scanPerson').value;
      const method = document.getElementById('scanMethod').value;
      const debt = sum(state.charges.filter((c) => c.personId === pid && c.status === 'Vencida'), (c) => c.balance);
      const result = debt > 0 ? 'Rechazado' : 'Autorizado';
      state.access.unshift({ id: `ac${Date.now()}`, personId: pid, date: `${DEMO_TODAY} ${new Date().toTimeString().slice(0, 5)}`, result, reason: debt > 0 ? `Cuota vencida (${money(debt)})` : 'Acceso habilitado', method });
      window.__ccdemoSave();
      closeModal();
      toast(result === 'Autorizado' ? 'Ingreso autorizado' : 'Ingreso rechazado por deuda vencida', result === 'Autorizado' ? 'ok' : 'error');
      refresh();
      return true;
    }
    case 'reserve-slot':
    case 'reserve-free-swim': {
      const slotId = act === 'reserve-slot' ? id : state.freeSwim.find((f) => f.booked < f.slots)?.id;
      const slot = byId(state.freeSwim, slotId);
      if (!slot) {
        toast('No hay franjas con disponibilidad', 'warn');
        return true;
      }
      openModal({
        title: 'Reservar natación libre',
        subtitle: `${fmtDate(slot.date)} · ${slot.start} – ${slot.end}`,
        body: `<div class="modal__grid">
          <div class="field"><label for="resPerson">Socio</label><select id="resPerson">${state.people.filter((p) => p.status === 'Activo').map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>
          <div class="field"><label for="resPlaces">Lugares</label><input id="resPlaces" type="number" value="1" min="1" max="${slot.slots - slot.booked}" /></div>
        </div>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="confirm-reserve" data-id="${slot.id}">Confirmar reserva</button>`,
      });
      return true;
    }
    case 'confirm-reserve': {
      const slot = byId(state.freeSwim, id);
      const pid = document.getElementById('resPerson').value;
      const places = Math.max(1, Number(document.getElementById('resPlaces').value) || 1);
      if (slot.booked + places > slot.slots) {
        toast('No hay lugares suficientes', 'warn');
        return true;
      }
      slot.booked += places;
      slot.status = slot.booked >= slot.slots ? 'Completa' : 'Abierta';
      state.reservations.push({ id: `res${Date.now()}`, personId: pid, poolId: slot.poolId, date: slot.date, start: slot.start, end: slot.end, places, status: 'Confirmada' });
      window.__ccdemoSave();
      toast(`Reserva confirmada para ${name(state, pid)}`);
      closeModal();
      refresh();
      return true;
    }
    case 'convert-trial': {
      const trial = byId(state.trials, id);
      openModal({
        title: 'Convertir en socio',
        subtitle: trial.name,
        body: `<div class="modal__grid">
          <div class="field"><label for="ctEmail">Email</label><input id="ctEmail" value="${trial.name.split(' ')[0].toLowerCase()}@demo.classclick" /></div>
          <div class="field"><label for="ctPlan">Plan</label><select id="ctPlan">${state.plans.map((p) => `<option value="${p.id}">${esc(p.name)} · ${money(p.price)}</option>`).join('')}</select></div>
        </div>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="do-convert-trial" data-id="${trial.id}">Crear socio</button>`,
      });
      return true;
    }
    case 'do-convert-trial': {
      const trial = byId(state.trials, id);
      const planId = document.getElementById('ctPlan').value;
      const plan = byId(state.plans, planId);
      const newId = `trial${Date.now()}`;
      state.people.push({
        id: newId,
        name: trial.name,
        first: trial.name.split(' ')[0],
        last: trial.name.split(' ').slice(1).join(' '),
        gender: 'f',
        dni: String(30000000 + Math.floor(Math.random() * 9000000)),
        email: document.getElementById('ctEmail').value,
        phone: trial.phone,
        birth: '2005-01-01',
        memberNo: `SOC-${2000 + state.people.length}`,
        status: 'Activo',
        joined: DEMO_TODAY,
        familyId: null,
        activityIds: [trial.activityId],
        planId,
        guardian: null,
      });
      state.charges.push({ id: `ctc${Date.now()}`, personId: newId, concept: 'Cuota mensual', period: '2026-12', periodLabel: 'Diciembre 2026', due: '2026-12-10', amount: plan?.price || 0, discount: 0, total: plan?.price || 0, paid: 0, balance: plan?.price || 0, status: 'Pendiente' });
      trial.status = 'Convertida';
      window.__ccdemoSave();
      toast('Socio creado a partir de la clase de prueba');
      closeModal();
      refresh();
      return true;
    }
    case 'revoke': {
      toast('Credencial revocada. El socio deberá solicitar una nueva.', 'warn');
      return true;
    }
    case 'export-charges': {
      downloadCSV('classclick-cuotas.csv', [['Socio', 'Período', 'Total', 'Pagado', 'Saldo', 'Estado'], ...state.charges.map((c) => [name(state, c.personId), c.periodLabel, c.total, c.paid, c.balance, c.status])]);
      toast('Cuotas exportadas');
      return true;
    }
    case 'export-payments': {
      downloadCSV('classclick-pagos.csv', [['Fecha', 'Socio', 'Método', 'Importe', 'Estado', 'Referencia'], ...state.payments.map((p) => [p.date, name(state, p.personId), p.method, p.amount, p.status, p.ref])]);
      toast('Pagos exportados');
      return true;
    }
    case 'export-debt': {
      downloadCSV('classclick-deuda.csv', [['Socio', 'Cuotas vencidas', 'Deuda', 'Vencimiento'], ...state.people.map((p) => { const list = state.charges.filter((c) => c.personId === p.id && c.status === 'Vencida'); return [p.name, list.length, sum(list, (c) => c.balance), list[0]?.due || '']; }).filter((r) => r[1] > 0)]);
      toast('Reporte de deuda exportado');
      return true;
    }
    case 'export-report': {
      downloadCSV('classclick-reporte.csv', [['Indicador', 'Valor'], ['Socios', state.people.length], ['Cuotas', state.charges.length], ['Pagos', state.payments.length], ['Deuda', sum(state.charges, (c) => c.balance)]]);
      toast('Reporte exportado');
      return true;
    }
    case 'export-dashboard': {
      downloadCSV('classclick-panel.csv', [['Indicador', 'Valor'], ['Personas', state.people.length], ['Activos', state.people.filter((p) => p.status === 'Activo').length], ['Facturado', sum(state.charges, (c) => c.total)], ['Cobrado', sum(state.payments, (p) => p.amount)], ['Saldo', sum(state.charges, (c) => c.balance)]]);
      toast('Resumen exportado');
      return true;
    }
    case 'save-settings': {
      state.settings.dueDay = Number(document.getElementById('dueDay').value);
      state.settings.lateFee = Number(document.getElementById('lateFee').value);
      state.settings.graceDays = Number(document.getElementById('graceDays').value);
      state.settings.autoCharges = document.getElementById('autoCharges').value === 'Sí';
      window.__ccdemoSave();
      toast('Configuración guardada');
      refresh();
      return true;
    }
    case 'toggle-setting': {
      const key = el.dataset.key;
      state.settings[key] = !state.settings[key];
      window.__ccdemoSave();
      refresh();
      return true;
    }
    case 'save-company': {
      state.company.name = document.getElementById('companyName').value;
      state.company.site = document.getElementById('companySite').value;
      state.company.address = document.getElementById('companyAddress').value;
      state.company.phone = document.getElementById('companyPhone').value;
      state.company.email = document.getElementById('companyEmail').value;
      window.__ccdemoSave();
      toast('Datos de la institución guardados');
      refresh();
      return true;
    }
    case 'save-profile': {
      toast('Perfil actualizado (demostración)');
      return true;
    }
    case 'invoice-pdf':
    case 'invoice-pay': {
      toast(act === 'invoice-pay' ? 'Pago simulado registrado. La factura quedó abonada.' : 'Comprobante de demostración generado.');
      return true;
    }
    case 'public-qr': {
      openModal({
        title: 'QR de la página pública',
        subtitle: 'Código de demostración, no válido para acceso real',
        body: `<div style="display:grid;place-items:center;padding:10px"><div style="background:#fff;padding:14px;border-radius:12px">${qrSvg(21)}</div><p style="font-size:11px;color:var(--p-muted);margin-top:12px;text-align:center">Este código es ilustrativo y no redirige a ningún sitio.</p></div>`,
        footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
      });
      return true;
    }
    case 'assign-waitlist':
    case 'assign-wait': {
      const w = act === 'assign-wait' ? byId(state.waitlist, id) : state.waitlist.find((x) => x.status === 'Pendiente');
      if (!w) {
        toast('No hay personas en espera', 'warn');
        return true;
      }
      w.status = 'Aceptada';
      window.__ccdemoSave();
      toast(`Lugar asignado a ${name(state, w.personId)}`);
      refresh();
      return true;
    }
    case 'reject-wait': {
      const w = byId(state.waitlist, id);
      w.status = 'Rechazada';
      window.__ccdemoSave();
      toast('Solicitud rechazada', 'warn');
      refresh();
      return true;
    }
    case 'send-message': {
      toast('Mensaje enviado (simulación)');
      return true;
    }
    case 'perm': {
      toast('Permiso actualizado en la matriz (demostración)', 'ok');
      return true;
    }
    case 'invoice-pay-done':
      return true;
    default:
      return false;
  }
}

function qrSvg(size) {
  const cells = [];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const finder = (x < 7 && y < 7) || (x > size - 8 && y < 7) || (x < 7 && y > size - 8);
      const inside = finder && !((x === 1 || x === 6) && y >= 1 && y <= 6) && !(x >= 1 && x <= 6 && (y === 1 || y === 6));
      const value = finder ? inside : rnd() > 0.52;
      if (value) cells.push(`<rect x="${x}" y="${y}" width="1" height="1" />`);
    }
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="160" height="160" fill="#0b1b33" role="img" aria-label="Código QR de demostración">${cells.join('')}</svg>`;
}
