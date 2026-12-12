/* Core utilities, store and shared UI primitives for the ClassClick demo. */

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.2 2.9-5 6-5s5.4 1.8 6 5"/><path d="M16 5.5a3 3 0 0 1 0 5.6M18 20c-.2-2.2-.9-3.9-2-5"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 21c.7-3.6 3.4-5.6 7-5.6s6.3 2 7 5.6"/>',
  family: '<circle cx="8" cy="8" r="2.6"/><circle cx="17" cy="9.5" r="2.2"/><path d="M2.5 19c.5-2.8 2.6-4.3 5.5-4.3s5 1.5 5.5 4.3"/><path d="M14 19c.3-2 1.5-3.4 3-3.4s2.8 1.1 3.3 3.4"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.4"/><path d="M2.5 10h19"/><path d="M6 15h3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.4"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  check: '<path d="M4 12.5 9 18 20 6.5"/>',
  lock: '<rect x="4" y="10.5" width="16" height="10.5" rx="2.2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 19a2 2 0 0 0 4 0"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 7.5 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3 15H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 8.4l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 10 4.6V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.5 1.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.4 2.5H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.2z"/>',
  waves: '<path d="M2 8c2.5-3 5-3 7.5 0S15 11 17.5 8 22 5.5 22 5.5"/><path d="M2 13c2.5-3 5-3 7.5 0s5.5 3 8 0 4.5-2.5 4.5-2.5"/><path d="M2 18c2.5-3 5-3 7.5 0s5.5 3 8 0 4.5-2.5 4.5-2.5"/>',
  dumbbell: '<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>',
  grad: '<path d="M2.5 8.5 12 4l9.5 4.5L12 13z"/><path d="M6 10.6V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.4"/>',
  shirt: '<path d="M8 3 3.5 6l2 4L7 9v12h10V9l1.5 1 2-4L16 3l-2 2h-4z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1"/>',
  dots: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
  money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 12h.01M18 12h.01"/>',
  receipt: '<path d="M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  shield: '<path d="M12 3l8 3.5V12c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6.5z"/><path d="m9 12 2 2 4-4"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8 2 2-2 2 2 2-3 3-2-2-2 2"/>',
  alert: '<path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 8h.01"/>',
  sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  refresh: '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/>',
  logout: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  mail: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone: '<path d="M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4 5.2 2 2 0 0 1 6 3z"/>',
  map: '<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  book: '<path d="M4 4h7a3 3 0 0 1 3 3v13a2.5 2.5 0 0 0-2.5-2.5H4z"/><path d="M20 4h-4a3 3 0 0 0-3 3v13a2.5 2.5 0 0 1 2.5-2.5H20z"/>',
  award: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4"/><path d="M12 13v5M8 21h8M9 21c0-2 1.3-3 3-3s3 1 3 3"/>',
  swim: '<circle cx="17" cy="6" r="2"/><path d="M2 13c3-2 5-1 7 1s4 2 6 0 5-2 7 0"/><path d="M2 18c3-2 5-1 7 1s4 2 6 0 5-2 7 0"/><path d="m8 11 6-4"/>',
  flame: '<path d="M12 22c4 0 6-2.5 6-6 0-4-4-6-4-10-3 2-4 4.5-4 7-1-.5-2-1.5-2-3-2 2-4 4-4 6.5C4 19.5 7 22 12 22z"/>',
};

export function ico(name, cls = '') {
  const body = ICONS[name] || ICONS.info;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${body}</svg>`;
}

export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const money = (n) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(Number(n) || 0);

export const num = (n) => new Intl.NumberFormat('es-AR').format(Number(n) || 0);

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DOW = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

export const monthName = (m) => MONTHS[m];
export const monthShort = (m) => MONTHS_SHORT[m];
export const dowName = (d) => DOW[d];
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const fmtDate = (s) => {
  if (!s) return '—';
  const d = parseISO(s.slice(0, 10));
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
};
export const fmtDateTime = (s) => {
  if (!s) return '—';
  const d = new Date(s);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
export const addDays = (d, n) => {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
};
export const todayISO = () => iso(new Date());
export const initials = (name) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- Store ---------------- */
function sessionKey() {
  try {
    let sid = sessionStorage.getItem('ccdemo.sid');
    if (!sid) {
      sid = Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem('ccdemo.sid', sid);
    }
    return `ccdemo.state.${sid}`;
  } catch {
    return 'ccdemo.state.fallback';
  }
}

export const store = {
  key: sessionKey(),
  data: null,
  seeds: null,
  onChange: () => {},
  init(seeds) {
    this.seeds = seeds;
    try {
      const raw = localStorage.getItem(this.key);
      this.data = raw ? JSON.parse(raw) : {};
    } catch {
      this.data = {};
    }
  },
  get(vertical) {
    if (!this.data[vertical]) {
      this.data[vertical] = this.seeds[vertical]();
    }
    return this.data[vertical];
  },
  save() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.data));
    } catch {
      /* storage full or blocked: keep in memory */
    }
  },
  mutate(vertical, fn) {
    const state = this.get(vertical);
    const result = fn(state);
    this.save();
    this.onChange(vertical);
    return result;
  },
  reset(vertical) {
    if (vertical) {
      this.data[vertical] = this.seeds[vertical]();
    } else {
      this.data = {};
    }
    this.save();
    this.onChange(vertical);
  },
  hasSession() {
    return Object.keys(this.data || {}).length > 0;
  },
};

/* ---------------- UI primitives ---------------- */
export function toast(message, kind = 'ok') {
  const root = document.getElementById('toasts');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast${kind === 'warn' ? ' toast--warn' : kind === 'error' ? ' toast--error' : ''}`;
  el.innerHTML = `<i></i><span>${esc(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity .2s';
    setTimeout(() => el.remove(), 220);
  }, 3200);
}

let modalReturnFocus = null;

export function openModal({ title, subtitle, body, footer, wide = false, onMount }) {
  const root = document.getElementById('modalRoot');
  if (!root) return;
  modalReturnFocus = document.activeElement;
  root.innerHTML = `
    <div class="modal-layer" data-modal-layer>
      <div class="modal${wide ? ' modal--wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal__head">
          <div>
            <h2 id="modalTitle">${esc(title)}</h2>
            ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
          </div>
          <button class="modal__close" type="button" data-act="close-modal" aria-label="Cerrar">${ico('x')}</button>
        </div>
        <div class="modal__body">${body}</div>
        ${footer ? `<div class="modal__foot">${footer}</div>` : ''}
      </div>
    </div>`;
  const layer = root.querySelector('[data-modal-layer]');
  const dialog = root.querySelector('.modal');
  layer.addEventListener('click', (e) => {
    if (e.target === layer) closeModal();
  });
  const focusables = dialog.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  if (focusables[0]) focusables[0].focus();
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closeModal();
    }
    if (e.key === 'Tab') {
      const list = [...dialog.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
        (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
      );
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  if (onMount) onMount(dialog);
}

export function closeModal() {
  const root = document.getElementById('modalRoot');
  if (root) root.innerHTML = '';
  if (modalReturnFocus && modalReturnFocus.focus) modalReturnFocus.focus();
  modalReturnFocus = null;
}

/* ---------------- Charts ---------------- */
export function donut(segments, centerValue, centerLabel, size = 118) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const r = 46;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const rings = segments
    .map((s) => {
      const len = (s.value / total) * c;
      const dash = `${len} ${c - len}`;
      const ring = `<circle cx="59" cy="59" r="${r}" fill="none" stroke="${s.color}" stroke-width="13" stroke-dasharray="${dash}" stroke-dashoffset="${-offset}" />`;
      offset += len;
      return ring;
    })
    .join('');
  return `<div class="donut" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 118 118">${rings}</svg>
    <div class="donut__center"><b style="font-size:${String(centerValue).length > 10 ? 11 : String(centerValue).length > 7 ? 13 : 19}px">${esc(centerValue)}</b><span>${esc(centerLabel)}</span></div>
  </div>`;
}

export function bars(data, suffix = '') {
  const max = Math.max(...data.map((d) => d.value), 1);
  return `<div class="bars">${data
    .map(
      (d) =>
        `<div data-tip="${esc(d.label)}: ${num(d.value)}${suffix}"><i style="height:${Math.max(4, (d.value / max) * 86)}%"></i><span>${esc(d.label)}</span></div>`,
    )
    .join('')}</div>`;
}

export function monthGrid(year, month, eventsByDay, selectedDay) {
  const first = new Date(year, month, 1);
  const startDow = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();
  const cells = [];
  for (let i = startDow - 1; i >= 0; i--) cells.push({ day: prevDays - i, out: true });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, out: false });
  while (cells.length % 7 !== 0) cells.push({ day: cells.length - startDow - daysInMonth + 1, out: true });
  const today = new Date();
  const isCurrent = today.getFullYear() === year && today.getMonth() === month;
  const dows = DOW.map((d) => `<div class="cal__dow">${d}</div>`).join('');
  const dayCells = cells
    .map((cell) => {
      if (cell.out) return `<div class="cal__day is-out"><span class="cal__num">${cell.day}</span></div>`;
      const evs = eventsByDay[cell.day] || [];
      const isToday = isCurrent && today.getDate() === cell.day;
      const isSel = selectedDay === cell.day;
      return `<button type="button" class="cal__day${isToday ? ' is-today' : ''}${isSel ? ' is-selected' : ''}" data-act="cal-day" data-day="${cell.day}" aria-label="${cell.day} de ${MONTHS[month]}">
        <span class="cal__num">${cell.day}</span>
        ${evs.slice(0, 3).map((e) => `<span class="cal__ev ${e.tone || ''}" title="${esc(e.label)}">${esc(e.label)}</span>`).join('')}
        ${evs.length > 3 ? `<span class="cal__ev cal__ev--amber" style="background:transparent">+${evs.length - 3} más</span>` : ''}
      </button>`;
    })
    .join('');
  return `<div class="cal__grid">${dows}${dayCells}</div>`;
}

export function statusBadge(status) {
  const map = {
    Activo: 'ok',
    Activa: 'ok',
    Activas: 'ok',
    Pagado: 'ok',
    Aprobada: 'ok',
    Aprobado: 'ok',
    Presente: 'ok',
    Habilitado: 'ok',
    Vigente: 'ok',
    Finalizada: 'ok',
    Confirmada: 'ok',
    Resuelto: 'ok',
    Pendiente: 'warn',
    Pendientes: 'warn',
    Parcial: 'warn',
    Vencida: 'alert',
    Vencido: 'alert',
    Deudor: 'alert',
    Ausente: 'alert',
    Rechazada: 'alert',
    Rechazado: 'alert',
    Cancelada: 'alert',
    Inactivo: 'alert',
    Inactiva: 'alert',
    Suspendida: 'warn',
    En_revision: 'info',
    'En revisión': 'info',
    Programada: 'info',
    Nueva: 'info',
    En_curso: 'info',
    'En curso': 'info',
  };
  const tone = map[status] || 'info';
  const label = String(status || '').replace(/_/g, ' ');
  return `<span class="badge badge--${tone}">${esc(label)}</span>`;
}

export function downloadCSV(filename, rows) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function byId(list, id) {
  return list.find((item) => item.id === id);
}

export function sum(list, fn) {
  return list.reduce((acc, item) => acc + (Number(fn(item)) || 0), 0);
}
