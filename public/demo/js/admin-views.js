/* Admin custom views: dashboards, calendar, attendance, access, finance, settings… */

import { esc, ico, money, num, fmtDate, todayISO, openModal, closeModal, statusBadge, donut, bars, monthGrid, monthName, monthShort, iso, initials, downloadCSV, byId, sum, parseISO, toast } from './core.js';
import { DEMO_TODAY } from './seed.js';
import { kpiRow } from './admin.js';

const head = (title, sub, actions = '') => `
  <div class="page-head">
    <div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>
    <div class="page-head__actions">${actions}</div>
  </div>`;

const card = (title, body, extra = '') => `
  <section class="card">
    <div class="card__head"><div><h2>${esc(title)}</h2>${extra ? `<p>${esc(extra)}</p>` : ''}</div></div>
    ${body}
  </section>`;

const btn = (label, act, opts = {}) =>
  `<button class="btn${opts.primary ? ' btn--primary' : opts.soft ? ' btn--soft' : ''}${opts.sm ? ' btn--sm' : ''}" type="button" data-act="${act}"${opts.id ? ` data-id="${opts.id}"` : ''}${opts.module ? ` data-module="${opts.module}"` : ''}>${opts.icon ? ico(opts.icon) : ''}${label}</button>`;

const personName = (s, id) => byId(s.people, id)?.name || '—';

function donutLegend(segments, center, label) {
  return `<div class="donut-row">
    ${donut(segments, center, label)}
    <div class="legend">${segments
      .map((s) => `<div><i style="background:${s.color}"></i>${esc(s.label)}<b>${num(s.value)}</b></div>`)
      .join('')}</div>
  </div>`;
}

const color = {
  accent: '#06b6d4',
  green: '#10b981',
  amber: '#f59e0b',
  red: '#ef4444',
  blue: '#3b82f6',
  violet: '#8b5cf6',
  slate: '#94a3b8',
};

/* ---------------- Dashboard ---------------- */
function dashboard(vertical, s) {
  const active = s.people.filter((p) => p.status === 'Activo');
  const paid = s.charges.filter((c) => c.status === 'Pagado');
  const pending = s.charges.filter((c) => c.balance > 0);
  const overdue = s.charges.filter((c) => c.status === 'Vencida');
  const monthCharges = s.charges.filter((c) => c.period === '2026-12');
  const income = sum(s.payments, (p) => p.amount);
  const periods = ['2026-10', '2026-11', '2026-12'];

  if (vertical === 'natatorios') {
    return `${head('Inicio', 'Operación del natatorio, cobranza y accesos del día.',
      `${btn('Registrar pago', 'register-manual-payment', { soft: true, icon: 'money' })}${btn('Nuevo socio', 'new-person', { primary: true, icon: 'plus' })}`)}
      ${kpiRow([
        ['Socios activos', num(active.length), `${s.people.length} total`, 'users', 'ok'],
        ['Inscripciones activas', num(active.reduce((a, p) => a + p.activityIds.length, 0)), 'En ' + s.activities.length + ' actividades', 'swim'],
        ['Cuotas con saldo', num(pending.length), `${overdue.length} vencidas`, 'receipt', 'warn'],
        ['Deuda pendiente', money(sum(pending, (c) => c.balance)), `${new Set(pending.map((c) => c.personId)).size} socios`, 'alert', 'alert'],
      ])}
      ${kpiRow([
        ['Asistencias registradas', num(s.assessments.length * 12 + 248), 'Últimos 30 días', 'check'],
        ['Accesos del día', num(s.access.length), 'Credencial y NFC', 'lock', 'ok'],
        ['Recuperaciones pendientes', num(s.recoveries.filter((r) => r.status === 'Pendiente').length), 'Requieren aprobación', 'refresh', 'warn'],
        ['Clases de prueba', num(s.trials.filter((t) => t.status === 'Pendiente').length), 'Pendientes de confirmar', 'sparkles'],
      ])}
      <div class="grid-2-1">
        ${card('Ingresos por período', bars(periods.map((p) => ({ label: monthShort(Number(p.slice(5)) - 1), value: sum(s.charges.filter((c) => c.period === p), (c) => c.paid) })), ' ARS'), 'Cuotas cobradas por mes')}
        ${card('Estado de cuotas', donutLegend([
          { label: 'Pagadas', value: paid.length, color: color.green },
          { label: 'Pendientes', value: s.charges.filter((c) => c.status === 'Pendiente').length, color: color.amber },
          { label: 'Vencidas', value: overdue.length, color: color.red },
          { label: 'Parciales', value: s.charges.filter((c) => c.status === 'Parcial').length, color: color.blue },
        ], String(s.charges.length), 'cuotas totales'))}
      </div>
      <div class="grid-2" style="margin-top:10px">
        ${card('Pendientes administrativos', `
          <div class="table-wrap" style="max-height:260px">
            <table class="tbl" style="min-width:420px">
              <thead><tr><th>Socio</th><th>Concepto</th><th>Saldo</th><th>Vence</th></tr></thead>
              <tbody>${pending.slice(0, 5).map((c) => `<tr><td class="name">${esc(personName(s, c.personId))}</td><td>${esc(c.periodLabel)}</td><td class="num">${money(c.balance)}</td><td>${fmtDate(c.due)}</td></tr>`).join('')}</tbody>
            </table>
          </div>`, 'Cuotas con saldo abierto')}
        ${card('Actividad reciente', `<div class="feed">${s.access.slice(0, 5).map((a) => `<div class="feed__item"><span class="feed__dot" style="background:${a.result === 'Autorizado' ? color.green : color.red}"></span><div><b>${esc(personName(s, a.personId))}</b><span>${esc(a.reason)} · ${esc(a.method)}</span></div><time>${esc(a.date.split(' ')[1] || '')}</time></div>`).join('')}</div>`, 'Ingresos y rechazos')}
      </div>
      <div class="section-label">Acceso rápido</div>
      <div class="grid-3">
        ${btn('Tomar asistencia', 'admin-nav', { module: 'asistencias', soft: true, icon: 'check' })}
        ${btn('Nueva recuperación', 'new-recovery', { soft: true, icon: 'refresh' })}
        ${btn('Ver reportes', 'admin-nav', { module: 'reportes', soft: true, icon: 'chart' })}
      </div>`;
  }

  if (vertical === 'deportiva') {
    const byCourse = [...new Set(s.courses.map((c) => c.category))].map((cat) => ({
      label: cat,
      value: s.people.filter((p) => s.courses.some((c) => c.category === cat && p.activityIds.includes(c.id))).length,
    }));
    const attendanceRate = 86;
    return `${head('Hola, Carolina', 'Resumen del club, cobranza y documentación.',
      `${btn('Exportar', 'export-dashboard', { soft: true, icon: 'download' })}${btn('Nuevo alumno', 'new-person', { primary: true, icon: 'plus' })}`)}
      ${kpiRow([
        ['Alumnos activos', num(active.length), `${s.people.length} registrados`, 'users', 'ok'],
        ['Ingresos del mes', money(sum(monthCharges, (c) => c.paid)), 'Diciembre 2026', 'money'],
        ['Deuda pendiente', money(sum(pending, (c) => c.balance)), `${pending.length} cuotas`, 'alert', 'alert'],
        ['Cobranza', `${Math.round((sum(monthCharges, (c) => c.paid) / Math.max(1, sum(monthCharges, (c) => c.total))) * 100)}%`, 'Del período actual', 'chart', 'ok'],
      ])}
      ${kpiRow([
        ['Asistencia', `${attendanceRate}%`, 'Promedio mensual', 'check', 'ok'],
        ['Documentación', `${Math.round((s.documents.filter((d) => d.status === 'Aprobado').length / Math.max(1, s.documents.length)) * 100)}%`, 'Legajos completos', 'doc', 'warn'],
        ['Cursos activos', String(s.courses.length), `${s.schedule.length} clases semanales`, 'dumbbell'],
        ['Eventos próximos', String(s.events.length), 'Con inscripción abierta', 'calendar'],
      ])}
      <div class="grid-2-1">
        ${card('Alumnos por disciplina', bars(byCourse, ' alumnos'), 'Distribución de la matrícula')}
        ${card('Cobranza del mes', donutLegend([
          { label: 'Cobrado', value: sum(monthCharges, (c) => c.paid), color: color.green },
          { label: 'Pendiente', value: sum(monthCharges.filter((c) => c.status === 'Pendiente'), (c) => c.balance), color: color.amber },
          { label: 'Vencido', value: sum(monthCharges.filter((c) => c.status === 'Vencida'), (c) => c.balance), color: color.red },
        ], `${Math.round((sum(monthCharges, (c) => c.paid) / Math.max(1, sum(monthCharges, (c) => c.total))) * 100)}%`, 'cobrado'))}
      </div>
      <div class="grid-2" style="margin-top:10px">
        ${card('Próximos vencimientos', `<div class="table-wrap" style="max-height:250px"><table class="tbl" style="min-width:420px"><thead><tr><th>Alumno</th><th>Curso</th><th>Saldo</th><th>Vence</th></tr></thead><tbody>${pending.slice(0, 5).map((c) => `<tr><td class="name">${esc(personName(s, c.personId))}</td><td>${esc(byId(s.courses, byId(s.people, c.personId)?.courseId)?.name || '—')}</td><td class="num">${money(c.balance)}</td><td>${fmtDate(c.due)}</td></tr>`).join('')}</tbody></table></div>`)}
        ${card('Novedades y eventos', `<div class="feed">${s.announcements.map((a) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(a.title)}</b><span>${esc(a.audience)}</span></div><time>${fmtDate(a.date)}</time></div>`).join('')}${s.events.map((e) => `<div class="feed__item"><span class="feed__dot" style="background:${color.amber}"></span><div><b>${esc(e.title)}</b><span>${e.sold}/${e.capacity} entradas</span></div><time>${fmtDate(e.date)}</time></div>`).join('')}</div>`)}
      </div>`;
  }

  if (vertical === 'educativa') {
    const commissions = s.commissions;
    const occupancy = Math.round((sum(commissions, (c) => c.enrolled) / Math.max(1, sum(commissions, (c) => c.capacity))) * 100);
    return `${head('Resumen ejecutivo', 'Operación académica, finanzas y certificaciones.',
      `${btn('Inscribir alumno', 'new-person', { soft: true, icon: 'plus' })}${btn('Nueva comisión', 'new-commission', { primary: true, icon: 'plus' })}`)}
      ${kpiRow([
        ['Alumnos activos', num(active.length), `${s.formations.length} formaciones`, 'users', 'ok'],
        ['Inscripciones', num(sum(commissions, (c) => c.enrolled)), `${commissions.length} comisiones`, 'grad'],
        ['Recaudación', money(income), 'Pagos acreditados', 'money'],
        ['Deuda pendiente', money(sum(pending, (c) => c.balance)), `${overdue.length} cuotas vencidas`, 'alert', 'alert'],
      ])}
      ${kpiRow([
        ['Ocupación', `${occupancy}%`, 'Cupos utilizados', 'chart', 'warn'],
        ['Pagos en revisión', String(s.charges.filter((c) => c.status === 'Pendiente').length), 'Comprobantes presentados', 'receipt'],
        ['Certificaciones', String(s.certificates.filter((c) => c.status === 'Pendiente').length), 'Pendientes de emisión', 'doc', 'warn'],
        ['Graduados', '5', 'Ciclo 2026', 'award', 'ok'],
      ])}
      <div class="grid-2-1">
        ${card('Ocupación por formación', bars(s.formations.map((f) => ({ label: f.name.split(' ')[0], value: sum(commissions.filter((c) => c.formationId === f.id), (c) => c.enrolled) })), ' inscriptos'), 'Alumnos por formación')}
        ${card('Situación financiera', donutLegend([
          { label: 'Cobrado', value: income, color: color.green },
          { label: 'Pendiente', value: sum(pending.filter((c) => c.status === 'Pendiente'), (c) => c.balance), color: color.amber },
          { label: 'Vencido', value: sum(overdue, (c) => c.balance), color: color.red },
        ], money(income).replace('$', '$'), 'recaudado'))}
      </div>
      <div class="grid-2" style="margin-top:10px">
        ${card('Operación académica', `<div class="tile-row">${[
          ['Formaciones', s.formations.length, 'grad'],
          ['Comisiones', commissions.length, 'users'],
          ['Docentes', s.staff.filter((p) => p.role === 'Docente').length, 'user'],
          ['Clases del período', s.schedule.length, 'clock'],
          ['Graduados', 5, 'award'],
          ['Pagos en revisión', s.charges.filter((c) => c.status === 'Pendiente').length, 'receipt'],
        ].map(([t, v, i]) => `<div class="tile"><span class="tile__icon">${ico(i)}</span><div><b>${v}</b><span>${t}</span></div></div>`).join('')}</div>`)}
        ${card('Próximos vencimientos', `<div class="table-wrap" style="max-height:240px"><table class="tbl" style="min-width:400px"><thead><tr><th>Alumno</th><th>Formación</th><th>Saldo</th></tr></thead><tbody>${pending.slice(0, 5).map((c) => `<tr><td class="name">${esc(personName(s, c.personId))}</td><td>${esc(byId(s.formations, byId(s.people, c.personId)?.formationId)?.name || '—')}</td><td class="num">${money(c.balance)}</td></tr>`).join('')}</tbody></table></div>`)}
      </div>`;
  }

  // fitness
  const occupied = sum(s.schedules, (x) => x.capacity - x.waitlist);
  const capacity = sum(s.schedules, (x) => x.capacity);
  const methods = ['Mercado Pago', 'Transferencia', 'Efectivo', 'Débito automático'];
  return `${head('Dashboard', 'Socios, membresías, horarios y cobranza.',
    `${btn('Registrar cobro', 'register-manual-payment', { soft: true, icon: 'money' })}${btn('Nuevo socio', 'new-person', { primary: true, icon: 'plus' })}`)}
    ${kpiRow([
      ['Total socios', num(s.people.length), `${active.length} activos`, 'users', 'ok'],
      ['Membresías activas', num(s.memberships.filter((m) => m.status === 'Activa').length), `${s.memberships.filter((m) => m.status === 'Suspendida').length} suspendidas`, 'card'],
      ['Cupos ocupados', `${occupied}/${capacity}`, `${s.schedules.length} horarios`, 'clock', 'warn'],
      ['Cobrado', money(income), 'Pagos acreditados', 'money', 'ok'],
    ])}
    ${kpiRow([
      ['Facturado', money(sum(monthCharges, (c) => c.total)), 'Diciembre 2026', 'receipt'],
      ['Moras', money(sum(overdue, (c) => c.balance)), `${overdue.length} cuotas vencidas`, 'alert', 'alert'],
      ['Lista de espera', num(sum(s.schedules, (x) => x.waitlist)), 'Personas esperando cupo', 'list', 'warn'],
      ['Sobrecupos', num(s.overrides.length), 'Autorizaciones vigentes', 'plus'],
    ])}
    <div class="grid-2-1">
      ${card('Ocupación por horario', bars(s.schedules.map((x) => ({ label: x.start, value: x.capacity - x.waitlist })), ' socios'), 'Cupos ocupados por clase')}
      ${card('Cobros por método', donutLegend(methods.map((m, i) => ({ label: m, value: sum(s.payments.filter((p) => p.method === m), (p) => p.amount), color: [color.blue, color.accent, color.green, color.violet][i] })).filter((x) => x.value > 0), money(income).replace('$', '$'), 'cobrado'))}
    </div>
    <div class="grid-2" style="margin-top:10px">
      ${card('Actividad reciente', `<div class="feed">${s.attendance.slice(0, 6).map((a) => `<div class="feed__item"><span class="feed__dot" style="background:${a.result === 'Ingreso' ? color.green : color.red}"></span><div><b>${esc(personName(s, a.personId))}</b><span>${esc(byId(s.modalities, byId(s.schedules, a.scheduleId)?.modalityId)?.name || '')} · ${esc(a.method)}</span></div><time>${fmtDate(a.date)}</time></div>`).join('')}</div>`)}
      ${card('Cuotas con saldo', `<div class="table-wrap" style="max-height:250px"><table class="tbl" style="min-width:400px"><thead><tr><th>Socio</th><th>Plan</th><th>Saldo</th><th>Estado</th></tr></thead><tbody>${pending.slice(0, 5).map((c) => `<tr><td class="name">${esc(personName(s, c.personId))}</td><td>${esc(byId(s.plans, byId(s.people, c.personId)?.planId)?.name || '—')}</td><td class="num">${money(c.balance)}</td><td>${statusBadge(c.status)}</td></tr>`).join('')}</tbody></table></div>`)}
    </div>`;
}

/* ---------------- Calendar ---------------- */
function eventsForMonth(s, y, m) {
  const map = {};
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const weekday = ((new Date(y, m, d).getDay() + 6) % 7) + 1;
    const items = (s.schedule || s.schedules || []).filter((x) => Number(x.day) === weekday && x.status !== 'Inactivo');
    if (items.length) {
      map[d] = items.slice(0, 4).map((x) => {
        const act = byId(s.activities || s.courses || s.commissions || [], x.activityId);
        const mod = byId(s.modalities || [], x.modalityId);
        return { label: `${x.start} ${act?.name || mod?.name || 'Clase'}`, tone: x.status === 'Inactivo' ? '' : '' };
      });
    }
  }
  return map;
}

function calendar(vertical, s, ui) {
  const y = ui.cal?.y ?? 2026;
  const m = ui.cal?.m ?? 11;
  const events = eventsForMonth(s, y, m);
  const day = ui.cal?.day;
  const dayEvents = day ? (s.schedule || []).filter((x) => Number(x.day) === (((new Date(y, m, day).getDay() + 6) % 7) + 1)) : [];
  const listTitle = day ? `${day} de ${monthName(m)}` : '';
  return `${head('Calendario', 'Clases, excepciones y ausencias del mes.',
    `${btn('Nueva excepción', 'new-exception', { soft: true, icon: 'plus' })}${btn('Registrar ausencia', 'new-absence', { soft: true, icon: 'clock' })}`)}
    <div class="grid-2-1">
      <section class="cal">
        <div class="cal__head">
          <button class="btn btn--icon btn--sm" type="button" data-act="cal-prev" aria-label="Mes anterior">${ico('left')}</button>
          <h3>${monthName(m)} ${y}</h3>
          <button class="btn btn--icon btn--sm" type="button" data-act="cal-next" aria-label="Mes siguiente">${ico('right')}</button>
          <button class="btn btn--sm" type="button" data-act="cal-today" style="margin-left:8px">Hoy</button>
        </div>
        ${monthGrid(y, m, events, day)}
      </section>
      <div>
        ${card(day ? listTitle : 'Seleccioná un día', day
          ? (dayEvents.length
              ? `<div class="feed">${dayEvents.map((x) => {
                  const act = byId(s.activities || s.courses || s.commissions || [], x.activityId);
                  const mod = byId(s.modalities || [], x.modalityId);
                  const teacher = byId(s.staff, x.teacherId);
                  return `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(act?.name || mod?.name || 'Clase')}</b><span>${esc(x.start)} – ${esc(x.end)} · ${esc(teacher?.name || 'Sin docente')}</span></div><button class="btn btn--sm" type="button" data-act="noop" data-msg="La excepción se registra desde el calendario del producto.">Detalle</button></div>`;
                }).join('')}</div>`
              : '<div class="empty"><b>Sin clases</b>No hay actividades programadas para este día.</div>')
          : '<div class="empty"><b>Elegí un día</b>Vas a ver las clases y excepciones programadas.</div>')}
        ${card('Resumen del mes', `<div class="detail-list">
          <div><dt>Clases semanales</dt><dd>${(s.schedule || []).length}</dd></div>
          <div><dt>Actividades</dt><dd>${(s.activities || s.courses || s.commissions || []).length}</dd></div>
          <div><dt>Docentes</dt><dd>${s.staff.filter((x) => x.status === 'Activo').length}</dd></div>
        </div>`)}
      </div>
    </div>`;
}

/* ---------------- Attendance ---------------- */
function attendance(vertical, s, ui) {
  const acts = s.activities || s.courses || s.commissions || [];
  const actId = ui.attActivity || acts[0]?.id;
  const date = ui.attDate || DEMO_TODAY;
  const act = byId(acts, actId);
  const roster = s.people.filter((p) => p.activityIds?.includes(actId));
  const records = s.attendance || [];
  const find = (pid) => records.find((r) => r.personId === pid && r.activityId === actId && r.date === date)?.status || '';
  const counts = { Presente: 0, Ausente: 0, Tarde: 0, Justificado: 0 };
  roster.forEach((p) => {
    const st = find(p.id);
    if (st && counts[st] !== undefined) counts[st] += 1;
  });
  const marked = counts.Presente + counts.Ausente + counts.Tarde + counts.Justificado;

  return `${head('Asistencias', 'Pase de lista por actividad y fecha.',
    `${btn('Historial', 'noop', { soft: true, icon: 'list' })}${btn('Confirmar asistencias', 'confirm-attendance', { primary: true, icon: 'check' })}`)}
    <div class="toolbar">
      <select data-act="att-activity" aria-label="Actividad">
        ${acts.map((a) => `<option value="${a.id}"${a.id === actId ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}
      </select>
      <input type="date" value="${date}" data-act="att-date" aria-label="Fecha" style="height:32px;padding:0 9px;border-radius:7px;border:1px solid var(--p-border-strong);background:var(--p-surface);color:var(--p-text);font:inherit;font-size:11.5px" />
      <button class="btn btn--sm" type="button" data-act="att-all">Marcar todos presentes</button>
      <span class="count">${marked}/${roster.length} registrados</span>
    </div>
    ${kpiRow([
      ['Presentes', String(counts.Presente), 'Del listado actual', 'check', 'ok'],
      ['Ausentes', String(counts.Ausente), 'Sin registrar justificación', 'x', 'alert'],
      ['Tarde', String(counts.Tarde), 'Ingreso tardío', 'clock', 'warn'],
      ['Justificados', String(counts.Justificado), 'Con aviso previo', 'doc'],
    ])}
    <div class="grid-2-1">
      <div class="att-list">
        ${roster.map((p) => {
          const st = find(p.id);
          return `<div class="att-row">
            <div class="admin__avatar" style="width:30px;height:30px;border-radius:8px">${esc(initials(p.name))}</div>
            <div><div class="att-row__name">${esc(p.name)}</div><div class="att-row__meta">${esc(p.memberNo)} · ${esc(p.status)}</div></div>
            <div class="att-row__actions">
              <button class="chip" type="button" aria-pressed="${st === 'Presente'}" data-act="att-mark" data-id="${p.id}" data-status="Presente">Presente</button>
              <button class="chip chip--late" type="button" aria-pressed="${st === 'Tarde'}" data-act="att-mark" data-id="${p.id}" data-status="Tarde">Tarde</button>
              <button class="chip chip--absent" type="button" aria-pressed="${st === 'Ausente'}" data-act="att-mark" data-id="${p.id}" data-status="Ausente">Ausente</button>
            </div>
          </div>`;
        }).join('') || '<div class="empty"><b>Sin inscriptos</b>Esta actividad todavía no tiene socios asignados.</div>'}
      </div>
      <div>
        ${card('Clase seleccionada', `<div class="detail-list">
          <div><dt>Actividad</dt><dd>${esc(act?.name || '—')}</dd></div>
          <div><dt>Horario</dt><dd>${esc(act?.time || '—')} · ${esc((act?.days || []).map((d) => ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][d - 1]).join(' · '))}</dd></div>
          <div><dt>Docente</dt><dd>${esc(byId(s.staff, act?.teacherId)?.name || '—')}</dd></div>
          <div><dt>Inscriptos</dt><dd>${roster.length}</dd></div>
          <div><dt>Fecha</dt><dd>${fmtDate(date)}</dd></div>
        </div>`)}
        ${card('Reglas de asistencia', `<p style="font-size:11.5px;color:var(--p-muted);line-height:1.6">El pase de lista actualiza el historial del socio y los indicadores del panel. Los cambios quedan registrados con usuario y fecha.</p>`)}
      </div>
    </div>`;
}

function staffAttendance(vertical, s) {
  const active = s.staff.filter((p) => p.status === 'Activo');
  return `${head('Asistencia del personal', 'Planilla mensual del equipo.', `${btn('Exportar', 'export-dashboard', { soft: true, icon: 'download' })}`)}
    ${kpiRow([
      ['Total personal', String(s.staff.length), 'Profesores y delegados', 'users'],
      ['Presentes hoy', String(active.length - 1), 'Registrados en el día', 'check', 'ok'],
      ['Ausentes', '1', 'Con aviso', 'x', 'alert'],
      ['Sin registrar', '0', 'Pendientes de cierre', 'clock', 'warn'],
    ])}
    <div class="table-wrap"><table class="tbl">
      <thead><tr><th>Persona</th><th>Rol</th><th>Lun</th><th>Mar</th><th>Mié</th><th>Jue</th><th>Vie</th><th>Sáb</th></tr></thead>
      <tbody>${s.staff.map((p, i) => `<tr><td class="name">${esc(p.name)}</td><td>${esc(p.role)}</td>${[0, 1, 2, 3, 4, 5].map((d) => `<td>${statusBadge((i + d) % 9 === 0 ? 'Ausente' : 'Presente')}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
}

/* ---------------- Access ---------------- */
function access(vertical, s) {
  const total = s.access.length;
  const denied = s.access.filter((a) => a.result === 'Rechazado').length;
  const warn = s.access.filter((a) => a.result === 'Advertencia').length;
  const ok = s.access.filter((a) => a.result === 'Autorizado').length;
  return `${head('Control de acceso', 'Ingresos, rechazos y dispositivos.',
    `${btn('Simular ingreso', 'access-scan', { primary: true, icon: 'qr' })}`)}
    ${kpiRow([
      ['Autorizados', String(ok), 'Ingresos registrados', 'check', 'ok'],
      ['Rechazados', String(denied), 'Con motivo registrado', 'x', 'alert'],
      ['Advertencias', String(warn), 'Requieren revisión', 'alert', 'warn'],
      ['Dispositivos online', '2', 'Recepción y molinete', 'lock'],
    ])}
    <div class="grid-2-1">
      ${card('Historial de escaneos', `<div class="table-wrap" style="max-height:420px"><table class="tbl" style="min-width:520px">
        <thead><tr><th>Socio</th><th>Resultado</th><th>Motivo</th><th>Método</th><th>Fecha</th></tr></thead>
        <tbody>${s.access.slice(0, 12).map((a) => `<tr><td class="name">${esc(personName(s, a.personId))}</td><td>${statusBadge(a.result === 'Autorizado' ? 'Habilitado' : a.result === 'Rechazado' ? 'Rechazado' : 'Pendiente')}</td><td>${esc(a.reason)}</td><td>${esc(a.method)}</td><td class="num">${esc(a.date)}</td></tr>`).join('')}</tbody>
      </table></div>`, 'Últimos ingresos de la demo')}
      <div>
        ${card('Dispositivos', `<div class="feed">
          <div class="feed__item"><span class="feed__dot" style="background:${color.green}"></span><div><b>Recepción principal</b><span>Lector NFC + QR · Online</span></div></div>
          <div class="feed__item"><span class="feed__dot" style="background:${color.green}"></span><div><b>Molinete pileta</b><span>Lector NFC · Online</span></div></div>
          <div class="feed__item"><span class="feed__dot" style="background:${color.amber}"></span><div><b>Acceso secundario</b><span>Sin uso en las últimas 24 h</span></div></div>
        </div>`)}
        ${card('Configuración', `<div class="detail-list">
          <div><dt>Recepción</dt><dd>Habilitada</dd></div>
          <div><dt>Molinete</dt><dd>Habilitado</dd></div>
          <div><dt>Excepción por deuda</dt><dd>No permitir</dd></div>
          <div><dt>Modo público</dt><dd>Desactivado</dd></div>
        </div>`)}
      </div>
    </div>`;
}

/* ---------------- Assessments ---------------- */
function assessments(vertical, s, ui) {
  const tab = ui.tab || 'evaluaciones';
  const tabs = [['evaluaciones', 'Evaluaciones'], ['aprobaciones', 'Aprobaciones pendientes'], ['evolucion', 'Evolución'], ['criterios', 'Criterios']];
  const rows = s.assessments.filter((a) => (tab === 'aprobaciones' ? a.status === 'Pendiente' : true));
  const body = tab === 'criterios'
    ? `<div class="grid-3">${[
        ['Flotación', 'Se mantiene en superficie sin apoyo durante 30 segundos.'],
        ['Respiración', 'Coordinación de respiración lateral en estilo libre.'],
        ['Desplazamiento', 'Recorre 25 metros con técnica aceptable.'],
        ['Seguridad', 'Reconoce y aplica pautas básicas de cuidado en el agua.'],
        ['Autonomía', 'Ingresa y sale de la pileta sin asistencia.'],
        ['Progresión', 'Avanza al siguiente nivel según evaluación docente.'],
      ].map(([t, d]) => `<div class="card"><div class="card__head"><h2>${t}</h2></div><p style="font-size:11.5px;color:var(--p-muted);line-height:1.55">${d}</p></div>`).join('')}</div>`
    : tab === 'evolucion'
      ? `<div class="grid-2">${s.people.slice(0, 8).map((p) => {
          const lvl = s.assessments.find((a) => a.personId === p.id)?.levelId;
          const level = byId(s.levels, lvl);
          return `<div class="card"><div class="card__head"><div><h2>${esc(p.name)}</h2><p>${esc(level?.name || 'Sin nivel asignado')}</p></div>${statusBadge(level ? 'Activo' : 'Pendiente')}</div><div class="progress"><i style="width:${level ? level.order * 18 : 8}%"></i></div><p style="font-size:10.5px;color:var(--p-faint);margin-top:6px">${level ? `Nivel ${level.order} de 5` : 'Pendiente de primera evaluación'}</p></div>`;
        }).join('')}</div>`
      : `<div class="table-wrap"><table class="tbl">
          <thead><tr><th>Socio</th><th>Actividad</th><th>Nivel</th><th>Nota</th><th>Fecha</th><th>Estado</th><th></th></tr></thead>
          <tbody>${rows.map((a) => `<tr>
            <td class="name">${esc(personName(s, a.personId))}</td>
            <td>${esc(byId(s.activities, a.activityId)?.name || '—')}</td>
            <td>${esc(byId(s.levels, a.levelId)?.name || '—')}</td>
            <td class="num">${a.score}/10</td>
            <td>${fmtDate(a.date)}</td>
            <td>${statusBadge(a.status)}</td>
            <td><div class="cell-actions">${a.status === 'Pendiente' ? `<button class="btn btn--sm btn--soft" type="button" data-act="approve-assessment" data-id="${a.id}">Aprobar</button>` : `<button class="btn btn--sm" type="button" data-act="assessment-detail" data-id="${a.id}">Ver</button>`}</div></td>
          </tr>`).join('')}</tbody>
        </table></div>`;
  return `${head('Evaluaciones', 'Niveles, aprobaciones y evolución de socios.',
    `${btn('Nueva evaluación', 'new-assessment', { primary: true, icon: 'plus' })}`)}
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" type="button" aria-selected="${tab === k}" data-act="tab" data-tab="${k}">${l}</button>`).join('')}</div>
    ${body}`;
}

/* ---------------- Free swim ---------------- */
function freeSwim(vertical, s) {
  const totalSlots = sum(s.freeSwim, (f) => f.slots);
  const booked = sum(s.freeSwim, (f) => f.booked);
  return `${head('Natación libre', 'Disponibilidad por franja y reservas.',
    `${btn('Nueva franja', 'new-free-swim', { soft: true, icon: 'plus' })}${btn('Reservar lugar', 'reserve-free-swim', { primary: true, icon: 'waves' })}`)}
    ${kpiRow([
      ['Lugares disponibles', String(totalSlots - booked), 'En las próximas franjas', 'waves', 'ok'],
      ['Reservas activas', String(booked), 'Confirmadas', 'check'],
      ['Franjas publicadas', String(s.freeSwim.length), 'Próximos 7 días', 'calendar'],
      ['Ocupación', `${Math.round((booked / Math.max(1, totalSlots)) * 100)}%`, 'Capacidad total', 'chart', 'warn'],
    ])}
    <div class="grid-2">
      ${s.freeSwim.map((f) => `<div class="card">
        <div class="card__head"><div><h2>${esc(f.date.split('-').reverse().join('/'))} · ${esc(f.start)} – ${esc(f.end)}</h2><p>${esc(byId(s.pools, f.poolId)?.name || '')}</p></div>${statusBadge(f.status === 'Completa' ? 'Pendiente' : 'Activa')}</div>
        <div class="progress"><i style="width:${Math.round((f.booked / f.slots) * 100)}%"></i></div>
        <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:11px;color:var(--p-muted)">
          <span>${f.booked} de ${f.slots} lugares</span>
          <button class="btn btn--sm" type="button" data-act="reserve-slot" data-id="${f.id}"${f.booked >= f.slots ? ' disabled' : ''}>${f.booked >= f.slots ? 'Completa' : 'Reservar'}</button>
        </div>
      </div>`).join('')}
    </div>
    <div class="section-label">Reservas registradas</div>
    <div class="table-wrap"><table class="tbl">
      <thead><tr><th>Socio</th><th>Fecha</th><th>Franja</th><th>Pileta</th><th>Lugares</th><th>Estado</th></tr></thead>
      <tbody>${s.reservations.map((r) => `<tr><td class="name">${esc(personName(s, r.personId))}</td><td>${fmtDate(r.date)}</td><td>${esc(r.start)} – ${esc(r.end)}</td><td>${esc(byId(s.pools, r.poolId)?.name || '')}</td><td>${r.places}</td><td>${statusBadge(r.status)}</td></tr>`).join('')}</tbody>
    </table></div>`;
}

/* ---------------- Evolution ---------------- */
function evolution(vertical, s) {
  const levels = s.levels || [];
  const counts = levels.map((l) => s.assessments.filter((a) => a.levelId === l.id).length);
  return `${head('Evolución de niveles', 'Progreso de los socios por nivel.', `${btn('Exportar', 'export-dashboard', { soft: true, icon: 'download' })}`)}
    ${kpiRow([
      ['Evaluaciones registradas', String(s.assessments.length), 'Últimos 60 días', 'award'],
      ['Aprobadas', String(s.assessments.filter((a) => a.status === 'Aprobada').length), 'Con cambio de nivel', 'check', 'ok'],
      ['Pendientes', String(s.assessments.filter((a) => a.status === 'Pendiente').length), 'Requieren revisión', 'clock', 'warn'],
      ['Niveles activos', String(levels.length), 'Escuela de natación', 'list'],
    ])}
    <div class="grid-2-1">
      ${card('Socios por nivel', bars(levels.map((l) => ({ label: l.name, value: counts[levels.indexOf(l)] })), ' socios'), 'Distribución actual')}
      ${card('Últimas evaluaciones', `<div class="table-wrap" style="max-height:380px"><table class="tbl" style="min-width:380px"><thead><tr><th>Socio</th><th>Nivel</th><th>Nota</th></tr></thead><tbody>${s.assessments.slice(0, 8).map((a) => `<tr><td class="name">${esc(personName(s, a.personId))}</td><td>${esc(byId(s.levels, a.levelId)?.name || '—')}</td><td class="num">${a.score}/10</td></tr>`).join('')}</tbody></table></div>`)}
    </div>`;
}

/* ---------------- Debt ---------------- */
function debt(vertical, s) {
  const map = new Map();
  s.charges.filter((c) => c.balance > 0 && c.status === 'Vencida').forEach((c) => {
    const cur = map.get(c.personId) || { personId: c.personId, count: 0, total: 0, oldest: c.due };
    cur.count += 1;
    cur.total += c.balance;
    if (c.due < cur.oldest) cur.oldest = c.due;
    map.set(c.personId, cur);
  });
  const rows = [...map.values()].sort((a, b) => b.total - a.total);
  return `${head('Deuda', 'Cuotas vencidas por antigüedad.', `${btn('Exportar', 'export-debt', { soft: true, icon: 'download' })}`)}
    ${kpiRow([
      ['Socios con deuda', String(rows.length), 'Cuotas vencidas', 'users', 'alert'],
      ['Deuda total', money(sum(rows, (r) => r.total)), 'Saldo abierto', 'money', 'alert'],
      ['Cuota más antigua', rows.length ? fmtDate(rows.reduce((a, b) => (a.oldest < b.oldest ? a : b)).oldest) : '—', 'Requiere gestión', 'clock', 'warn'],
      ['Promedio por socio', money(rows.length ? sum(rows, (r) => r.total) / rows.length : 0), 'Deuda promedio', 'chart'],
    ])}
    <div class="table-wrap"><table class="tbl">
      <thead><tr><th>Socio</th><th>Cuotas vencidas</th><th>Deuda total</th><th>Vencimiento más antiguo</th><th>Antigüedad</th><th></th></tr></thead>
      <tbody>${rows.map((r) => {
        const days = Math.round((parseISO(DEMO_TODAY) - parseISO(r.oldest)) / 86400000);
        return `<tr><td class="name">${esc(personName(s, r.personId))}</td><td>${r.count}</td><td class="num">${money(r.total)}</td><td>${fmtDate(r.oldest)}</td><td>${statusBadge(days > 30 ? 'Vencida' : 'Pendiente')} ${days} días</td><td><button class="btn btn--sm btn--soft" type="button" data-act="person" data-id="${r.personId}">Gestionar</button></td></tr>`;
      }).join('') || '<tr><td colspan="6"><div class="empty"><b>Sin deudas vencidas</b>No hay cuotas vencidas en este momento.</div></td></tr>'}</tbody>
    </table></div>`;
}

/* ---------------- Settings ---------------- */
function settings(vertical, s, ui, cfg) {
  const kind = cfg.view === 'settings' ? cfg.tab || 'general' : 'general';
  const st = s.settings;
  return `${head('Configuración', 'Parámetros de operación y cobranza.',
    `${btn('Guardar cambios', 'save-settings', { primary: true, icon: 'check' })}`)}
    <div class="grid-2">
      ${card('Cobranza', `<div class="modal__grid">
        <div class="field"><label for="dueDay">Día de vencimiento</label><input id="dueDay" type="number" min="1" max="28" value="${st.dueDay}" /></div>
        <div class="field"><label for="lateFee">Mora por cuota vencida</label><input id="lateFee" type="number" value="${st.lateFee}" /></div>
        <div class="field"><label for="graceDays">Días de gracia</label><input id="graceDays" type="number" value="${st.graceDays}" /></div>
        <div class="field"><label for="autoCharges">Generación automática</label><select id="autoCharges"><option${st.autoCharges ? ' selected' : ''}>Sí</option><option${!st.autoCharges ? ' selected' : ''}>No</option></select></div>
      </div>`)}
      ${card('Notificaciones', `<div class="detail-list">
        <div><dt>Email a familias</dt><dd><button class="m-toggle" type="button" aria-pressed="${st.notifyEmail}" data-act="toggle-setting" data-key="notifyEmail" style="margin:0"><i></i></button></dd></div>
        <div><dt>Notificaciones push</dt><dd><button class="m-toggle" type="button" aria-pressed="${st.notifyPush}" data-act="toggle-setting" data-key="notifyPush" style="margin:0"><i></i></button></dd></div>
        <div><dt>Comprobante obligatorio</dt><dd><button class="m-toggle" type="button" aria-pressed="${st.receiptRequired}" data-act="toggle-setting" data-key="receiptRequired" style="margin:0"><i></i></button></dd></div>
      </div>
      <p style="font-size:10.5px;color:var(--p-faint);margin-top:10px;line-height:1.5">Los envíos reales de correo y push se configuran con la operación de cada institución.</p>`)}
    </div>
    ${card('Alcance de la demostración', `<p style="font-size:11.5px;color:var(--p-muted);line-height:1.6">Los cambios de configuración quedan guardados en esta sesión del navegador. No afectan datos reales ni la operación de ninguna institución.</p>`)}`;
}

/* ---------------- Reports ---------------- */
function reports(vertical, s, ui) {
  const type = ui.report || 'cobranza';
  const options = [
    ['cobranza', 'Cobranza por período'],
    ['socios', 'Socios por estado'],
    ['asistencia', 'Asistencias por actividad'],
    ['accesos', 'Accesos por resultado'],
  ];
  let rows = [];
  let headers = [];
  if (type === 'cobranza') {
    headers = ['Período', 'Facturado', 'Cobrado', 'Saldo'];
    rows = ['2026-10', '2026-11', '2026-12'].map((p) => {
      const list = s.charges.filter((c) => c.period === p);
      return [p, money(sum(list, (c) => c.total)), money(sum(list, (c) => c.paid)), money(sum(list, (c) => c.balance))];
    });
  } else if (type === 'socios') {
    headers = ['Estado', 'Cantidad', 'Porcentaje'];
    rows = ['Activo', 'Inactivo', 'Suspendido'].map((st) => {
      const count = s.people.filter((p) => p.status === st).length;
      return [st, count, `${Math.round((count / Math.max(1, s.people.length)) * 100)}%`];
    });
  } else if (type === 'asistencia') {
    headers = ['Actividad', 'Registros', 'Presentes', 'Ausentes'];
    const acts = s.activities || s.courses || s.commissions || [];
    rows = acts.map((a) => {
      const list = (s.attendance || []).filter((x) => x.activityId === a.id);
      return [a.name, list.length, list.filter((x) => x.status === 'Presente').length, list.filter((x) => x.status === 'Ausente').length];
    });
  } else {
    headers = ['Resultado', 'Cantidad'];
    rows = ['Autorizado', 'Rechazado', 'Advertencia'].map((r) => [r, s.access.filter((a) => a.result === r).length]);
  }
  return `${head('Reportes', 'Indicadores operativos y exportables.',
    `${btn('Exportar CSV', 'export-report', { primary: true, icon: 'download' })}`)}
    <div class="toolbar">
      <select data-act="report-select" aria-label="Tipo de reporte">${options.map(([v, l]) => `<option value="${v}"${v === type ? ' selected' : ''}>${l}</option>`).join('')}</select>
      <span class="count">Datos ficticios de la demo</span>
    </div>
    <div class="table-wrap"><table class="tbl"><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td class="${i === 0 ? 'name' : 'num'}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>
    ${card('Cómo leer estos datos', `<p style="font-size:11.5px;color:var(--p-muted);line-height:1.6">Los reportes se calculan sobre la misma base que el panel y el portal. En el producto real se pueden filtrar por sede, período y estado, y exportar a Excel o PDF según el módulo.</p>`)}`;
}

/* ---------------- Permissions ---------------- */
function permissions(vertical, s) {
  const roles = ['Administrador', 'Administrativo', 'Profesor', 'Delegado', 'Alumno/Socio'];
  const modules = ['Personas', 'Cuotas y pagos', 'Asistencias', 'Accesos', 'Reportes', 'Configuración'];
  const allowed = {
    Administrador: [1, 1, 1, 1, 1, 1],
    Administrativo: [1, 1, 1, 1, 1, 0],
    Profesor: [0, 0, 1, 0, 0, 0],
    Delegado: [1, 0, 1, 0, 0, 0],
    'Alumno/Socio': [0, 0, 0, 0, 0, 0],
  };
  return `${head('Roles y permisos', 'Acceso por módulo y rol.', '')}
    <div class="table-wrap"><table class="tbl">
      <thead><tr><th>Rol</th>${modules.map((m) => `<th>${m}</th>`).join('')}</tr></thead>
      <tbody>${roles.map((r) => `<tr><td class="name">${r}</td>${allowed[r].map((v, i) => `<td><label class="chip" style="cursor:pointer"><input type="checkbox" ${v ? 'checked' : ''} data-act="perm" data-role="${r}" data-mod="${modules[i]}" style="margin-right:4px" />${v ? 'Permitido' : 'Sin acceso'}</label></td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>
    <p style="font-size:11px;color:var(--p-muted);margin-top:12px;max-width:80ch;line-height:1.6">En ClassClick la ausencia de permisos configurados conserva el acceso completo del administrador. Los permisos son una capa funcional: la validación real la hace el backend en cada operación.</p>`;
}

/* ---------------- Company / profile / billing ---------------- */
function company(vertical, s) {
  const c = s.company;
  return `${head('Mi empresa', 'Datos de la institución y la sede.',
    `${btn('Guardar cambios', 'save-company', { primary: true, icon: 'check' })}`)}
    <div class="grid-2">
      ${card('Institución', `<div class="modal__grid">
        <div class="field"><label for="companyName">Nombre</label><input id="companyName" value="${esc(c.name)}" /></div>
        <div class="field"><label for="companyVertical">Vertical</label><input id="companyVertical" value="${esc(c.vertical)}" disabled /></div>
        <div class="field"><label for="companySite">Sede</label><input id="companySite" value="${esc(c.site)}" /></div>
        <div class="field"><label for="companyPlan">Plan</label><input id="companyPlan" value="${esc(c.plan)}" disabled /></div>
        <div class="field"><label for="companyAddress">Dirección</label><input id="companyAddress" value="${esc(c.address)}" /></div>
        <div class="field"><label for="companyPhone">Teléfono</label><input id="companyPhone" value="${esc(c.phone)}" /></div>
        <div class="field"><label for="companyEmail">Email</label><input id="companyEmail" value="${esc(c.email)}" /></div>
        <div class="field"><label for="companySlug">Identificador</label><input id="companySlug" value="${esc(c.slug)}" disabled /></div>
      </div>`)}
      ${card('Estado de la cuenta', `<div class="detail-list">
        <div><dt>Vertical</dt><dd>${esc(c.vertical)}</dd></div>
        <div><dt>Plan</dt><dd>${esc(c.plan)}</dd></div>
        <div><dt>Módulos</dt><dd>Habilitados según plan</dd></div>
        <div><dt>Sucursales</dt><dd>1 sede</dd></div>
        <div><dt>Estado</dt><dd>${statusBadge('Activa')}</dd></div>
      </div>
      <p style="font-size:10.5px;color:var(--p-faint);margin-top:10px;line-height:1.5">Los datos son ficticios y se usan únicamente para la demostración comercial.</p>`)}
    </div>`;
}

function profile(vertical, s) {
  return `${head('Mi perfil', 'Cuenta del administrador.', `${btn('Guardar', 'save-profile', { primary: true, icon: 'check' })}`)}
    <div class="grid-2">
      ${card('Datos de la cuenta', `<div class="modal__grid">
        <div class="field"><label for="profileName">Nombre</label><input id="profileName" value="Carolina Méndez" /></div>
        <div class="field"><label for="profileRole">Rol</label><input id="profileRole" value="Administradora" disabled /></div>
        <div class="field"><label for="profileEmail">Email</label><input id="profileEmail" value="admin@demo.classclick" /></div>
        <div class="field"><label for="profilePhone">Teléfono</label><input id="profilePhone" value="+54 9 11 5555-0101" /></div>
      </div>`)}
      ${card('Seguridad', `<div class="modal__grid">
        <div class="field"><label for="currentPass">Contraseña actual</label><input id="currentPass" type="password" value="demo1234" /></div>
        <div class="field"><label for="newPass">Nueva contraseña</label><input id="newPass" type="password" value="" /></div>
      </div>
      <p style="font-size:10.5px;color:var(--p-faint);margin-top:10px">El cambio de contraseña es simulado en esta demo.</p>`)}
    </div>`;
}

function billing(vertical, s) {
  const invoices = [
    { id: 'inv1', period: 'Diciembre 2026', total: 184000, due: '2026-12-15', status: 'Pendiente', method: 'Mercado Pago' },
    { id: 'inv2', period: 'Noviembre 2026', total: 184000, due: '2026-11-15', status: 'Pagado', method: 'Transferencia' },
    { id: 'inv3', period: 'Octubre 2026', total: 172000, due: '2026-10-15', status: 'Pagado', method: 'Transferencia' },
  ];
  return `${head('Plan y facturación', 'Suscripción de ClassClick.', '')}
    ${kpiRow([
      ['Plan actual', s.company.plan, 'Según alcance contratado', 'card'],
      ['Próximo vencimiento', '15 dic 2026', '$184.000', 'clock', 'warn'],
      ['Facturas pagadas', '2', 'Últimos 3 períodos', 'check', 'ok'],
      ['Método', 'Transferencia', 'Configurable', 'money'],
    ])}
    <div class="table-wrap"><table class="tbl">
      <thead><tr><th>Período</th><th>Total</th><th>Vencimiento</th><th>Estado</th><th>Medio</th><th></th></tr></thead>
      <tbody>${invoices.map((i) => `<tr><td class="name">${i.period}</td><td class="num">${money(i.total)}</td><td>${fmtDate(i.due)}</td><td>${statusBadge(i.status)}</td><td>${i.method}</td><td><div class="cell-actions"><button class="btn btn--sm" type="button" data-act="invoice-pdf" data-id="${i.id}">Descargar PDF</button>${i.status === 'Pendiente' ? `<button class="btn btn--sm btn--soft" type="button" data-act="invoice-pay" data-id="${i.id}">Pagar</button>` : ''}</div></td></tr>`).join('')}</tbody>
    </table></div>`;
}

function publicPage(vertical, s) {
  return `${head('Página pública', 'Contenido de la página institucional.',
    `${btn('Generar QR', 'public-qr', { soft: true, icon: 'qr' })}${btn('Guardar', 'save-public', { primary: true, icon: 'check' })}`)}
    <div class="grid-2">
      ${card('Contenido', `<div class="field"><label for="pubTitle">Título</label><input id="pubTitle" value="${esc(s.company.name)}" /></div>
        <div class="field" style="margin-top:10px"><label for="pubDesc">Descripción</label><textarea id="pubDesc">${esc(s.company.vertical)} · ${esc(s.company.site)}. Información institucional, actividades y contacto.</textarea></div>
        <div class="field" style="margin-top:10px"><label for="pubPhone">WhatsApp de contacto</label><input id="pubPhone" value="${esc(s.company.phone)}" /></div>`)}
      ${card('Vista previa', `<div style="border:1px solid var(--p-border);border-radius:10px;padding:16px;background:var(--p-surface-2)">
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><span class="admin__avatar">${esc(s.company.name.slice(0, 1))}</span><b style="font-size:13px">${esc(s.company.name)}</b></div>
        <div style="font-size:11px;color:var(--p-muted);line-height:1.6">${esc(s.company.vertical)} · ${esc(s.company.site)}<br/>Actividades, novedades y contacto.</div>
        <button class="btn btn--primary btn--sm" type="button" data-act="noop" data-msg="La página pública se abre en una URL de la institución." style="margin-top:12px">Ver página</button>
      </div>`)}
    </div>`;
}

/* ---------------- Fitness waitlist / overrides ---------------- */
function waitlist(vertical, s) {
  return `${head('Lista de espera', 'Posiciones y asignación manual.', `${btn('Asignar lugar', 'assign-waitlist', { primary: true, icon: 'check' })}`)}
    ${kpiRow([
      ['En espera', String(s.waitlist.filter((w) => w.status === 'Pendiente').length), 'Personas', 'list', 'warn'],
      ['Horarios con espera', String(new Set(s.waitlist.map((w) => w.scheduleId)).size), 'Con demanda', 'clock'],
      ['Asignados', String(s.waitlist.filter((w) => w.status === 'Aceptada').length), 'Últimos 7 días', 'check', 'ok'],
      ['Promedio de espera', '2 días', 'Para obtener cupo', 'chart'],
    ])}
    <div class="table-wrap"><table class="tbl">
      <thead><tr><th>Posición</th><th>Socio</th><th>Horario</th><th>Solicitud</th><th>Estado</th><th></th></tr></thead>
      <tbody>${s.waitlist.map((w) => `<tr><td class="num">${w.position}</td><td class="name">${esc(personName(s, w.personId))}</td><td>${esc(byId(s.modalities, byId(s.schedules, w.scheduleId)?.modalityId)?.name || '')} · ${esc(byId(s.schedules, w.scheduleId)?.start || '')}</td><td>${esc(w.requested)}</td><td>${statusBadge(w.status)}</td><td><div class="cell-actions"><button class="btn btn--sm btn--soft" type="button" data-act="assign-wait" data-id="${w.id}">Asignar</button><button class="btn btn--sm" type="button" data-act="reject-wait" data-id="${w.id}">Rechazar</button></div></td></tr>`).join('')}</tbody>
    </table></div>`;
}

function overrides(vertical, s) {
  return `${head('Sobrecupos', 'Autorizaciones por encima del cupo.', `${btn('Nuevo sobrecupo', 'new-override', { primary: true, icon: 'plus' })}`)}
    <div class="table-wrap"><table class="tbl">
      <thead><tr><th>Socio</th><th>Horario</th><th>Cupo original</th><th>Lugares</th><th>Autorizó</th><th>Motivo</th><th>Estado</th></tr></thead>
      <tbody>${s.overrides.map((o) => `<tr><td class="name">${esc(personName(s, o.personId))}</td><td>${esc(byId(s.modalities, byId(s.schedules, o.scheduleId)?.modalityId)?.name || '')} · ${esc(byId(s.schedules, o.scheduleId)?.start || '')}</td><td>${o.original}</td><td>${o.places}</td><td>${esc(o.author)}</td><td>${esc(o.reason)}</td><td>${statusBadge(o.status)}</td></tr>`).join('')}</tbody>
    </table></div>`;
}

/* ---------------- Educativa academic / finance / communications ---------------- */
function academic(vertical, s, ui) {
  const tabs = [['materias', 'Materias'], ['planes', 'Planes'], ['calificaciones', 'Calificaciones'], ['mesas', 'Mesas'], ['reportes', 'Reportes']];
  const tab = ui.tab || 'materias';
  let body = '';
  if (tab === 'materias') {
    body = `<div class="table-wrap"><table class="tbl"><thead><tr><th>Materia</th><th>Formación</th><th>Año</th><th>Horas</th><th>Estado</th></tr></thead><tbody>${s.subjects.map((m) => `<tr><td class="name">${esc(m.name)}</td><td>${esc(byId(s.formations, m.formationId)?.name || '')}</td><td>${m.year}°</td><td>${m.hours}</td><td>${statusBadge(m.status)}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (tab === 'planes') {
    body = `<div class="table-wrap"><table class="tbl"><thead><tr><th>Plan</th><th>Formación</th><th>Materias</th><th>Estado</th></tr></thead><tbody>${s.formations.map((f) => `<tr><td class="name">${esc(f.name)}</td><td>${esc(f.type)}</td><td>${s.subjects.filter((m) => m.formationId === f.id).length}</td><td>${statusBadge(f.status)}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (tab === 'calificaciones') {
    body = `<div class="table-wrap"><table class="tbl"><thead><tr><th>Alumno</th><th>Materia</th><th>Evaluación</th><th>Nota</th><th>Estado</th></tr></thead><tbody>${s.grades.map((g) => `<tr><td class="name">${esc(personName(s, g.personId))}</td><td>${esc(byId(s.subjects, g.subjectId)?.name || '')}</td><td>${esc(g.exam)}</td><td class="num">${g.grade}</td><td>${statusBadge(g.status)}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (tab === 'mesas') {
    body = `<div class="grid-2">${[['14 dic 2026', 'Anatomía funcional', '09:00', 'Aula 3'], ['15 dic 2026', 'Fisiología del ejercicio', '11:00', 'Aula 5'], ['18 dic 2026', 'Didáctica de la Educación Física', '09:30', 'Aula 1']].map(([d, m, h, a]) => `<div class="card"><div class="card__head"><div><h2>${m}</h2><p>${d} · ${h} · ${a}</p></div>${statusBadge('Programada')}</div><button class="btn btn--sm" type="button" data-act="noop" data-msg="Los inscriptos a mesa se gestionan desde la secretaría académica.">Ver inscriptos</button></div>`).join('')}</div>`;
  } else {
    const avgBars = bars(
      s.subjects.map((m) => {
        const grades = s.grades.filter((g) => g.subjectId === m.id);
        const avg = grades.length ? sum(grades, (g) => g.grade) / grades.length : 0;
        return { label: m.name.split(' ')[0], value: Math.round(avg * 10) };
      }),
      ' x10',
    );
    const alerts = `<div class="feed">${s.grades.filter((g) => g.grade < 6).slice(0, 5).map((g) => `<div class="feed__item"><span class="feed__dot" style="background:${color.red}"></span><div><b>${esc(personName(s, g.personId))}</b><span>${esc(byId(s.subjects, g.subjectId)?.name || '')} · nota ${g.grade}</span></div><time>${fmtDate(g.date)}</time></div>`).join('') || '<div class="empty">Sin alertas</div>'}</div>`;
    body = `<div class="grid-2">${card('Promedio por materia', avgBars, 'Notas promedio por materia')}${card('Alertas académicas', alerts, 'Notas menores a 6')}</div>`;
  }
  return `${head('Gestión académica', 'Materias, planes, calificaciones y mesas.', '')}
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" type="button" aria-selected="${tab === k}" data-act="tab" data-tab="${k}">${l}</button>`).join('')}</div>
    ${body}`;
}

function finance(vertical, s, ui) {
  const tabs = [['operaciones', 'Operaciones'], ['generacion', 'Generación'], ['becas', 'Becas y descuentos'], ['reportes', 'Reportes']];
  const tab = ui.tab || 'operaciones';
  let body = '';
  if (tab === 'operaciones') {
    body = `<div class="table-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Alumno</th><th>Método</th><th>Importe</th><th>Estado</th></tr></thead><tbody>${s.payments.slice(0, 12).map((p) => `<tr><td>${fmtDate(p.date)}</td><td class="name">${esc(personName(s, p.personId))}</td><td>${esc(p.method)}</td><td class="num">${money(p.amount)}</td><td>${statusBadge(p.status)}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (tab === 'generacion') {
    body = `<div class="table-wrap"><table class="tbl"><thead><tr><th>Período</th><th>Cuotas</th><th>Facturado</th><th>Cobrado</th></tr></thead><tbody>${['2026-10', '2026-11', '2026-12'].map((p) => { const list = s.charges.filter((c) => c.period === p); return `<tr><td class="name">${p}</td><td>${list.length}</td><td class="num">${money(sum(list, (c) => c.total))}</td><td class="num">${money(sum(list, (c) => c.paid))}</td></tr>`; }).join('')}</tbody></table></div>`;
  } else if (tab === 'becas') {
    body = `<div class="table-wrap"><table class="tbl"><thead><tr><th>Alumno</th><th>Beneficio</th><th>Valor</th><th>Vigencia</th><th>Estado</th></tr></thead><tbody>${s.families.slice(0, 8).map((f) => `<tr><td class="name">${esc(f.name)}</td><td>Descuento familiar</td><td>${f.discount}%</td><td>2026</td><td>${statusBadge('Activa')}</td></tr>`).join('')}</tbody></table></div>`;
  } else {
    body = `<div class="grid-2">${card('Recaudación por período', bars(['2026-10', '2026-11', '2026-12'].map((p) => ({ label: p.slice(5), value: sum(s.payments.filter((x) => x.date.startsWith(p)), (x) => x.amount) })), ' ARS'))}${card('Composición', donutLegend([
      { label: 'Cobrado', value: sum(s.charges, (c) => c.paid), color: color.green },
      { label: 'Saldo', value: sum(s.charges, (c) => c.balance), color: color.amber },
    ], money(sum(s.charges, (c) => c.paid)).replace('$', '$'), 'cobrado'))}</div>`;
  }
  return `${head('Finanzas integrales', 'Operaciones, generación, becas y reportes.', '')}
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" type="button" aria-selected="${tab === k}" data-act="tab" data-tab="${k}">${l}</button>`).join('')}</div>
    ${body}`;
}

function communications(vertical, s, ui) {
  const tab = ui.tab || 'comunicados';
  const tabs = [['comunicados', 'Comunicados'], ['mensajeria', 'Mensajería'], ['notificaciones', 'Notificaciones']];
  let body = '';
  if (tab === 'comunicados') {
    body = `<div class="grid-2">${s.announcements.map((a) => `<div class="card"><div class="card__head"><div><h2>${esc(a.title)}</h2><p>${esc(a.audience)} · ${fmtDate(a.date)}</p></div>${statusBadge(a.status)}</div><p style="font-size:11.5px;color:var(--p-muted);line-height:1.55">${esc(a.body)}</p></div>`).join('')}</div>`;
  } else if (tab === 'mensajeria') {
    body = `<div class="grid-2-1">${card('Conversaciones', `<div class="feed">${s.people.slice(0, 6).map((p, i) => `<div class="feed__item"><span class="feed__dot"></span><div><b>${esc(p.name)}</b><span>${['Consulta por cuota', 'Justificación de ausencia', 'Cambio de horario', 'Documentación', 'Reserva', 'Consulta general'][i]}</span></div><time>${i + 1} h</time></div>`).join('')}</div>`)}${card('Respuesta rápida', `<div class="field"><label for="msg">Mensaje</label><textarea id="msg" placeholder="Escribí una respuesta…"></textarea></div><button class="btn btn--primary btn--sm" type="button" data-act="send-message" style="margin-top:10px">Enviar mensaje</button><p style="font-size:10px;color:var(--p-faint);margin-top:8px">El envío real se realiza por los canales configurados (email/WhatsApp).</p>`)}</div>`;
  } else {
    body = `<div class="feed">${s.notifications.map((n) => `<div class="feed__item"><span class="feed__dot" style="background:${n.read ? color.slate : color.accent}"></span><div><b>${esc(n.title)}</b><span>${esc(n.body)}</span></div><time>${esc(n.date)}</time></div>`).join('')}</div>`;
  }
  return `${head('Comunicaciones', 'Comunicados, mensajería y notificaciones.',
    `${btn('Nuevo comunicado', 'new-announcement', { primary: true, icon: 'plus' })}`)}
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" type="button" aria-selected="${tab === k}" data-act="tab" data-tab="${k}">${l}</button>`).join('')}</div>
    ${body}`;
}

export const VIEWS = {
  dashboard,
  calendar,
  attendance,
  staffAttendance,
  access,
  assessments,
  freeSwim,
  evolution,
  debt,
  settings,
  reports,
  permissions,
  company,
  profile,
  billing,
  publicPage,
  waitlist,
  overrides,
  academic,
  finance,
  communications,
};

export { head, card, btn };
