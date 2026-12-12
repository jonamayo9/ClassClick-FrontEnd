/* Mobile app demo — reproduces the real ClassClick Mobile portal inside a phone frame. */

import { esc, ico, money, fmtDate, statusBadge, byId, sum, initials, openModal, closeModal, toast, monthGrid, fmtDateTime, parseISO } from './core.js';
import { DEMO_TODAY, VERTICALS } from './seed.js';

const NAV = {
  natatorios: [
    ['inicio', 'Inicio', 'home', 'home-outline'],
    ['horarios', 'Horarios', 'calendar', 'calendar-outline'],
    ['carnet', 'Carnet', 'qr', 'qr-code-outline', true],
    ['cuotas', 'Cuotas', 'card', 'card-outline'],
    ['perfil', 'Perfil', 'user', 'person-outline'],
  ],
  deportiva: [
    ['inicio', 'Inicio', 'home', 'home-outline'],
    ['cursos', 'Cursos', 'dumbbell', 'albums-outline'],
    ['carnet', 'Carnet', 'qr', 'id-card-outline', true],
    ['pagos', 'Pagos', 'card', 'card-outline'],
    ['perfil', 'Perfil', 'user', 'person-outline'],
  ],
  educativa: [
    ['inicio', 'Inicio', 'home', 'home-outline'],
    ['actividades', 'Actividades', 'list', 'albums-outline'],
    ['carnet', 'Carnet', 'qr', 'id-card-outline'],
    ['perfil', 'Perfil', 'user', 'person-outline'],
  ],
  fitness: [
    ['inicio', 'Inicio', 'home', 'home-outline'],
    ['horarios', 'Horarios', 'calendar', 'calendar-outline'],
    ['credencial', 'Credencial', 'qr', 'qr-code-outline'],
    ['pagos', 'Pagos', 'card', 'card-outline'],
    ['perfil', 'Perfil', 'user', 'person-outline'],
  ],
};

const TITLES = {
  inicio: 'Inicio', horarios: 'Horarios', carnet: 'Carnet', credencial: 'Credencial', cuotas: 'Cuotas', pagos: 'Pagos', perfil: 'Perfil',
  cursos: 'Cursos', actividades: 'Actividades', curso: 'Detalle del curso', documentos: 'Documentos', familia: 'Grupo familiar',
  eventos: 'Eventos', indumentaria: 'Indumentaria', notificaciones: 'Notificaciones', asistencia: 'Asistencias', asistencias: 'Asistencias',
  plan: 'Mi plan', grilla: 'Grilla', libre: 'Natación libre', reservas: 'Mis reservas', recuperaciones: 'Recuperaciones',
  evaluaciones: 'Niveles y evaluaciones', membresias: 'Membresías', chat: 'Clicky', ajustes: 'Ajustes', seguridad: 'Seguridad',
};

const meCharges = (s) => s.charges.filter((c) => c.personId === s.me.id);
const actsOf = (s) => (s.me.activityIds || []).map((id) => byId(s.activities || s.courses || s.commissions || [], id)).filter(Boolean);

function statusBar() {
  return `<div class="phone__status"><span>9:41</span><span><svg width="13" height="9" viewBox="0 0 16 10" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1 7c2-2 4-2 6 0s4 2 6 0"/></svg><span class="phone__battery" aria-hidden="true"></span></span></div>`;
}

export function renderMobile(vertical, s, ui) {
  const nav = NAV[vertical];
  const screen = ui.mobile || 'inicio';
  const secondary = !nav.some(([id]) => id === screen);
  const renderer = SCREENS[vertical][screen] || SCREENS[vertical].inicio;
  const body = renderer(s, ui);
  const navHtml = nav
    .map(([id, label, icon, activeIcon, raised]) => {
      const active = screen === id;
      if (raised) {
        return `<button class="m-nav__item m-nav__item--raised" type="button" data-act="mobile-nav" data-screen="${id}" aria-current="${active}" aria-label="${label}">
          <span class="m-nav__raised">${ico('qr')}</span><span style="margin-top:1px">${label}</span>
        </button>`;
      }
      return `<button class="m-nav__item${active ? ' is-active' : ''}" type="button" data-act="mobile-nav" data-screen="${id}" aria-current="${active}">${ico(active ? activeIcon : icon)}<span>${label}</span></button>`;
    })
    .join('');

  return `<div class="device-stage">
    <div class="device-stage__glow" aria-hidden="true"></div>
    <div class="phone">
      <div class="phone__notch" aria-hidden="true"></div>
      <div class="phone__screen">
        ${statusBar()}
        <div class="app" data-vertical="${vertical}" style="--m-accent:${VERTICALS[vertical].accent}">
          <div class="m-appbar">
            ${secondary ? `<button type="button" class="m-appbar__bell" data-act="mobile-back" aria-label="Volver" style="margin-left:0;margin-right:2px">${ico('left')}</button>` : ''}
            <div class="m-appbar__logo">${esc(s.company.name.slice(0, 1))}</div>
            <div class="m-appbar__txt"><b>${esc(secondary ? TITLES[screen] || s.company.name : s.company.name)}</b><span>${esc(s.company.site)} · Demo</span></div>
            <button class="m-appbar__bell" type="button" data-act="mobile-nav" data-screen="notificaciones" aria-label="Notificaciones">${ico('bell')}<i></i></button>
          </div>
          <div class="m-body${screen === 'chat' ? '' : ''}">${body}</div>
          ${navHtml ? `<nav class="m-nav" aria-label="Navegación de la app">${navHtml}</nav>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}

const greeting = (s) => `<div class="m-hello">Hola, ${esc(s.me.first)}<span>${esc(s.company.name)} · ${esc(s.company.site)}</span></div>`;

/* ---------------- Natatorios ---------------- */
const natatorios = {
  inicio(s) {
    const charges = meCharges(s);
    const next = charges.find((c) => c.balance > 0);
    const plan = byId(s.plans, s.me.planId);
    return `${greeting(s)}
      <div class="m-identity">
        <div class="m-identity__top">
          <span class="m-identity__avatar">${esc(initials(s.me.name))}</span>
          <div><div class="m-identity__name">${esc(s.me.name)}</div><div class="m-identity__meta">${esc(s.me.memberNo)} · ${esc(plan?.name || '')}</div></div>
          <span class="m-identity__status">${esc(s.me.status)}</span>
        </div>
        <div class="m-identity__rows">
          <div><span>Socio</span><b>${esc(s.me.memberNo)}</b></div>
          <div><span>Nivel</span><b>${esc(byId(s.levels, byId(s.activities, s.me.activityIds[0])?.levelId)?.name || 'Inicial')}</b></div>
          <div><span>Cuota</span><b>${next ? money(next.balance) : 'Al día'}</b></div>
        </div>
      </div>
      ${next ? `<div class="m-alert" style="margin-top:9px">${ico('alert')}<div><b>Tenés una cuota pendiente</b>${esc(next.periodLabel)} · ${money(next.balance)}<br/><button type="button" data-act="mobile-pay" data-id="${next.id}">Pagar ahora</button></div></div>` : ''}
      <div class="m-actions">
        ${[
          ['Horarios', 'calendar', 'horarios'],
          ['Cuotas', 'card', 'cuotas'],
          ['Asistencias', 'check', 'asistencias'],
          ['Progreso', 'award', 'evaluaciones'],
        ].map(([t, i, sc]) => `<button class="m-action" type="button" data-act="mobile-nav" data-screen="${sc}"><i>${ico(i)}</i>${t}</button>`).join('')}
      </div>
      <div class="m-section">Mi plan <button type="button" data-act="mobile-nav" data-screen="plan">Ver todo</button></div>
      <div class="m-plan">
        <div class="m-plan__top">Plan contratado <span>Activo</span></div>
        <div class="m-plan__name">${esc(plan?.name || '')}</div>
        <div class="m-plan__meta">${esc((s.me.activityIds || []).map((a) => byId(s.activities, a)?.name).join(' · '))}</div>
        <div class="m-plan__foot"><b>${money(plan?.price || 0)}</b><span style="font-size:9px;color:rgba(255,255,255,.55)">por mes</span><button type="button" data-act="mobile-nav" data-screen="cuotas">Ver cuotas</button></div>
      </div>
      <div class="m-section">Actividad reciente <button type="button" data-act="mobile-nav" data-screen="asistencias">Ver todo</button></div>
      <div class="m-list">
        ${(s.assessments.filter((a) => a.personId === s.me.id).slice(0, 2).map((a) => `<div class="m-row"><span class="m-row__icon">${ico('award')}</span><div><b>${esc(byId(s.levels, a.levelId)?.name || 'Evaluación')}</b><span>${fmtDate(a.date)} · ${esc(a.notes)}</span></div><span class="m-pill m-pill--ok">${a.score}/10</span>`).join('')) || `<div class="m-row"><span class="m-row__icon">${ico('check')}</span><div><b>Asistencia registrada</b><span>Última clase · ${esc(byId(s.activities, s.me.activityIds[0])?.name || '')}</span></div><span class="m-pill m-pill--ok">Presente</span></div>`}
      </div>
      <div class="m-section">Más servicios</div>
      <div class="m-list">
        <button class="m-row" type="button" data-act="mobile-nav" data-screen="libre"><span class="m-row__icon">${ico('waves')}</span><div><b>Natación libre</b><span>Reservá tu franja</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>
        <button class="m-row" type="button" data-act="mobile-nav" data-screen="recuperaciones"><span class="m-row__icon">${ico('refresh')}</span><div><b>Recuperaciones</b><span>Solicitudes y clases</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>
        <button class="m-row" type="button" data-act="mobile-nav" data-screen="documentos"><span class="m-row__icon">${ico('doc')}</span><div><b>Documentación</b><span>Apto médico y autorizaciones</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>
      </div>
      <button type="button" data-act="mobile-nav" data-screen="chat" style="margin-top:10px;width:100%;border:1px dashed var(--m-border);border-radius:13px;padding:10px;background:var(--m-surface);display:flex;align-items:center;gap:8px;font-size:10.5px;color:var(--m-muted)"><span style="width:26px;height:26px;border-radius:8px;background:var(--m-primary-soft);display:grid;place-items:center;color:var(--m-primary)">${ico('sparkles')}</span><b style="color:var(--m-text)">Clicky</b> ¿Necesitás ayuda con tu cuenta? <span style="margin-left:auto">${ico('right')}</span></button>`;
  },
  horarios(s, ui) {
    const days = [['Lun', 1], ['Mar', 2], ['Mié', 3], ['Jue', 4], ['Vie', 5], ['Sáb', 6]];
    const sel = ui.mobileDay || 1;
    const my = (s.schedule || []).filter((x) => (s.me.activityIds || []).includes(x.activityId) && x.day === sel);
    return `${greeting(s)}
      <div class="m-week">${days.map(([d, n]) => `<button type="button" aria-pressed="${n === sel}" data-act="mobile-day" data-day="${n}">${d}<b>${n + 7}</b></button>`).join('')}</div>
      ${my.length ? my.map((x) => `<button class="m-class" type="button" data-act="mobile-class" data-id="${x.activityId}"><span class="m-class__time">${esc(x.start)}</span><div><b>${esc(byId(s.activities, x.activityId)?.name || '')}</b><span>${esc(byId(s.pools, x.poolId)?.name || '')} · ${esc(byId(s.staff, x.teacherId)?.name || '')}</span></div><span class="m-class__right m-pill m-pill--info">${esc(x.end)}</span></button>`).join('') : `<div class="m-card" style="text-align:center;padding:22px"><b style="font-size:12px">Sin clases este día</b><p style="font-size:10px;color:var(--m-faint);margin-top:3px">Probá con otro día de la semana.</p></div>`}
      <div class="m-section">Grilla completa</div>
      <button class="m-row" type="button" data-act="mobile-nav" data-screen="grilla"><span class="m-row__icon">${ico('grid')}</span><div><b>Ver todas las actividades</b><span>Horarios y cupos disponibles</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>
      <button class="m-row" type="button" data-act="mobile-nav" data-screen="libre" style="margin-top:7px"><span class="m-row__icon">${ico('waves')}</span><div><b>Natación libre</b><span>Franjas de hoy y mañana</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>`;
  },
  carnet(s) {
    return `${greeting(s)}
      <div class="m-credential">
        <div class="m-credential__top"><span>${esc(s.company.name.slice(0, 1))}</span><div><b>${esc(s.company.name)}</b><span>Credencial de socio</span></div><span style="margin-left:auto;font-size:8px;padding:2px 7px;border-radius:99px;background:rgba(0,207,165,.15);color:#7cf5d4">Activa</span></div>
        <div class="m-credential__name">${esc(s.me.name)}</div>
        <div class="m-credential__meta">${esc(s.me.memberNo)} · DNI ${esc(s.me.dni)}</div>
        <div class="m-credential__qr">${qr(25)}</div>
        <p class="m-credential__foot">Presentá este código en recepción.<br/>QR de demostración: no válido para acceso real.</p>
      </div>
      <button class="m-btn m-btn--primary" type="button" data-act="mobile-qr">Ampliar código</button>
      <div class="m-section">Acceso</div>
      <div class="m-list">
        <div class="m-row"><span class="m-row__icon">${ico('check')}</span><div><b>Último ingreso</b><span>${fmtDate('2026-12-07')} · 18:12</span></div><span class="m-pill m-pill--ok">Autorizado</span></div>
        <button class="m-row" type="button" data-act="mobile-nfc"><span class="m-row__icon">${ico('lock')}</span><div><b>Activar credencial NFC</b><span>Usá el teléfono como carnet</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>
      </div>
      <p style="font-size:9px;color:var(--m-faint);text-align:center;margin-top:12px;line-height:1.5">La app muestra el QR, no escanea códigos. El acceso físico se valida en el lector de la sede.</p>`;
  },
  cuotas(s) {
    const charges = meCharges(s);
    return `${greeting(s)}
      ${charges.map((c) => `<div class="m-row" style="margin-bottom:7px"><span class="m-row__icon" style="background:${c.balance > 0 ? 'var(--m-amber-soft)' : 'var(--m-green-soft)'};color:${c.balance > 0 ? 'var(--m-amber)' : 'var(--m-green)'}">${ico(c.balance > 0 ? 'clock' : 'check')}</span><div><b>${esc(c.periodLabel)}</b><span>${esc(c.concept)} · vence ${fmtDate(c.due)}</span></div><div class="m-row__right"><b>${money(c.balance || c.total)}</b><span class="m-pill ${c.balance > 0 ? 'm-pill--warn' : 'm-pill--ok'}">${c.status}</span></div></div>`).join('')}
      <div class="m-btns">
        <button class="m-btn m-btn--soft" type="button" data-act="mobile-nav" data-screen="pagos">Historial</button>
        <button class="m-btn m-btn--primary" type="button" data-act="mobile-pay">Pagar cuota</button>
      </div>
      <p style="font-size:9.5px;color:var(--m-faint);margin-top:10px;line-height:1.5">El pago se acredita en el panel de administración y actualiza tu saldo.</p>`;
  },
  perfil(s) {
    return `${greeting(s)}
      <div class="m-profile-head"><i>${esc(initials(s.me.name))}</i><div><b>${esc(s.me.name)}</b><span>${esc(s.me.email)}</span><span>${esc(s.me.memberNo)} · ${esc(s.company.vertical)}</span></div></div>
      <div class="m-list">
        ${[
          ['Datos personales', 'Nombre, DNI y contacto', 'user'],
          ['Grupo familiar', 'Integrantes y vínculos', 'family'],
          ['Documentación', 'Apto médico y autorizaciones', 'doc'],
          ['Notificaciones', 'Avisos de la institución', 'bell'],
          ['Seguridad', 'Contraseña y biometría', 'lock'],
          ['Ayuda y soporte', 'Clicky y contacto', 'sparkles'],
        ].map(([t, d, i], idx) => `<button class="m-row" type="button" data-act="${idx === 0 ? 'mobile-profile-edit' : idx === 4 ? 'mobile-security' : 'mobile-nav'}" data-screen="${idx === 1 ? 'familia' : idx === 2 ? 'documentos' : idx === 3 ? 'notificaciones' : idx === 5 ? 'chat' : 'perfil'}"><span class="m-row__icon">${ico(i)}</span><div><b>${t}</b><span>${d}</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>`).join('')}
        <button class="m-row" type="button" data-act="mobile-appearance"><span class="m-row__icon">${ico('moon')}</span><div><b>Apariencia</b><span>Modo claro u oscuro</span></div><span class="m-toggle" aria-pressed="${document.documentElement.dataset.demoTheme === 'dark'}"><i></i></span></button>
      </div>
      <div class="m-btns"><button class="m-btn m-btn--soft" type="button" data-act="mobile-logout">Cerrar sesión</button></div>
      <p style="font-size:9px;color:var(--m-faint);text-align:center;margin-top:14px">ClassClick · Demo interactiva<br/>Versión de demostración con datos ficticios</p>`;
  },
  plan(s) {
    const plan = byId(s.plans, s.me.planId);
    return `<div class="m-plan" style="margin-top:4px"><div class="m-plan__top">Mi plan <span>Activo</span></div><div class="m-plan__name">${esc(plan?.name || '')}</div><div class="m-plan__meta">${esc(plan?.description || '')}</div><div class="m-plan__foot"><b>${money(plan?.price || 0)}</b><span style="font-size:9px;color:rgba(255,255,255,.55)">por mes</span></div></div>
      <div class="m-section">Actividades incluidas</div>
      ${actsOf(s).map((a) => `<div class="m-row" style="margin-bottom:7px"><span class="m-row__icon">${ico('waves')}</span><div><b>${esc(a.name)}</b><span>${esc(byId(s.levels, a.levelId)?.name || '')} · ${esc(a.time)}</span></div><span class="m-pill m-pill--info">${esc((a.days || []).map((d) => ['L', 'M', 'M', 'J', 'V', 'S'][d - 1]).join(''))}</span></div>`).join('')}
      <div class="m-section">Cobertura</div>
      <div class="m-card"><div class="m-sheet__row">Clases semanales <b>${esc(String(plan?.activityCount || 2))}</b></div><div class="m-sheet__row">Natación libre <b>Incluida</b></div><div class="m-sheet__row">Recuperaciones <b>Hasta 2 por mes</b></div></div>`;
  },
  grilla(s) {
    return `<div class="m-section" style="margin-top:0">Actividades disponibles</div>
      ${(s.activities || []).map((a) => `<button class="m-row" type="button" data-act="mobile-class" data-id="${a.id}" style="margin-bottom:7px"><span class="m-row__icon">${ico('swim')}</span><div><b>${esc(a.name)}</b><span>${esc(byId(s.levels, a.levelId)?.name || '')} · ${esc(a.time)} · ${esc(byId(s.pools, a.poolId)?.name || '')}</span></div><div class="m-row__right"><b>${s.people.filter((p) => p.activityIds.includes(a.id)).length}/${a.capacity}</b><span>cupos</span></div></button>`).join('')}`;
  },
  libre(s) {
    return `<div class="m-section" style="margin-top:0">Próximas franjas</div>
      ${s.freeSwim.map((f) => `<div class="m-card" style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;align-items:center"><div><b style="font-size:12px">${fmtDate(f.date)}</b><div style="font-size:10px;color:var(--m-faint)">${esc(f.start)} – ${esc(f.end)} · ${esc(byId(s.pools, f.poolId)?.name || '')}</div></div><span class="m-pill ${f.booked >= f.slots ? 'm-pill--alert' : 'm-pill--ok'}">${f.slots - f.booked} libres</span></div><button class="m-btn m-btn--primary" type="button" data-act="mobile-reserve" data-id="${f.id}" style="margin-top:9px;min-height:34px;font-size:10.5px"${f.booked >= f.slots ? ' disabled' : ''}>${f.booked >= f.slots ? 'Completa' : 'Reservar'}</button></div>`).join('')}
      <div class="m-section">Mis reservas</div>
      ${s.reservations.filter((r) => r.personId === s.me.id).map((r) => `<div class="m-row" style="margin-bottom:7px"><span class="m-row__icon">${ico('calendar')}</span><div><b>${fmtDate(r.date)}</b><span>${esc(r.start)} – ${esc(r.end)} · ${r.places} lugar(es)</span></div><span class="m-pill m-pill--ok">${r.status}</span></div>`).join('') || '<p style="font-size:10px;color:var(--m-faint)">Todavía no tenés reservas.</p>'}`;
  },
  reservas(s) {
    return natatorios.libre(s);
  },
  recuperaciones(s) {
    const mine = s.recoveries.filter((r) => r.personId === s.me.id);
    return `<div class="m-section" style="margin-top:0">Mis recuperaciones</div>
      ${mine.map((r) => `<div class="m-row" style="margin-bottom:7px"><span class="m-row__icon">${ico('refresh')}</span><div><b>${esc(byId(s.activities, r.activityId)?.name || '')}</b><span>${fmtDate(r.date)} · ${esc(r.motive)}</span></div><span class="m-pill ${r.status === 'Aprobada' ? 'm-pill--ok' : 'm-pill--warn'}">${r.status}</span></div>`).join('') || '<p style="font-size:10px;color:var(--m-faint)">No tenés recuperaciones registradas.</p>'}
      <button class="m-btn m-btn--primary" type="button" data-act="mobile-recovery" style="margin-top:10px">Solicitar recuperación</button>`;
  },
  evaluaciones(s) {
    const mine = s.assessments.filter((a) => a.personId === s.me.id);
    const level = byId(s.levels, mine[0]?.levelId) || s.levels?.[0];
    return `<div class="m-card" style="text-align:center;padding:18px"><div style="font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:var(--m-faint)">Nivel actual</div><div style="font-size:20px;font-weight:700;letter-spacing:-.03em;margin-top:4px">${esc(level?.name || 'Inicial 1')}</div><div style="font-size:10px;color:var(--m-muted)">${esc(level?.description || '')}</div><div class="progress" style="margin-top:12px"><i style="width:${(level?.order || 1) * 20}%"></i></div><div style="font-size:9px;color:var(--m-faint);margin-top:5px">Nivel ${level?.order || 1} de 5</div></div>
      <div class="m-section">Evaluaciones</div>
      ${mine.map((a) => `<div class="m-row" style="margin-bottom:7px"><span class="m-row__icon">${ico('award')}</span><div><b>${esc(byId(s.levels, a.levelId)?.name || '')}</b><span>${fmtDate(a.date)} · ${esc(a.notes)}</span></div><span class="m-pill m-pill--ok">${a.score}/10</span></div>`).join('') || '<p style="font-size:10px;color:var(--m-faint)">Tu primera evaluación está pendiente.</p>'}`;
  },
  asistencias(s) {
    return `<div class="m-section" style="margin-top:0">Últimas asistencias</div>
      ${(s.attendance.filter((a) => a.personId === s.me.id).slice(0, 8).map((a) => `<div class="m-row" style="margin-bottom:6px"><span class="m-row__icon">${ico('check')}</span><div><b>${esc(byId(s.activities, a.activityId)?.name || 'Clase')}</b><span>${fmtDate(a.date)}</span></div><span class="m-pill ${a.status === 'Presente' ? 'm-pill--ok' : 'm-pill--warn'}">${a.status}</span></div>`).join('')) || (s.schedule || []).slice(0, 5).map((x) => `<div class="m-row" style="margin-bottom:6px"><span class="m-row__icon">${ico('check')}</span><div><b>${esc(byId(s.activities, x.activityId)?.name || '')}</b><span>${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][x.day - 1]} · ${esc(x.start)}</span></div><span class="m-pill m-pill--ok">Presente</span></div>`).join('')}`;
  },
  pagos(s) {
    return natatorios.cuotas(s);
  },
  documentos(s) {
    const docs = s.documents.filter((d) => d.personId === s.me.id);
    return `<div class="m-section" style="margin-top:0">Documentación</div>
      ${docs.map((d) => `<button class="m-row" type="button" data-act="mobile-doc" data-id="${d.id}" style="margin-bottom:7px"><span class="m-row__icon">${ico('doc')}</span><div><b>${esc(d.type)}</b><span>Vence ${fmtDate(d.expires)}</span></div><span class="m-pill ${d.status === 'Aprobado' ? 'm-pill--ok' : d.status === 'Pendiente' ? 'm-pill--warn' : 'm-pill--alert'}">${d.status}</span></button>`).join('') || '<p style="font-size:10px;color:var(--m-faint)">Sin documentos.</p>'}
      <button class="m-btn m-btn--soft" type="button" data-act="mobile-upload-doc" style="margin-top:10px">Subir documento</button>`;
  },
  familia(s) {
    const f = byId(s.families, s.me.familyId);
    return `<div class="m-section" style="margin-top:0">${esc(f?.name || 'Sin grupo familiar')}</div>
      ${(f?.memberIds || [s.me.id]).map((id) => { const p = byId(s.people, id); return `<div class="m-row" style="margin-bottom:7px"><span class="m-row__icon">${ico('user')}</span><div><b>${esc(p?.name || '')}${id === s.me.id ? ' (vos)' : ''}</b><span>${esc(p?.memberNo || '')}</span></div><span class="m-pill ${p?.status === 'Activo' ? 'm-pill--ok' : 'm-pill--warn'}">${p?.status || ''}</span></div>`; }).join('')}
      <p style="font-size:9.5px;color:var(--m-faint);line-height:1.5;margin-top:10px">Los vínculos familiares se aprueban desde la administración de la institución.</p>`;
  },
  notificaciones(s) {
    return `<div class="m-section" style="margin-top:0">Notificaciones</div>
      ${s.notifications.map((n) => `<div class="m-card" style="margin-bottom:7px;${n.read ? '' : 'border-color:var(--m-primary)'}"><div style="display:flex;gap:8px;align-items:flex-start"><span class="m-row__icon" style="width:28px;height:28px">${ico('bell')}</span><div><b style="font-size:11px">${esc(n.title)}</b><p style="font-size:9.5px;color:var(--m-muted);margin-top:2px;line-height:1.45">${esc(n.body)}</p><span style="font-size:8.5px;color:var(--m-faint)">${esc(n.date)}</span></div></div></div>`).join('')}
      <button class="m-btn m-btn--soft" type="button" data-act="mobile-read-all" style="margin-top:6px">Marcar todas como leídas</button>`;
  },
  chat(s, ui) {
    const messages = ui.chat || [
      { role: 'bot', text: `Hola ${s.me.first}, soy Clicky. Puedo ayudarte a encontrar tu carnet, revisar tus cuotas o explicarte cómo reservar.` },
    ];
    return `<div style="display:flex;align-items:center;gap:8px;padding:4px 2px 8px"><span style="width:30px;height:30px;border-radius:10px;background:var(--m-primary-soft);display:grid;place-items:center;color:var(--m-primary)">${ico('sparkles')}</span><div><b style="font-size:12px">Clicky</b><div style="font-size:9px;color:var(--m-faint)">Asistente de demostración</div></div><span class="m-pill m-pill--ok" style="margin-left:auto">En línea</span></div>
      <div class="m-chat">${messages.map((m) => `<div class="m-bubble m-bubble--${m.role === 'user' ? 'user' : 'bot'}">${esc(m.text)}</div>`).join('')}</div>
      <div class="m-chat__suggest">${['¿Cuánto debo?', 'Mi carnet', 'Horarios de mañana', 'Reservar natación libre'].map((t) => `<button type="button" data-act="chat-suggest" data-text="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <div class="m-chat__input"><input id="chatInput" placeholder="Escribí tu consulta…" aria-label="Mensaje para Clicky" /><button type="button" data-act="chat-send" aria-label="Enviar">${ico('arrow')}</button></div>
      <p style="font-size:8.5px;color:var(--m-faint);text-align:center;margin-top:8px;line-height:1.4">Respuestas de demostración con datos ficticios. No reemplaza al equipo de soporte.</p>`;
  },
  curso(s, ui) {
    const c = byId(s.activities || s.courses, ui.mobileCourse || s.me.activityIds[0]);
    return `<div class="m-plan"><div class="m-plan__top">Curso</div><div class="m-plan__name">${esc(c?.name || '')}</div><div class="m-plan__meta">${esc(byId(s.staff, c?.teacherId)?.name || '')} · ${esc(c?.time || '')}</div></div>
      <div class="m-section">Información</div>
      <div class="m-card"><div class="m-sheet__row">Días <b>${esc((c?.days || []).map((d) => ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][d - 1]).join(' · '))}</b></div><div class="m-sheet__row">Duración <b>${c?.duration || 60} min</b></div><div class="m-sheet__row">Cupo <b>${s.people.filter((p) => p.activityIds.includes(c?.id)).length}/${c?.capacity || 0}</b></div></div>
      <div class="m-section">Asistencia</div>
      <div class="m-card"><div class="m-sheet__row">Clases asistidas <b>18</b></div><div class="m-sheet__row">Ausencias <b>2</b></div><div class="m-sheet__row">Asistencia <b>90%</b></div></div>
      <div class="m-section">Documentos del curso</div>
      <button class="m-row" type="button" data-act="mobile-nav" data-screen="documentos"><span class="m-row__icon">${ico('doc')}</span><div><b>Ficha médica</b><span>Estado aprobado</span></div><span class="m-pill m-pill--ok">Aprobado</span></button>`;
  },
  actividades(s) {
    return `<div class="m-section" style="margin-top:0">Actividades</div>
      ${(s.activities || s.courses || []).map((a) => `<button class="m-row" type="button" data-act="mobile-class" data-id="${a.id}" style="margin-bottom:7px"><span class="m-row__icon">${ico('dumbbell')}</span><div><b>${esc(a.name)}</b><span>${esc(a.category || byId(s.levels, a.levelId)?.name || '')} · ${esc(a.time)}</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>`).join('')}`;
  },
  cursos(s) {
    return natatorios.actividades(s);
  },
  eventos(s) {
    return `<div class="m-section" style="margin-top:0">Eventos</div>
      ${(s.events || []).map((e) => `<div class="m-card" style="margin-bottom:8px"><b style="font-size:12px">${esc(e.title)}</b><div style="font-size:10px;color:var(--m-faint)">${fmtDate(e.date)} · ${esc(e.place)}</div><div style="display:flex;align-items:center;margin-top:9px"><b style="font-size:12px">${e.price ? money(e.price) : 'Sin cargo'}</b><button class="m-btn m-btn--primary" type="button" data-act="mobile-event" data-id="${e.id}" style="width:auto;margin-left:auto;min-height:30px;font-size:9.5px;padding:0 12px">Reservar</button></div></div>`).join('')}`;
  },
  indumentaria(s) {
    return `<div class="m-section" style="margin-top:0">Tienda</div>
      ${(s.clothing || []).map((p) => `<div class="m-card" style="margin-bottom:8px;display:flex;gap:10px;align-items:center"><span class="m-row__icon" style="width:40px;height:40px">${ico('shirt')}</span><div><b style="font-size:11.5px">${esc(p.name)}</b><div style="font-size:9.5px;color:var(--m-faint)">${esc(p.category)} · ${money(p.price)}</div></div><span class="m-pill ${p.stock ? 'm-pill--ok' : 'm-pill--alert'}" style="margin-left:auto">${p.stock ? 'Disponible' : 'Sin stock'}</span></div>`).join('')}`;
  },
  membresias(s) {
    const plan = byId(s.plans, s.me.planId);
    const m = s.memberships.find((x) => x.id === s.me.membershipId);
    return `<div class="m-plan" style="margin-top:4px"><div class="m-plan__top">Mi membresía <span>${esc(m?.status || 'Activa')}</span></div><div class="m-plan__name">${esc(plan?.name || '')}</div><div class="m-plan__meta">${esc((plan?.modalityIds || []).map((x) => byId(s.modalities, x)?.name).join(' · '))}</div><div class="m-plan__foot"><b>${money(plan?.price || 0)}</b><span style="font-size:9px;color:rgba(255,255,255,.55)">por mes</span><button type="button" data-act="mobile-nav" data-screen="pagos">Pagar</button></div></div>
      <div class="m-section">Vigencia</div><div class="m-card"><div class="m-sheet__row">Desde <b>${fmtDate(m?.start)}</b></div><div class="m-sheet__row">Hasta <b>${fmtDate(m?.end)}</b></div><div class="m-sheet__row">Horario <b>${esc(byId(s.schedules, m?.scheduleId)?.start || 'Sin asignar')}</b></div></div>
      <button class="m-btn m-btn--soft" type="button" data-act="mobile-plan-change" style="margin-top:10px">Solicitar cambio de plan</button>`;
  },
  seguridad(s) {
    return `<div class="m-section" style="margin-top:0">Seguridad</div>
      <div class="m-card"><div class="m-sheet__row">Desbloqueo biométrico <button class="m-toggle" type="button" aria-pressed="false" data-act="mobile-biometric"><i></i></button></div><div class="m-sheet__row">Notificaciones push <button class="m-toggle" type="button" aria-pressed="true" data-act="mobile-push"><i></i></button></div><div class="m-sheet__row">Cambiar contraseña <span style="color:var(--m-primary);font-size:10px">Editar</span></div></div>
      <p style="font-size:9px;color:var(--m-faint);margin-top:10px;line-height:1.5">En el producto real la biometría se configura en el dispositivo y las notificaciones push están disponibles en Android.</p>`;
  },
};

/* ---------------- Deportiva / Educativa / Fitness ---------------- */
const deportiva = {
  inicio(s) {
    const next = meCharges(s).find((c) => c.balance > 0);
    const course = byId(s.courses, s.me.courseId);
    return `${greeting(s)}
      <div class="m-identity"><div class="m-identity__top"><span class="m-identity__avatar">${esc(initials(s.me.name))}</span><div><div class="m-identity__name">${esc(s.me.name)}</div><div class="m-identity__meta">${esc(s.me.memberNo)} · ${esc(course?.name || '')}</div></div><span class="m-identity__status">${esc(s.me.status)}</span></div>
        <div class="m-identity__rows"><div><span>Curso</span><b>${esc(course?.category || '—')}</b></div><div><span>Profesor</span><b>${esc(byId(s.staff, course?.teacherId)?.name?.split(' ')[0] || '—')}</b></div><div><span>Cuota</span><b>${next ? money(next.balance) : 'Al día'}</b></div></div>
      </div>
      ${next ? `<div class="m-alert" style="margin-top:9px">${ico('alert')}<div><b>Cuota pendiente</b>${esc(next.periodLabel)} · ${money(next.balance)}<br/><button type="button" data-act="mobile-pay" data-id="${next.id}">Pagar ahora</button></div></div>` : ''}
      <div class="m-actions">${[['Mi curso', 'dumbbell', 'curso'], ['Carnet', 'qr', 'carnet'], ['Pagos', 'card', 'pagos'], ['Documentos', 'doc', 'documentos']].map(([t, i, sc]) => `<button class="m-action" type="button" data-act="mobile-nav" data-screen="${sc}"><i>${ico(i)}</i>${t}</button>`).join('')}</div>
      <div class="m-section">Próximas actividades</div>
      ${(s.events || []).slice(0, 2).map((e) => `<div class="m-card" style="margin-bottom:7px"><div style="display:flex;justify-content:space-between"><div><b style="font-size:11.5px">${esc(e.title)}</b><div style="font-size:9.5px;color:var(--m-faint)">${fmtDate(e.date)} · ${esc(e.time)}</div></div>${ico('calendar')}</div></div>`).join('')}
      <div class="m-section">Más servicios</div>
      <div class="m-list">
        <button class="m-row" type="button" data-act="mobile-nav" data-screen="familia"><span class="m-row__icon">${ico('family')}</span><div><b>Grupo familiar</b><span>Hermanos y vínculos</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>
        <button class="m-row" type="button" data-act="mobile-nav" data-screen="indumentaria" style="margin-top:7px"><span class="m-row__icon">${ico('shirt')}</span><div><b>Indumentaria</b><span>Tienda del club</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>
        <button class="m-row" type="button" data-act="mobile-nav" data-screen="eventos" style="margin-top:7px"><span class="m-row__icon">${ico('calendar')}</span><div><b>Eventos</b><span>Entradas y check-in</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>
      </div>
      <button type="button" data-act="mobile-nav" data-screen="chat" style="margin-top:10px;width:100%;border:1px dashed var(--m-border);border-radius:13px;padding:10px;background:var(--m-surface);display:flex;align-items:center;gap:8px;font-size:10.5px;color:var(--m-muted)"><span style="width:26px;height:26px;border-radius:8px;background:var(--m-primary-soft);display:grid;place-items:center;color:var(--m-primary)">${ico('sparkles')}</span><b style="color:var(--m-text)">Clicky</b> ¿Necesitás ayuda? <span style="margin-left:auto">${ico('right')}</span></button>`;
  },
  cursos(s) {
    return `<div class="m-section" style="margin-top:0">Mis cursos</div>
      ${(s.me.activityIds || []).map((id) => { const c = byId(s.courses, id); return `<button class="m-row" type="button" data-act="mobile-class" data-id="${id}" style="margin-bottom:7px"><span class="m-row__icon">${ico('dumbbell')}</span><div><b>${esc(c?.name || '')}</b><span>${esc(c?.time || '')} · ${esc(byId(s.staff, c?.teacherId)?.name || '')}</span></div><span class="m-pill m-pill--ok">${c?.status || ''}</span></button>`; }).join('')}
      <div class="m-section">Asistencia</div>
      <div class="m-card"><div class="m-sheet__row">Clases asistidas <b>22</b></div><div class="m-sheet__row">Ausencias <b>2</b></div><div class="m-sheet__row">Asistencia <b>92%</b></div></div>`;
  },
  carnet(s) {
    return natatorios.carnet(s);
  },
  pagos(s) {
    return natatorios.cuotas(s);
  },
  perfil(s) {
    return natatorios.perfil(s);
  },
  documentos(s) {
    return natatorios.documentos(s);
  },
  familia(s) {
    return natatorios.familia(s);
  },
  eventos(s) {
    return natatorios.eventos(s);
  },
  indumentaria(s) {
    return natatorios.indumentaria(s);
  },
  notificaciones(s) {
    return natatorios.notificaciones(s);
  },
  curso(s, ui) {
    return natatorios.curso(s, { mobileCourse: ui.mobileCourse || s.me.courseId });
  },
  actividades(s) {
    return natatorios.actividades(s);
  },
  chat(s, ui) {
    return natatorios.chat(s, ui);
  },
  seguridad(s) {
    return natatorios.seguridad(s);
  },
};

const educativa = {
  inicio(s) {
    const formation = byId(s.formations, s.me.formationId);
    const next = meCharges(s).find((c) => c.balance > 0);
    return `${greeting(s)}
      <div class="m-identity"><div class="m-identity__top"><span class="m-identity__avatar">${esc(initials(s.me.name))}</span><div><div class="m-identity__name">${esc(s.me.name)}</div><div class="m-identity__meta">${esc(s.me.memberNo)} · ${esc(byId(s.commissions, s.me.commissionId)?.name || '')}</div></div><span class="m-identity__status">Activo</span></div>
        <div class="m-identity__rows"><div><span>Carrera</span><b>${esc((formation?.name || '').split(' ').slice(0, 2).join(' '))}</b></div><div><span>Año</span><b>${s.me.year || 1}°</b></div><div><span>Cuota</span><b>${next ? money(next.balance) : 'Al día'}</b></div></div>
      </div>
      <div class="m-alert" style="margin-top:9px;background:var(--m-primary-soft);border-color:rgba(0,140,255,.2)">${ico('info')}<div><b>Próxima etapa</b>Estamos conectando las secciones académicas a la app. Mientras tanto, pagos, documentos y notificaciones ya funcionan.</div></div>
      <div class="m-section">Accesos rápidos</div>
      <div class="m-actions">${[['Pagos', 'card', 'pagos'], ['Documentos', 'doc', 'documentos'], ['Carnet', 'qr', 'carnet'], ['Avisos', 'bell', 'notificaciones']].map(([t, i, sc]) => `<button class="m-action" type="button" data-act="mobile-nav" data-screen="${sc}"><i>${ico(i)}</i>${t}</button>`).join('')}</div>
      <div class="m-section">Materias del período</div>
      <div class="m-list">${(s.subjects || []).filter((m) => m.formationId === s.me.formationId).map((m) => `<div class="m-row"><span class="m-row__icon">${ico('book')}</span><div><b>${esc(m.name)}</b><span>${m.year}° año · ${m.hours} horas</span></div><span class="m-pill m-pill--info">En curso</span></div>`).join('')}</div>
      <div class="m-section">Novedades</div>
      ${s.announcements.map((a) => `<div class="m-card" style="margin-bottom:7px"><b style="font-size:11px">${esc(a.title)}</b><p style="font-size:9.5px;color:var(--m-muted);margin-top:2px">${esc(a.body)}</p></div>`).join('')}
      <button type="button" data-act="mobile-nav" data-screen="chat" style="margin-top:10px;width:100%;border:1px dashed var(--m-border);border-radius:13px;padding:10px;background:var(--m-surface);display:flex;align-items:center;gap:8px;font-size:10.5px;color:var(--m-muted)"><span style="width:26px;height:26px;border-radius:8px;background:var(--m-primary-soft);display:grid;place-items:center;color:var(--m-primary)">${ico('sparkles')}</span><b style="color:var(--m-text)">Clicky</b> Consultá por tu legajo <span style="margin-left:auto">${ico('right')}</span></button>`;
  },
  actividades(s) {
    return `<div class="m-section" style="margin-top:0">Actividades</div>
      ${[['Formaciones', 'Carreras y cursos', 'grad', 'Próxima etapa'], ['Certificaciones', 'Constancias y títulos', 'doc', 'Próxima etapa'], ['Asistencias', 'Registro de cursada', 'check', 'Próxima etapa'], ['Calendario', 'Mesas y clases', 'calendar', 'Abrir']].map(([t, d, i, badge]) => `<div class="m-row" style="margin-bottom:7px"><span class="m-row__icon">${ico(i)}</span><div><b>${t}</b><span>${d}</span></div><span class="m-pill ${badge === 'Abrir' ? 'm-pill--info' : ''}">${badge}</span></div>`).join('')}
      <p style="font-size:9.5px;color:var(--m-faint);line-height:1.5;margin-top:8px">Las secciones marcadas como “Próxima etapa” todavía no están disponibles en la app móvil real. No se simulan como funcionales.</p>`;
  },
  carnet(s) {
    return natatorios.carnet(s);
  },
  pagos(s) {
    return natatorios.cuotas(s);
  },
  perfil(s) {
    return natatorios.perfil(s);
  },
  documentos(s) {
    return natatorios.documentos(s);
  },
  eventos(s) {
    return natatorios.eventos(s);
  },
  notificaciones(s) {
    return natatorios.notificaciones(s);
  },
  chat(s, ui) {
    return natatorios.chat(s, ui);
  },
  seguridad(s) {
    return natatorios.seguridad(s);
  },
};

const fitness = {
  inicio(s) {
    const plan = byId(s.plans, s.me.planId);
    const next = meCharges(s).find((c) => c.balance > 0);
    return `${greeting(s)}
      <div class="m-identity" style="background:radial-gradient(120% 130% at 100% 0%, rgba(139,92,246,.5), transparent 62%), linear-gradient(150deg,#20103f,#0b1030 70%)"><div class="m-identity__top"><span class="m-identity__avatar" style="background:#c4b5fd">${esc(initials(s.me.name))}</span><div><div class="m-identity__name">${esc(s.me.name)}</div><div class="m-identity__meta">${esc(s.me.memberNo)} · ${esc(plan?.name || '')}</div></div><span class="m-identity__status">Activa</span></div>
        <div class="m-identity__rows"><div><span>Membresía</span><b>${esc(plan?.type || 'Mensual')}</b></div><div><span>Horario</span><b>${esc(byId(s.schedules, s.memberships.find((m) => m.id === s.me.membershipId)?.scheduleId)?.start || '—')}</b></div><div><span>Cuota</span><b>${next ? money(next.balance) : 'Al día'}</b></div></div></div>
      ${next ? `<div class="m-alert" style="margin-top:9px">${ico('alert')}<div><b>Cuota pendiente</b>${esc(next.periodLabel)} · ${money(next.balance)}<br/><button type="button" data-act="mobile-pay" data-id="${next.id}">Pagar ahora</button></div></div>` : ''}
      <div class="m-actions">${[['Membresías', 'card', 'membresias'], ['Horarios', 'calendar', 'horarios'], ['Asistencia', 'check', 'asistencia'], ['Credencial', 'qr', 'credencial']].map(([t, i, sc]) => `<button class="m-action" type="button" data-act="mobile-nav" data-screen="${sc}"><i>${ico(i)}</i>${t}</button>`).join('')}</div>
      <div class="m-section">Próximas clases</div>
      ${s.schedules.filter((x) => (plan?.modalityIds || []).includes(x.modalityId)).slice(0, 2).map((x) => `<div class="m-class" style="margin-bottom:6px"><span class="m-class__time">${esc(x.start)}</span><div><b>${esc(byId(s.modalities, x.modalityId)?.name || '')}</b><span>${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][x.day - 1]} · ${esc(byId(s.staff, x.teacherId)?.name || '')}</span></div><span class="m-pill m-pill--info" style="margin-left:auto">${x.capacity - x.waitlist} libres</span></div>`).join('')}
      <div class="m-section">Más servicios</div>
      <div class="m-list">
        <button class="m-row" type="button" data-act="mobile-nav" data-screen="documentos"><span class="m-row__icon">${ico('doc')}</span><div><b>Documentación</b><span>Apto físico</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>
        <button class="m-row" type="button" data-act="mobile-nav" data-screen="notificaciones" style="margin-top:7px"><span class="m-row__icon">${ico('bell')}</span><div><b>Notificaciones</b><span>Avisos del gimnasio</span></div><span style="margin-left:auto;color:var(--m-faint)">${ico('right')}</span></button>
      </div>
      <button type="button" data-act="mobile-nav" data-screen="chat" style="margin-top:10px;width:100%;border:1px dashed var(--m-border);border-radius:13px;padding:10px;background:var(--m-surface);display:flex;align-items:center;gap:8px;font-size:10.5px;color:var(--m-muted)"><span style="width:26px;height:26px;border-radius:8px;background:var(--m-primary-soft);display:grid;place-items:center;color:var(--m-primary)">${ico('sparkles')}</span><b style="color:var(--m-text)">Clicky</b> Consultá tu membresía <span style="margin-left:auto">${ico('right')}</span></button>`;
  },
  horarios(s) {
    return natatorios.horarios(s, { mobileDay: 1 }).replace(/data-act="mobile-nav" data-screen="grilla"/g, 'data-act="mobile-nav" data-screen="horarios"');
  },
  credencial(s) {
    return natatorios.carnet(s);
  },
  pagos(s) {
    return natatorios.cuotas(s);
  },
  perfil(s) {
    return natatorios.perfil(s);
  },
  membresias(s) {
    return natatorios.membresias(s);
  },
  asistencia(s) {
    const mine = s.attendance.filter((a) => a.personId === s.me.id);
    return `<div class="m-section" style="margin-top:0">Mis ingresos</div>
      ${mine.map((a) => `<div class="m-row" style="margin-bottom:6px"><span class="m-row__icon">${ico('check')}</span><div><b>${esc(byId(s.modalities, byId(s.schedules, a.scheduleId)?.modalityId)?.name || '')}</b><span>${fmtDate(a.date)} · ${esc(a.method)}</span></div><span class="m-pill m-pill--ok">Ingreso</span></div>`).join('') || '<p style="font-size:10px;color:var(--m-faint)">Sin registros todavía.</p>'}`;
  },
  documentos(s) {
    return natatorios.documentos(s);
  },
  notificaciones(s) {
    return natatorios.notificaciones(s);
  },
  chat(s, ui) {
    return natatorios.chat(s, ui);
  },
  seguridad(s) {
    return natatorios.seguridad(s);
  },
};

const SCREENS = { natatorios, deportiva, educativa, fitness };

function qr(size) {
  const cells = [];
  let seed = 19;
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
  return `<svg viewBox="0 0 ${size} ${size}" width="150" height="150" fill="#0b1b33" role="img" aria-label="Código QR de demostración">${cells.join('')}</svg>`;
}

/* ---------------- Mobile actions ---------------- */
export function runMobileAction(act, el, vertical, refresh) {
  const s = window.__ccdemoState(vertical);
  const id = el?.dataset?.id;

  if (act === 'mobile-qr') {
    openModal({
      title: 'Credencial',
      subtitle: 'Código de demostración, no válido para acceso real',
      body: `<div style="display:grid;place-items:center;padding:8px"><div style="background:#fff;padding:14px;border-radius:14px">${qr(29)}</div><p style="font-size:11px;color:var(--p-muted);margin-top:12px;text-align:center">Mostrá este código en recepción. En la app real también podés activar la credencial NFC.</p></div>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
    });
    return true;
  }

  if (act === 'mobile-nfc') {
    toast('En el producto real, la credencial NFC se activa desde el dispositivo Android.', 'warn');
    return true;
  }

  if (act === 'mobile-pay') {
    const charge = id ? byId(s.charges, id) : s.charges.find((c) => c.personId === s.me.id && c.balance > 0);
    if (!charge) {
      toast('No tenés cuotas pendientes', 'warn');
      return true;
    }
    openModal({
      title: 'Pagar cuota',
      subtitle: `${charge.periodLabel} · ${money(charge.balance)}`,
      body: `<div class="field"><label for="mmMethod">Medio de pago</label><select id="mmMethod"><option>Mercado Pago</option><option>Transferencia</option><option>Efectivo en recepción</option></select></div>
        <p style="font-size:11px;color:var(--p-muted);line-height:1.6">Pago simulado. El saldo se actualiza en tu cuenta y en el panel de administración.</p>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="mobile-confirm-pay" data-id="${charge.id}">Confirmar pago</button>`,
    });
    return true;
  }

  if (act === 'mobile-confirm-pay') {
    const charge = byId(s.charges, id);
    charge.paid = charge.total;
    charge.balance = 0;
    charge.status = 'Pagado';
    s.payments.push({ id: `mpp${Date.now()}`, personId: charge.personId, chargeIds: [charge.id], amount: charge.total, method: document.getElementById('mmMethod').value, date: DEMO_TODAY, status: 'Aprobado', ref: `MP-${Math.floor(Math.random() * 900000 + 100000)}`, concept: charge.concept });
    window.__ccdemoSave();
    toast('Pago acreditado');
    closeModal();
    refresh();
    return true;
  }

  if (act === 'mobile-reserve') {
    const slot = byId(s.freeSwim, id);
    openModal({
      title: 'Reservar natación libre',
      subtitle: `${fmtDate(slot.date)} · ${slot.start} – ${slot.end}`,
      body: `<div class="field"><label for="mrPlaces">Lugares</label><input id="mrPlaces" type="number" value="1" min="1" max="${slot.slots - slot.booked}" /></div>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="mobile-confirm-reserve" data-id="${slot.id}">Confirmar</button>`,
    });
    return true;
  }

  if (act === 'mobile-confirm-reserve') {
    const slot = byId(s.freeSwim, id);
    const places = Math.max(1, Number(document.getElementById('mrPlaces').value) || 1);
    if (slot.booked + places > slot.slots) {
      toast('No hay lugares disponibles', 'warn');
      return true;
    }
    slot.booked += places;
    slot.status = slot.booked >= slot.slots ? 'Completa' : 'Abierta';
    s.reservations.push({ id: `mr${Date.now()}`, personId: s.me.id, poolId: slot.poolId, date: slot.date, start: slot.start, end: slot.end, places, status: 'Confirmada' });
    window.__ccdemoSave();
    toast('Reserva confirmada');
    closeModal();
    refresh();
    return true;
  }

  if (act === 'mobile-recovery') {
    s.recoveries.push({ id: `mr${Date.now()}`, personId: s.me.id, activityId: s.me.activityIds[0], originalDate: DEMO_TODAY, date: '2026-12-12', motive: 'Enfermedad', status: 'Pendiente' });
    window.__ccdemoSave();
    toast('Solicitud enviada a la administración');
    refresh();
    return true;
  }

  if (act === 'mobile-doc') {
    const d = byId(s.documents, id);
    openModal({
      title: d.type,
      subtitle: d.status,
      body: `<div class="detail-list"><div><dt>Solicitado</dt><dd>${fmtDate(d.requested)}</dd></div><div><dt>Presentado</dt><dd>${fmtDate(d.presented)}</dd></div><div><dt>Vence</dt><dd>${fmtDate(d.expires)}</dd></div></div><div class="card" style="text-align:center;padding:22px;background:var(--p-surface-2)">${ico('doc')}<p style="font-size:11px;color:var(--p-muted);margin-top:8px">Vista previa de demostración.</p></div>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
    });
    return true;
  }

  if (act === 'mobile-read-all') {
    s.notifications.forEach((n) => { n.read = true; });
    window.__ccdemoSave();
    toast('Notificaciones marcadas como leídas');
    refresh();
    return true;
  }

  if (act === 'chat-suggest' || act === 'chat-send') {
    const ui = window.__ccdemoUi();
    const text = act === 'chat-suggest' ? el.dataset.text : document.getElementById('chatInput')?.value?.trim();
    if (!text) return true;
    ui.chat = ui.chat || [{ role: 'bot', text: `Hola ${s.me.first}, soy Clicky. Puedo ayudarte con tu carnet, tus cuotas o tus horarios.` }];
    ui.chat.push({ role: 'user', text });
    ui.chat.push({ role: 'bot', text: answer(s, text) });
    window.__ccdemoSaveUi();
    refresh();
    return true;
  }

  if (act === 'mobile-appearance') {
    window.__ccdemoToggleTheme();
    return true;
  }

  if (act === 'mobile-biometric' || act === 'mobile-push') {
    toast(act === 'mobile-biometric' ? 'La biometría se configura en el dispositivo real.' : 'Las notificaciones push están disponibles en Android.', 'warn');
    return true;
  }

  if (act === 'mobile-logout') {
    toast('En la demo no se cierra sesión: podés reiniciarla desde la barra superior.');
    return true;
  }

  if (act === 'mobile-security') {
    const ui = window.__ccdemoUi();
    ui.mobile = 'seguridad';
    window.__ccdemoSaveUi();
    refresh();
    return true;
  }

  if (act === 'mobile-profile-edit') {
    openModal({
      title: 'Editar datos',
      subtitle: s.me.name,
      body: `<div class="modal__grid"><div class="field"><label for="mpName">Nombre</label><input id="mpName" value="${esc(s.me.name)}" /></div><div class="field"><label for="mpEmail">Email</label><input id="mpEmail" value="${esc(s.me.email)}" /></div><div class="field"><label for="mpPhone">Teléfono</label><input id="mpPhone" value="${esc(s.me.phone)}" /></div></div>`,
      footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="mobile-save-profile">Guardar</button>`,
    });
    return true;
  }

  if (act === 'mobile-save-profile') {
    s.me.name = document.getElementById('mpName').value || s.me.name;
    s.me.email = document.getElementById('mpEmail').value;
    s.me.phone = document.getElementById('mpPhone').value;
    window.__ccdemoSave();
    toast('Datos actualizados');
    closeModal();
    refresh();
    return true;
  }

  if (act === 'mobile-class') {
    const ui = window.__ccdemoUi();
    ui.mobilePrev = ui.mobile;
    ui.mobileCourse = id;
    ui.mobile = 'curso';
    window.__ccdemoSaveUi();
    refresh();
    return true;
  }

  if (act === 'mobile-plan-change' || act === 'mobile-event' || act === 'mobile-upload-doc' || act === 'mobile-reserve') {
    toast('Operación simulada: la institución recibe la solicitud.');
    return true;
  }

  return false;
}

function answer(s, text) {
  const t = text.toLowerCase();
  if (t.includes('cuota') || t.includes('debo') || t.includes('pagar')) {
    const pending = s.charges.filter((c) => c.personId === s.me.id && c.balance > 0);
    return pending.length
      ? `Tenés ${pending.length} cuota(s) con saldo. La más próxima vence el ${fmtDate(pending[0].due)} por ${money(pending[0].balance)}. Podés pagarla desde Cuotas.`
      : 'No tenés cuotas pendientes. Tu cuenta está al día.';
  }
  if (t.includes('carnet') || t.includes('credencial')) return 'Tu carnet está en la pestaña Carnet. Mostralo en recepción para registrar el ingreso.';
  if (t.includes('horario') || t.includes('clase')) return 'En Horarios podés ver tus clases por día. También está la grilla completa con cupos.';
  if (t.includes('reserv')) return 'Para natación libre entrá en Natación libre, elegí una franja con lugares y confirmá la reserva.';
  if (t.includes('nivel') || t.includes('evalu')) return 'Tu nivel actual y las evaluaciones están en Progreso. El profesor registra cada avance.';
  return 'Puedo ayudarte con cuotas, carnet, horarios, reservas y evaluaciones. Probá con una de esas opciones o escribí a soporte@classclick.com.ar.';
}
