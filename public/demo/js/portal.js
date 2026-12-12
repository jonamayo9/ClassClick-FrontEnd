/* Portal Web del alumno / socio (member experience, desktop). */

import { esc, ico, money, num, fmtDate, openModal, closeModal, toast, statusBadge, donut, bars, monthGrid, monthName, monthShort, byId, sum, initials, downloadCSV, parseISO, iso } from './core.js';
import { DEMO_TODAY } from './seed.js';

const NAV = {
  natatorios: [
    ['inicio', 'Inicio'],
    ['plan', 'Mi plan'],
    ['actividades', 'Actividades'],
    ['horarios', 'Horarios'],
    ['grilla', 'Grilla'],
    ['libre', 'Natación libre'],
    ['cuotas', 'Cuotas'],
    ['pagos', 'Pagos'],
    ['asistencias', 'Asistencias'],
    ['niveles', 'Niveles'],
    ['recuperaciones', 'Recuperaciones'],
    ['credencial', 'Credencial'],
    ['perfil', 'Perfil'],
  ],
  deportiva: [
    ['inicio', 'Inicio'],
    ['cursos', 'Mis cursos'],
    ['pagos', 'Pagos'],
    ['documentos', 'Documentos'],
    ['indumentaria', 'Indumentaria'],
    ['eventos', 'Eventos'],
    ['credencial', 'Carnet'],
    ['familia', 'Familia'],
    ['perfil', 'Perfil'],
  ],
  educativa: [
    ['inicio', 'Inicio'],
    ['formaciones', 'Formaciones'],
    ['pagos', 'Pagos'],
    ['certificaciones', 'Certificaciones'],
    ['academico', 'Académico'],
    ['mensajes', 'Mensajes'],
    ['documentos', 'Documentos'],
    ['calendario', 'Calendario'],
    ['perfil', 'Perfil'],
  ],
  fitness: [
    ['inicio', 'Inicio'],
    ['membresias', 'Membresías'],
    ['horarios', 'Horarios'],
    ['asistencias', 'Asistencia'],
    ['credencial', 'Credencial'],
    ['documentos', 'Documentos'],
    ['pagos', 'Pagos'],
    ['perfil', 'Perfil'],
  ],
};

const head = (title, sub, actions = '') => `
  <div class="page-head">
    <div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>
    <div class="page-head__actions">${actions}</div>
  </div>`;

const btn = (label, act, opts = {}) =>
  `<button class="btn${opts.primary ? ' btn--primary' : opts.soft ? ' btn--soft' : ''}${opts.sm ? ' btn--sm' : ''}" type="button" data-act="${act}"${opts.id ? ` data-id="${opts.id}"` : ''}>${opts.icon ? ico(opts.icon) : ''}${label}</button>`;

const card = (title, body, extra = '') => `
  <section class="card">
    <div class="card__head"><div><h2>${esc(title)}</h2>${extra ? `<p>${esc(extra)}</p>` : ''}</div></div>
    ${body}
  </section>`;

const tiles = (items) => `<div class="tile-row">${items.map(([title, sub, icon, act, screen]) =>
  `<button class="tile" type="button" data-act="${act || 'noop'}"${screen ? ` data-screen="${screen}"` : ''} data-msg="Pantalla de demostración"><span class="tile__icon">${ico(icon)}</span><div><b>${esc(title)}</b><span>${esc(sub)}</span></div></button>`).join('')}</div>`;

export function renderPortal(vertical, s, ui) {
  const nav = NAV[vertical];
  const screen = ui.portal || 'inicio';
  const me = s.me;
  const content = SCREENS[vertical][screen] ? SCREENS[vertical][screen](s, ui) : SCREENS[vertical].inicio(s, ui);
  return `<div class="web-app portal" data-vertical="${vertical}">
    <header class="portal__top">
      <div class="portal__brand"><i>${esc(s.company.name.slice(0, 1))}</i>${esc(s.company.name)}</div>
      <nav class="portal__nav" aria-label="Secciones del portal">
        ${nav.map(([id, label]) => `<button type="button" data-act="portal-nav" data-screen="${id}" aria-current="${screen === id}">${esc(label)}</button>`).join('')}
      </nav>
      <div class="portal__user"><span class="admin__avatar" style="border-radius:50%">${esc(initials(me.name))}</span>${esc(me.first)}</div>
    </header>
    <div class="portal__body"><div class="portal__inner">${content}</div></div>
  </div>`;
}

const meCharges = (s) => s.charges.filter((c) => c.personId === s.me.id);
const myActivities = (s) => (s.me.activityIds || []).map((id) => byId(s.activities || s.courses || s.commissions || [], id)).filter(Boolean);
const myFamily = (s) => byId(s.families, s.me.familyId);

/* ---------------- Natatorios ---------------- */
const natatorios = {
  inicio(s) {
    const charges = meCharges(s);
    const debt = sum(charges, (c) => c.balance);
    const next = charges.find((c) => c.balance > 0);
    const acts = myActivities(s);
    return `${head(`Hola, ${s.me.first}`, 'Tu plan, tus clases y tus cuotas en un solo lugar.',
      `${btn('Ver credencial', 'portal-nav', { soft: true, icon: 'qr' })}`)}
      <div class="portal-hero">
        <div>
          <div style="font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--p-faint)">Socio ${esc(s.me.memberNo)}</div>
          <h1 style="margin-top:4px">${esc(s.me.name)}</h1>
          <p>${esc(byId(s.plans, s.me.planId)?.name || '')} · ${esc(s.company.site)}</p>
          <div class="portal-hero__badges">${statusBadge(s.me.status)}</div>
        </div>
        <div class="portal-hero__cta">
          ${btn('Mis horarios', 'portal-nav', { soft: true, icon: 'clock' })}
          ${btn('Pagar cuota', 'member-pay', { primary: true, icon: 'card', id: next?.id })}
        </div>
      </div>
      ${debt > 0 ? `<div class="m-alert" style="margin-bottom:12px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17h.01"/></svg><div><b>Tenés una cuota pendiente</b>${esc(next?.periodLabel || '')} · ${money(next?.balance || debt)}<br/><button type="button" data-act="member-pay" data-id="${next?.id}" class="m-alert__link" style="font-weight:600">Pagar ahora</button></div></div>` : ''}
      <div class="grid-2-1">
        ${card('Mi plan', `${s.me.planId ? `
          <div style="display:flex;gap:14px;align-items:center">
            <div><b style="font-size:17px;letter-spacing:-.03em">${esc(byId(s.plans, s.me.planId)?.name || '')}</b>
            <p style="font-size:11px;color:var(--p-muted);margin-top:3px">${esc(byId(s.plans, s.me.planId)?.description || '')}</p></div>
            <div style="margin-left:auto;text-align:right"><b style="font-size:19px">${money(byId(s.plans, s.me.planId)?.price || 0)}</b><div style="font-size:10px;color:var(--p-faint)">por mes</div></div>
          </div>
          <div class="progress" style="margin-top:14px"><i style="width:76%"></i></div>
          <p style="font-size:10px;color:var(--p-faint);margin-top:6px">Período diciembre 2026 · vence ${fmtDate('2026-12-10')}</p>` : '<div class="empty">Sin plan asignado</div>'}`)}
        ${card('Próximas clases', `<div class="feed">${acts.map((a) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(a.name)}</b><span>${esc(a.time)} · ${esc(byId(s.pools, a.poolId)?.name || '')}</span></div><time>${esc((a.days || []).map((d) => ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][d - 1]).join(' · '))}</time></div>`).join('') || '<div class="empty">Sin actividades</div>'}</div>`)}
      </div>
      <div class="section-label">Accesos rápidos</div>
      ${tiles([
        ['Cuotas', next ? `${charges.filter((c) => c.balance > 0).length} pendientes` : 'Todo al día', 'receipt', 'portal-nav', 'cuotas'],
        ['Natación libre', 'Reservá tu franja', 'waves', 'portal-nav', 'libre'],
        ['Recuperaciones', `${s.recoveries.filter((r) => r.personId === s.me.id).length} solicitudes`, 'refresh', 'portal-nav', 'recuperaciones'],
        ['Niveles', 'Tu progreso', 'award', 'portal-nav', 'niveles'],
        ['Asistencias', 'Historial de clases', 'check', 'portal-nav', 'asistencias'],
        ['Credencial', 'Carnet digital', 'qr', 'portal-nav', 'credencial'],
      ])}`;
  },
  plan(s) {
    const contract = s.contracts.find((c) => c.personId === s.me.id);
    const plan = byId(s.plans, s.me.planId);
    return `${head('Mi plan contratado', 'Cobertura, vigencia y actividades incluidas.', '')}
      ${card(plan?.name || 'Sin plan', `<div class="grid-2">
        <div class="detail-list">
          <div><dt>Importe</dt><dd>${money(plan?.price || 0)} por mes</dd></div>
          <div><dt>Inicio</dt><dd>${fmtDate(contract?.start || s.me.joined)}</dd></div>
          <div><dt>Estado</dt><dd>${statusBadge(contract?.status || '—')}</dd></div>
          <div><dt>Actividades</dt><dd>${esc((s.me.activityIds || []).map((a) => byId(s.activities, a)?.name).join(', '))}</dd></div>
        </div>
        <div>${myActivities(s).map((a) => `<div class="tile" style="margin-bottom:8px"><span class="tile__icon">${ico('waves')}</span><div><b>${esc(a.name)}</b><span>${esc(byId(s.levels, a.levelId)?.name || '')} · ${esc(a.time)}</span></div></div>`).join('')}</div>
      </div>`)}
      ${card('Qué incluye', `<div class="grid-3">${[['Clases semanales', 'Según tu abono'], ['Natación libre', 'Sujeta a disponibilidad'], ['Recuperaciones', 'Hasta 2 por mes']].map(([t, d]) => `<div><b style="font-size:12px">${t}</b><p style="font-size:11px;color:var(--p-muted)">${d}</p></div>`).join('')}</div>`)}`;
  },
  actividades(s) {
    return `${head('Mis actividades', 'Clases y niveles asignados.', '')}
      <div class="grid-2">${myActivities(s).map((a) => `<div class="card">
        <div class="card__head"><div><h2>${esc(a.name)}</h2><p>${esc(byId(s.levels, a.levelId)?.name || '')} · ${esc(byId(s.pools, a.poolId)?.name || '')}</p></div>${statusBadge(a.status)}</div>
        <div class="detail-list">
          <div><dt>Días</dt><dd>${esc((a.days || []).map((d) => ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][d - 1]).join(' · '))}</dd></div>
          <div><dt>Horario</dt><dd>${esc(a.time)} · ${a.duration} min</dd></div>
          <div><dt>Profesor</dt><dd>${esc(byId(s.staff, a.teacherId)?.name || '')}</dd></div>
        </div>
      </div>`).join('')}</div>`;
  },
  horarios(s) {
    const mySchedule = (s.schedule || []).filter((x) => (s.me.activityIds || []).includes(x.activityId));
    return `${head('Mis horarios', 'Tu semana de clases.', '')}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Día</th><th>Horario</th><th>Actividad</th><th>Pileta</th><th>Profesor</th></tr></thead>
      <tbody>${mySchedule.map((x) => `<tr><td class="name">${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][x.day - 1]}</td><td>${esc(x.start)} – ${esc(x.end)}</td><td>${esc(byId(s.activities, x.activityId)?.name || '')}</td><td>${esc(byId(s.pools, x.poolId)?.name || '')}</td><td>${esc(byId(s.staff, x.teacherId)?.name || '')}</td></tr>`).join('')}</tbody></table></div>`;
  },
  grilla(s) {
    const acts = s.activities;
    return `${head('Grilla general', 'Todas las actividades y horarios disponibles.', '')}
      <div class="grid-2">${acts.map((a) => `<div class="card"><div class="card__head"><div><h2>${esc(a.name)}</h2><p>${esc(byId(s.levels, a.levelId)?.name || '')}</p></div>${statusBadge(a.status)}</div>
        <div style="font-size:11px;color:var(--p-muted)">${(a.days || []).map((d) => ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][d - 1]).join(' · ')} · ${esc(a.time)}</div>
        <div class="progress" style="margin-top:10px"><i style="width:${Math.round((s.people.filter((p) => p.activityIds.includes(a.id)).length / a.capacity) * 100)}%"></i></div>
        <p style="font-size:10px;color:var(--p-faint);margin-top:4px">${s.people.filter((p) => p.activityIds.includes(a.id)).length} de ${a.capacity} lugares</p>
      </div>`).join('')}</div>`;
  },
  libre(s) {
    return `${head('Natación libre', 'Reservá tu franja según disponibilidad.',
      `${btn('Reservar', 'member-reserve', { primary: true, icon: 'waves' })}`)}
      <div class="grid-2">${s.freeSwim.map((f) => `<div class="card"><div class="card__head"><div><h2>${fmtDate(f.date)} · ${esc(f.start)} – ${esc(f.end)}</h2><p>${esc(byId(s.pools, f.poolId)?.name || '')}</p></div>${statusBadge(f.status === 'Completa' ? 'Pendiente' : 'Activa')}</div>
        <div class="progress"><i style="width:${Math.round((f.booked / f.slots) * 100)}%"></i></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><span style="font-size:11px;color:var(--p-muted)">${f.slots - f.booked} lugares libres</span><button class="btn btn--sm" type="button" data-act="member-reserve-slot" data-id="${f.id}"${f.booked >= f.slots ? ' disabled' : ''}>${f.booked >= f.slots ? 'Completa' : 'Reservar'}</button></div>
      </div>`).join('')}</div>
      ${card('Mis reservas', `<div class="table-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Franja</th><th>Pileta</th><th>Lugares</th><th>Estado</th><th></th></tr></thead>
        <tbody>${s.reservations.filter((r) => r.personId === s.me.id).map((r) => `<tr><td>${fmtDate(r.date)}</td><td>${esc(r.start)} – ${esc(r.end)}</td><td>${esc(byId(s.pools, r.poolId)?.name || '')}</td><td>${r.places}</td><td>${statusBadge(r.status)}</td><td>${r.status === 'Confirmada' ? `<button class="btn btn--sm" type="button" data-act="cancel-reserve" data-id="${r.id}">Cancelar</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6"><div class="empty">Todavía no tenés reservas</div></td></tr>'}</tbody></table></div>`)}`;
  },
  cuotas(s) {
    const charges = meCharges(s);
    return `${head('Cuotas', 'Tus obligaciones y vencimientos.', '')}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Período</th><th>Concepto</th><th>Total</th><th>Pagado</th><th>Saldo</th><th>Vence</th><th>Estado</th><th></th></tr></thead>
      <tbody>${charges.map((c) => `<tr><td class="name">${esc(c.periodLabel)}</td><td>${esc(c.concept)}</td><td class="num">${money(c.total)}</td><td class="num">${money(c.paid)}</td><td class="num">${money(c.balance)}</td><td>${fmtDate(c.due)}</td><td>${statusBadge(c.status)}</td><td><div class="cell-actions">${c.balance > 0 ? `<button class="btn btn--sm btn--soft" type="button" data-act="member-pay" data-id="${c.id}">Pagar</button><button class="btn btn--sm" type="button" data-act="member-receipt" data-id="${c.id}">Comprobante</button>` : `<button class="btn btn--sm" type="button" data-act="member-charge" data-id="${c.id}">Ver</button>`}</div></td></tr>`).join('')}</tbody></table></div>`;
  },
  pagos(s) {
    const payments = s.payments.filter((p) => p.personId === s.me.id);
    return `${head('Pagos', 'Historial de pagos acreditados.', '')}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Concepto</th><th>Método</th><th>Importe</th><th>Estado</th><th>Referencia</th></tr></thead>
      <tbody>${payments.map((p) => `<tr><td>${fmtDate(p.date)}</td><td>${esc(p.concept || 'Cuota')}</td><td>${esc(p.method)}</td><td class="num">${money(p.amount)}</td><td>${statusBadge(p.status)}</td><td class="num">${esc(p.ref)}</td></tr>`).join('') || '<tr><td colspan="6"><div class="empty">Sin pagos registrados</div></td></tr>'}</tbody></table></div>`;
  },
  asistencias(s) {
    const records = s.attendance.filter((a) => a.personId === s.me.id);
    const fallback = card(
      'Últimas clases',
      `<div class="feed">${(s.schedule || []).filter((x) => (s.me.activityIds || []).includes(x.activityId)).slice(0, 5).map((x) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(byId(s.activities, x.activityId)?.name || '')}</b><span>${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][x.day - 1]} · ${esc(x.start)}</span></div><time>${statusBadge('Presente')}</time></div>`).join('')}</div>`,
    );
    const table = `<div class="table-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Actividad</th><th>Estado</th></tr></thead><tbody>${records.map((a) => `<tr><td>${fmtDate(a.date)}</td><td>${esc(byId(s.activities, a.activityId)?.name || '')}</td><td>${statusBadge(a.status)}</td></tr>`).join('')}</tbody></table></div>`;
    return `${head('Asistencias', 'Tu historial de clases.', '')}${records.length ? table : fallback}`;
  },
  niveles(s) {
    const mine = s.assessments.filter((a) => a.personId === s.me.id);
    const level = byId(s.levels, mine[0]?.levelId) || s.levels[0];
    return `${head('Niveles y evaluaciones', 'Tu progreso en la escuela de natación.', '')}
      <div class="grid-2">
        ${card('Nivel actual', `<div style="display:flex;align-items:center;gap:16px">${donut(s.levels.map((l) => ({ value: l.order <= (level?.order || 1) ? 1 : 0.15, color: l.order <= (level?.order || 1) ? '#06b6d4' : '#e2e8f0' })), String(level?.order || 1), 'de 5')}
          <div><b style="font-size:16px">${esc(level?.name || 'Inicial 1')}</b><p style="font-size:11px;color:var(--p-muted);margin-top:3px">${esc(level?.description || '')}</p></div></div>`)}
        ${card('Evaluaciones', `<div class="feed">${mine.length ? mine.map((a) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(byId(s.levels, a.levelId)?.name || '')}</b><span>${esc(a.notes)}</span></div><time>${a.score}/10 · ${fmtDate(a.date)}</time></div>`).join('') : '<div class="empty"><b>Sin evaluaciones</b>Tu profesor registrará la primera evaluación.</div>'}</div>`)}
      </div>`;
  },
  recuperaciones(s) {
    const mine = s.recoveries.filter((r) => r.personId === s.me.id);
    return `${head('Recuperaciones', 'Clases recuperadas y solicitudes.',
      `${btn('Solicitar recuperación', 'member-recovery', { primary: true, icon: 'plus' })}`)}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Actividad</th><th>Clase original</th><th>Recuperación</th><th>Motivo</th><th>Estado</th></tr></thead>
      <tbody>${mine.map((r) => `<tr><td class="name">${esc(byId(s.activities, r.activityId)?.name || '')}</td><td>${fmtDate(r.originalDate)}</td><td>${fmtDate(r.date)}</td><td>${esc(r.motive)}</td><td>${statusBadge(r.status)}</td></tr>`).join('') || '<tr><td colspan="5"><div class="empty">No tenés recuperaciones registradas</div></td></tr>'}</tbody></table></div>`;
  },
  credencial(s) {
    return `${head('Credencial', 'Tu identificación digital para acceder al natatorio.', '')}
      <div class="grid-2">
        <div class="card" style="background:linear-gradient(150deg,#06203a,#030f1f);color:#fff;border-color:rgba(103,232,249,.25)">
          <div style="display:flex;align-items:center;gap:9px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.6)"><span style="width:26px;height:26px;border-radius:8px;background:#67e8f9;color:#04212e;display:grid;place-items:center;font-weight:700">${esc(s.company.name.slice(0, 1))}</span>${esc(s.company.name)}</div>
          <div style="font-size:22px;font-weight:700;letter-spacing:-.03em;margin-top:16px">${esc(s.me.name)}</div>
          <div style="font-size:11px;color:rgba(255,255,255,.65)">${esc(s.me.memberNo)} · ${esc(s.company.site)}</div>
          <div style="background:#fff;border-radius:12px;padding:10px;width:150px;height:150px;margin:18px auto;display:grid;place-items:center">${qr(23)}</div>
          <p style="text-align:center;font-size:9px;color:rgba(255,255,255,.55)">Código de demostración, no válido para acceso real.</p>
        </div>
        ${card('Cómo usarla', `<div class="feed">
          <div class="feed__item"><span class="feed__dot"></span><div><b>En recepción</b><span>Mostrá el código desde el portal o la app.</span></div></div>
          <div class="feed__item"><span class="feed__dot"></span><div><b>Acceso físico</b><span>La credencial habilita el molinete según tu plan.</span></div></div>
          <div class="feed__item"><span class="feed__dot"></span><div><b>Sin señal</b><span>La app guarda la credencial para mostrarla offline.</span></div></div>
        </div>`)}
      </div>`;
  },
  perfil(s) {
    return `${head('Perfil', 'Tus datos y tu grupo familiar.', `${btn('Editar datos', 'noop', { soft: true, icon: 'edit' })}`)}
      <div class="grid-2">
        ${card('Datos personales', `<div class="detail-list">
          <div><dt>Nombre</dt><dd>${esc(s.me.name)}</dd></div>
          <div><dt>DNI</dt><dd>${esc(s.me.dni)}</dd></div>
          <div><dt>Email</dt><dd>${esc(s.me.email)}</dd></div>
          <div><dt>Teléfono</dt><dd>${esc(s.me.phone)}</dd></div>
          <div><dt>Número de socio</dt><dd>${esc(s.me.memberNo)}</dd></div>
          <div><dt>Alta</dt><dd>${fmtDate(s.me.joined)}</dd></div>
        </div>`)}
        ${card('Grupo familiar', myFamily(s) ? `<div class="feed">${myFamily(s).memberIds.map((id) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(byId(s.people, id)?.name || '')}</b><span>${id === s.me.id ? 'Titular de la cuenta' : 'Integrante'}</span></div><time>${statusBadge(byId(s.people, id)?.status || '—')}</time></div>`).join('')}</div>` : '<div class="empty">Sin grupo familiar</div>')}
      </div>`;
  },
};

/* ---------------- Deportiva ---------------- */
const deportiva = {
  inicio(s) {
    const charges = meCharges(s);
    const next = charges.find((c) => c.balance > 0);
    const courses = myActivities(s);
    return `${head(`Hola, ${s.me.first}`, 'Tus cursos, cuotas y novedades del club.',
      `${btn('Ver carnet', 'portal-nav', { soft: true, icon: 'qr' })}`)}
      <div class="portal-hero">
        <div><div style="font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--p-faint)">Alumno ${esc(s.me.memberNo)}</div>
          <h1 style="margin-top:4px">${esc(s.me.name)}</h1><p>${courses.map((c) => esc(c.name)).join(' · ') || 'Sin curso asignado'}</p>
          <div class="portal-hero__badges">${statusBadge(s.me.status)}</div></div>
        <div class="portal-hero__cta">${btn('Pagar cuota', 'member-pay', { primary: true, icon: 'card', id: next?.id })}</div>
      </div>
      ${next ? `<div class="m-alert" style="margin-bottom:12px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17h.01"/></svg><div><b>Cuota pendiente</b>${esc(next.periodLabel)} · ${money(next.balance)}<br/><button type="button" data-act="member-pay" data-id="${next.id}" class="m-alert__link" style="font-weight:600">Pagar ahora</button></div></div>` : ''}
      <div class="grid-2-1">
        ${card('Mis cursos', `<div class="feed">${courses.map((c) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(c.name)}</b><span>${esc(byId(s.staff, c.teacherId)?.name || '')} · ${esc(c.time)}</span></div><button class="btn btn--sm" type="button" data-act="portal-nav" data-screen="cursos">Ver</button></div>`).join('')}</div>`)}
        ${card('Próximos eventos', `<div class="feed">${s.events.map((e) => `<div class="feed__item"><span class="feed__dot" style="background:var(--p-amber)"></span><div><b>${esc(e.title)}</b><span>${fmtDate(e.date)} · ${esc(e.place)}</span></div></div>`).join('')}</div>`)}
      </div>
      <div class="section-label">Accesos rápidos</div>
      ${tiles([
        ['Pagos', 'Cuotas y comprobantes', 'card', 'portal-nav', 'pagos'],
        ['Documentos', 'Legajo y autorizaciones', 'doc', 'portal-nav', 'documentos'],
        ['Indumentaria', 'Tienda del club', 'shirt', 'portal-nav', 'indumentaria'],
        ['Eventos', 'Entradas y check-in', 'calendar', 'portal-nav', 'eventos'],
        ['Familia', 'Vínculos y hermanos', 'family', 'portal-nav', 'familia'],
        ['Carnet', 'Credencial digital', 'qr', 'portal-nav', 'credencial'],
      ])}`;
  },
  cursos(s) {
    return `${head('Mis cursos', 'Cursos, horarios y asistencia.', '')}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Curso</th><th>Profesor</th><th>Días</th><th>Horario</th><th>Asistencia</th></tr></thead>
      <tbody>${myActivities(s).map((c) => `<tr><td class="name">${esc(c.name)}</td><td>${esc(byId(s.staff, c.teacherId)?.name || '')}</td><td>${(c.days || []).map((d) => ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][d - 1]).join(' · ')}</td><td>${esc(c.time)}</td><td>${statusBadge('Presente')} 92%</td></tr>`).join('')}</tbody></table></div>
      ${card('Próxima clase', `<div class="feed">${(s.schedule || []).filter((x) => (s.me.activityIds || []).includes(x.activityId)).slice(0, 3).map((x) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(byId(s.courses, x.activityId)?.name || '')}</b><span>${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][x.day - 1]} · ${esc(x.start)}</span></div></div>`).join('')}</div>`)}`;
  },
  pagos(s) {
    const charges = meCharges(s);
    return `${head('Pagos', 'Cuotas, pagos y comprobantes.', '')}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Período</th><th>Curso</th><th>Total</th><th>Saldo</th><th>Vence</th><th>Estado</th><th></th></tr></thead>
      <tbody>${charges.map((c) => `<tr><td class="name">${esc(c.periodLabel)}</td><td>${esc(byId(s.courses, s.me.courseId)?.name || '')}</td><td class="num">${money(c.total)}</td><td class="num">${money(c.balance)}</td><td>${fmtDate(c.due)}</td><td>${statusBadge(c.status)}</td><td>${c.balance > 0 ? `<button class="btn btn--sm btn--soft" type="button" data-act="member-pay" data-id="${c.id}">Pagar</button>` : `<button class="btn btn--sm" type="button" data-act="member-charge" data-id="${c.id}">Ver</button>`}</td></tr>`).join('')}</tbody></table></div>
      ${card('Medios de pago', `<p style="font-size:11.5px;color:var(--p-muted);line-height:1.6">Podés pagar con Mercado Pago desde el portal o presentar un comprobante de transferencia. El pago se acredita y se refleja en tu saldo.</p>`)}`;
  },
  documentos(s) {
    const docs = s.documents.filter((d) => d.personId === s.me.id);
    return `${head('Documentos', 'Legajo y autorizaciones.', '')}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Documento</th><th>Estado</th><th>Solicitado</th><th>Vence</th><th></th></tr></thead>
      <tbody>${docs.map((d) => `<tr><td class="name">${esc(d.type)}</td><td>${statusBadge(d.status)}</td><td>${fmtDate(d.requested)}</td><td>${fmtDate(d.expires)}</td><td><button class="btn btn--sm" type="button" data-act="member-doc" data-id="${d.id}">Ver</button></td></tr>`).join('') || '<tr><td colspan="5"><div class="empty">Sin documentos</div></td></tr>'}</tbody></table></div>`;
  },
  indumentaria(s) {
    return `${head('Indumentaria', 'Tienda del club.', '')}
      <div class="grid-3">${s.clothing.map((p) => `<div class="card"><div class="card__head"><div><h2>${esc(p.name)}</h2><p>${esc(p.category)}</p></div>${statusBadge(p.stock ? 'Activo' : 'Inactivo')}</div>
        <div style="font-size:18px;font-weight:700;letter-spacing:-.03em">${money(p.price)}</div>
        <p style="font-size:10.5px;color:var(--p-faint);margin-top:2px">${p.stock ? `${p.stock} disponibles` : 'Sin stock'}</p>
        <button class="btn btn--sm btn--primary" type="button" data-act="member-buy" data-id="${p.id}" style="margin-top:10px"${p.stock ? '' : ' disabled'}>Agregar al carrito</button></div>`).join('')}</div>`;
  },
  eventos(s) {
    return `${head('Eventos', 'Cartelera y entradas.', '')}
      <div class="grid-2">${s.events.map((e) => `<div class="card"><div class="card__head"><div><h2>${esc(e.title)}</h2><p>${fmtDate(e.date)} · ${esc(e.time)} · ${esc(e.place)}</p></div>${statusBadge(e.status)}</div>
        <div style="font-size:13px;font-weight:600">${e.price ? money(e.price) : 'Sin cargo'}</div>
        <p style="font-size:10.5px;color:var(--p-faint);margin-top:2px">${e.capacity - e.sold} lugares disponibles</p>
        <button class="btn btn--sm btn--primary" type="button" data-act="member-event" data-id="${e.id}" style="margin-top:10px">Reservar entrada</button></div>`).join('')}</div>`;
  },
  credencial(s) {
    return natatorios.credencial(s);
  },
  familia(s) {
    const f = myFamily(s);
    return `${head('Familia', 'Grupo familiar y vínculos.', '')}
      ${f ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Integrante</th><th>Curso</th><th>Estado</th><th>Saldo</th></tr></thead><tbody>${f.memberIds.map((id) => { const p = byId(s.people, id); return `<tr><td class="name">${esc(p.name)}${id === s.me.id ? ' (vos)' : ''}</td><td>${esc(byId(s.courses, p.courseId)?.name || '—')}</td><td>${statusBadge(p.status)}</td><td class="num">${money(sum(s.charges.filter((c) => c.personId === id), (c) => c.balance))}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="card"><div class="empty">No pertenecés a un grupo familiar</div></div>'}
      ${card('Solicitar vínculo', `<p style="font-size:11.5px;color:var(--p-muted);line-height:1.6">Podés solicitar vincular a un hermano o integrante de tu familia. La administración del club revisa y aprueba la solicitud.</p><button class="btn btn--sm btn--soft" type="button" data-act="noop" data-msg="La solicitud de vínculo se envía a la administración." style="margin-top:10px">Nueva solicitud</button>`)}`;
  },
  perfil(s) {
    return `${head('Perfil', 'Tus datos personales.', '')}
      <div class="grid-2">${card('Datos', `<div class="detail-list">
        <div><dt>Nombre</dt><dd>${esc(s.me.name)}</dd></div>
        <div><dt>DNI</dt><dd>${esc(s.me.dni)}</dd></div>
        <div><dt>Email</dt><dd>${esc(s.me.email)}</dd></div>
        <div><dt>Teléfono</dt><dd>${esc(s.me.phone)}</dd></div>
        <div><dt>Número de alumno</dt><dd>${esc(s.me.memberNo)}</dd></div>
      </div>`)}${card('Cuenta', `<p style="font-size:11.5px;color:var(--p-muted);line-height:1.6">Desde la administración se actualizan tus datos y se gestionan las credenciales de acceso. En la app móvil también podés activar el desbloqueo biométrico.</p>`)}</div>`;
  },
};

/* ---------------- Educativa ---------------- */
const educativa = {
  inicio(s) {
    const charges = meCharges(s);
    const next = charges.find((c) => c.balance > 0);
    const formation = byId(s.formations, s.me.formationId);
    return `${head(`Hola, ${s.me.first}`, 'Tu formación, materias y trámites.',
      `${btn('Ver carnet', 'portal-nav', { soft: true, icon: 'qr' })}`)}
      <div class="portal-hero"><div><div style="font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--p-faint)">Legajo ${esc(s.me.memberNo)}</div>
        <h1 style="margin-top:4px">${esc(s.me.name)}</h1><p>${esc(formation?.name || '')} · ${esc(byId(s.commissions, s.me.commissionId)?.name || '')}</p>
        <div class="portal-hero__badges">${statusBadge('Activo')}${statusBadge('Alumno regular')}</div></div>
        <div class="portal-hero__cta">${btn('Pagar cuota', 'member-pay', { primary: true, icon: 'card', id: next?.id })}</div></div>
      ${next ? `<div class="m-alert" style="margin-bottom:12px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17h.01"/></svg><div><b>Cuota pendiente</b>${esc(next.periodLabel)} · ${money(next.balance)}<br/><button type="button" data-act="member-pay" data-id="${next.id}" class="m-alert__link" style="font-weight:600">Pagar ahora</button></div></div>` : ''}
      <div class="grid-2-1">
        ${card('Materias del período', `<div class="feed">${s.subjects.filter((m) => m.formationId === s.me.formationId).map((m) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(m.name)}</b><span>${m.year}° año · ${m.hours} horas</span></div><time>${statusBadge('En curso')}</time></div>`).join('')}</div>`)}
        ${card('Novedades', `<div class="feed">${s.announcements.map((a) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(a.title)}</b><span>${esc(a.audience)}</span></div><time>${fmtDate(a.date)}</time></div>`).join('')}</div>`)}
      </div>
      <div class="section-label">Accesos rápidos</div>
      ${tiles([
        ['Formaciones', 'Tu carrera', 'grad', 'portal-nav', 'formaciones'],
        ['Pagos', 'Cuotas y comprobantes', 'card', 'portal-nav', 'pagos'],
        ['Certificaciones', 'Trámites y títulos', 'doc', 'portal-nav', 'certificaciones'],
        ['Académico', 'Materias y notas', 'book', 'portal-nav', 'academico'],
        ['Calendario', 'Mesas y clases', 'calendar', 'portal-nav', 'calendario'],
        ['Mensajes', 'Comunicaciones', 'bell', 'portal-nav', 'mensajes'],
      ])}`;
  },
  formaciones(s) {
    const f = byId(s.formations, s.me.formationId);
    return `${head('Formaciones', 'Tu carrera y comisión.', '')}
      ${card(f?.name || '', `<div class="grid-2"><div class="detail-list">
        <div><dt>Tipo</dt><dd>${esc(f?.type || '')}</dd></div>
        <div><dt>Duración</dt><dd>${esc(f?.duration || '')}</dd></div>
        <div><dt>Modalidad</dt><dd>${esc(f?.modality || '')}</dd></div>
        <div><dt>Cursada</dt><dd>${esc(byId(s.commissions, s.me.commissionId)?.schedule || '')}</dd></div>
        <div><dt>Docente</dt><dd>${esc(byId(s.staff, byId(s.commissions, s.me.commissionId)?.teacherId)?.name || '')}</dd></div>
      </div><div>${s.subjects.filter((m) => m.formationId === s.me.formationId).map((m) => `<div class="tile" style="margin-bottom:7px"><span class="tile__icon">${ico('book')}</span><div><b>${esc(m.name)}</b><span>${m.year}° año · ${m.hours} h</span></div></div>`).join('')}</div></div>`)}
      <div class="grid-2">${card('Trayectoria', `<div class="feed"><div class="feed__item"><span class="feed__dot"></span><div><b>Inscripción aprobada</b><span>${fmtDate(s.me.joined)}</span></div></div><div class="feed__item"><span class="feed__dot"></span><div><b>Cursada en curso</b><span>${esc(f?.duration || '')}</span></div></div><div class="feed__item"><span class="feed__dot"></span><div><b>Próximo hito</b><span>Mesas de diciembre</span></div></div></div>`)}
      ${card('Documentación', `<p style="font-size:11.5px;color:var(--p-muted);line-height:1.6">El legajo y las autorizaciones se gestionan desde Documentos. La secretaría académica valida cada presentación.</p><button class="btn btn--sm btn--soft" type="button" data-act="portal-nav" style="margin-top:10px" data-screen="documentos">Ir a documentos</button>`)}</div>`;
  },
  pagos(s) {
    const charges = meCharges(s);
    return `${head('Pagos', 'Obligaciones y comprobantes.', '')}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Período</th><th>Formación</th><th>Total</th><th>Saldo</th><th>Vence</th><th>Estado</th><th></th></tr></thead>
      <tbody>${charges.map((c) => `<tr><td class="name">${esc(c.periodLabel)}</td><td>${esc(byId(s.formations, s.me.formationId)?.name || '')}</td><td class="num">${money(c.total)}</td><td class="num">${money(c.balance)}</td><td>${fmtDate(c.due)}</td><td>${statusBadge(c.status)}</td><td>${c.balance > 0 ? `<button class="btn btn--sm btn--soft" type="button" data-act="member-pay" data-id="${c.id}">Pagar</button>` : `<button class="btn btn--sm" type="button" data-act="member-charge" data-id="${c.id}">Ver</button>`}</td></tr>`).join('')}</tbody></table></div>`;
  },
  certificaciones(s) {
    const mine = s.certificates.filter((c) => c.personId === s.me.id);
    return `${head('Certificaciones', 'Trámites, constancias y títulos.',
      `${btn('Solicitar certificado', 'member-cert', { primary: true, icon: 'doc' })}`)}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Certificado</th><th>Formación</th><th>Importe</th><th>Solicitado</th><th>Estado</th></tr></thead>
      <tbody>${mine.map((c) => `<tr><td class="name">${esc(c.type)}</td><td>${esc(byId(s.formations, c.formationId)?.name || '')}</td><td class="num">${money(c.amount)}</td><td>${fmtDate(c.requested)}</td><td>${statusBadge(c.status)}</td></tr>`).join('') || '<tr><td colspan="5"><div class="empty">Sin solicitudes</div></td></tr>'}</tbody></table></div>`;
  },
  academico(s) {
    const grades = s.grades.filter((g) => g.personId === s.me.id);
    return `${head('Académico', 'Materias, notas y exámenes.', '')}
      <div class="grid-2-1">
        ${card('Calificaciones', `<div class="table-wrap"><table class="tbl"><thead><tr><th>Materia</th><th>Evaluación</th><th>Nota</th><th>Estado</th></tr></thead>
          <tbody>${grades.map((g) => `<tr><td class="name">${esc(byId(s.subjects, g.subjectId)?.name || '')}</td><td>${esc(g.exam)}</td><td class="num">${g.grade}</td><td>${statusBadge(g.status)}</td></tr>`).join('') || '<tr><td colspan="4"><div class="empty">Sin notas registradas</div></td></tr>'}</tbody></table></div>`)}
        ${card('Promedio', `<div style="text-align:center;padding:12px"><b style="font-size:32px;letter-spacing:-.05em">${grades.length ? (sum(grades, (g) => g.grade) / grades.length).toFixed(1) : '—'}</b><p style="font-size:10.5px;color:var(--p-faint)">promedio general</p></div>`)}
      </div>`;
  },
  mensajes(s) {
    return `${head('Mensajes', 'Comunicaciones con la institución.', '')}
      <div class="grid-2-1">${card('Bandeja', `<div class="feed">${s.announcements.map((a) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(a.title)}</b><span>${esc(a.body)}</span></div><time>${fmtDate(a.date)}</time></div>`).join('')}</div>`)}
        ${card('Nuevo mensaje', `<div class="field"><label for="pmsg">Mensaje</label><textarea id="pmsg" placeholder="Escribí tu consulta…"></textarea></div><button class="btn btn--primary btn--sm" type="button" data-act="member-message" style="margin-top:10px">Enviar</button>`)}</div>`;
  },
  documentos(s) {
    const docs = s.documents.filter((d) => d.personId === s.me.id);
    return `${head('Documentos', 'Documentación de tu legajo.', '')}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Documento</th><th>Estado</th><th>Solicitado</th><th>Vence</th><th></th></tr></thead>
      <tbody>${docs.map((d) => `<tr><td class="name">${esc(d.type)}</td><td>${statusBadge(d.status)}</td><td>${fmtDate(d.requested)}</td><td>${fmtDate(d.expires)}</td><td><button class="btn btn--sm" type="button" data-act="member-doc" data-id="${d.id}">Ver</button></td></tr>`).join('') || '<tr><td colspan="5"><div class="empty">Sin documentos</div></td></tr>'}</tbody></table></div>`;
  },
  calendario(s) {
    return `${head('Mi calendario', 'Clases, mesas y eventos.', '')}
      <section class="cal"><div class="cal__head"><h3>Diciembre 2026</h3></div>${monthGrid(2026, 11, { 9: [{ label: '18:00 Clase' }], 10: [{ label: '09:00 Mesa' }], 14: [{ label: '18:00 Clase' }], 16: [{ label: '18:00 Clase' }], 18: [{ label: '19:00 Colación', tone: 'cal__ev--green' }] }, 18)}</section>`;
  },
  perfil(s) {
    return `${head('Perfil', 'Tus datos y tu cuenta.', '')}
      <div class="grid-2">${card('Datos', `<div class="detail-list"><div><dt>Nombre</dt><dd>${esc(s.me.name)}</dd></div><div><dt>DNI</dt><dd>${esc(s.me.dni)}</dd></div><div><dt>Email</dt><dd>${esc(s.me.email)}</dd></div><div><dt>Teléfono</dt><dd>${esc(s.me.phone)}</dd></div><div><dt>Legajo</dt><dd>${esc(s.me.memberNo)}</dd></div></div>`)}
      ${card('Formación', `<div class="detail-list"><div><dt>Carrera</dt><dd>${esc(byId(s.formations, s.me.formationId)?.name || '')}</dd></div><div><dt>Comisión</dt><dd>${esc(byId(s.commissions, s.me.commissionId)?.name || '')}</dd></div><div><dt>Estado</dt><dd>${statusBadge('Activo')}</dd></div></div>`)}</div>`;
  },
};

/* ---------------- Fitness ---------------- */
const fitness = {
  inicio(s) {
    const m = s.memberships.find((x) => x.id === s.me.membershipId);
    const plan = byId(s.plans, s.me.planId);
    const charges = meCharges(s);
    const next = charges.find((c) => c.balance > 0);
    return `${head(`Hola, ${s.me.first}`, 'Tu membresía, horarios y cuotas.',
      `${btn('Ver credencial', 'portal-nav', { soft: true, icon: 'qr' })}`)}
      <div class="portal-hero"><div><div style="font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--p-faint)">Socio ${esc(s.me.memberNo)}</div>
        <h1 style="margin-top:4px">${esc(s.me.name)}</h1><p>${esc(plan?.name || '')} · ${esc(s.company.site)}</p><div class="portal-hero__badges">${statusBadge(m?.status || 'Activa')}</div></div>
        <div class="portal-hero__cta">${btn('Pagar cuota', 'member-pay', { primary: true, icon: 'card', id: next?.id })}</div></div>
      ${next ? `<div class="m-alert" style="margin-bottom:12px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17h.01"/></svg><div><b>Cuota pendiente</b>${esc(next.periodLabel)} · ${money(next.balance)}<br/><button type="button" data-act="member-pay" data-id="${next.id}" class="m-alert__link" style="font-weight:600">Pagar ahora</button></div></div>` : ''}
      <div class="grid-2-1">${card('Mis membresías', `<div class="feed"><div class="feed__item"><span class="feed__dot"></span><div><b>${esc(plan?.name || '')}</b><span>${(plan?.modalityIds || []).map((x) => esc(byId(s.modalities, x)?.name)).join(' · ')}</span></div><time>${fmtDate(m?.end)}</time></div></div>
        <div class="progress" style="margin-top:10px"><i style="width:68%"></i></div><p style="font-size:10px;color:var(--p-faint);margin-top:5px">Vigencia hasta ${fmtDate(m?.end)}</p>`)}
        ${card('Próximas clases', `<div class="feed">${s.schedules.filter((x) => (plan?.modalityIds || []).includes(x.modalityId)).slice(0, 3).map((x) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(byId(s.modalities, x.modalityId)?.name || '')}</b><span>${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][x.day - 1]} · ${esc(x.start)}</span></div><time>${x.capacity - x.waitlist} libres</time></div>`).join('')}</div>`)}</div>
      <div class="section-label">Accesos rápidos</div>
      ${tiles([
        ['Membresías', 'Tu plan y cobertura', 'card', 'portal-nav', 'membresias'],
        ['Horarios', 'Clases disponibles', 'calendar', 'portal-nav', 'horarios'],
        ['Asistencia', 'Historial de ingresos', 'check', 'portal-nav', 'asistencias'],
        ['Credencial', 'Acceso al gimnasio', 'qr', 'portal-nav', 'credencial'],
        ['Documentos', 'Apto físico', 'doc', 'portal-nav', 'documentos'],
        ['Pagos', 'Cuotas y comprobantes', 'money', 'portal-nav', 'pagos'],
      ])}`;
  },
  membresias(s) {
    const m = s.memberships.find((x) => x.id === s.me.membershipId);
    const plan = byId(s.plans, s.me.planId);
    return `${head('Membresías', 'Plan, cobertura y vigencia.', '')}
      ${card(plan?.name || '', `<div class="grid-2"><div class="detail-list">
        <div><dt>Precio</dt><dd>${money(plan?.price || 0)} por mes</dd></div>
        <div><dt>Vigencia</dt><dd>${fmtDate(m?.start)} – ${fmtDate(m?.end)}</dd></div>
        <div><dt>Cobertura</dt><dd>${(plan?.modalityIds || []).map((x) => esc(byId(s.modalities, x)?.name)).join(', ')}</dd></div>
        <div><dt>Horario</dt><dd>${esc(byId(s.schedules, m?.scheduleId)?.start || 'Sin asignar')}</dd></div>
        <div><dt>Estado</dt><dd>${statusBadge(m?.status || '—')}</dd></div>
      </div><div><div class="tile"><span class="tile__icon">${ico('card')}</span><div><b>Solicitar cambio de plan</b><span>La administración revisa la solicitud</span></div></div><div class="tile" style="margin-top:7px"><span class="tile__icon">${ico('calendar')}</span><div><b>Reservar horario</b><span>Según cupo disponible</span></div></div></div></div>`)}
      ${card('Solicitudes', `<div class="feed"><div class="feed__item"><span class="feed__dot"></span><div><b>Sin solicitudes pendientes</b><span>Cualquier cambio se informa a la administración.</span></div></div></div>`)}`;
  },
  horarios(s) {
    return `${head('Horarios', 'Clases disponibles esta semana.', '')}
      <div class="grid-2">${s.schedules.map((x) => `<div class="card"><div class="card__head"><div><h2>${esc(byId(s.modalities, x.modalityId)?.name || '')}</h2><p>${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][x.day - 1]} · ${esc(x.start)} – ${esc(x.end)}</p></div>${statusBadge(x.capacity - x.waitlist > 0 ? 'Activa' : 'Pendiente')}</div>
        <div class="progress"><i style="width:${Math.round(((x.capacity - x.waitlist) / x.capacity) * 100)}%"></i></div>
        <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:10.5px;color:var(--p-muted)"><span>${x.capacity - x.waitlist} de ${x.capacity} lugares</span><span>${esc(byId(s.staff, x.teacherId)?.name || '')}</span></div>
        <button class="btn btn--sm btn--soft" type="button" data-act="member-book" data-id="${x.id}" style="margin-top:9px">Reservar lugar</button></div>`).join('')}</div>`;
  },
  asistencias(s) {
    const mine = s.attendance.filter((a) => a.personId === s.me.id);
    return `${head('Asistencia', 'Tus ingresos al gimnasio.', '')}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Clase</th><th>Método</th><th>Resultado</th></tr></thead>
      <tbody>${mine.map((a) => `<tr><td>${fmtDate(a.date)}</td><td>${esc(byId(s.modalities, byId(s.schedules, a.scheduleId)?.modalityId)?.name || '')}</td><td>${esc(a.method)}</td><td>${statusBadge(a.result === 'Ingreso' ? 'Presente' : 'Rechazado')}</td></tr>`).join('') || '<tr><td colspan="4"><div class="empty">Sin registros</div></td></tr>'}</tbody></table></div>`;
  },
  credencial(s) {
    return natatorios.credencial(s);
  },
  documentos(s) {
    return deportiva.documentos(s);
  },
  pagos(s) {
    return natatorios.cuotas(s).replace('Cuotas', 'Pagos');
  },
  perfil(s) {
    return deportiva.perfil(s);
  },
};

const SCREENS = { natatorios, deportiva, educativa, fitness };

function qr(size) {
  const cells = [];
  let seed = 11;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const finder = (x < 7 && y < 7) || (x > size - 8 && y < 7) || (x < 7 && y > size - 8);
      const inside = finder && !((x === 1 || x === 6) && y >= 1 && y <= 6) && !(x >= 1 && x <= 6 && (y === 1 || y === 6));
      const value = finder ? inside : rnd() > 0.5;
      if (value) cells.push(`<rect x="${x}" y="${y}" width="1" height="1" />`);
    }
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="130" height="130" fill="#0b1b33" role="img" aria-label="Credencial QR de demostración">${cells.join('')}</svg>`;
}

/* ---------------- Member actions ---------------- */
export function runPortalAction(act, el, vertical, refresh) {
  const s = window.__ccdemoState(vertical);
  const id = el?.dataset?.id;
  const me = s.me;

  if (act === 'member-pay') {
    const charge = id ? byId(s.charges, id) : s.charges.find((c) => c.personId === me.id && c.balance > 0);
    if (!charge) {
      toast('No tenés cuotas pendientes', 'warn');
      return true;
    }
    openModal({
      title: 'Pagar cuota',
      subtitle: `${charge.periodLabel} · ${money(charge.balance)}`,
      body: `<div class="field"><label for="mpMethod">Medio de pago</label><select id="mpMethod"><option>Mercado Pago</option><option>Transferencia</option><option>Efectivo en recepción</option></select></div>
        <p style="font-size:11px;color:var(--p-muted);line-height:1.6">Pago simulado. En el producto real, Mercado Pago se conecta con la cuenta de la institución y el pago se acredita automáticamente.</p>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="member-confirm-pay" data-id="${charge.id}">Confirmar pago</button>`,
    });
    return true;
  }

  if (act === 'member-confirm-pay') {
    const charge = byId(s.charges, id);
    const method = document.getElementById('mpMethod').value;
    charge.paid = charge.total;
    charge.balance = 0;
    charge.status = 'Pagado';
    s.payments.push({ id: `mp${Date.now()}`, personId: charge.personId, chargeIds: [charge.id], amount: charge.total, method, date: DEMO_TODAY, status: 'Aprobado', ref: `MP-${Math.floor(Math.random() * 900000 + 100000)}`, concept: charge.concept });
    window.__ccdemoSave();
    toast('Pago acreditado. Tu saldo quedó al día.');
    closeModal();
    refresh();
    return true;
  }

  if (act === 'member-receipt') {
    const charge = byId(s.charges, id);
    openModal({
      title: 'Presentar comprobante',
      subtitle: `${charge.periodLabel} · saldo ${money(charge.balance)}`,
      body: `<div class="field"><label for="rcAmount">Importe transferido</label><input id="rcAmount" type="number" value="${charge.balance}" /></div>
        <div class="field"><label for="rcRef">Referencia / número de operación</label><input id="rcRef" placeholder="Ej. 0092837465" /></div>
        <div class="field"><label for="rcFile">Comprobante</label><input id="rcFile" type="file" /></div>
        <p style="font-size:11px;color:var(--p-muted)">La presentación queda en revisión. La administración confirma el pago y actualiza el saldo.</p>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="member-send-receipt" data-id="${charge.id}">Enviar comprobante</button>`,
    });
    return true;
  }

  if (act === 'member-send-receipt') {
    toast('Comprobante enviado. Queda pendiente de aprobación.');
    closeModal();
    refresh();
    return true;
  }

  if (act === 'member-charge') {
    const c = byId(s.charges, id);
    openModal({
      title: 'Detalle de cuota',
      subtitle: c.periodLabel,
      body: `<div class="detail-list"><div><dt>Concepto</dt><dd>${esc(c.concept)}</dd></div><div><dt>Total</dt><dd>${money(c.total)}</dd></div><div><dt>Pagado</dt><dd>${money(c.paid)}</dd></div><div><dt>Saldo</dt><dd>${money(c.balance)}</dd></div><div><dt>Vencimiento</dt><dd>${fmtDate(c.due)}</dd></div><div><dt>Estado</dt><dd>${statusBadge(c.status)}</dd></div></div>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
    });
    return true;
  }

  if (act === 'member-reserve' || act === 'member-reserve-slot') {
    const slot = act === 'member-reserve-slot' ? byId(s.freeSwim, id) : s.freeSwim.find((f) => f.booked < f.slots);
    if (!slot) {
      toast('No hay franjas disponibles', 'warn');
      return true;
    }
    openModal({
      title: 'Reservar natación libre',
      subtitle: `${fmtDate(slot.date)} · ${slot.start} – ${slot.end}`,
      body: `<div class="field"><label for="mrPlaces">Lugares</label><input id="mrPlaces" type="number" value="1" min="1" max="${slot.slots - slot.booked}" /></div>
        <p style="font-size:11px;color:var(--p-muted)">La reserva descuenta disponibilidad y queda visible en la administración.</p>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="member-confirm-reserve" data-id="${slot.id}">Confirmar reserva</button>`,
    });
    return true;
  }

  if (act === 'member-confirm-reserve') {
    const slot = byId(s.freeSwim, id);
    const places = Math.max(1, Number(document.getElementById('mrPlaces').value) || 1);
    if (slot.booked + places > slot.slots) {
      toast('No hay lugares suficientes', 'warn');
      return true;
    }
    slot.booked += places;
    slot.status = slot.booked >= slot.slots ? 'Completa' : 'Abierta';
    s.reservations.push({ id: `res${Date.now()}`, personId: me.id, poolId: slot.poolId, date: slot.date, start: slot.start, end: slot.end, places, status: 'Confirmada' });
    window.__ccdemoSave();
    toast('Reserva confirmada');
    closeModal();
    refresh();
    return true;
  }

  if (act === 'cancel-reserve') {
    const r = byId(s.reservations, id);
    r.status = 'Cancelada';
    const slot = s.freeSwim.find((f) => f.date === r.date && f.start === r.start);
    if (slot) {
      slot.booked = Math.max(0, slot.booked - r.places);
      slot.status = 'Abierta';
    }
    window.__ccdemoSave();
    toast('Reserva cancelada', 'warn');
    refresh();
    return true;
  }

  if (act === 'member-recovery') {
    openModal({
      title: 'Solicitar recuperación',
      subtitle: 'Elegí la clase que querés recuperar',
      body: `<div class="modal__grid">
        <div class="field"><label for="recDate">Fecha de la clase original</label><input id="recDate" type="date" value="${DEMO_TODAY}" /></div>
        <div class="field"><label for="recNew">Fecha de recuperación</label><input id="recNew" type="date" value="2026-12-12" /></div>
        <div class="field"><label for="recMotive">Motivo</label><select id="recMotive"><option>Enfermedad</option><option>Viaje</option><option>Trámite</option><option>Otro</option></select></div>
      </div>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="member-send-recovery">Enviar solicitud</button>`,
    });
    return true;
  }

  if (act === 'member-send-recovery') {
    s.recoveries.push({
      id: `rec${Date.now()}`,
      personId: me.id,
      activityId: me.activityIds[0],
      originalDate: document.getElementById('recDate').value,
      date: document.getElementById('recNew').value,
      motive: document.getElementById('recMotive').value,
      status: 'Pendiente',
    });
    window.__ccdemoSave();
    toast('Solicitud enviada. Queda pendiente de aprobación.');
    closeModal();
    refresh();
    return true;
  }

  if (act === 'member-cert') {
    s.certificates.push({ id: `cert${Date.now()}`, personId: me.id, type: 'Constancia de alumno regular', formationId: me.formationId, amount: 0, status: 'Pendiente', requested: DEMO_TODAY });
    window.__ccdemoSave();
    toast('Solicitud de certificado registrada');
    refresh();
    return true;
  }

  if (act === 'member-doc') {
    const d = byId(s.documents, id);
    openModal({
      title: d.type,
      subtitle: `${d.status} · ${s.company.name}`,
      body: `<div class="detail-list"><div><dt>Solicitado</dt><dd>${fmtDate(d.requested)}</dd></div><div><dt>Presentado</dt><dd>${fmtDate(d.presented)}</dd></div><div><dt>Vence</dt><dd>${fmtDate(d.expires)}</dd></div></div>
        <div class="card" style="text-align:center;padding:24px;background:var(--p-surface-2)">${ico('doc')}<p style="font-size:11px;color:var(--p-muted);margin-top:8px">Vista previa de demostración. El archivo real se sirve con visor autenticado.</p></div>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
    });
    return true;
  }

  if (act === 'member-book') {
    toast('Lugar reservado. Se descontó un cupo del horario.');
    return true;
  }

  if (act === 'member-buy') {
    toast('Producto agregado al carrito (simulación)');
    return true;
  }

  if (act === 'member-event') {
    toast('Entrada reservada. El QR se emite en el portal.');
    return true;
  }

  if (act === 'member-message') {
    toast('Mensaje enviado a la institución');
    return true;
  }

  return false;
}
