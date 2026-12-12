/* Demo shell: routing, state wiring and event delegation. */

import { store, toast, closeModal, openModal, byId, fmtDate } from './core.js';
import { seeds, VERTICALS, DEMO_TODAY } from './seed.js';
import { renderAdmin, handleAdminAction, storeRef } from './admin.js';
import { renderPortal, runPortalAction } from './portal.js';
import { renderMobile, runMobileAction } from './mobile.js';
import { runAction } from './actions.js';

const stage = document.getElementById('stageInner');
const note = document.getElementById('demoContextNote');
const deviceControl = document.getElementById('deviceControl');
const demoShell = document.getElementById('demoShell');
const demoBar = document.querySelector('.demo-bar');
const mobileSummary = document.getElementById('mobileSummary');
const configBtn = document.getElementById('mobileConfigBtn');
const immersiveBtn = document.getElementById('immersiveBtn');
const exitImmersive = document.getElementById('exitImmersive');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const themeBtn = document.getElementById('themeBtn');

store.init(seeds);
storeRef.get = (v) => store.get(v);
storeRef.save = () => store.save();

const UI_KEY = `ccdemo.ui.${store.key}`;
let uiState = {};
try {
  uiState = JSON.parse(sessionStorage.getItem(UI_KEY) || '{}') || {};
} catch {
  uiState = {};
}

function ensureUi(v) {
  uiState[v] = uiState[v] || {};
  const u = uiState[v];
  u.admin = u.admin || { module: 'inicio', query: '', filters: {}, limit: 12, tab: 'evaluaciones', cal: { y: 2026, m: 11, day: 9 }, report: 'cobranza' };
  u.member = u.member || { portal: 'inicio', mobile: 'inicio', mobileDay: 1, chat: [] };
  return u;
}

function saveUi() {
  try {
    sessionStorage.setItem(UI_KEY, JSON.stringify(uiState));
  } catch {
    /* ignore quota */
  }
}

window.__ccdemoState = (v) => store.get(v);
window.__ccdemoSave = () => store.save();
window.__ccdemoUi = () => ensureUi(currentRoute().v).member;
window.__ccdemoSaveUi = saveUi;
window.__ccdemoAttendanceActivity = (v) => ensureUi(v).admin.attActivity || (store.get(v).activities || store.get(v).courses || store.get(v).commissions || [])[0]?.id;
window.__ccdemoAttendanceDate = (v) => ensureUi(v).admin.attDate || DEMO_TODAY;
window.__ccdemoToggleTheme = toggleTheme;

function currentRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [v, role, device, extra] = raw.split('/');
  const vertical = VERTICALS[v] ? v : 'natatorios';
  const r = role === 'member' ? 'member' : 'admin';
  let d = device === 'mobile' ? 'mobile' : 'desktop';
  if (r === 'admin') d = 'desktop';
  return { v: vertical, role: r, device: d, extra: extra ? decodeURIComponent(extra) : null };
}

function setRoute(patch) {
  const cur = currentRoute();
  const next = { ...cur, ...patch };
  if (next.role === 'admin') next.device = 'desktop';
  location.hash = `/${next.v}/${next.role}/${next.device}`;
}

function applyTheme(theme) {
  document.documentElement.dataset.demoTheme = theme;
  document.documentElement.dataset.theme = theme === 'light' ? 'light' : 'dark';
  try {
    localStorage.setItem('ccdemo.theme', theme);
  } catch {
    /* ignore */
  }
  if (themeBtn) themeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
}

function toggleTheme() {
  const next = document.documentElement.dataset.demoTheme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
}

function setConfigOpen(open) {
  if (!demoBar || !configBtn) return;
  demoBar.classList.toggle('is-config', open);
  configBtn.setAttribute('aria-expanded', String(open));
}

function setImmersive(on) {
  if (!demoShell || !immersiveBtn || !exitImmersive) return;
  demoShell.classList.toggle('is-immersive', on);
  document.body.classList.toggle('demo-immersive', on);
  immersiveBtn.setAttribute('aria-pressed', String(on));
  immersiveBtn.setAttribute('aria-label', on ? 'Salir de pantalla completa' : 'Ver demo a pantalla completa');
  exitImmersive.hidden = !on;
  if (on) setConfigOpen(false);
}

const prefersDark = (() => {
  try {
    const saved = localStorage.getItem('ccdemo.theme');
    if (saved) return saved === 'dark';
  } catch {
    /* ignore */
  }
  return false;
})();
applyTheme(prefersDark ? 'dark' : 'light');

/* ---------------- Render ---------------- */
let searchFocus = false;

function render() {
  const rawHash = location.hash.replace(/^#\/?/, '');
  if (!rawHash) {
    renderLobby();
    return;
  }
  const { v, role, device, extra } = currentRoute();
  const state = store.get(v);
  const ui = ensureUi(v);
  document.documentElement.style.setProperty('--accent', VERTICALS[v].accent);

  if (extra && ui._appliedExtra !== extra) {
    if (role === 'admin') {
      ui.admin.module = extra;
      ui.admin.query = '';
      ui.admin.filters = {};
      ui.admin.limit = 12;
    } else if (device === 'desktop') {
      ui.member.portal = extra;
    } else {
      ui.member.mobile = extra;
    }
    ui._appliedExtra = extra;
    saveUi();
  }
  if (!extra) ui._appliedExtra = null;

  if (role === 'admin') {
    stage.innerHTML = renderAdmin(v, state, ui.admin);
    note.innerHTML = `<b>${escHtml(VERTICALS[v].label)}</b> · Administrador · Panel Web · ${escHtml(state.company.name)} · ${state.people.length} personas · datos ficticios`;
  } else if (device === 'desktop') {
    stage.innerHTML = renderPortal(v, state, ui.member);
    note.innerHTML = `<b>${escHtml(VERTICALS[v].label)}</b> · ${escHtml(VERTICALS[v].member)} · Portal Web · ${escHtml(state.me.name)} · datos ficticios`;
  } else {
    stage.innerHTML = renderMobile(v, state, ui.member);
    note.innerHTML = `<b>${escHtml(VERTICALS[v].label)}</b> · ${escHtml(VERTICALS[v].member)} · App Mobile · ${escHtml(state.me.name)} · datos ficticios`;
  }

  document.querySelectorAll('#verticalPicker button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.vertical === v)));
  document.querySelectorAll('#rolePicker button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.role === role)));
  document.querySelectorAll('#devicePicker button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.device === device)));

  const activeLink = stage.querySelector('.admin__link.is-active');
  if (activeLink && window.innerWidth > 900) {
    requestAnimationFrame(() => activeLink.scrollIntoView({ block: 'nearest' }));
  }

  const memberLabel = document.getElementById('roleMemberBtn');
  if (memberLabel) memberLabel.textContent = VERTICALS[v].member;
  if (mobileSummary) {
    mobileSummary.textContent = `${VERTICALS[v].label} · ${role === 'admin' ? 'Admin' : VERTICALS[v].member}${role === 'member' ? (device === 'mobile' ? ' · App' : ' · Web') : ''}`;
  }
  setConfigOpen(false);
  const demoCta = document.getElementById('demoCta');
  if (demoCta) {
    demoCta.href = `https://wa.me/5491140733436?text=${encodeURIComponent(`Hola, quiero una demo personalizada de ClassClick ${VERTICALS[v].label}.`)}`;
  }
  const demoCtaMobile = document.getElementById('demoCtaMobile');
  if (demoCtaMobile) {
    demoCtaMobile.href = `https://wa.me/5491140733436?text=${encodeURIComponent(`Hola, quiero una demo personalizada de ClassClick ${VERTICALS[v].label}.`)}`;
  }
  deviceControl.style.display = role === 'admin' ? 'none' : '';
  deviceControl.setAttribute('aria-hidden', String(role === 'admin'));
  fullscreenBtn.hidden = role === 'admin' || device === 'mobile';

  if (searchFocus) {
    const input = stage.querySelector('[data-act="admin-search"]');
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
    searchFocus = false;
  }
}

function escHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function refresh() {
  render();
}

/* ---------------- Events ---------------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  const { v, role, device } = currentRoute();
  const ui = ensureUi(v);

  // UI-level actions
  if (act === 'close-modal') {
    closeModal();
    return;
  }
  if (act === 'admin-nav') {
    ui.admin.module = el.dataset.module;
    ui.admin.query = '';
    ui.admin.filters = {};
    ui.admin.limit = 12;
    ui.admin.tab = 'evaluaciones';
    saveUi();
    render();
    return;
  }
  if (act === 'admin-more') {
    ui.admin.limit = (ui.admin.limit || 12) + 12;
    render();
    return;
  }
  if (act === 'admin-clear') {
    ui.admin.query = '';
    ui.admin.filters = {};
    render();
    return;
  }
  if (act === 'tab') {
    ui.admin.tab = el.dataset.tab;
    saveUi();
    render();
    return;
  }
  if (act === 'cal-prev' || act === 'cal-next' || act === 'cal-today') {
    const cal = ui.admin.cal || { y: 2026, m: 11, day: 9 };
    if (act === 'cal-today') {
      cal.y = 2026;
      cal.m = 11;
      cal.day = 8;
    } else {
      cal.m += act === 'cal-next' ? 1 : -1;
      if (cal.m > 11) {
        cal.m = 0;
        cal.y += 1;
      }
      if (cal.m < 0) {
        cal.m = 11;
        cal.y -= 1;
      }
    }
    ui.admin.cal = cal;
    saveUi();
    render();
    return;
  }
  if (act === 'cal-day') {
    const cal = ui.admin.cal || { y: 2026, m: 11 };
    cal.day = Number(el.dataset.day);
    ui.admin.cal = cal;
    saveUi();
    const state = store.get(v);
    const weekday = ((new Date(cal.y, cal.m, cal.day).getDay() + 6) % 7) + 1;
    const items = (state.schedule || []).filter((x) => Number(x.day) === weekday && x.status !== 'Inactivo');
    const list = items.length
      ? `<div class="feed">${items.map((x) => {
          const actObj = byId(state.activities || state.courses || state.commissions || [], x.activityId);
          const mod = byId(state.modalities || [], x.modalityId);
          return `<div class="feed__item"><span class="feed__dot"></span><div><b>${escHtml(actObj?.name || mod?.name || 'Clase')}</b><span>${escHtml(x.start)} – ${escHtml(x.end)} · ${escHtml(byId(state.staff, x.teacherId)?.name || 'Sin docente')}</span></div></div>`;
        }).join('')}</div>`
      : `<div class="empty"><b>Sin clases</b>No hay actividades programadas para este día.</div>`;
    openModal({
      title: `${cal.day} de ${['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][cal.m]}`,
      subtitle: 'Agenda del día',
      body: list,
      footer: `<button class="btn" type="button" data-act="close-modal">Cerrar</button>`,
    });
    render();
    return;
  }
  if (act === 'portal-nav') {
    ui.member.portal = el.dataset.screen;
    saveUi();
    render();
    return;
  }
  if (act === 'mobile-nav') {
    ui.member.mobilePrev = ui.member.mobile;
    ui.member.mobile = el.dataset.screen;
    saveUi();
    render();
    return;
  }
  if (act === 'mobile-back') {
    ui.member.mobile = ui.member.mobilePrev || 'inicio';
    saveUi();
    render();
    return;
  }
  if (act === 'mobile-day') {
    ui.member.mobileDay = Number(el.dataset.day);
    saveUi();
    render();
    return;
  }
  if (act === 'toggle-admin-nav') {
    document.getElementById('adminSide')?.classList.toggle('is-open');
    return;
  }
  if (act === 'report-select') {
    return;
  }

  // Record-level actions
  const adminActs = new Set(['toggle', 'approve', 'reject', 'approve-receipt', 'noop', 'document', 'edit-price', 'save-price']);
  if (adminActs.has(act)) {
    handleAdminAction(act, el, v, refresh);
    return;
  }
  if (runAction(act, el, v, refresh)) return;
  if (role === 'member' && runPortalAction(act, el, v, refresh)) return;
  if (role === 'member' && device === 'mobile' && runMobileAction(act, el, v, refresh)) return;
  if (role === 'member' && runMobileAction(act, el, v, refresh)) return;

  if (el.dataset.msg) toast(el.dataset.msg);
});

document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-act="admin-search"]');
  if (!el) return;
  const { v } = currentRoute();
  ensureUi(v).admin.query = el.value;
  searchFocus = true;
  render();
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const { v } = currentRoute();
  const ui = ensureUi(v);

  if (act === 'admin-filter') {
    ui.admin.filters = ui.admin.filters || {};
    if (el.value) ui.admin.filters[el.dataset.key] = el.value;
    else delete ui.admin.filters[el.dataset.key];
    ui.admin.limit = 12;
    render();
    return;
  }
  if (act === 'report-select') {
    ui.admin.report = el.value;
    render();
    return;
  }
  if (act === 'att-activity') {
    ui.admin.attActivity = el.value;
    saveUi();
    render();
    return;
  }
  if (act === 'att-date') {
    ui.admin.attDate = el.value;
    saveUi();
    render();
    return;
  }
  if (act === 'perm') {
    toast('Permiso actualizado en la matriz (demostración)');
    render();
    return;
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !document.querySelector('[data-modal-layer]')) {
    if (document.body.classList.contains('demo-immersive')) {
      setImmersive(false);
      return;
    }
    document.getElementById('adminSide')?.classList.remove('is-open');
    setConfigOpen(false);
  }
});

if (configBtn) {
  configBtn.addEventListener('click', () => setConfigOpen(!demoBar.classList.contains('is-config')));
}

document.addEventListener('click', (e) => {
  if (!demoBar?.classList.contains('is-config')) return;
  if (e.target.closest('#demoConfig') || e.target.closest('#mobileConfigBtn')) return;
  setConfigOpen(false);
});

if (immersiveBtn) {
  immersiveBtn.addEventListener('click', () => setImmersive(!demoShell.classList.contains('is-immersive')));
}
if (exitImmersive) {
  exitImmersive.addEventListener('click', () => setImmersive(false));
}

/* Shell controls */
document.getElementById('verticalPicker').addEventListener('click', (e) => {
  const b = e.target.closest('[data-vertical]');
  if (!b) return;
  setRoute({ v: b.dataset.vertical });
});
document.getElementById('rolePicker').addEventListener('click', (e) => {
  const b = e.target.closest('[data-role]');
  if (!b) return;
  setRoute({ role: b.dataset.role });
});
document.getElementById('devicePicker').addEventListener('click', (e) => {
  const b = e.target.closest('[data-device]');
  if (!b) return;
  setRoute({ device: b.dataset.device });
});
['verticalPicker', 'rolePicker', 'devicePicker'].forEach((id) => {
  const group = document.getElementById(id);
  if (!group) return;
  group.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const btns = [...group.querySelectorAll('button')];
    const index = btns.indexOf(document.activeElement);
    if (index < 0) return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    const next = btns[(index + dir + btns.length) % btns.length];
    next.focus();
    next.click();
  });
});

themeBtn.addEventListener('click', () => {
  toggleTheme();
  render();
});
fullscreenBtn.addEventListener('click', () => {
  const on = document.querySelector('.demo-stage').classList.toggle('is-fullscreen');
  fullscreenBtn.setAttribute('aria-pressed', String(on));
  document.body.style.overflow = on ? 'hidden' : '';
  if (!on) render();
});
document.getElementById('resetBtn').addEventListener('click', () => {
  const { v } = currentRoute();
  openModal({
    title: 'Reiniciar la demostración',
    subtitle: VERTICALS[v].label,
    body: `<p style="font-size:12px;color:var(--p-muted);line-height:1.6">Se restauran los datos ficticios de ${escHtml(VERTICALS[v].label)}: personas, cuotas, pagos, asistencias y reservas vuelven al estado inicial. Las otras verticales conservan sus cambios.</p>`,
    footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button><button class="btn btn--primary" type="button" data-act="confirm-reset">Reiniciar</button>`,
  });
  const root = document.getElementById('modalRoot');
  root.querySelector('[data-act="confirm-reset"]').addEventListener('click', () => {
    store.reset(v);
    uiState[v] = null;
    ensureUi(v);
    saveUi();
    closeModal();
    toast('Demo reiniciada con los datos iniciales');
    render();
  });
});

store.onChange = () => {};

window.addEventListener('hashchange', () => {
  render();
  document.body.scrollTop = 0;
});

render();

function renderLobby() {
  document.documentElement.style.setProperty('--accent', '#06b6d4');
  note.innerHTML = 'Elegí una vertical y una experiencia. Después podés cambiarlas desde esta barra.';
  if (mobileSummary) mobileSummary.textContent = 'Elegí una vertical';
  setConfigOpen(false);
  deviceControl.style.display = 'none';
  fullscreenBtn.hidden = true;
  const lobbyCta = document.getElementById('demoCta');
  if (lobbyCta) {
    lobbyCta.href = 'https://wa.me/5491140733436?text=Hola%2C%20quiero%20coordinar%20una%20demo%20personalizada%20de%20ClassClick';
  }
  const lobbyCtaMobile = document.getElementById('demoCtaMobile');
  if (lobbyCtaMobile) {
    lobbyCtaMobile.href = 'https://wa.me/5491140733436?text=Hola%2C%20quiero%20coordinar%20una%20demo%20personalizada%20de%20ClassClick';
  }
  document.querySelectorAll('#verticalPicker button').forEach((b) => b.setAttribute('aria-checked', 'false'));
  document.querySelectorAll('#rolePicker button').forEach((b) => b.setAttribute('aria-checked', 'false'));
  stage.innerHTML = `
    <div class="demo-lobby">
      <div class="demo-lobby__head">
        <span class="demo-lobby__tag"><i></i> Demo interactiva · datos ficticios</span>
        <h1>Elegí una vertical para recorrer ClassClick.</h1>
        <p>Entrás como administrador. Desde la barra superior cambiás al portal del alumno o socio, a la app móvil y a otra vertical, sin volver acá.</p>
      </div>
      <div class="demo-lobby__grid">
        ${[
          ['natatorios', 'Natatorios', 'Acuario Centro Acuático', 'Piletas, niveles, recuperaciones y natación libre', '#06b6d4'],
          ['deportiva', 'Deportiva', 'Club Atlético San Martín', 'Cursos, asistencias, cuotas e indumentaria', '#00a884'],
          ['educativa', 'Educativa', 'Instituto Educativo Belgrano', 'Comisiones, académico, pagos y certificados', '#0b7ff0'],
          ['fitness', 'Fitness', 'Estación Fitness Palermo', 'Membresías, horarios, cupos y accesos', '#7c3aed'],
        ].map(([v, label, company, desc, color]) => `
          <article class="demo-lobby__card" style="--vc:${color}">
            <div class="demo-lobby__top"><span class="demo-lobby__dot"></span><b>${label}</b></div>
            <h2>${company}</h2>
            <p>${desc}</p>
            <div class="demo-lobby__links">
              <a class="demo-lobby__primary" href="#/${v}/admin/desktop">Abrir administrador</a>
              <a href="#/${v}/member/desktop">Portal</a>
              <a href="#/${v}/member/mobile">App</a>
            </div>
          </article>`).join('')}
      </div>
      <p class="demo-lobby__note">El administrador es siempre Web. El portal del alumno o socio se puede ver en Web y en app móvil. Ninguna operación afecta datos reales.</p>
    </div>`;
}
