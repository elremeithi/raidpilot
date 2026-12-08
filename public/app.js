'use strict';
/* RaidPilot web client: plain JS, no build step. */

// ---------------------------------------------------------------- utilities
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = encodeURIComponent;
function bytes(n, dp = 1) {
  n = Number(n);
  if (!Number.isFinite(n)) return '–';
  const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let i = 0;
  while (Math.abs(n) >= 1000 && i < u.length - 1) { n /= 1000; i++; }
  return `${n.toFixed(i === 0 ? 0 : dp)} ${u[i]}`;
}
const rate = (n) => (Number.isFinite(Number(n)) ? bytes(n) + '/s' : '–');
function dur(sec) {
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m ${sec % 60}s`;
}
function uptimeSecs(v) {
  if (v == null) return null;
  if (/^\d+(\.\d+)?$/.test(String(v))) return Number(v);
  const t = Date.parse(v);
  return Number.isFinite(t) ? (Date.now() - t) / 1000 : null;
}
const pct = (n) => (Number.isFinite(Number(n)) ? `${Math.round(Number(n))}%` : '–');
const lvl = (p) => (p >= 90 ? 'bad' : p >= 75 ? 'warn' : 'ok');
const cname = (c) => (c.names?.[0] || c.id).replace(/^\//, '');
const when = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? new Date(t).toLocaleString() : (iso || '–'); };
const ago = (iso) => { const t = Date.parse(iso); if (!Number.isFinite(t)) return ''; const s = (Date.now() - t) / 1000; return s < 90 ? 'just now' : dur(s) + ' ago'; };

const I = {
  dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  docker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>',
  vm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
  disk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
  bell: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  restart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  logs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
  web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  update: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>',
  power: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3v9"/><path d="M6.3 7.3a8 8 0 1 0 11.4 0"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 6 6 6-6 6"/></svg>',
};

// ---------------------------------------------------------------- state
const S = {
  session: null, servers: [], sid: localStorage.getItem('rp.sid') || null,
  route: ['dashboard'], data: {}, errors: {}, timer: null,
  dfilter: 'all', dsearch: '', selectMode: false, selected: new Set(), statsOn: false, stats: {},
  nType: 'UNREAD', activeJobs: new Set(JSON.parse(sessionStorage.getItem('rp.jobs') || '[]')),
};

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method, credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'raidpilot' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try { data = await res.json(); } catch (_) {}
  if (res.status === 401 && data?.error === 'Not logged in') { S.session = { authed: false }; renderAuth(); throw new Error('Not logged in'); }
  if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
  return data;
}
const sapi = (p, o) => api(`/api/s/${enc(S.sid)}${p}`, o);

function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = kind;
  el.textContent = msg;
  $('#toast').appendChild(el);
  setTimeout(() => el.remove(), kind === 'bad' ? 6000 : 3000);
}

// ---------------------------------------------------------------- sheets
function openSheet(html, { wide = false, onClose } = {}) {
  const root = $('#sheet-root');
  const bd = document.createElement('div');
  bd.className = 'backdrop';
  bd.innerHTML = `<div class="sheet ${wide ? 'wide' : ''}" role="dialog"><div class="grab"></div>${html}</div>`;
  bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
  root.appendChild(bd);
  function close() { bd.remove(); onClose && onClose(); }
  bd.close = close;
  bd.sheet = bd.firstChild;
  return bd;
}
function closeTopSheet() { const s = $('#sheet-root').lastElementChild; s && s.close(); }
function confirmSheet({ title, text = '', ok = 'Confirm', danger = false, input = null, check = null }) {
  return new Promise((resolve) => {
    let done = false;
    const s = openSheet(`
      <h2>${esc(title)}</h2>
      ${text ? `<p class="muted">${text}</p>` : ''}
      ${input ? `<label class="field"><span>${esc(input.label)}</span><input id="cf-in" type="${input.type || 'text'}" placeholder="${esc(input.placeholder || '')}"></label>` : ''}
      ${check ? `<label class="row" style="margin:6px 0 14px"><input id="cf-ck" type="checkbox"> <span>${esc(check)}</span></label>` : ''}
      <div class="btns" style="margin-top:14px"><button class="btn grow" data-x="no">Cancel</button><button class="btn grow ${danger ? 'danger solid' : 'primary'}" data-x="yes">${esc(ok)}</button></div>`,
    { onClose: () => { if (!done) resolve(false); } });
    s.sheet.addEventListener('click', (e) => {
      const x = e.target.closest('[data-x]')?.dataset.x;
      if (!x) return;
      done = true;
      const val = x === 'yes' ? { value: $('#cf-in', s)?.value ?? '', checked: !!$('#cf-ck', s)?.checked } : false;
      s.close();
      resolve(val);
    });
  });
}

// ---------------------------------------------------------------- auth screens
async function boot() {
  try { S.session = await api('/api/session'); } catch (e) { $('#app').innerHTML = `<div class="auth"><div class="err-box">${esc(e.message)}</div></div>`; return; }
  if (!S.session.authed) return renderAuth();
  await loadServers();
  start();
}
function renderAuth() {
  stopTimer();
  const setup = S.session?.setup;
  $('#app').innerHTML = `
    <div class="auth">
      <div class="logo"><img src="/icon.svg" alt=""><div><h1>RaidPilot</h1><div class="muted">Unraid, in your pocket</div></div></div>
      <form class="card" id="auth-form">
        <p style="margin-top:0">${setup ? 'Create the password that protects this RaidPilot instance.' : 'Sign in to continue.'}</p>
        <label class="field"><span>Password</span><input type="password" name="password" autocomplete="${setup ? 'new-password' : 'current-password'}" required minlength="${setup ? 8 : 1}" autofocus></label>
        ${setup ? '<label class="field"><span>Repeat password</span><input type="password" name="password2" autocomplete="new-password" required></label>' : ''}
        <div id="auth-err"></div>
        <button class="btn primary block">${setup ? 'Create password' : 'Sign in'}</button>
      </form>
    </div>`;
  $('#auth-form').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (setup && f.get('password') !== f.get('password2')) { $('#auth-err').innerHTML = '<div class="err-box">Passwords do not match</div>'; return; }
    try {
      await api(setup ? '/api/setup' : '/api/login', { method: 'POST', body: { password: f.get('password') } });
      S.session = { authed: true };
      await loadServers();
      start();
    } catch (err) { $('#auth-err').innerHTML = `<div class="err-box">${esc(err.message)}</div>`; }
  };
}

async function loadServers() {
  S.servers = await api('/api/servers');
  if (!S.servers.some((s) => s.id === S.sid)) S.sid = S.servers[0]?.id || null;
  if (S.sid) localStorage.setItem('rp.sid', S.sid);
}

// ---------------------------------------------------------------- shell & routing
const TABS = [['dashboard', 'Dashboard', I.dash], ['docker', 'Docker', I.docker], ['vms', 'VMs', I.vm], ['storage', 'Storage', I.disk], ['more', 'More', I.more]];

function start() {
  window.onhashchange = () => route();
  route();
  resumeJobs();
}
function route() {
  const parts = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('/').map(decodeURIComponent);
  S.route = parts;
  [...$('#sheet-root').children].forEach((s) => s.close());
  if (!S.sid) S.route = ['more', 'servers'];
  renderShell();
  showView();
}
const go = (hash) => { if (location.hash === '#/' + hash) route(); else location.hash = '#/' + hash; };

function renderShell() {
  const srv = S.servers.find((s) => s.id === S.sid);
  const unread = S.data.overview?.NotifyCounts?.notifications?.overview?.unread?.total || 0;
  const ups = S.data.overview?.Counts?.docker?.containers?.filter((c) => c.isUpdateAvailable).length || 0;
  $('#app').innerHTML = `
    <header class="top">
      <div class="server-pick" data-act="pick-server" title="Switch server">
        <span class="dot ${S.errors.conn ? 'bad' : S.data.overview ? 'ok' : ''}" id="conn-dot"></span>
        <b class="ellipsis">${esc(srv?.name || 'No server')}</b>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
      </div>
      <div class="grow"></div>
      <span id="jobs-ind"></span>
      <button class="icon-btn" data-act="nav" data-to="more/notifications" title="Notifications">${I.bell}${unread ? `<span class="badge-count">${unread}</span>` : ''}</button>
    </header>
    <main id="main"></main>
    <nav class="tabs">${TABS.map(([id, label, icon]) => `<button class="${S.route[0] === id ? 'active' : ''}" data-act="nav" data-to="${id}">${icon}<span>${label}</span>${id === 'docker' && ups ? `<span class="badge-count">${ups}</span>` : ''}</button>`).join('')}</nav>`;
  paintJobsIndicator();
}

function stopTimer() { clearInterval(S.timer); S.timer = null; }

function showView() {
  stopTimer();
  S.selectMode = false; S.selected.clear();
  const v = VIEWS[S.route[0] === 'more' && S.route[1] ? 'more/' + S.route[1] : S.route[0]] || VIEWS.dashboard;
  $('#main').innerHTML = v.shell ? v.shell() : '<div id="v"></div>';
  v.mount && v.mount();
  const refresh = async (first) => {
    if (!S.sid && v.needsServer !== false) return;
    try {
      if (v.load) await v.load(first);
      S.errors.view = null;
    } catch (e) {
      S.errors.view = e.message;
      if (e.message === 'Not logged in') return stopTimer();
    }
    if (VIEWS_ACTIVE() === v) v.paint();
  };
  const VIEWS_ACTIVE = () => VIEWS[S.route[0] === 'more' && S.route[1] ? 'more/' + S.route[1] : S.route[0]] || VIEWS.dashboard;
  if (v.load && S.sid) $('#v').innerHTML = $('#v').innerHTML || '<div class="empty"><span class="spin"></span></div>';
  refresh(true);
  if (v.every) S.timer = setInterval(() => { if (!document.hidden) refresh(false); }, v.every);
}
const errBox = () => (S.errors.view ? `<div class="err-box"><b>Could not reach the server.</b><br>${esc(S.errors.view)}</div>` : '');

// ---------------------------------------------------------------- dashboard
const VIEWS = {};
VIEWS.dashboard = {
  every: 5000,
  async load() {
    try {
      S.data.overview = await sapi('/overview');
      S.errors.conn = null;
    } catch (e) { S.errors.conn = e.message; throw e; }
    const dot = $('#conn-dot'); if (dot) dot.className = 'dot ok';
    // keep header badges fresh
    const unread = S.data.overview.NotifyCounts?.notifications?.overview?.unread?.total || 0;
    const bell = $('[data-to="more/notifications"]');
    if (bell) bell.innerHTML = I.bell + (unread ? `<span class="badge-count">${unread}</span>` : '');
  },
  paint() {
    const o = S.data.overview;
    if (!o) { $('#v').innerHTML = errBox() || '<div class="empty"><span class="spin"></span></div>'; return; }
    const info = o.Info?.info, m = o.Metrics?.metrics, arr = o.ArraySummary?.array;
    const conts = o.Counts?.docker?.containers || [];
    const doms = o.VmCounts?.vms?.domains || [];
    const unread = o.NotifyCounts?.notifications?.overview?.unread;
    const cpu = m?.cpu?.percentTotal, mem = m?.memory;
    const capK = arr?.capacity?.kilobytes;
    const capUsed = Number(capK?.used) * 1024, capTotal = Number(capK?.total) * 1024;
    const capPct = capTotal ? (100 * capUsed) / capTotal : null;
    const pc = arr?.parityCheckStatus;
    const temps = o.Temps?.metrics?.temperature?.sensors || [];
    const ups = o.Ups?.upsDevices || [];
    const nets = (m?.network || []).filter((n) => n.operstate !== 'down' && !/^(lo|veth|docker|virbr|vnet|shim)/.test(n.name));
    const sectionErrs = Object.entries(o.errors || {}).filter(([k]) => !['Ups', 'Temps'].includes(k));
    $('#v').innerHTML = `${errBox()}
      <div class="grid">
        <div class="card">
          <h3>Server <span class="pill ${arr?.state === 'STARTED' ? 'ok' : 'warn'}">${esc(arr?.state || '–')}</span></h3>
          <div class="stat">${esc(info?.os?.hostname || '–')}</div>
          <dl class="kv" style="margin-top:8px">
            <dt>Unraid</dt><dd>${esc(info?.versions?.core?.unraid || '–')}</dd>
            <dt>API</dt><dd>${esc(info?.versions?.core?.api || '–')}</dd>
            <dt>Uptime</dt><dd>${info?.os?.uptime ? dur(uptimeSecs(info.os.uptime)) : '–'}</dd>
            <dt>CPU</dt><dd class="ellipsis">${esc(info?.cpu?.brand || '–')}${info?.cpu?.threads ? ` · ${info.cpu.cores}C/${info.cpu.threads}T` : ''}</dd>
            ${info?.system?.model ? `<dt>Board</dt><dd class="ellipsis">${esc([info.system.manufacturer, info.system.model].filter(Boolean).join(' '))}</dd>` : ''}
          </dl>
        </div>
        <div class="card">
          <h3>CPU <span>${pct(cpu)}</span></h3>
          <div class="bar ${lvl(cpu)}"><i style="width:${cpu || 0}%"></i></div>
          <div class="cores">${(m?.cpu?.cpus || []).map((c) => `<i title="${pct(c.percentTotal)}"><b style="height:${c.percentTotal}%"></b></i>`).join('')}</div>
        </div>
        <div class="card">
          <h3>Memory <span>${pct(mem?.percentTotal)}</span></h3>
          <div class="bar ${lvl(mem?.percentTotal)}"><i style="width:${mem?.percentTotal || 0}%"></i></div>
          <dl class="kv" style="margin-top:10px"><dt>Used</dt><dd>${bytes(mem?.used)} of ${bytes(mem?.total)}</dd><dt>Available</dt><dd>${bytes(mem?.available)}</dd>
          ${Number(mem?.swapTotal) ? `<dt>Swap</dt><dd>${bytes(mem.swapUsed)} / ${bytes(mem.swapTotal)}</dd>` : ''}</dl>
        </div>
        <div class="card" data-act="nav" data-to="storage" style="cursor:pointer">
          <h3>Array <span>${capPct != null ? pct(capPct) : ''}</span></h3>
          <div class="bar ${lvl(capPct)}"><i style="width:${capPct || 0}%"></i></div>
          <dl class="kv" style="margin-top:10px"><dt>Used</dt><dd>${bytes(capUsed)} of ${bytes(capTotal)}</dd><dt>Free</dt><dd>${bytes(Number(capK?.free) * 1024)}</dd>
          <dt>Parity</dt><dd>${parityLabel(pc)}</dd></dl>
          ${pc?.running ? `<div class="bar info" style="margin-top:8px"><i style="width:${pc.progress || 0}%"></i></div>` : ''}
        </div>
      </div>
      <div class="section-title">At a glance</div>
      <div class="tiles">
        <div class="tile" data-act="nav" data-to="docker"><div class="muted small">Containers</div><div class="n">${conts.filter((c) => c.state === 'RUNNING').length}<span class="muted" style="font-size:15px"> / ${conts.length}</span></div><div class="small">${conts.filter((c) => c.isUpdateAvailable).length ? `<span class="pill accent">${conts.filter((c) => c.isUpdateAvailable).length} updates</span>` : '<span class="muted">running</span>'}</div></div>
        <div class="tile" data-act="nav" data-to="vms"><div class="muted small">VMs</div><div class="n">${doms.filter((d) => d.state === 'RUNNING').length}<span class="muted" style="font-size:15px"> / ${doms.length}</span></div><div class="small muted">running</div></div>
        <div class="tile" data-act="nav" data-to="more/notifications"><div class="muted small">Notifications</div><div class="n">${unread?.total ?? '–'}</div><div class="small">${unread?.alert ? `<span class="pill bad">${unread.alert} alert</span> ` : ''}${unread?.warning ? `<span class="pill warn">${unread.warning} warn</span>` : unread?.alert ? '' : '<span class="muted">unread</span>'}</div></div>
        ${nets.slice(0, 2).map((n) => `<div class="tile"><div class="muted small">${esc(n.name)}</div><div style="font-weight:650;margin-top:4px">↓ ${rate(n.rxSec)}</div><div style="font-weight:650">↑ ${rate(n.txSec)}</div></div>`).join('')}
      </div>
      ${temps.length || ups.length ? '<div class="section-title">Sensors</div><div class="grid">' : ''}
      ${temps.length ? `<div class="card"><h3>Temperatures</h3><dl class="kv">${temps.map((t) => `<dt class="ellipsis">${esc(t.name)}</dt><dd class="disk-temp ${tempCls(t.current?.value, t.warning, t.critical)}">${Math.round(t.current?.value)}°C</dd>`).join('')}</dl></div>` : ''}
      ${ups.map((u) => `<div class="card"><h3>UPS <span class="pill ${/online/i.test(u.status) ? 'ok' : 'warn'}">${esc(u.status)}</span></h3><div class="row between"><div><div class="stat">${u.battery?.chargeLevel ?? '–'}%</div><div class="muted small">${esc(u.name)} · ${esc(u.model)}</div></div><div style="text-align:right"><div>${u.power?.loadPercentage ?? '–'}% load</div><div class="muted small">${u.power?.currentPower ? Math.round(u.power.currentPower) + ' W · ' : ''}${dur(u.battery?.estimatedRuntime)} runtime</div></div></div></div>`).join('')}
      ${temps.length || ups.length ? '</div>' : ''}
      ${sectionErrs.length ? `<p class="small muted" style="margin-top:16px">Some sections could not load (${sectionErrs.map(([k]) => esc(k)).join(', ')}). The API key may be missing a permission.</p>` : ''}`;
  },
};
function parityLabel(pc) {
  if (!pc) return '–';
  if (pc.running) return `${pc.paused ? 'Paused' : pc.correcting ? 'Correcting' : 'Checking'} ${pc.progress ?? 0}%${pc.speed ? ' · ' + esc(pc.speed) : ''}`;
  const s = { COMPLETED: 'OK', NEVER_RUN: 'Never run', CANCELLED: 'Cancelled', FAILED: 'Failed' }[pc.status] || pc.status;
  return `${s}${pc.date ? ' · ' + ago(pc.date) : ''}${pc.errors ? ` · <span style="color:var(--bad)">${pc.errors} errors</span>` : ''}`;
}
function tempCls(v, warn = 45, crit = 55) { return v == null ? '' : v >= (crit || 55) ? 'hot' : v >= (warn || 45) ? 'warm' : ''; }

// ---------------------------------------------------------------- docker
VIEWS.docker = {
  every: 15000,
  shell: () => `
    <div class="toolbar">
      <input class="search" id="dsearch" placeholder="Search containers" value="${esc(S.dsearch)}">
      <button class="btn" data-act="docker-check" title="Ask Unraid to check registries for new images">Check for updates</button>
      <button class="btn primary" id="upd-all" data-act="docker-update-all">Update all</button>
      <button class="btn" data-act="docker-menu" title="Advanced">Advanced</button>
    </div>
    <div class="chips" id="dchips"></div>
    <div id="v" style="margin-top:12px"></div><div id="selbar"></div>`,
  mount() {
    $('#dsearch').oninput = (e) => { S.dsearch = e.target.value; VIEWS.docker.paint(); };
  },
  async load() {
    S.data.containers = await sapi('/docker');
    const n = S.data.containers.filter((c) => c.isUpdateAvailable).length;
    const tab = $('nav.tabs [data-to=docker]');
    if (tab) { tab.querySelector('.badge-count')?.remove(); if (n) tab.insertAdjacentHTML('beforeend', `<span class="badge-count">${n}</span>`); }
    if (S.statsOn) loadStats();
  },
  paint() {
    const list = S.data.containers || [];
    const n = { all: list.length, running: list.filter((c) => c.state === 'RUNNING').length, stopped: list.filter((c) => c.state !== 'RUNNING').length, updates: list.filter((c) => c.isUpdateAvailable).length };
    $('#dchips').innerHTML = [['all', 'All'], ['running', 'Running'], ['stopped', 'Stopped'], ['updates', 'Updates']].map(([k, l]) => `<button class="chip ${S.dfilter === k ? 'active' : ''}" data-act="dfilter" data-f="${k}">${l} ${n[k]}</button>`).join('') +
      `<button class="chip ${S.statsOn ? 'active' : ''}" data-act="toggle-stats">Live stats</button>`;
    const ua = $('#upd-all');
    ua.textContent = n.updates ? `Update all (${n.updates})` : 'Update all';
    ua.disabled = !n.updates;
    const q = S.dsearch.toLowerCase();
    const shown = list.filter((c) => (S.dfilter === 'running' ? c.state === 'RUNNING' : S.dfilter === 'stopped' ? c.state !== 'RUNNING' : S.dfilter === 'updates' ? c.isUpdateAvailable : true))
      .filter((c) => !q || cname(c).toLowerCase().includes(q) || c.image.toLowerCase().includes(q));
    $('#v').innerHTML = errBox() + (!S.data.containers ? '' : shown.length ? `<div class="list">${shown.map(containerRow).join('')}</div>` : '<div class="empty">No containers match.</div>');
    paintSelectBar();
  },
};
function stateCls(s) { return { RUNNING: 'ok', PAUSED: 'warn', EXITED: 'bad' }[s] || ''; }
function containerIcon(c) {
  const letter = esc(cname(c)[0]?.toUpperCase() || '?');
  return c.iconUrl ? `${letter}<img src="${esc(c.iconUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : letter;
}
function containerRow(c) {
  const n = cname(c);
  const st = S.statsOn && S.stats[c.id];
  const sel = S.selected.has(n);
  return `<div class="item ${sel ? 'selected' : ''}" data-act="${S.selectMode ? 'dsel' : 'container'}" data-name="${esc(n)}">
    ${S.selectMode ? `<span class="check">${sel ? '✓' : ''}</span>` : ''}
    <div class="ico">${containerIcon(c)}</div>
    <div class="grow">
      <div class="row"><span class="title ellipsis">${esc(n)}</span>${c.isUpdateAvailable ? '<span class="pill accent">update</span>' : ''}${c.isRebuildReady ? '<span class="pill info">rebuild</span>' : ''}</div>
      <div class="muted small ellipsis">${st ? `CPU ${st.cpuPercent.toFixed(1)}% · RAM ${esc(st.memUsage.split('/')[0].trim())} · Net ${esc(st.netIO)}` : esc(c.image)}</div>
    </div>
    <span class="pill ${stateCls(c.state)}">${esc(c.state?.toLowerCase())}</span>
  </div>`;
}
function paintSelectBar() {
  const el = $('#selbar');
  if (!el) return;
  el.innerHTML = S.selectMode ? `<div class="select-bar"><div class="grow"><b>${S.selected.size} selected</b><br><a href="#" class="small" data-act="dsel-all">Select all</a></div>
    <button class="btn sm primary" data-act="dsel-force" ${S.selected.size ? '' : 'disabled'}>${I.bolt.replace('<svg', '<svg width="14" height="14"')} Force update</button>
    <button class="btn sm" data-act="dsel-cancel">Cancel</button></div>` : '';
}
async function loadStats() {
  try {
    S.stats = await sapi('/docker/stats');
    if (S.route[0] === 'docker') VIEWS.docker.paint();
  } catch (e) { toast(e.message, 'bad'); S.statsOn = false; }
}

function containerSheet(name) {
  const c = (S.data.containers || []).find((x) => cname(x) === name);
  if (!c) return;
  const running = c.state === 'RUNNING', paused = c.state === 'PAUSED';
  const ports = (c.ports || []).filter((p) => p.publicPort).map((p) => `${p.publicPort}→${p.privatePort}/${String(p.type).toLowerCase()}`).join(', ');
  const web = c.webUiUrl && /^https?:\/\//.test(c.webUiUrl) ? c.webUiUrl : null;
  openSheet(`
    <div class="row" style="gap:14px">
      <div class="item" style="padding:0;border:0;cursor:default;background:none"><div class="ico" style="width:52px;height:52px">${containerIcon(c)}</div></div>
      <div class="grow"><h2 class="ellipsis">${esc(name)}</h2><div class="muted small ellipsis mono">${esc(c.image)}</div></div>
      <span class="pill ${stateCls(c.state)}">${esc(c.state?.toLowerCase())}</span>
    </div>
    <div class="muted small" style="margin-top:6px">${esc(c.status)}</div>
    ${c.isUpdateAvailable ? `<button class="btn primary block" style="margin-top:14px" data-act="c-update" data-name="${esc(name)}">${I.update.replace('<svg', '<svg width="18" height="18"')} Update now</button>` : ''}
    <div class="action-grid">
      ${running || paused ? `<button class="btn" data-act="c-do" data-op="stop" data-id="${esc(c.id)}">${I.stop}Stop</button>` : `<button class="btn" data-act="c-do" data-op="start" data-id="${esc(c.id)}">${I.play}Start</button>`}
      <button class="btn" data-act="c-do" data-op="restart" data-id="${esc(c.id)}">${I.restart}Restart</button>
      ${paused ? `<button class="btn" data-act="c-do" data-op="unpause" data-id="${esc(c.id)}">${I.play}Resume</button>` : running ? `<button class="btn" data-act="c-do" data-op="pause" data-id="${esc(c.id)}">${I.pause}Pause</button>` : ''}
      <button class="btn" data-act="c-logs" data-id="${esc(c.id)}" data-name="${esc(name)}">${I.logs}Logs</button>
      ${web ? `<a class="btn" href="${esc(web)}" target="_blank" rel="noopener noreferrer">${I.web}WebUI</a>` : ''}
    </div>
    <dl class="kv small">
      <dt>Network</dt><dd>${esc(c.hostConfig?.networkMode || '–')}</dd>
      ${ports ? `<dt>Ports</dt><dd class="mono">${esc(ports)}</dd>` : ''}
      ${c.lanIpPorts?.length ? `<dt>LAN</dt><dd class="mono">${esc(c.lanIpPorts.join(', '))}</dd>` : ''}
      <dt>Created</dt><dd>${c.created ? new Date(c.created * 1000).toLocaleString() : '–'}</dd>
      <dt>Update</dt><dd>${c.isUpdateAvailable ? '<span class="pill accent">available</span>' : c.isUpdateAvailable === false ? 'up to date' : 'unknown'}</dd>
    </dl>
    <details class="adv">
      <summary>Advanced</summary>
      <div class="body">
        <div class="adv-row">
          <div class="grow"><b>Force update</b><div class="muted small">Re-pull the image and re-create the container from its Unraid template, even if Unraid says it is up to date. Fixes stuck "update ready" badges, broken digests and corrupted containers.</div></div>
          <button class="btn primary sm" data-act="c-force" data-name="${esc(name)}">${I.bolt.replace('<svg', '<svg width="14" height="14"')} Force</button>
        </div>
        <div class="adv-row">
          <div class="grow"><b>Autostart</b><div class="muted small">Start this container when the array starts.</div></div>
          <label class="switch"><input type="checkbox" data-act="c-autostart" data-id="${esc(c.id)}" ${c.autoStart ? 'checked' : ''}><i></i></label>
        </div>
        <div class="adv-row">
          <div class="grow"><b>Remove container</b><div class="muted small">Deletes the container. Its template and appdata stay, so it can be re-added from Previous Apps.</div></div>
          <button class="btn danger sm" data-act="c-remove" data-id="${esc(c.id)}" data-name="${esc(name)}">Remove</button>
        </div>
        <div class="adv-row small"><div class="grow muted">Container ID</div><span class="mono ellipsis" style="max-width:55%">${esc(c.id.split(':').pop().slice(0, 12))}</span></div>
        ${c.templatePath ? `<div class="adv-row small"><div class="grow muted">Template</div><span class="mono ellipsis" style="max-width:65%">${esc(c.templatePath.split('/').pop())}</span></div>` : '<div class="adv-row small"><div class="grow muted">No Unraid template: updates may not be possible from here.</div></div>'}
        ${c.projectUrl || c.supportUrl ? `<div class="adv-row small">${c.projectUrl ? `<a href="${esc(c.projectUrl)}" target="_blank" rel="noopener noreferrer">Project page</a>` : ''}${c.supportUrl ? `<a href="${esc(c.supportUrl)}" target="_blank" rel="noopener noreferrer">Support thread</a>` : ''}</div>` : ''}
      </div>
    </details>`);
}

async function logsSheet(id, name) {
  let tail = 300;
  const s = openSheet(`<div class="row between"><h2 class="ellipsis">${esc(name)} logs</h2>
    <div class="row"><select id="lt" class="btn sm"><option>100</option><option selected>300</option><option>1000</option><option>3000</option></select><button class="btn sm" id="lr">Refresh</button></div></div>
    <pre class="console mono" id="lo"><span class="spin"></span></pre>`, { wide: true });
  const load = async () => {
    try {
      const lines = await sapi(`/docker/${enc(id)}/logs?tail=${tail}`);
      const pre = $('#lo', s);
      pre.textContent = lines.map((l) => `${l.timestamp ? new Date(l.timestamp).toLocaleTimeString('en-GB') + '  ' : ''}${l.message}`).join('\n') || '(no output)';
      pre.scrollTop = pre.scrollHeight;
    } catch (e) { $('#lo', s).textContent = e.message; }
  };
  $('#lt', s).onchange = (e) => { tail = Number(e.target.value); load(); };
  $('#lr', s).onclick = load;
  load();
}

// ---------------------------------------------------------------- jobs (updates)
async function runUpdate(body) {
  try {
    const { jobId } = await sapi('/docker/update', { method: 'POST', body });
    S.activeJobs.add(jobId); saveJobs();
    jobSheet(jobId);
  } catch (e) { toast(e.message, 'bad'); }
}
function saveJobs() { sessionStorage.setItem('rp.jobs', JSON.stringify([...S.activeJobs])); paintJobsIndicator(); }
function paintJobsIndicator() {
  const el = $('#jobs-ind');
  if (el) el.innerHTML = S.activeJobs.size ? `<button class="btn sm" data-act="jobs">${'<span class="spin" style="width:14px;height:14px"></span>'} ${S.activeJobs.size} running</button>` : '';
}
function resumeJobs() { for (const id of S.activeJobs) watchJob(id); }
const watchers = new Map();
function watchJob(id, onUpdate) {
  let w = watchers.get(id);
  if (!w) {
    w = { from: 0, output: '', job: null, subs: new Set() };
    watchers.set(id, w);
    const tick = async () => {
      try {
        const j = await api(`/api/jobs/${id}?from=${w.from}`);
        w.output += j.output; w.from = j.length; w.job = j;
        w.subs.forEach((f) => f(w));
        if (j.done) {
          S.activeJobs.delete(id); saveJobs(); watchers.delete(id);
          toast(`${j.title}: ${j.ok ? 'done' : 'finished with errors'}`, j.ok ? 'ok' : 'bad');
          if (S.route[0] === 'docker' || S.route[0] === 'dashboard') showView();
          return;
        }
      } catch (e) {
        if (/Unknown job/.test(e.message)) { S.activeJobs.delete(id); saveJobs(); watchers.delete(id); return; }
      }
      setTimeout(tick, 1000);
    };
    tick();
  }
  if (onUpdate) { w.subs.add(onUpdate); if (w.job) onUpdate(w); }
  return () => onUpdate && w.subs.delete(onUpdate);
}
function jobSheet(id) {
  let unsub = () => {};
  const s = openSheet(`<h2 id="jt">Working…</h2><div class="muted small">You can close this. The update keeps running on the RaidPilot server.</div>
    <div class="progress-list" id="ji" style="margin-top:10px"></div><pre class="console mono" id="jo"></pre>
    <button class="btn block" style="margin-top:12px" data-x="close">Close</button>`, { wide: true, onClose: () => unsub() });
  s.sheet.addEventListener('click', (e) => { if (e.target.closest('[data-x=close]')) s.close(); });
  unsub = watchJob(id, (w) => {
    const j = w.job;
    $('#jt', s).innerHTML = `${j.done ? '' : '<span class="spin"></span> '}${esc(j.title)}`;
    $('#ji', s).innerHTML = j.items.map((it) => `<div class="adv-row"><span class="grow">${esc(it.name)}</span><span class="pill ${{ done: 'ok', failed: 'bad', running: 'info' }[it.status] || ''}">${it.status === 'running' ? '<span class="spin" style="width:12px;height:12px"></span> ' : ''}${esc(it.status)}</span></div>`).join('');
    const pre = $('#jo', s);
    pre.textContent = w.output;
    pre.scrollTop = pre.scrollHeight;
  });
}
async function jobsList() {
  const jobs = await api('/api/jobs');
  openSheet(`<h2>Recent jobs</h2><div class="list" style="margin-top:10px">${jobs.length ? jobs.map((j) => `<div class="item" data-act="job" data-id="${j.id}"><div class="grow"><div class="title">${esc(j.title)}</div><div class="muted small">${new Date(j.started).toLocaleString()}</div></div><span class="pill ${j.done ? (j.ok ? 'ok' : 'bad') : 'info'}">${j.done ? (j.ok ? 'done' : 'errors') : 'running'}</span></div>`).join('') : '<div class="empty">No jobs yet.</div>'}</div>`);
}

// ---------------------------------------------------------------- VMs
VIEWS.vms = {
  every: 10000,
  async load() { S.data.vms = await sapi('/vms'); },
  paint() {
    const vms = S.data.vms || [];
    const cls = (s) => ({ RUNNING: 'ok', PAUSED: 'warn', PMSUSPENDED: 'warn', SHUTOFF: 'bad', SHUTDOWN: 'bad', CRASHED: 'bad' }[s] || '');
    $('#v').innerHTML = errBox() + (vms.length ? `<div class="list">${vms.map((v) => `<div class="item" data-act="vm" data-id="${esc(v.id)}">
      <div class="ico">${I.vm.replace('<svg', '<svg width="22" height="22"')}</div><div class="grow"><div class="title ellipsis">${esc(v.name)}</div></div>
      <span class="pill ${cls(v.state)}">${esc(String(v.state).toLowerCase())}</span></div>`).join('')}</div>` : S.data.vms ? '<div class="empty">No virtual machines, or the VM service is off.</div>' : '');
  },
};
function vmSheet(id) {
  const v = (S.data.vms || []).find((x) => x.id === id);
  if (!v) return;
  const on = v.state === 'RUNNING', paused = v.state === 'PAUSED' || v.state === 'PMSUSPENDED';
  const b = (op, label, icon, extra = '') => `<button class="btn ${extra}" data-act="vm-do" data-op="${op}" data-id="${esc(id)}" data-name="${esc(v.name)}">${icon}${label}</button>`;
  openSheet(`<h2>${esc(v.name)}</h2><span class="pill">${esc(String(v.state).toLowerCase())}</span>
    <div class="action-grid">
      ${on || paused ? b('stop', 'Shut down', I.power) : b('start', 'Start', I.play)}
      ${on ? b('pause', 'Pause', I.pause) : ''}${paused ? b('resume', 'Resume', I.play) : ''}
      ${on ? b('reboot', 'Reboot', I.restart) : ''}
    </div>
    <details class="adv"><summary>Advanced</summary><div class="body">
      <div class="adv-row"><div class="grow"><b>Force stop</b><div class="muted small">Pull the plug. Unsaved data in the VM is lost.</div></div>${b('force-stop', 'Force stop', '', 'danger sm')}</div>
      <div class="adv-row"><div class="grow"><b>Hard reset</b><div class="muted small">Like pressing the reset button.</div></div>${b('reset', 'Reset', '', 'danger sm')}</div>
    </div></details>`);
}

// ---------------------------------------------------------------- storage
VIEWS.storage = {
  every: 10000,
  async load(first) {
    const [arr, shares] = await Promise.all([sapi('/array'), sapi('/shares').catch(() => null)]);
    S.data.array = arr; if (shares) S.data.shares = shares;
    if (first || !S.data.pdisks) sapi('/disks').then((d) => { S.data.pdisks = d; }).catch(() => {});
  },
  paint() {
    const a = S.data.array;
    if (!a) { $('#v').innerHTML = errBox(); return; }
    const k = a.capacity?.kilobytes;
    const used = Number(k?.used) * 1024, total = Number(k?.total) * 1024, p = total ? (100 * used) / total : 0;
    const pc = a.parityCheckStatus || {};
    const started = a.state === 'STARTED';
    const group = (title, disks) => (disks && disks.length ? `<div class="section-title">${title}</div><div class="list">${disks.map(diskRow).join('')}</div>` : '');
    $('#v').innerHTML = `${errBox()}
      <div class="grid">
        <div class="card">
          <h3>Array <span class="pill ${started ? 'ok' : 'warn'}">${esc(a.state)}</span></h3>
          <div class="bar ${lvl(p)}"><i style="width:${p}%"></i></div>
          <div class="row between small" style="margin-top:6px"><span>${bytes(used)} used</span><span class="muted">${bytes(Number(k?.free) * 1024)} free of ${bytes(total)}</span></div>
          <div class="btns" style="margin-top:12px">${started ? '<button class="btn danger" data-act="array-stop">Stop array</button>' : '<button class="btn primary" data-act="array-start">Start array</button>'}</div>
        </div>
        <div class="card">
          <h3>Parity <button class="btn sm" data-act="parity-history">History</button></h3>
          <div>${parityLabel(pc)}</div>
          ${pc.running ? `<div class="bar info" style="margin-top:8px"><i style="width:${pc.progress || 0}%"></i></div><div class="muted small" style="margin-top:4px">${pc.duration ? 'Elapsed ' + dur(pc.duration) : ''}${pc.errors ? ` · ${pc.errors} errors` : ''}</div>` : `<div class="muted small">${pc.duration ? 'Last run took ' + dur(pc.duration) : ''}</div>`}
          <div class="btns" style="margin-top:12px">
            ${pc.running ? `${pc.paused ? '<button class="btn" data-act="parity" data-op="resume">Resume</button>' : '<button class="btn" data-act="parity" data-op="pause">Pause</button>'}<button class="btn danger" data-act="parity" data-op="cancel">Cancel</button>`
              : `<button class="btn" data-act="parity-start" ${started ? '' : 'disabled'}>Start check</button>`}
          </div>
        </div>
      </div>
      ${group('Parity', a.parities)}${group('Data disks', a.disks)}${group('Pools', a.caches)}${group('Boot', a.boot ? [a.boot] : [])}
      ${S.data.shares ? `<div class="section-title">Shares</div><div class="list">${S.data.shares.map((s) => {
        const u = Number(s.used), f = Number(s.free); const sp = u && f ? (100 * u) / (u + f) : 0;
        return `<div class="item" style="cursor:default"><div class="grow"><div class="row"><span class="title">${esc(s.name)}</span>${s.cache ? '<span class="pill info">pool</span>' : ''}</div><div class="muted small ellipsis">${esc(s.comment || '')}</div></div><div style="text-align:right;min-width:110px"><div class="small">${bytes(u * 1024)}</div><div class="muted small">${bytes(f * 1024)} free</div></div></div>`;
      }).join('')}</div>` : ''}`;
  },
};
function diskRow(d) {
  const p = d.fsSize ? (100 * Number(d.fsUsed)) / Number(d.fsSize) : null;
  const ok = d.status === 'DISK_OK';
  return `<div class="item" data-act="disk" data-id="${esc(d.id)}">
    <div class="ico"><span class="dot ${ok ? (d.isSpinning === false ? '' : 'ok') : 'bad'}"></span></div>
    <div class="grow"><div class="row"><span class="title">${esc(d.name)}</span><span class="muted small mono">${esc(d.device || '')}</span>${d.numErrors > 0 ? `<span class="pill bad">${d.numErrors} err</span>` : ''}${ok ? '' : `<span class="pill bad">${esc(String(d.status).replace('DISK_', ''))}</span>`}</div>
      ${p != null ? `<div class="bar ${lvl(p)}" style="margin-top:6px;height:6px"><i style="width:${p}%"></i></div><div class="muted small" style="margin-top:3px">${bytes(Number(d.fsUsed) * 1024)} / ${bytes(Number(d.fsSize) * 1024)} · ${esc(d.fsType || '')}</div>` : `<div class="muted small">${bytes(Number(d.size) * 1024)}</div>`}
    </div>
    <div class="disk-temp ${tempCls(d.temp, d.warning, d.critical)}" style="min-width:52px;text-align:right">${d.temp != null && d.isSpinning !== false ? d.temp + '°C' : '<span class="muted small">standby</span>'}</div>
  </div>`;
}
function diskSheet(id) {
  const a = S.data.array;
  const d = [...(a.parities || []), ...(a.disks || []), ...(a.caches || []), ...(a.boot ? [a.boot] : [])].find((x) => x.id === id);
  if (!d) return;
  const ph = (S.data.pdisks || []).find((x) => x.device.replace('/dev/', '') === d.device);
  openSheet(`<h2>${esc(d.name)}</h2><div class="muted">${esc(ph ? `${ph.vendor} ${ph.name}` : d.device)}</div>
    <dl class="kv" style="margin-top:12px">
      <dt>Status</dt><dd>${esc(d.status)}</dd><dt>Device</dt><dd class="mono">${esc(d.device)}</dd><dt>Size</dt><dd>${bytes(Number(d.size) * 1024)}</dd>
      ${d.fsSize ? `<dt>Used</dt><dd>${bytes(Number(d.fsUsed) * 1024)} / ${bytes(Number(d.fsSize) * 1024)}</dd><dt>Filesystem</dt><dd>${esc(d.fsType)}</dd>` : ''}
      <dt>Temperature</dt><dd>${d.temp != null ? d.temp + '°C' : 'standby'}</dd><dt>Spinning</dt><dd>${d.isSpinning === false ? 'no' : 'yes'}</dd><dt>Errors</dt><dd>${d.numErrors ?? 0}</dd>
      ${d.transport ? `<dt>Transport</dt><dd>${esc(d.transport)}</dd>` : ''}
      ${ph ? `<dt>SMART</dt><dd><span class="pill ${ph.smartStatus === 'OK' ? 'ok' : 'warn'}">${esc(ph.smartStatus)}</span></dd><dt>Serial</dt><dd class="mono">${esc(ph.serialNum)}</dd><dt>Firmware</dt><dd class="mono">${esc(ph.firmwareRevision)}</dd><dt>Interface</dt><dd>${esc(ph.interfaceType)}</dd>` : ''}
    </dl>`);
}

// ---------------------------------------------------------------- more
VIEWS.more = {
  needsServer: false,
  shell: () => {
    const row = (to, title, sub) => `<div class="item" data-act="nav" data-to="${to}"><div class="grow"><div class="title">${title}</div><div class="muted small">${sub}</div></div>${I.chev}</div>`;
    return `<div class="list">
      ${row('more/notifications', 'Notifications', 'Read, archive and clear server notifications')}
      ${row('more/logs', 'Logs', 'Syslog, Docker, libvirt and other log files')}
      ${row('more/plugins', 'Plugins', 'Installed Unraid plugins')}
      </div>
      <div class="section-title">RaidPilot</div>
      <div class="list">
      ${row('more/servers', 'Servers', 'Add servers by URL and API key')}
      <div class="item" data-act="jobs"><div class="grow"><div class="title">Jobs</div><div class="muted small">Recent update jobs and their output</div></div>${I.chev}</div>
      <div class="item" data-act="change-password"><div class="grow"><div class="title">Change password</div></div>${I.chev}</div>
      <div class="item" data-act="logout"><div class="grow"><div class="title" style="color:var(--bad)">Sign out</div></div></div>
    </div>
    <p class="muted small" style="text-align:center;margin-top:24px">RaidPilot 1.0 · talks to the official Unraid API</p>`;
  },
  paint() {},
};

VIEWS['more/notifications'] = {
  every: 30000,
  shell: () => `<div class="toolbar"><div class="chips" id="nchips"></div><div class="grow"></div>
    <button class="btn sm" data-act="n-test">Send test</button><button class="btn sm" id="n-bulk"></button></div><div id="v"></div>`,
  async load() { S.data.notifs = await sapi(`/notifications?type=${S.nType}`); },
  paint() {
    const n = S.data.notifs;
    if (!n) { $('#v').innerHTML = errBox(); return; }
    $('#nchips').innerHTML = `<button class="chip ${S.nType === 'UNREAD' ? 'active' : ''}" data-act="ntype" data-t="UNREAD">Unread ${n.overview.unread.total}</button><button class="chip ${S.nType === 'ARCHIVE' ? 'active' : ''}" data-act="ntype" data-t="ARCHIVE">Archived ${n.overview.archive.total}</button>`;
    const bulk = $('#n-bulk');
    bulk.textContent = S.nType === 'UNREAD' ? 'Archive all' : 'Delete all';
    bulk.dataset.act = S.nType === 'UNREAD' ? 'n-archive-all' : 'n-delete-archived';
    bulk.disabled = !n.list.length;
    $('#v').innerHTML = errBox() + (n.list.length ? `<div class="list">${n.list.map((x) => `<div class="item notif ${esc(x.importance)}" style="cursor:default;align-items:flex-start">
      <div class="grow"><div class="row between"><span class="title">${esc(x.subject || x.title)}</span><span class="muted small" style="white-space:nowrap">${esc(x.formattedTimestamp || when(x.timestamp))}</span></div>
      <div class="muted small">${esc(x.title)}</div><div style="margin-top:4px;overflow-wrap:anywhere">${esc(x.description)}</div>
      <div class="btns" style="margin-top:8px">${S.nType === 'UNREAD' ? `<button class="btn sm" data-act="n-archive" data-id="${esc(x.id)}">Archive</button>` : ''}<button class="btn sm danger" data-act="n-delete" data-id="${esc(x.id)}">Delete</button></div></div></div>`).join('')}</div>`
      : '<div class="empty">Nothing here. All clear.</div>');
  },
};

VIEWS['more/logs'] = {
  async load() { S.data.logs = await sapi('/logs'); },
  paint() {
    const l = (S.data.logs || []).slice().sort((a, b) => (a.name === 'syslog' ? -1 : b.name === 'syslog' ? 1 : a.path.localeCompare(b.path)));
    $('#v').innerHTML = errBox() + `<div class="list">${l.map((f) => `<div class="item" data-act="log" data-path="${esc(f.path)}"><div class="grow"><div class="title mono">${esc(f.path.replace('/var/log/', ''))}</div><div class="muted small">${bytes(f.size)} · ${ago(f.modifiedAt)}</div></div>${I.chev}</div>`).join('')}</div>`;
  },
};
function logFileSheet(p) {
  let lines = 300, follow = null;
  const s = openSheet(`<div class="row between wrap"><h2 class="mono ellipsis">${esc(p.replace('/var/log/', ''))}</h2>
    <div class="row"><select id="ll" class="btn sm"><option>100</option><option selected>300</option><option>1000</option><option>5000</option></select>
    <label class="row small"><input type="checkbox" id="lf"> Follow</label><button class="btn sm" id="lr">Refresh</button></div></div>
    <pre class="console mono" id="lo"><span class="spin"></span></pre>`, { wide: true, onClose: () => clearInterval(follow) });
  const load = async () => {
    try {
      const r = await sapi(`/log?path=${enc(p)}&lines=${lines}`);
      const pre = $('#lo', s);
      const atBottom = pre.scrollTop + pre.clientHeight >= pre.scrollHeight - 30;
      pre.textContent = r.content || '(empty)';
      if (atBottom || !follow) pre.scrollTop = pre.scrollHeight;
    } catch (e) { $('#lo', s).textContent = e.message; }
  };
  $('#ll', s).onchange = (e) => { lines = Number(e.target.value); load(); };
  $('#lr', s).onclick = load;
  $('#lf', s).onchange = (e) => { clearInterval(follow); follow = e.target.checked ? setInterval(load, 3000) : null; };
  load();
}

VIEWS['more/plugins'] = {
  async load() { S.data.plugins = await sapi('/plugins'); },
  paint() {
    const p = S.data.plugins || {};
    const plg = (p.installedUnraidPlugins || []).slice().sort();
    $('#v').innerHTML = errBox() + `<div class="section-title">Unraid plugins (${plg.length})</div><div class="list">${plg.map((n) => `<div class="item" style="cursor:default"><div class="grow title mono">${esc(n.replace(/\.plg$/, ''))}</div></div>`).join('') || '<div class="empty">None</div>'}</div>
      ${p.plugins?.length ? `<div class="section-title">API modules</div><div class="list">${p.plugins.map((x) => `<div class="item" style="cursor:default"><div class="grow title mono">${esc(x.name)}</div><span class="pill">${esc(x.version)}</span></div>`).join('')}</div>` : ''}
      <p class="muted small">Installing and updating plugins stays in the Unraid web UI; the API does not offer it.</p>`;
  },
};

VIEWS['more/servers'] = {
  needsServer: false,
  async load() { await loadServers(); },
  paint() {
    $('#v').innerHTML = `${S.servers.length ? '' : `<div class="card" style="margin-bottom:12px"><b>Welcome to RaidPilot.</b><p class="muted" style="margin-bottom:0">Add your Unraid server to get started. You need its URL and an API key (Unraid: <i>Settings → Management Access → API Keys</i>).</p></div>`}
      <div class="list">${S.servers.map((s) => `<div class="item" data-act="server-edit" data-id="${esc(s.id)}"><span class="dot ${s.id === S.sid ? 'ok' : ''}"></span><div class="grow"><div class="title">${esc(s.name)}</div><div class="muted small mono ellipsis">${esc(s.demo ? 'demo data' : s.url)}</div></div>${s.id === S.sid ? '<span class="pill ok">active</span>' : ''}${I.chev}</div>`).join('')}</div>
      <button class="btn primary block" style="margin-top:12px" data-act="server-edit">Add server</button>`;
  },
};
function serverSheet(id) {
  const s = S.servers.find((x) => x.id === id) || {};
  const sh = openSheet(`<h2>${id ? 'Edit server' : 'Add server'}</h2>
    <form id="sf" autocomplete="off" style="margin-top:12px">
      <label class="field"><span>Name</span><input name="name" required value="${esc(s.name || '')}" placeholder="Tower"></label>
      <label class="field"><span>Server URL</span><input name="url" required value="${esc(s.url || '')}" placeholder="https://tower.example.com or http://192.168.1.10" inputmode="url"></label>
      <label class="field"><span>API key${id ? ` <span class="muted">(saved ${esc(s.keyHint || '')}; leave empty to keep)</span>` : ''}</span><input name="apiKey" type="password" ${id ? '' : 'required'} placeholder="Paste the key from Settings → Management Access → API Keys"></label>
      <p class="muted small">Give the key the <b>Admin</b> role, or at least read access plus update rights on Docker, VMs, Array and Notifications. RaidPilot sends it as the <span class="mono">x-api-key</span> header to <span class="mono">/graphql</span>. It is stored on the RaidPilot server and never sent to your browser.</p>
      <div id="sf-msg"></div>
      <div class="btns"><button type="button" class="btn grow" data-x="test">Test connection</button><button class="btn primary grow">Save</button></div>
      ${id ? '<div class="btns" style="margin-top:10px"><button type="button" class="btn grow" data-x="use">Use this server</button><button type="button" class="btn danger grow" data-x="del">Delete</button></div>' : ''}
    </form>`);
  const f = $('#sf', sh);
  const msg = (html) => { $('#sf-msg', sh).innerHTML = html; };
  const vals = () => Object.fromEntries(new FormData(f));
  f.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const saved = await api('/api/servers', { method: 'POST', body: { id, ...vals() } });
      if (!S.sid || !id) S.sid = saved.id;
      localStorage.setItem('rp.sid', S.sid);
      S.data = {};
      await loadServers();
      sh.close();
      toast('Server saved', 'ok');
      go(id ? 'more/servers' : 'dashboard');
    } catch (err) { msg(`<div class="err-box">${esc(err.message)}</div>`); }
  };
  sh.sheet.addEventListener('click', async (e) => {
    const x = e.target.closest('[data-x]')?.dataset.x;
    if (x === 'test') {
      msg('<p><span class="spin"></span> Connecting…</p>');
      try {
        const v = vals();
        const r = await api('/api/servers/test', { method: 'POST', body: { id, url: v.url, apiKey: v.apiKey } });
        msg(`<div class="card" style="border-color:var(--ok);margin-bottom:12px">Connected to <b>${esc(r.hostname)}</b> · Unraid ${esc(r.unraid)} · API ${esc(r.api)}</div>`);
      } catch (err) { msg(`<div class="err-box">${esc(err.message)}</div>`); }
    } else if (x === 'use') { switchServer(id); sh.close(); }
    else if (x === 'del') {
      if (!(await confirmSheet({ title: `Delete ${s.name}?`, text: 'RaidPilot forgets this server and its API key. Nothing changes on the server.', ok: 'Delete', danger: true }))) return;
      await api(`/api/servers/${enc(id)}`, { method: 'DELETE' });
      await loadServers();
      sh.close();
      route();
    }
  });
}
function switchServer(id) {
  S.sid = id; localStorage.setItem('rp.sid', id); S.data = {}; S.errors = {}; S.stats = {};
  go('dashboard');
}

// ---------------------------------------------------------------- actions
const ACTIONS = {
  nav: (d) => { closeTopSheet(); go(d.to); },
  'pick-server': () => {
    const s = openSheet(`<h2>Servers</h2><div class="list" style="margin-top:12px">${S.servers.map((x) => `<div class="item" data-x="${esc(x.id)}"><span class="dot ${x.id === S.sid ? 'ok' : ''}"></span><div class="grow"><div class="title">${esc(x.name)}</div><div class="muted small ellipsis">${esc(x.demo ? 'demo' : x.url)}</div></div></div>`).join('')}</div>
      <button class="btn block" style="margin-top:12px" data-act="nav" data-to="more/servers">Manage servers</button>`);
    s.sheet.addEventListener('click', (e) => { const id = e.target.closest('[data-x]')?.dataset.x; if (id) { s.close(); switchServer(id); } });
  },
  // docker
  dfilter: (d) => { S.dfilter = d.f; VIEWS.docker.paint(); },
  'toggle-stats': () => { S.statsOn = !S.statsOn; VIEWS.docker.paint(); if (S.statsOn) { toast('Sampling live stats…'); loadStats(); } },
  container: (d) => containerSheet(d.name),
  'c-do': async (d, el) => {
    el.disabled = true;
    el.innerHTML = '<span class="spin"></span>';
    try { await sapi(`/docker/${enc(d.id)}/action/${d.op}`, { method: 'POST' }); toast(`${d.op} done`, 'ok'); }
    catch (e) { toast(e.message, 'bad'); }
    closeTopSheet();
    showView();
  },
  'c-logs': (d) => logsSheet(d.id, d.name),
  'c-update': (d) => { closeTopSheet(); runUpdate({ names: [d.name], force: false }); },
  'c-force': async (d) => {
    const ok = await confirmSheet({ title: `Force update ${d.name}?`, text: 'The image is pulled again and the container is stopped, removed and re-created from its template. Expect a short outage. Appdata is kept.', ok: 'Force update' });
    if (!ok) return;
    closeTopSheet();
    runUpdate({ names: [d.name], force: true });
  },
  'c-autostart': async (d, el) => {
    try { await sapi(`/docker/${enc(d.id)}/autostart`, { method: 'POST', body: { enable: el.checked } }); toast(`Autostart ${el.checked ? 'on' : 'off'}`, 'ok'); }
    catch (e) { el.checked = !el.checked; toast(e.message, 'bad'); }
  },
  'c-remove': async (d) => {
    const r = await confirmSheet({ title: `Remove ${d.name}?`, text: 'The container is deleted. Appdata and the template stay.', ok: 'Remove', danger: true, check: 'Also delete its image' });
    if (!r) return;
    try { await sapi(`/docker/${enc(d.id)}/remove`, { method: 'POST', body: { withImage: r.checked } }); toast('Removed', 'ok'); closeTopSheet(); showView(); }
    catch (e) { toast(e.message, 'bad'); }
  },
  'docker-check': async (d, el) => {
    el.disabled = true; el.innerHTML = '<span class="spin"></span> Checking…';
    try { S.data.containers = await sapi('/docker/check-updates', { method: 'POST' }); const n = S.data.containers.filter((c) => c.isUpdateAvailable).length; toast(n ? `${n} update${n > 1 ? 's' : ''} available` : 'Everything is up to date', 'ok'); }
    catch (e) { toast(e.message, 'bad'); }
    showView();
  },
  'docker-update-all': async () => {
    const list = (S.data.containers || []).filter((c) => c.isUpdateAvailable);
    if (!(await confirmSheet({ title: `Update ${list.length} container${list.length > 1 ? 's' : ''}?`, text: esc(list.map(cname).join(', ')), ok: 'Update all' }))) return;
    runUpdate({ all: true, force: false });
  },
  'docker-menu': () => {
    const s = openSheet(`<h2>Docker: advanced</h2>
      <div class="list" style="margin-top:12px">
        <div class="item" data-x="select"><div class="grow"><div class="title">Force update selected…</div><div class="muted small">Pick containers to re-pull and re-create</div></div>${I.chev}</div>
        <div class="item" data-x="force-all"><div class="grow"><div class="title">Force update all</div><div class="muted small">Re-pull and re-create every templated container, one by one</div></div>${I.chev}</div>
        <div class="item" data-x="jobs"><div class="grow"><div class="title">Update jobs</div><div class="muted small">Output of recent updates</div></div>${I.chev}</div>
      </div>`);
    s.sheet.addEventListener('click', async (e) => {
      const x = e.target.closest('[data-x]')?.dataset.x;
      if (!x) return;
      s.close();
      if (x === 'select') { S.selectMode = true; S.selected.clear(); VIEWS.docker.paint(); }
      if (x === 'jobs') jobsList();
      if (x === 'force-all') {
        const n = (S.data.containers || []).filter((c) => !c.isOrphaned).length;
        if (await confirmSheet({ title: `Force update all ${n} containers?`, text: 'Every container is re-pulled and re-created in turn. This can take a long time and each service restarts.', ok: 'Force update all', danger: true })) runUpdate({ all: true, force: true });
      }
    });
  },
  dsel: (d) => { S.selected.has(d.name) ? S.selected.delete(d.name) : S.selected.add(d.name); VIEWS.docker.paint(); },
  'dsel-all': () => { (S.data.containers || []).forEach((c) => S.selected.add(cname(c))); VIEWS.docker.paint(); },
  'dsel-cancel': () => { S.selectMode = false; S.selected.clear(); VIEWS.docker.paint(); },
  'dsel-force': async () => {
    const names = [...S.selected];
    if (!(await confirmSheet({ title: `Force update ${names.length} container${names.length > 1 ? 's' : ''}?`, text: esc(names.join(', ')), ok: 'Force update' }))) return;
    S.selectMode = false; S.selected.clear(); VIEWS.docker.paint();
    runUpdate({ names, force: true });
  },
  jobs: () => jobsList(),
  job: (d) => { closeTopSheet(); jobSheet(d.id); },
  // vms
  vm: (d) => vmSheet(d.id),
  'vm-do': async (d, el) => {
    if (['force-stop', 'reset'].includes(d.op) && !(await confirmSheet({ title: `${d.op === 'reset' ? 'Reset' : 'Force stop'} ${d.name}?`, text: 'The guest OS gets no chance to shut down cleanly.', ok: 'Do it', danger: true }))) return;
    el.disabled = true; el.innerHTML = '<span class="spin"></span>';
    try { await sapi(`/vms/${enc(d.id)}/${d.op}`, { method: 'POST' }); toast('Done', 'ok'); } catch (e) { toast(e.message, 'bad'); }
    closeTopSheet(); showView();
  },
  // storage
  disk: (d) => diskSheet(d.id),
  'array-stop': async () => {
    if (!(await confirmSheet({ title: 'Stop the array?', text: 'All containers and VMs that use the array stop, and shares go offline.', ok: 'Stop array', danger: true }))) return;
    toast('Stopping array…');
    try { await sapi('/array/stop', { method: 'POST' }); toast('Array stopped', 'ok'); } catch (e) { toast(e.message, 'bad'); }
    showView();
  },
  'array-start': async () => {
    const r = await confirmSheet({ title: 'Start the array?', ok: 'Start array', input: { label: 'Encryption passphrase (only if your array is encrypted)', type: 'password' } });
    if (!r) return;
    toast('Starting array…');
    try { await sapi('/array/start', { method: 'POST', body: { password: r.value || undefined } }); toast('Array started', 'ok'); } catch (e) { toast(e.message, 'bad'); }
    showView();
  },
  'parity-start': async () => {
    const r = await confirmSheet({ title: 'Start parity check?', text: 'Reads every disk end to end. This takes hours and slows the array.', ok: 'Start check', check: 'Write corrections to parity' });
    if (!r) return;
    try { await sapi('/parity/start', { method: 'POST', body: { correct: r.checked } }); toast('Parity check started', 'ok'); } catch (e) { toast(e.message, 'bad'); }
    showView();
  },
  parity: async (d) => {
    if (d.op === 'cancel' && !(await confirmSheet({ title: 'Cancel parity check?', ok: 'Cancel check', danger: true }))) return;
    try { await sapi(`/parity/${d.op}`, { method: 'POST' }); toast('Done', 'ok'); } catch (e) { toast(e.message, 'bad'); }
    showView();
  },
  'parity-history': async () => {
    try {
      const h = await sapi('/parity-history');
      openSheet(`<h2>Parity history</h2><div style="overflow-x:auto;margin-top:10px"><table class="t"><tr><th>Date</th><th>Duration</th><th>Speed</th><th>Result</th><th>Errors</th></tr>
        ${h.map((r) => `<tr><td>${esc(when(r.date))}</td><td>${dur(r.duration)}</td><td>${esc(r.speed || '–')}</td><td><span class="pill ${r.status === 'COMPLETED' ? 'ok' : 'warn'}">${esc(String(r.status).toLowerCase())}</span></td><td>${r.errors ?? 0}</td></tr>`).join('')}</table></div>`);
    } catch (e) { toast(e.message, 'bad'); }
  },
  // notifications
  ntype: (d) => { S.nType = d.t; showView(); },
  'n-archive': async (d) => { try { await sapi('/notifications/archive', { method: 'POST', body: { id: d.id } }); showView(); } catch (e) { toast(e.message, 'bad'); } },
  'n-delete': async (d) => { try { await sapi('/notifications/delete', { method: 'POST', body: { id: d.id, type: S.nType } }); showView(); } catch (e) { toast(e.message, 'bad'); } },
  'n-archive-all': async () => { try { await sapi('/notifications/archive', { method: 'POST', body: { all: true } }); toast('Archived', 'ok'); showView(); } catch (e) { toast(e.message, 'bad'); } },
  'n-delete-archived': async () => {
    if (!(await confirmSheet({ title: 'Delete all archived notifications?', ok: 'Delete', danger: true }))) return;
    try { await sapi('/notifications/delete', { method: 'POST', body: { allArchived: true } }); showView(); } catch (e) { toast(e.message, 'bad'); }
  },
  'n-test': async () => { try { await sapi('/notifications/test', { method: 'POST' }); toast('Test notification sent', 'ok'); showView(); } catch (e) { toast(e.message, 'bad'); } },
  log: (d) => logFileSheet(d.path),
  // settings
  'server-edit': (d) => serverSheet(d.id),
  'change-password': () => {
    const s = openSheet(`<h2>Change password</h2><form id="pf" style="margin-top:12px">
      <label class="field"><span>Current password</span><input type="password" name="current" autocomplete="current-password"></label>
      <label class="field"><span>New password</span><input type="password" name="password" minlength="8" required autocomplete="new-password"></label>
      <div id="pf-msg"></div><button class="btn primary block">Save</button></form>`);
    $('#pf', s).onsubmit = async (e) => {
      e.preventDefault();
      try { await api('/api/password', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); s.close(); toast('Password changed', 'ok'); }
      catch (err) { $('#pf-msg', s).innerHTML = `<div class="err-box">${esc(err.message)}</div>`; }
    };
  },
  logout: async () => { await api('/api/logout', { method: 'POST' }).catch(() => {}); location.hash = ''; location.reload(); },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.tagName === 'INPUT') return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el.dataset, el); }
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('input[data-act]');
  if (el && ACTIONS[el.dataset.act]) ACTIONS[el.dataset.act](el.dataset, el);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTopSheet(); });

boot();
