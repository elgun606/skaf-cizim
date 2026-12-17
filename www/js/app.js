{
'use strict';
const E = window.Engine;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = E.fmt;
const fin = v => String(Math.round((+v || 0) * 1000) / 1000).replace('.', ',');
const grp = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const money = v => (v < 0 ? '−' : '') + grp(Math.abs(Math.round(v))) + ' ₼';
const dec = (v, d) => Number(v || 0).toFixed(d).replace('.', ',');
const pad2 = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const tsDate = ts => { const d = new Date(ts || Date.now()); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const dateAz = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? m[3] + '.' + m[2] + '.' + m[1] : ''; };
const TW = (s, size) => String(s).length * size * 0.56;
const safeName = s => String(s).replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'fayl';

const ICO = {
  plus: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  copy: '<svg class="ico" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  trash: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  file: '<svg class="ico" viewBox="0 0 24 24"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13h6M9 17h6"/></svg>',
  down: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  left: '<svg class="ico" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
  right: '<svg class="ico" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  dots: '<svg class="ico" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
};

/* ================= Vəziyyət və yaddaş ================= */
const K = { p: 'skafcizim.projects.v1', s: 'skafcizim.settings.v1', u: 'skafcizim.ui.v1' };
const LS = {
  get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* yaddaş yoxdur */ } },
};
// canlı baxış linki (?live=otaq#qoşulma): müştərinin cihazında öz yaddaşı oxunmur və yazılmır
// eskiz baxışı (?bax=sifariş&k=açar&v=variant#e=ERP): müştəri ERP-də saxlanmış variantlara yalnız baxır (fırladır, yaxınlaşdırır), heç nə dəyişmir
const VIEW_Q = (() => { try { const q = new URLSearchParams(location.search), id = +q.get('bax'), k = q.get('k') || '', m = /(?:^|[#&])e=([A-Za-z0-9_-]{8,400})/.exec(location.hash || '');
  if (!(id > 0 && /^[a-f0-9]{8,64}$/.test(k) && m)) return null; const erp = decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))));
  return /^(https:\/\/[A-Za-z0-9.:-]+|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?)(\/[\w.~%/-]*)?$/.test(erp) ? { view: true, id, k, v: Math.max(0, +q.get('v') || 0), erp: erp.replace(/\/+$/, '') } : null; } catch (e) { return null; } })();
const LIVE_Q0 = (() => { try { const r = new URLSearchParams(location.search).get('live'); return r && /^[a-z0-9]{10,20}$/.test(r) ? { room: r, cfg: location.hash.slice(1) } : null; } catch (e) { return null; } })();
const LIVE_Q = LIVE_Q0 || VIEW_Q;   // müştəri cihazı (canlı və ya eskiz baxışı): öz yaddaşı oxunmur və yazılmır
let S = E.normSettings(LIVE_Q ? null : LS.get(K.s));
const projects = new Map();
if (!LIVE_Q) (LS.get(K.p) || []).forEach(p => { try { const n = E.normProject(p, S); projects.set(n.id, n); } catch (e) { /* korlanmış qeyd */ } });
const ui = Object.assign({ tab: 'olcu', cur: null, cab: 0, sec: 0, byCab: false, cutView: 'mod', door: 'closed', scope: 'one', dims: true, filter: 'all', q: '', openCust: false, openCons: false, openNiche: false, openRoom: false }, LIVE_Q ? { tab: '3d', scope: VIEW_Q ? 'all' : 'one' } : LS.get(K.u) || {});
ui.q = '';
let REV = 1;

const live = () => [...projects.values()].filter(p => !p.deleted).sort((a, b) => b.updated - a.updated);
const P = () => projects.get(ui.cur);
const C = () => { const p = P(); return p ? p.cabinets[ui.cab] || null : null; };
const SC = () => { const c = C(); return c ? c.sections[ui.sec] : null; };
function ensureCur() {
  let p = projects.get(ui.cur);
  if (!p || p.deleted) {
    const l = live();
    if (!l.length) { p = E.sampleProject(S); projects.set(p.id, p); ui.sec = 1; } else p = l[0];
    ui.cur = p.id; ui.cab = 0;
  }
  ui.cab = Math.max(0, Math.min(ui.cab, p.cabinets.length - 1));
  const c = p.cabinets[ui.cab];
  ui.sec = c ? Math.max(0, Math.min(ui.sec, c.sections.length - 1)) : 0;
}
let tSave = 0;
function saveNow() {
  clearTimeout(tSave);
  if (LIVE_Q) return;
  LS.set(K.p, [...projects.values()]); LS.set(K.s, S);
  histSoon();
  const m = document.getElementById('main');
  LS.set(K.u, { warn3d: ui.warn3d, tab: ui.tab, cur: ui.cur, cab: ui.cab, sec: ui.sec, byCab: ui.byCab, cutView: ui.cutView, door: ui.door, scope: ui.scope, dims: ui.dims, filter: ui.filter, openCust: ui.openCust, openCons: ui.openCons, openNiche: ui.openNiche, openRoom: ui.openRoom, pdims: ui.pdims, pane: ui.pane, ptab: ui.ptab, pick: ui.pick, consOpen: ui.consOpen, mapOpts: ui.mapOpts, skMetal: ui.skMetal, kit: ui.kit,
    part: $('#shPart') && !$('#shPart').hidden ? ui.part : null, scroll: m ? m.scrollTop : 0 });
}
function saveLocal() { clearTimeout(tSave); tSave = setTimeout(saveNow, 250); }
/* ================= Geri / İrəli: layihənin hər dəyişikliyi (şkaf, rəng, ölçü, plan…) yadda qalır ================= */
const HIST = { pid: null, st: [], i: -1, t: 0, lock: false, MAX: 80 };
const histKey = p => JSON.stringify(p, (k, v) => k === 'updated' ? undefined : v);
function histCommit() {
  clearTimeout(HIST.t); HIST.t = 0; if (LIVE_Q || HIST.lock) return; const p = P(); if (!p) return;
  if (HIST.pid !== p.id) { HIST.pid = p.id; HIST.st = []; HIST.i = -1; }
  const j = histKey(p), cur = HIST.st[HIST.i];
  if (cur && cur.j === j) { cur.cab = ui.cab; cur.sec = ui.sec; return; }
  HIST.st = HIST.st.slice(0, HIST.i + 1); HIST.st.push({ j, cab: ui.cab, sec: ui.sec });
  if (HIST.st.length > HIST.MAX) HIST.st.shift(); HIST.i = HIST.st.length - 1; histBtns();
}
function histSoon() { if (!HIST.lock) { clearTimeout(HIST.t); HIST.t = setTimeout(histCommit, 400); } }
function histBtns() { const u = $('#btnUndo'), r = $('#btnRedo'), same = P() && HIST.pid === P().id; if (u) u.disabled = !(same && HIST.i > 0); if (r) r.disabled = !(same && HIST.i < HIST.st.length - 1); }
function histGo(dir) {
  if (HIST.t) histCommit();   // yazılmamış son dəyişiklik əvvəlcə yadda qalsın
  const p = P(); if (!p || HIST.pid !== p.id) return;
  const n = HIST.i + dir; if (n < 0 || n >= HIST.st.length) { toast(dir < 0 ? 'Geri qaytarılacaq dəyişiklik yoxdur' : 'İrəli dəyişiklik yoxdur'); return; }
  const s = HIST.st[n], np = E.normProject(JSON.parse(s.j), S);
  HIST.lock = true;
  try { HIST.i = n; projects.set(np.id, np); ui.cab = Math.min(s.cab, Math.max(0, np.cabinets.length - 1)); ui.sec = s.sec;
    try { closeSheets(); } catch (e) { /* yox */ } decClose(); touchP(np); V.fitKey = ''; renderAll(); }
  finally { HIST.lock = false; }
  HIST.st[n].j = histKey(P()); histBtns(); toast(dir < 0 ? '↶ Geri qaytarıldı' : '↷ İrəli qaytarıldı');
}
function touchP(p) { p = p || P(); p.updated = Date.now(); if (p.sample) p.sample = false; Cloud.dirty.add(p.id); REV++; mapNests = null; mapLay = null; saveLocal(); scheduleFlush(); histSoon(); }
function touchS() { S.updated = Date.now(); Cloud.sDirty = true; REV++; mapNests = null; mapLay = null; saveLocal(); scheduleFlush(); }

/* ================= Bulud (db) ================= */
const Cloud = { col: null, ready: false, ro: false, dirty: new Set(), sDirty: false, busy: false, t: 0, state: 'local' };
const SYNC_TXT = {
  local: 'Layihələr yalnız bu cihazda saxlanılır — bütün cihazlarda görünsün deyə Ayarlarda ERP ünvanını və açarını yazın.',
  connecting: 'Bulud ilə əlaqə qurulur…',
  waiting: 'Bulud hələ cavab vermir — dəyişikliklər bu cihazda saxlanılır.',
  cloud: 'Layihələr hesabınızda saxlanılır və bütün cihazlarınızda görünür.',
  erp: 'Layihələr ERP serverində saxlanılır — bütün kompyuter və telefonlarda eynidir.',
  readonly: 'Bu görünüşdə yazmaq icazəsi yoxdur — dəyişikliklər yalnız bu cihazda qalır.',
  error: 'Bulud ilə əlaqə kəsildi — dəyişikliklər bu cihazda saxlanılır.',
};
function setSync(s) {
  if (s === 'cloud' && Cloud.erp) s = 'erp';
  Cloud.state = s;
  const el = $('#sync'); el.dataset.s = s; el.setAttribute('aria-label', SYNC_TXT[s]); el.title = SYNC_TXT[s];
  $$('.syncNote').forEach(n => { n.textContent = SYNC_TXT[s]; });
}
async function initCloud() {
  if (LIVE_Q) return;
  const cl = window.claude;
  if (!cl || typeof cl.use !== 'function') { initErpCloud(); return; }
  setSync('connecting');
  let db = null, user = null;
  try { [db, user] = await Promise.all([cl.use('db'), cl.use('user')]); } catch (e) { db = null; }
  if (!db || !user) { setSync('local'); return; }
  let id = null;
  try { id = await user.id(); } catch (e) { id = null; }
  if (!id) { setSync('local'); return; }
  try { Cloud.col = db.collection('data/users/' + id); } catch (e) { setSync('local'); return; }
  const tmo = setTimeout(() => { if (!Cloud.ready) setSync('waiting'); }, 10000);
  Cloud.col.onSnapshot(snap => {
    try { onSnap(snap); } catch (e) { console.warn(e); }
    if (!snap.metadata.fromCache) clearTimeout(tmo);
  }, () => { clearTimeout(tmo); setSync('error'); });
}
function onSnap(snap) {
  let changed = false, sSeen = false;
  const authoritative = !snap.metadata.fromCache;
  const remote = new Set();
  snap.docs.forEach(d => {
    const data = d.data();
    if (!data) return;
    if (d.id === 'settings') {
      sSeen = true;
      const ru = +data.updated || 0;
      if (data.s && ru > (S.updated || 0)) { S = E.normSettings(Object.assign({}, data.s, { updated: ru })); changed = true; }
      else if ((S.updated || 0) > ru && authoritative) Cloud.sDirty = true;
      return;
    }
    if (d.id.slice(0, 2) !== 'p_') return;
    const pid = d.id.slice(2), ru = +data.updated || 0, lp = projects.get(pid);
    remote.add(pid);
    if (!lp || ru > (lp.updated || 0)) {
      if (data.deleted) projects.set(pid, E.normProject({ id: pid, deleted: true, updated: ru }, S));
      else if (data.p) { const np = E.normProject(data.p, S); np.id = pid; np.updated = ru; np.sample = false; np.deleted = false; projects.set(pid, np); }
      changed = true;
    } else if (lp && (lp.updated || 0) > ru && authoritative && !lp.sample) Cloud.dirty.add(pid);
  });
  if (authoritative) {
    if (!snap.partial) {   // tam siyahı: serverdə olmayan yerli layihələr yuxarı göndərilir
      projects.forEach((p, pid) => { if (!remote.has(pid) && !p.sample) Cloud.dirty.add(pid); });
      if (!sSeen && S.updated) Cloud.sDirty = true;
    }
    if (!Cloud.ready) {
      Cloud.ready = true;
      const real = live().filter(p => !p.sample);
      if (real.length) projects.forEach((p, pid) => { if (p.sample) { projects.delete(pid); changed = true; } });
    }
    if (!Cloud.ro) setSync('cloud');
    scheduleFlush();
  }
  if (changed) { REV++; ensureCur(); saveLocal(); renderAll(); }
}
/* ===== ERP serveri bulud kimi: Claude buludu yoxdursa layihələr və ayarlar ERP-də (skaf_api.php?a=cloud) saxlanılır.
   İlk dəfə hamısı gəlir və bu cihazdakı layihələr yuxarı göndərilir, sonra hər 15 saniyədə (və pəncərəyə qayıdanda) yalnız dəyişənlər. ===== */
const ERPC = { seq: 0, full: true, t: 0, busy: false };
function initErpCloud() {
  const c = erpCfg();
  if (!c.url || !c.key) { Cloud.erp = false; setSync('local'); return; }
  if (Cloud.erp) { ERPC.full = true; erpCloudPull(); return; }
  Cloud.erp = true; Cloud.ready = false; Cloud.ro = false; ERPC.full = true; ERPC.seq = 0;
  Cloud.col = { doc: id => ({ set: body => erpCloudPut(id, body) }) };
  setSync('connecting');
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Cloud.erp) erpCloudPull(); });
  window.addEventListener('online', () => { if (Cloud.erp) { erpCloudPull(); scheduleFlush(); } });
  erpCloudPull();
}
function erpPollSoon(ms) { clearTimeout(ERPC.t); ERPC.t = setTimeout(erpCloudPull, ms); }
async function erpCloudPull() {
  if (!Cloud.erp || ERPC.busy) return;
  if (document.hidden && Cloud.ready) { erpPollSoon(15000); return; }
  ERPC.busy = true;
  const full = ERPC.full || !Cloud.ready;
  try {
    const j = await erpFetch('?a=cloud&since=' + (full ? 0 : ERPC.seq));
    ERPC.seq = +j.seq || ERPC.seq; ERPC.full = false;
    const docs = (j.docs || []).map(d => ({ id: d.id, data: () => d.id === 'settings' ? { s: d.data, updated: d.updated } : d.deleted ? { deleted: true, updated: d.updated } : { p: d.data, updated: d.updated } }));
    onSnap({ docs, metadata: { fromCache: false }, partial: !full });
    erpPollSoon(15000);
  } catch (e) {
    setSync(Cloud.ready ? 'error' : 'waiting'); erpPollSoon(Cloud.ready ? 20000 : 8000);
  } finally { ERPC.busy = false; }
}
async function erpCloudPut(id, body) {
  const doc = { id, updated: +body.updated || Date.now(), deleted: !!body.deleted };
  if (!doc.deleted) doc.data = id === 'settings' ? body.s : body.p;
  let j;
  try { j = await erpFetch('?a=cloud', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ docs: [doc], dev: (navigator.platform || '').slice(0, 30) }) }); }
  catch (e) { const er = new Error(e.message); er.code = /böyük|413/.test(e.message) ? 'quota_exceeded' : 'net'; throw er; }
  if ((j.bad || []).includes(id)) { const er = new Error('ERP sənədi qəbul etmədi'); er.code = 'quota_exceeded'; throw er; }
  if ((j.older || []).includes(id)) { ERPC.full = true; erpPollSoon(500); }   // serverdə daha yeni nüsxə var — onu götür
}
function scheduleFlush() { if (!Cloud.col || !Cloud.ready || Cloud.ro) return; clearTimeout(Cloud.t); Cloud.t = setTimeout(flush, 1200); }
async function flush() {
  if (Cloud.busy || Cloud.ro || !Cloud.col) return;
  Cloud.busy = true;
  let failed = false;
  try {
    if (Cloud.sDirty) {
      Cloud.sDirty = false;
      try { await Cloud.col.doc('settings').set({ s: JSON.parse(JSON.stringify(S)), updated: S.updated || Date.now() }); }
      catch (e) { Cloud.sDirty = true; throw e; }
    }
    for (const pid of [...Cloud.dirty]) {
      const p = projects.get(pid);
      Cloud.dirty.delete(pid);
      if (!p || p.sample) continue;
      const body = p.deleted ? { deleted: true, updated: p.updated } : { p: JSON.parse(JSON.stringify(p)), updated: p.updated, deleted: false };
      try { await Cloud.col.doc('p_' + pid).set(body); }
      catch (e) { Cloud.dirty.add(pid); throw e; }
    }
    setSync('cloud');
  } catch (e) {
    failed = true;
    const code = e && e.code;
    if (code === 'invalid_argument') { Cloud.ro = true; setSync('readonly'); }
    else if (code === 'quota_exceeded') { setSync('error'); toast(Cloud.erp ? 'Layihə serverə yazılmadı: çox böyükdür (4 MB-dan artıq). Şəkilləri azaldın.' : 'Bulud yaddaşı doludur — köhnə layihələri silin.'); }
    else { setSync('error'); setTimeout(scheduleFlush, 4000 + Math.random() * 3000); }
  } finally { Cloud.busy = false; }
  if (!failed && (Cloud.dirty.size || Cloud.sDirty)) scheduleFlush();
}

/* ================= Hesablama keşi ================= */
let CC = { key: '', v: null };
// kəsim siyahısının görünüşü: 'mod' — modullar üzrə, qapılar sonda (standart) | 'cab' — modullar üzrə, qapılar içində | 'all' — birləşdirilmiş
function cutMode() { return ui.cutView === 'all' ? false : ui.cutView === 'cab' ? true : 'mod'; }
const CUT_RK = { 1: 'Mətbəxin ümumi detalları (sokol, tac, işıq plankası)', 2: 'Qapılar və fasadlar' };
function cutCabNm(ci) { const c = P().cabinets[ci]; if (!c) return 'Ş' + (ci + 1); const w = E.cabWhere(c); const cm = c.W > 0 ? ' · ' + String(Math.round(c.W) / 10).replace('.', ',') + ' sm' : ''; return 'Ş' + (ci + 1) + ' · ' + c.name + (w && !c.name.toLowerCase().includes(w) ? ' (' + w + ')' : '') + cm; }
// sətrin bölmə başlığı (dəyişəndə) — null: başlıq yoxdur
function cutSecOf(r, st) { const m = cutMode(); if (!m) return null;
  const k = m === 'mod' && r.rk ? 'rk' + r.rk : 'c' + r.ci; if (k === st.k) return null; st.k = k;
  return m === 'mod' && r.rk ? CUT_RK[r.rk] : cutCabNm(r.ci); }
function calc() {
  const p = P();
  const key = REV + ':' + ui.cur + ':' + cutMode();
  if (CC.key === key) return CC.v;
  const cut = E.cutList(p, S, cutMode());
  const nests = E.nestAll(cut, S);
  const cost = E.costing(p, S, cut, nests);
  p.summary = { final: cost.final, parts: cut.total };
  CC = { key, v: { cut, nests, cost } };
  return CC.v;
}
const sheetsOf = n => n.sheets.length + n.over.length;

/* ================= Çəkmə: qələmlər ================= */
const TOK = { line: 'ink', muted: 'mut' };
const cssCol = c => c === 'none' ? 'none' : c[0] === '#' ? c : 'var(--' + (TOK[c] || c) + ')';
const PAL = { stone: '#d9d4cb', warn: '#c42b1c', glass: '#d6ecf5', ink: '#1b1c1e', board: '#e8d6b3', inner: '#ffffff', sel: '#ffffff', front: '#f5efe3', door: '#4f5964', metal: '#8a9098', dim: '#3a3c40', mut: '#66686d', acc: '#ffc61a', accink: '#1b1c1e', chip: '#ffffff', waste: '#f1ede5', hatch: '#dcd5c7',
  'cat-carcass': '#e8d6b3', 'cat-shelf': '#f2e5c9', 'cat-front': '#cfe0ec', 'cat-drawer': '#dfeacf', 'cat-back': '#e6d2b8', 'cat-plinth': '#ddd6ca' };
const palCol = c => c && c[0] === '#' ? c : PAL[TOK[c] || c] || '#000';
const f1 = v => Math.round(v * 10) / 10;
let penN = 0;
function svgPen() {
  const out = [], id = 'h' + (++penN);
  let hatch = false;
  const st = o => o.stroke && o.stroke !== 'none' ? ` stroke="${cssCol(o.stroke)}" stroke-width="${f1(o.sw || 1)}"${o.dash ? ` stroke-dasharray="${o.dash.join(' ')}"` : ''}${o.cap ? ` stroke-linecap="${o.cap}"` : ''}` : '';
  return {
    out,
    defs: () => hatch ? `<defs><pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="var(--waste)"/><line x1="0" y1="0" x2="0" y2="9" stroke="var(--hatch)" stroke-width="2.4"/></pattern></defs>` : '',
    hits: [],
    hit(x, y, w, h, key) { const mw = Math.max(w, 20), mh = Math.max(h, 20); this.hits.push(`<rect class="pt" data-part="${esc(key)}" x="${f1(x - (mw - w) / 2)}" y="${f1(y - (mh - h) / 2)}" width="${f1(mw)}" height="${f1(mh)}" fill="transparent"/>`); },
    rect(x, y, w, h, o) { if (o.hatch) hatch = true; out.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(Math.max(0, w))}" height="${f1(Math.max(0, h))}" fill="${o.hatch ? 'url(#' + id + ')' : cssCol(o.fill || 'none')}"${st(o)}${o.sec !== undefined ? ` data-sec="${o.sec}" class="hit"` : ''}/>`); },
    line(x1, y1, x2, y2, o) { out.push(`<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}"${st(o)}/>`); },
    poly(pts, o) { out.push(`<polyline points="${pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ')}" fill="${cssCol(o.fill || 'none')}"${st(o)}/>`); if (o.part && this.hits) this.hits.push(`<polyline class="pt" data-part="${esc(o.part)}" points="${pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ')}" fill="transparent" stroke="transparent" stroke-width="16"/>`); },
    circle(x, y, r, o) { out.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${cssCol(o.fill || 'none')}"${st(o)}/>`); },
    text(x, y, s, o) { out.push(`<text x="${f1(x)}" y="${f1(y)}" font-size="${f1(o.size)}" font-weight="${o.weight || 500}"${o.halo ? ' stroke="var(--bg)" stroke-width="3" stroke-linejoin="round" paint-order="stroke"' : ''} fill="${cssCol(o.fill || 'ink')}" text-anchor="${o.anchor === 'middle' ? 'middle' : o.anchor === 'end' ? 'end' : 'start'}"${o.baseline === 'middle' ? ' dominant-baseline="central"' : ''}${o.rot ? ` transform="rotate(${o.rot} ${f1(x)} ${f1(y)})"` : ''} style="font-stretch:88%">${esc(s)}</text>`); },
  };
}
const FONT = '"Archivo","Segoe UI",Roboto,Helvetica,Arial,sans-serif';
function canvasPen(ctx, scale) {
  let pat = null;
  const st = o => {
    if (!o.stroke || o.stroke === 'none') return false;
    ctx.strokeStyle = palCol(o.stroke); ctx.lineWidth = o.sw || 1; ctx.setLineDash(o.dash ? o.dash.map(d => d * scale) : []); ctx.lineCap = o.cap || 'butt';
    return true;
  };
  const hatch = () => {
    const c = document.createElement('canvas'), n = Math.round(12 * scale); c.width = n; c.height = n;
    const x = c.getContext('2d'); x.fillStyle = PAL.waste; x.fillRect(0, 0, n, n); x.strokeStyle = PAL.hatch; x.lineWidth = 2 * scale;
    x.beginPath(); x.moveTo(-n, n); x.lineTo(n, -n); x.moveTo(0, n * 2); x.lineTo(n * 2, 0); x.moveTo(-n / 2, n * 1.5); x.lineTo(n * 1.5, -n / 2); x.stroke();
    return ctx.createPattern(c, 'repeat');
  };
  return {
    rect(x, y, w, h, o) {
      if (o.hatch) { pat = pat || hatch(); ctx.fillStyle = pat; ctx.fillRect(x, y, w, h); }
      else if (o.fill && o.fill !== 'none') { ctx.fillStyle = palCol(o.fill); ctx.fillRect(x, y, w, h); }
      if (st(o)) ctx.strokeRect(x, y, w, h);
    },
    line(x1, y1, x2, y2, o) { if (!st(o)) return; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); },
    poly(pts, o) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); if (o.fill && o.fill !== 'none') { ctx.fillStyle = palCol(o.fill); ctx.fill(); } if (st(o)) ctx.stroke(); },
    circle(x, y, r, o) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); if (o.fill && o.fill !== 'none') { ctx.fillStyle = palCol(o.fill); ctx.fill(); } if (st(o)) ctx.stroke(); },
    text(x, y, s, o) {
      ctx.save(); ctx.setLineDash([]); ctx.fillStyle = palCol(o.fill || 'ink'); ctx.font = `${o.weight || 500} ${o.size}px ${FONT}`;
      ctx.textAlign = o.anchor === 'middle' ? 'center' : o.anchor === 'end' ? 'right' : 'left';
      ctx.textBaseline = o.baseline === 'middle' ? 'middle' : 'alphabetic';
      ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot * Math.PI / 180);
      if (o.halo) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = o.size * 0.32; ctx.lineJoin = 'round'; ctx.strokeText(s, 0, 0); }
      ctx.fillText(s, 0, 0); ctx.restore();
    },
  };
}

/* ön görünüşün yerləşdirilməsi (mm → px, y yuxarı) */
function layoutFront(fp, Wpx, Hpx, pen, opt) {
  opt = opt || {};
  const s = opt.scale || 1;
  const hasR = fp.dims.some(d => d.side === 'right');
  const m = opt.compact ? { l: 6, r: 6, t: 6, b: 6 } : { l: 42 * s, r: (hasR ? 42 : 12) * s, t: 34 * s, b: 38 * s };
  const k = Math.min((Wpx - m.l - m.r) / fp.w, (Hpx - m.t - m.b) / fp.h);
  opt.k = k;
  opt.ox = m.l + (Wpx - m.l - m.r - fp.w * k) / 2; opt.x0 = fp.x0 || 0; opt.oy = m.t + (Hpx - m.t - m.b - fp.h * k) / 2; opt.fh = fp.h;
  const ox = m.l + (Wpx - m.l - m.r - fp.w * k) / 2, oy = m.t + (Hpx - m.t - m.b - fp.h * k) / 2;
  const x0 = fp.x0 || 0;
  const X = x => ox + (x - x0) * k, Y = y => oy + (fp.h - y) * k;
  const labels = [], boxes = [], fronts = [];
  fp.prims.forEach(p => {
    switch (p.t) {
      case 'rect': pen.rect(X(p.x), Y(p.y + p.h), p.w * k, p.h * k, Object.assign({}, p, { sw: (p.sw || 1) * s, dash: p.dash && p.dash.map(d => d * s) })); if (p.part && pen.hit && !opt.compact) pen.hit(X(p.x), Y(p.y + p.h), p.w * k, p.h * k, p.part); if (p.hnd) boxes.push([X(p.x) - 2, Y(p.y + p.h) - 2, X(p.x + p.w) + 2, Y(p.y) + 2]); break;
      case 'line': pen.line(X(p.x1), Y(p.y1), X(p.x2), Y(p.y2), Object.assign({}, p, { sw: (p.sw || 1) * s })); break;
      case 'circle': { const rr = p.mm ? p.r * k : p.r * s; pen.circle(X(p.x), Y(p.y), rr, Object.assign({}, p, { sw: (p.sw || 1) * s })); if (p.hnd) boxes.push([X(p.x) - rr - 2, Y(p.y) - rr - 2, X(p.x) + rr + 2, Y(p.y) + rr + 2]); break; }
      case 'poly': pen.poly(p.pts.map(q => [X(q[0]), Y(q[1])]), Object.assign({}, p, { sw: (p.sw || 1) * s, dash: p.dash && p.dash.map(d => d * s) })); break;
      case 'text': {
        if (opt.compact) break;
        const sz = p.size * s;
        if (p.fitH !== undefined && (p.fitH * k < sz + 6 * s || p.fitW * k < TW(p.s, sz) + 8 * s)) break;
        labels.push({ pri: 1, fixed: true, x: X(p.x), y: Y(p.y), s: p.s, size: sz, fill: p.fill, weight: 500, fw: (p.fitW || 0) * k, fh: (p.fitH || 0) * k });
        break;
      }
      case 'plabel': if (!opt.compact) { labels.push(Object.assign({ px: X(p.x), py: Y(p.y + p.h), pw: p.w * k, ph: p.h * k }, p)); if (p.kind === 'front') fronts.push([X(p.x), Y(p.y + p.h), X(p.x + p.w), Y(p.y)]); } break;
      case 'badge': {
        const cx = X(p.x) + p.dx * s, cy = Y(p.y) + p.dy * s;
        if ((p.w || 0) * k < 24 * s) break;
        boxes.push([cx - 11 * s, cy - 11 * s, cx + 11 * s, cy + 11 * s]);
        pen.circle(cx, cy, 10 * s, { fill: p.sel ? 'acc' : 'chip', stroke: 'line', sw: 1 * s });
        pen.text(cx, cy + 0.5 * s, p.s, { size: 12 * s, weight: 700, fill: p.sel ? 'accink' : 'ink', anchor: 'middle', baseline: 'middle' });
        break;
      }
      case 'arrow': {
        const cx = X(p.x), cy = Y(p.y), L = p.len * k / 2, a = 5 * s, o = { stroke: p.stroke, sw: 1.3 * s };
        if (L < 8) break;
        pen.line(cx - L, cy, cx + L, cy, o);
        pen.poly([[cx - L + a, cy - a], [cx - L, cy], [cx - L + a, cy + a]], o);
        pen.poly([[cx + L - a, cy - a], [cx + L, cy], [cx + L - a, cy + a]], o);
        break;
      }
    }
  });
  placeLabels(pen, labels, boxes, s, Wpx, Hpx, fronts);
  if (!opt.compact) fp.dims.forEach(d => dimLine(pen, d, X, Y, s));
  return { k, X, Y };
}
// Ölçü yazılarını bir-birinin üstünə düşmədən yerləşdirir: hər yazı üçün bir neçə yer yoxlanır, boş olan seçilir
function placeLabels(pen, labels, boxes, s, Wpx, Hpx, fronts) {
  const ov = (b, o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1];
  const pad = 1.5 * s;
  labels.sort((a, b) => a.pri - b.pri).forEach(l => {
    const hit = b => b[0] < 1 || b[1] < 1 || b[2] > Wpx - 1 || b[3] > Hpx - 1 || boxes.some(o => ov(b, o)) || (!l.fixed && l.kind !== 'front' && l.kind !== 'in' && (fronts || []).some(o => ov(b, o)));
    if (l.fixed) {
      const tw = TW(l.s, l.size), bx = (x, y) => [x - tw / 2 - pad, y - l.size / 2 - pad, x + tw / 2 + pad, y + l.size / 2 + pad];
      const dx = Math.max(0, (l.fw - tw) / 2 - 4 * s), dy = Math.max(0, (l.fh - l.size) / 2 - 4 * s);
      const cand = [[0, 0], [0, -Math.min(dy, l.size * 1.4)], [0, Math.min(dy, l.size * 1.4)], [-Math.min(dx, tw), 0], [Math.min(dx, tw), 0], [-dx, -dy * 0.6], [dx, dy * 0.6]].map(([a, b]) => [l.x + a, l.y + b]);
      const c = cand.find(([x, y]) => !hit(bx(x, y))) || cand[0];
      boxes.push(bx(c[0], c[1])); pen.text(c[0], c[1], l.s, { size: l.size, fill: l.fill, anchor: 'middle', baseline: 'middle', weight: l.weight }); return;
    }
    const { px, py, pw, ph } = l;
    for (const size of [10.5 * s, 9.5 * s, 8.5 * s]) {
      const tw = TW(l.s, size), cands = [];
      const H = (x, y) => cands.push({ x, y, rot: 0, b: [x - tw / 2 - pad * 3, y - size / 2 - pad, x + tw / 2 + pad * 3, y + size / 2 + pad] });
      const V = (x, y) => cands.push({ x, y, rot: -90, b: [x - size / 2 - pad, y - tw / 2 - pad, x + size / 2 + pad, y + tw / 2 + pad] });
      const fx = [0.5, 0.3, 0.7, 0.16, 0.84], fy = [0.5, 0.32, 0.68, 0.18, 0.82];
      if (l.kind === 'in' || l.kind === 'front') {
        const vert = ph > pw * 1.15;
        if (vert && tw <= ph - 6 * s && size + 4 * s <= pw) fy.forEach(f => V(px + pw / 2, py + ph * f));
        if (tw <= pw - 6 * s && size + 3 * s <= ph) (l.kind === 'front' ? [0.3, 0.72, 0.5] : fy).forEach(g => fx.forEach(f => H(px + pw * f, py + ph * g)));
      } else if (l.kind === 'above' || l.kind === 'below') {
        if (tw <= pw - 4 * s) { const yA = py - size / 2 - 2 * s, yB = py + ph + size / 2 + 2 * s; (l.kind === 'above' ? [yA] : [yB, yA]).forEach(y => fx.forEach(f => H(px + pw * f, y))); }
      } else if (l.kind === 'side') {
        if (tw <= ph - 6 * s) {
          if (pw >= size + 3 * s) fy.forEach(f => V(px + pw / 2, py + ph * f));
          const xr = px + pw + size / 2 + 2 * s, xl = px - size / 2 - 2 * s;
          (l.pref === 'l' ? [xl, xr] : [xr, xl]).forEach(x => fy.forEach(f => V(x, py + ph * f)));
        }
      }
      const c = cands.find(q => !hit(q.b));
      if (c) { boxes.push(c.b); pen.text(c.x, c.y, l.s, { size, fill: 'dim', anchor: 'middle', baseline: 'middle', weight: 600, rot: c.rot || 0, halo: true }); return; }
    }
  });
}
function dimLine(pen, d, X, Y, s) {
  const off = 17 * s, t = 4 * s, sz = 13 * s, o = { stroke: 'dim', sw: 1 * s }, ot = { stroke: 'dim', sw: 1.5 * s };
  if (d.side === 'top' || d.side === 'bottom') {
    const up = d.side === 'top', y0 = Y(d.at), y = up ? y0 - off : y0 + off, x1 = X(d.a), x2 = X(d.b);
    pen.line(x1, y0 + (up ? -3 : 3) * s, x1, y + (up ? -4 : 4) * s, o);
    pen.line(x2, y0 + (up ? -3 : 3) * s, x2, y + (up ? -4 : 4) * s, o);
    pen.line(x1, y, x2, y, o);
    pen.line(x1 - t, y + t, x1 + t, y - t, ot); pen.line(x2 - t, y + t, x2 + t, y - t, ot);
    let size = sz; const tw = TW(d.s, sz);
    if (tw > x2 - x1 - 4 * s) size = Math.max(10 * s, sz * (x2 - x1 - 4 * s) / tw);
    pen.text((x1 + x2) / 2, up ? y - 5 * s : y + 5 * s + size * 0.9, d.s, { size, weight: 650, fill: 'ink', anchor: 'middle' });
  } else {
    const left = d.side === 'left', x0 = X(d.at), x = left ? x0 - off : x0 + off, y1 = Y(d.a), y2 = Y(d.b);
    pen.line(x0 + (left ? -3 : 3) * s, y1, x + (left ? -4 : 4) * s, y1, o);
    pen.line(x0 + (left ? -3 : 3) * s, y2, x + (left ? -4 : 4) * s, y2, o);
    pen.line(x, y1, x, y2, o);
    pen.line(x - t, y1 + t, x + t, y1 - t, ot); pen.line(x - t, y2 + t, x + t, y2 - t, ot);
    let size = sz; const tw = TW(d.s, sz), len = Math.abs(y1 - y2);
    if (tw > len - 4 * s) size = Math.max(10 * s, sz * (len - 4 * s) / tw);
    pen.text(left ? x - 5 * s : x + 5 * s + size * 0.9, (y1 + y2) / 2, d.s, { size, weight: 650, fill: 'ink', anchor: 'middle', rot: -90 });
  }
}
/* list xəritəsinin yerləşdirilməsi (mm → px, y aşağı) */
function layoutSheet(sp, Wpx, pen, opt) {
  opt = opt || {};
  const s = opt.scale || 1;
  const k = (Wpx - 2) / sp.w;
  const X = x => 1 + x * k, Y = y => 1 + y * k;
  sp.prims.forEach(p => {
    if (p.t === 'rect') pen.rect(X(p.x), Y(p.y), p.w * k, p.h * k, Object.assign({}, p, { sw: (p.sw || 1) * s, dash: p.dash && p.dash.map(d => d * s) }));
    else if (p.t === 'label') {
      const bx = X(p.x), by = Y(p.y), bw = p.w * k, bh = p.h * k, cx = bx + bw / 2, cy = by + bh / 2, pad = 2 * s;
      if (p.ew !== undefined) {   // kəsim xəritəsi: hər tərəfin ölçüsü öz kənarında (yuxarı — en, sol — hündürlük), kromka xətləri, nömrə və ad ortada
        if (p.ed) { const ins = 2.6 * s, sg = [[bx + ins, by + ins, bx + bw - ins, by + ins], [bx + ins, by + bh - ins, bx + bw - ins, by + bh - ins], [bx + ins, by + ins, bx + ins, by + bh - ins], [bx + bw - ins, by + ins, bx + bw - ins, by + bh - ins]];
          p.ed.forEach((t, j) => { const q = t > 0 && xEdgeSt(t); if (q) pen.line(sg[j][0], sg[j][1], sg[j][2], sg[j][3], { stroke: q[1], sw: q[2] * 0.75 * s, dash: q[3] ? q[3].split(' ').map(v => v * 0.75) : null }); }); }
        const ew = String(p.ew), eh = String(p.eh), pd = p.ed ? 5.5 * s : pad, ok = e => bw >= TW(ew, e) + 2 * pd && bh >= TW(eh, e) + 2 * pd && bw >= 2 * e + pd && bh >= 2 * e + pd;
        let es = 11 * s; while (es > 5.5 * s && !ok(es)) es -= 0.5 * s;
        const has = ok(es), ox = has ? es + pd : 0, oy = has ? es + pd : 0;
        if (has) { pen.text(cx, by + pd + es / 2, ew, { size: es, weight: 650, anchor: 'middle', baseline: 'middle' }); pen.text(bx + pd + es / 2, cy, eh, { size: es, weight: 650, anchor: 'middle', baseline: 'middle', rot: -90 }); }
        const iw = bw - ox - pd, ih = bh - oy - pd, ms0 = Math.max(0, Math.min(13 * s, ih * 0.75, iw / (String(p.main).length * 0.6 + 0.3))), ms2 = Math.min(13 * s, bh * 0.6), nm = p.nm || '';
        if (has && ms0 < 10 * s && ms2 > ms0 && bw / 2 + TW(ew, es) / 2 + TW(p.main, ms2) + 3 * pd < bw) {   // nazik detal: nömrə sağda, ad solda
          pen.text(bx + bw - pd - TW(p.main, ms2) / 2, cy, p.main, { size: ms2, weight: 750, anchor: 'middle', baseline: 'middle' });
          const hv = bh - oy - pd, room2 = bw - 2 * pd - TW(p.main, ms2) - ox - pd, f3 = Math.min(10 * s, hv * 0.85, room2 / (nm.length * 0.56 + 0.2));
          if (nm && f3 >= 6.5 * s) pen.text(bx + ox + pd * 0.3, by + oy + hv / 2, nm, { size: f3, weight: 500, anchor: 'start', baseline: 'middle' });
          else { const room = bw / 2 - TW(ew, es) / 2 - ox - 2 * pd, f2 = Math.min(10 * s, bh * 0.45, room / (nm.length * 0.56 + 0.2));
            if (nm && f2 >= 6 * s) pen.text(bx + ox + pd * 0.5, cy + es * 0.25, nm, { size: f2, fill: 'muted', anchor: 'start', baseline: 'middle' }); }
          return; }
        if (ms0 >= 5 * s) { let ms = ms0; const icx = bx + ox + iw / 2, icy = by + oy + ih / 2, nf = Math.min(10.5 * s, Math.max(ih * 0.3, 7 * s), iw / (nm.length * 0.56 + 0.4));
          if (nm && nf >= 6.5 * s && ih < ms + nf * 1.25 && ih - nf * 1.25 >= 7 * s) ms = ih - nf * 1.25;   // ad sığsın deyə nömrəni bir az kiçilt
          const showN = nm && nf >= 6.5 * s && ih >= ms + nf * 1.25, hT = ms + (showN ? nf * 1.25 : 0), y0 = icy - hT / 2;
          pen.text(icx, y0 + ms / 2, p.main, { size: ms, weight: 750, anchor: 'middle', baseline: 'middle' });
          if (showN) pen.text(icx, y0 + ms + nf * 0.7, nm, { size: nf, weight: 500, anchor: 'middle', baseline: 'middle' }); }
        return; }
      const ms = 13 * s, ss = 11.5 * s;
      const mw = TW(p.main, ms) + 4 * s, sw = TW(p.sub, ss) + 6 * s;
      if (bw >= mw && bh >= ms + 4 * s) {
        if (bh >= ms + ss + 12 * s && bw >= sw) {
          pen.text(cx, cy - ss * 0.55, p.main, { size: ms, weight: 750, anchor: 'middle', baseline: 'middle' });
          pen.text(cx, cy + ms * 0.62, p.sub, { size: ss, fill: 'muted', anchor: 'middle', baseline: 'middle' });
        } else if (bw >= mw + sw + 6 * s) {
          pen.text(cx - sw / 2, cy, p.main, { size: ms, weight: 750, anchor: 'middle', baseline: 'middle' });
          pen.text(cx + mw / 2, cy, p.sub, { size: ss, fill: 'muted', anchor: 'middle', baseline: 'middle' });
        } else if (bh >= sw + mw + 6 * s && bw >= ss + 6 * s) {
          pen.text(cx, cy, p.main + '  ' + p.sub, { size: ss, weight: 650, anchor: 'middle', baseline: 'middle', rot: -90 });
        } else pen.text(cx, cy, p.main, { size: ms, weight: 750, anchor: 'middle', baseline: 'middle' });
      } else if (bh >= mw && bw >= ms * 0.9) pen.text(cx, cy, p.main, { size: Math.min(ms, bw * 0.9), weight: 750, anchor: 'middle', baseline: 'middle', rot: -90 });
    } else if (p.t === 'grain') {
      const x = X(p.x), y = Y(p.y) + 8 * s, L = 46 * s;
      pen.line(x - L, y, x - 6 * s, y, { stroke: 'muted', sw: 1.4 * s });
      pen.poly([[x - 12 * s, y - 4 * s], [x - 6 * s, y], [x - 12 * s, y + 4 * s]], { stroke: 'muted', sw: 1.4 * s });
      pen.text(x - L - 6 * s, y + 4 * s, 'tekstura', { size: 11.5 * s, fill: 'muted', anchor: 'end' });
    }
  });
  return { h: sp.h * k + 2 };
}

/* ================= Ümumi render ================= */
function renderAll() {
  ensureCur();
  if (P() && HIST.pid !== P().id) histCommit(); histBtns();
  renderTop();
  renderView();
  if (!$('#shProjects').hidden) renderProjects();
  render3DTools();
  mark3D();
}
function renderTop() {
  const p = P();
  $('#pTitle').textContent = p.customer.name || 'Adsız layihə';
  const st = E.STATUSES.find(s => s.id === p.status);
  $('#pSub').textContent = [st ? st.label : '', cabCount(p) + ' şkaf', p.summary ? money(p.summary.final) : ''].filter(Boolean).join(' · ');
  try { renderCustSummary(); } catch (e) { /* yox */ }
}
const TABS = ['olcu', '3d', 'kesim', 'xerite', 'hesab'];
function setTab(t) {
  if (!TABS.includes(t)) t = 'olcu';
  ui.tab = t;
  $$('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + t));
  $('#main').style.overflow = t === '3d' ? 'hidden' : '';
  $('#main').scrollTop = 0;
  renderView();
  placeViewer();
  saveLocal();
}
function renderView() {
  const fn = { olcu: renderOlcu, kesim: renderKesim, xerite: renderXerite, hesab: renderHesab }[ui.tab];
  try { if (fn) fn(); } catch (e) { viewError(e, ui.tab); }
  try { render3DTools(); } catch (e) { logErr(e, '3dtools'); }
}
// Ekran hissəsi çəkilə bilməsə: ağ ekran əvəzinə xətanın mətni və çıxış yolları
function viewError(e, where) {
  logErr(e, 'view:' + where);
  console.error(e);
  const host = where === 'olcu' ? $('#cabArea') : $('#v-' + where);
  if (!host) return;
  const msg = String((e && e.message) || e), st = String((e && e.stack) || '').split('\n').slice(1, 3).join(' ').replace(/https?:\/\/[^ )]*\/js\//g, '').slice(0, 220);
  const box = document.createElement('div');
  box.className = 'card verr';
  box.innerHTML = `<b>Bu hissəni göstərmək olmadı</b>
    <p class="info" style="margin:6px 0">Məlumatlarınız yerindədir. Aşağıdakı mətni kopyalayıb göndərin ki, səbəbini düzəldim.</p>
    <pre>${esc(where + ': ' + msg + (st ? '\n' + st : ''))}</pre>
    <div class="row"><button type="button" class="btn pri" data-act="errCopy">Xətanı kopyala</button><button type="button" class="btn" data-act="viewRetry">Yenidən cəhd et</button>${where === 'olcu' ? '<button type="button" class="btn" data-act="viewSafe">Sadə görünüşə keç</button>' : ''}<button type="button" class="btn ghost" data-tab="olcu">Ölçüyə qayıt</button></div>`;
  if (where === 'olcu') { host.innerHTML = ''; host.appendChild(box); }
  else { const old = host.querySelector('.verr'); if (old) old.remove(); host.prepend(box); }
}

/* ================= Ölçü ================= */
function renderOlcu() {
  const p = P();
  antFixOnce(p); antSync(p);
  $('#sampleNote').hidden = !p.sample;
  renderCust();
  renderChips();
  renderCabArea();
}
function renderCustSummary() {
  const p = P(), c = p.customer;
  const t = $('#btnCustTitle') || document.querySelector('.top .ttl');
  if (t) t.title = [c.name, c.phone, c.address].filter(Boolean).join(' · ') || 'Müştəri məlumatını yazın';
}
function renderCust() {
  const p = P(), c = p.customer;
  renderCustSummary();
  $('#custForm').innerHTML = `
    <label class="fld"><span>Ad, soyad</span><input class="inp" id="f-cname" data-k="p.customer.name" value="${esc(c.name)}" autocomplete="off" placeholder="Müştərinin adı"></label>
    <div class="grid2">
      <label class="fld"><span>Telefon</span><input class="inp" id="f-cphone" type="tel" inputmode="tel" data-k="p.customer.phone" value="${esc(c.phone)}" placeholder="+994"></label>
      <label class="fld"><span>Ölçü tarixi</span><input class="inp" id="f-mdate" type="date" data-k="p.measureDate" value="${esc(p.measureDate)}"></label>
    </div>
    <label class="fld"><span>Ünvan</span><input class="inp" id="f-addr" data-k="p.customer.address" value="${esc(c.address)}" autocomplete="off"></label>
    <div class="fld"><span>Status</span><div class="seg" role="group" aria-label="Status">${E.STATUSES.map(s => `<button type="button" data-set="p.status" data-v="${s.id}" aria-pressed="${p.status === s.id}">${s.label}</button>`).join('')}</div></div>
    <label class="fld"><span>Təhvil tarixi</span><input class="inp" id="f-ddate" type="date" data-k="p.dueDate" value="${esc(p.dueDate)}"></label>
    <label class="fld"><span>Qeyd</span><textarea class="inp" id="f-note" data-k="p.customer.note" rows="2" placeholder="Divarın əyriliyi, rozetka, boru…">${esc(c.note)}</textarea></label>
    ${erpLinkHTML(p)}`;
}
function renderChips() {
  const p = P();
  $('#cabChips').innerHTML = p.cabinets.map((c, i) => `<span class="chipw${i === ui.cab && !ui.all ? ' sel' : ''}"><button type="button" class="chip" data-act="cab" data-i="${i}" aria-pressed="${i === ui.cab && !ui.all}" title="${c.pin ? 'Sabitlənib' : 'Sürüşdürüb yerini dəyişin (Alt + ← / →)'}"><b>${c.pin ? PIN_SVG : ''}${esc(c.name)}</b><span>${fmt(c.W)}×${fmt(c.H)}×${fmt(c.D)}</span></button>${i === ui.cab && !ui.all ? `<button type="button" class="chipx chipc" data-act="cabCopyI" data-i="${i}" aria-label="${esc(c.name)} — kopyala (variant)" title="Kopyala — variant kimi">${ICO.copy}</button>` : ''}<button type="button" class="chipx" data-act="delCabI" data-i="${i}" aria-label="${esc(c.name)} — sil" title="Sil">×</button></span>`).join('')
    + `<button type="button" class="chip add" data-act="addCabSheet">${ICO.plus} Şkaf</button>`
    + (p.cabinets.length > 1 ? `<button type="button" class="chip allchip" data-all-on="1" aria-pressed="${!!ui.all}"><b>Bütün şkaflar</b><span>${p.cabinets.length} şkaf</span></button>` : '');
  renderKvarSlot();
}
// «Görünüşü dəyişdir — variantlar» — modulların siyahısının (çiplərin) altında, hansı şkaf seçilsə də görünür
function renderKvarSlot() {
  const el = $('#kvarSlot'); if (!el) return; const p = P(), c0 = p.cabinets.find(c => c.kis && c.pw >= 0), key = p.id + ':' + REV + ':' + (c0 ? 1 : 0);
  if (el.dataset.k === key) return; el.dataset.k = key;
  el.innerHTML = c0 ? kitVarBoxHTML(c0) : '';
}
// köhnə mətbəx: penalın üstündəki antresol penal dərinliyində deyilsə — bir dəfə düzəldilir
function antFixOnce(p) {
  if (!p || !(p.plan && p.plan.on) || !p.cabinets.some(c => E.kitRoleOf(c) === 'ant' && !c.kantT && !c.kantChk)) return;
  let ch = 0;
  p.cabinets.forEach((c, i) => { if (E.kitRoleOf(c) !== 'ant' || c.kantT || c.kantChk) return;
    try { const r = E.kitchenModRebuild(p, S, i, kitModO(c), {}); if (r.ok && r.cab.kantT) { p.cabinets[i] = r.cab; ch++; } else c.kantChk = true; } catch (e) { c.kantChk = true; } });
  if (ch) { touchP(p); mark3D(); setTimeout(() => toast('Penalın üstündəki ' + ch + ' antresol penal dərinliyinə gətirildi'), 300); }
}
// penalın üstündəki antresol penalla birlikdə: eni və yeri eyni; penal tavana qədər olanda üstündəki antresol silinir,
// tavandan aşağı salınanda (antresol rejimində) üstünə antresol qoyulur — antresol sırası sürüşüb divardan çıxmasın
function antSync(p) {
  if (!p || !(p.plan && p.plan.on)) return;
  const key = p.id + ':' + REV; if (ui.antRev === key) return; ui.antRev = key;
  if (!p.cabinets.some(c => E.kitRoleOf(c) === 'ant')) return;
  let ch = 0;
  for (let pass = 0; pass < 4; pass++) {
    let L; try { L = E.computePlanLayout(p, S); } catch (e) { return; }
    const ov = (a, t) => Math.min(a.s + a.W, t.s + t.W) - Math.max(a.s, t.s);
    const talls = L.items.filter(t => t.wi >= 0 && (t.lv === 'both' || (t.lv === 'up' && E.kitRoleOf(p.cabinets[t.i]) === 'fridge'))), ants = L.items.filter(a => a.lv === 'ant');   // soyuducu üstü qutu da penal kimi
    const isT = a => !!p.cabinets[a.i].kantT;
    let did = false;
    // 1) penalın üstündə olmayan «penal antresolu» — artıqdır (penal tavana qədər olub və ya yox olub)
    const orphan = ants.filter(a => isT(a) && !talls.some(t => t.wi === a.wi && ov(a, t) > a.W * 0.5));
    if (orphan.length) { const ids = new Set(orphan.map(a => p.cabinets[a.i].id)); p.cabinets = p.cabinets.filter(c => !ids.has(c.id)); ch += orphan.length; continue; }
    for (const t of talls) {
      const A = ants.filter(a => a.wi === t.wi && isT(a) && ov(a, t) > a.W * 0.5);
      if (!A.length) {
        // 2) penalın üstündə antresol yoxdur (antresol rejimində) — qoyulur
        if (!(p.kit && p.kit.ant && p.kit.ant.on)) continue;
        const tc = p.cabinets[t.i], top = t.y1;
        const tpl = p.cabinets.find(c => E.kitRoleOf(c) === 'ant'); if (!tpl || Math.abs((tpl.elev || 0) - top) > 60) continue;
        const nc = JSON.parse(JSON.stringify(tpl)); nc.id = E.uid(); nc.W = t.W; nc.kantT = true; nc.D = (p.kit && p.kit.baseD) || tc.D; nc.pgap = 0; delete nc.pin; delete nc.kantChk;
        p.cabinets.splice(t.i + 1, 0, E.normCabinet(nc, S)); ch++; did = true; break;
      }
      // 3) eni və yeri penalla eyni olsun
      const a = A[0], c = p.cabinets[a.i];
      if (Math.abs(a.W - t.W) > 0.5) { c.W = Math.round((c.W + (t.W - a.W)) * 2) / 2; ch++; did = true; }
      if (a.off < t.off - 0.5) { c.pgap = Math.round(((c.pgap || 0) + (t.off - a.off)) * 2) / 2; ch++; did = true; }
      if (did) break;
    }
    if (!did) break;
  }
  if (ch) { touchP(p); ui.antRev = p.id + ':' + REV; mark3D(); }
}
// Heç bir şkaf seçilməyəndə (boş yerə toxunanda): bütün şkaflara aid ayarlar; şkaf seçiləndə — onun öz ayarları
function allOn() { ui.all = true; ui.part = null; ui.hl = null; ui.scope = 'all'; closeSheets(); renderChips(); renderCabArea(); render3DTools(); V.fitKey = ''; mark3D(); saveLocal(); }
// «bütün şkaflar» — dəhliz, qarderob, moydadır, TV, masa, loft da daxil; tutacaq yalnız qapısı/siyirməsi olanlara
function hasHandles(c) { if (!E.isFreeKind(c.kind)) return true; try { return E.build(c, S).parts.some(p => p.fhw === 'door' || p.fhw === 'drawer'); } catch (e) { return false; } }
function allVal(get) { const v = P().cabinets.map(get), u = [...new Set(v.map(x => JSON.stringify(x)))]; return u.length === 1 ? v[0] : undefined; }
function allHTML() {
  const p = P(), cabs = p.cabinets, kit = cabs.some(c => c.kis), ants = cabs.filter(c => E.kitRoleOf(c) === 'ant');
  const opt = (sel) => `${sel === undefined ? '<option value="" selected>— qarışıq —</option>' : ''}${S.materials.map(m => `<option value="${esc(m.id)}"${m.id === sel ? ' selected' : ''}>${esc(m.name)} · ${fmt(m.t)} mm</option>`).join('')}`;
  const seg = (k, cur, items) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => `<button type="button" data-all="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  const pushAnt = p.kit && p.kit.ant && p.kit.ant.handle === 'push';
  const hcab = cabs.filter(c => hasHandles(c) && !(pushAnt && E.kitRoleOf(c) === 'ant'));
  const hs = [...new Set(hcab.map(c => { const h = E.normHandle(c.handle); return h.none ? 'none' : h.id; }))], hcur = hs.length === 1 ? hs[0] : '';
  const fs = [...new Set(hcab.map(c => E.normHandle(c.handle).fin || ''))], fcur = fs.length === 1 ? fs[0] : '';
  let h = `<div class="card allbox"><div class="allhead"><b>Bütün şkaflar</b><span class="info">${cabs.length} şkaf · burada dəyişən hər şey hamısına tətbiq olunur. Bir şkafın öz ayarları üçün onu siyahıdan və ya 3D-də seçin.</span></div>
    <h3 class="kith">Material</h3>
    ${allMatHTML('body', 'Korpus (içi, yanlar)', allVal(c => c.body), opt)}
    ${doorColHTML()}
    <details class="mpall"><summary>Arxa divar və siyirmə dibi</summary><label class="fld"><span>Arxa divar və siyirmə dibi</span><select class="inp" data-all="back">${opt(allVal(c => c.back))}</select></label></details>
    ${(() => { const wts = cabs.filter(c => c.worktop && c.worktop.on); if (!wts.length) return ''; const cur = (() => { const u = [...new Set(wts.map(c => c.worktop.col))]; return u.length === 1 ? u[0] : ''; })();
      return `<h3 class="kith">Dəzgah (iş səthi)</h3><div class="fld"><span>Dəzgahın rəngi<br><span class="info">${wts.length} alt modulun səthi birlikdə dəyişir</span></span><div class="decors wtcols" role="group" aria-label="Dəzgahın rəngi">${E.KIT_WT.map(([v, l]) => `<button type="button" class="decor" data-all="wt" data-v="${v}" aria-pressed="${cur === v}"><i style="background:${v}"></i><span>${l}</span></button>`).join('')}</div></div>`; })()}
    ${asmAllHTML(seg)}
    <h3 class="kith">Tutacaq</h3>
    <label class="fld"><span>Model</span><select class="inp" data-all="handle">${hcur ? '' : '<option value="" selected>— qarışıq —</option>'}<option value="none"${hcur === 'none' ? ' selected' : ''}>Bas-aç (tutacaqsız)</option>${E.HANDLES.map(x => `<option value="${esc(x.id)}"${x.id === hcur ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    ${hcur !== 'none' ? `<div class="fld"><span>Rəngi</span>${seg('fin', fcur, E.FINISHES.map(f => [f.id, f.name]))}</div>` : ''}
    ${pushAnt ? '<span class="info">Antresollar bas-aç qalır (antresol ayarı).</span>' : ''}`;
  if (kit) {
    const ao = E.kitModOpts(p, ants[0] || cabs.find(c => c.kis), ui.kit && ui.kit.o);
    { const bs = cabs.filter(c => E.kitchenOf(c) === 'base' && ['rails', 'between'].includes(c.top) && !E.BTOP_KEEP.includes(E.kitRoleOf(c))), u = [...new Set(bs.map(c => c.top === 'rails' ? 'rails' : 'full'))];
      if (bs.length) h += `<h3 class="kith">Alt modulların üstü</h3><div class="fld"><span>${bs.length} alt modul<br><span class="info">moyka, plitə və maşın yerləri həmişə plankalı qalır</span></span>${seg('btop', u.length === 1 ? u[0] : '', [['rails', '2 planka (standart)'], ['full', 'Bütöv list']])}</div>`; }
    h += `<h3 class="kith">Antresol</h3>`;
    if (ants.length) h += `<div class="fld"><span>Hündürlük</span>${seg('ant.H', ao.ant.H, [[300, '300'], [350, '350'], [400, '400'], [0, 'Tavana qədər']])}</div>
      <div class="fld"><span>Üst modulların üstündəkilərin dərinliyi</span>${seg('ant.depth', ao.ant.depth, [['upper', 'Üst modullar kimi'], ['tall', 'Penal kimi']])}<span class="info">Penalın üstündəkilər həmişə penal dərinliyindədir.</span></div>
      <div class="fld"><span>Açılış</span>${seg('ant.handle', ao.ant.handle, [['same', 'Tutacaqlı'], ['push', 'Bas-aç']])}</div>`;
    else h += `<p class="info" style="margin:0">Bu mətbəxdə antresol yoxdur. Əlavə etmək üçün mətbəx qurucusunda «Antresol»u açıb yenidən qurun.</p>`;
    h += `<div class="row" style="margin-top:8px"><button type="button" class="btn" data-act="kitOpen">Mətbəx qurucusunu aç</button></div>`;
  }
  h += `</div>`;
  if (P().plan && P().plan.on) h += `<div class="card allbox"><div class="allhead"><b>Açılış yoxlaması</b><span class="info">qapı və siyirmələr açılanda divara, başqa şkafa dəyirmi</span></div>${colHTML()}</div>`;
  // cihazlı modulların xüsusiyyətləri (soyuducu, duxovka, plitə …) — burada da
  if (kit) ['fridge', 'ovenTall', 'mwTall', 'penal', 'mwUpper', 'hob', 'hood', 'sink', 'dw', 'wm'].forEach(role => { const i = cabs.findIndex(c => E.kitRoleOf(c) === role); if (i >= 0) h += kitModHTML(cabs[i], i); });
  return h;
}
function allMatHTML(k, label, cur, opt) {
  return `<div class="fld allmat"><span>${label}</span>${cur === undefined ? '<span class="info">şkaflarda fərqli rənglər var — seçdiyiniz hamısına tətbiq olunacaq</span>' : ''}${decPick('allMat', cur || '', k)}
    <details class="mpall"><summary>Bütün materiallar (siyahı, qalınlıq)</summary><select class="inp" data-all="${k}" aria-label="${label}">${opt(cur)}</select></details></div>`;
}
// Yığılma birdən: bütün şkafların üst paneli (yanların arasında / üstündə) və alt paneli (arasında / altında); TV divarında vitrin + penal da
const isTvM = c => !!(c.gen && c.gen.t === 'tv' && c.gen.v === 'media' && (c.gen.vit || c.gen.col));
const asmStd = c => !E.isFreeKind(c.kind);
function asmAllHTML(seg) {
  const cabs = P().cabinets, T = cabs.filter(c => (asmStd(c) && c.top !== 'rails') || isTvM(c)), B = cabs.filter(c => asmStd(c) || isTvM(c)); if (!T.length && !B.length) return '';
  const tOf = c => isTvM(c) ? (/over|Over/.test(c.gen.ctop || '') ? 'over' : 'between') : c.top, bOf = c => isTvM(c) ? (/under|Under/.test(c.gen.cbot || '') ? 'under' : 'between') : (c.plinth && c.plinth.type === 'panel' ? 'between' : c.bottom);
  const one = (L, f) => { const u = [...new Set(L.map(f))]; return u.length === 1 ? u[0] : ''; };
  return `<h3 class="kith">Yığılma</h3>
    ${T.length ? `<div class="fld"><span>Üst panel<br><span class="info">${T.length} mebel${cabs.some(c => c.top === 'rails') ? ' · plankalı mətbəx altları dəyişmir' : ''}</span></span>${seg('asmTop', one(T, tOf), [['between', 'Yanların arasında — içinə (standart)'], ['over', 'Yanların üstündə — üstdən']])}</div>` : ''}
    ${B.length ? `<div class="fld"><span>Alt panel<br><span class="info">${B.length} mebel · sokol paneli olanlarda həmişə içində</span></span>${seg('asmBot', one(B, bOf), [['between', 'Yanların arasında — içinə (standart)'], ['under', 'Yanların altında']])}</div>` : ''}
    ${cabs.some(c => isTvM(c) && c.gen.share) ? '<span class="info">TV divarında vitrin və penal ortaq yanlıdırsa, «üstdən / altında» bir ortaq lövhə olur. «Ortaq, içinə» TV divarının öz ayarındadır.</span>' : ''}`;
}
function asmAllSet(k, v) {
  const p = P(); let n = 0, skip = 0;
  p.cabinets.forEach((c, i) => {
    if (isTvM(c)) { const g = c.gen; if (k === 'asmTop') g.ctop = v === 'over' ? (g.share ? 'shOver' : 'over') : 'in'; else g.cbot = v === 'under' ? (g.share ? 'shUnder' : 'under') : 'in';
      c.panels = E.genPanels(g); p.cabinets[i] = E.normCabinet(c, S); n++; return; }
    if (!asmStd(c)) return;
    if (k === 'asmTop') { if (c.top === 'rails') return; c.top = v === 'over' ? 'over' : 'between'; }
    else { if (v === 'under' && c.plinth && c.plinth.type === 'panel') { skip++; return; } c.bottom = v === 'under' ? 'under' : 'between'; }
    p.cabinets[i] = E.normCabinet(c, S); n++;
  });
  toast((k === 'asmTop' ? 'Üst panel: ' + (v === 'over' ? 'yanların üstündə' : 'yanların arasında') : 'Alt panel: ' + (v === 'under' ? 'yanların altında' : 'yanların arasında')) + ' (' + n + ' mebel' + (skip ? ', ' + skip + ' sokol panelli dəyişmədi' : '') + ')');
  touchP(); renderOlcu(); mark3D(); renderTop();
}
// Qapıların rəngi birdən — bütün mebel növlərində; qrup: hamısı (standart) / alt / üst / antresol / penal / digər
const DCG = { g: 'all', deco: false };
function doorColGroups() { const cabs = P().cabinets, n = {}; cabs.forEach(c => { const g = E.facGroupOf(c); n[g] = (n[g] || 0) + 1; }); return E.FAC_GROUPS.filter(([g]) => g === 'all' || n[g]).map(([g, l]) => [g, l, g === 'all' ? cabs.length : n[g]]); }
function doorColHTML() {
  const gs = doorColGroups(); if (!gs.some(x => x[0] === DCG.g)) DCG.g = 'all';
  const cabs = P().cabinets.filter(c => DCG.g === 'all' || E.facGroupOf(c) === DCG.g), u = [...new Set(cabs.map(c => c.facade))], cur = u.length === 1 ? u[0] : '';
  const nm = (gs.find(x => x[0] === DCG.g) || [, 'Hamısı'])[1];
  const opt = `${cur ? '' : '<option value="" selected>— qarışıq —</option>'}${S.materials.map(m => `<option value="${esc(m.id)}"${m.id === cur ? ' selected' : ''}>${esc(m.name)} · ${fmt(m.t)} mm</option>`).join('')}`;
  return `<div class="fld allmat dcol"><span>Qapıların və fasadların rəngi</span>
    ${gs.length > 2 ? `<div class="seg wrap" role="group" aria-label="Hansı qapılar">${gs.map(([g, l, n]) => `<button type="button" data-act="dcolGrp" data-v="${g}" aria-pressed="${DCG.g === g}">${l}${g === 'all' ? ' (standart)' : ''} <small>${n}</small></button>`).join('')}</div>` : ''}
    <span class="info">${DCG.g === 'all' ? 'bütün mebellərin bütün qapıları və siyirmə üzləri birdən' : esc(nm) + ' — yalnız bunların qapıları'}${u.length > 1 ? ' · indi fərqli rənglər var' : ''}. Qapıya ayrıca verilmiş rəng də sıfırlanır.</span>
    ${decPick('dcolSet', cur, DCG.g)}
    <div class="line"><span>Dekor yan panellər və plankalar da<br><span class="info">${DCG.deco ? 'yan panellər (bakavin), nalıçnik və tac da qapı rəngində olur' : 'yan panellər (bakavin), nalıçnik və tac öz rəngində qalır (standart)'}</span></span><button type="button" class="sw" role="switch" aria-checked="${DCG.deco}" data-act="dcolDeco" aria-label="Dekor panellər də"></button></div>
    <details class="mpall"><summary>Bütün materiallar (siyahı, qalınlıq)</summary><select class="inp" data-all="facade" aria-label="Qapıların rəngi">${opt}</select></details></div>`;
}
function doorColSet(g, v) {
  if (!v) return; if (E.ensureDecor(S, v)) touchS();
  const p = P(), r = E.setDoorColor(p, S, g, v, { deco: DCG.deco }); if (!r.n) { toast('Bu qrupda mebel yoxdur'); return; }
  const nm = (E.FAC_GROUPS.find(x => x[0] === g) || [, ''])[1];
  toast((g === 'all' ? 'Bütün qapılar' : nm) + ': ' + E.matById(S, v).name + ' (' + r.n + ' mebel' + (r.doors ? ', ' + r.doors + ' ayrıca rəng sıfırlandı' : '') + ')');
  touchP(); renderOlcu(); mark3D(); renderTop(); safeAll([renderChips, renderCabArea, renderWarn]); if ($('#doorsBody') && $('#doorsBody').offsetParent) renderDoors();
}
function allSet(k, v) {
  const p = P(); if (v === '') return;
  if (k === 'wt') { if (!/^#[0-9a-f]{6}$/i.test(v)) return; let n = 0; p.cabinets.forEach(c => { if (c.worktop) { c.worktop.col = v; n++; } }); if (p.kit && p.kit.col) p.kit.col.wt = v;
    const nm = (E.KIT_WT.find(x => x[0] === v) || [, ''])[1]; toast('Dəzgahın rəngi: ' + nm + (n ? ' (' + n + ' modul)' : '')); touchP(); renderOlcu(); mark3D(); renderTop(); return; }
  if (k === 'facade') { doorColSet(DCG.g, v); return; }
  if (k === 'asmTop' || k === 'asmBot') { if (['between', 'over', 'under'].includes(v)) asmAllSet(k, v); return; }
  if (k === 'btop') { if (!['rails', 'full'].includes(v)) return; let n = 0;
    p.cabinets.forEach((c, i) => { if (E.kitchenOf(c) !== 'base' || !['rails', 'between'].includes(c.top) || E.BTOP_KEEP.includes(E.kitRoleOf(c))) return; c.top = v === 'full' ? 'between' : 'rails'; p.cabinets[i] = E.normCabinet(c, S); n++; });
    if (p.kit) { p.kit.extra = Object.assign({}, p.kit.extra, { btop: v }); }
    toast('Alt modulların üstü: ' + (v === 'full' ? 'bütöv list' : '2 planka') + ' (' + n + ' modul)'); touchP(); renderOlcu(); mark3D(); renderTop(); return; }
  if (k === 'body' || k === 'back') { p.cabinets.forEach(c => { c[k] = v; }); toast('Bütün şkaflarda dəyişdi: ' + E.matById(S, v).name); }
  else if (k === 'handle' || k === 'fin') {
    const pushAnt = p.kit && p.kit.ant && p.kit.ant.handle === 'push';
    p.cabinets.forEach(c => { if (!hasHandles(c) || (pushAnt && E.kitRoleOf(c) === 'ant')) return; const h0 = E.normHandle(c.handle);
      c.handle = k === 'handle' ? (v === 'none' ? { none: true } : E.normHandle(Object.assign({}, h0.none ? {} : h0, { id: v, none: false }))) : (h0.none ? h0 : E.normHandle(Object.assign({}, h0, { fin: v }))); });
    toast(k === 'handle' ? (v === 'none' ? 'Bütün şkaflar bas-aç oldu' : 'Tutacaq bütün şkaflarda dəyişdi') : 'Tutacağın rəngi dəyişdi');
  } else if (k.startsWith('ant.')) {
    const ants = p.cabinets.map((c, j) => [c, j]).filter(([c]) => E.kitRoleOf(c) === 'ant'); if (!ants.length) return;
    const o = JSON.parse(JSON.stringify(E.kitModOpts(p, ants[0][0], ui.kit && ui.kit.o))), f = k.slice(4);
    o.ant[f] = f === 'H' ? Math.max(0, parseFloat(v) || 0) : v;
    let pr = p; ants.forEach(([, j]) => { const r = E.kitchenModRebuild(pr, S, j, o, {}); if (r.ok) pr = r.project; });
    p.cabinets = pr.cabinets; p.kit = pr.kit; toast('Antresollar dəyişdi');
  }
  touchP(); renderOlcu(); mark3D(); renderTop();
}
// Sabitlənmiş modul: divarda yeri dəyişmir (qonşular dəyişsə də); dəyişmək istəyəndə xəbərdarlıq
const PIN_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" style="vertical-align:-1px;margin-right:4px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round"><path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/></svg>';
function pinItem(i) { const p = P(); if (!(p.plan && p.plan.on)) return null; try { const L = E.computePlanLayout(p, S); return L.items.find(x => x.i === i) || null; } catch (e) { return null; } }
function pinWhere(i) { const it = pinItem(i); if (!it || it.wi < 0) return 'yeri sabitdir'; return it.wall + ' divarında soldan ' + fmt(Math.round(it.s)) + ', sağdan ' + fmt(Math.round(it.L - it.s - it.W)) + ' mm'; }
function pinOK(i) {
  if (i === undefined) i = ui.cab;
  const c = P().cabinets[i]; if (!c || !c.pin || ui.pinAsk === c.id) return true;
  if (Date.now() - (ui.pinNoT || 0) < 1500) return false;   // indicə «yox» deyildi — yenidən soruşma
  if (!confirm('«' + c.name + '» sabitlənib (' + pinWhere(i) + ').\nDəyişsəniz də mərkəzi yerində qalacaq, qonşulara girə bilər. Davam edək?')) { ui.pinNoT = Date.now(); return false; }
  ui.pinAsk = c.id; return true;
}
// açılış yoxlaması: qapı / siyirmə divara və ya başqa şkafa dəyirsə — həll düymələri ilə
function colList() { const p = P(); if (!p.plan || !p.plan.on) return []; try { return E.kitCollide(p, S); } catch (e) { console.warn(e); return []; } }
function colHTML(only) {
  const L = colList().map((w, k) => Object.assign({ k }, w)).filter(w => only === undefined || w.i === only); if (!L.length) return only === undefined ? '<p class="info" style="margin:0">✓ Bütün qapı və siyirmələr sərbəst açılır.</p>' : '';
  return `<div class="warn kitw colw"><div style="min-width:0;flex:1"><b>Açılış (${L.length})</b><ul>${L.map(w => `<li>${esc(only === undefined ? w.msg : w.msg.replace(/^№\d+ «[^»]*»: /, ''))}<div class="row" style="margin-top:4px;flex-wrap:wrap">${w.kind === 'door' ? `<button type="button" class="btn ghost kfix" data-act="colFix" data-k="${w.k}" data-v="flip">Petləni o biri tərəfə keçir</button>` : ''}<button type="button" class="btn ghost kfix" data-act="colFix" data-k="${w.k}" data-v="trim">${w.kind === 'door' ? 'Petlə tərəfə' : 'Yanına'} 50 mm planka</button>${only === undefined ? `<button type="button" class="btn ghost kfix" data-act="cab" data-i="${w.i}">Şkafı seç</button>` : ''}</div></li>`).join('')}</ul></div></div>`;
}
function colFix(k, how) {
  const L = colList(), w = L[k]; if (!w) return; const p = P(), r = E.kitCollideFix(p, S, w, how); if (!r) return;
  p.cabinets = r.cabinets; touchP(); mark3D(); renderAll();
  const n = E.kitCollide(p, S, w.i).length; toast(n ? 'Hələ ' + n + ' toqquşma qalır — o biri həlli yoxlayın' : '✓ Düzəldi');
}
function pinHTML(c) {
  const p = P(); if (!(p.plan && p.plan.on) || !(c.pw >= 0)) return '';
  const it = pinItem(ui.cab); if (!it || it.wi < 0) return '';
  const l = Math.round(it.s), r = Math.round(it.L - it.s - it.W);
  return `<div class="kpin card" style="margin-bottom:12px"><div class="line"><span>${PIN_SVG}<b>${c.pin ? 'Yeri sabitlənib' : 'Yerini sabitlə'}</b><br><span class="info">${it.wall} divarında: soldan ${fmt(l)} mm · sağdan ${fmt(r)} mm${c.pin ? ' — başqa şkaflar dəyişsə də burada qalır' : ''}</span></span><button type="button" class="sw" role="switch" aria-checked="${!!c.pin}" data-pin="1" aria-label="Yerini sabitlə"></button></div></div>`;
}
function pinToggle() {
  const p = P(), c = C(); if (!c) return;
  const it = pinItem(ui.cab); if (!it || it.wi < 0) return;
  if (c.pin) {
    if (!confirm('«' + c.name + '» üçün sabitləmə götürülsün?\nBundan sonra qabağındakı şkaflar dəyişəndə yeri də dəyişəcək.')) { renderCabArea(); return; }
    c.pgap = Math.max(0, Math.round((it.off - it.flow) * 2) / 2); delete c.pin; ui.pinAsk = null;   // götürüləndə də indiki yerində qalır
    toast('Sabitləmə götürüldü');
  } else { c.pin = { wi: it.wi, c: Math.round((it.off + it.W / 2) * 2) / 2 }; toast('«' + c.name + '» sabitləndi: soldan ' + fmt(Math.round(it.s)) + ' mm'); }
  touchP(); renderOlcu(); mark3D();
}
// Mətbəx modulu: qurucuda seçilən cihazın xüsusiyyətləri (soyuducu, duxovka, plitə …) — sonradan da dəyişir
const KMOD_T = { penal: 'Əlavə penal', fridge: 'Soyuducu', ovenTall: 'Duxovka penalı', mwTall: 'Mikrodalğalı penalı', mwUpper: 'Mikrodalğalı (üst modul)', sink: 'Moyka', dw: 'Qabyuyan', hob: 'Plitə', hood: 'Aspirator', ant: 'Antresol', wm: 'Paltaryuyan', base: 'Alt modul', drawers: 'Alt modul', narrow: 'Alt modul', cargo: 'Alt modul' };
function kitModO(c) { return E.kitModOpts(P(), c, ui.kit && ui.kit.o); }
function kitModHTML(c, idx) {
  const role = E.kitRoleOf(c); if (!E.KMOD_ROLES.includes(role)) return '';
  const ki = idx === undefined ? '' : ` data-kmi="${idx}"`;
  const o = kitModO(c), F = o.fridge, noOven = E.kitModNoOven(c, o);
  const seg = (k, val, items) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => `<button type="button" data-kmod="${k}"${ki} data-v="${v}" aria-pressed="${String(val) === String(v)}">${l}</button>`).join('')}</div>`;
  const num = (k, v, label, mn, mx) => `<label class="fld"><span>${label}</span><div class="inpmm" data-u="mm"><input class="inp" inputmode="decimal" data-kmod="${k}"${ki} data-min="${mn}" data-max="${mx}" value="${fin(v)}" aria-label="${esc(label)}"></div></label>`;
  const row = (...a) => `<div class="grid3">${a.join('')}</div>`, fld = (label, html) => `<div class="fld"><span>${label}</span>${html}</div>`;
  const dims = (pre, a, mn) => row(num(pre + '.W', a.W, 'En', mn[0], mn[1]), num(pre + '.H', a.H, 'Hündürlük', mn[2], mn[3]), num(pre + '.D', a.D, 'Dərinlik', mn[4], mn[5]));
  let h = '';
  if (role === 'fridge') {
    h += fld('Növü', seg('fridge.type', F.type, [['built', 'Quraşdırılan'], ['free', 'Sərbəst dayanan']]));
    if (F.type === 'free') h += fld('Mebel', seg('fridge.box', F.box, [['side', 'Yan panel + üst'], ['top', 'Yalnız üstündə qutu'], ['open', 'Açıq yer']]));
    h += `<span class="info">Soyuducunun ölçüsü</span>` + dims('fridge', F, [400, 1200, 800, 2400, 400, 900]);
    h += `<span class="info">Boşluqlar</span>` + row(num('fridge.gL', F.gL, 'Soldan', 0, 300), num('fridge.gR', F.gR, 'Sağdan', 0, 300), num('fridge.gT', F.gT, 'Üstdən', 0, 600));
    h += `<span class="info">Modulun eni: ${fmt(F.W)} + ${fmt(F.gL)} + ${fmt(F.gR)} boşluq${F.type === 'built' || F.box === 'side' ? ' + 2 × ' + fmt(kitTB()) + ' yan panel' : ''} = <b>${fmt(fridgeOut(F))} mm</b></span>`;
    if (F.type === 'built') h += fld('Fasad qapısı', seg('fridge.doors', F.doors, [[1, '1 qapı'], [2, '2 qapı']]));
    if (F.type !== 'free' || F.box !== 'open') h += fld('Hündürlük', seg('fridge.to', F.to, [['line', 'Penallarla bir xətt'], ['ceil', 'Tavana qədər']]));
  }
  if (role === 'ovenTall') {
    h += `<span class="info">Duxovka</span>` + dims('oven', o.oven, [450, 900, 350, 900, 300, 650]);
    h += fld('Mikrodalğalı', seg('mw.place', o.mw.place === 'tall' ? 'tall' : 'none', [['none', 'Yoxdur'], ['tall', 'Bu penalda']]));
    if (o.mw.place === 'tall') h += dims('mw', o.mw, [400, 900, 250, 600, 250, 600]);
    h += fld('Duxovkanın altı, yerdən', seg('oven.y', o.oven.y, [[0, 'Standart (' + E.KIT_OVEN_Y + ')'], [400, '400'], [600, '600'], [800, '800 (göz səviyyəsinə yaxın)']])) + row(num('oven.y', o.oven.y, 'və ya öz ölçünüz (0 — standart)', 0, 1400));
    if (o.mw.place === 'tall') { h += fld('Mikrodalğalı harada', seg('mw.stack', o.mw.stack, [[1, 'Duxovkanın düz üstündə (standart)'], [0, 'Yuxarıda — arada qapılı rəf']]));
      h += o.mw.stack ? `<span class="info">Arada siyirmə və qapı yoxdur; duxovkanı qaldırıb-endirəndə mikrodalğalı da birlikdə hərəkət edir.</span>`
        : fld('Mikrodalğalının altı, yerdən', seg('mw.y', o.mw.y, [[0, 'Standart (' + E.KIT_MW_UP + ')'], [1200, '1200'], [1300, '1300'], [1500, '1500']])) + row(num('mw.y', o.mw.y, 'və ya öz ölçünüz (0 — standart)', 0, 1900)); }
  }
  if (role === 'penal') h += row(num('penal.W', o.penal.W, 'Penalın eni', 300, 1000)) + `<span class="info">Bütün əlavə penallar birlikdə dəyişir. Divara sığmasa — yuxarıdakı «Görünüşü dəyişdir»dən variant seçin, düzülüş yeni enlə qurulur.</span>`;
  if (role === 'mwTall' || role === 'mwUpper') h += `<span class="info">Mikrodalğalı</span>` + dims('mw', o.mw, [400, 900, 250, 600, 250, 600]);
  if (role === 'mwTall') h += fld('Mikrodalğalının altı, yerdən', seg('mw.y', o.mw.y, [[0, 'Standart (' + E.KIT_MW_Y + ')'], [800, '800'], [1200, '1200'], [1400, '1400']])) + row(num('mw.y', o.mw.y, 'və ya öz ölçünüz (0 — standart)', 0, 1900));
  if (role === 'hob') {
    h += row(num('hob.W', o.hob.W, 'Plitənin eni', 300, 1200)) + fld('Plitə', seg('hob.gas', o.hob.gas ? 1 : 0, [[1, 'Qaz'], [0, 'Elektrik / induksiya']]));
    h += fld('Altında duxovka', seg('noOven', noOven || o.oven.place !== 'hob' ? 0 : 1, [[1, 'Var'], [0, E.kitRules(S).hobUnder === 'base' ? 'Yoxdur — adi şkaf' : 'Yoxdur — siyirmələr']]));
    if (!noOven && o.oven.place === 'hob') h += dims('oven', o.oven, [450, 900, 350, 900, 300, 650]);
  }
  if (E.KBASE_ROLES.includes(role)) h += fld('Növü', seg('role', role, [['base', 'Adi (qapılı)'], ['drawers', 'Siyirməli']].concat(c.W >= 150 && c.W <= 450 ? [['cargo', 'Kargo']] : [], c.W < 450 ? [['narrow', 'Dar, rəfli']] : [])));
  if (role === 'ant') { h += row(num('ant.H', o.ant.H || c.H, 'Hündürlük', 150, 900)) + fld('Hündürlük', seg('ant.H', o.ant.H, [[300, '300'], [350, '350'], [400, '400'], [0, 'Tavana qədər']])) + (c.kantT ? '<span class="info">Penalın üstündədir — dərinliyi həmişə penal kimidir.</span>' : fld('Dərinlik (üst modulların üstündəkilər)', seg('ant.depth', o.ant.depth, [['upper', 'Üst modullar kimi'], ['tall', 'Penal kimi']]))) + fld('Açılış', seg('ant.handle', o.ant.handle, [['same', 'Tutacaqlı'], ['push', 'Bas-aç']])) + '<span class="info">Dəyişiklik bütün antresollara tətbiq olunur.</span>'; }
  if (role === 'sink') h += row(num('sink.W', o.sink.W, 'Moykanın eni', 300, 1200));
  if (role === 'dw') h += fld('Qabyuyanın eni', seg('dw', o.dw || 450, [[450, '450 mm'], [600, '600 mm']]));
  if (role === 'wm') h += fld('Növü', seg('wm.type', o.wm.type === 'none' ? (c.appl === 'wmf' ? 'free' : 'built') : o.wm.type, [['built', 'Quraşdırılan (fasadlı)'], ['free', 'Sərbəst (səthin altında)']])) + fld('Eni', seg('wm.W', o.wm.W, [[600, '600 mm'], [450, '450 mm']])) + row(num('wm.H', o.wm.H, 'Hündürlüyü', 600, 950));
  if (role === 'hood') h += row(num('hood.W', o.hood.W, 'Aspiratorun eni', 400, 1200), num('hood.clr', o.hood.clr, 'Plitədən hündürlük', 400, 1000)) + fld('Modulun altı', seg('hood.align', o.hood.align, [['clr', 'Plitədən hündürlüyə görə'], ['line', 'Üst modullarla bir xətdə']]));
  return `<details class="box kmod"${idx === undefined ? ' id="kmodBox"' : ''} open style="margin-bottom:12px"><summary>${KMOD_T[role]} — xüsusiyyətlər<span class="tag">mətbəx</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div style="display:flex;flex-direction:column;gap:10px;padding:0 12px 12px">${h}<span class="info">Dəyişəndə modul yenidən qurulur; divardakı yeri, materialı və yan paneli qalır.</span></div></details>`;
}
// Qurulmuş mətbəx: görünüşü dəyişdir — sabitlənmiş modullar yerində, qalanları başqa variantla
function kitVarBoxHTML(c) {
  const p = P(); if (!c.kis || !p.kit || !(p.plan && p.plan.on) || !(c.pw >= 0)) return '';
  const n = p.cabinets.filter(q => q.pin && (p.kit.walls || []).includes(q.pw)).length;
  return `<details class="box" id="kvarBox" style="margin-bottom:12px"${ui.kvarOpen ? ' open' : ''}><summary>Görünüşü dəyişdir — variantlar<span class="tag">${n} sabit</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><p class="info" style="margin:0 12px 8px">Sabitlənmiş ${n} modul yerində qalır, qalanları yenidən düzülür. Müştəri ilə baxıb birini seçin.</p><div class="kvars" id="kvarList" style="padding:0 12px 12px"><span class="info">Hesablanır…</span></div></details>`;
}
function renderKvarList() {
  const el = $('#kvarList'); if (!el) return; const p = P();
  let V = []; try { V = E.kitchenVariants(p, S, p.kit, { keep: true }); } catch (e) { console.warn(e); }
  el.innerHTML = kitVarsHTML(V, p.plan, -1, 'data-kvar');
}
function kitVarApply(v) {
  const p = P(), n = p.cabinets.filter(q => q.pin && (p.kit.walls || []).includes(q.pw)).length, cur = C() && C().id;
  if (!confirm('Mətbəx bu variantla yenidən düzüləcək.\nSabitlənmiş ' + n + ' modul yerində qalır, qalanları yenidən qurulur — onlarda əl ilə etdiyiniz dəyişikliklər itəcək. Davam edək?')) return;
  const r = E.kitchenApply(p, S, Object.assign({}, p.kit, { variant: v, replace: true }), { keep: true });
  if (!r.ok) { toast(r.msg); return; }
  p.cabinets = r.project.cabinets; p.plan = r.project.plan; p.kit = r.project.kit; ['kplinth', 'ktac', 'klight'].forEach(k => { if (r.project[k]) p[k] = r.project[k]; else delete p[k]; });
  const i0 = p.cabinets.findIndex(q => q.id === cur); ui.cab = i0 >= 0 ? i0 : Math.max(0, p.cabinets.findIndex(q => q.kis)); ui.sec = 0; ui.part = null; ui.kvarOpen = false;
  touchP(); mark3D(); renderAll();
  toast('Görünüş dəyişdi' + (r.layoutWarn && r.layoutWarn.length ? ' · ' + r.layoutWarn[0] : ''));
}
function kitModSet(k, v, idx) {
  const p = P(), ci = idx === undefined || idx === null || isNaN(idx) ? ui.cab : idx, c = p.cabinets[ci]; if (!c) return;
  if (!pinOK(ci)) { renderCabArea(); return; }
  const o = JSON.parse(JSON.stringify(kitModO(c))), opt = { base: ui.kit && ui.kit.o };
  if (k === 'role') opt.role = v;
  else if (k === 'noOven') { opt.noOven = v === '0'; if (!opt.noOven) o.oven.place = 'hob'; }
  else if (k === 'dw') o.dw = parseInt(v, 10);
  else if (k === 'hob.gas') o.hob.gas = v === '1';
  else { const ks = k.split('.'); let t = o; for (let j = 0; j < ks.length - 1; j++) t = t[ks[j]]; const old = t[ks[ks.length - 1]]; t[ks[ks.length - 1]] = typeof old === 'number' ? (parseFloat(String(v).replace(',', '.')) || 0) : v; }
  if (k === 'fridge.type') { const d = v === 'built' ? { gL: 30, gR: 30, gT: 50, W: 600, H: 1780, D: 550 } : { gL: 30, gR: 30, gT: 50, W: 600, H: 1850, D: 650 }; Object.assign(o.fridge, d); }   // növə uyğun ilkin ölçülər
  if (k === 'ant.H') o.ant.H = Math.max(0, parseFloat(String(v).replace(',', '.')) || 0);
  const W0 = c.W; let r = E.kitchenModRebuild(p, S, ci, o, opt);
  if (!r.ok) { toast(r.msg); renderCabArea(); return; }
  // antresol: bütün antresollar birlikdə dəyişir
  if (E.kitRoleOf(c) === 'penal') { let pr = r.project; pr.cabinets.forEach((q, j) => { if (j !== ci && E.kitRoleOf(q) === 'penal') { const r2 = E.kitchenModRebuild(Object.assign({}, pr, { kit: p.kit }), S, j, o, {}); if (r2.ok) pr = r2.project; } }); r = Object.assign({}, r, { project: pr, warn: (E.computePlanLayout(pr, S) || {}).warn || [] }); }
  if (E.kitRoleOf(c) === 'ant') { let pr = r.project; pr.cabinets.forEach((q, j) => { if (j !== ci && E.kitRoleOf(q) === 'ant') { const r2 = E.kitchenModRebuild(pr, S, j, o, {}); if (r2.ok) pr = r2.project; } }); r = Object.assign({}, r, { project: pr, warn: (E.computePlanLayout(pr, S) || {}).warn || [] }); }
  p.cabinets = r.project.cabinets; p.kit = r.project.kit;
  ui.sec = 0; ui.part = null; ui.hl = null;
  touchP(); renderOlcu(); mark3D(); renderTop();
  toast('«' + r.cab.name + '» yeniləndi' + (r.W !== W0 ? ' · en ' + fmt(W0) + ' → ' + fmt(r.W) + ' mm' : '') + (r.warn.length ? ' · ' + r.warn[0] : ''));
}
// Mətbəx modulunun sürətli qurulması: qapı sayı, petlə / dəstək tərəfi, rəf, aksesuar, boş yerə uzatmaq
const KQ_ACC_T = { bin: 'Zibil qabı', tray: 'Sızma poddonu', cutlery: 'Qaşıq qabı', cargo: 'Kargo səbəti', dryer: 'Qabquruducu', corner: 'Künc mexanizmi' };
function kitQuickHTML(c) {
  if (!c || !c.kis) return '';
  let I; try { I = E.kitQuickInfo(P(), S, ui.cab); } catch (e) { logErr(e, 'kq'); return ''; }
  if (!I) return '';
  const b = (k, v, l, on, dis) => `<button type="button" data-act="kq" data-k="${k}" data-v="${v}" aria-pressed="${!!on}"${dis ? ' disabled' : ''}>${l}</button>`;
  const seg = (lbl, items) => `<div class="fld"><span>${lbl}</span><div class="seg" role="group" aria-label="${esc(lbl)}" style="flex-wrap:wrap">${items.join('')}</div></div>`;
  let h = '';
  if (I.doorEdit) {
    const opts = [['open', 'Açıq (qapısız)'], [1, '1 qapı'], [2, '2 qapı']].concat(I.up ? [['lift', 'Yuxarı açılan (lift)']] : [['drw', 'Siyirmələr']]);
    h += seg('Qapılar', opts.map(([v, l]) => b('door', v, l, String(I.door) === String(v))));
    if (I.door === 'drw') h += seg('Siyirmə sayı', [2, 3, 4, 5].map(n => b('drN', n, n, I.drN === n)));
    if (I.door === 1 || I.door === 2) h += seg('Fasad', [b('glass', 0, 'Adi', !I.glass), b('glass', 1, 'Şüşəli (alüminium çərçivə)', I.glass)]);
  }
  if (I.hinge) h += seg('Açılış və dəstək', [b('hinge', 'L', 'Petlə solda · dəstək sağda', I.hinge === 'L'), b('hinge', 'R', 'Petlə sağda · dəstək solda', I.hinge === 'R')]);
  else if (I.door === 'lift') h += '<span class="info">Qapı yuxarı qalxır — dəstək ortada, altda.</span>';
  if (I.shelvesEdit && I.door !== 'drw') h += `<div class="fld"><span>Rəf sayı</span><div class="row" style="gap:6px;align-items:center"><button type="button" class="btn ghost" data-act="kq" data-k="shelves" data-v="${Math.max(0, I.shelves - 1)}" aria-label="Rəf azalt"${I.shelves <= 0 ? ' disabled' : ''}>−</button><b style="min-width:28px;text-align:center" data-out="kqSh">${I.shelves}</b><button type="button" class="btn ghost" data-act="kq" data-k="shelves" data-v="${I.shelves + 1}" aria-label="Rəf artır"${I.shelves >= 10 ? ' disabled' : ''}>+</button></div></div>`;
  if (I.accKeys.length) h += seg('Aksesuar (qiymətə düşür)', I.accKeys.map(k => b('acc', k, (I.acc[k] > 0 ? '✓ ' : '+ ') + (KQ_ACC_T[k] || k), I.acc[k] > 0)));
  if (I.canGrow) {
    const to = w => w === 'wall' ? 'divara qədər (' + fmt(P().kit ? (P().kit.wallGap ?? 20) : 0) + ' mm montaj boşluğu qalır)' : 'qonşu modula qədər';
    h += `<div class="fld"><span>Boş yerə uzat</span><div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn" data-act="kqGrow" data-v="L"${I.gapL < 1 ? ' disabled' : ''}>◀ Sola uzat${I.gapL >= 1 ? ' +' + fmt(I.gapL) + ' mm' : ''}</button><button type="button" class="btn" data-act="kqGrow" data-v="R"${I.gapR < 1 ? ' disabled' : ''}>Sağa uzat${I.gapR >= 1 ? ' +' + fmt(I.gapR) + ' mm' : ''} ▶</button></div>
      <span class="info">${I.gapL < 1 && I.gapR < 1 ? 'Hər iki tərəf doludur.' : [I.gapL >= 1 ? 'Solda ' + fmt(I.gapL) + ' mm boş — ' + to(I.gapLb) : '', I.gapR >= 1 ? 'Sağda ' + fmt(I.gapR) + ' mm boş — ' + to(I.gapRb) : ''].filter(Boolean).join(' · ') + '. Qonşu modullar yerində qalır.'}</span></div>`;
  }
  if (!h) return '';
  return `<details class="box kmod" id="kqBox" open style="margin-bottom:12px"><summary>Modulun qurulması<span class="tag">mətbəx</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div style="display:flex;flex-direction:column;gap:10px;padding:0 12px 12px">${h}</div></details>`;
}
function kqApply(r, msg) {
  if (!r.ok) { toast(r.msg); return; }
  const p = P(); p.cabinets = r.project.cabinets;
  ui.part = null; ui.hl = null; if (ui.sec >= (p.cabinets[ui.cab].sections || []).length) ui.sec = 0;
  touchP(); renderOlcu(); mark3D(); renderTop();
  if (msg) toast(msg + (r.warn && r.warn.length ? ' · ' + r.warn[0] : ''));
}
// künc modulunda hər qapının açılış tərəfi (küncdən sayılır): küncdən / kənardan
function cHingeHTML(w, doors, sideName) {
  if (!doors.length) return '';
  const L = doors.slice().sort((a, b) => a.wingIdx - b.wingIdx);
  return `<div class="fld"><span>${w} qanadı (${sideName}) — qapıların petlə tərəfi<br><span class="info">1 — küncə ən yaxın qapı</span></span>${L.map((d, i) => `<div class="line"><span>Qapı ${i + 1}</span><span class="seg" role="group" aria-label="${w} qanadı, qapı ${i + 1}">${[['c', 'Küncdən'], ['o', 'Kənardan']].map(([v, lb]) => `<button type="button" data-act="cHinge" data-w="${w}" data-i="${i}" data-n="${L.length}" data-v="${v}" aria-pressed="${d.hside === v}">${lb}</button>`).join('')}</span></div>`).join('')}</div>`;
}
function cHinge(t) {
  const c = C(); if (!c || !c.corner) return;
  const w = t.dataset.w === 'B' ? 'B' : 'A', n = +t.dataset.n, i = +t.dataset.i, b = E.build(c, S);
  const cur = b.parts.filter(q => q.group === 'door' && q.wing === w).sort((a, q) => a.wingIdx - q.wingIdx).map(q => q.hside);
  if (cur.length !== n) return; cur[i] = t.dataset.v === 'c' ? 'c' : 'o';
  c.corner['h' + w] = cur.join(''); afterEdit('c.corner.h' + w, 'btn');
}
function kqSet(k, v) {
  if (!pinOK(ui.cab)) { renderCabArea(); return; }
  kqApply(E.kitQuick(P(), S, ui.cab, k, v));
}
function kqGrow(side) {
  if (!pinOK(ui.cab)) { renderCabArea(); return; }
  const W0 = C().W, r = E.kitModGrow(P(), S, ui.cab, side);
  kqApply(r, r.ok ? '«' + r.project.cabinets[ui.cab].name + '» ' + (side === 'L' ? 'sola' : 'sağa') + ' uzandı · en ' + fmt(W0) + ' → ' + fmt(r.W) + ' mm' + (r.capped ? ' (ən böyük en) — ' + fmt(r.left) + ' mm boş qaldı, ora ayrıca modul qoyun' : '') : '');
}
function kitModBind() {
  document.addEventListener('click', e => { const t = e.target;
    if (t.closest && t.closest('[data-all-on]')) { allOn(); return; }
    const b = t.closest && t.closest('button[data-all][data-v]'); if (b && b.getAttribute('aria-pressed') !== 'true') { allSet(b.dataset.all, b.dataset.v); return; }
    // siyahıda şkaflar arasındakı boş yerə toxunmaq — bütün şkaflar
    if (t.id === 'cabChips' && P().cabinets.length > 1 && !ui.all) allOn(); });
  document.addEventListener('change', e => { const t = e.target; if (t && t.tagName === 'SELECT' && t.dataset && t.dataset.all) allSet(t.dataset.all, t.value); });
  document.addEventListener('toggle', e => { if (e.target && e.target.id === 'kvarBox') { ui.kvarOpen = e.target.open; if (e.target.open) setTimeout(renderKvarList, 20); } }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-kvar]'); if (!b || (e.target.closest('#kvZoom'))) return; const v = +b.dataset.kvar; clearTimeout(kvPend); kvPend = setTimeout(() => { kvPend = 0; kitVarApply(v); }, 400); });   // 400 ms gözlə — ikinci basış böyütməkdir
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pin]'); if (b) pinToggle(); });
  document.addEventListener('change', e => { const t = e.target; if (!t || !t.dataset || !t.dataset.dk) return; const n = parseFloat(String(t.value).replace(',', '.')); if (!isFinite(n)) return; dcSetPath(t.dataset.dk, Math.max(+t.dataset.min, Math.min(+t.dataset.max, n))); });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button[data-kmod][data-v]'); if (b && b.getAttribute('aria-pressed') !== 'true') kitModSet(b.dataset.kmod, b.dataset.v, b.dataset.kmi === undefined ? undefined : +b.dataset.kmi); });
  document.addEventListener('change', e => { const t = e.target; if (!t || t.tagName !== 'INPUT' || !t.dataset || !t.dataset.kmod) return;
    const n = parseFloat(String(t.value).replace(',', '.')), mn = +t.dataset.min, mx = +t.dataset.max; if (!Number.isFinite(n)) { renderCabArea(); return; }
    kitModSet(t.dataset.kmod, String(Math.max(mn, Math.min(mx, n))), t.dataset.kmi === undefined ? undefined : +t.dataset.kmi); });
  document.addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && t && t.tagName === 'INPUT' && t.dataset && t.dataset.kmod) { e.preventDefault(); t.blur(); } });
}
// Şkafların sırasını dəyişmək: siyahıdakı sıra = divardakı sıra (hər divarda, alt və üst cərgə ayrıca, soldan sağa)
function moveCab(from, to) {
  const p = P(), n = p.cabinets.length;
  if (!(from >= 0 && from < n) || !(to >= 0 && to < n) || from === to) return false;
  const cp = p.cabinets[from];
  if (cp.pin) { if (!confirm('«' + cp.name + '» sabitlənib — ' + pinWhere(from) + '.\nSırasını dəyişmək üçün sabitləmə götürülməlidir. Götürüb köçürək?')) return false; delete cp.pin; }
  const [c] = p.cabinets.splice(from, 1); p.cabinets.splice(to, 0, c);
  ui.cab = to; ui.all = false; ui.sec = 0; ui.part = null; ui.hl = null;
  touchP(); ensureCur(); renderOlcu(); mark3D(); renderTop(); placeViewer();
  return true;
}
let chipDrag = null, chipDragged = 0;
function chipDragBind() {
  const clear = () => document.querySelectorAll('#cabChips .ins-l, #cabChips .ins-r').forEach(el => el.classList.remove('ins-l', 'ins-r'));
  const start = () => {
    const d = chipDrag; d.on = true; clearTimeout(d.timer);
    const r = d.wrap.getBoundingClientRect(), g = d.wrap.cloneNode(true);
    g.classList.add('chipghost'); g.style.width = r.width + 'px'; g.style.left = r.left + 'px'; g.style.top = r.top + 'px';
    d.dx = d.x - r.left; d.dy = d.y - r.top + (d.touch ? r.height * 0.9 : 0); d.ghost = g; g.style.top = (d.y - d.dy) + 'px';   // barmaq altında qalmasın: yuxarı qaldırılır
    document.body.appendChild(g);
    d.wrap.classList.add('dragging'); document.body.classList.add('chipdrag');
    if (d.touch && navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* yox */ }
  };
  const stop = commit => {
    const d = chipDrag; if (!d) return; chipDrag = null; clearTimeout(d.timer);
    if (!d.on) return;
    chipDragged = Date.now(); clear();
    if (d.ghost) d.ghost.remove(); d.wrap.classList.remove('dragging'); document.body.classList.remove('chipdrag');
    if (commit && d.to !== null && d.to !== d.i) {
      const name = P().cabinets[d.i] && P().cabinets[d.i].name;
      if (moveCab(d.i, d.to)) toast('«' + name + '» ' + (d.to + 1) + '-ci yerə keçdi');
    }
  };
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('#cabChips .chipw > .chip[data-i]');
    if (!b || (e.pointerType === 'mouse' && e.button !== 0) || P().cabinets.length < 2) return;
    const touch = e.pointerType !== 'mouse';
    chipDrag = { i: +b.dataset.i, wrap: b.parentNode, x: e.clientX, y: e.clientY, id: e.pointerId, touch, on: false, to: null };
    // barmaqla: bir az basıb saxlayın (sürüşdürmə səhifəni sürüşdürməsin); siçanla: dərhal
    if (touch) chipDrag.timer = setTimeout(() => { if (chipDrag && !chipDrag.on) start(); }, 300);
  });
  document.addEventListener('pointermove', e => {
    const d = chipDrag; if (!d || e.pointerId !== d.id) return;
    if (!d.on) {
      const m = Math.hypot(e.clientX - d.x, e.clientY - d.y);
      if (d.touch) { if (m > 10) { clearTimeout(d.timer); chipDrag = null; } return; }
      if (m < 6) return;
      start();
    }
    e.preventDefault();
    d.ghost.style.left = (e.clientX - d.dx) + 'px'; d.ghost.style.top = (e.clientY - d.dy) + 'px';
    clear(); d.to = null;
    const el = document.elementFromPoint(e.clientX, e.clientY), w = el && el.closest && el.closest('#cabChips .chipw');
    if (!w) return;
    const ch = w.querySelector('.chip[data-i]'); if (!ch) return;
    const ti = +ch.dataset.i, r = w.getBoundingClientRect(), before = e.clientX < r.left + r.width / 2;
    if (ti === d.i) { d.to = d.i; return; }
    w.classList.add(before ? 'ins-l' : 'ins-r');
    let to = before ? ti : ti + 1; if (to > d.i) to--;
    d.to = to;
  }, { passive: false });
  document.addEventListener('pointerup', e => { if (chipDrag && e.pointerId === chipDrag.id) stop(true); });
  document.addEventListener('pointercancel', e => { if (chipDrag && e.pointerId === chipDrag.id) stop(false); });
  document.addEventListener('touchmove', e => { if (chipDrag && chipDrag.on) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => { if (chipDrag && e.target.closest && e.target.closest('#cabChips')) e.preventDefault(); });
  document.addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || e.altKey) return; const t = e.target, k = e.key.toLowerCase();
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;   // yazı sahəsində brauzerin öz geri-alması
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); histGo(-1); } else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); histGo(1); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#decModal')) { e.stopPropagation(); decClose(); } }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.meas && !$('#decModal')) measToggle(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && chipDrag && chipDrag.on) stop(false); });
  // sürüşdürmədən sonra gələn klik şkafı seçməsin
  document.addEventListener('click', e => {
    if (Date.now() - chipDragged < 400 && e.target.closest && e.target.closest('#cabChips')) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  // klaviatura: Alt + ← / →
  document.addEventListener('keydown', e => {
    const b = e.target.closest && e.target.closest('#cabChips .chip[data-i]');
    if (!b || !e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    const i = +b.dataset.i, to = i + (e.key === 'ArrowLeft' ? -1 : 1);
    if (moveCab(i, to)) { const nb = $(`#cabChips .chip[data-i="${to}"]`); if (nb) nb.focus(); }
  });
}
const stepHTML = (k, v, step, min, max, id, label) => `<div class="step" data-k="${k}" data-step="${step}" data-min="${min}" data-max="${max}"><button type="button" data-act="dec" aria-label="${label} azalt">−</button><input id="${id}" inputmode="numeric" data-k="${k}" data-type="num" data-min="${min}" data-max="${max}" value="${fin(v)}" aria-label="${label}"><button type="button" data-act="inc" aria-label="${label} artır">+</button></div>`;
const METAL_FINS = () => Object.keys(E.LEG_FIN).filter(k => E.LEG_FIN[k].metal || k === 'white');
const finBtn = (attrs, k, on) => `<button type="button" ${attrs} data-v="${k}" aria-pressed="${on}"><i class="dot" style="background:${E.LEG_FIN[k].color}"></i>${esc(E.LEG_FIN[k].name)}</button>`;
const wallSeg = (attrs, prof, cur) => { const m = E.METAL_BY[prof] || {}; return `<div class="seg" role="group" style="flex-wrap:wrap"><button type="button" ${attrs} data-vt="num" data-v="0" aria-pressed="${!(cur > 0)}">Standart (${m.s})</button>${E.METAL_WALLS.filter(w => w <= Math.min(m.a, m.b) / 6.5).map(w => `<button type="button" ${attrs} data-vt="num" data-v="${w}" aria-pressed="${+cur === w}">${String(w).replace('.', ',')} mm</button>`).join('')}</div>`; };
const stepFld = (k, label, v, step, min, max) => `<div class="fld"><span>${label}<em class="mut" style="font-style:normal">mm</em></span>${stepHTML(k, v, step, min, max, 'in-' + k.replace(/\./g, '-'), label)}</div>`;
const mmIn = (k, v, min, max, id, unit, label) => `<div class="inpmm" data-u="${unit || 'mm'}"><input class="inp" id="${id}" inputmode="decimal" data-k="${k}" data-type="num" data-min="${min}" data-max="${max}" value="${fin(v)}" aria-label="${esc(label || '')}"></div>`;

function renderCabArea() {
  const c = C(), el = $('#cabArea');
  if (ui.all && P().cabinets.length) { el.innerHTML = allHTML(); return; }
  if (!c) {
    if (P().plan && P().plan.on) { el.innerHTML = `<div class="card empty" style="margin-bottom:10px"><b>Otaq ölçülür</b><span class="mut small">Divarları və obyektləri yazın, sonra şkafları əlavə edin — seçilmiş divara düzüləcək.</span><button type="button" class="btn pri" data-act="addCabSheet">${ICO.plus} Şkaf əlavə et</button></div>${roomBoxHTML()}`; drawRoom(); return; }
    el.innerHTML = `<div class="card empty"><b>Bu layihədə hələ şkaf yoxdur</b><button type="button" class="btn" data-act="planStart" style="margin:6px 0">Əvvəlcə otağı ölç</button><span class="mut small">Şablon seçin — ölçüləri sonra dəyişəcəksiniz.</span><button type="button" class="btn pri" data-act="addCabSheet">${ICO.plus} Şkaf əlavə et</button></div>`;
    return;
  }
  if (E.isFreeKind(c.kind)) {
    // metal stelaj eskizi: çəkmə sahəsi yuxarıda (laminant eskizi kimi), stelajın ayarları altda bağlı bölmədə
    const lsk = E.loftSketchOK(c);
    el.innerHTML = `
    ${c.gen && !lsk ? genHTML(c) : ''}
    ${lsk ? loftDimsHTML(c) : `<div class="freehead"><b class="num" id="freeDims"></b><span class="info">ümumi ölçü (en × hündürlük × dərinlik) — panellərin yerinə görə özü hesablanır</span></div>`}
    <div class="line" style="margin-top:6px;min-height:40px"><span class="info">Detalların ölçüləri</span><button type="button" class="sw" role="switch" aria-checked="${ui.pdims !== false}" data-act="pdims" aria-label="Detalların ölçüləri"></button></div>
    ${lsk ? loftSkBarHTML() : ''}
    <div class="figbox" style="margin-top:6px"><div id="front"${lsk && ui.sketch ? ' class="sk"' : ''} role="img" aria-label="Öndən və yuxarıdan görünüş"></div></div>
    ${lsk ? `<details class="box flat lsset" id="lsSet"${ui.lsSetOpen ? ' open' : ''}><summary>Stelaj ayarları — ölçü, profil, rəng, bərkitmə<svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary>${genHTML(c)}</details>` : ''}
    ${panesNav('free')}
    <div class="pane" data-pane="sec"><div class="card sec" id="secEd"></div></div>
    <div class="pane" data-pane="cons"><details class="box flat" id="consBox" open><summary>Material və yığım<span class="tag" id="consTag"></span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="cons" id="consForm"></div></details></div>
    <div class="pane" data-pane="room">${roomBoxHTML()}</div>
    <div class="pane" data-pane="sum"><div class="warns" id="warnBox"></div><div class="mini" id="miniBox" style="margin-top:12px"></div></div>`;
    safeAll([freeDims, showPane, drawFront, drawRoom, renderSecEd, renderCons, renderWarn, () => renderMini(true)]);
    return;
  }
  if (E.isCornerKind(c.kind)) {
    el.innerHTML = `
    ${pinHTML(c)}${kitQuickHTML(c)}<div class="dims" id="dimsBox">${stepFld('c.W', 'A divarı boyu', c.W, 10, 150, 6000)}${stepFld('c.corner.W2', 'B divarı boyu', c.corner.W2, 10, 300, 4000)}${stepFld('c.H', 'Hündürlük', c.H, 10, 150, 3500)}</div>
    <div class="info" style="margin-top:6px">Ölçülər küncdən götürülür: A — arxa divar boyunca, B — yan divar boyunca. Dərinlik korpusundur, qapı ${fmt(E.matById(S, c.facade).t)} mm əlavə olunur.</div>
    <div class="figbox" style="margin-top:12px"><div id="front" role="img" aria-label="Künc şkafının üstdən görünüşü"></div></div>
    ${panesNav(true)}
    <div class="pane" data-pane="sec"><div class="card sec" id="secEd"></div></div>
    <div class="pane" data-pane="cons"><details class="box flat" id="consBox" open><summary>Konstruksiya və material<span class="tag" id="consTag"></span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="cons" id="consForm"></div></details>
    </div>
    <div class="pane" data-pane="room">${roomBoxHTML()}</div>
    <div class="pane" data-pane="sum"><div class="warns" id="warnBox"></div><div class="mini" id="miniBox" style="margin-top:12px"></div></div>`;
    safeAll([showPane, drawFront, drawRoom, renderSecEd, renderCons, renderWarn, () => renderMini(true)]);
    { const d = $('#lsSet'); if (d) d.addEventListener('toggle', () => { ui.lsSetOpen = d.open; }); }
    return;
  }
  el.innerHTML = `
    ${pinHTML(c)}${c.kis || (P().plan && P().plan.on) ? colHTML(ui.cab) : ''}${kitQuickHTML(c)}${kitModHTML(c)}
    <div class="dims" id="dimsBox">${stepFld('c.W', 'En', c.W, 10, 150, 6000)}${stepFld('c.H', 'Hündürlük', c.H, 10, 150, 3500)}${stepFld('c.D', 'Dərinlik', c.D, 10, 100, 1200)}</div>
    ${kitchenChips(c)}
    <div class="info" data-out="depthinfo" style="margin-top:6px">${depthInfo(c)}</div>
    ${c.doors.type !== 'none' ? `<div class="line" style="margin-top:10px"><span class="info">Toxunanda seç</span><div class="seg" role="group" aria-label="Toxunanda seç"><button type="button" data-act="pick" data-v="part" aria-pressed="${ui.pick !== 'door'}">Detal</button><button type="button" data-act="pick" data-v="door" aria-pressed="${ui.pick === 'door'}">Qapı</button></div></div>` : ''}
    <div class="line" style="margin-top:6px;min-height:40px"><span class="info">Detalların ölçüləri</span><button type="button" class="sw" role="switch" aria-checked="${ui.pdims !== false}" data-act="pdims" aria-label="Detalların ölçüləri"></button></div>
    ${skBarHTML(c)}
    <div class="figbox" style="margin-top:6px"><div id="front"${ui.sketch ? ' class="sk"' : ''} role="img" aria-label="Şkafın ön görünüşü"></div></div>
    ${panesNav(false)}
    <div class="pane" data-pane="sec">
    <div class="secbar"><span class="lbl">Bölmələr<br><span class="info" style="font-weight:400">seçmək üçün cizgidə toxunun</span></span>${stepHTML('secs', c.sections.length, 1, 1, 12, 'in-secs', 'Bölmə sayı')}</div>
    <div class="row" style="margin-top:8px;align-items:center"><button type="button" class="btn ghost" data-act="secSplit" style="min-height:36px">${ICO.plus} Seçilmiş bölməni ikiyə böl</button><span class="info" style="flex:1;min-width:180px">və ya çertyojda bölməyə <b>iki dəfə toxunun</b> — həmin yerdən bölünür. Arakəsməyə toxunub seçin, sonra <b>sağa-sola sürüşdürün</b>.</span></div>
    <div class="card sec" id="secEd" style="margin-top:12px"></div>
    </div>
    <div class="pane" data-pane="cons">
    <details class="box flat" id="consBox" open><summary>Konstruksiya və material<span class="tag" id="consTag"></span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="cons" id="consForm"></div></details>
    </div>
    <div class="pane" data-pane="room">${roomBoxHTML()}</div>
    <div class="pane" data-pane="niche">
    <details class="box niche flat" id="nicheBox" open><summary>Niş ölçüsündən hesabla<span class="tag" id="nicheTag"></span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="cons" id="nicheForm"></div></details>
    </div>
    <div class="pane" data-pane="sum"><div class="warns" id="warnBox"></div><div class="mini" id="miniBox" style="margin-top:12px"></div></div>`;
  safeAll([showPane, drawFront, drawRoom, renderSecEd, renderCons, renderNiche, renderWarn, () => renderMini(true)]);
}
// bir hissə xəta versə, qalanları yenə çəkilsin
function safeAll(fns) { fns.forEach(f => { try { f(); } catch (e) { logErr(e, 'part:' + (f.name || 'fn')); console.error(e); } }); }
/* ---------- Ölçü ekranının bölmələri (uzun siyahı əvəzinə yapışqan düymələr) ---------- */
function panesNav(corner) {
  const items = corner === 'free' ? [['sec', 'Panellər'], ['cons', 'Material'], ['room', 'Otaq planı'], ['sum', 'Xülasə']] : corner ? [['sec', 'Künc şkafı'], ['cons', 'Konstruksiya'], ['room', 'Otaq planı'], ['sum', 'Xülasə']]
    : [['sec', 'Bölmələr'], ['cons', 'Konstruksiya'], ['room', 'Otaq planı'], ['niche', 'Niş'], ['sum', 'Xülasə']];
  return `<nav class="panes" role="tablist" aria-label="Şkafın ayarları">${items.map(([v, n]) => `<button type="button" role="tab" data-act="pane" data-v="${v}" aria-selected="false">${n}${v === 'sum' ? '<span class="pbadge" id="warnBadge" hidden></span>' : ''}</button>`).join('')}</nav>`;
}
function showPane(scroll) {
  const panes = $$('#cabArea .pane'); if (!panes.length) return;
  if (!panes.some(x => x.dataset.pane === ui.pane)) ui.pane = 'sec';
  panes.forEach(x => { x.hidden = x.dataset.pane !== ui.pane; });
  $$('#cabArea .panes [data-act=pane]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === ui.pane)));
  if (ui.pane === 'room') drawRoom();
  if (scroll) {
    const nav = $('#cabArea .panes'), main = $('#main');
    if (nav && main) { const top = nav.getBoundingClientRect().top - main.getBoundingClientRect().top; if (top <= 1) main.scrollTop += nav.nextElementSibling ? 0 : 0; const pane = $(`#cabArea .pane[data-pane="${ui.pane}"]`); if (pane && top <= 1) main.scrollTop += pane.getBoundingClientRect().top - main.getBoundingClientRect().top - nav.offsetHeight - 4; }
    const btn = $(`#cabArea .panes [data-v="${ui.pane}"]`); if (btn) btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
/* ---------- Otaq planı (L-forma divarlar) ---------- */
function roomBoxHTML() { try { return roomBoxHTMLInner(); } catch (e) { logErr(e, 'roomBox'); return '<div class="info">Otaq planını göstərmək olmadı.</div>'; } }
function roomBoxHTMLInner() {
  if (P().plan && P().plan.on) return planBoxHTML();
  const p = P(), c = C(), L = p.layout || { type: 'line', side: 'left' }, R = E.computeLayout(p, S);
  const mode = R.isL ? (R.side === 'right' ? 'Lr' : 'Ll') : 'line', corner = c && E.isCornerKind(c.kind);
  const it = c ? R.items.find(x => x.i === ui.cab) : null;
  const wallSeg = R.isL && c && !corner ? `<div class="line"><span>Bu şkaf</span><div class="seg" role="group" aria-label="Divar"><button type="button" data-act="cabWall" data-v="A" aria-pressed="${c.wall !== 'B'}">A divarı</button><button type="button" data-act="cabWall" data-v="B" aria-pressed="${c.wall === 'B'}">B divarı</button></div></div>` : '';
  const order = c && !corner && p.cabinets.length > 1 ? `<div class="line"><span>Sırası${it ? `<br><span class="info">küncdən ${fmt(it.off)} mm</span>` : ''}</span><div class="row" style="flex-wrap:nowrap;gap:4px"><button type="button" class="btn" data-act="cabMove" data-v="-1"${ui.cab === 0 ? ' disabled' : ''}>Küncə yaxın</button><button type="button" class="btn" data-act="cabMove" data-v="1"${ui.cab >= p.cabinets.length - 1 ? ' disabled' : ''}>Küncdən uzaq</button></div></div>` : '';
  const free = (len, used) => len > 0 ? ` · <span${used > len ? ' class="warn"' : ''}>${used > len ? 'artıq ' + fmt(used - len) : 'boş ' + fmt(len - used)} mm</span>` : '';
  return `<details class="box flat" id="roomBox" open><summary>Otaq planı<span class="tag">${R.isL ? 'L-forma, ' + (R.side === 'right' ? 'sağ' : 'sol') + ' künc' : 'düz divar'}</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="cons">
    <div class="seg" role="group" aria-label="Divarların forması"><button type="button" data-act="layout" data-v="line" aria-pressed="${mode === 'line'}"${R.isL && p.cabinets.some(x => E.isCornerKind(x.kind)) ? ' disabled' : ''}>Düz divar</button><button type="button" data-act="layout" data-v="Ll" aria-pressed="${mode === 'Ll'}">L — sol künc</button><button type="button" data-act="layout" data-v="Lr" aria-pressed="${mode === 'Lr'}">L — sağ künc</button><button type="button" data-act="layout" data-v="plan" aria-pressed="false">Ölçülmüş otaq</button></div>
    <div class="line"><span>${R.isL ? 'A divarının uzunluğu' : 'Divarın uzunluğu'}<br><span class="info">şkaflar ${fmt(R.usedA)} mm${free(L.A, R.usedA)}</span></span>${mmIn('p.layout.A', L.A || 0, 0, 20000, 'in-room-a', 'mm', 'A divarı')}</div>
    ${R.isL ? `<div class="line"><span>B divarının uzunluğu<br><span class="info">şkaflar ${fmt(R.usedB)} mm${free(L.B, R.usedB)}</span></span>${mmIn('p.layout.B', L.B || 0, 0, 20000, 'in-room-b', 'mm', 'B divarı')}</div>` : ''}
    <div class="figbox"><div id="roomPlan" role="img" aria-label="Otaq planı, üstdən"></div></div>
    ${wallSeg}${order}
    ${R.warn.map(w => `<div class="warn">${esc(w)}</div>`).join('')}
    <p class="info" style="margin:0">Planda şkafa toxunsanız, o seçilir. Künc şkafı küncə qoyulur, qalanları küncdən başlayaraq sıra ilə düzülür. Asma şkaflar ayrıca sırada sayılır.</p>
  </div></details>`;
}
function drawRoom() {
  if (P().plan && P().plan.on) { drawPlan(); return; }
  const el = $('#roomPlan'); if (!el) return;
  const p = P(), R = E.computeLayout(p, S);
  if (!R.items.length) { el.innerHTML = ''; return; }
  let x0 = 0, x1 = 0, z0 = 0, z1 = 0;
  const lows = R.items.filter(it => !(it.elev > 0)), ups = R.items.filter(it => it.elev > 0);
  R.items.forEach(it => it.world.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }));
  const wA = Math.max(R.A || 0, R.usedA + 200), wB = R.isL ? Math.max(R.B || 0, R.usedB + 200) : 0;
  if (R.side === 'right') x0 = Math.min(x0, -wA); else x1 = Math.max(x1, wA);
  z1 = Math.max(z1, wB, 400);
  const Wb = el.clientWidth || 340, pad = 26, k = Math.min((Wb - 2 * pad) / (x1 - x0), 320 / (z1 - z0)), Hb = (z1 - z0) * k + 2 * pad;
  const X = x => pad + (x - x0) * k + ((Wb - 2 * pad) - (x1 - x0) * k) / 2, Z = z => pad + (z - z0) * k;
  let svg = '';
  const wallX = R.side === 'right' ? [-wA, 0] : [0, wA];
  svg += `<line x1="${f1(X(wallX[0]))}" y1="${f1(Z(0) - 3)}" x2="${f1(X(wallX[1]))}" y2="${f1(Z(0) - 3)}" stroke="var(--ink)" stroke-width="5"/>`;
  svg += `<text x="${f1((X(wallX[0]) + X(wallX[1])) / 2)}" y="${f1(Z(0) - 10)}" text-anchor="middle" font-size="12" fill="var(--mut)">A divarı${R.A ? ' · ' + fmt(R.A) : ''}</text>`;
  if (R.isL) {
    const bx = X(0) + (R.side === 'right' ? 3 : -3);
    svg += `<line x1="${f1(bx)}" y1="${f1(Z(0) - 5)}" x2="${f1(bx)}" y2="${f1(Z(wB))}" stroke="var(--ink)" stroke-width="5"/>`;
    svg += `<text x="${f1(bx + (R.side === 'right' ? 10 : -10))}" y="${f1(Z(wB / 2))}" text-anchor="middle" font-size="12" fill="var(--mut)" transform="rotate(-90 ${f1(bx + (R.side === 'right' ? 10 : -10))} ${f1(Z(wB / 2))})">B divarı${R.B ? ' · ' + fmt(R.B) : ''}</text>`;
  }
  const poly = (it, cls) => {
    const c = p.cabinets[it.i], sel = it.i === ui.cab;
    const pts = it.world.map(([x, z]) => f1(X(x)) + ',' + f1(Z(z))).join(' ');
    const cx = it.world.reduce((a, q) => a + q[0], 0) / it.world.length, cz = it.world.reduce((a, q) => a + q[1], 0) / it.world.length;
    return `<g data-act="cab" data-i="${it.i}" style="cursor:pointer"><polygon points="${pts}" fill="${sel ? 'var(--sel)' : cls === 'up' ? 'none' : 'var(--board)'}" fill-opacity="${cls === 'up' ? 1 : 0.9}" stroke="${sel ? 'var(--acc)' : 'var(--ink)'}" stroke-width="${sel ? 3 : 1.2}"${cls === 'up' ? ' stroke-dasharray="5 4"' : ''}/>
      <text x="${f1(X(cx))}" y="${f1(Z(cz) + 4)}" text-anchor="middle" font-size="12" font-weight="650" fill="var(--ink)">${it.i + 1}</text></g>`;
  };
  svg += lows.map(it => poly(it, 'low')).join('') + ups.map(it => poly(it, 'up')).join('');
  el.style.height = f1(Hb) + 'px';
  el.innerHTML = `<svg width="${Wb}" height="${f1(Hb)}" viewBox="0 0 ${Wb} ${f1(Hb)}">${svg}</svg>
    <div class="info" style="margin-top:4px">${R.items.map(it => `${it.i + 1} — ${esc(p.cabinets[it.i].name)}${it.elev > 0 ? ' (asma)' : ''}`).join(' · ')}</div>`;
}
/* ---------- Ölçülmüş otaq: divarlar, künclər, divardakı obyektlər, şkafların yeri ---------- */
// düzbucaqlı otaq: qarşı divar avtomatik eyni olur (4 divar, hamısı 90°)
function planMirror(k, v) { const pl = P().plan, m = /^p\.plan\.walls\.(\d)\.L$/.exec(k); if (!m || !pl.rect || pl.walls.length !== 4 || pl.walls.some(w => w.ang !== 90)) return; pl.walls[(+m[1] + 2) % 4].L = v; }
function reRoom(src) {
  const rb = $('#roomBox');
  if (rb && src !== 'input') { const o = rb.open; const ae = document.activeElement, aid = ae && ae.id; rb.outerHTML = roomBoxHTML(); $('#roomBox').open = o; if (aid && $('#' + aid) && ae.tagName === 'INPUT') { /* fokus itməsin */ } }
  drawRoom();
}
const PLAN_ICON = { window: '▭', door: '⌒', opening: '▯', column: '■', beam: '▬', radiator: '≋', pipe: '●', gas: 'G', socket: '⏻', switch: '◐', light: '☀', water: '💧', drain: '⊚', gasp: '⊕', vent: '▦' };
// Mağaza rəfləri: seçilmiş divarı avtomatik doldur (önizləmə + bir düymə)
function shelfOpts() { if (!ui.shelf) ui.shelf = { kind: 'loft', modW: 1000, H: 2000, D: 400, n: 5, equal: true, gapA: 0, gapB: 0, replace: true }; return ui.shelf; }
function shelfFillHTML(sw) {
  const o = shelfOpts(), NM = E.PLAN_NAMES, pv = E.planShelfPlan(P(), S, sw, o);
  const ws = {}; pv.mods.forEach(m => { ws[m.w] = (ws[m.w] || 0) + 1; });
  const sum = pv.mods.length ? Object.keys(ws).map(w => ws[w] + ' × ' + fmt(+w) + ' mm').join(' + ') : 'sığmır';
  const why = { door: 'qapı', opening: 'keçid', window: 'pəncərə', column: 'kalon', beam: 'rigel', radiator: 'radiator', pipe: 'boru', gas: 'qaz borusu', cab: 'şkaf' };
  const skip = [...new Set(pv.blocks.filter(b => b[1] > 0 && b[0] < pv.L).map(b => why[b[2]] || b[2]))];
  return `<details class="card shelfbox" id="shelfBox"${ui.shelfOpen ? ' open' : ''}><summary><b>Rəfləri avtomatik düz</b> <span class="info">— ${NM[sw]} divarı, mağaza / anbar / kitabxana</span></summary>
    <div class="line"><span>Növ</span><div class="seg" role="group">${Object.keys(E.SHELF_KINDS).map(k => `<button type="button" data-act="shelfKind" data-v="${k}" aria-pressed="${o.kind === k}">${E.SHELF_KINDS[k]}</button>`).join('')}</div></div>
    <div class="dims">${stepFld('sf.modW', 'Bir rəfin eni', o.modW, 50, 300, 3000)}${stepFld('sf.H', 'Hündürlük', o.H, 50, 400, 3500)}${stepFld('sf.D', 'Dərinlik', o.D, 10, 150, 1000)}
      <div class="fld"><span>Rəf (polka) sayı</span>${stepHTML('sf.n', o.n, 1, 2, 9, 'in-sf-n', 'Rəf sayı')}</div>
      ${stepFld('sf.gapA', 'Soldan boşluq', o.gapA, 10, 0, 20000)}${stepFld('sf.gapB', 'Sağdan boşluq', o.gapB, 10, 0, 20000)}</div>
    <div class="line"><span>Eni<br><span class="info">bərabər — divar tam dolur, en bir az dəyişir</span></span><div class="seg" role="group"><button type="button" data-act="shelfEq" data-v="1" aria-pressed="${!!o.equal}">Bərabər böl</button><button type="button" data-act="shelfEq" data-v="0" aria-pressed="${!o.equal}">Dəqiq ${fmt(o.modW)} mm</button></div></div>
    <div class="line"><span>Bu divarda olan rəflər<br><span class="info">stelaj və açıq rəflər; digər şkaflar qalır</span></span><div class="seg" role="group"><button type="button" data-act="shelfRep" data-v="1" aria-pressed="${!!o.replace}">Yenisi ilə əvəz et</button><button type="button" data-act="shelfRep" data-v="0" aria-pressed="${!o.replace}">Saxla</button></div></div>
    <div class="shelfpv" data-out="shelfpv"><b>${pv.mods.length ? pv.mods.length + ' rəf: ' + sum : pv.free < 1 ? 'Divar doludur' : 'Boş yer rəf üçün azdır'}</b><span class="info">boş yer ${fmt(Math.round(pv.free))} mm · dolur ${fmt(Math.round(pv.used))} mm${pv.left > 0.5 ? ' · <b>qalır ' + fmt(Math.round(pv.left)) + ' mm</b>' : ''}${skip.length ? ' · keçilir: ' + esc(skip.join(', ')) : ''}${pv.removed ? ' · <b>əvəz olunur: ' + pv.removed + ' köhnə rəf</b>' : ''}</span></div>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn pri" data-act="shelfFill"${pv.mods.length ? '' : ' disabled'}>${NM[sw]} divarını doldur</button>${ui.shelfUndo ? '<button type="button" class="btn" data-act="shelfUndo">↶ Geri al</button>' : ''}</div>
  </details>`;
}
function planBoxHTML() {
  const p = P(), c = C(), pl = p.plan, R = E.computeLayout(p, S), G = R.geom, sw = Math.min(ui.pwall | 0, pl.walls.length - 1), W0 = G.walls[sw];
  const ob = pl.objs.find(o => o.id === ui.pobj), T = E.PLAN_OBJ, NM = E.PLAN_NAMES;
  const segB = (act, items, cur, f) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => `<button type="button" data-act="${act}"${f ? ` data-f="${f}"` : ''} data-v="${v}" aria-pressed="${String(v) === String(cur)}">${l}</button>`).join('')}</div>`;
  const used = W0 ? Math.max(R.runs[sw].low, R.runs[sw].up) : 0;
  let h = `<details class="box flat" id="roomBox" open><summary>Otaq planı<span class="tag">ölçülmüş otaq · ${pl.walls.length} divar</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="cons">
    <div class="seg" role="group" aria-label="Divarların forması"><button type="button" data-act="layout" data-v="line" aria-pressed="false">Düz divar</button><button type="button" data-act="layout" data-v="Ll" aria-pressed="false">L-forma</button><button type="button" data-act="layout" data-v="plan" aria-pressed="true">Ölçülmüş otaq</button></div>
    <div id="planWrap"${ui.pfs ? ' class="pfs"' : ''}>
    ${ui.pdraw ? `<div class="psk"><div class="pskh"><b>Əllə çəkmə</b><span class="info pskhint">Başlanğıc küncə toxunun, sonra hər divarı son nöqtədən barmaqla sürüşdürüb çəkin (və ya uzunluğu yazıb oxu basın). Başlanğıca qayıdanda otaq bağlanır.</span></div>
      <div class="line pskseg"><span>Bucaq</span><div class="seg" role="group">${[[90, '90°'], [45, '45°'], [15, '15°'], [0, 'sərbəst']].map(([v, l]) => `<button type="button" data-act="planSnap" data-v="${v}" aria-pressed="${ui.pdraw.snap === v}">${l}</button>`).join('')}</div></div>
      <div class="pdlen"><label class="fld" style="margin:0"><span>Növbəti divar<span class="info pskhint"> — yazın və istiqaməti basın · kompüterdə: rəqəm + Enter</span></span><div class="inpmm" data-u="mm"><input class="inp" id="pdLen" inputmode="numeric" enterkeyhint="done" placeholder="məs. 3300" aria-label="Növbəti divarın uzunluğu"></div></label>
        <div class="pdpad" role="group" aria-label="İstiqamət">${(ui.pdraw.snap === 90 ? [null, [270, '↑'], null, [180, '←'], null, [0, '→'], null, [90, '↓'], null] : [[225, '↖'], [270, '↑'], [315, '↗'], [180, '←'], null, [0, '→'], [135, '↙'], [90, '↓'], [45, '↘']]).map(c => c ? `<button type="button" class="btn" data-act="planDir" data-v="${c[0]}" aria-label="İstiqamət ${c[1]}">${c[1]}</button>` : '<span></span>').join('')}</div></div>
      ${ui.pdraw.pts.length >= 2 ? (() => { const P2 = ui.pdraw.pts, a = P2[P2.length - 2], b = P2[P2.length - 1], L = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]));
        return `<div class="pnudge"><span>Son divar ${E.PLAN_NAMES[P2.length - 2] || ''}</span><button type="button" class="btn" data-act="planNudge" data-v="-100">−100</button><button type="button" class="btn" data-act="planNudge" data-v="-10">−10</button><b class="num">${fmt(L)}</b><button type="button" class="btn" data-act="planNudge" data-v="10">+10</button><button type="button" class="btn" data-act="planNudge" data-v="100">+100</button></div>`; })() : ''}
      <div class="pskact"><button type="button" class="btn" data-act="planUndo"${ui.pdraw.pts.length ? '' : ' disabled'}>↶ Geri al</button><button type="button" class="btn" data-act="planDrawEnd"${ui.pdraw.pts.length >= 2 ? '' : ' disabled'}>Bitir (açıq)</button>${ui.pdraw.pts.length >= 3 ? '<button type="button" class="btn pri" data-act="planDrawClose">Bağla</button>' : ''}<button type="button" class="btn" data-act="planFit"${ui.pdraw.pts.length ? '' : ' disabled'}>⤢ Sığdır</button><button type="button" class="btn ghost" data-act="planDrawX">Ləğv et</button></div></div>`
      : `<div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn pri" data-act="planDraw">✏️ Əllə çək</button><span class="info" style="align-self:center">və ya ölçüləri aşağıda yazın; künclərin dairəsini sürüşdürmək olar</span></div>`}
    <div class="figbox"><div id="planLive" class="plive" hidden></div><button type="button" class="btn pfsbtn" data-act="planFS" aria-label="${ui.pfs ? 'Kiçilt' : 'Tam ekran'}">${ui.pfs ? '⤡ Kiçilt' : '⛶ Tam ekran'}</button><div id="planSvg" role="img" aria-label="Otağın planı, üstdən"></div></div>
    </div>
    <p class="info" style="margin:0">Divara toxunun — seçilir; obyektlər və yeni şkaflar seçilmiş divara gedir. A divarından başlayıb saat əqrəbi istiqamətində ölçün; uzunluq — divarın içdən ölçüsü.</p>
    <div class="dims">${stepFld('p.plan.H', 'Otağın hündürlüyü', pl.H, 10, 2000, 6000)}${stepFld('p.plan.upY', 'Asma şkafların altı', pl.upY, 10, 1000, 2400)}</div>
    <button type="button" class="btn ghost" data-act="planUpY">Bütün asma şkafları ${fmt(pl.upY)} mm-ə qoy</button>
    <div class="pwalls">${pl.walls.map((w, i) => `<div class="pwrow${i === sw ? ' sel' : ''}"><button type="button" class="pwname" data-act="planWall" data-v="${i}" aria-pressed="${i === sw}">${NM[i]}</button>
      ${mmIn('p.plan.walls.' + i + '.L', w.L, 100, 30000, 'pw-L-' + i, 'mm', NM[i] + ' divarının uzunluğu')}
      <span class="info pwa">künc</span>${mmIn('p.plan.walls.' + i + '.ang', w.ang, 5, 355, 'pw-a-' + i, '°', NM[i] + ' divarından sonrakı künc')}
      ${pl.walls.length > 3 ? `<button type="button" class="iconbtn" data-act="planWallDel" data-v="${i}" aria-label="${NM[i]} divarını sil">✕</button>` : ''}</div>`).join('')}</div>
    <p class="info" style="margin:0">Künc: 90° — adi künc, 270° — içəri çıxan künc (məs. kalonun ətrafı), 135° — çəp divar.${G.gap > 5 && pl.walls.length >= 3 ? ` <b class="warn-t">Otaq ${fmt(Math.round(G.gap))} mm açıq qalır.</b>` : ''}</p>
    ${pl.walls.length === 4 && pl.walls.every(w => w.ang === 90) ? `<div class="line"><span>Düzbucaqlı otaq<br><span class="info">qarşı divar özü eyni ölçü alır</span></span><button type="button" class="sw" role="switch" aria-checked="${pl.rect}" data-act="planRect" aria-label="Düzbucaqlı otaq"></button></div>` : ''}
    <div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn" data-act="planWallAdd">+ Divar</button><button type="button" class="btn" data-act="planClose"${pl.walls.length < 3 ? ' disabled' : ''}>Otağı bağla (son divarı hesabla)</button></div>
    <h4 class="ph">${NM[sw]} divarı · ${fmt(W0.L)} mm</h4>
    <div class="line"><span>Şkaflar bu divarda<br><span class="info">tutur ${fmt(used)} mm · ${used > W0.L ? '<b class="warn-t">artıq ' + fmt(used - W0.L) + ' mm</b>' : 'boş ' + fmt(W0.L - used) + ' mm'}</span></span>${segB('planWallS', [['L', 'soldan'], ['R', 'sağdan']], W0.s)}</div>
    <div class="info">Divara əlavə et:</div>
    <div class="pobjs">${Object.keys(T).map(k => `<button type="button" class="btn" data-act="planAdd" data-v="${k}"><span aria-hidden="true">${PLAN_ICON[k]}</span> ${T[k].name}</button>`).join('')}</div>
    ${pl.objs.filter(o => o.w === sw).length ? `<div class="pchips">${pl.objs.filter(o => o.w === sw).sort((a, b) => a.x - b.x).map(o => `<button type="button" class="chipb" data-act="planObj" data-v="${o.id}" aria-pressed="${o.id === ui.pobj}">${PLAN_ICON[o.t]} ${T[o.t].name} · ${fmt(o.x)}</button>`).join('')}</div>` : ''}`;
  if (ob) {
    const T0 = T[ob.t], full = ob.t === 'column' || ob.t === 'pipe';
    h += `<div class="card pobj"><div class="line"><b>${PLAN_ICON[ob.t]} ${T0.name}</b><button type="button" class="btn ghost" data-act="planObjDel">Sil</button></div>
      <div class="line"><span>Divar</span>${segB('planObjSet', pl.walls.map((w, i) => [i, NM[i]]).concat(ob.t === 'column' ? [[-1, 'Ortada']] : []), ob.w, 'w')}</div>
      <div class="dims">${ob.w >= 0 ? stepFld(`p.plan.objs.${pl.objs.indexOf(ob)}.x`, 'Soldan (küncdən)', ob.x, 10, 0, 30000) : stepFld(`p.plan.objs.${pl.objs.indexOf(ob)}.px`, 'X (A küncündən)', ob.px, 10, -30000, 30000) + stepFld(`p.plan.objs.${pl.objs.indexOf(ob)}.pz`, 'Z (A divarından)', ob.pz, 10, -30000, 30000)}
        ${stepFld(`p.plan.objs.${pl.objs.indexOf(ob)}.y`, 'Yerdən', ob.y, 10, 0, pl.H)}
        ${stepFld(`p.plan.objs.${pl.objs.indexOf(ob)}.W`, ob.t === 'pipe' ? 'Diametr' : 'En', ob.W, 10, 20, 30000)}
        ${stepFld(`p.plan.objs.${pl.objs.indexOf(ob)}.H`, full ? 'Hündürlük (0 = tavana qədər)' : 'Hündürlük', ob.H, 10, 0, pl.H)}
        ${T0.g === 'build' || ob.t === 'window' ? stepFld(`p.plan.objs.${pl.objs.indexOf(ob)}.D`, ob.t === 'window' ? 'Pəncərə altı (podokonnik) eni' : ob.t === 'pipe' ? 'Divardan aralı' : 'Divardan çıxıntı', ob.D, 10, 0, 3000) : ''}</div>
      ${ob.t === 'door' ? `<div class="line"><span>Petlə</span>${segB('planObjSet', [['L', 'solda'], ['R', 'sağda']], ob.hinge, 'hinge')}</div><div class="line"><span>Açılır</span>${segB('planObjSet', [['in', 'otağa'], ['out', 'çölə']], ob.open, 'open')}</div>` : ''}
      ${ob.t === 'socket' ? `<div class="line"><span>Neçəli</span>${segB('planObjSet', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], ob.n, 'n')}</div>` : ''}
      ${ob.t === 'pipe' ? `<div class="line"><span>Boru</span>${segB('planObjSet', [['v', 'şaquli'], ['h', 'üfüqi']], ob.dir, 'dir')}</div>` : ''}
    </div>`;
  }
  h += shelfFillHTML(sw);
  if (c) {
    const it = R.items.find(x => x.i === ui.cab);
    h += `<h4 class="ph">${ui.cab + 1}. ${esc(c.name)} — yeri</h4>
      <div class="line"><span>Divar</span>${segB('cabPw', pl.walls.map((w, i) => [i, NM[i]]).concat([[-1, 'Ortada']]), c.pw)}</div>
      ${c.pw >= 0 ? `<div class="dims">${stepFld('c.pgap', 'Özündən əvvəl boşluq', c.pgap, 10, 0, 20000)}</div>
      <div class="line"><span>Sırası${it ? `<br><span class="info">${NM[c.pw]} divarında ${G.walls[c.pw].s === 'R' ? 'sağ' : 'sol'} küncdən ${fmt(it.off)} mm</span>` : ''}</span><div class="row" style="flex-wrap:nowrap;gap:4px"><button type="button" class="btn" data-act="cabMove" data-v="-1"${ui.cab === 0 ? ' disabled' : ''} aria-label="Əvvələ">←</button><button type="button" class="btn" data-act="cabMove" data-v="1"${ui.cab >= p.cabinets.length - 1 ? ' disabled' : ''} aria-label="Sona">→</button></div></div>`
      : `<div class="dims">${stepFld('c.px', 'X (A küncündən)', c.px, 10, -30000, 30000)}${stepFld('c.pz', 'Z (A divarından)', c.pz, 10, -30000, 30000)}</div>
      <div class="line"><span>Dönmə</span>${segB('cabRot', [[0, '0°'], [90, '90°'], [180, '180°'], [270, '270°']], c.prot)}</div>`}
      <p class="info" style="margin:0">Eyni divardakı şkaflar layihədəki sıra ilə düzülür; asma şkaflar ayrıca sırada sayılır. Pəncərə, soyuducu yeri üçün «əvvəl boşluq» verin.</p>`;
  }
  h += R.warn.map(w => `<div class="warn">${esc(w)}</div>`).join('') + R.info.map(w => `<div class="info">ℹ ${esc(w)}</div>`).join('');
  return h + '</div></details>';
}
function drawPlan() {
  const el = $('#planSvg'); if (!el) return;
  if (ui.pdraw || ui.pdrag) { drawPlanSketch(el); return; }
  el.classList.remove('drawing');
  const p = P(), pl = p.plan, R = E.computeLayout(p, S), G = R.geom, sw = Math.min(ui.pwall | 0, pl.walls.length - 1);
  let x0 = G.box.x0, x1 = G.box.x1, z0 = G.box.z0, z1 = G.box.z1;
  R.items.forEach(it => it.world.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }));
  pl.objs.filter(o => o.w < 0).forEach(o => { x0 = Math.min(x0, o.px); x1 = Math.max(x1, o.px + o.W); z0 = Math.min(z0, o.pz); z1 = Math.max(z1, o.pz + o.D); });
  const Wb = el.clientWidth || 340, pad = 52, k = Math.min((Wb - 2 * pad) / Math.max(1, x1 - x0), planMaxH(el, 420) / Math.max(1, z1 - z0)), Hb = (z1 - z0) * k + 2 * pad;
  const ox = pad + ((Wb - 2 * pad) - (x1 - x0) * k) / 2, X = x => ox + (x - x0) * k, Z = z => pad + (z - z0) * k;
  const at = (g, s2, off) => [g.p0[0] + g.d[0] * s2 + g.n[0] * off, g.p0[1] + g.d[1] * s2 + g.n[1] * off];
  const pt = q => f1(X(q[0])) + ',' + f1(Z(q[1]));
  let svg = '';
  // döşəmə
  svg += `<polygon points="${G.poly.concat([G.end]).map(pt).join(' ')}" fill="var(--surf2)" stroke="none"/>`;
  G.walls.forEach(g => {
    const a = at(g, 0, -60), b = at(g, g.L, -60), sel = g.i === sw, m = at(g, g.L / 2, -60), lab = [X(m[0]) - g.n[0] * 14, Z(m[1]) - g.n[1] * 14];
    let ang = Math.atan2(g.d[1], g.d[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
    svg += `<g data-act="planWall" data-v="${g.i}" style="cursor:pointer"><line x1="${f1(X(a[0]))}" y1="${f1(Z(a[1]))}" x2="${f1(X(b[0]))}" y2="${f1(Z(b[1]))}" stroke="${sel ? 'var(--acc)' : 'var(--ink)'}" stroke-width="${sel ? 7 : 5}" stroke-linecap="square"/>
      <line x1="${f1(X(a[0]))}" y1="${f1(Z(a[1]))}" x2="${f1(X(b[0]))}" y2="${f1(Z(b[1]))}" stroke="transparent" stroke-width="26"/></g>
      <text data-edit="L:${g.i}" x="${f1(lab[0])}" y="${f1(lab[1])}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${f1(ang)} ${f1(lab[0])} ${f1(lab[1])})" font-size="12" font-weight="${sel ? 750 : 600}" fill="${sel ? 'var(--ink)' : 'var(--mut)'}" style="cursor:text">${g.name} · <tspan text-decoration="underline">${fmt(g.L)}</tspan></text>`;
  });
  if (pl.closed && G.gap > 5 && pl.walls.length >= 3) svg += `<line x1="${f1(X(G.end[0]))}" y1="${f1(Z(G.end[1]))}" x2="${f1(X(0))}" y2="${f1(Z(0))}" stroke="var(--warn)" stroke-width="2" stroke-dasharray="6 4"/>`;
  // şkaflar
  const poly = (it, up) => { const sel = it.i === ui.cab, cx = it.world.reduce((a, q) => a + q[0], 0) / it.world.length, cz = it.world.reduce((a, q) => a + q[1], 0) / it.world.length;
    return `<g data-act="cab" data-i="${it.i}" style="cursor:move;touch-action:none"><polygon points="${it.world.map(pt).join(' ')}" fill="${sel ? 'var(--sel)' : up ? 'none' : 'var(--board)'}" fill-opacity="0.92" stroke="${sel ? 'var(--acc)' : 'var(--ink)'}" stroke-width="${sel ? 3 : 1.2}"${up ? ' stroke-dasharray="5 3"' : ''}/>
      <text x="${f1(X(cx))}" y="${f1(Z(cz) + 4)}" text-anchor="middle" font-size="12" font-weight="650" fill="var(--ink)">${it.i + 1}</text></g>`; };
  svg += R.items.filter(it => !(it.elev > 0)).map(it => poly(it, false)).join('') + R.items.filter(it => it.elev > 0).map(it => poly(it, true)).join('');
  // obyektlər
  const T = E.PLAN_OBJ;
  pl.objs.forEach(o => {
    const sel = o.id === ui.pobj, st = sel ? 'var(--acc)' : 'var(--ink)';
    let g2 = '';
    if (o.w < 0) { g2 = `<rect x="${f1(X(o.px))}" y="${f1(Z(o.pz))}" width="${f1(o.W * k)}" height="${f1(Math.max(o.D, 50) * k)}" fill="#9a958d" stroke="${st}" stroke-width="${sel ? 3 : 1}"/>`; }
    else {
      const g = G.walls[o.w]; if (!g) return;
      const a = at(g, o.x, 0), b = at(g, o.x + o.W, 0), quad = (d1, d2) => [at(g, o.x, d1), at(g, o.x + o.W, d1), at(g, o.x + o.W, d2), at(g, o.x, d2)].map(pt).join(' ');
      if (o.t === 'window') g2 = `<polygon points="${quad(-110, 0)}" fill="#cfe6f7" stroke="#4a90c8" stroke-width="${sel ? 3 : 1.5}"/>` + (o.D ? `<polygon points="${quad(0, Math.min(o.D, 400))}" fill="none" stroke="#4a90c8" stroke-dasharray="3 3"/>` : '');
      else if (o.t === 'door' || o.t === 'opening') {
        g2 = `<polygon points="${quad(-110, 0)}" fill="var(--bg)" stroke="${st}" stroke-width="${sel ? 3 : 1}"/>`;
        if (o.t === 'door') { const hx = o.hinge === 'R' ? o.x + o.W : o.x, sg = o.open === 'out' ? -1 : 1, hp = at(g, hx, 0), lp = at(g, hx, sg * o.W), ep = at(g, o.hinge === 'R' ? o.x : o.x + o.W, 0);
          g2 += `<line x1="${f1(X(hp[0]))}" y1="${f1(Z(hp[1]))}" x2="${f1(X(lp[0]))}" y2="${f1(Z(lp[1]))}" stroke="${st}" stroke-width="1.5"/><path d="M${pt(lp)} A${f1(o.W * k)} ${f1(o.W * k)} 0 0 ${(o.hinge === 'R') === (sg > 0) ? 0 : 1} ${pt(ep)}" fill="none" stroke="${st}" stroke-dasharray="4 3"/>`; }
      }
      else if (o.t === 'column' || o.t === 'radiator' || o.t === 'gas') g2 = `<polygon points="${quad(0, Math.max(o.D, 30))}" fill="${o.t === 'column' ? '#9a958d' : o.t === 'gas' ? '#e8c547' : '#f0b089'}" stroke="${st}" stroke-width="${sel ? 3 : 1}"/>`;
      else if (o.t === 'beam') g2 = `<polygon points="${quad(0, Math.max(o.D, 30))}" fill="none" stroke="${st}" stroke-width="${sel ? 3 : 1.5}" stroke-dasharray="8 4"/>`;
      else if (o.t === 'pipe') { const c0 = at(g, o.x + o.W / 2, o.D + o.W / 2); g2 = `<circle cx="${f1(X(c0[0]))}" cy="${f1(Z(c0[1]))}" r="${f1(Math.max(4, o.W / 2 * k))}" fill="#8aa0b0" stroke="${st}" stroke-width="${sel ? 3 : 1}"/>`; }
      else { const c0 = at(g, o.x + o.W / 2, 90), col = { socket: '#d9534f', switch: '#e08a2e', light: '#e6c200', water: '#2f8fd8', drain: '#555', gasp: '#e0a400', vent: '#888' }[o.t];
        g2 = `<circle cx="${f1(X(c0[0]))}" cy="${f1(Z(c0[1]))}" r="${sel ? 8 : 6}" fill="${col}" stroke="${sel ? 'var(--acc)' : '#fff'}" stroke-width="2"/>`; }
    }
    svg += `<g data-act="planObj" data-v="${o.id}" style="cursor:move;touch-action:none">${g2}<title>${esc(T[o.t].name)} — sürüşdürmək olar</title></g>`;
  });
  // künclər: bucaq yazısı və sürüşdürmək üçün dairə
  const cps = planPts(pl);
  cps.forEach((q, i) => {
    const wIn = G.walls[(i - 1 + G.walls.length) % G.walls.length], wOut = G.walls[i];
    if (pl.closed || (i > 0 && i < G.walls.length)) {
      const a = wIn.ang, bx = (wIn.n[0] + wOut.n[0]), bz = (wIn.n[1] + wOut.n[1]), bl = Math.hypot(bx, bz) || 1, lx = X(q[0]) + bx / bl * 26, lz = Z(q[1]) + bz / bl * 26;
      // otağın çölündə, küncün arxasında — içəridəki şkaflarla toqquşmasın
      svg += angPill('A:' + wIn.i, X(q[0]) - bx / bl * 24, Z(q[1]) - bz / bl * 24, a);
    }
    svg += `<circle data-corner="${i}" cx="${f1(X(q[0]))}" cy="${f1(Z(q[1]))}" r="9" fill="var(--bg)" stroke="var(--ink)" stroke-width="2" style="cursor:grab;touch-action:none"><title>Küncü sürüşdür</title></circle>`;
  });
  el.style.height = f1(Hb) + 'px';
  el.innerHTML = `<svg width="${Wb}" height="${f1(Hb)}" viewBox="0 0 ${Wb} ${f1(Hb)}">${svg}</svg>`;
  el._tf = { ox, x0, z0, k, pad };
  el.onpointerdown = planPointer; el.onpointermove = planPointer; el.onpointerup = planPointer; el.onpointercancel = planPointer;
}
// planın künc nöqtələri (açıq otaqda son ucu da daxil)
// bucaq yazısı — toxunmaq asan olsun deyə kiçik «həb» formasında
const angPill = (edit, x, y, a) => { const t = fin(a) + '°', w = 10 + t.length * 7.2, odd = Math.abs(a - 90) > 0.05;
  return `<g data-edit="${edit}" style="cursor:pointer"><rect x="${f1(x - w / 2)}" y="${f1(y - 11)}" width="${f1(w)}" height="22" rx="11" fill="var(--bg)" stroke="${odd ? 'var(--acc)' : 'var(--rule)'}" stroke-width="1.5"/><text x="${f1(x)}" y="${f1(y + 4)}" text-anchor="middle" font-size="12" font-weight="750" fill="${odd ? 'var(--acc-ink,#9a6b00)' : 'var(--mut)'}">${t}</text></g>`; };
// planın hündürlüyü: tam ekranda ekranın qalan hissəsi qədər
function planMaxH(el, def) { if (!ui.pfs) return def; const top = el.getBoundingClientRect().top; return Math.max(260, window.innerHeight - Math.max(0, top) - 90); }
function planPts(pl) { const G = E.planGeom(pl); return pl.closed ? G.poly.slice() : G.poly.concat([G.end]); }
const toWorld = (el, e) => { const r = el.getBoundingClientRect(), t = el._tf; return [(e.clientX - r.left - t.ox) / t.k + t.x0, (e.clientY - r.top - t.pad) / t.k + t.z0]; };
// əllə çəkmə: nöqtə əvvəlkindən seçilən bucaq addımı ilə (90°/45°/15°) və 10 mm-ə yuvarlaq uzunluqla gedir
function sketchSnap(el, raw) {
  const D = ui.pdraw, pts = D.pts;
  if (pts.length >= 3 && Math.hypot(raw[0] - pts[0][0], raw[1] - pts[0][1]) < 22 / el._tf.k) return { q: pts[0].slice(), close: true };
  if (!pts.length) return { q: [Math.round(raw[0] / 100) * 100, Math.round(raw[1] / 100) * 100] };
  const pr = pts[pts.length - 1]; let th = Math.atan2(raw[1] - pr[1], raw[0] - pr[0]), L = Math.hypot(raw[0] - pr[0], raw[1] - pr[1]);
  if (D.snap > 0) { const st = D.snap * Math.PI / 180; th = Math.round(th / st) * st; }
  // barmaq ~25 mm/piksel dəqiqlikdədir: kiçik miqyasda 50 mm-ə yuvarlaq (sonra ±10 ilə dəqiqləşdirilir)
  const st2 = 1 / el._tf.k > 12 ? 50 : 10; L = Math.round(L / st2) * st2;
  return { q: [Math.round(pr[0] + L * Math.cos(th)), Math.round(pr[1] + L * Math.sin(th))] };
}
const angBetween = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], d = Math.hypot(...u) * Math.hypot(...v); return d ? Math.round(Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / d))) * 1800 / Math.PI) / 10 : 0; };
function drawPlanSketch(el) {
  const D = ui.pdraw, G2 = ui.pdrag, pts = D ? D.pts : G2.pts, closed = D ? false : G2.closed, cur = D ? D.cur : null;
  const vb = (D || G2).vb; let vbShow = vb;
  if (D && D.buf && pts.length) { const pr = pts[pts.length - 1], L = parseFloat(D.buf) || 0, m = 1200; vb.x0 = Math.min(vb.x0, pr[0] - L - m); vb.x1 = Math.max(vb.x1, pr[0] + L + m); vb.z0 = Math.min(vb.z0, pr[1] - L - m); vb.z1 = Math.max(vb.z1, pr[1] + L + m); }
  // hündürlük çəkmə boyu sabit qalır (panelin düymələri dəyişəndə miqyas tullanmasın)
  const Wb = el.clientWidth || 340, pad = 30, mH = D ? (D.mH || (D.mH = planMaxH(el, 460))) : planMaxH(el, 460);
  // tam ekranda iş sahəsi ekranın formasına uyğunlaşır (boş yer qalmasın)
  // (yaddaşdakı sahə dəyişmir — yalnız göstəriş üçün surət; yoxsa hər çəkilişdə sahə «sürünərək» böyüyür)
  const vb0 = vb; { const v2 = Object.assign({}, vb0); if (ui.pfs) { const ta = (Wb - 2 * pad) / mH, w = v2.x1 - v2.x0, h = v2.z1 - v2.z0; if (w / h > ta) { const nh = w / ta, d = (nh - h) / 2; v2.z0 -= d; v2.z1 += d; } else { const nw = h * ta, d = (nw - w) / 2; v2.x0 -= d; v2.x1 += d; } } vbShow = v2; }
  const k = Math.min((Wb - 2 * pad) / (vbShow.x1 - vbShow.x0), mH / (vbShow.z1 - vbShow.z0)), Hb = (vbShow.z1 - vbShow.z0) * k + 2 * pad;
  const ox = pad + ((Wb - 2 * pad) - (vbShow.x1 - vbShow.x0) * k) / 2, X = x => ox + (x - vbShow.x0) * k, Z = z => pad + (z - vbShow.z0) * k, pt = q => f1(X(q[0])) + ',' + f1(Z(q[1]));
  let svg = '';
  for (let x = Math.ceil(vbShow.x0 / 500) * 500; x <= vbShow.x1; x += 500) svg += `<line x1="${f1(X(x))}" y1="${f1(Z(vbShow.z0))}" x2="${f1(X(x))}" y2="${f1(Z(vbShow.z1))}" stroke="var(--grid)" stroke-width="${x % 1000 ? 0.5 : 1}"/>`;
  for (let z = Math.ceil(vbShow.z0 / 500) * 500; z <= vbShow.z1; z += 500) svg += `<line x1="${f1(X(vbShow.x0))}" y1="${f1(Z(z))}" x2="${f1(X(vbShow.x1))}" y2="${f1(Z(z))}" stroke="var(--grid)" stroke-width="${z % 1000 ? 0.5 : 1}"/>`;
  let curQ = cur && cur.q;
  // rəqəm yazılarkən önizləmə xətti yazılan uzunluqdadır
  if (D && D.buf && pts.length && parseFloat(D.buf) > 0) { const pr = pts[pts.length - 1], L = parseFloat(D.buf); let th = curQ && Math.hypot(curQ[0] - pr[0], curQ[1] - pr[1]) > 1 ? Math.atan2(curQ[1] - pr[1], curQ[0] - pr[0]) : D.dir || 0; if (D.snap > 0) { const st = D.snap * Math.PI / 180; th = Math.round(th / st) * st; } curQ = [pr[0] + L * Math.cos(th), pr[1] + L * Math.sin(th)]; }
  const all = pts.concat(curQ ? [curQ] : []);
  if (closed && pts.length > 2) svg += `<polygon points="${pts.map(pt).join(' ')}" fill="var(--surf2)" stroke="none"/>`;
  const segN = closed ? pts.length : all.length - 1;
  for (let i = 0; i < segN; i++) {
    const a = all[i], b = all[(i + 1) % all.length], L = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])), preview = D && i === all.length - 2 && curQ;
    const mx = (X(a[0]) + X(b[0])) / 2, mz = (Z(a[1]) + Z(b[1])) / 2; let ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
    svg += `<line x1="${f1(X(a[0]))}" y1="${f1(Z(a[1]))}" x2="${f1(X(b[0]))}" y2="${f1(Z(b[1]))}" stroke="${preview ? 'var(--acc)' : 'var(--ink)'}" stroke-width="${preview ? 4 : 5}"${preview ? ' stroke-dasharray="8 5"' : ''} stroke-linecap="round"/>`;
    const lbl = preview && D.buf ? D.buf + '▌' : fmt(L);
    svg += `<text${preview ? '' : ` data-edit="${D ? 'S' : 'L'}:${i}"`} x="${f1(mx)}" y="${f1(mz - 9)}" text-anchor="middle" font-size="${preview && D.buf ? 15 : 12}" font-weight="700" fill="${preview && D.buf ? 'var(--acc-ink,#9a6b00)' : 'var(--ink)'}" transform="rotate(${f1(ang)} ${f1(mx)} ${f1(mz)})" paint-order="stroke" stroke="var(--bg)" stroke-width="3" style="cursor:text">${E.PLAN_NAMES[i] || ''} ${lbl}</text>`;
  }
  // künc bucaqları
  const nC = all.length;
  for (let i = 0; i < nC; i++) {
    const hasPrev = closed || i > 0, hasNext = closed || i < nC - 1; if (!hasPrev || !hasNext) continue;
    const a = all[(i - 1 + nC) % nC], b = all[i], c = all[(i + 1) % nC], an = angBetween(a, b, c), u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
    // yazı küncün içində (iki divarın arasında) — bucağın yarısı istiqamətində
    const ul = Math.hypot(...u) || 1, vl = Math.hypot(...v) || 1; let bx = u[0] / ul + v[0] / vl, bz = u[1] / ul + v[1] / vl; const bl = Math.hypot(bx, bz); if (bl < 0.1) { bx = -v[1] / vl; bz = v[0] / vl; } else { bx /= bl; bz /= bl; }
    const editable = !!D && i > 0 && i < pts.length - 1;
    svg += editable ? angPill('C:' + i, X(b[0]) + bx * 30, Z(b[1]) + bz * 30, an) : `<text x="${f1(X(b[0]) + bx * 30)}" y="${f1(Z(b[1]) + bz * 30)}" text-anchor="middle" font-size="12" font-weight="750" fill="var(--mut)">${fin(an)}°</text>`;
  }
  pts.forEach((q, i) => { svg += `<circle cx="${f1(X(q[0]))}" cy="${f1(Z(q[1]))}" r="${i === 0 && D && pts.length >= 3 ? 11 : 7}" fill="${i === 0 ? 'var(--acc)' : 'var(--bg)'}" stroke="var(--ink)" stroke-width="2"/>`; });
  if (cur && cur.close) svg += `<circle cx="${f1(X(pts[0][0]))}" cy="${f1(Z(pts[0][1]))}" r="16" fill="none" stroke="var(--acc)" stroke-width="3"/>`;
  if (D && !pts.length) svg += `<text x="${f1(Wb / 2)}" y="${f1(Hb / 2)}" text-anchor="middle" font-size="15" font-weight="650" fill="var(--ink)">1) Başlanğıc küncə toxunun</text><text x="${f1(Wb / 2)}" y="${f1(Hb / 2 + 22)}" text-anchor="middle" font-size="13" fill="var(--mut)">və ya yuxarıda uzunluğu yazıb oxu basın</text>`;
  // son nöqtə — barmaqla buradan çəkilir
  if (D && pts.length && !(cur && cur.close)) { const L0 = pts[pts.length - 1]; svg += `<circle cx="${f1(X(L0[0]))}" cy="${f1(Z(L0[1]))}" r="22" fill="var(--acc)" fill-opacity="0.18" stroke="var(--acc)" stroke-width="2"/>`; if (pts.length === 1) svg += `<text x="${f1(X(L0[0]))}" y="${f1(Z(L0[1]) - 30)}" text-anchor="middle" font-size="13" font-weight="650" fill="var(--ink)" paint-order="stroke" stroke="var(--bg)" stroke-width="3">2) buradan barmağı sürüşdürün</text>`; }
  // barmağın altında görünməyən uzunluq və bucaq — yuxarıda böyük yazı
  { const lv = $('#planLive'); if (lv) { const show = D && D.down && curQ && pts.length; lv.hidden = !show;
    if (show) { const pr = pts[pts.length - 1], L = Math.round(Math.hypot(curQ[0] - pr[0], curQ[1] - pr[1])), an = pts.length >= 2 ? angBetween(pts[pts.length - 2], pr, curQ) : null;
      lv.innerHTML = cur && cur.close ? '<b>Bağla</b> — başlanğıc nöqtə' : `<b>${E.PLAN_NAMES[pts.length - 1] || ''} ${fmt(L)} mm</b>${an !== null ? ' · ' + fin(an) + '°' : ''}`; } } }
  el.classList.toggle('drawing', !!D);
  el.style.height = f1(Hb) + 'px';
  el.innerHTML = `<svg width="${Wb}" height="${f1(Hb)}" viewBox="0 0 ${Wb} ${f1(Hb)}" style="touch-action:none">${svg}</svg>`;
  el._tf = { ox, x0: vbShow.x0, z0: vbShow.z0, k, pad };
  el.onpointerdown = planPointer; el.onpointermove = planPointer; el.onpointerup = planPointer; el.onpointercancel = planPointer;
}
let planRAF = 0;
const planRedraw = () => { if (planRAF) return; planRAF = requestAnimationFrame(() => { planRAF = 0; drawPlan(); }); };
function planPointer(e) {
  const el = e.currentTarget;
  if (e.type === 'pointerdown') { const ed = e.target.closest && e.target.closest('[data-edit]'); if (ed) { e.preventDefault(); e.stopPropagation(); planInline(el, ed); return; } }
  if (ui.pdraw) {
    const D = ui.pdraw, touch = e.pointerType !== 'mouse';
    if (e.type === 'pointerdown') {
      // barmaqla: yeni divar yalnız son nöqtədən çəkilir — təsadüfi toxunuş nöqtə qoymur
      if (touch && D.pts.length) { const r = el.getBoundingClientRect(), t = el._tf, L0 = D.pts[D.pts.length - 1], sx = t.ox + (L0[0] - t.x0) * t.k, sy = t.pad + (L0[1] - t.z0) * t.k;
        if (Math.hypot(e.clientX - r.left - sx, e.clientY - r.top - sy) > 48) { if (Date.now() - (D.hintT || 0) > 2500) { D.hintT = Date.now(); toast('Divarı son nöqtədən (sarı halqa) barmaqla sürüşdürüb çəkin, ya da uzunluğu yazın'); } return; } }
      D.down = true; D.sx = e.clientX; D.sy = e.clientY; try { el.setPointerCapture(e.pointerId); } catch (x) { /* yox */ }
    }
    if (e.type === 'pointercancel') { D.down = false; D.cur = null; planRedraw(); return; }
    if (touch && !D.down) return;
    D.cur = sketchSnap(el, toWorld(el, e));
    if (e.type === 'pointerup' && D.down) {
      D.down = false;
      const moved = Math.hypot(e.clientX - D.sx, e.clientY - D.sy);
      if (touch && D.pts.length && moved < 12) { D.cur = null; planRedraw(); return; }   // yerində toxunuş — heç nə
      if (D.cur.close) { D.cur = null; planSketchDone(true); return; }
      const last = D.pts[D.pts.length - 1];
      if (last && Math.hypot(D.cur.q[0] - last[0], D.cur.q[1] - last[1]) < 100) { D.cur = null; planRedraw(); return; }   // 10 sm-dən qısa divar olmur
      D.pts.push(D.cur.q); planGrowVB(D.cur.q); if (touch) D.cur = null; e.preventDefault(); reRoom(); return;
    }
    planRedraw(); e.preventDefault(); return;
  }
  // obyekti və ya şkafı sürüşdürmək
  if (planMove(el, e)) return;
  // küncü sürüşdürmək
  if (e.type === 'pointerdown') { const c = e.target.closest && e.target.closest('[data-corner]'); if (!c) return;
    const pl = P().plan, pts = planPts(pl), G = E.planGeom(pl), m = 1500;
    ui.pdrag = { i: +c.dataset.corner, pts, closed: pl.closed, vb: { x0: G.box.x0 - m, x1: G.box.x1 + m, z0: G.box.z0 - m, z1: G.box.z1 + m }, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch (x) { /* yox */ } e.preventDefault(); planRedraw(); return; }
  const G2 = ui.pdrag; if (!G2) return;
  if (e.type === 'pointermove') {
    const w = toWorld(el, e), q = [Math.round(w[0] / 10) * 10, Math.round(w[1] / 10) * 10], n = G2.pts.length;
    // qonşu künclə eyni xəttə gətir (30 mm yaxınlıqda) — düz bucaq saxlamaq asan olsun
    [G2.pts[(G2.i - 1 + n) % n], G2.pts[(G2.i + 1) % n]].forEach(nb => { if (!nb) return; if (Math.abs(q[0] - nb[0]) < 30) q[0] = nb[0]; if (Math.abs(q[1] - nb[1]) < 30) q[1] = nb[1]; });
    G2.pts[G2.i] = q; G2.moved = true; planRedraw(); e.preventDefault(); return;
  }
  if (e.type === 'pointerup' || e.type === 'pointercancel') { const done = G2.moved && e.type === 'pointerup'; const pts = G2.pts, closed = G2.closed; ui.pdrag = null; if (done) planApplyPts(pts, closed); else drawPlan(); }
}
// çəkilmiş və ya dəyişdirilmiş nöqtələrdən otaq; ortadakı şkaflar və obyektlər yerində qalsın deyə koordinatlar sürüşdürülür
function planApplyPts(pts, closed) {
  const p = P(), r = E.planFromPoints(pts, closed, p.plan);
  if (!r) { toast('Ən azı iki künc lazımdır'); drawPlan(); return; }
  const [ox, oz] = r.origin, G0 = E.planGeom(p.plan), o0 = G0.poly[0];
  const dx = o0[0] - ox, dz = o0[1] - oz;
  r.plan.objs.forEach(o => { if (o.w < 0) { o.px += dx; o.pz += dz; } });
  p.cabinets.forEach(c => { if (c.pw < 0) { c.px += dx; c.pz += dz; } else if (c.pw >= r.plan.walls.length) c.pw = 0; });
  p.plan = Object.assign(r.plan, { on: true }); ui.pwall = Math.min(ui.pwall | 0, p.plan.walls.length - 1);
  touchP(); reRoom(); mark3D();
}
// klaviatura: rəqəm yazıb Enter — nöqtə göstərilən istiqamətdə düz o məsafədə qoyulur
function planKey(e) {
  const D = ui.pdraw;
  if (/^[0-9]$/.test(e.key) || ((e.key === '.' || e.key === ',') && !/\./.test(D.buf || ''))) { D.buf = (D.buf || '') + (e.key === ',' ? '.' : e.key); planRedraw(); return true; }
  if (e.key === 'Backspace' && D.buf) { D.buf = D.buf.slice(0, -1); planRedraw(); return true; }
  if (e.key === 'Escape' && D.buf) { D.buf = ''; planRedraw(); return true; }
  if (e.key === 'Enter' && D.buf) { const L = parseFloat(D.buf); D.buf = ''; planPlaceLen(L, null); return true; }
  return false;
}
// məsafə ilə nöqtə: istiqamət — verilən bucaq, yoxsa siçanın göstərdiyi xətt, yoxsa əvvəlki divarın istiqaməti
function planPlaceLen(L, deg) {
  const D = ui.pdraw; if (!D) return;
  if (!(L >= 50 && L <= 30000)) { toast('Uzunluq 50–30000 mm olmalıdır'); reRoom(); return; }
  if (!D.pts.length) D.pts.push([0, 0]);
  const pr = D.pts[D.pts.length - 1]; let th;
  if (deg !== null && deg !== undefined) th = deg * Math.PI / 180;
  else if (D.cur && D.cur.q && Math.hypot(D.cur.q[0] - pr[0], D.cur.q[1] - pr[1]) > 1) th = Math.atan2(D.cur.q[1] - pr[1], D.cur.q[0] - pr[0]);
  else th = D.dir !== undefined ? D.dir : 0;
  if (D.snap > 0) { const st = D.snap * Math.PI / 180; th = Math.round(th / st) * st; }
  D.dir = th; D.cur = null;
  const q = [Math.round(pr[0] + L * Math.cos(th)), Math.round(pr[1] + L * Math.sin(th))];
  if (D.pts.length >= 3 && Math.hypot(q[0] - D.pts[0][0], q[1] - D.pts[0][1]) < 20) { planSketchDone(true); return; }
  D.pts.push(q); planGrowVB(q); reRoom();
}
// iş sahəsi yalnız nöqtə kənara yaxın qoyulanda böyüyür (bir dəfəyə xeyli) — miqyas tez-tez dəyişməsin
function planGrowVB(q) { const v = ui.pdraw && ui.pdraw.vb; if (!v) return; const m = 800, w = v.x1 - v.x0, h = v.z1 - v.z0;
  if (q[0] < v.x0 + m || q[0] > v.x1 - m || q[1] < v.z0 + m || q[1] > v.z1 - m) { const ex = Math.max(w, h) * 0.4; v.x0 = Math.min(v.x0, q[0] - ex); v.x1 = Math.max(v.x1, q[0] + ex); v.z0 = Math.min(v.z0, q[1] - ex); v.z1 = Math.max(v.z1, q[1] + ex); } }
function planFitVB() { const D = ui.pdraw; if (!D || !D.pts.length) return; const xs = D.pts.map(q => q[0]), zs = D.pts.map(q => q[1]), m = 1500, cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const hw = Math.max(2500, (Math.max(...xs) - Math.min(...xs)) / 2 + m), hh = Math.max(2000, (Math.max(...zs) - Math.min(...zs)) / 2 + m); D.vb = { x0: cx - hw, x1: cx + hw, z0: cz - hh, z1: cz + hh }; }
// plandakı ölçü yazısına toxunanda — yerində düzəliş (telefonda rəqəm klaviaturası açılır)
function planInline(el, lab) {
  const [kind, si] = lab.dataset.edit.split(':'), i = +si, box = el.parentNode, pl = P().plan;
  let val;
  if (kind === 'S') { const a = ui.pdraw.pts[i], b = ui.pdraw.pts[i + 1]; val = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])); }
  else if (kind === 'C') { const P2 = ui.pdraw.pts, n = P2.length; val = angBetween(P2[(i - 1 + n) % n], P2[i], P2[(i + 1) % n]); }
  else if (kind === 'L') { val = pl.walls[i].L; ui.pwall = i; }
  else val = pl.walls[i].ang;
  const old = box.querySelector('.pinl'); if (old) old.remove();
  const r = lab.getBoundingClientRect(), br = box.getBoundingClientRect(), inp = document.createElement('input');
  inp.className = 'inp pinl'; inp.inputMode = 'decimal'; inp.value = fin(val); inp.setAttribute('aria-label', kind === 'A' || kind === 'C' ? 'Künc bucağı, dərəcə' : 'Divarın uzunluğu, mm');
  inp.style.left = Math.max(4, Math.min(br.width - 110, r.left - br.left + r.width / 2 - 53)) + 'px'; inp.style.top = Math.max(4, r.top - br.top + r.height / 2 - 20) + 'px';
  box.appendChild(inp); inp.focus(); inp.select();
  let done = false;
  const apply = ok => { if (done) return; done = true; const v = parseFloat(String(inp.value).replace(',', '.')); inp.remove(); if (!ok || !Number.isFinite(v)) { drawPlan(); return; }
    if (kind === 'C') { planSketchAngle(i, Math.max(5, Math.min(355, v))); reRoom(); return; }
    if (kind === 'S') { const D = ui.pdraw, a = D.pts[i], b = D.pts[i + 1], L0 = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(v >= 50) || !L0) { drawPlan(); return; }
      const dx = (b[0] - a[0]) / L0 * (v - L0), dz = (b[1] - a[1]) / L0 * (v - L0); for (let j = i + 1; j < D.pts.length; j++) D.pts[j] = [Math.round(D.pts[j][0] + dx), Math.round(D.pts[j][1] + dz)]; reRoom(); return; }
    const k = kind === 'L' ? `p.plan.walls.${i}.L` : `p.plan.walls.${i}.ang`, cl = kind === 'L' ? Math.max(100, Math.min(30000, v)) : Math.max(5, Math.min(355, v));
    setPath(k, cl); planMirror(k, cl); P().plan = E.normPlan(P().plan); touchP(); reRoom(); mark3D(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); apply(true); } else if (e.key === 'Escape') { e.preventDefault(); apply(false); } });
  inp.addEventListener('blur', () => apply(true));
}
let planDragged = 0;
// planda divara ən yaxın nöqtə: divarın nömrəsi, divar boyu məsafə və divardan aralılıq
function planNearestWall(G, w, cur) {
  let best = null, mine = null;
  G.walls.forEach(g => { const t = (w[0] - g.p0[0]) * g.d[0] + (w[1] - g.p0[1]) * g.d[1], tc = Math.max(0, Math.min(g.L, t)), q = [g.p0[0] + g.d[0] * tc, g.p0[1] + g.d[1] * tc], d = Math.hypot(w[0] - q[0], w[1] - q[1]); const r = { i: g.i, t, d }; if (g.i === cur) mine = r; if (!best || d < best.d) best = r; });
  // indiki divarda qalmağa üstünlük: başqa divar xeyli yaxın olanda keçir (küncdə titrəməsin)
  return mine && best.i !== mine.i && best.d > mine.d - 350 ? mine : best;
}
// divardakı obyekt divar boyu (yaxın divara keçə bilər), ortadakı kalon və şkaf — sərbəst; divardakı şkaf — divar boyu, sırası və «əvvəl boşluq» özü dəyişir
function planMove(el, e) {
  const M = ui.pmove, p = P();
  if (e.type === 'pointerdown') {
    const g = e.target.closest && e.target.closest('#planSvg [data-act=planObj], #planSvg [data-act=cab]'); if (!g) return false;
    const w = toWorld(el, e), isCab = g.dataset.act === 'cab';
    const m = { kind: isCab ? 'cab' : 'obj', sx: e.clientX, sy: e.clientY, started: false, w0: w };
    if (isCab) { const c = p.cabinets[+g.dataset.i], it = E.computeLayout(p, S).items.find(x => x.i === +g.dataset.i); if (!c || !it) return false;
      m.cab = c; m.W = it.W; m.snap = p.cabinets.map(x => [x, x.pw, x.pgap]); const G = E.planGeom(p.plan); if (c.pw >= 0) { const gw = G.walls[c.pw]; m.grab = ((w[0] - gw.p0[0]) * gw.d[0] + (w[1] - gw.p0[1]) * gw.d[1]) - it.s; } else m.grab = [w[0] - c.px, w[1] - c.pz]; }
    else { const o = p.plan.objs.find(x => x.id === g.dataset.v); if (!o) return false; m.id = o.id; m.grab = o.w < 0 ? [w[0] - o.px, w[1] - o.pz] : null; }
    ui.pmove = m; try { el.setPointerCapture(e.pointerId); } catch (x) { /* yox */ }
    return true;
  }
  if (!M) return false;
  if (e.type === 'pointermove') {
    if (!M.started) { if (Math.hypot(e.clientX - M.sx, e.clientY - M.sy) < 6) return true; M.started = true; }
    const w = toWorld(el, e), G = E.planGeom(p.plan), r10 = v => Math.round(v / 10) * 10;
    if (M.kind === 'obj') { const o = p.plan.objs.find(x => x.id === M.id); if (!o) return true;
      if (o.w < 0) { o.px = r10(w[0] - M.grab[0]); o.pz = r10(w[1] - M.grab[1]); }
      else { const nw = planNearestWall(G, w, o.w); o.w = nw.i; o.x = r10(nw.t - o.W / 2); ui.pwall = nw.i; }
      p.plan = E.normPlan(p.plan); }
    else { const c = M.cab;
      if (c.pw < 0) { c.px = r10(w[0] - M.grab[0]); c.pz = r10(w[1] - M.grab[1]); }
      else { const nw = planNearestWall(G, w, c.pw), gw = G.walls[nw.i], same = nw.i === M.snap.find(q => q[0] === c)[1];
        // hər hərəkətdə başlanğıc vəziyyətdən hesablanır — qonşuların boşluqları yığılıb pozulmasın
        p.cabinets.length = 0; M.snap.forEach(([x, pw, pg]) => { x.pw = pw; x.pgap = pg; p.cabinets.push(x); });
        planCabTo(c, nw.i, r10(nw.t - (same ? M.grab : M.W / 2)), gw, M.W); ui.pwall = nw.i; }
      ui.cab = p.cabinets.indexOf(c); }
    e.preventDefault(); planRedraw(); return true;
  }
  if (e.type === 'pointerup' || e.type === 'pointercancel') {
    ui.pmove = null;
    if (M.started) { planDragged = Date.now(); if (M.kind === 'obj') ui.pobj = M.id; else ui.cab = p.cabinets.indexOf(M.cab);
      touchP(); mark3D(); if (M.kind === 'cab') { renderChips(); renderCabArea(); } else reRoom(); }
    return true;
  }
  return false;
}
// şkafı divarın verilən yerinə qoy: eyni sıradakı şkaflar arasında yerini tapır, layihədəki sırasını və «əvvəl boşluq»u dəyişir
function planCabTo(c, wi, sTarget, gw, W) {
  const p = P(), offT = Math.max(0, gw.s === 'R' ? gw.L - sTarget - W : sTarget), lvl = x => (x.elev > 0 ? 'u' : 'l'), myL = lvl(c);
  c.pw = wi; c.pgap = 0;
  p.cabinets.splice(p.cabinets.indexOf(c), 1);
  // eyni divarın eyni sırasındakı digər şkaflar (bu şkaf olmadan)
  const R = E.computeLayout(p, S), row = R.items.filter(it => it.wi === wi && (it.lv === 'both' || lvl(p.cabinets[it.i]) === myL)).sort((a, b2) => a.off - b2.off);
  const before = row.filter(it => it.off + it.W / 2 <= offT + W / 2), last = before[before.length - 1], next = row.find(it => !before.includes(it));
  const nextCab = next ? p.cabinets[next.i] : null, idx = last ? p.cabinets.indexOf(p.cabinets[last.i]) + 1 : nextCab ? p.cabinets.indexOf(nextCab) : p.cabinets.length;
  p.cabinets.splice(idx, 0, c);
  const runEnd = last ? last.off + last.W : 0;
  // arxadakı qonşu: əvvəlki boşluğu varsa yerində qalır, yoxsa bu şkafın eni qədər itələnir
  const room = nextCab ? next.off - runEnd - W : Infinity;
  c.pgap = Math.max(0, Math.round(Math.min(offT - runEnd, Math.max(0, room))));
  if (nextCab) nextCab.pgap = Math.max(0, Math.round(next.off - runEnd - c.pgap - W));
}
// çəkərkən küncün bucağını dəyiş: bu küncdən sonrakı bütün nöqtələr künc ətrafında fırlanır (divarların uzunluğu dəyişmir)
function planSketchAngle(i, T) {
  const D = ui.pdraw; if (!D) return; const P2 = D.pts, n = P2.length; if (i <= 0 && n < 3) return;
  const a = P2[(i - 1 + n) % n], b = P2[i], c = P2[(i + 1) % n]; if (!c || i >= n - 1) return;
  const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], cr = u[0] * v[1] - u[1] * v[0], dt = u[0] * v[0] + u[1] * v[1];
  const phi = Math.atan2(cr, dt), sg = cr < 0 ? -1 : 1, target = sg * T * Math.PI / 180, dlt = target - phi, cs = Math.cos(dlt), sn = Math.sin(dlt);
  for (let j = i + 1; j < n; j++) { const x = P2[j][0] - b[0], z = P2[j][1] - b[1]; P2[j] = [Math.round(b[0] + x * cs - z * sn), Math.round(b[1] + x * sn + z * cs)]; }
}
function planSketchDone(closed) { const D = ui.pdraw; ui.pdraw = null; if (ui.pfsAuto) { ui.pfs = false; ui.pfsAuto = false; } if (!D || D.pts.length < 2) { toast('Çəkmə ləğv edildi'); reRoom(); return; } planApplyPts(D.pts, closed); toast(closed ? 'Otaq çəkildi — ölçüləri dəqiq yaza bilərsiniz' : 'Divarlar çəkildi (açıq otaq)'); }
// 3D: ölçülmüş otağın divarları (pəncərə/qapı yerləri boş), döşəmə və divardakı obyektlər
// 3D: çıxış nöqtələri (su, kanalizasiya, qaz, ventilyasiya, rozetka) — divarda şaquli qırıq xətt, şkafların üstündən görünür (dərinlik testi yox)
function ptLines3D(pl) {
  const T = window.THREE, g = new T.Group(), G = E.planGeom(pl), Hh = pl.H;
  const label = (txt, col) => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = col; x.beginPath(); x.roundRect ? x.roundRect(4, 8, 120, 48, 12) : x.rect(4, 8, 120, 48); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 34px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 64, 33);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthTest: false, transparent: true, toneMapped: false })); sp.scale.set(300, 150, 1); sp.renderOrder = 1001; sp.userData.own = true; return sp; };
  pl.objs.forEach(q => { const P0 = PT_STY[q.t], w = G.walls[q.w]; if (!P0 || !w) return;
    const sx = q.x + q.W / 2, bx = w.p0[0] + w.d[0] * sx + w.n[0] * 4, bz = w.p0[1] + w.d[1] * sx + w.n[1] * 4, col = new T.Color(P0.c);
    const geo = new T.BufferGeometry().setFromPoints([new T.Vector3(bx, 0, bz), new T.Vector3(bx, Hh, bz)]);
    const ln = new T.Line(geo, new T.LineDashedMaterial({ color: col, dashSize: 70, gapSize: 45, depthTest: false, transparent: true, opacity: 1, toneMapped: false })); ln.computeLineDistances(); ln.renderOrder = 1000; ln.userData.own = true; g.add(ln);
    const dot = new T.Mesh(new T.SphereGeometry(22, 14, 10), new T.MeshBasicMaterial({ color: col, depthTest: false, transparent: true, toneMapped: false })); dot.position.set(bx, q.y, bz); dot.renderOrder = 1000; dot.userData.own = true; g.add(dot);
    const lb = label(P0.l, P0.c); lb.position.set(bx, Hh - 90, bz); g.add(lb); });
  g.userData.ptl = true; return g;
}
// Otağın divarı / döşəməsi şkafın arxası və ayaqları ilə eyni müstəvidədir — ekran kartı hansını önə çəkəcəyini seçə bilmir və
// səth damalı sayrışır (z-fighting, xüsusən iPad-də). Otaq səthləri dərinlikdə azca «arxaya» itələnir: şkaf həmişə önə çıxır.
function roomBehind(rg) { rg.traverse(o => { if (!o.isMesh || !o.material) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 4; m.needsUpdate = true; }); }); }
function buildPlanRoom(pl, RM) {
  const T = window.THREE, g = new T.Group(), G = E.planGeom(pl), Hh = pl.H, on = !!RM.on;
  const std = (hex, rough, metal, extra) => { const m = Object.assign(new T.MeshStandardMaterial({ color: new T.Color(hex).convertSRGBToLinear(), roughness: rough === undefined ? 0.8 : rough, metalness: metal || 0 }), extra || {}); m.userData.own = true; return m; };
  const add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; m.userData.own = true; g.add(m); return m; };
  const wallCol = on ? RM.wall || '#e8e3da' : '#ece9e4', wt = on ? wallTex(RM.wallT) : null;
  const normUV = (geo, w, h) => { const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2); for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / w; uv[i * 2 + 1] = pos.getY(i) / h; } geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); };
  G.walls.forEach(w => {
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(w.L, 0); sh.lineTo(w.L, Hh); sh.lineTo(0, Hh); sh.lineTo(0, 0);
    pl.objs.filter(o => o.w === w.i && (o.t === 'window' || o.t === 'door' || o.t === 'opening')).forEach(o => {
      const a = Math.max(1, o.x), b = Math.min(w.L - 1, o.x + o.W), y0 = Math.max(1, o.y), y1 = Math.min(Hh - 1, o.y + o.H); if (b - a < 10 || y1 - y0 < 10) return;
      const hp = new T.Path(); hp.moveTo(a, y0); hp.lineTo(a, y1); hp.lineTo(b, y1); hp.lineTo(b, y0); hp.lineTo(a, y0); sh.holes.push(hp);
    });
    const geo = new T.ShapeGeometry(sh); normUV(geo, w.L, Hh);
    const m = new T.Mesh(geo, texMat(wt, wallCol, w.L, Hh)); m.material.side = T.FrontSide; m.userData.own = true; m.receiveShadow = true;
    const d = new T.Vector3(w.d[0], 0, w.d[1]), up = new T.Vector3(0, 1, 0), n = new T.Vector3(w.n[0], 0, w.n[1]);
    m.matrix.makeBasis(d, up, n).setPosition(w.p0[0], 0, w.p0[1]); m.matrixAutoUpdate = false; g.add(m);
  });
  // döşəmə
  { const sh = new T.Shape(); G.poly.forEach((q, i) => (i ? sh.lineTo(q[0], -q[1]) : sh.moveTo(q[0], -q[1]))); const geo = new T.ShapeGeometry(sh), bx = G.box;
    const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2); for (let i = 0; i < pos.count; i++) { uv[i * 2] = (pos.getX(i) - bx.x0) / Math.max(1, bx.x1 - bx.x0); uv[i * 2 + 1] = (pos.getY(i) + bx.z1) / Math.max(1, bx.z1 - bx.z0); } geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    const fl = new T.Mesh(geo, on ? texMat(floorTex(RM.floor), '#ffffff', bx.x1 - bx.x0, bx.z1 - bx.z0, 0.62) : std('#f4f2ee', 0.9)); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; fl.userData.own = true; g.add(fl); }
  // divardakı obyektlər
  const frame = std('#f7f7f5', 0.4), glass = std('#dfeefa', 0.1, 0, { emissive: new T.Color('#cfe6f7'), emissiveIntensity: 0.6 }), grey = std('#a7a29a', 0.85), metal = std('#cfd4d8', 0.35, 0.6);
  const onWall = (w, o, s2, y, off, obj) => { const q = new T.Group(); q.add(obj); q.matrix.makeBasis(new T.Vector3(w.d[0], 0, w.d[1]), new T.Vector3(0, 1, 0), new T.Vector3(w.n[0], 0, w.n[1])).setPosition(w.p0[0] + w.d[0] * s2 + w.n[0] * off, y, w.p0[1] + w.d[1] * s2 + w.n[1] * off); q.matrixAutoUpdate = false; g.add(q); return q; };
  const box = (sx, sy, sz, mat, cx, cy, cz) => { const m = new T.Mesh(new T.BoxGeometry(sx, sy, sz), mat); m.position.set(cx, cy, cz); m.castShadow = m.receiveShadow = true; m.userData.own = true; return m; };
  pl.objs.forEach(o => {
    const oh = o.H || Hh;
    if (o.w < 0) { if (o.t === 'column') add(new T.BoxGeometry(o.W, oh, Math.max(50, o.D)), grey, o.px + o.W / 2, o.y + oh / 2, o.pz + Math.max(50, o.D) / 2); return; }
    const w = G.walls[o.w]; if (!w) return;
    const grp = new T.Group();
    if (o.t === 'window') {
      grp.add(box(o.W - 40, oh - 40, 6, glass, o.W / 2, oh / 2, -40));
      [[o.W / 2, 25, o.W, 50], [o.W / 2, oh - 25, o.W, 50], [25, oh / 2, 50, oh], [o.W - 25, oh / 2, 50, oh]].forEach(([x, y, a, b]) => grp.add(box(a, b, 70, frame, x, y, -35)));
      if (o.D > 0) grp.add(box(o.W + 100, 30, Math.min(o.D, 500), frame, o.W / 2, -15, Math.min(o.D, 500) / 2 - 60));
      onWall(w, o, o.x, o.y, 0, grp);
    } else if (o.t === 'door') {
      [[25, oh / 2, 50, oh], [o.W - 25, oh / 2, 50, oh], [o.W / 2, oh - 25, o.W, 50]].forEach(([x, y, a, b]) => grp.add(box(a, b, 90, frame, x, y, -20)));
      const leaf = new T.Group(), lw = o.W - 60; leaf.add(box(lw, oh - 40, 40, std('#d8cbb8', 0.6), (o.hinge === 'R' ? -1 : 1) * lw / 2, (oh - 40) / 2, 0));
      leaf.position.set(o.hinge === 'R' ? o.W - 30 : 30, 0, o.open === 'out' ? -60 : 30); leaf.rotation.y = (o.hinge === 'R' ? 1 : -1) * (o.open === 'out' ? -1 : 1) * 0.5; grp.add(leaf);
      onWall(w, o, o.x, o.y, 0, grp);
    } else if (o.t === 'column' || o.t === 'gas' || o.t === 'radiator' || o.t === 'beam') {
      const dd = Math.max(20, o.D), mat = o.t === 'gas' ? std('#e8c547', 0.5, 0.3) : o.t === 'radiator' ? std('#f3f3f1', 0.35, 0.2) : grey;
      grp.add(box(o.W, oh, dd, mat, o.W / 2, oh / 2, dd / 2));
      if (o.t === 'radiator') for (let x = 40; x < o.W - 20; x += 80) grp.add(box(20, oh - 40, dd + 8, mat, x, oh / 2, dd / 2));
      onWall(w, o, o.x, o.y, 0, grp);
    } else if (o.t === 'pipe') {
      const r = o.W / 2, cyl = new T.Mesh(new T.CylinderGeometry(r, r, o.dir === 'h' ? o.W : oh, 18), metal); cyl.castShadow = true; cyl.userData.own = true;
      if (o.dir === 'h') { const len = Math.max(o.W, o.H || 1000); cyl.geometry.dispose(); cyl.geometry = new T.CylinderGeometry(r, r, len, 18); cyl.rotation.z = Math.PI / 2; cyl.position.set(len / 2, r, o.D + r); }
      else cyl.position.set(r, oh / 2, o.D + r);
      grp.add(cyl); onWall(w, o, o.x, o.y, 0, grp);
    } else {
      const col = { socket: '#ffffff', switch: '#ffffff', light: '#fff4c8', water: '#c8d8e8', drain: '#6b6b6b', gasp: '#f2c94c', vent: '#e6e6e6' }[o.t];
      const n = o.t === 'socket' ? o.n || 1 : 1, plate = std(col, 0.45, 0, o.t === 'light' ? { emissive: new T.Color('#ffe9a8'), emissiveIntensity: 0.8 } : undefined);
      for (let k2 = 0; k2 < n; k2++) { grp.add(box(o.W, o.H || o.W, 12, plate, o.W / 2 + k2 * (o.W + 4), (o.H || o.W) / 2, 6)); if (o.t === 'socket') grp.add(box(o.W * 0.5, o.W * 0.5, 4, std('#d0d0d0', 0.6), o.W / 2 + k2 * (o.W + 4), o.W / 2, 13)); }
      onWall(w, o, o.x, o.y, 0, grp);
    }
  });
  g.traverse(q => { q.userData.own = true; if (q.isMesh && q.material) q.material.userData.own = true; });
  return g;
}
function cornerEdHTML(c, b) {
  const K = c.corner, L = K.type === 'L', hinged = c.doors.type === 'hinged';
  const seg = (k, val, items, act) => `<div class="seg" role="group">${items.map(([v, l]) => `<button type="button" ${act ? `data-act="${act}"` : `data-set="${k}"`} data-v="${v}"${typeof v === 'number' ? ' data-vt="int"' : ''} aria-pressed="${String(val) === String(v)}">${l}</button>`).join('')}</div>`;
  const doorsA = b.parts.filter(q => q.name === 'Qapı (A qanadı)'), doorsB = b.parts.filter(q => q.name === 'Qapı (B qanadı)'), doorsD = b.parts.filter(q => q.name === 'Qapı');
  const dInfo = ds => ds.length ? ds.length + ' × ' + fmt(ds[0].dim.w) + ' mm' : 'yoxdur';
  const aS = K.side === 'right' ? 'sol tərəf' : 'sağ tərəf', bS = K.side === 'right' ? 'sağ tərəf' : 'sol tərəf';   // A — arxa divar boyu, B — yan divar boyu
  return `<h3>Künc şkafı</h3>
    <div class="fld"><span>Forması</span>${seg('c.corner.type', K.type, [['L', 'L-forma'], ['diag', 'Diaqonal (çəp qapı)']])}</div>
    <div class="fld"><span>Hansı küncdə</span>${seg('', K.side, [['left', 'Sol künc'], ['right', 'Sağ künc']], 'cornerSide')}</div>
    <div class="line"><span>${L ? 'A qanadının dərinliyi' : 'Dərinlik'}</span>${mmIn('c.D', c.D, 100, 1200, 'in-c-D', 'mm', 'Dərinlik')}</div>
    ${L ? `<div class="line"><span>B qanadının dərinliyi<br><span class="info">0 — A ilə eyni</span></span>${mmIn('c.corner.D2', K.D2, 0, 1200, 'in-c-d2', 'mm', 'B qanadının dərinliyi')}</div>` : ''}
    <div class="line"><span>Rəflər</span>${stepHTML('c.corner.shelves', K.shelves, 1, 0, 12, 'in-c-sh', 'Rəf sayı')}</div>
    ${L ? `<div class="fld"><span>Asılqan borusu</span>${seg('c.corner.rod', K.rod, [['none', 'Yoxdur'], ['A', 'A qanadında'], ['B', 'B qanadında'], ['both', 'Hər ikisində']])}</div>
      ${K.rod !== 'none' ? '<p class="info" style="margin:0">Asılqanlı qanadda üstdə bir papaq rəfi olur, rəflər o biri qanaddadır. Qanadlar arakəsmə ilə ayrılır.</p>' : ''}` : ''}
    ${L ? `<div class="fld"><span>Alt, üst panel və rəflərin birləşməsi</span>${seg('c.corner.joint', K.joint || 'A', [['A', 'A qanadı uzun (' + aS + ')'], ['B', 'B qanadı uzun (' + bS + ')'], ['cnc', 'Bütöv L — CNC-də kəsilir']])}</div>
      <p class="info" style="margin:0">${K.joint === 'cnc' ? 'Hər panel bir parça L kimi kəsilir — birləşmə yeri yoxdur, iç küncdəki kəsik CNC-də açılır (qiymətə CNC işi düşür).' : K.joint === 'B' ? 'B qanadının (' + bS + ') detalları tam uzunluqdadır, A qanadınınkılar ona söykənir.' : 'A qanadının (' + aS + ') detalları tam uzunluqdadır, B qanadınınkılar ona söykənir.'}${K.rod !== 'none' ? ' Asılqan olduğu üçün rəflər qanadlara ayrıdır — seçim alt və üst panelə aiddir.' : ''}</p>` : ''}
    <div class="fld"><span>Qapılar</span>${seg('c.doors.type', c.doors.type, [['hinged', 'Petləli'], ['none', 'Qapısız']])}</div>
    ${hinged && L ? `<div class="fld"><span>Qapıların açılışı</span>${seg('c.corner.dmode', K.fold ? 'fold' : 'sep', [['fold', 'Qatlanan — 90° künc petləsi'], ['sep', 'Ayrı-ayrı qapılar']])}</div>
      ${K.fold ? '<p class="info" style="margin:0">Hər qanadda bir qapı: biri divar tərəfdən adi petlə ilə açılır, o biri ona küncdə 90° künc petləsi ilə bağlanır. Tutacaq bir dənədir — sərbəst ucda.</p>'
        : `<div class="line"><span>İç küncdə planka<br><span class="info">qapılar açılanda bir-birinə dəyməsin; «dar» — küncdəki ~2 sm aralığı örtən bağlayıcı planka</span></span>${seg('c.corner.cplank', K.cplank || 0, [[0, 'Dar (avto)'], [50, '50'], [70, '70'], [100, '100']])}</div>
        <div class="line"><span>Planka eni (öz ölçü)</span>${mmIn('c.corner.cplank', K.cplank || 0, 0, 200, 'in-c-cpk', 'mm', 'Künc plankasının eni')}</div>`}` : ''}
    ${hinged ? (L ? (K.fold ? '' : `<div class="line"><span>A qanadı qapıları<br><span class="info">${dInfo(doorsA)}</span></span>${seg('c.corner.dA', K.dA, [[-1, 'Avto'], [1, '1'], [2, '2'], [3, '3']])}</div>
      <div class="line"><span>B qanadı qapıları<br><span class="info">${dInfo(doorsB)}</span></span>${seg('c.corner.dB', K.dB, [[-1, 'Avto'], [1, '1'], [2, '2'], [3, '3']])}</div>
      ${cHingeHTML('A', doorsA, aS)}${cHingeHTML('B', doorsB, bS)}
      <p class="info" style="margin:0">Qapılar küncdə bir-birindən ~2 mm aralı durur — hansı açılsa da o birinə dəymir. Petlə yan panelə düşməyən qapı üçün içəridə 10 sm petlə plankası qoyulur, yeri açılış tərəfinə görə dəyişir.</p>`)
      : `<div class="line"><span>Çəp qapı<br><span class="info">${dInfo(doorsD)}</span></span>${seg('c.corner.dD', K.dD, [[-1, 'Avto'], [1, '1'], [2, '2']])}</div>`) : ''}
    <p class="info" style="margin:0">Tutacaq şkafın standart tutacağıdır — dəyişmək üçün düz şkafda seçib «bütün fasadlara» tətbiq edin və ya Konstruksiyada baxın.</p>`;
}


let frontRO = null, frontW = 0, frontK = 1, frontOX = 0, frontX0 = 0, frontOY = 0, frontFH = 0, fDrag = null;
const dragKey = k => /^(sh|dsh|dr|part|apart):/.test(k || '');
// elementi mütləq hündürlüyə (y0 — altı) qoy, «haradan ölçülür» seçimi saxlanılır
function setItemY(b, items, i, y0) {
  const sp = itemSpans(b, items), zb = b.innerBot, zt = b.mainTop, h = sp[i][1] - sp[i][0], it = items[i];
  y0 = Math.max(zb, Math.min(zt - h, y0)); const y1 = y0 + h, r = v => Math.max(0, Math.round(v));
  if (it.from === 'top') it.at = r(zt - y1);
  else if (it.from === 'below') it.at = r(i < items.length - 1 ? y0 - sp[i + 1][1] : y0 - zb);
  else if (it.from === 'above') it.at = r(i > 0 ? sp[i - 1][0] - y1 : zt - y1);
  else it.at = r(y0 - zb);
  return [y0, y1];
}
function dragStart(e, key) {
  const info = partInfo(); if (!info || info.p.sec === undefined) return;
  if (/^a?part:/.test(key)) {
    const i = info.p.sec, b = info.b; if (!b.secs[i + 1]) return;
    fDrag = { part: true, key, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, sec: i, w0: b.secs[i].w, w1: b.secs[i + 1].w };
    return;
  }
  fDrag = { key, id: e.pointerId, y: e.clientY, moved: false, sec: info.p.sec };
}
// arakəsməni sağa-sola: qonşu iki bölmənin eni dəyişir
function partDragMove(e) {
  const d = fDrag;
  if (!d.moved) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return; d.moved = true; V.tap = null; try { e.target.setPointerCapture(e.pointerId); } catch (er) { /* yox */ } $('#front').classList.add('dragging'); }
  e.preventDefault();
  let dmm;
  if (d.plane) { const pt = ray3D(e, d.plane); if (!pt) return; dmm = pt.clone().applyMatrix4(d.inv).x - d.lx; } else dmm = (e.clientX - d.x) / frontK;
  const tot = d.w0 + d.w1, a = Math.round(Math.max(100, Math.min(tot - 100, d.w0 + dmm)));
  const c = C(), s0 = c.sections[d.sec], s1 = c.sections[d.sec + 1]; if (!s0 || !s1) return;
  s0.w = a; s1.w = Math.round((tot - a) * 2) / 2;
  toast('Bölmə ' + (d.sec + 1) + ': ' + fmt(s0.w) + ' mm · bölmə ' + (d.sec + 2) + ': ' + fmt(s1.w) + ' mm');
  if (d.raf) return;
  d.raf = requestAnimationFrame(() => { if (!fDrag) return; fDrag.raf = 0; afterEdit('s.w', 'input'); drawFront(); });
}
// bölməni verilmiş yerdən (şkafın solundan, mm) ikiyə böl
function splitSection(si, xmm) {
  const c = C(); if (!c || E.isFreeKind(c.kind) || E.isCornerKind(c.kind)) return;
  if (c.sections.length >= 12) { toast('Ən çox 12 bölmə'); return; }
  const b = E.build(c, S), sc = b.secs[si]; if (!sc) return;
  const left = Math.round(xmm - sc.x0 - b.t / 2), right = Math.round((sc.w - left - b.t) * 2) / 2;
  if (left < 100 || right < 100) { toast('Bölmə çox dardır — 100 mm-dən az qalır'); return; }
  const s0 = c.sections[si], s1 = E.clone(s0); s1.id = E.uid(); s1.items = []; if (s1.mode === 'manual') { s1.mode = 'auto'; }
  s0.w = left; s1.w = right;
  c.sections.splice(si + 1, 0, s1);
  P().cabinets[ui.cab] = E.normCabinet(c, S); ui.sec = si;
  touchP(); mark3D(); renderChips(); renderCabArea(); renderTop();
  toast('Bölmə ikiyə bölündü: ' + fmt(left) + ' + ' + fmt(right) + ' mm — arakəsməni seçib sürüşdürə bilərsiniz');
}
function dragMove(e) {
  const d = fDrag; if (!d || e.pointerId !== d.id) return;
  if (d.part) return partDragMove(e);
  const dy = e.clientY - d.y;
  if (!d.moved) {
    if (Math.abs(dy) < 6) return;
    d.moved = true;
    convertToManual(d.sec);
    const it = partItem(); if (!it) { fDrag = null; return; }
    const c = C(), s = c.sections[d.sec], b = E.build(c, S), i = s.items.indexOf(it);
    d.item = it.id; d.y0 = itemSpans(b, s.items)[i][0]; d.y = e.clientY;
    if (d.plane) { const pt = ray3D(e, d.plane); if (!pt) { fDrag = null; return; } d.wy = pt.y; }
    try { e.target.setPointerCapture(e.pointerId); } catch (er) { /* yox */ }
    $('#front').classList.add('dragging');
    return;
  }
  e.preventDefault();
  let dmm;
  if (d.plane) { const pt = ray3D(e, d.plane); if (!pt) return; dmm = pt.y - d.wy; } else dmm = -dy / frontK;
  const c = C(), s = c.sections[d.sec]; if (!s) return;
  const i = s.items.findIndex(x => x.id === d.item); if (i < 0) return;
  const b = E.build(c, S), [y0, y1] = setItemY(b, s.items, i, d.y0 + dmm);
  if (d.raf) return;
  d.raf = requestAnimationFrame(() => { if (!fDrag) return; fDrag.raf = 0; afterEdit('s.items.' + i + '.at', 'input'); drawFront(); hl3D(); });
  d.txt = 'aşağıdan ' + fmt(Math.round(y0 - b.innerBot)) + ' · yuxarıdan ' + fmt(Math.round(b.mainTop - y1)) + ' mm';
  toast(d.txt);
}
function ray3D(e, plane) {
  const T = window.THREE, el = V.r.domElement, rc = el.getBoundingClientRect();
  const m = new T.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
  const ray = new T.Raycaster(); ray.setFromCamera(m, V.cam);
  return ray.ray.intersectPlane(plane, new T.Vector3());
}
function pick3D(e) {
  const T = window.THREE, el = V.r.domElement, rc = el.getBoundingClientRect();
  const m = new T.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
  const ray = new T.Raycaster(); ray.setFromCamera(m, V.cam);
  const vis = o => { for (let x = o; x; x = x.parent) if (x.visible === false) return false; return true; };
  return ray.intersectObject(V.root, true).find(h => h.object.isMesh && h.object.userData && h.object.userData.pkey && vis(h.object));
}
function pickNode3D(e) {
  const T = window.THREE, el = V.r.domElement, rc = el.getBoundingClientRect(), ray = new T.Raycaster();
  ray.setFromCamera(new T.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), V.cam);
  const pk = ui.cbPick, c = C();
  if (!c || !c.gen || c.id !== pk.cab) { ui.cbPick = null; pickBar(); mark3D(); return; }
  let grp = null; V.root.traverse(o => { if (o.userData && o.userData.cabId === c.id && !grp) grp = o; }); if (!grp) return;
  const vis = o => { for (let x = o; x; x = x.parent) if (x.visible === false) return false; return true; };
  // əvvəl nöqtələr (rəf səviyyəsi), sonra metal detallar
  const nodes = []; grp.traverse(o => { if (o.isMesh && o.userData.node) nodes.push(o); });
  const hn = ray.intersectObjects(nodes, false)[0], b = E.build(c, S), inv = new T.Matrix4().copy(grp.matrixWorld).invert();
  let P0;
  if (hn) { const n = hn.object.userData.node, post = b.parts.find(p => p.metal && p.metal.axis === 'y' && /^Dirək \d+$/.test(p.name) && Math.abs(p.box.x + p.box.sx / 2 - n.x) < 1 && Math.abs(p.box.z + p.box.sz / 2 - n.z) < 1); P0 = E.loftPoint(c, b, n, post); }
  else { const isMet = k => { const p = b.parts.find(q => q.key === k); return p && p.metal; }, h = ray.intersectObject(grp, true).find(x => x.object.isMesh && x.object.userData.pkey && !x.object.userData.node && vis(x.object) && isMet(x.object.userData.pkey));
    if (!h) { toast('Metal hissəyə toxunun — dirək və ya profil'); return; }
    const lp = h.point.clone().applyMatrix4(inv); P0 = E.loftPoint(c, b, { x: lp.x, y: lp.y, z: lp.z }, b.parts.find(p => p.key === h.object.userData.pkey)); }
  if (P0.err) { toast(P0.err); return; }
  if (!pk.A) { pk.A = P0; pickBar(); mark3D(); return; }
  const r = E.loftBrace2(pk.A, P0);
  if (r.err) { toast(r.err); return; }
  ui.cbPick = null; pickBar();
  if (!window.matchMedia('(min-width: 1000px)').matches) setTab('olcu');
  c.gen.cb = (c.gen.cb || []).concat([r.q]); regenFree(); toast('Bərkitmə əlavə olundu');
}
function pickBar() {
  const v = $('#viewer'); if (!v) return; let bar = v.querySelector('.pickbar');
  if (!ui.cbPick) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.className = 'pickbar'; v.appendChild(bar); }
  bar.innerHTML = `<span>${ui.cbPick.A ? '<b>2-ci nöqtə:</b> bərkitmənin bitdiyi yerə toxunun' : '<b>1-ci nöqtə:</b> bərkitmənin başladığı yerə toxunun (dirək, profil və ya mavi nöqtə)'}</span><button type="button" class="btn ghost" data-act="loftCbCancel">Ləğv et</button>`;
}
function tap3D(e) {
  const tp = V.tap; V.tap = null;
  if (LIVE_Q) return;
  if (!tp || fDrag || !V.ok || !V.root || Math.hypot(e.clientX - tp.x, e.clientY - tp.y) > 6 || Date.now() - tp.t > 600) return;
  if (ui.cbPick) { pickNode3D(e); return; }
  if (ui.meas) { measTap(e); return; }
  const hit = pick3D(e);
  // iki dəfə toxunmaq: qapı açılır / bağlanır (siyirmə çıxır / girir). Qapıya bir toxunuş 300 ms gözləyir — ikinci gəlsə redaktor açılmır
  const lt = V.lastTap, now = Date.now();
  if (hit && lt && now - lt.t < 450 && Math.hypot(e.clientX - lt.x, e.clientY - lt.y) < 40 && dynToggle(hit.object)) { clearTimeout(lt.tm); V.lastTap = null;
    const d0 = dynOf(hit.object); if (d0 && d0.tg > 0.01 && ui.door !== 'open') toast((d0.k === 'drawer' ? 'Siyirmə çıxdı' : 'Qapı açıldı') + ' — yalnız 3D baxış; bağlamaq üçün yenə 2 dəfə toxunun və ya «Bağlı»');
    return; }
  if (hit && dynOf(hit.object)) { clearTimeout(lt && lt.tm); V.lastTap = { x: e.clientX, y: e.clientY, t: now, tm: setTimeout(() => { V.lastTap = null; tapSel(hit); }, 300) }; return; }
  V.lastTap = null;
  if (!hit) { if (P().cabinets.length > 1 && !ui.all) allOn(); return; }   // boş yerə toxunmaq — bütün şkaflar
  tapSel(hit);
}
// ── Metr (ruletka): 3D-də iki nöqtə arasındakı məsafə. Nöqtə detalın küncünə / kənarına yapışır ──
function measToggle(on) {
  ui.meas = on === undefined ? !ui.meas : !!on; V.measA = null; V.measH = null; V.measLast = null;
  if (ui.meas) { ui.cbPick = null; pickBar(); if (ui.part) { ui.part = null; ui.hl = null; closeSheets(); try { hl3D(); } catch (e) { /* yox */ } } }
  measBar(); measDraw(); render3DTools();
}
// Nöqtə seçimi: 1) şkafın ümumi küncləri, 2) detalların küncləri, 3) kənarlar, 4) sərbəst nöqtə. Görünməyən (arxada qalan) nöqtələr seçilmir.
function measObjs() {
  const out = [], skip = o => { for (let x = o; x; x = x.parent) if (x.visible === false || (x.userData && (x.userData.meas || x.userData.room))) return true; return false; };
  V.root.traverse(o => { if (!o.isMesh || !o.geometry || skip(o)) return; if (o.material && o.material.transparent && o.material.opacity < 0.5) return; out.push(o); });
  return out;
}
function measPick(e) {
  const T = window.THREE, el = V.r.domElement, rc = el.getBoundingClientRect(), touch = e.pointerType === 'touch' || e.pointerType === 'pen';
  const m = new T.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
  const ray = new T.Raycaster(); ray.setFromCamera(m, V.cam);
  const objs = measObjs(), hits = ray.intersectObjects(objs, false), hit = hits[0];
  const loc = w => { const q = V.root.worldToLocal(w.clone()); return [Math.round(q.x * 2) / 2, Math.round(q.y * 2) / 2, Math.round(q.z * 2) / 2]; };
  if (ui.measFree) return hit ? { p: loc(hit.point), kind: 'free', w: hit.point.clone() } : null;
  V.root.updateMatrixWorld(true);
  const camP = V.cam.position.clone();
  const scr = w => { const v = w.clone().project(V.cam); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * rc.width + rc.left, (-v.y * 0.5 + 0.5) * rc.height + rc.top]; };
  // görünürmü: kameradan nöqtəyə gedən şüa yolda başqa səthə dəyməməlidir
  // tol: şkafın ümumi küncü dəzgahın çıxıntısı kimi az örtülsə də (≤ 60 mm) seçilə bilir
  const seen = (w, tol) => { const dir = w.clone().sub(camP), d = dir.length(); const r2 = new T.Raycaster(camP, dir.normalize(), 0, d); const h = r2.intersectObjects(objs, false)[0]; return !h || h.distance >= d - Math.max(tol || 3, d * 0.0015); };
  const boxOf = o => { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); return o.geometry.boundingBox; };
  const corners = (bb, mw) => { const r = []; for (let i = 0; i < 8; i++) r.push(new T.Vector3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(mw)); return r; };
  // şkafların ümumi qutuları (yalnız detallar: ölçü xətləri, etiketlər daxil deyil)
  const cabs = new Map();
  // xırda furnitura: iki ölçüsü 45 mm-dən kiçik (tutacaq, çəngəl, boru, reyka, ayaq) — künc kimi götürülmür, şkafın qutusunu böyütmür
  const small = o => { const z = boxOf(o).getSize(new T.Vector3()), d = [z.x, z.y, z.z].sort((a, b) => a - b); return d[1] < 45; };
  objs.forEach(o => { let g = null; for (let x = o; x; x = x.parent) if (x.userData && x.userData.cabId !== undefined) g = x; if (!g || !o.userData.pkey) return;   // ən xarici şkaf qrupu (qapı alt-qrupları deyil)
    const inv = cabs.has(g) ? cabs.get(g).inv : new T.Matrix4().copy(g.matrixWorld).invert(); if (!cabs.has(g)) cabs.set(g, { inv, bb: new T.Box3(), low: Infinity });
    const lb = boxOf(o).clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)), cb = cabs.get(g);
    if (small(o)) cb.low = Math.min(cb.low, lb.min.y); else cb.bb.union(lb); });
  cabs.forEach(c => { if (!c.bb.isEmpty() && c.low < c.bb.min.y) c.bb.min.y = c.low; });   // ayaqlar: hündürlük döşəməyə qədər
  const R1 = touch ? 56 : 28, R2 = touch ? 24 : 14, RE = touch ? 24 : 14, cand = [];
  cabs.forEach((c, g) => { if (!c.bb.isEmpty()) corners(c.bb, g.matrixWorld).forEach(w => cand.push({ w, kind: 'cab', bonus: 16, R: R1 })); });
  objs.forEach(o => { if (!o.userData.pkey && !o.userData.pacc && o.geometry.type !== 'BoxGeometry') return; if (small(o)) return; const bb = boxOf(o); corners(bb, o.matrixWorld).forEach(w => cand.push({ w, kind: 'corner', bonus: 0, R: R2 })); });   // dəzgah, sokol və s. də
  // toxunulan səthdən xeyli arxada olan nöqtələr cəzalanır — barmağın altındakı ön tərəf üstündür
  const hd = hit ? hit.distance : 0, depthPen = w => hd ? Math.max(0, w.distanceTo(camP) - hd) / hd * 260 : 0;
  const near = [];
  cand.forEach(c => { const s2 = scr(c.w); if (!s2) return; const d = Math.hypot(s2[0] - e.clientX, s2[1] - e.clientY); if (d <= c.R) near.push(Object.assign(c, { d, sc: d - c.bonus + depthPen(c.w) })); });
  near.sort((a, b) => a.sc - b.sc);
  let bc = null;
  for (let i = 0, n = 0; i < near.length && n < 14; i++) { const c = near[i]; if (i && near[i - 1].w.distanceTo(c.w) < 0.5) continue; n++; if (seen(c.w, c.kind === 'cab' ? 60 : 3)) { bc = c; break; } }
  if (bc && bc.kind === 'cab') return { p: loc(bc.w), kind: 'cab', w: bc.w };
  // kənarlar: əvvəl şkafın ümumi kənarları, sonra toxunulan detalın kənarları
  const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  let best = null, bd = 1e9, bk = 0, be = null;
  const edges = (C8, pri) => EDG.forEach(([i, j]) => { const A = C8[i], B = C8[j], sa = scr(A), sb = scr(B); if (!sa || !sb) return;
    const vx = sb[0] - sa[0], vy = sb[1] - sa[1], L2 = vx * vx + vy * vy; if (L2 < 4) return;
    const t = Math.max(0, Math.min(1, ((e.clientX - sa[0]) * vx + (e.clientY - sa[1]) * vy) / L2)), d = Math.hypot(sa[0] + vx * t - e.clientX, sa[1] + vy * t - e.clientY);
    const w = A.clone().lerp(B, t), sc = d - pri + depthPen(w);
    if (d <= RE && sc < bd && seen(w)) { bd = sc; best = w; bk = d; be = [A, B]; } });
  cabs.forEach((c, g) => { if (!c.bb.isEmpty()) edges(corners(c.bb, g.matrixWorld), 6); });
  if (hit && !small(hit.object)) edges(corners(boxOf(hit.object), hit.object.matrixWorld), 0);
  // detalın küncü kənardan üstündür, əgər kənardan çox uzaqda deyilsə
  if (bc && (!best || bc.d <= bk + 10)) return { p: loc(bc.w), kind: 'corner', w: bc.w };
  if (best) return { p: loc(best), kind: 'edge', w: best, e: be.map(w => { const q = V.root.worldToLocal(w.clone()); return [q.x, q.y, q.z]; }) };
  if (!hit) return null;
  return { p: loc(hit.point), kind: 'free', w: hit.point.clone() };
}
const MEAS_KIND = { cab: 'şkafın küncü', corner: 'detalın küncü', edge: 'kənar', free: 'sərbəst nöqtə' };
function measTap(e) {
  const q = measPick(e);
  if (!q) { toast('Detalın üstünə toxunun'); return; }
  if (!V.measA) { V.measA = q; try { navigator.vibrate && navigator.vibrate(10); } catch (er) { /* yox */ } }
  else { let a = V.measA.p.slice(), b = q.p.slice();
    // kənar nöqtəsi öz kənarı boyunca qarşı nöqtənin tam qarşısına sürüşür — ölçü kənara perpendikulyar olur
    const onEdge = (E2, p0) => { const d = [0, 1, 2].map(k => E2[1][k] - E2[0][k]), L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; if (L2 < 1) return null;
      const t = Math.max(0, Math.min(1, ((p0[0] - E2[0][0]) * d[0] + (p0[1] - E2[0][1]) * d[1] + (p0[2] - E2[0][2]) * d[2]) / L2)); return [0, 1, 2].map(k => Math.round((E2[0][k] + d[k] * t) * 2) / 2); };
    if (!ui.measFree) { if (q.kind === 'edge' && q.e) b = onEdge(q.e, a) || b; else if (V.measA.kind === 'edge' && V.measA.e) a = onEdge(V.measA.e, b) || a; }
    // kənar / sərbəst nöqtədə xətt oxa düzlənir (az çəpliyi düzəldir); künclər dəqiq qalır
    if (!ui.measFree && (q.kind === 'edge' || q.kind === 'free' || V.measA.kind === 'edge' || V.measA.kind === 'free')) { const d = [0, 1, 2].map(k => b[k] - a[k]), L = Math.hypot(...d), big = Math.max(...d.map(Math.abs));
      [0, 1, 2].forEach(k => { if (Math.abs(d[k]) !== big && Math.abs(d[k]) < Math.max(15, L * 0.07)) b[k] = a[k]; }); }
    if (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 0.5) { toast('İkinci nöqtə birinci ilə eynidir'); return; }
    V.meas = (V.meas || []).concat([{ a, b, ka: V.measA.kind, kb: q.kind }]).slice(-12); V.measA = null; }
  V.measLast = q.kind; measBar(); measDraw();
}
function measHover(e) {
  if (!ui.meas || !V.ok || !V.root || e.pointerType === 'touch' || e.buttons) return;
  if (V.measHv) return; V.measHv = requestAnimationFrame(() => { V.measHv = 0; const q = (() => { try { return measPick(e); } catch (er) { return null; } })(); V.measH = q; measDraw(); });
}
const measLen = m => Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1], m.b[2] - m.a[2]);
function measTxt(m) { const r = v => fmt(Math.round(Math.abs(v) * 2) / 2), d = [m.b[0] - m.a[0], m.b[1] - m.a[1], m.b[2] - m.a[2]], parts = [];
  if (Math.abs(d[0]) >= 0.5) parts.push('en ' + r(d[0])); if (Math.abs(d[1]) >= 0.5) parts.push('hündürlük ' + r(d[1])); if (Math.abs(d[2]) >= 0.5) parts.push('dərinlik ' + r(d[2]));
  return { L: fmt(Math.round(measLen(m) * 2) / 2), ax: parts.length > 1 ? parts.join(' · ') : '' }; }
function measBar() {
  const v = $('#viewer'); if (!v) return; let bar = v.querySelector('.measbar');
  if (!ui.meas) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.className = 'measbar'; v.appendChild(bar); }
  { const tb = v.querySelector('.vtools'); bar.style.top = ((tb ? tb.offsetTop + tb.offsetHeight : 0) + 8) + 'px'; }
  const L = V.meas || [], last = L[L.length - 1], t = last && measTxt(last);
  const kd = V.measLast ? ` <small class="meask">· ${MEAS_KIND[V.measLast]}</small>` : '';
  // dar ekranda (telefon) panel tək sətir qalır: izah qısalır, düymələr ikon olur — şkafın künclərini örtməsin
  const B = (act, ic, txt, cls, extra) => `<button type="button" class="btn ${cls || 'ghost'}" data-act="${act}" aria-label="${txt}" title="${txt}"${extra || ''}><span class="mi">${ic}</span><span class="ml">${ic} ${txt}</span></button>`;
  bar.innerHTML = `<span>📏 ${V.measA ? '<b>2-ci nöqtə</b><span class="ml">: bitdiyi yerə toxunun</span>' + kd : last ? `<b class="measv">${t.L} mm</b>${t.ax ? ` <small class="ml">(${t.ax})</small>` : ''}${kd}` : `<b>1-ci nöqtə</b><span class="ml">: ${ui.measFree ? 'istədiyiniz dəqiq yerə toxunun' : 'küncə yaxın toxunun — özü küncə yapışır'}</span>`}</span>`
    + `<span class="row" style="gap:6px;flex-wrap:nowrap">${B('measFree', ui.measFree ? '🎯' : '📐', ui.measFree ? 'Sərbəst' : 'Künc', 'ghost measfree', ` aria-pressed="${!!ui.measFree}"`)}${L.length || V.measA ? B('measUndo', '↶', 'Geri') + B('measClear', '🗑', 'Sil') : ''}${B('measOff', '✕', 'Bağla', ' ')}</span>`;
}
function measDraw(inRebuild) {
  if (!V.ok || !V.root) return;
  const T = window.THREE;
  if (V.measG) { V.measG.traverse(o => { if (o.geometry) o.geometry.dispose(); }); if (V.measG.parent) V.measG.parent.remove(V.measG); V.measG = null; }
  V.labels = V.labels.filter(l => { if (l.meas) { l.el.remove(); return false; } return true; });
  if (!ui.meas) { if (!inRebuild) kick(); return; }
  const g = new T.Group(); g.userData.meas = true; g.userData.own = true; V.measG = g; V.root.add(g);
  if (!V.measMat) { V.measMat = new T.LineBasicMaterial({ color: new T.Color('#e5157a'), depthTest: false, transparent: true }); V.measDot = new T.MeshBasicMaterial({ color: new T.Color('#e5157a'), depthTest: false, transparent: true }); V.measDotA = new T.MeshBasicMaterial({ color: new T.Color('#1565ff'), depthTest: false, transparent: true }); }
  const R = 9, dot = (p, mt) => { const m = new T.Mesh(new T.SphereGeometry(R, 14, 10), mt); m.position.set(p[0], p[1], p[2]); m.renderOrder = 1001; m.userData.meas = true; m.raycast = () => {}; g.add(m); };
  (V.meas || []).forEach(m => {
    const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(...m.a), new T.Vector3(...m.b)]), V.measMat); l.renderOrder = 1000; l.raycast = () => {}; g.add(l);
    dot(m.a, V.measDot); dot(m.b, V.measDot);
    const el = document.createElement('div'); el.className = 'vlab vmeas'; el.textContent = measTxt(m).L + ' mm'; $('#vlabels').appendChild(el);
    V.labels.push({ el, g, meas: true, p: new T.Vector3((m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2, (m.a[2] + m.b[2]) / 2), pri: 0 });
  });
  if (V.measA) dot(V.measA.p, V.measDotA);
  if (V.measH) { if (!V.measRing) V.measRing = { cab: new T.MeshBasicMaterial({ color: new T.Color('#16a34a'), depthTest: false, transparent: true, opacity: 0.9 }), corner: new T.MeshBasicMaterial({ color: new T.Color('#16a34a'), depthTest: false, transparent: true, opacity: 0.7 }), edge: new T.MeshBasicMaterial({ color: new T.Color('#f59e0b'), depthTest: false, transparent: true, opacity: 0.8 }), free: new T.MeshBasicMaterial({ color: new T.Color('#6b7280'), depthTest: false, transparent: true, opacity: 0.6 }) };
    const hm = new T.Mesh(new T.SphereGeometry(V.measH.kind === 'free' ? 6 : 12, 14, 10), V.measRing[V.measH.kind]); hm.position.set(...V.measH.p); hm.renderOrder = 1002; hm.raycast = () => {}; g.add(hm);
    if (V.measA) { const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(...V.measA.p), new T.Vector3(...V.measH.p)]), V.measMat); l.renderOrder = 1000; l.raycast = () => {}; g.add(l); } }
  if (!inRebuild) { V.dirty = true; kick(); }
}
// ── Şkafdakı səhvlər 3D-də: qırmızı «!» işarəsi səhvin olduğu yerdə; toxunanda izah və düzəliş ──
const DFIX_LBL = { hingeN: 'Petlə sayını artır', hingeAuto: 'Petlələri avtomatik yerləşdir', hingePos: 'Petləni rəfdən uzaqlaşdır', resetSize: 'Avtomatik ölçüyə qaytar', style: 'Görünüşü uyğunlaşdır', cncF: 'Xonça kənarını uyğunlaşdır', lock: 'Uyğun kilid seç', lockAuto: 'Kilidi tutacaqdan uzaqlaşdır', profW: 'Nazik profil seç', handleH: 'Qısa tutacaq seç' };
function warnCollect(B3) {
  const p = P(), G = new Map();
  const put = (i, anchor, at, item) => { const k = i + '|' + anchor; if (!G.has(k)) G.set(k, { i, cid: p.cabinets[i].id, at, items: [] }); const g = G.get(k); if (!g.items.some(x => x.msg === item.msg)) g.items.push(item); };
  // işarə detalın yuxarı-sağ küncünə yaxın — detalın ortasına toxunmaq (qapını açmaq, redaktə) mane olmasın
  const partAt = (b, key) => { const q = key && b.parts.find(x => x.key === key); return q && q.box ? [q.box.x + q.box.sx - Math.min(70, q.box.sx * 0.22), q.box.y + q.box.sy - Math.min(70, q.box.sy * 0.18), q.box.z + q.box.sz + 2] : null; };
  const cabAt = b => [b.W / 2, b.H - 60, (b.D || 0) + 2];
  let DC = []; try { DC = E.doorCheck(p, S); } catch (e) { /* yox */ }
  const CL = colList();
  B3.forEach(({ i, c, b }) => {
    if (!b || !b.parts) return;
    // 1) konstruktiv yoxlama
    E.logicIssues(c, b, S).forEach(x => put(i, x.anchor || 'cab', x.at, { lvl: x.lvl, msg: x.msg, key: x.key, fixes: x.fix ? [Object.assign({ src: 'logic' }, x.fix)] : [] }));
    // 2) qurulma xəbərdarlıqları (bölmə / detal adı ilə)
    // yumşaq qeydlər (qeyri-standart ölçü) və qapı yoxlamasında onsuz da olanlar burada göstərilmir
    (b.warn || []).filter(w => !/qeyri-standartdır|hündürlük adətən|standart həddə gətirildi|^Qapı eni|tutacağı fasaddan uzundur/.test(w)).forEach(w => { const m = /^Bölmə (\d+)/.exec(w), sc = m && b.secs && b.secs[+m[1] - 1];
      const pt = !sc && b.parts.find(q => q.box && q.name && w.startsWith(q.name + ':'));
      const at = sc ? [sc.x0 + sc.w / 2, ((b.innerBot || 0) + (b.mainTop || b.H)) / 2, (b.D || 0) + 2] : pt ? partAt(b, pt.key) || cabAt(b) : cabAt(b);
      put(i, sc ? 'sec' + sc.i : pt ? 'p' + pt.key : 'cab', at, { lvl: 'warn', msg: w, key: pt ? pt.key : null, sec: sc ? sc.i : null, fixes: [] }); });
    // 3) qapılar (petlə, ölçü, xonça, kilid, tutacaq)
    DC.filter(d => d.ci === i).forEach(d => d.issues.filter(x => x.lvl !== 'info').forEach(x => { const k = d.key || d.pkey;
      put(i, 'd' + (k || d.di), partAt(b, k) || cabAt(b), { lvl: x.lvl === 'err' ? 'err' : 'warn', msg: d.name + ': ' + x.msg, key: k, fixes: x.fix && d.key ? [{ src: 'door', id: drId(d), f: x.fix, label: DFIX_LBL[x.fix.t] || 'Düzəlt' }] : [] }); }));
    // 4) açılış: qapı / siyirmə divara və ya başqa şkafa dəyir
    CL.forEach((w, k) => { if (w.i !== i) return; put(i, 'd' + (w.key || 'col'), partAt(b, w.key) || cabAt(b), { lvl: 'err', msg: w.msg.replace(/^№\d+ «[^»]*»: /, ''), key: w.key,
      fixes: (w.kind === 'door' ? [{ src: 'col', k, how: 'flip', label: 'Petləni o biri tərəfə keçir' }] : []).concat([{ src: 'col', k, how: 'plank', label: 'Yanına 50 mm planka' }]) }); });
  });
  return [...G.values()].map(g => Object.assign(g, { lvl: g.items.some(x => x.lvl === 'err') ? 'err' : 'warn' }));
}
function warn3D(B3) {
  const T = window.THREE, L = warnCollect(B3); V.warnG = L; V.warnN = L.reduce((n, g) => n + g.items.length, 0);
  L.forEach((w, k) => { const it = B3.find(x => x.i === w.i); if (!it) return;
    const el = document.createElement('button'); el.type = 'button'; el.className = 'vwarn' + (w.lvl === 'err' ? ' err' : ''); el.dataset.act = 'warnPop'; el.dataset.w = k;
    el.setAttribute('aria-label', 'Xəbərdarlıq: ' + w.items[0].msg); el.innerHTML = '!' + (w.items.length > 1 ? '<small>' + w.items.length + '</small>' : '');
    $('#vlabels').appendChild(el); V.labels.push({ el, g: it.g, p: new T.Vector3(...w.at), pri: -1, warn: true }); });
  render3DTools();
}
function warnPop(k) {
  const w = V.warnG && V.warnG[k], v = $('#viewer'); if (!w || !v) return;
  let el = $('#warnPop'); if (!el) { el = document.createElement('div'); el.id = 'warnPop'; el.className = 'warnpop'; el.setAttribute('role', 'dialog'); v.appendChild(el); }
  const tb = v.querySelector('.vtools'); el.style.top = ((tb ? tb.offsetTop + tb.offsetHeight : 0) + 8) + 'px';
  const c = P().cabinets[w.i];
  el.innerHTML = `<div class="wph"><b>⚠ ${esc(c ? c.name : '')}</b><button type="button" class="btn ghost" data-act="warnClose" aria-label="Bağla">✕</button></div>`
    + w.items.map((x, j) => `<div class="wpi wpi-${x.lvl}"><p>${x.lvl === 'err' ? '🔴' : '🟠'} ${esc(x.msg)}</p><div class="row" style="gap:6px;flex-wrap:wrap">${x.fixes.map((f, fi) => `<button type="button" class="btn pri" data-act="warnFix" data-w="${k}" data-j="${j}" data-f="${fi}">🔧 ${esc(f.label)}</button>`).join('')}<button type="button" class="btn ghost" data-act="warnGo" data-w="${k}" data-j="${j}">${x.key ? 'Detalı aç' : 'Şkafı aç'}</button></div></div>`).join('');
}
function warnFix(k, j, fi) {
  const w = V.warnG && V.warnG[k], x = w && w.items[j], f = x && x.fixes[fi]; if (!f) return;
  const p = P(), i = p.cabinets.findIndex(c => c.id === w.cid); if (i < 0) return;
  const wp = $('#warnPop'); if (wp) wp.remove();
  if (f.src === 'logic') {
    if (f.t === 'split') { ui.all = false; ui.cab = i; ensureCur(); const b = E.build(C(), S), sc = b.secs[f.si]; if (sc) splitSection(f.si, sc.x0 + sc.w / 2); }
    else { const c = p.cabinets[i]; if (f.t === 'D') c.D = f.v; else if (f.t === 'shelves' && c.sections[f.si]) c.sections[f.si].shelves = f.n;
      p.cabinets[i] = E.normCabinet(c, S); touchP(); mark3D(); safeAll([renderChips, renderCabArea, renderTop, renderWarn]); toast('Düzəldildi'); }
  } else if (f.src === 'door') { const d = drFind(f.id); if (d) { drMod([d], m => drApplyFix(m, f.f, d)); toast('Düzəldildi'); } }
  else if (f.src === 'col') colFix(f.k, f.how);
  mark3D();
}
function warnGo(k, j) {
  const w = V.warnG && V.warnG[k], x = w && w.items[j]; if (!w) return;
  const i = P().cabinets.findIndex(c => c.id === w.cid); if (i < 0) return;
  const wp = $('#warnPop'); if (wp) wp.remove();
  ui.all = false; ui.cab = i; if (x && x.sec != null) ui.sec = x.sec; ensureCur(); renderChips(); renderCabArea(); mark3D(); render3DTools();
  if (x && x.key) setTimeout(() => openPart(x.key), 30); else if (!window.matchMedia('(min-width: 1000px)').matches) setTab('olcu');
}
function tapSel(hit) {
  let cid = null; for (let x = hit.object; x; x = x.parent) if (x.userData && x.userData.cabId !== undefined) cid = x.userData.cabId;
  const pj = P(), idx = pj.cabinets.findIndex(c => c.id === cid);
  if (idx >= 0 && (idx !== ui.cab || ui.all)) { ui.all = false; ui.cab = idx; ui.sec = 0; ensureCur(); renderChips(); renderCabArea(); mark3D(); }
  openPart(hit.object.userData.pkey); if ($('#secEd')) renderSecEd();
}
// toxunulan obyektin qapısı / siyirməsi (V.dyn) — açıq isə bağla, bağlı isə aç
function dynOf(obj) {
  const anc = new Set(); for (let x = obj; x; x = x.parent) anc.add(x);
  let d = null, depth = 1e9;
  V.dyn.forEach(q => { if (q.k !== 'door' && q.k !== 'drawer') return; if (!anc.has(q.o)) return; let n = 0; for (let x = obj; x && x !== q.o; x = x.parent) n++; if (n < depth) { depth = n; d = q; } });
  return d;
}
function dynToggle(obj) {
  const d = dynOf(obj);
  if (!d) return false;
  const open = d.tg > (d.k === 'drawer' ? 1 : 0.01), tgOf = q => q.k === 'drawer' ? (q.depth || 300) * 0.55 : 1.75;
  let grp = null; for (let x = obj; x; x = x.parent) if (x.userData && x.userData.cabId !== undefined) { grp = x; break; }
  // qatlanan künc qapısı: iki qanad birlikdə
  const set = d.fold && grp ? V.dyn.filter(q => q.fold && (() => { for (let x = q.o; x; x = x.parent) if (x === grp) return true; return false; })()) : [d];
  set.forEach(q => { q.tg = open ? 0 : tgOf(q); if (q.k === 'door') q.o.visible = true; });
  kick(); return true;
}
function drag3DStart(e) {
  if (LIVE_Q) return;
  if (V.ok) V.tap = { x: e.clientX, y: e.clientY, t: Date.now() };
  if (ui.part && ui.part.startsWith('fp:') && !$('#shPart').hidden && V.ok && V.root) {
    const hit = pick3D(e);
    if (!hit || hit.object.userData.pkey !== ui.part) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const T = window.THREE; let grp = hit.object; while (grp && !(grp.userData && grp.userData.cabId !== undefined)) grp = grp.parent;
    const inv = grp ? new T.Matrix4().copy(grp.matrixWorld).invert() : new T.Matrix4();
    const fp = C().panels.find(x => 'fp:' + x.id === ui.part); if (!fp) return;
    const plane = new T.Plane().setFromNormalAndCoplanarPoint(new T.Vector3(0, 1, 0), hit.point);
    fDrag = { fpMove: true, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, plane, inv, p0: hit.point.clone().applyMatrix4(inv), x0: fp.x, z0: fp.z, fid: fp.id, t0: Date.now(), ready: false };
    // təsadüfən yerindən oynamasın: detal yalnız barmaq bir az (≈0,4 s) saxlanandan sonra sürüşür
    { const d0 = fDrag; d0.tm = setTimeout(() => { if (fDrag === d0 && !d0.moved) { d0.ready = true; try { navigator.vibrate && navigator.vibrate(15); } catch (er) { } toast(fp.name + ': indi sürüşdürə bilərsiniz'); } }, FP_HOLD); }
    return;
  }
  if (ui.part && /^a?part:/.test(ui.part) && !$('#shPart').hidden && V.ok && V.root) {
    const hit = pick3D(e);
    if (hit && hit.object.userData.pkey === ui.part) {
      e.stopImmediatePropagation(); e.preventDefault();
      const T = window.THREE; let grp = hit.object; while (grp && !(grp.userData && grp.userData.cabId !== undefined)) grp = grp.parent;
      const inv = grp ? new T.Matrix4().copy(grp.matrixWorld).invert() : new T.Matrix4();
      dragStart(e, ui.part);
      if (fDrag && fDrag.part) { fDrag.plane = new T.Plane().setFromNormalAndCoplanarPoint(new T.Vector3(0, 1, 0), hit.point); fDrag.inv = inv; fDrag.lx = hit.point.clone().applyMatrix4(inv).x; }
      return;
    }
  }
  const sideF = ui.part && /^a?side:[LR]$/.test(ui.part) ? fitKeyOf(ui.part) : null;
  if (!ui.part || (!dragKey(ui.part) && !sideF) || $('#shPart').hidden || !V.ok || !V.root) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  const T = window.THREE, el = V.r.domElement, rc = el.getBoundingClientRect();
  const m = new T.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
  const ray = new T.Raycaster(); ray.setFromCamera(m, V.cam);
  const hit = ray.intersectObject(V.root, true).find(h => h.object.visible !== false && h.object.userData && h.object.userData.hlOrig);
  if (!hit) return;
  // yalnız seçilmiş (sarı) detalın üstündən tutanda sürüşdürülür, qalan yerdə 3D adi fırlanır
  e.stopImmediatePropagation(); e.preventDefault();
  const n = new T.Vector3(); V.cam.getWorldDirection(n); n.y = 0; if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize();
  if (sideF) {
    // yan paneli önə-arxaya: üfüqi müstəvi, şkafın öz koordinatında z
    let grp = hit.object; while (grp && !(grp.userData && grp.userData.cabId !== undefined && grp.parent && !grp.parent.userData.cabId)) grp = grp.parent;
    const c = C(), b = E.build(c, S), tf = b.mats.facade.t;
    const ext0 = c.fit[sideF] === 'in' ? tf + (c.sideOff[sideF] || 0) : 0;
    const plane = new T.Plane().setFromNormalAndCoplanarPoint(new T.Vector3(0, 1, 0), hit.point);
    const loc = p => (grp ? grp.worldToLocal(p.clone()) : p);
    fDrag = { side: sideF, id: e.pointerId, y: e.clientY, x: e.clientX, moved: false, plane, loc, z0: loc(hit.point).z, ext0, tf };
    return;
  }
  dragStart(e, ui.part);
  if (fDrag) fDrag.plane = new T.Plane().setFromNormalAndCoplanarPoint(n, hit.point);
}
const FP_HOLD = 400;
function fpDragMove(e) {
  const d = fDrag;
  if (!d.moved) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    if (!d.ready) { clearTimeout(d.tm); fDrag = null; toast('Detalı yerindən oynatmaq üçün üstündə barmağı bir az saxlayın, sonra sürüşdürün'); return; }
    d.moved = true; V.tap = null; }
  e.preventDefault();
  const pt = ray3D(e, d.plane); if (!pt) return;
  const q = pt.applyMatrix4(d.inv), fp = (C().panels || []).find(x => x.id === d.fid); if (!fp) return;
  if (Math.abs(q.x - d.p0.x) > 3000 || Math.abs(q.z - d.p0.z) > 1500) return;   // maili baxışda şüa uzağa düşür — sıçrayış olmasın
  fp.x = Math.round(d.x0 + q.x - d.p0.x); fp.z = Math.round(d.z0 + q.z - d.p0.z);
  toast(fp.name + ': X ' + fmt(fp.x) + ' · Z ' + fmt(fp.z) + ' mm');
  if (d.raf) return;
  d.raf = requestAnimationFrame(() => { if (!fDrag) return; fDrag.raf = 0; afterEdit('fp.x', 'input'); });
}
function sideDragMove(e) {
  const d = fDrag;
  if (!d.moved) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return; d.moved = true; }
  e.preventDefault();
  const pt = ray3D(e, d.plane); if (!pt) return;
  const ext = Math.round(d.ext0 + (d.loc(pt).z - d.z0));
  const c = C(); c.fit = Object.assign({}, c.fit); c.sideOff = Object.assign({ l: 0, r: 0 }, c.sideOff);
  if (ext < d.tf * 0.5) { c.fit[d.side] = 'over'; c.sideOff[d.side] = 0; } else { c.fit[d.side] = 'in'; c.sideOff[d.side] = Math.max(-40, Math.min(150, ext - Math.round(d.tf))); }
  toast(c.fit[d.side] === 'in' ? FIT_N[d.side] + ': qapı içində, qapıdan ' + (c.sideOff[d.side] >= 0 ? 'öndə ' : 'geridə ') + fmt(Math.abs(c.sideOff[d.side])) + ' mm' : FIT_N[d.side] + ': qapı üstündə');
  if (d.raf) return;
  d.raf = requestAnimationFrame(() => { if (!fDrag) return; fDrag.raf = 0; afterEdit('c.sideOff', 'input'); });
}
function dragEnd(e) {
  const d = fDrag; if (!d || (e && e.pointerId !== d.id)) return;
  fDrag = null; $('#front').classList.remove('dragging'); if (d.tm) clearTimeout(d.tm);
  if (!d.moved) return;
  if (d.part) { if (d.raf) cancelAnimationFrame(d.raf); frontDragged = Date.now(); afterEdit('s.w', 'btn'); renderSecEd(); drawFront(); hl3D(); return; }
  if (d.fpMove) { if (d.raf) cancelAnimationFrame(d.raf); afterEdit('fp.x', 'btn'); return; }
  if (d.side) { if (d.raf) cancelAnimationFrame(d.raf); const c = C(); C().sections && (P().cabinets[ui.cab] = E.normCabinet(c, S)); afterEdit('c.fit', 'btn'); if (!$('#shPart').hidden) renderPart(); hl3D(); return; }
  if (d.raf) cancelAnimationFrame(d.raf);
  frontDragged = Date.now();
  const s = C().sections[d.sec], i = s ? s.items.findIndex(x => x.id === d.item) : -1;
  afterEdit(i >= 0 ? 's.items.' + i + '.at' : 's.items', 'change');
  if (!$('#shPart').hidden) renderPart();
  renderSecEd(); drawFront(); hl3D();
}
let frontDragged = 0;
function drawFront() {
  const el = $('#front'), c = C();
  if (!el || !c) return;
  const b = E.build(c, S);
  const W = el.clientWidth || 340;
  const want = Math.round(Math.max(260, Math.min(window.innerHeight * 0.56, (W - 56) * (b.isFree ? (b.H + b.D + Math.max(160, b.H * 0.12)) / b.W : b.isCorner ? (Math.max(b.corner.W2, b.Dtot) + 60) / (b.W + 60) : b.H / b.W) + 74, 640)));
  el.style.height = want + 'px';
  const skD = ui.sketch && ui.skMode === 'door';
  const fp = E.frontPrims(b, { sel: skD ? -1 : ui.sec, part: ui.part, hl: ui.skMv ? [ui.skMv] : ui.hl ? ui.hl.keys : null, doorPick: ui.pick === 'door' || skD, dsel: skD ? (ui.skSel || []) : null, partDims: ui.pdims !== false });
  fp.prims.forEach(pr => { if (pr.t === 'badge') { const sc = b.secs[+pr.s - 1]; pr.w = sc ? sc.w : 0; } });
  // şkafın arxasında qalan su / kanalizasiya / qaz / ventilyasiya / rozetka — şaquli qırıq xətt (deşik yeri üçün)
  { const p = P(); if (p.plan && p.plan.on && c.pw >= 0 && !b.isFree && !b.isCorner) { try { const it = E.computePlanLayout(p, S).items.find(q => q.i === ui.cab);
    if (it) { const x0 = it.s + (it.xl || 0), Ht = b.Htot, el0 = c.elev || 0;
      p.plan.objs.filter(q => q.w === it.wi && PT_STY[q.t]).forEach(q => { const lx = q.x + q.W / 2 - x0; if (lx < -(b.xl || 0) - 1 || lx > b.W + 1) return; const P0 = PT_STY[q.t], ly = q.y - el0;
        fp.prims.push({ t: 'line', x1: lx, y1: 0, x2: lx, y2: Ht, stroke: P0.c, sw: 1.3, dash: [8, 5] });
        if (ly >= 0 && ly <= Ht) fp.prims.push({ t: 'circle', x: lx, y: ly, r: 18, mm: true, fill: 'none', stroke: P0.c, sw: 1.3 });
        fp.prims.push({ t: 'text', x: lx + 8, y: Math.min(Ht, Math.max(0, ly)) + 30, s: P0.l + ': soldan ' + fmt(Math.round(lx)) + ', yerdən ' + fmt(q.y) + ' mm', size: 11, fill: P0.c, anchor: 'start' }); }); } } catch (e) { /* yox */ } } }
  const pen = svgPen(), lo = {};
  layoutFront(fp, W, want, pen, lo);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${want}" width="${W}" height="${want}">${pen.defs()}${pen.out.join('') + pen.hits.join('')}</svg>`;
  frontW = W; frontK = lo.k || 1; frontOX = lo.ox || 0; frontX0 = lo.x0 || 0; frontOY = lo.oy || 0; frontFH = lo.fh || 0;
  // seçilmiş rəf / siyirməni barmaqla yuxarı-aşağı sürüşdürmək olar
  if (ui.part && dragKey(ui.part)) $$(`#front [data-part="${CSS.escape(ui.part)}"]`).forEach(r => r.classList.add('drag'));
  if (ui.part && !ui.sketch) { backOutline(b); extHandles(b); }
  if (!frontRO) frontRO = new ResizeObserver(() => { const e = $('#front'); if (e && Math.abs(e.clientWidth - frontW) > 1) drawFront(); });
  frontRO.disconnect(); frontRO.observe(el);
}
function wallInfo(c) {
  const b = E.build(c, S), a = [];
  const side = b.parts.find(p => p.key === 'side:L');
  if (side && side.ops && side.ops.notches) a.push('yan panellərin arxa-alt küncündə ' + fmt(side.ops.notches[0].du) + '×' + fmt(side.ops.notches[0].dv) + ' mm kəsik');
  ['l', 'r'].forEach(k => { const tp = b.parts.find(p => p.key === 'trim:' + k); if (tp && tp.ops && tp.ops.notches) a.push((k === 'l' ? 'sol' : 'sağ') + ' plankada kəsik'); });
  if (b.parts.some(p => p.name === 'Sokol dayağı' && p.box.z > 0)) a.push('sokol dayaqları qısaldıldı');
  return a.length ? 'Nəzərə alındı: ' + a.join(', ') + '.' : '';
}
function trimTot(c) { const b = E.build(c, S); return 'Plankalarla ümumi ölçü: <b>' + fmt(b.Wtot) + ' × ' + fmt(b.Htot) + '</b> mm'; }
function depthInfo(c) {
  const b = E.build(c, S);
  const parts = ['korpus ' + fmt(b.D) + ' mm'];
  if (b.extF) parts.push((b.isHinged ? 'qapı ' : 'fasad ') + fmt(b.extF));
  if (b.extB) parts.push('DVP ' + fmt(b.extB));
  return 'Dərinlik qapı daxil: ' + parts.join(' + ') + ' = <b>' + fmt(b.Dtot) + ' mm</b>' + (b.isKupe ? ' · kupe qapıları korpusun içindədir' : '');
}
const ITEM_NAME = { shelf: 'Rəf', drawer: 'Siyirmə', rod: 'Asılqan borusu', acc: 'Aksesuar' };
const ABL = { shelf: 'rəfdən', drawer: 'siyirmədən', rod: 'borudan', acc: 'aksesuardan' };
const itName = it => it.type === 'acc' ? (E.ACC[it.acc] || E.ACC.tray).name : ITEM_NAME[it.type];
const ACC_ORDER = ['trouser', 'lift', 'pullRod', 'tray', 'basket', 'shoe', 'laundry', 'iron', 'belt', 'mirror', 'led'];

/* ---------- Seçilən elementi 3D-də və cizgidə rəngləmək ---------- */
function hlKeysFor(itemId) {
  const c = C(); if (!c || !itemId) return null;
  const b = E.build(c, S), s = SC(), sc = b.secs[ui.sec];
  if (!s || !sc) return null;
  const i = s.items.findIndex(x => x.id === itemId); if (i < 0) return null;
  const it = s.items[i], keys = [];
  if (it.type === 'shelf') keys.push('sh:' + itemId);
  else if (it.type === 'drawer') {
    b.parts.forEach(p => { if (p.item === itemId && p.key) keys.push(p.key); });
    var drs = [...new Set(b.parts.filter(p => p.item === itemId && p.dr).map(p => p.dr))];
  }
  const rods = it.type === 'rod' ? [{ sec: sc.i, y: itemSpans(b, s.items)[i][0], cab: c.id }] : [];
  return { item: itemId, keys, rods, drs: typeof drs !== 'undefined' ? drs : [], cab: c.id };
}
function setHl(itemId) {
  ui.hl = itemId ? hlKeysFor(itemId) : null;
  $$('#secEd .mitem').forEach(m => m.classList.toggle('hl', !!ui.hl && m.dataset.item === ui.hl.item));
  try { drawFront(); } catch (e) { /* yox */ }
  hl3D();
}
// Bir neçə şkaf birlikdə görünəndə (mətbəx, plan): siyahıdan seçilən modul 3D-də başqa rənglə və çərçivə ilə seçilir
function selHL3D(c) {
  if (!c || !V.root) return;
  const T = window.THREE; let grp = null; V.root.traverse(o => { if (!grp && o.userData && o.userData.cabId === c.id) grp = o; }); if (!grp) return;
  if (!V.selMat) V.selMat = new T.MeshStandardMaterial({ color: new T.Color('#5fa8ff').convertSRGBToLinear(), emissive: new T.Color('#0b3d8c'), emissiveIntensity: 0.45, roughness: 0.55 });
  grp.traverse(o => { if (o.isMesh && !o.userData.selOrig) { o.userData.selOrig = o.material; o.material = V.selMat; } });
  grp.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(grp.matrixWorld).invert(), bb = new T.Box3();
  grp.traverse(o => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))); } });
  if (bb.isEmpty()) return;
  const sz = bb.getSize(new T.Vector3()).addScalar(16), ct = bb.getCenter(new T.Vector3());
  if (!V.selLine) V.selLine = new T.LineBasicMaterial({ color: new T.Color('#1565ff'), depthTest: false, transparent: true, opacity: 0.95 });
  const ln = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(sz.x, sz.y, sz.z)), V.selLine);
  ln.position.copy(ct); ln.renderOrder = 999; ln.raycast = () => {}; ln.userData.own = true; ln.userData.selBox = true; grp.add(ln);
}
function hl3D() {
  if (!V.ok || !V.root) return;
  const T = window.THREE, H = ui.hl, keys = new Set(H ? H.keys : []), rods = H ? H.rods : [];
  // detal panelində seçilmiş detal da 3D-də rənglənsin
  const pk = ui.part && !$('#shPart').hidden ? ui.part : null, curCab = pk && C() ? C().id : null;
  const cabOf = o => { for (let x = o; x; x = x.parent) if (x.userData && x.userData.cabId !== undefined) return x.userData.cabId; return null; };
  if (!V.hlMat) V.hlMat = new T.MeshStandardMaterial({ color: new T.Color('#f5b400').convertSRGBToLinear(), emissive: new T.Color('#5a3c00'), emissiveIntensity: 0.55, roughness: 0.5 });
  V.root.traverse(o => {
    if (!o.isMesh) return;
    const u = o.userData;
    const onPart = !!pk && u.pkey === pk && (!curCab || cabOf(o) === curCab);
    const on = onPart || (!!H && !!u.pacc && u.pacc === H.item) || !!H && ((u.pkey && keys.has(u.pkey)) || (u.pdr && H.drs.includes(u.pdr) && o.parent && o.parent.userData.cabId === H.cab) || (u.rodY !== undefined && rods.some(r => r.sec === u.rodSec && Math.abs(r.y - u.rodY) < 0.6 && (!u.rodCab || u.rodCab === r.cab))));
    if (on && !u.hlOrig) { u.hlOrig = o.material; o.material = V.hlMat; }
    else if (!on && u.hlOrig) { o.material = u.hlOrig; delete u.hlOrig; }
  });
  V.dirty = true; kick();
}
function itemSpans(b, items) { return E.resolveItems(items, b.innerBot, b.mainTop, b.t); }
function itemOther(b, items, spans, i) {
  const [y0, y1] = spans[i], it = items[i], f = v => fmt(Math.round(v * 2) / 2);
  const a = 'aşağıdan ' + f(y0 - b.innerBot), u = 'yuxarıdan ' + f(b.mainTop - y1);
  return it.from === 'bottom' ? u : it.from === 'top' ? a : a + ' · ' + u;
}
function manualHTML(b, sc, s) {
  if (sortItems(b, s.items)) { const c = C(); c.sections[sc.i] = s; b = E.build(c, S); touchP(); }
  const zb = b.innerBot, zt = b.mainTop;
  const spans = itemSpans(b, s.items);
  const rows = s.items.map((it, i) => {
    const k = 's.items.' + i, other = itemOther(b, s.items, spans, i);
    const nb = s.items[i + 1], na = s.items[i - 1];
    return `<div class="mitem${ui.hl && ui.hl.item === it.id ? ' hl' : ''}" data-item="${it.id}">
      <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b><span class="info">${i + 1}.</span> ${itName(it)}${(it.type === 'drawer' || it.type === 'acc') && it.count > 1 ? ' × ' + it.count : ''}</b><button type="button" class="iconbtn" data-act="delItem" data-i="${i}" aria-label="${itName(it)} sil">${ICO.trash}</button></div>
      <div class="seg fromseg" role="group" aria-label="Haradan ölçülür">${[['bottom', 'Aşağıdan'], ['top', 'Yuxarıdan'], ['below', nb ? 'Aşağıdakı ' + ABL[nb.type] : 'Aşağıdakından'], ['above', na ? 'Yuxarıdakı ' + ABL[na.type] : 'Yuxarıdakından']].map(([v, l]) => `<button type="button" data-act="itemFrom" data-i="${i}" data-v="${v}" aria-pressed="${it.from === v}">${l}</button>`).join('')}</div>
      <div class="line"><span class="info">${it.from === 'below' ? (nb ? 'aşağıdakı elementin üstündən aralıq' : 'aşağıda element yoxdur — alt paneldən') : it.from === 'above' ? (na ? 'yuxarıdakı elementin altından aralıq' : 'yuxarıda element yoxdur — üst paneldən') : it.from === 'top' ? 'üst paneldən' : 'alt panelin üstündən'}</span>${mmIn(k + '.at', it.at, 0, 3500, 'in-it-' + i + '-at', 'mm', itName(it) + ' məsafəsi')}</div>
      ${it.type === 'acc' ? accFields(k, it, i) : ''}${it.type === 'drawer' ? `<div class="line"><span>Say</span>${stepHTML(k + '.count', it.count, 1, 1, 12, 'in-it-' + i + '-count', 'Siyirmə sayı')}</div><div class="line"><span>Hər birinin hündürlüyü</span>${mmIn(k + '.h', it.h, 60, 800, 'in-it-' + i + '-h', 'mm', 'Siyirmə hündürlüyü')}</div>` : ''}
      <div class="info" data-out="it${i}">${other}</div>
    </div>`;
  }).join('');
  return `<p class="info" style="margin:0">Siyahı yuxarıdan aşağı düzülür — ən üstdəki element 1-ci. Aşağıdan — alt panelin üstündən; yuxarıdan — ${b.antBox ? 'aşağı korpusun üstündən' : b.antY !== null ? 'antresol rəfindən' : 'üst paneldən'}. Bölmənin iç hündürlüyü ${fmt(Math.round(zt - zb))} mm.</p>
    ${rows || '<p class="info">Hələ element yoxdur — aşağıdan əlavə edin.</p>'}
    <div class="row"><button type="button" class="btn" data-act="addItem" data-v="shelf">${ICO.plus} Rəf</button><button type="button" class="btn" data-act="addItem" data-v="drawer">${ICO.plus} Siyirmə</button><button type="button" class="btn" data-act="addItem" data-v="rod">${ICO.plus} Asılqan</button></div>
    ${accAddHTML(b, sc)}`;
}
function accFields(k, it, i) {
  const A = E.ACC[it.acc] || E.ACC.tray;
  return `<div class="line"><span>Növ</span><select class="inp" data-k="${k}.acc" data-prev="${it.acc}" aria-label="Aksesuar növü">${ACC_ORDER.map(q => `<option value="${q}"${q === it.acc ? ' selected' : ''}>${esc(E.ACC[q].name)}</option>`).join('')}</select></div>`
    + `<div class="line"><span>Tutduğu hündürlük</span>${mmIn(k + '.h', it.h, 20, 1500, 'in-it-' + i + '-h', 'mm', 'Aksesuar hündürlüyü')}</div>`
    + (A.stack ? `<div class="line"><span>Say</span>${stepHTML(k + '.count', it.count, 1, 1, 12, 'in-it-' + i + '-count', 'Aksesuar sayı')}</div>` : '')
    + `<div class="info">${A.minW ? 'en ' + A.minW + '–' + (A.maxW < 9999 ? A.maxW : '…') + ' mm · ' : ''}${A.minD ? 'dərinlik ≥ ' + A.minD + ' mm' : ''}${A.block ? '' : ' · yan divara bərkidilir, rəflə birgə ola bilər'}</div>`;
}
function accAddHTML(b, sc) {
  return `<details class="accbox"><summary>${ICO.plus} Aksesuar: şalvarlıq, lift, qab…</summary><div class="accgrid">${ACC_ORDER.map(q => { const A = E.ACC[q], bad = sc.w < A.minW || sc.w > A.maxW;
    return `<button type="button" class="btn accb${bad ? ' dim' : ''}" data-act="addItem" data-v="acc" data-k="${q}" title="${bad ? 'bu bölmənin eninə uyğun deyil' : ''}">${esc(A.name)}</button>`; }).join('')}</div></details>`;
}
function sortItems(b, items) { return E.sortSecItems(b, items); }   // siyahı həmişə yuxarıdan aşağı
function addItem(type, kind) {
  if (SC().mode !== 'manual') convertToManual(ui.sec);
  const c = C(), s = SC(), b = E.build(c, S), sc = b.secs[ui.sec], zb = b.innerBot, zt = b.mainTop, t = b.t;
  const blocks = sc.shelves.map(y => [y, y + t]).concat(sc.drawers.map(d => [d.y0, d.y1]), (sc.accs || []).filter(q => q.block).map(q => [q.y0, q.y1])).sort((a, c2) => a[0] - c2[0]);
  const gaps = []; let cur = zb;
  blocks.forEach(([a, c2]) => { if (a > cur) gaps.push([cur, a]); cur = Math.max(cur, c2); });
  if (zt > cur) gaps.push([cur, zt]);
  const best = gaps.sort((g1, g2) => (g2[1] - g2[0]) - (g1[1] - g1[0]))[0] || [zb, zt];
  const [a, c2] = best;
  let it;
  if (type === 'shelf') it = { type, from: 'bottom', at: Math.max(0, Math.round((a + c2) / 2 - t / 2 - zb)) };
  else if (type === 'drawer') { const h = S.drawerH; it = { type, from: 'bottom', at: Math.max(0, Math.round(a - zb)), count: 1, h: Math.min(h, Math.max(60, Math.floor(c2 - a))) }; }
  else if (type === 'acc') {
    // mexanizmin ölçüsü sabitdir — boşluğa sığmasa da tam hündürlükdə qoyulur, xəbərdarlıq nə edəcəyini deyir
    const A = E.ACC[kind] || E.ACC.tray, h = A.h;
    // asılan aksesuarlar (lift, şalvarlıq, kəmərlik, güzgü) yuxarıdan, qalanları boşluğun altından
    it = /^(lift|pullRod|led)$/.test(kind) ? { type, acc: kind, from: 'top', at: Math.max(0, Math.round(Math.min(zt - c2, zt - zb - h))), count: 1, h } : { type, acc: kind, from: 'bottom', at: Math.max(0, Math.round(Math.min(a - zb, zt - zb - h))), count: 1, h };
  } else it = { type, from: 'top', at: Math.max(25, Math.round(zt - (c2 - 50))) };
  it.id = E.uid();
  s.items.push(it);
  sortItems(b, s.items);
}
/* ---------- Yerində razılaşma: qiymət, endirim, avans → ERP müqaviləsi → planşetdə imza → izləmə linki ----------
   Müqavilə mətni, imza və ondan sonrakı hər şey (istehsalın açılması, WhatsApp, bildiriş) ERP-nin öz məntiqi ilə gedir. */
function dealCost() {
  const A = calc(), c = A.cost, base = Math.ceil((c.matTotal + c.hwTotal + c.metalTotal + c.labor + c.delivery) / 10) * 10;
  return { base, disc: c.discount, final: c.final, paid: c.paid, left: Math.max(0, c.final - c.paid) };
}
async function dealOpen() {
  const p = P();
  ui.deal = { step: 'price', busy: false, err: '', info: null };
  openSheet('#shDeal'); renderDeal();
  if (!p.erp) return;
  ui.deal.busy = true; renderDeal();
  try { const r = await erpFetch('?a=deal&id=' + p.erp.id); ui.deal.info = r.deal; if (r.deal.contract && r.deal.contract.status === 'imzalandi') ui.deal.step = 'done'; }
  catch (e) { ui.deal.err = e.message; }
  ui.deal.busy = false; renderDeal();
}
function renderDeal() {
  const el = $('#dealBody'), p = P(), D = ui.deal || {}; if (!el) return;
  if (!p.erp) { el.innerHTML = `<div class="card empty" style="gap:10px"><b>Bu layihə ERP sifarişinə bağlı deyil</b><span class="mut small">Müqavilə, avans və izləmə linki ERP sifarişi üzərindən gedir. Əvvəlcə layihəni sifarişə bağlayın.</span><button type="button" class="btn pri" data-act="erpOpen">📋 ERP sifarişləri</button></div>`; return; }
  const I = D.info, st = D.step || 'price', steps = [['price', '1. Qiymət'], ['contract', '2. Müqavilə'], ['sign', '3. İmza'], ['done', '4. İzləmə']], si = steps.findIndex(x => x[0] === st);
  let h = `<div class="dsteps">${steps.map(([k, l], i) => `<span class="${i === si ? 'on' : i < si ? 'ok' : ''}">${l}</span>`).join('')}</div>`;
  if (D.err) h += `<div class="warn" style="margin-bottom:10px">${esc(D.err)}</div>`;
  if (D.busy) h += `<p class="info">ERP ilə əlaqə…</p>`;
  const signed = I && I.contract && I.contract.status === 'imzalandi';
  if (st === 'price') {
    const c = dealCost(), pr = p.price || {}, m = pr.method || 'Nağd';
    h += `<p class="info" style="margin:0">Sifariş: <b>${esc(p.erp.code || p.erp.id)}</b> · ${esc((p.customer && p.customer.name) || (I && I.musteri) || '')}</p>
      <div class="dsum"><div><span>Hesablanan qiymət</span><b>${fmt(c.base)} ₼</b></div>
        <label class="fld"><span>Endirim, ₼</span><input class="inp" type="number" inputmode="decimal" min="0" data-deal="discount" value="${pr.discount || ''}" placeholder="0"></label>
        <label class="fld"><span>Razılaşdırılmış qiymət, ₼ <span class="info">(boş — hesablanan, endirimlə)</span></span><input class="inp" type="number" inputmode="decimal" min="0" data-deal="agreed" value="${pr.agreed || ''}" placeholder="${c.final}"></label>
        <div class="big"><span>Yekun</span><span data-out="dealFinal">${fmt(c.final)} ₼</span></div>
        <label class="fld"><span>Avans (bu gün alınan), ₼</span><input class="inp" type="number" inputmode="decimal" min="0" data-deal="paid" value="${pr.paid || ''}" placeholder="0"></label>
        <div class="seg" role="group" aria-label="Ödəniş üsulu">${['Nağd', 'Kart', 'Köçürmə'].map(v => `<button type="button" data-act="dealMethod" data-v="${v}" aria-pressed="${m === v}">${v}</button>`).join('')}</div>
        <div><span>Qalıq</span><b data-out="dealLeft">${fmt(c.left)} ₼</b></div>
        <label class="fld"><span>Təxmini hazır olma tarixi</span><input class="inp" type="date" data-deal="due" value="${esc(p.dueDate || (I && I.eta) || '')}"></label></div>
      ${signed ? `<div class="ddone"><b>✓ Müqavilə artıq imzalanıb</b><span>Qiymət və avans indi ERP-də dəyişdirilir.</span><button type="button" class="btn" data-act="dealStep" data-v="done">İzləmə linki</button></div>`
        : `<button type="button" class="btn pri" data-act="dealPrep"${D.busy ? ' disabled' : ''} style="margin-top:10px">📄 Müqaviləni hazırla</button><p class="info">Qiymət, endirim, avans və tarix ERP sifarişinə yazılır, müqavilə ERP-nin şablonundan hazırlanır (eskizin siyahısı ilə).</p>`}`;
  } else if (st === 'contract') {
    h += `<div class="dtext">${esc(I && I.contract ? I.contract.text : '')}</div>
      <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button type="button" class="btn ghost" data-act="dealStep" data-v="price">← Qiymət</button><button type="button" class="btn pri" data-act="dealStep" data-v="sign">✍️ Müştəri imzalasın</button></div>`;
  } else if (st === 'sign') {
    const nm = (p.customer && p.customer.name) || (I && I.musteri) || '';
    h += `<p class="info" style="margin:0">Müştəri müqavilə ilə tanış olub ad-soyadını yazır və barmağı ilə imza atır. İmza ERP-nin onlayn imzası ilə eyni qüvvədədir.</p>
      <label class="fld"><span>Ad, soyad</span><input class="inp" id="dealName" value="${esc(nm)}" autocomplete="off"></label>
      <div class="dpad" id="dealPad"><canvas id="dealCv"></canvas><span>Bura imza atın</span></div>
      <label class="line" style="gap:8px;justify-content:flex-start"><input type="checkbox" id="dealAgree"> <span>Müqavilənin mətni ilə tanış oldum və razıyam</span></label>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost" data-act="dealStep" data-v="contract">← Müqavilə</button><button type="button" class="btn" data-act="dealPadClear">Təmizlə</button><button type="button" class="btn pri" data-act="dealSign"${D.busy ? ' disabled' : ''}>✓ İmzala</button></div>`;
  } else {
    const C2 = I && I.contract;
    h += signed ? `<div class="ddone"><b>✓ Müqavilə imzalandı</b><span>${esc(C2.imza_ad)} · ${esc(erpDT(C2.signed_at))}. Sifariş ERP-də istehsala açıldı.</span>
        <div class="dsum" style="background:#fff;color:var(--ink)"><div><span>Yekun</span><b>${fmt(I.total)} ₼</b></div><div><span>Ödənilib</span><b>${fmt(I.paid)} ₼</b></div><div><span>Qalıq</span><b>${fmt(I.left)} ₼</b></div></div>
        <button type="button" class="btn pri" data-act="dealWa">📲 İzləmə linkini WhatsApp-da göndər</button><button type="button" class="btn" data-act="dealCopy">🔗 Linki kopyala</button>
        <span class="small" style="word-break:break-all">${esc(I.track)}</span></div>
        <button type="button" class="btn ghost" data-act="dealStep" data-v="contract" style="margin-top:10px">Müqaviləyə bax</button>`
      : `<p class="info">Müqavilə hələ imzalanmayıb.</p>`;
  }
  el.innerHTML = h;
  if (st === 'sign') dealPadInit();
}
function dealInput(k, v) {
  const p = P(); p.price = p.price || {};
  if (k === 'due') { p.dueDate = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; touchP(); return; }
  const n = parseFloat(String(v).replace(',', '.')); p.price[k] = Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : (k === 'agreed' ? 0 : 0);
  touchP();
  const c = dealCost(), f = $('[data-out=dealFinal]'), l = $('[data-out=dealLeft]'); if (f) f.textContent = fmt(c.final) + ' ₼'; if (l) l.textContent = fmt(c.left) + ' ₼';
  const ag = $('[data-deal=agreed]'); if (ag && k !== 'agreed') ag.placeholder = c.final;
}
async function dealPrep(btn) {
  const p = P(), D = ui.deal, c = dealCost();
  if (!(c.final > 0)) { toast('Qiymət sıfırdır — şkafları və qiymətləri yoxlayın'); return; }
  if (c.paid > c.final) { toast('Avans yekun məbləğdən çox ola bilməz'); return; }
  D.busy = true; D.err = ''; renderDeal();
  try {
    // əvvəl layihə (eskiz siyahısı müqaviləyə düşsün), sonra qiymət/avans
    const A = calc(), proj = JSON.parse(JSON.stringify(p)); delete proj.summary;
    await erpFetch('?a=save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.erp.id, project: proj, summary: { cabinets: p.cabinets.length, parts: A.cut.total, list: p.cabinets.map(q => q.name + ' ' + fmt(q.W) + '×' + fmt(q.H) + '×' + fmt(q.D)) }, by: 'razılaşma' }) });
    const r = await erpFetch('?a=deal&id=' + p.erp.id, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ total: c.final, endirim: c.disc + Math.max(0, c.base - c.disc - c.final), avans: c.paid, method: (p.price && p.price.method) || 'Nağd', eta: p.dueDate || '', by: 'tətbiq' }) });
    D.info = r.deal; D.step = 'contract';
  } catch (e) { D.err = e.message; try { const g = await erpFetch('?a=deal&id=' + p.erp.id); D.info = g.deal; if (g.deal.contract && g.deal.contract.status === 'imzalandi') D.step = 'done'; } catch (e2) { /* yox */ } }
  D.busy = false; renderDeal();
}
function dealPadInit() {
  const cv = $('#dealCv'); if (!cv) return;
  const r = cv.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.max(1, Math.round(r.width * k)); cv.height = Math.max(1, Math.round(r.height * k));
  const x = cv.getContext('2d'); x.scale(k, k); x.lineWidth = 2.6; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#14163c';
  ui.deal.ink = 0;
  let last = null;
  const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onpointerdown = e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) { /* yox */ } last = pt(e); };
  cv.onpointermove = e => { if (!last) return; e.preventDefault(); const q = pt(e); x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(q[0], q[1]); x.stroke(); ui.deal.ink += Math.hypot(q[0] - last[0], q[1] - last[1]); last = q; };
  cv.onpointerup = cv.onpointercancel = () => { last = null; };
}
function dealPadClear() { const cv = $('#dealCv'); if (!cv) return; cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); ui.deal.ink = 0; }
async function dealSign() {
  const p = P(), D = ui.deal, nm = (($('#dealName') || {}).value || '').trim();
  if (nm.length < 3) { toast('Müştərinin ad və soyadını yazın'); return; }
  if (!(D.ink > 80)) { toast('İmza çəkilməyib'); return; }
  if (!($('#dealAgree') || {}).checked) { toast('Müştəri «tanış oldum» qutusunu işarələməlidir'); return; }
  const png = $('#dealCv').toDataURL('image/png');
  D.busy = true; D.err = ''; renderDeal();
  try {
    const r = await erpFetch('?a=deal&id=' + p.erp.id, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: 'sign', ad: nm, png }) });
    D.info = r.deal; D.step = 'done';
    if (p.status === 'measure') p.status = 'agreed';
    if (!p.customer.name) p.customer.name = nm;
    touchP(); try { renderTop(); } catch (e) { /* yox */ }
    toast('Müqavilə imzalandı — istehsal açıldı');
  } catch (e) { D.err = e.message; D.step = 'sign'; }
  D.busy = false; renderDeal();
}
function dealWa() {
  const I = (ui.deal || {}).info; if (!I || !I.track) return;
  const nm = (P().customer && P().customer.name) || I.musteri || '';
  const txt = 'Salam' + (nm ? ', ' + nm : '') + '! Sifarişiniz (№ ' + I.code + ') qəbul edildi, müqavilə imzalandı. Gedişatı bu linkdən izləyə bilərsiniz: ' + I.track;
  const url = 'https://wa.me/' + (I.wa_phone || '') + '?text=' + encodeURIComponent(txt);
  try { window.open(url, '_blank'); } catch (e) { location.href = url; }
}
/* ---------- İstənilən detalın qalınlığı və materialı ---------- */
function thickHTML(p, m, b) {
  if (!p || !p.box || p.slant || p.free || p.kupe || /Rəf/.test(p.name) || p.group === 'door' || p.name === 'Siyirmə fasadı') return '';
  const base = b.mats[p.mat] || b.mats.body, M = p.matId ? E.matById(S, p.matId) : base, tNow = M.t;
  const opts = [...new Set([3, 4, 6, 8, 10, 12, 16, 18, 22, 25, 28, 32, 36, 38].filter(v => p.mat === 'back' ? v <= 18 : v >= 10).concat([base.t]))].sort((a2, b2) => a2 - b2);
  return `<h4 class="ph4" data-tl="Qalınlıq">Qalınlıq və material</h4>
    <div class="fld"><span>Qalınlıq</span><div class="seg" role="group" aria-label="Qalınlıq" style="flex-wrap:wrap">${opts.map(v => `<button type="button" data-act="shelfT" data-v="${v}" aria-pressed="${Math.abs(tNow - v) < 0.01}">${fmt(v)}${Math.abs(base.t - v) < 0.01 ? ' (əsas)' : v === 36 && base.t === 18 ? ' (2×18)' : ''}</button>`).join('')}</div></div>
    ${matPickHTML('pm.matId', m.matId || base.id, [['', (p.mat === 'back' ? 'Arxalıq' : p.mat === 'facade' ? 'Fasad' : 'Korpus') + ' materialı', !m.matId]], `<select class="inp" id="in-pm-mat" data-k="pm.matId"><option value="">${p.mat === 'back' ? 'Arxalıq' : p.mat === 'facade' ? 'Fasad' : 'Korpus'} materialı (${esc(base.name)}, ${fmt(base.t)} mm)</option>${S.materials.filter(x => p.mat === 'back' ? x.t <= 18 : x.t >= 10).map(x => `<option value="${esc(x.id)}"${m.matId === x.id ? ' selected' : ''}>${esc(x.name)} · ${fmt(x.t)} mm</option>`).join('')}</select>`)}
    ${Math.abs(tNow - base.t) > 0.01 ? `<p class="info" style="margin:0">${esc(p.name)} ${fmt(tNow)} mm-dir${tNow === 2 * base.t ? ' (2 lövhə üst-üstə yapışdırılır)' : ''}. Şkafın ölçüsü dəyişmir — detal içəri ${tNow > base.t ? 'qalınlaşır' : 'nazikləşir'}, ona dirənən detallar (yan panel, rəf, alt panel…) avtomatik ${tNow > base.t ? 'qısalır' : 'uzanır'}.</p>` : '<p class="info" style="margin:0">Başqa qalınlıq seçsəniz, şkafın ümumi ölçüsü dəyişmir — detal içəri qalınlaşır, ona dirənən detallar avtomatik qısalır.</p>'}`;
}
/* ---------- Çertyojda seçilmiş detalın kənarlarında «+»: toxun — addım qədər (5 sm), çək — istədiyin qədər ---------- */
/* ---------- Arxalığı seçmək (öndən görünmür — düymə ilə açılır) ---------- */
function backParts(b) { const seen = {}; return b.parts.filter(p => /^back:/.test(p.key || '') && !seen[p.key] && (seen[p.key] = 1)); }
function backPickHTML(c) {
  if (c.backType === 'none' || c.type === 'free') return '';
  let bp = []; try { bp = backParts(E.build(c, S)); } catch (e) { return ''; }
  if (!bp.length) return '';
  return `<div class="fld"><span>Arxalığı seç</span><div class="seg" role="group" style="flex-wrap:wrap">${bp.map((p, i) => `<button type="button" data-act="backPick" data-v="${esc(p.key)}" aria-pressed="${ui.part === p.key}">${bp.length > 1 ? (i + 1) + ': ' : ''}${fmt(p.L)}×${fmt(p.Wd)}</button>`).join('')}</div></div>
    <p class="info" style="margin:-4px 0 6px">Basın — ölçünü (+ / −), qalınlığı və materialı digər detallar kimi dəyişin.</p>`;
}
function backOutline(b) {
  const p = b.parts.find(q => q.key === ui.part); if (!p || !/^back:/.test(p.key || '')) return;
  const svg = $('#front svg'); if (!svg) return;
  const X = x => frontOX + (x - frontX0) * frontK, Y = y => frontOY + (frontFH - y) * frontK, bx = p.box;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'backSel';
  g.innerHTML = `<rect x="${X(bx.x).toFixed(1)}" y="${Y(bx.y + bx.sy).toFixed(1)}" width="${(bx.sx * frontK).toFixed(1)}" height="${(bx.sy * frontK).toFixed(1)}" fill="var(--accent)" fill-opacity=".08" stroke="var(--accent)" stroke-width="2" stroke-dasharray="7 5" pointer-events="none"/><text x="${X(bx.x + bx.sx / 2).toFixed(1)}" y="${(Y(bx.y + bx.sy) + 18).toFixed(1)}" text-anchor="middle" fill="var(--accent)" font-size="12" font-weight="600" pointer-events="none">Arxalıq ${fmt(p.L)}×${fmt(p.Wd)}</text>`;
  svg.appendChild(g);
}
function extSides(p) {
  if (!p || !p.box || p.slant || p.kupe || p.free) return [];
  const th = E.partAxes(p).th, out = [];
  if (th !== 'x') out.push('x0', 'x1'); if (th !== 'y') out.push('y0', 'y1');
  return out;
}
function extHandles(b) {
  const svg = $('#front svg'); if (!svg) return;
  const p = b.parts.find(q => q.key === ui.part), sides = extSides(p); if (!sides.length) return;
  const X = x => frontOX + (x - frontX0) * frontK, Y = y => frontOY + (frontFH - y) * frontK, bx = p.box;
  const x0 = X(bx.x), x1 = X(bx.x + bx.sx), yT = Y(bx.y + bx.sy), yB = Y(bx.y), cx = (x0 + x1) / 2, cy = (yT + yB) / 2, off = 20;
  const vb = svg.viewBox && svg.viewBox.baseVal, SW = vb && vb.width ? vb.width : svg.clientWidth, SH = vb && vb.height ? vb.height : svg.clientHeight;
  const cl = ([hx, hy]) => [Math.max(17, Math.min(SW - 17, hx)), Math.max(17, Math.min(SH - 17, hy))];   // çertyojun kənarında da görünsün
  const pos = { x0: cl([x0 - off, cy]), x1: cl([x1 + off, cy]), y0: cl([cx, yB + off]), y1: cl([cx, yT - off]) };
  const e = ((C().mods || {})[ui.part] || {}).ext || {};
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'extH';
  g.innerHTML = sides.map(k => { const [hx, hy] = pos[k], v = e[k] || 0;
    return `<g class="exth" data-ext="${k}" transform="translate(${hx.toFixed(1)},${hy.toFixed(1)})"><circle r="15"/><path d="M-6 0H6M0 -6V6"/>${v ? `<text y="${k === 'y1' && hy > 40 ? -22 : 30}" text-anchor="middle">${v > 0 ? '+' : ''}${fmt(v)}</text>` : ''}</g>`; }).join('');
  svg.appendChild(g);
}
function extSet(k, v, light) {
  const c = C(); if (!c || !ui.part) return false;
  c.mods = c.mods || {}; const m = c.mods[ui.part] = c.mods[ui.part] || {}, e = m.ext = Object.assign({}, m.ext || {});
  e[k] = Math.round(v * 2) / 2; if (!e[k]) delete e[k]; if (!Object.keys(e).length) delete m.ext;
  if (light) { P().cabinets[ui.cab] = E.normCabinet(C(), S); drawFront(); return true; }
  afterEdit('pm.ext', 'btn'); return true;
}
let extDrag = null;
function extBind() {
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest && (e.target.closest('#front .exth') || e.target.closest('#pSketch .eplus')); if (!h) return;
    e.preventDefault(); e.stopPropagation();
    const k = h.dataset.ext, e0 = ((C().mods || {})[ui.part] || {}).ext || {};
    // ekranda hansı istiqamət böyüdür: çertyojda dünya oxu, sxemdə sxemin tərəfi
    const sd = h.dataset.side || { x0: 'l', x1: 'r', y0: 'b', y1: 't' }[k], sc = h.dataset.side ? +h.dataset.k : frontK;
    extDrag = { id: e.pointerId, k, sd, sc, x: e.clientX, y: e.clientY, v0: e0[k] || 0, moved: false, last: e0[k] || 0, sk: !!h.dataset.side };
    try { h.setPointerCapture(e.pointerId); } catch (er) { /* yox */ }
  }, true);
  document.addEventListener('pointermove', e => {
    const d = extDrag; if (!d || e.pointerId !== d.id) return;
    e.preventDefault();
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    d.moved = true;
    const mm = { l: -dx, r: dx, b: dy, t: -dy }[d.sd] / (d.sc || 1), v = Math.round((d.v0 + mm) / 5) * 5;   // 5 mm addımla
    if (v === d.last) return;
    const prev = d.last; extSet(d.k, v, true); if (d.sk) drawSketch();
    const pi = partInfo();
    if (!pi || (pi.p.ext ? pi.p.ext[d.k] || 0 : 0) !== v) { extSet(d.k, prev, true); if (d.sk) drawSketch(); return; }   // detal yox olur — əvvəlki
    d.last = v; toast(EXT_NM[d.k] + ' tərəf: ' + (v > 0 ? '+' : '') + fmt(v) + ' mm · ' + fmt(pi.p.L) + ' × ' + fmt(pi.p.Wd));
  }, { passive: false });
  const end = e => {
    const d = extDrag; if (!d || e.pointerId !== d.id) return; extDrag = null;
    if (e.type === 'pointercancel') { extSet(d.k, d.v0); return; }
    if (!d.moved) {   // toxunuş: addım qədər böyüt
      const st = ui.extStep || 50, v = d.v0 + st; extSet(d.k, v);
      const pi = partInfo(); if (!pi || !pi.p.ext || pi.p.ext[d.k] !== v) { extSet(d.k, d.v0); toast('Bu tərəfə böyümür'); return; }
      toast(EXT_NM[d.k] + ' tərəf: ' + (v > 0 ? '+' : '') + fmt(v) + ' mm · ölçü ' + fmt(pi.p.L) + ' × ' + fmt(pi.p.Wd));
      return;
    }
    extSet(d.k, d.last);   // tam yeniləmə (vərəqə, 3D, kəsim)
  };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
}
/* ---------- Detalı istənilən tərəfdən böyütmək / kiçiltmək (bütün detallara) ---------- */
const SZK = { x: 'sx', y: 'sy', z: 'sz' };
const EXT_NM = { x0: 'Sol', x1: 'Sağ', y0: 'Alt', y1: 'Üst', z0: 'Arxa', z1: 'Ön' };
function extHTML(p, m) {
  if (!p || !p.box || p.slant || p.kupe || p.free) return '';
  const ax = E.partAxes(p), face = ['x', 'y', 'z'].filter(k => k !== ax.th), e = (m && m.ext) || {};
  const hA = face.includes('x') ? 'x' : 'z', vA = face.find(k => k !== hA);
  // sxemdə: üst/alt — şaquli ox (y: üst/alt; z: yuxarıdan baxanda arxa yuxarıda), sol/sağ — üfüqi ox
  const at = { t: vA === 'y' ? 'y1' : 'z0', b: vA === 'y' ? 'y0' : 'z1', l: hA + '0', r: hA + '1' };
  const ctl = pos => { const k = at[pos], v = e[k] || 0, op = ui.extOpen && ui.extOpen.k === k;
    return `<div class="extc ext-${pos}${v ? ' on' : ''}" data-ext="${k}"><span class="extl">${EXT_NM[k]}${v ? ' <b>' + (v > 0 ? '+' : '') + fmt(v) + '</b>' : ''}</span><span class="extb"><button type="button" class="iconbtn" data-act="extOpen" data-k="${k}" data-sign="-1" aria-label="${EXT_NM[k]} tərəfdən kiçilt">−</button><button type="button" class="iconbtn" data-act="extOpen" data-k="${k}" data-sign="1" aria-label="${EXT_NM[k]} tərəfdən böyüt">+</button>${v ? `<button type="button" class="iconbtn" data-act="extReset" data-k="${k}" aria-label="Sıfırla">↺</button>` : ''}</span>`
      + (op ? `<span class="extin"><b>${ui.extOpen.sign > 0 ? '+' : '−'}</b><input class="inp num" id="extVal" type="number" inputmode="decimal" min="0" max="2000" step="0.5" placeholder="mm" aria-label="Neçə mm"><span class="mut">mm</span><button type="button" class="btn pri" data-act="extApply">OK</button><button type="button" class="btn ghost" data-act="extCancel">×</button></span>` : '') + `</div>`; };
  return `<h4 class="ph4" data-tl="Kənarlar">Kənarlardan böyüt / kiçilt</h4>
    <div class="extbox">${ctl('t')}<div class="extmid">${ctl('l')}<div class="extpan"><b class="num">${fmt(Math.round(p.box[SZK[hA]] * 2) / 2)} × ${fmt(Math.round(p.box[SZK[vA]] * 2) / 2)}</b><span class="mut">${vA === 'y' ? 'en × hündürlük' : 'en × dərinlik'}, mm</span></div>${ctl('r')}</div>${ctl('b')}</div>
    <div class="line"><span>Çertyojdakı «+» addımı</span><div class="seg" role="group">${[[10, '1 sm'], [50, '5 sm'], [100, '10 sm']].map(([v, n]) => `<button type="button" data-act="extStep" data-v="${v}" aria-pressed="${(ui.extStep || 50) === v}">${n}</button>`).join('')}</div></div>
    <p class="info" style="margin:0"><b>Çertyojda</b> detalın kənarındakı <b>+</b> işarəsinə toxunun — seçilən addım qədər böyüyür; <b>+ işarəsini çəkin</b> — istədiyiniz qədər uzanır/qısalır. Burada isə tərəfin <b>+</b> və ya <b>−</b> düyməsini basıb dəqiq rəqəm yaza bilərsiniz (3 sm = 30 mm). Detal yalnız həmin tərəfə doğru böyüyür/kiçilir; kəsim siyahısı, çertyoj və 3D özü yenilənir.</p>`;
}
/* ---------- Eskiz: barmaqla çəkmək (şkaf həmişə əsasdır — köhnə redaktorlar eyni şkafla işləyir) ---------- */
function skBarHTML(c) {
  const on = !!ui.sketch, d = c.doors.type, n = (ui.skUndo || []).length, dm = ui.skMode === 'door', sel = ui.skSel || [];
  return `<div class="skbar${on ? ' on' : ''}"><button type="button" class="btn${on ? ' pri' : ''}" data-act="skToggle" aria-pressed="${on}">✏️ Eskiz${on ? ' — açıq' : ''}</button>`
    + (on ? `<div class="seg" role="group" aria-label="Nəyi çəkirik"><button type="button" data-act="skMode" data-v="body" aria-pressed="${!dm}">Korpus</button><button type="button" data-act="skMode" data-v="door" aria-pressed="${dm}">🚪 Qapılar</button></div>` : '')
    + (on && dm ? `<span class="info">Qapının üstündən <b>xətt çəkin</b> — qapı bölünür. Qapılara <b>toxunub seçin</b> — birləşdirin və ya götürün. <b>Boş yerə</b> toxunun — qapı qoyun.</span>`
      + (sel.length ? `<div class="sksel"><b>${sel.length} qapı seçildi</b><button type="button" class="btn pri" data-act="skMerge"${sel.length < 2 ? ' disabled' : ''}>🔗 Birləşdir</button><button type="button" class="btn" data-act="skDRemove">Götür — açıq qalsın</button><button type="button" class="btn ghost" data-act="skSelClear">Seçimi sil</button></div>` : '') : '')
    + (on ? `<div class="seg" role="group" aria-label="Qapılar">${[['none', 'Qapısız'], ['hinged', 'Petləli'], ['sliding', 'Kupe']].map(([v, l]) => `<button type="button" data-act="skDoor" data-v="${v}" aria-pressed="${d === v}">${l}</button>`).join('')}</div>`
      + `<button type="button" class="btn" data-act="skUndo"${n ? '' : ' disabled'}>↶ Geri</button><button type="button" class="btn" data-tab="3d">🧊 3D</button>`
      + (dm ? '' : `<span class="info">Barmaqla çəkin: <b>şaquli</b> — arakəsmə (harada başlayıb bitirsəniz, ora qədər), <b>üfüqi</b> — rəf, <b>çəp</b> — çəp panel; yuxarıda bütün eni boyu — antresol. <b>Boşluğa</b> toxunun — siyirmə, asılqan, rəf, arakəsmə, qapı; <b>xəttə</b> toxunun — ölçü, sil; <b>basıb saxlayın</b> — sürüşdürün.</span>`)
      : `<span class="info">Müştərinin yanında çəkin — xətlər özü düzəlir</span>`) + `</div>`;
}
// metal stelaj: ölçülər eskizin üstündə — «Stelaj ayarları»nı açmadan, eskizdən çıxmadan dəyişir
function loftDimsHTML(c) {
  const g = c.gen, f = (k, label, v, mn, mx) => `<div class="fld"><span>${label}<em class="mut" style="font-style:normal">mm</em></span>${stepHTML('c.gen.' + k, v, 10, mn, mx, 'inq-gen-' + k, label)}</div>`;
  return `<div class="dims lsdims" id="lsDims">${f('W', 'En', g.W, 300, 6000)}${f('H', 'Hündürlük', g.H, 150, 2600)}${f('D', 'Dərinlik', g.D, 150, 2000)}</div>`;
}
// metal stelaj eskizi: yalnız rəf və ara dirək
function loftSkBarHTML() {
  const on = !!ui.sketch, n = (ui.skUndo || []).length;
  return `<div class="skbar${on ? ' on' : ''}"><button type="button" class="btn${on ? ' pri' : ''}" data-act="skToggle" aria-pressed="${on}">✏️ Eskiz${on ? ' — açıq' : ''}</button>`
    + (on ? `<button type="button" class="btn" data-act="skUndo"${n ? '' : ' disabled'}>↶ Geri</button><button type="button" class="btn" data-tab="3d">🧊 3D</button><span class="info">Barmaqla çəkin: <b>üfüqi</b> — rəf; <b>şaquli</b> yuxarıdan aşağı — ara dirək, iki rəf arasında — ara metal; <b>çəp</b> — metal xətt (istənilən iki nöqtə); <b>dairə</b> çəkin — dairə / oval, <b>düzbucaqlı</b> çəkin — dekor çərçivə. <b>Boş xanaya toxunun</b> — avtomatik dairə / oval / çərçivə; rəfə, dirəyə, metala toxunun — ölçü yazın və ya silin.</span>` : `<span class="info">Rəf və dirəkləri barmaqla çəkmək üçün eskizi açın</span>`) + `</div>` + loftShapeHTML();
}
// stelajın forması: düz, tağ (yuxarısı qövs), kapsul (yanları yumru) — eskizin yanında tez seçmək üçün
function loftShapeHTML() {
  const c = C(), g = c && c.gen; if (!g || !E.loftSketchOK(c)) return '';
  const cur = g.shape || 'rect', ic = { rect: '▯', arch: '⌒', cap: '⬮' };
  return `<div class="skbar lsshape"><span class="info" style="flex:0 0 auto">Forma:</span><div class="seg" role="group">${Object.keys(E.LOFT_SHAPE).map(k => `<button type="button" data-set="c.gen.shape" data-v="${k}" aria-pressed="${cur === k}">${ic[k]} ${E.LOFT_SHAPE[k].split(' (')[0]}</button>`).join('')}</div></div>`;
}
// metal stelaj: eskiz nöqtəsi (öndən görünüş üst görünüşün üstündədir)
function skMMl(px, py) { const [x, y] = skMM(px, py), b = E.build(C(), S); return [x, y - E.freeFrontOff(b)]; }
// qapalı əyri (dairə / oval): ucları bir-birinə yaxın, yol çevrəyə bənzəyir
function skLoop(mm) {
  if (mm.length < 8) return null;
  const xs = mm.map(q => q[0]), ys = mm.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0, mx = Math.max(w, h);
  if (Math.min(w, h) < 80 || Math.min(w, h) < mx * 0.15) return null;   // dekor çərçivə enli-alçaq ola bilər
  let L = 0; for (let i = 1; i < mm.length; i++) L += Math.hypot(mm[i][0] - mm[i - 1][0], mm[i][1] - mm[i - 1][1]);
  const close = Math.hypot(mm[0][0] - mm[mm.length - 1][0], mm[0][1] - mm[mm.length - 1][1]);
  if (!(close <= mx * 0.35 && L >= 2.2 * mx)) return null;
  // düzbucaqlı yoxsa dairə: çəkilən fiqurun sahəsi çərçivənin sahəsinin ~78%-i olur (ellips), düzbucaqlıda 87%-dən çox
  let A = 0; for (let i = 0; i < mm.length; i++) { const p = mm[i], q = mm[(i + 1) % mm.length]; A += p[0] * q[1] - q[0] * p[1]; }
  return { o: Math.abs(A) / 2 / (w * h) > 0.87 ? 'r' : 'o', x0, x1, y0, y1 };
}
// tağ (∩): iki ucu təxminən eyni hündürlükdə, ortası xeyli yuxarıda, əyri (düz xətt deyil)
function skArch(mm) {
  if (mm.length < 8) return null;
  const a = mm[0], z = mm[mm.length - 1], xs = mm.map(q => q[0]), ys = mm.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), w = x1 - x0, yb = Math.min(a[1], z[1]), top = Math.max(...ys), h = top - Math.max(a[1], z[1]);
  if (w < 150 || h < 60 || Math.abs(a[1] - z[1]) > Math.max(80, w * 0.3) || Math.abs(Math.abs(z[0] - a[0]) - w) > w * 0.25) return null;
  const k = ys.indexOf(top), mid = xs[k];
  if (mid < x0 + w * 0.15 || mid > x1 - w * 0.15) return null;   // zirvə ortada olmalıdır
  return { o: 'a', x0, x1, y0: yb, y1: top };
}
function skPush() { const c = C(); if (!c) return; ui.skUndo = (ui.skUndo || []).slice(-29); ui.skUndo.push({ p: P().id, i: ui.cab, cab: JSON.stringify(c) }); }
function skDone(msg) { touchP(); mark3D(); renderChips(); renderCabArea(); renderTop(); if (msg) toast(msg); }
function skCommit(r) {
  skPopClose();
  if (!r || !r.ok) { toast((r && r.msg) || 'Alınmadı'); return false; }
  ui.skSel = [];
  skPush(); P().cabinets[ui.cab] = r.cab; ui.sec = Math.max(0, Math.min(ui.sec, (r.cab.sections || []).length - 1)); skDone(r.msg);
  return true;
}
function skNew() {
  const v = id => Math.round(+($('#' + id) || {}).value || 0), W = v('skW'), H = v('skH'), D = v('skD');
  if (!(W >= 300 && W <= 6000 && H >= 300 && H <= 3500 && D >= 150 && D <= 1200)) { toast('Ölçüləri yoxlayın: en 300–6000, hündürlük 300–3500, dərinlik 150–1200 mm'); return; }
  const p = P(); let c;
  if (ui.skMetal) {
    // metal stelaj: dirəklər + üst səth + alt rəf; içi barmaqla (üfüqi — rəf, şaquli — ara dirək)
    if (H > 2600) { toast('Metal stelajın hündürlüyü ən çox 2600 mm ola bilər'); return; }
    c = E.loftSketchBlank(S, W, H, D); c.name = uniqueName('Metal stelaj');
  } else { c = E.sketchBlank(S, W, H, D); c.name = uniqueName('Eskiz şkaf'); }
  if (p.plan && p.plan.on) c.pw = Math.min(ui.pwall | 0, p.plan.walls.length - 1);
  p.cabinets.push(c); ui.all = false; ui.cab = p.cabinets.length - 1; ui.sec = 0; ui.sketch = true; ui.skUndo = [];
  touchP(); mark3D(); closeSheets(); setTab('olcu');
  setTimeout(() => { const f = $('#front'); if (f) f.scrollIntoView({ block: 'center' }); }, 60);
  toast(ui.skMetal ? 'Metal stelaj hazırdır — üfüqi xətt rəf, şaquli xətt ara dirək' : 'Çərçivə hazırdır — içini barmaqla çəkin');
}
function skMM(px, py) { return [(px - frontOX) / frontK + frontX0, frontFH - (py - frontOY) / frontK]; }
function skPopClose() { const el = $('#skPop'); if (el) el.remove(); ui.skAt = null; }
function skPop(html, cx, cy) {
  const box = $('#front') && $('#front').closest('.figbox'); if (!box) return;
  const old = $('#skPop'); if (old) old.remove();   // ui.skAt saxlanılır — menyu onun üçündür
  const el = document.createElement('div'); el.id = 'skPop'; el.className = 'skpop'; el.innerHTML = html; box.appendChild(el);
  const br = box.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = Math.max(6, Math.min(br.width - w - 6, cx - br.left - w / 2)) + 'px';
  el.style.top = Math.max(6, Math.min(br.height - h - 6, cy - br.top + 18)) + 'px';
}
// toxunuş: ən yaxın xətt (arakəsmə, rəf, antresol) və ya bölmənin boşluğu
function skHit(c, xmm, ymm) {
  const b = E.build(c, S), tol = 16 / frontK;
  let best = null;
  b.parts.forEach(p => {
    if (!/^(a?part:\d+|d?sh:.+|antb?:.+|xp:.+)$/.test(p.key || '') || !p.box) return;
    let d;
    if (p.slant) {   // çəp panel: orta xəttə qədər məsafə
      const q = p.slant.pts, ax0 = (q[0][0] + q[3][0]) / 2, ay0 = (q[0][1] + q[3][1]) / 2, bx1 = (q[1][0] + q[2][0]) / 2, by1 = (q[1][1] + q[2][1]) / 2;
      const vx = bx1 - ax0, vy = by1 - ay0, u = Math.max(0, Math.min(1, ((xmm - ax0) * vx + (ymm - ay0) * vy) / (vx * vx + vy * vy || 1)));
      d = Math.max(0, Math.hypot(xmm - (ax0 + u * vx), ymm - (ay0 + u * vy)) - b.t / 2);
    } else { const bx = p.box, dx = Math.max(0, bx.x - xmm, xmm - (bx.x + bx.sx)), dy = Math.max(0, bx.y - ymm, ymm - (bx.y + bx.sy)); d = Math.hypot(dx, dy); }
    if (d <= tol && (!best || d < best.d)) best = { d, p };
  });
  if (best) return { key: best.p.key, p: best.p, b };
  const si = b.secs.findIndex(sc => xmm >= sc.x0 - 0.5 && xmm <= sc.x1 + 0.5);
  return si < 0 || ymm < b.innerBot || ymm > b.innerTop ? null : { si, y: ymm, b };
}
function skTap(cx, cy, px, py) {
  const c = C(); if (!c) return;
  if (E.loftSketchOK(c)) {
    const [x, y] = skMMl(px, py), h = E.loftSketchHit(c, x, y, 16 / frontK), X = '<button type="button" class="iconbtn" data-act="skClose" aria-label="Bağla">×</button>';
    if (!h) {
      const cell = E.loftCellAt(c, x, y); if (!cell) { toast('Üfüqi xətt — rəf, şaquli — dirək / ara metal, çəp — metal xətt, dairə çəkin — dairə'); return; }
      ui.skAt = { cell: { x, y } };
      skPop(`<div class="skh"><b>Boş xana · ${fmt(Math.round(cell.x1 - cell.x0))} × ${fmt(Math.round(cell.y1 - cell.y0))} mm</b>${X}</div><div class="skr"><span>Avtomatik</span><button type="button" class="btn" data-act="lsAuto" data-v="circle">⭕ Dairə</button><button type="button" class="btn" data-act="lsAuto" data-v="oval">⬭ Oval</button><button type="button" class="btn" data-act="lsAuto" data-v="frame">▭ Çərçivə</button><button type="button" class="btn" data-act="lsAuto" data-v="arch">⌒ Tağ</button></div><div class="info">Əl ilə: xanada barmaqla dairə, düzbucaqlı və ya tağ (∩ — aşağıdan yuxarı, sonra aşağı) çəkin — çəkdiyiniz ölçüdə olur.</div>`, cx, cy);
      return;
    }
    ui.skAt = { loft: h.kind, i: h.i };
    if (h.kind === 'seg') { const q = c.gen.segs[h.i] || {};
      skPop(`<div class="skh"><b>${{ v: 'Ara metal (iki rəf arasında)', d: 'Metal xətt', o: 'Dairə / oval', r: 'Metal çərçivə', a: 'Tağ · ' + fmt((q.x1 - q.x0) || 0) + ' mm enində' }[h.t]}</b>${X}</div>`
        + (h.t === 'a' ? `<div class="skr"><span>Qövsün hündürlüyü</span><input class="inp num" id="lsVal" type="number" inputmode="numeric" value="${q.h || 0}" style="width:100px"> mm<button type="button" class="btn pri" data-act="lsSet">Yaz</button></div>` : '')
        + `<div class="skr"><button type="button" class="btn danger" data-act="lsDel">🗑 Sil</button></div>`, cx, cy); return; }
    if (h.kind === 'shelf' && h.top) { skPop(`<div class="skh"><b>Üst səth · yerdən ${fmt(Math.round(h.y))} mm</b>${X}</div><div class="info">Üst səth stelajın hündürlüyü ilə dəyişir (yuxarıda «Hündürlük»).</div>`, cx, cy); return; }
    const v0 = Math.round(h.kind === 'shelf' ? h.y : h.x);
    skPop(`<div class="skh"><b>${h.kind === 'shelf' ? 'Rəf' : 'Ara dirək'}</b>${X}</div><div class="skr"><span>${h.kind === 'shelf' ? 'Yerdən' : 'Soldan (ortasına)'}</span><input class="inp num" id="lsVal" type="number" inputmode="numeric" value="${v0}" style="width:100px"> mm<button type="button" class="btn pri" data-act="lsSet">Yaz</button></div><div class="skr"><button type="button" class="btn danger" data-act="lsDel">🗑 Sil</button></div>`, cx, cy);
    return;
  }
  const [x, y] = skMM(px, py);
  const X = '<button type="button" class="iconbtn" data-act="skClose" aria-label="Bağla">×</button>';
  if (ui.skMode === 'door') {
    const b = E.build(c, S), d = b.doorsInfo.find(q => x >= q.x - 2 && x <= q.x + q.w + 2 && y >= q.y - 2 && y <= q.y + q.h + 2);
    if (d) { const sel = ui.skSel = ui.skSel || [], i = sel.indexOf(d.key); if (i >= 0) sel.splice(i, 1); else sel.push(d.key); renderCabArea(); return; }
    const si = b.secs.findIndex(sc => x >= sc.x0 - 0.5 && x <= sc.x1 + 0.5);
    if (si < 0 || y < b.innerBot || y > b.innerTop) return;
    if (c.doors.type === 'sliding') { toast('Kupe şkafda qapılar bütün hündürlükdədir'); return; }
    const comp = E.skComp(b, x, y); if (!comp) return;
    ui.skAt = { si, y, x };
    skPop(`<div class="skh"><b>Açıq yer · ${fmt(Math.round(comp.x1 - comp.x0))} × ${fmt(Math.round(comp.y1 - comp.y0))} mm</b>${X}</div><div class="skr"><span>🚪 Qapı qoy</span><button type="button" class="btn" data-act="skCell" data-v="door" data-n="1">1</button><button type="button" class="btn" data-act="skCell" data-v="door" data-n="2">2</button></div>`, cx, cy);
    return;
  }
  const h = skHit(c, x, y);
  if (!h) return;
  if (h.key) {
    ui.skAt = { key: h.key };
    const k = h.key, b = h.b;
    if (/^xp:/.test(k)) {
      const pt = h.p;
      skPop(`<div class="skh"><b>${esc(pt.name)} · ${fmt(pt.L)} mm</b>${X}</div>${pt.slant ? `<div class="info">Bucaq ${pt.slant.ang}° — uclar bucaqla kəsilir</div>` : ''}<div class="skr"><button type="button" class="btn" data-act="skPart" data-v="del">🗑 Sil</button>${pt.slant ? '' : '<button type="button" class="btn ghost" data-act="skMore">Kənarlar / ölçü</button>'}</div>`, cx, cy);
      return;
    }
    if (/^a?part:/.test(k)) {
      const i = +k.split(':')[1];
      skPop(`<div class="skh"><b>Arakəsmə ${i + 1}</b>${X}</div><div class="skr"><span>Sol bölmənin eni</span><input class="inp num" id="skVal" type="number" inputmode="numeric" value="${Math.round(b.secs[i].w)}"><button type="button" class="btn pri" data-act="skPart" data-v="w">OK</button></div><div class="skr"><button type="button" class="btn" data-act="skPart" data-v="del">🗑 Sil — bölmələri birləşdir</button><button type="button" class="btn ghost" data-act="skMore">Ətraflı</button></div>`, cx, cy);
    } else if (/^antb?:/.test(k)) {
      skPop(`<div class="skh"><b>Antresol</b>${X}</div><div class="skr"><span>Hündürlük</span><input class="inp num" id="skVal" type="number" inputmode="numeric" value="${Math.round(c.antresol)}"><button type="button" class="btn pri" data-act="skPart" data-v="h">OK</button></div><div class="skr"><button type="button" class="btn" data-act="skPart" data-v="del">🗑 Antresolu sil</button></div>`, cx, cy);
    } else {
      const at = Math.round(h.p.box.y - b.innerBot);
      skPop(`<div class="skh"><b>Rəf</b>${X}</div><div class="skr"><span>Alt paneldən</span><input class="inp num" id="skVal" type="number" inputmode="numeric" value="${at}"><button type="button" class="btn pri" data-act="skPart" data-v="at">OK</button></div><div class="skr"><button type="button" class="btn" data-act="skPart" data-v="rod">Asılqana çevir</button><button type="button" class="btn" data-act="skPart" data-v="del">🗑 Sil</button><button type="button" class="btn ghost" data-act="skMore">Ətraflı</button></div>`, cx, cy);
    }
    return;
  }
  const cell = E.sketchCellAt(h.b, h.si, h.y), comp = E.skComp(h.b, x, h.y);
  if (!cell || !comp) return;
  ui.sec = h.si; ui.skAt = { si: h.si, y: h.y, x };
  const sc = h.b.secs[h.si], full = !cell.ant && Math.abs(comp.x0 - sc.x0) < 1 && Math.abs(comp.x1 - sc.x1) < 1;
  const n = (v, a) => [1, 2, 3, 4].slice(0, a).map(k => `<button type="button" class="btn" data-act="skCell" data-v="${v}" data-n="${k}">${k}</button>`).join('');
  const sz = fmt(Math.round(comp.x1 - comp.x0)) + ' × ' + fmt(Math.round(comp.y1 - comp.y0)) + ' mm';
  const hasDoor = h.b.doorsInfo.some(d => x >= d.x - 2 && x <= d.x + d.w + 2 && h.y >= d.y - 2 && h.y <= d.y + d.h + 2);
  const doorRow = c.doors.type === 'sliding' ? '' : `<div class="skr"><span>🚪 Qapı</span><button type="button" class="btn" data-act="skCell" data-v="door" data-n="1">1</button><button type="button" class="btn" data-act="skCell" data-v="door" data-n="2">2</button>${hasDoor ? '<button type="button" class="btn" data-act="skCell" data-v="nodoor">Götür</button>' : ''}</div>`;
  if (!full) {
    skPop(`<div class="skh"><b>${cell.ant ? 'Antresol' : 'Bölmənin hissəsi'} · ${sz}</b>${X}</div>`
      + `<div class="skr"><span>Rəf əlavə</span>${n('shelves', 3)}</div><div class="skr"><span>Arakəsmə</span>${n('parts', 3)}</div>${doorRow}`
      + `<div class="skr"><button type="button" class="btn" data-act="skCell" data-v="empty">Boşalt</button></div>`, cx, cy);
    return;
  }
  skPop(`<div class="skh"><b>Bölmə ${h.si + 1} · ${sz}</b>${X}</div>`
    + `<div class="skr"><span>Siyirmə</span>${n('drawers', 4)}</div><div class="skr"><span>Rəf əlavə</span>${n('shelves', 3)}</div><div class="skr"><span>Arakəsmə</span>${n('parts', 3)}</div>${doorRow}`
    + `<div class="skr"><button type="button" class="btn" data-act="skCell" data-v="rod">👔 Asılqan</button><button type="button" class="btn" data-act="skCell" data-v="empty">Boşalt</button><button type="button" class="btn ghost" data-act="skMore">Ətraflı: aksesuar…</button></div>`, cx, cy);
}
// köhnə redaktorlar: bölmə paneli və ya detal vərəqəsi
function skMore() {
  const at = ui.skAt; skPopClose();
  if (!at) return;
  if (at.key) { if (/^(d?sh|a?part|xp|ks[ab]):/.test(at.key)) openPart(at.key); return; }
  ui.sec = at.si; ui.pane = 'sec'; showPane(); drawFront(); renderSecEd(); saveLocal();
  const el = $('#secEd'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function skStroke(pts) {
  if (E.loftSketchOK(C())) {
    const mm = pts.map(q => skMMl(q[0], q[1])), loop = skLoop(mm) || skArch(mm);
    if (loop) { if (!skCommit(E.loftSketchApply(C(), S, loop))) drawFront(); return; }
    const l2 = E.sketchLine(mm); if (!l2) { drawFront(); toast('Xətt tanınmadı — düz xətt (rəf, dirək, metal xətt) və ya dairə çəkin'); return; }
    if (!skCommit(E.loftSketchApply(C(), S, l2))) drawFront(); return;
  }
  const ln = E.sketchLine(pts.map(q => skMM(q[0], q[1])));
  if (ui.skMode === 'door') { if (!ln) { drawFront(); toast('Xətt tanınmadı — qapının üstündən düz xətt çəkin'); return; } if (!skCommit(E.sketchDoorCut(C(), S, ln))) drawFront(); return; }
  if (!ln) { drawFront(); toast('Xətt tanınmadı — düz xətt çəkin (üfüqi, şaquli və ya çəp)'); return; }
  if (!skCommit(E.sketchApply(C(), S, ln))) drawFront();
}
function skHoldStart(s0) {
  if (s0.moved || s0.done || ui.skMode === 'door' || E.loftSketchOK(C())) return;
  const c = C(); if (!c) return;
  const [x, y] = skMM(s0.pts[0][0], s0.pts[0][1]), h = skHit(c, x, y);
  if (!h || !h.key || !/^(a?part:\d|d?sh:|xp:|antb?:|ks[ab]:)/.test(h.key)) return;
  s0.move = { key: h.key, x, y, c0: JSON.parse(JSON.stringify(c)), pushed: false, msg: '' };
  ui.skMv = h.key; skPopClose();
  try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { /* yox */ }
  drawFront();
  toast(/^a?part:/.test(h.key) || (h.p && h.p.box.sx < h.p.box.sy) ? 'Sağa-sola sürüşdürün — buraxanda qalır' : 'Yuxarı-aşağı sürüşdürün — buraxanda qalır');
}
function skHoldMove(s0) {
  const M = s0.move; if (!M || M.px === undefined) return;
  const [x, y] = skMM(M.px, M.py), r = E.sketchMove(M.c0, S, M.key, x - M.x, y - M.y);
  if (!r.ok) { toast(r.msg); return; }
  if (!M.pushed) { skPush(); M.pushed = true; }
  P().cabinets[ui.cab] = r.cab; ui.skMv = r.key; M.msg = r.msg;
  drawFront(); toast(r.msg);
}
function skHoldEnd(s0, e) {
  ui.skMv = null;
  if (s0.move.pushed) { skDone(s0.move.msg); return; }
  drawFront();
  if (e.type !== 'pointercancel') skTap(e.clientX, e.clientY, s0.pts[0][0], s0.pts[0][1]);   // tərpətmədən buraxdı — adi menyu
}
function skBind() {
  let st = null;
  const ink = () => { const svg = $('#front svg'); if (!svg) return null; let p = svg.querySelector('#skInk'); if (!p) { p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.id = 'skInk'; svg.appendChild(p); } return p; };
  document.addEventListener('pointerdown', e => {
    const fr = e.target.closest && e.target.closest('#front.sk');
    if (!fr) { if ($('#skPop') && !(e.target.closest && e.target.closest('#skPop'))) skPopClose(); return; }
    if ((e.pointerType === 'mouse' && e.button !== 0) || st) { st = null; drawFront(); return; }   // ikinci barmaq — ləğv
    const svg = $('#front svg'); if (!svg) return;
    e.preventDefault(); skPopClose();
    const rc = svg.getBoundingClientRect();
    st = { id: e.pointerId, rc, x: e.clientX, y: e.clientY, pts: [[e.clientX - rc.left, e.clientY - rc.top]], moved: false };
    try { fr.setPointerCapture(e.pointerId); } catch (er) { /* yox */ }
    // basıb saxlamaq (0,45 san): xəttin üstündədirsə — onu sürüşdürmək açılır
    const s0 = st; s0.timer = setTimeout(() => skHoldStart(s0), 450);
  });
  document.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.id) return;
    e.preventDefault();
    if (st.move) { st.move.px = e.clientX - st.rc.left; st.move.py = e.clientY - st.rc.top; if (!st.move.raf) { const s0 = st; s0.move.raf = requestAnimationFrame(() => { s0.move.raf = 0; skHoldMove(s0); }); } return; }
    st.pts.push([e.clientX - st.rc.left, e.clientY - st.rc.top]);
    if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) > 10) { st.moved = true; clearTimeout(st.timer); }
    if (st.moved) { const p = ink(); if (p) p.setAttribute('d', 'M' + st.pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')); }
  }, { passive: false });
  const end = e => {
    if (!st || e.pointerId !== st.id) return;
    const s0 = st; st = null; clearTimeout(s0.timer);
    if (s0.move) { if (s0.move.raf) { cancelAnimationFrame(s0.move.raf); skHoldMove(s0); } skHoldEnd(s0, e); return; }
    if (e.type === 'pointercancel') { drawFront(); return; }
    if (s0.moved) skStroke(s0.pts); else skTap(e.clientX, e.clientY, s0.pts[0][0], s0.pts[0][1]);
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
}
/* ---------- Detal paneli ---------- */
function partInfo() {
  const c = C(); if (!c || !ui.part) return null;
  const b = E.build(c, S);
  if (ui.part.startsWith('kupe:')) { const k = b.kupe.find(x => x.key === ui.part); return k ? { c, b, p: Object.assign({ name: 'Kupe qapı ' + (+ui.part.split(':')[1] + 1), kupe: true, L: k.h, Wd: k.w, edges: [0, 0, 0, 0], mat: 'facade', box: { x: k.x, y: k.y, z: 0, sx: k.w, sy: k.h, sz: 20 } }, k) } : null; }
  const p = b.parts.find(x => x.key === ui.part);
  return p ? { c, b, p } : null;
}
function partSecIndex() { const pi = partInfo(); return pi && pi.p.sec !== undefined ? pi.p.sec : -1; }
function partItem() { const pi = partInfo(); if (!pi || !pi.p.item) return null; const s = pi.c.sections[pi.p.sec]; return s ? s.items.find(i => i.id === pi.p.item) || null : null; }
function openPart(key) {
  ui.part = key;
  const info = partInfo();
  if (!info) { ui.part = null; return; }
  if (info.p.sec !== undefined && info.p.sec !== ui.sec) { ui.sec = info.p.sec; renderSecEd(); }
  ['#shProjects', '#shSettings', '#shTpl'].forEach(s => { $(s).hidden = true; });
  $('#scrim').hidden = true;
  $('#shPart').hidden = false;
  renderPart(); drawFront();
  // içəridəki detal seçiləndə qapılar bağlıdırsa — 3D-də görünsün deyə qapıları gizlət
  if (ui.door === 'closed' && !info.p.kupe && !info.p.free && info.p.mat !== 'facade' && info.p.group !== 'door' && V.ok) { ui.door = 'hidden'; try { render3DTools(); applyMode(false); } catch (e) { /* yox */ } toast('Seçilmiş detal görünsün deyə qapılar gizlədildi'); }
  hl3D();
  // seçilmiş detal panelin üstündə görünsün
  requestAnimationFrame(() => {
    const hitEl = $(`#front [data-part="${CSS.escape(key)}"]`), main = $('#main');
    if (!hitEl || window.matchMedia('(min-width: 1000px)').matches) return;
    const r = hitEl.getBoundingClientRect(), mr = main.getBoundingClientRect(), sheetTop = $('#shPart').getBoundingClientRect().top;
    const want = mr.top + Math.max(60, (sheetTop - mr.top) * 0.45);
    if (r.top + r.height / 2 > sheetTop - 20 || r.top < mr.top) main.scrollBy({ top: r.top + r.height / 2 - want, behavior: 'smooth' });
  });
}
function convertToManual(si) {
  const map = E.secToManual(C(), S, si);
  if (ui.part && map[ui.part]) ui.part = map[ui.part];
}
// kombi bölməsinin rəfi (ksb — kombinin altında, ksa — üstündə): {si, side, j}
function kombiRef(key) {
  const m = /^ks([ab]):(.+):(\d+)$/.exec(key || ''); if (!m) return null;
  const si = C().sections.findIndex(x => x.id === m[2]); return si < 0 ? null : { si, side: m[1], j: +m[3] };
}
function kombiShelfDo(ref, act, v) {
  const r = E.kombiShelf(C(), S, ref.si, ref.side, ref.j, act, v);
  if (!r.ok) { toast(r.msg); renderPart(); return false; }
  P().cabinets[ui.cab] = r.cab;
  if (act === 'del') closeSheets(); else if (ui.part && ui.part.startsWith('ks')) ui.part = r.key;
  afterEdit('s.kombi', 'btn'); toast(r.msg);
  if (act !== 'del' && ui.part && ui.part.startsWith('ks')) { renderPart(); drawFront(); hl3D(); }
  return true;
}
function setShelfHeight(v) {
  const info = partInfo();
  if (!info) return;
  { const ref = kombiRef(ui.part); if (ref) { kombiShelfDo(ref, 'set', v); return; } }
  convertToManual(info.p.sec);
  const it = partItem();
  if (!it) return;
  it.from = 'bottom'; it.at = v;
  afterEdit('pi.at', 'btn');
}
async function partDelete() {
  const info = partInfo();
  if (!info) return;
  const { c, p } = info, s = c.sections[p.sec], isDr = ui.part.startsWith('dr:');
  if (!s) return;
  { const ref = kombiRef(ui.part); if (ref) { kombiShelfDo(ref, 'del'); return; } }
  if (isDr && s.kombi) {   // kombinin altındakı / üstündəki siyirmə: sayı azalır
    const d = info.b.secs[p.sec].drawers[p.dj] || {}, K = s.kombi, up = d.kz === 'a', nk = up ? 'an' : 'bn', kind = up ? 'above' : 'below';
    if (K[nk] > 1) K[nk]--; else K[kind] = 'none';
    closeSheets(); afterEdit('s.kombi', 'btn'); toast('Siyirmə silindi'); return;
  }
  if (!isDr) {
    convertToManual(p.sec);
    const it = partItem();
    if (it) s.items.splice(s.items.indexOf(it), 1);
    if (c.mods) delete c.mods[ui.part];
  } else if (s.mode === 'manual') {
    const it = partItem();
    if (it) { if (it.count > 1) it.count--; else s.items.splice(s.items.indexOf(it), 1); }
  } else s.drawers = Math.max(0, s.drawers - 1);
  const key = 's.items';
  closeSheets();
  afterEdit(key, 'btn');
}
const CORNER_LBL = ['yuxarı sol', 'yuxarı sağ', 'aşağı sol', 'aşağı sağ'];

/* ================= Qoruyucu: xəta olanda ekran ağarmasın ================= */
const ERRK = 'skaf.errors';
function logErr(e, where) {
  try {
    const l = LS.get(ERRK) || [];
    l.push({ t: new Date().toISOString(), w: where || '', m: String((e && (e.message || e.reason)) || e).slice(0, 300), s: String((e && e.stack) || '').split('\n').slice(0, 4).join(' | ').slice(0, 600), tab: ui.tab, pane: ui.pane, part: ui.part });
    LS.set(ERRK, l.slice(-30));
  } catch (x) { /* yox */ }
}
let recovering = 0;
function recover(e, where) {
  const m0 = String((e && (e.message || e.reason)) || e);
  if (/ResizeObserver loop/i.test(m0)) return;   // brauzerin zərərsiz xəbərdarlığıdır
  logErr(e, where);
  console.error(e);
  if (Date.now() - recovering < 1500) return;
  recovering = Date.now();
  try {
    const v = document.querySelector('.view:not([hidden])'), ca = $('#cabArea');
    const blank = !v || !v.innerText.trim() || (ui.tab === 'olcu' && ca && !ca.innerText.trim());
    if (blank || where === 'render') { renderAll(); }
    toast('Kiçik xəta baş verdi — iş yadda saxlanıb. Ayarlar → Xəta jurnalı');
  } catch (x) { logErr(x, 'recover'); }
}
function installGuards() {
  window.__skafCloud = { Cloud, projects, live, touchP, touchS, pull: () => erpCloudPull(), init: () => initErpCloud() };
  window.__skaf = { viewError, renderAll, openPart: k => openPart(k), logErr, V: () => V, P: () => P(), ui: () => ui, C: () => C(), S: () => S, pts: () => PTS, map: () => mapLay, asmPages: () => buildAsmPages(), mapPages: async () => (await buildMapPages()).pages.map(c => c.toDataURL('image/jpeg', 0.75)), erpSend: () => erpSend(), front: () => ({ k: frontK, ox: frontOX, x0: frontX0, oy: frontOY, fh: frontFH }) };
  window.addEventListener('error', ev => recover(ev.error || ev.message, 'error'));
  window.addEventListener('unhandledrejection', ev => recover(ev.reason, 'promise'));
  // bağlananda / arxa plana keçəndə dərhal yadda saxla
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
  window.addEventListener('beforeunload', saveNow);
  let st = 0; const m = $('#main'); if (m) m.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(saveLocal, 400); }, { passive: true });
}
function errLogHTML() {
  const l = LS.get(ERRK) || [];
  return l.length ? `<details class="box"><summary>Xəta jurnalı (${l.length})<svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="cons">
    <p class="info">Proqramda nəsə düz işləməyəndə burada qeyd olunur. Problemi bildirəndə «Kopyala» basıb mətni göndərin.</p>
    <pre style="white-space:pre-wrap;font-size:11px;max-height:220px;overflow:auto;background:var(--surf);padding:8px;border-radius:8px">${esc(l.slice(-10).map(x => x.t.slice(5, 16) + ' ' + x.w + ' ' + x.m + (x.s ? ' @ ' + x.s : '')).join('\n'))}</pre>
    <div class="row"><button type="button" class="btn" data-act="errCopy">Kopyala</button><button type="button" class="btn ghost" data-act="errClear">Təmizlə</button></div></div></details>` : '';
}
function renderPart() { renderPartInner(); tabify($('#partBody'), String(ui.part || '').startsWith('dr:') ? 'Siyirmə' : String(ui.part || '').startsWith('fp:') ? 'Forma' : 'Ölçü'); }
// Paneli başlıqlara (h4.ph4) görə tablara bölür; .pinfo və .psk həmişə yuxarıda görünür, .keep — aşağıda
function tabify(el, defLabel, key) {
  key = key || 'ptab';
  if (!el) return;
  const kids = [...el.children], head = [], foot = [], groups = [];
  let cur = null;
  kids.forEach(k => {
    if (k.matches('h4.ph4:not(.nt)')) { cur = { label: k.dataset.tl || k.childNodes[0].textContent.trim(), nodes: [k] }; groups.push(cur); return; }
    if (k.classList.contains('keep')) { foot.push(k); return; }
    if (!cur && (k.classList.contains('pinfo') || k.classList.contains('psk') || k.classList.contains('head'))) { head.push(k); return; }
    if (!cur) { cur = { label: defLabel || 'Ölçü', nodes: [] }; groups.push(cur); }
    cur.nodes.push(k);
  });
  if (groups.length < 2) return;
  // eyni adlı qrupları birləşdir
  const merged = []; groups.forEach(g => { const m = merged.find(x => x.label === g.label); if (m) m.nodes.push(...g.nodes); else merged.push(g); });
  const sel = merged.some(g => g.label === ui[key]) ? ui[key] : merged[0].label;
  el.classList.add('tabbed'); el.dataset.tkey = key; el.innerHTML = '';
  head.forEach(n => el.appendChild(n));
  const nav = document.createElement('nav'); nav.className = 'ptabs'; nav.setAttribute('role', 'tablist');
  nav.innerHTML = merged.map(g => `<button type="button" role="tab" data-act="ptab" data-v="${esc(g.label)}" aria-selected="${g.label === sel}">${esc(g.label)}</button>`).join('');
  el.appendChild(nav);
  merged.forEach(g => { const d = document.createElement('div'); d.className = 'ptab'; d.dataset.ptab = g.label; d.hidden = g.label !== sel; g.nodes.forEach(n => d.appendChild(n)); el.appendChild(d); });
  foot.forEach(n => el.appendChild(n));
}
function renderPartInner() {
  const el = $('#partBody'), info = partInfo();
  if (!el) return;
  if (!info) { closeSheets(); return; }
  const { c, b, p } = info, isDr = ui.part.startsWith('dr:');
  if (p.free) { $('#partTitle').textContent = p.name; el.innerHTML = fpEdHTML(c, b, p); drawFpSketch(p); return; }
  if (p.metal) { $('#partTitle').textContent = p.name; el.innerHTML = `<p><b>${esc(E.metalName(p.metal.prof, p.metal.ws))}</b> · ${fmt(p.metal.len)} mm · ${esc((E.LEG_FIN[p.metal.fin] || {}).name || '')}</p><p class="info">Metal karkasın hissəsidir. Hündürlük, profil, rəng və çərçivə «Konstruksiya → Sokol və ayaqlar» bölməsində dəyişir.</p>`; return; }
  const M = p.matId ? E.matById(S, p.matId) : p.mat === 'facade' ? b.mats.facade : p.mat === 'back' ? b.mats.back : b.mats.body;
  if (isDr) {
    $('#partTitle').textContent = 'Siyirmə ' + (p.dj + 1) + ' · bölmə ' + (p.sec + 1);
    const s = c.sections[p.sec], manual = s.mode === 'manual', it = manual ? partItem() : null, sc = b.secs[p.sec];
    const d = sc.drawers[p.dj], box = b.parts.filter(x => x.dr === p.dr);
    const agg = {};
    box.forEach(x => { const kk = x.name + '|' + fmt(x.L) + ' × ' + fmt(x.Wd); agg[kk] = (agg[kk] || 0) + 1; });
    const Lr = (box.find(x => x.Lr) || {}).Lr || 0;
    const seg = (k, val, items) => `<div class="seg" role="group">${items.map(([v, l]) => `<button type="button" data-set="${k}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${l}</button>`).join('')}</div>`;
    el.innerHTML = `
      <div class="pinfo">Yuvanın hündürlüyü <b class="num">${fmt(Math.round(d.hd * 2) / 2)}</b> mm · ${esc(p.name)} <b class="num">${fmt(p.L)} × ${fmt(p.Wd)}</b></div>

      <div class="line"><span>Hündürlük</span>${manual && it ? mmIn('pi.h', it.h, 60, 800, 'in-pi-h', 'mm', 'Siyirmə hündürlüyü') : sc.fill ? '<span class="info">bölməni bərabər doldurur</span>' : mmIn('ps.dh', s.dh > 0 ? s.dh : S.drawerH, 80, 600, 'in-ps-dh', 'mm', 'Siyirmə hündürlüyü')}</div>
      ${!manual ? `<p class="info">Avto rejimdə bölmədəki siyirmələr eyni hündürlükdə olur. Hər birinə ayrı hündürlük və yer vermək üçün «Bölməni əl ilə et» basın.</p>` : ''}
      <div class="line"><span>Say</span>${manual && it ? stepHTML('pi.count', it.count, 1, 1, 12, 'in-pi-count', 'Siyirmə sayı') : stepHTML('ps.drawers', s.drawers, 1, 0, 12, 'in-ps-drawers', 'Siyirmə sayı')}</div>
      ${manual && it ? `<div class="line"><div class="seg" role="group"><button type="button" data-set="pi.from" data-v="bottom" aria-pressed="${it.from !== 'top'}">Aşağıdan</button><button type="button" data-set="pi.from" data-v="top" aria-pressed="${it.from === 'top'}">Yuxarıdan</button></div>${mmIn('pi.at', it.at, 0, 3500, 'in-pi-at', 'mm', 'Məsafə')}</div>` : ''}
      <div class="fld"><span>Rels</span>${seg('c.slide', c.slide, [['side', 'Yandan (şarikli)'], ['under', 'Altdan (gizli)']])}</div>
      ${!b.isKupe ? `<div class="fld"><span>Ön tərəf</span>${seg('c.drawerType', c.drawerType, [['internal', 'Daxili ön panel'], ['facade', 'Fasad']])}</div>` : ''}
      ${p.name === 'Siyirmə fasadı' ? sizeHTML(p, (c.mods || {})[ui.part] || {}, 'Fasad').replace('data-tl="Ölçü"', 'data-tl="Fasad ölçüsü"') : ''}
      ${handleHTML(p, 'drawer', (c.mods || {})[ui.part] || {}, c)}
      ${extHTML(p, (c.mods || {})[ui.part] || {})}
      <h4 class="ph4" data-tl="Qutu">Qutunun detalları</h4>
      <table><tbody>${Object.keys(agg).map(kk => { const [n, sz] = kk.split('|'); return `<tr><td>${esc(n)}</td><td class="n">${sz}</td><td class="n">${agg[kk]} əd.</td></tr>`; }).join('')}</tbody></table>
      <p class="info">${Lr ? esc(E.slideName((c.slide === 'under' ? 'A' : 'Y') + Lr)) + ' · 1 cüt' : ''}</p>
      <div class="row"><button type="button" class="btn danger" data-act="partDel">${ICO.trash} Siyirməni sil</button>${!manual ? `<button type="button" class="btn" data-act="partManual">Bölməni əl ilə et</button>` : ''}</div>`;
    return;
  }
  if (p.kupe || p.group === 'door') { renderDoor(info); return; }
  $('#partTitle').textContent = p.name;
  const m = (c.mods || {})[ui.part] || {}, ax = E.partAxes(p), sc = b.secs[p.sec];
  const shelf = p.name === 'Rəf' || p.name === 'Antresol rəfi';
  const fullD = p.name === 'Antresol rəfi' ? b.partD : b.shelfD;
  const holes = m.holes || [];
  el.innerHTML = `
    <div class="pinfo"><b class="num">${fmt(p.L)} × ${fmt(p.Wd)} × ${fmt(M.t)}</b> mm · ${esc(M.name)} ${edgeGlyph(p.edges)}</div>
    <div class="psk" id="pSketch"></div>
    ${shelf ? `
      ${p.name === 'Rəf' ? `<div class="line"><span>Hündürlük<br><span class="info">alt panelin üstündən</span></span>${mmIn('ph.y', Math.round((p.box.y - b.innerBot) * 2) / 2, 0, 3500, 'in-ph-y', 'mm', 'Hündürlük')}</div>` : ''}
      ${kombiRef(ui.part) ? `<div class="line kmove"><span>Yerini dəyiş<br><span class="info">kombinin ${kombiRef(ui.part).side === 'b' ? 'altında' : 'üstündə'}</span></span><div class="seg" role="group">${[[-50, '▼ 50'], [-10, '▼ 10'], [10, '▲ 10'], [50, '▲ 50']].map(([d, l]) => `<button type="button" data-act="kShelfMv" data-v="${d}">${l}</button>`).join('')}</div></div>` : ''}
      <div class="line"><span>Dərinlik</span>${mmIn('pm.Wd', p.Wd, 30, 1200, 'in-pm-wd', 'mm', 'Dərinlik')}</div>
      <div class="line"><span>Uzunluq</span>${mmIn('pm.L', p.L, 30, 3000, 'in-pm-l', 'mm', 'Uzunluq')}</div>
      <div class="fld"><span>Qalınlıq</span><div class="seg" role="group" aria-label="Rəfin qalınlığı" style="flex-wrap:wrap">${[16, 18, 22, 25, 28, 32, 36, 38].map(v => `<button type="button" data-act="shelfT" data-v="${v}" aria-pressed="${Math.abs(M.t - v) < 0.01}">${v}${v === 36 ? ' (2×18)' : ''}</button>`).join('')}</div></div>
      ${matPickHTML('pm.matId', m.matId || b.mats.body.id, [['', 'Korpus materialı', !m.matId]], `<select class="inp" id="in-pm-mat" data-k="pm.matId"><option value="">Korpus materialı (${esc(b.mats.body.name)}, ${fmt(b.mats.body.t)} mm)</option>${S.materials.filter(x => x.t >= 10).map(x => `<option value="${esc(x.id)}"${m.matId === x.id ? ' selected' : ''}>${esc(x.name)} · ${fmt(x.t)} mm</option>`).join('')}</select>`)}
      ${p.thick ? `<p class="info" style="margin:0">Rəf ${fmt(p.thick)} mm-dir — qalınlıq yuxarıya doğru artır, rəfin altı yerində qalır.</p>` : ''}
      ${p.shortL ? `<div class="line sub"><span>Qısa rəfin yeri</span><div class="seg" role="group"><button type="button" data-set="pm.align" data-v="left" aria-pressed="${(m.align || 'left') === 'left'}">Sol</button><button type="button" data-set="pm.align" data-v="center" aria-pressed="${m.align === 'center'}">Orta</button><button type="button" data-set="pm.align" data-v="right" aria-pressed="${m.align === 'right'}">Sağ</button></div></div>` : ''}
      <p class="info">Tam ölçü: ${sc ? fmt(sc.w) : fmt(p.L)} × ${fmt(fullD)} mm. Kiçik yazsanız rəf qısalır — məsələn boru və ya rozetka üçün.</p>` : ''}
    ${fitPartHTML({ p, c, b })}${thickHTML(p, m, b)}${edgeEdHTML(p, m, ax)}
    ${extHTML(p, m)}
    <h4 class="ph4" data-tl="Emal">Oval künclər</h4>
    <div class="line"><span>Radius</span>${mmIn('pm.r', m.r || 0, 0, 1000, 'in-pm-r', 'mm', 'Radius')}</div>
    <p class="info" style="margin:0">Hansı künc oval olacaqsa, sxemdə ona toxunun.</p>
    <h4 class="ph4 nt">Deşiklər</h4>
    ${holes.map((h, i) => `<div class="hrow">
      <label class="fld"><span>Diametr</span>${mmIn('pm.holes.' + i + '.d', h.d, 1, 500, 'in-h' + i + 'd', 'mm', 'Diametr')}</label>
      <label class="fld"><span>${ax.uLabel}</span>${mmIn('pm.holes.' + i + '.u', h.u, 0, 3000, 'in-h' + i + 'u', 'mm', ax.uLabel)}</label>
      <label class="fld"><span>${ax.vLabel}</span>${mmIn('pm.holes.' + i + '.v', h.v, 0, 3000, 'in-h' + i + 'v', 'mm', ax.vLabel)}</label>
      <button type="button" class="iconbtn" data-act="pmHoleDel" data-i="${i}" aria-label="Deşiyi sil">${ICO.trash}</button></div>`).join('')}
    <button type="button" class="btn" data-act="pmHoleAdd">${ICO.plus} Deşik əlavə et</button>
    <label class="fld"><span>Usta üçün qeyd</span><input class="inp" id="in-pm-note" data-k="pm.note" value="${esc(m.note || '')}" placeholder="məs. kənarı frezlə"></label>
    <div class="row"><button type="button" class="btn" data-act="pmReset">Dəyişiklikləri sıfırla</button>${p.name === 'Rəf' ? `<button type="button" class="btn danger" data-act="partDel">${ICO.trash} Rəfi sil</button>` : ''}${p.xp ? `<button type="button" class="btn danger" data-act="xpDel">${ICO.trash} Paneli sil</button>` : ''}</div>`;
  drawSketch();
}
// detalın materialı: rəng kartı (kataloq + axtarış) + son seçilənlər + tez düymələr (korpus / fasad / arxa); tam siyahı açılan bölmədə
function matPickHTML(k, curId, quick, selHTML) {
  return `<div class="fld"><span>Material (rəng)</span>${decPick('kSet', curId, k)}
    ${quick.length ? `<div class="seg mpq" role="group" style="flex-wrap:wrap">${quick.map(([v, l, on]) => `<button type="button" data-act="kSet" data-k="${k}" data-v="${esc(v)}" aria-pressed="${!!on}">${l}</button>`).join('')}</div>` : ''}
    <details class="mpall"><summary>Bütün materiallar (siyahı, qalınlıq)</summary>${selHTML}</details></div>`;
}
function matOpts(sel, def) { return `<option value=""${!sel ? ' selected' : ''}>Şkafın fasadı (${esc(def.name)})</option>` + S.materials.map(mm => `<option value="${esc(mm.id)}"${mm.id === sel ? ' selected' : ''}>${esc(mm.name)} · ${fmt(mm.t)} mm</option>`).join(''); }
function sizeHTML(p, m, what) {
  const auto = p.auto || { w: p.box.sx, h: p.box.sy };
  return `<h4 class="ph4" data-tl="Ölçü">${what} ölçüsü${p.sizeMod ? ' <span class="info" style="font-weight:400">· əl ilə</span>' : ''}</h4>
    <div class="grid2"><label class="fld"><span>En</span>${mmIn('pm.fw', p.box.sx, 30, 3000, 'in-pm-fw', 'mm', what + ' eni')}</label><label class="fld"><span>Hündürlük</span>${mmIn('pm.fh', p.box.sy, 30, 3000, 'in-pm-fh', 'mm', what + ' hündürlüyü')}</label></div>
    <p class="info" style="margin:0">Avtomatik: ${fmt(auto.w)} × ${fmt(auto.h)} mm. ${what === 'Qapı' ? 'Dəyişəndə petlə tərəfi və alt kənar yerində qalır.' : 'Dəyişəndə alt kənar yerində qalır, en ortadan dəyişir.'} Qonşu fasada dəysə xəbərdarlıq çıxacaq.</p>
    ${p.sizeMod ? '<div class="row"><button type="button" class="btn ghost" data-act="sizeAuto">Avtomatik ölçüyə qaytar</button></div>' : ''}`;
}
// qapıya güzgü (çöldə / içəridə) və ya pəncərə (şüşə / güzgü) — qapı redaktoru və sərbəst panel qapıları üçün ortaq
// raw — saxlanmış sahələr (mods / panel), pp — qurulmuş detal (ölçülər), B(f, v, label, on, int) — düymə, pre — öz ölçü sahəsinin açarı ('pm' | 'fp')
// moydadır / trümo: bütün qapılara birdən güzgü və ya pəncərə (generatorun öz seçimi)
function genGlazeHTML(c) {
  const g = c.gen, b = E.build(c, S), pp = b.parts.find(p => p.mirror || p.wins);
  if (!(c.panels || []).some(p => p.hw === 'door' && !p.dst)) return '';
  const B = (f, v, l, on, int) => `<button type="button" data-set="c.gen.${f}" data-v="${v}"${int ? ' data-vt="int"' : ''} aria-pressed="${on}">${l}</button>`;
  return `<div class="tvmp genglaze"><b>Qapılara güzgü / şüşə</b>${glazeHTML(g, pp, B, 'c.gen').replace(/^<h4[^>]*>.*?<\/h4>/, '')}</div>`;
}
function glazeHTML(raw, pp, B, pre) {
  const G = E.glazeOf(raw), gz = raw.gz || '';
  const sg = (f, items, cur, int) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => B(f, v, l, String(cur) === String(v), int)).join('')}</div>`;
  let h = `<h4 class="ph4" data-tl="Güzgü/şüşə">Güzgü / şüşə</h4><div class="fld"><span>Qapıya əlavə</span>${sg('gz', E.GZ_TYPES, gz)}</div>`;
  if (!G) return h + `<p class="info" style="margin:0">Güzgünü qapının çölünə və ya içinə yapışdırmaq, ya da qapıda pəncərə açıb şüşə / güzgü yerləşdirmək olar.</p>`;
  if (G.t === 'mir') {
    h += `<div class="fld"><span>Güzgü harada</span>${sg('gzs', E.GZ_SIDE, G.side)}</div>
      <div class="fld"><span>Kənardan boşluq</span>${sg('gzm', G.side === 'in' ? [[E.GZ_IN_MIN, E.GZ_IN_MIN + ' (standart)'], [80, '80'], [100, '100'], [150, '150']] : [[0, 'Tam üz (standart)'], [30, '30'], [50, '50'], [100, '100']], G.m, true)}</div>
      <div class="line sub"><span>və ya öz ölçünüz</span>${mmIn(pre + '.gzm', G.m, 0, 400, 'in-' + pre + '-gzm', 'mm', 'Güzgünün kənardan boşluğu')}</div>
      <div class="fld"><span>Güzgünün tonu</span>${sg('gzt', Object.entries(E.KUPE_MT), G.mt)}</div>`;
    if (pp && pp.mirror) h += `<p class="info" style="margin:0">Güzgü <b class="num">${fmt(pp.mirror.w)} × ${fmt(pp.mirror.h)}</b> mm, qapının ${G.side === 'in' ? 'iç' : 'çöl'} üzünə silikonla yapışdırılır${G.side === 'in' ? ' (petlə kasalarından boşluq qalır)' : ''}. Qapı LDSP kəsim siyahısında qalır, güzgü — «Şüşə və güzgü sifarişi»ndə.</p>`;
  } else {
    h += `<div class="fld"><span>Çərçivənin eni</span>${sg('gzf', [[50, '50'], [E.GZ_WIN_F, E.GZ_WIN_F + ' (standart)'], [100, '100'], [150, '150']], G.f, true)}</div>
      <div class="line sub"><span>və ya öz ölçünüz</span>${mmIn(pre + '.gzf', G.f, 30, 400, 'in-' + pre + '-gzf', 'mm', 'Pəncərə çərçivəsinin eni')}</div>
      <div class="fld"><span>Pəncərə sayı</span>${sg('gzn', [[1, 'Bir (standart)'], [2, 'İki (üst-üstə)']], G.n, true)}</div>
      <div class="fld"><span>Pəncərəyə nə qoyulur</span>${sg('gzg', E.GLASS_TYPES, G.gl)}</div>`;
    if (pp && pp.wins) h += `<p class="info" style="margin:0">Pəncərə ${pp.wins.map(q => `<b class="num">${fmt(q.w)} × ${fmt(q.h)}</b>`).join(' və ')} mm frezlənir (daxili kənar kromkalanır); arxadan ${G.gl === 'mirror' ? 'güzgü' : 'şüşə'} ${fmt(pp.wins[0].gw)} × ${fmt(pp.wins[0].gh)} mm tutqaclarla bərkidilir.</p>`;
  }
  return h;
}
function renderDoor(info) {
  const { c, b, p } = info, el = $('#partBody'), m = (c.mods || {})[ui.part] || {};
  const seg = (k, val, items) => `<div class="seg" role="group">${items.map(([v, l]) => `<button type="button" data-set="${k}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${l}</button>`).join('')}</div>`;
  if (p.kupe) {
    $('#partTitle').textContent = p.name;
    const ins = m.ins || 'one', two = ins !== 'one';
    const fillSide = (sfx, lbl, fill, mtv, glv, mid) => {
      const mt = mid ? E.matById(S, mid) || b.mats.facade : b.mats.facade;
      let h = `<div class="fld"><span>${lbl}</span>${seg('pm.fill' + sfx, fill, Object.entries(E.KUPE_FILL))}</div>`;
      if (fill === 'ldsp') h += matPickHTML('pm.matId' + sfx, mid || b.mats.facade.id, [['', 'Şkafın fasadı', !mid]], `<select class="inp" id="in-pm-mat${sfx}" data-k="pm.matId${sfx}">${matOpts(mid, b.mats.facade)}</select>`) + (!sfx && mt.grain ? `<div class="fld"><span>Tekstura istiqaməti</span>${seg('pm.grain', m.grain || 'v', [['v', 'Şaquli ↕'], ['h', 'Üfüqi ↔']])}</div>` : '');
      else if (fill === 'mirror') h += `<div class="fld"><span>Güzgünün tonu</span>${seg('pm.mt' + sfx, mtv || '', Object.entries(E.KUPE_MT))}</div>`;
      else h += `<div class="fld"><span>Şüşənin növü</span><div class="seg" role="group" style="flex-wrap:wrap">${E.GLASS_TYPES.filter(g => g[0] !== 'mirror').map(([v, l]) => `<button type="button" data-set="pm.glass${sfx}" data-v="${v}" aria-pressed="${(glv || 'clear') === v}">${l}</button>`).join('')}</div></div>`;
      return h;
    };
    const kpc = c.kpc || '';
    el.innerHTML = `<div class="pinfo">Qapı ölçüsü <b class="num">${fmt(p.w)} × ${fmt(p.h)}</b> mm · profil sistemi üçün</div>
      <h4 class="ph4" data-tl="Görünüş">Görünüş</h4>
      <div class="fld"><span>Qapının bölgüsü</span><div class="seg" role="group" style="flex-wrap:wrap">${Object.entries(E.KUPE_INS).map(([v, q]) => `<button type="button" data-set="pm.ins" data-v="${v}" aria-pressed="${ins === v}">${q[0]}</button>`).join('')}</div></div>
      ${fillSide('', two ? 'Əsas hissələr (A)' : 'Doldurma', m.fill || 'ldsp', m.mt, m.glass, m.matId)}
      ${two ? fillSide('2', 'İkinci hissələr (B)', m.fill2 || 'mirror', m.mt2, m.glass2, m.matId2) : ''}
      <p class="info">Doldurma ölçüsü təxminən ${fmt(p.w - S.aluDeduct)} × ${fmt(p.h - S.aluDeduct)} mm${two ? ' (hissələrə bölünür, aralarında impost)' : ''} — dəqiq ölçünü profil sisteminə görə yoxlayın.</p>
      <h4 class="ph4" data-tl="Profil">Profil (bütün kupe qapıları)</h4>
      <div class="fld"><span>Profilin rəngi</span><div class="fins" role="group"><button type="button" class="fin" data-set="c.kpc" data-v="" aria-pressed="${!kpc}"><i style="background:#ccc"></i>Adi</button>${E.PROF_COLORS.map(([v, n, c0]) => `<button type="button" class="fin" data-set="c.kpc" data-v="${v}" aria-pressed="${kpc === v}"><i style="background:${c0}"></i>${n}</button>`).join('')}</div></div>
      ${kpc ? `<div class="fld"><span>Profilin eni</span><div class="seg" role="group"><button type="button" data-set="c.kpw" data-v="20" data-vt="int" aria-pressed="${(c.kpw || 20) === 20}">Nazik 20 mm</button><button type="button" data-set="c.kpw" data-v="45" data-vt="int" aria-pressed="${c.kpw === 45}">Enli 45 mm</button></div></div>` : ''}
      <div class="row keep"><button type="button" class="btn" data-act="doorApplyAll">Bütün kupe qapılarına tətbiq et</button></div>`;
    return;
  }
  $('#partTitle').textContent = p.name + ' · bölmə ' + (p.sec + 1);
  const style = m.style || 'flat', mt = m.matId ? E.matById(S, m.matId) : b.mats.facade, h = p.hinges;
  const glassy = style === 'glass' || style === 'alu';
  const ax = E.partAxes(p);
  el.innerHTML = `
    <div class="pinfo"><b class="num">${fmt(p.box.sx)} × ${fmt(p.box.sy)}</b> mm · ${glassy ? (style === 'glass' ? 'şüşə qapı' : 'alüminium profil + şüşə') : esc(mt.name)} · petlə ${h.side === 'L' ? 'solda' : 'sağda'}</div>
    <div class="psk" id="pSketch"></div>
    ${sizeHTML(p, m, 'Qapı')}
    ${extHTML(p, m)}
    <h4 class="ph4" data-tl="Görünüş">Görünüş</h4>
    <div class="fld"><span>Qapının növü</span>${seg('pm.style', style, [['flat', 'Düz'], ['cnc', 'Xonça (CNC frez)'], ['glass', 'Şüşə'], ['alu', 'Profil + şüşə']])}</div>
    ${!glassy ? `${matPickHTML('pm.matId', m.matId || b.mats.facade.id, [['', 'Şkafın fasadı', !m.matId]], `<select class="inp" id="in-pm-mat" data-k="pm.matId">${matOpts(m.matId, b.mats.facade)}</select>`)}
      ${mt.grain ? `<div class="fld"><span>Tekstura istiqaməti</span>${seg('pm.grain', m.grain || 'v', [['v', 'Şaquli ↕'], ['h', 'Üfüqi ↔']])}</div>` : '<p class="info" style="margin:0">Teksturalı material (məs. Sonoma palıd) seçsəniz istiqamət də seçiləcək.</p>'}` : ''}
    ${style === 'cnc' ? cncHTML(p, m, mt) : ''}
    ${!glassy ? facColHTML(m, mt) : ''}
    ${!glassy ? glazeHTML(m, p, (f, v, l, on, int) => `<button type="button" data-set="pm.${f}" data-v="${v}"${int ? ' data-vt="int"' : ''} aria-pressed="${on}">${l}</button>`, 'pm') : ''}
    ${style === 'alu' ? `<div class="fld"><span>Profilin rəngi</span><div class="fins" role="group">${E.PROF_COLORS.map(([v, n, c0]) => `<button type="button" class="fin" data-set="pm.prof.c" data-v="${v}" aria-pressed="${(m.prof || {}).c === v || (!m.prof && v === 'silver')}"><i style="background:${c0}"></i>${n}</button>`).join('')}</div></div>
      <div class="fld"><span>Profilin eni</span>${seg('pm.prof.w', (m.prof || {}).w === 45 ? 45 : 20, E.PROF_W)}</div>` : ''}
    ${glassy ? `<div class="fld"><span>Şüşə</span>${seg('pm.glass', m.glass || (style === 'glass' ? 'clear' : 'frosted'), E.GLASS_TYPES)}</div>
      ${m.glass === 'lacobel' ? `<label class="line"><span>Lakobelin rəngi</span><input type="color" class="inp" style="width:72px;padding:2px" id="in-pm-gcol" data-k="pm.gcol" value="${esc(m.gcol || '#f4f4f0')}"></label>` : ''}
      <p class="info" style="margin:0">${style === 'glass' ? 'Şüşə ölçüsü: ' + fmt(p.box.sx) + ' × ' + fmt(p.box.sy) + ' mm, 4–6 mm bərkidilmiş; şüşə qapı petləsi.' : 'Profil: ' + dec(2 * (p.box.sx + p.box.sy) / 1000, 2) + ' m · şüşə ' + fmt(p.box.sx - S.aluDeduct) + ' × ' + fmt(p.box.sy - S.aluDeduct) + ' mm (sistemə görə yoxlayın).'} LDSP kəsim siyahısına düşmür — «Şüşə və profil sifarişi»ndədir.</p>` : ''}
    <div class="row"><button type="button" class="btn" data-act="doorApplyAll">Növ və materialı bütün qapılara tətbiq et</button></div>
    ${/^door:[^:]+:(\d+|a):/.test(ui.part) && b.antY !== null && c.doors.type === 'hinged' ? `<div class="row keep"><button type="button" class="btn ghost" data-act="doorRowDel">${p.name === 'Antresol qapısı' ? 'Antresol qapısını sil (əsas qalsın)' : 'Əsas qapını sil (antresol qalsın)'}</button></div>` : ''}
    ${handleHTML(p, 'door', m, info.c)}
    <h4 class="ph4">Petlələr</h4>
    <div class="fld"><span>Açılış (petlə tərəfi)</span>${seg('pm.hside', h.side, [['L', '◧ Solda petlə'], ['R', 'Sağda petlə ◨']])}</div>
    <div class="line"><span>Say</span>${stepHTML('pm.hingeN', h.n, 1, 2, 7, 'in-pm-hn', 'Petlə sayı')}</div>
    ${h.pos.map((v, i) => `<div class="line sub"><span>Petlə ${i + 1} — aşağıdan</span>${mmIn('hp.' + i, v, 40, 3000, 'in-hp-' + i, 'mm', 'Petlə ' + (i + 1))}</div>`).join('')}
    <p class="info" style="margin:0">Kasa Ø35, ${h.side === 'L' ? 'sol' : 'sağ'} kənardan ${fmt(h.edge)} mm (mərkəz). ${h.custom ? '<button type="button" class="btn ghost" data-act="hingeReset" style="min-height:32px;padding:0 8px">Standart yerlər</button>' : 'Standart: altdan və üstdən ' + fmt(S.hingeOffset) + ' mm, qalanı bərabər.'}</p>
    ${lockHTML(p, m)}
    ${!glassy ? genericOps(m, ax) : ''}`;
  drawSketch();
}
const HICO = {
  bar: '<rect x="4" y="10" width="28" height="4" rx="2"/><rect x="9" y="12" width="2" height="6"/><rect x="25" y="12" width="2" height="6"/>',
  bow: '<path d="M8 17 C8 6 28 6 28 17" fill="none" stroke="currentColor" stroke-width="3"/>',
  flat: '<rect x="4" y="9" width="28" height="6" rx="1"/>',
  square: '<rect x="5" y="10" width="26" height="4"/><rect x="9" y="14" width="3" height="4"/><rect x="24" y="14" width="3" height="4"/>',
  knob: '<circle cx="18" cy="12" r="6"/>', knobSq: '<rect x="12" y="6" width="12" height="12" rx="1"/>',
  shell: '<path d="M7 9 H29 V12 C29 18 7 18 7 12 Z"/>', leather: '<path d="M10 8 C10 20 26 20 26 8" fill="none" stroke="currentColor" stroke-width="4"/>',
  edge: '<rect x="4" y="14" width="28" height="4" opacity=".35"/><rect x="10" y="9" width="16" height="5"/>',
  inset: '<rect x="6" y="8" width="24" height="8" rx="4" fill="none" stroke="currentColor" stroke-width="2"/>',
  gola: '<rect x="2" y="7" width="32" height="4"/><rect x="2" y="13" width="32" height="5" opacity=".35"/>',
  push: '<circle cx="18" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="12" r="2"/>',
  none: '<path d="M8 6 L28 18 M28 6 L8 18" stroke="currentColor" stroke-width="2.4"/>',
};
function curHandle(m, c) { return E.normHandle(m.handle || c.handle, c.handle); }
function handleHTML(p, kind, m, c) {
  const hd = curHandle(m, c), M = hd.none ? null : E.HANDLE_BY[hd.id], T = M ? M.t : 'none';
  const types = E.HANDLE_TYPES.map(x => [x.t, x.name]).concat([['none', 'Yoxdur']]);
  const pl = p.handle && !p.handle.off ? p.handle : null;
  const seg = (k, val, items) => `<div class="seg" role="group">${items.map(([v, l]) => `<button type="button" data-set="${k}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${l}</button>`).join('')}</div>`;
  let h = `<h4 class="ph4" data-tl="Tutacaq">Tutacaq (dəstək)${m.handle ? ' <span class="info" style="font-weight:400">· bu fasad üçün</span>' : ''}</h4>
    <div class="pats" role="group" aria-label="Tutacağın forması">${types.map(([t, n]) => `<button type="button" class="pat hpat" data-act="hType" data-v="${t}" aria-pressed="${T === t}"><svg width="36" height="24" viewBox="0 0 36 24" fill="currentColor" aria-hidden="true">${HICO[t]}</svg><span>${esc(n)}</span></button>`).join('')}</div>`;
  if (M) {
    const models = E.HANDLES.filter(x => x.t === M.t);
    if (models.length > 1) h += `<label class="fld"><span>Ölçü${M.one ? ' (diametr)' : M.edge ? ' (uzunluq)' : ' (deşiklər arası)'}</span><select class="inp" id="in-h-id" data-k="pm.handle.id">${models.map(x => `<option value="${x.id}"${x.id === hd.id ? ' selected' : ''}>${x.one ? 'Ø' + x.size : fmt(x.size)} mm${x.cc && x.len !== x.cc ? ' · ümumi ' + fmt(x.len) : ''} · ${dec(E.handlePrice(S, x.id, hd.fin), 2)} ₼</option>`).join('')}</select></label>`;
    if (!M.none) h += `<div class="fld"><span>Rəng</span><div class="fins" role="group">${E.FINISHES.map(f => `<button type="button" class="fin" data-set="pm.handle.fin" data-v="${f.id}" aria-pressed="${hd.fin === f.id}"><i style="background:${f.id === 'custom' ? esc(hd.col) : f.color}"></i>${esc(f.name)}</button>`).join('')}</div></div>
      ${hd.fin === 'custom' ? `<label class="line"><span>Öz rəngini seçin</span><input type="color" class="inp" style="width:72px;padding:2px" id="in-h-col" data-k="pm.handle.col" value="${esc(hd.col)}"></label>` : ''}`;
    if (!M.one && !M.edge && !M.none) h += `<div class="fld"><span>İstiqamət</span>${seg('pm.handle.orient', hd.orient, [['auto', 'Avto'], ['v', 'Şaquli ↕'], ['h', 'Üfüqi ↔']])}</div>`;
    if (M.edge) h += `<div class="fld"><span>Yeri</span>${seg('pm.handle.pos', hd.pos === 'bottom' ? 'bottom' : 'top', [['top', 'Üst kənar'], ['bottom', 'Alt kənar']])}</div>`;
    else if (!M.none) {
      h += `<div class="fld"><span>Hündürlük</span>${seg('pm.handle.pos', hd.pos, [['auto', 'Standart'], ['top', 'Yuxarı'], ['center', 'Orta'], ['bottom', 'Aşağı'], ['mm', 'Ölçü ilə']])}</div>`;
      if (hd.pos === 'mm') h += `<div class="line sub"><span>Mərkəzi fasadın altından</span>${mmIn('pm.handle.y', hd.y || Math.round(pl ? pl.v : p.box.sy / 2), 0, 3000, 'in-h-y', 'mm', 'Tutacağın hündürlüyü')}</div>`;
      if (kind === 'door') h += `<div class="line sub"><span>Açılan kənardan</span>${mmIn('pm.handle.edge', hd.edge, 10, 400, 'in-h-edge', 'mm', 'Açılan kənardan')}</div>`;
    }
    const txt = p.ops && p.ops.handle ? E.opsText({ handle: p.ops.handle }) : '';
    h += `<p class="info" style="margin:0">${txt ? esc(txt.charAt(0).toUpperCase() + txt.slice(1)) + '. ' : ''}${hd.pos === 'auto' && !M.edge && !M.none ? (kind === 'drawer' ? 'Standart: siyirmənin ortasında, hündür siyirmədə üstdən 50 mm.' : p.lift ? 'Standart: yuxarı açılan qapıda aşağıda, ortada (üfüqi).' : 'Standart: alt şkafda yuxarıda, üst şkafda aşağıda, hündür qapıda döşəmədən ~1000 mm.') : ''}${pl && pl.fits === false ? ' <b class="warn">Fasaddan uzundur!</b>' : ''}</p>`;
  }
  h += `<div class="row"><button type="button" class="btn" data-act="hApplyAll">Şkafın bütün qapı və siyirmələrinə</button>${m.handle ? '<button type="button" class="btn ghost" data-act="hReset">Şkafın tutacağına qaytar</button>' : ''}</div>`;
  return h;
}
// kiçik nümunə şəkli: sıx daraq qara ləkə kimi görünməsin — ən çox ~6 reyka
const thumbStep = (id, s, w) => /^reed/.test(id) ? Math.max(s, w / 6) : s;
function cncSvg(c, w, h, bw, bh) {
  const k = Math.min((bw - 4) / w, (bh - 4) / h), ox = (bw - w * k) / 2, oy = (bh - h * k) / 2;
  const d = E.cncPaths(c, w, h).map(pp => 'M' + pp.pts.map(([u, v]) => f1(ox + u * k) + ',' + f1(oy + (h - v) * k)).join('L') + (pp.closed ? 'Z' : '')).join('');
  return `<svg width="${bw}" height="${bh}" viewBox="0 0 ${bw} ${bh}" aria-hidden="true"><rect x="${f1(ox)}" y="${f1(oy)}" width="${f1(w * k)}" height="${f1(h * k)}" rx="1" fill="var(--board)" stroke="var(--ink)" stroke-width="1"/><path d="${d}" fill="none" stroke="var(--ink)" stroke-width="1"/></svg>`;
}
// fasadın rəngi (boyalı MDF / akril): RAL palitrası və öz rəngi; material dəyişmir — sexə rəng adı gedir
function facColHTML(m, mt) {
  return `<div class="fld"><span>Rəng${m.col ? ' <span class="info">· ' + esc(m.colName || m.col) + '</span>' : ' <span class="info">· materialın öz rəngi</span>'}</span><div class="fins cols" role="group" aria-label="Fasadın rəngi">
    <button type="button" class="fin" data-act="doorCol" data-v="" aria-pressed="${!m.col}"><i style="background:${esc(mt.color || '#ddd')}"></i>Material</button>
    ${E.FAC_COLORS.map(([c0, n]) => `<button type="button" class="fin" data-act="doorCol" data-v="${c0}" aria-pressed="${m.col === c0}" title="${esc(n)}"><i style="background:${c0}"></i>${esc(n.replace(/ \(.*\)/, ''))}</button>`).join('')}</div></div>
    <label class="line sub"><span>Öz rəngi</span><input type="color" class="inp" style="width:72px;padding:2px" id="in-pm-col" data-k="pm.col" value="${esc(m.col || mt.color || '#ffffff')}"></label>`;
}
// zamok: növ və hündürlük (0 — avtomatik, tutacaqdan aralı)
function lockHTML(p, m) {
  const L = m.lock || {}, cur = p.lock;
  return `<h4 class="ph4" data-tl="Zamok">Zamok (kilid)</h4>
    <div class="fld"><span>Növü</span><div class="seg wrap" role="group">${[['', 'Yoxdur']].concat(E.LOCK_TYPES.map(l => [l[0], l[1]])).map(([v, n]) => `<button type="button" data-set="pm.lock.t" data-v="${v}" aria-pressed="${(L.t || '') === v}">${esc(n)}</button>`).join('')}</div></div>
    ${cur ? `<div class="line sub"><span>Altdan hündürlük<br><span class="info">0 — avtomatik (indi ${fmt(cur.v)} mm)</span></span>${mmIn('pm.lock.y', L.y || 0, 0, 3000, 'in-pm-ly', 'mm', 'Zamokun hündürlüyü')}</div>
      <p class="info" style="margin:0">Sərbəst kənarda, kənardan 22 mm${cur.d ? ' — deşik Ø' + cur.d + ' (kəsim siyahısına yazılır)' : ''}. Qiymət Ayarlar → Furnituradadır.</p>` : ''}`;
}
function cncHTML(p, m, mt) {
  const c = m.cnc || {}, cur = (p.ops && p.ops.cnc) || { p: c.p || 'classic', f: c.f || S.frameW, s: c.s || S.cncStep };
  const w = p.box.sx, h = p.box.sy, lines = E.CNC_LINES.includes(cur.p);
  const groups = [...new Set(E.CNC.map(x => x.g))];
  const ldsp = !/mdf/i.test(mt.id + ' ' + mt.name), mdf = { name: 'MDF membran' };
  return `<h4 class="ph4 nt">CNC naxışı</h4>
    ${groups.map(g => `<div class="pgrp"><span class="info">${g}</span><div class="pats">${E.CNC.filter(x => x.g === g).map(x => `<button type="button" class="pat" data-set="pm.cnc.p" data-v="${x.id}" aria-pressed="${cur.p === x.id}" aria-label="${esc(x.name)}">${cncSvg({ p: x.id, f: Math.min(cur.f || 60, Math.min(w, h) / 5), s: thumbStep(x.id, x.id === cur.p ? cur.s : E.cncStepOf(x.id, 0, S), w) }, w, h, 54, 72)}<span>${esc(x.name)}</span></button>`).join('')}</div></div>`).join('')}
    <div class="fld"><span>Qızılı patina (yivlərə)</span>${`<div class="seg" role="group"><button type="button" data-set="pm.cnc.gold" data-v="" aria-pressed="${!c.gold}">Yoxdur</button><button type="button" data-set="pm.cnc.gold" data-v="1" aria-pressed="${!!c.gold}">Qızılı</button></div>`}</div>
    <div class="line"><span>${lines ? 'Kənardan boşluq' : 'Kənardan məsafə'}</span>${mmIn('pm.cnc.f', lines ? (c.f || 0) : cur.f, 0, 300, 'in-pm-cf', 'mm', 'Kənardan məsafə')}</div>
    ${E.CNC_STEP.includes(cur.p) ? `<div class="line"><span>${/^reed/.test(cur.p) ? 'Reykanın eni (addım)' : 'Xətlər arası addım'}</span>${mmIn('pm.cnc.s', cur.s, /^reed/.test(cur.p) ? 18 : 30, 500, 'in-pm-cs', 'mm', 'Addım')}</div>${lines ? '<p class="info" style="margin:0">0 mm — xətlər qapının bir kənarından o biri kənarına qədər gedir.</p>' : ''}` : ''}
    ${ldsp ? `<p class="info" style="margin:0">CNC frez adətən MDF fasadda edilir.${mdf ? ` <button type="button" class="btn ghost" data-act="cncMdf" style="min-height:32px;padding:0 8px">${esc(mdf.name)} seç</button>` : ''}</p>` : ''}`;
}
/* ---------- PVC kromka: detalın hər tərəfi üçün seçim ---------- */
const EOPP = { 'ön': 'arxa', 'arxa': 'ön', 'sol': 'sağ', 'sağ': 'sol', 'üst': 'alt', 'alt': 'üst' };
const ethL = v => v ? String(v).replace('.', ',') : 'Yox';
function edgeEdHTML(p, m, ax) {
  if (!p || p.kupe || p.noCut || p.style === 'glass' || p.style === 'alu') return '';
  const e = p.edges || [0, 0, 0, 0], own = Array.isArray(m.edges);
  const names = ['Uzun tərəf · ' + ax.v0, 'Uzun tərəf · ' + (EOPP[ax.v0] || 'arxa'), 'Qısa tərəf · ' + ax.u0, 'Qısa tərəf · ' + (EOPP[ax.u0] || 'o biri')];
  const lens = [p.L, p.L, p.Wd, p.Wd];
  const opts = [0].concat(E.EDGE_TH);
  const meter = e.reduce((a, v, i) => a + (v ? (lens[i] + S.edge.extra) * (1 + S.edge.waste / 100) : 0), 0) / 1000;
  const cost = e.reduce((a, v, i) => a + (v ? (lens[i] + S.edge.extra) * (1 + S.edge.waste / 100) / 1000 * E.edgePrice(S, v) : 0), 0);
  const subM = S.edge.sub, sub = v => subM === 'all' ? v : subM === 'thick' && v >= 1 ? v : 0;
  const cL = Math.round((p.L - sub(e[2]) - sub(e[3])) * 2) / 2, cW = Math.round((p.Wd - sub(e[0]) - sub(e[1])) * 2) / 2;
  return `<h4 class="ph4" data-tl="Kromka">PVC kromka${own ? ' <span class="info" style="font-weight:400">· bu detal üçün</span>' : ''}</h4>
    ${names.map((nm, i) => `<div class="fld"><span>${esc(nm)} <span class="info">${fmt(lens[i])} mm</span></span><div class="seg" role="group" aria-label="${esc(nm)}">${opts.map(v => `<button type="button" data-act="pEdge" data-i="${i}" data-v="${v}" aria-pressed="${+e[i] === v}">${ethL(v)}</button>`).join('')}</div></div>`).join('')}
    <div class="row"><button type="button" class="btn ghost" data-act="pEdgeAll" data-v="2">Hamısı 2 mm</button><button type="button" class="btn ghost" data-act="pEdgeAll" data-v="1">Hamısı 1 mm</button><button type="button" class="btn ghost" data-act="pEdgeAll" data-v="0.4">Hamısı 0,4</button>${own ? '<button type="button" class="btn ghost" data-act="pEdgeReset">Standarta qaytar</button>' : ''}</div>
    <p class="info" style="margin:0">Sərfiyyat: <b>${dec(meter, 2)} m</b> · ${dec(cost, 2)} ₼ (hər kənara ${fmt(S.edge.extra)} mm ehtiyat${S.edge.waste ? ', +' + fmt(S.edge.waste) + '% itki' : ''}). Kəsim ölçüsü: <b>${fmt(cL)} × ${fmt(cW)}</b> mm${subM === 'none' ? ' (kromka çıxılmır)' : subM === 'thick' ? ' (1 mm və qalın kromka çıxılır)' : ' (bütün kromka çıxılır)'}.</p>`;
}
function genericOps(m, ax) {
  const holes = m.holes || [];
  const pi0 = partInfo();
  return `${pi0 ? fitPartHTML(pi0) + edgeEdHTML(pi0.p, m, ax) : ''}<h4 class="ph4" data-tl="Emal">Oval künclər</h4>
    <div class="line"><span>Radius</span>${mmIn('pm.r', m.r || 0, 0, 1000, 'in-pm-r', 'mm', 'Radius')}</div>
    <p class="info" style="margin:0">Hansı künc oval olacaqsa, sxemdə ona toxunun.</p>
    <h4 class="ph4 nt">Deşiklər</h4>
    ${holes.map((h, i) => `<div class="hrow">
      <label class="fld"><span>Diametr</span>${mmIn('pm.holes.' + i + '.d', h.d, 1, 500, 'in-h' + i + 'd', 'mm', 'Diametr')}</label>
      <label class="fld"><span>${ax.uLabel}</span>${mmIn('pm.holes.' + i + '.u', h.u, 0, 3000, 'in-h' + i + 'u', 'mm', ax.uLabel)}</label>
      <label class="fld"><span>${ax.vLabel}</span>${mmIn('pm.holes.' + i + '.v', h.v, 0, 3000, 'in-h' + i + 'v', 'mm', ax.vLabel)}</label>
      <button type="button" class="iconbtn" data-act="pmHoleDel" data-i="${i}" aria-label="Deşiyi sil">${ICO.trash}</button></div>`).join('')}
    <button type="button" class="btn" data-act="pmHoleAdd">${ICO.plus} Deşik əlavə et</button>
    <label class="fld"><span>Usta üçün qeyd</span><input class="inp" id="in-pm-note" data-k="pm.note" value="${esc(m.note || '')}" placeholder="məs. tutacaq üçün deşik"></label>
    <div class="row"><button type="button" class="btn" data-act="pmReset">Dəyişiklikləri sıfırla</button></div>`;
}
function drawSketch() {
  const el = $('#pSketch'), info = partInfo();
  if (!el || !info) return;
  const { p, c } = info, ax = E.partAxes(p), o = p.ops || {}, m = (c.mods || {})[ui.part] || {};
  const Wb = el.clientWidth || 340, L = p.L, Wd = p.Wd;
  const pad = { l: 44, r: 30, t: 46, b: 34 };
  const k = Math.min((Wb - pad.l - pad.r) / L, 200 / Wd);
  const Hb = Wd * k + pad.t + pad.b;
  const x0 = pad.l + ((Wb - pad.l - pad.r) - L * k) / 2, y0 = pad.t;
  const X = u => x0 + u * k, Y = v => y0 + v * k;
  const cs = o.corners || [], notched = (o.notches || []).map(n => n.c);
  const a = 0, bq = 0, cq = 0, d = 0;
  const path = E.partOutline(L, Wd, o).map(c => {
    if (c[0] === 'M' || c[0] === 'L') return c[0] + f1(X(c[1])) + ',' + f1(Y(c[2]));
    const ex = c[1] + c[3] * Math.cos(c[5]), ey = c[2] + c[3] * Math.sin(c[5]);
    return 'A' + f1(c[3] * k) + ',' + f1(c[3] * k) + ' 0 0 1 ' + f1(X(ex)) + ',' + f1(Y(ey));
  }).join(' ') + ' Z';
  const ew = v => v >= 1 ? 4 : v > 0 ? 2 : 0;
  const eL = [[X(0) + a, Y(0) - 4, X(L) - bq, Y(0) - 4, p.edges[0]], [X(0) + cq, Y(Wd) + 4, X(L) - d, Y(Wd) + 4, p.edges[1]], [X(0) - 4, Y(0) + a, X(0) - 4, Y(Wd) - cq, p.edges[2]], [X(L) + 4, Y(0) + bq, X(L) + 4, Y(Wd) - d, p.edges[3]]]
    .filter(e => e[4]).map(e => `<line x1="${f1(e[0])}" y1="${f1(e[1])}" x2="${f1(e[2])}" y2="${f1(e[3])}" stroke="var(--ink)" stroke-width="${ew(e[4])}"/>`).join('');
  const holes = (o.holes || []).map(h => `<circle cx="${f1(X(h.u))}" cy="${f1(Y(h.v))}" r="${f1(Math.max(2.5, h.d / 2 * k))}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.3"/><text x="${f1(X(h.u))}" y="${f1(Y(h.v) - Math.max(2.5, h.d / 2 * k) - 4)}" text-anchor="middle" font-size="12" fill="var(--mut)">Ø${fmt(h.d)}</text>`).join('');
  const bad = (m.holes || []).length > (o.holes || []).length;
  let hingeSvg = '';
  if (p.hinges) {
    const dw = p.box.sx, dh = p.box.sy;
    hingeSvg = p.hinges.pos.map(py => {
      const px = p.hinges.side === 'L' ? p.hinges.edge : dw - p.hinges.edge;
      const uv = ax.uAx === 'y' ? [py, px] : [px, dh - py];
      return `<circle cx="${f1(X(uv[0]))}" cy="${f1(Y(uv[1]))}" r="${f1(Math.max(3, 17.5 * k))}" fill="var(--metal)" stroke="var(--ink)" stroke-width="1"/>`;
    }).join('');
  }
  let cncSk = '';
  if (o.cnc && p.box) {
    const dw = p.box.sx, dh = p.box.sy;
    cncSk = '<path d="' + E.cncPaths(o.cnc, dw, dh).map(pp => 'M' + pp.pts.map(([px, py]) => { const uv = ax.uAx === 'y' ? [py, px] : [px, dh - py]; return f1(X(uv[0])) + ',' + f1(Y(uv[1])); }).join('L') + (pp.closed ? 'Z' : '')).join('') + '" fill="none" stroke="var(--ink)" stroke-width="1" opacity=".75"/>';
  }
  let gzSk = '';
  if (p.box && (o.mirror || o.wins)) { const dh = p.box.sy, Rq = (x0, y0, w, h, fill, dash) => '<path d="M' + [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]].map(([px, py]) => { const uv = ax.uAx === 'y' ? [py, px] : [px, dh - py]; return f1(X(uv[0])) + ',' + f1(Y(uv[1])); }).join('L') + `Z" fill="${fill}" stroke="var(--ink)" stroke-width="1"${dash ? ' stroke-dasharray="5 3"' : ''}/>`;
    if (o.mirror) gzSk += Rq(o.mirror.x0, o.mirror.y0, o.mirror.w, o.mirror.h, 'var(--glass)', o.mirror.side === 'in');
    (o.wins || []).forEach(q => { gzSk += Rq(q.x0, q.y0, q.w, q.h, q.gl === 'mirror' ? 'var(--glass)' : 'var(--bg)'); }); }
  const svg = `<svg width="${Wb}" height="${f1(Hb)}" viewBox="0 0 ${Wb} ${f1(Hb)}" aria-hidden="true">
    <path d="${path}" fill="${p.style === 'glass' || p.style === 'alu' || (p.fill && p.fill !== 'ldsp') ? 'var(--glass)' : 'var(--board)'}" stroke="var(--ink)" stroke-width="1.2"/>${cncSk}${gzSk}${eL}${holes}${hingeSvg}
    <text x="${f1((X(0) + X(L)) / 2)}" y="${f1(y0 - 14)}" text-anchor="middle" font-size="13" font-weight="650" fill="var(--ink)" style="font-stretch:88%">${fmt(L)}</text>
    <text x="${f1(X(0) - 14)}" y="${f1((Y(0) + Y(Wd)) / 2)}" text-anchor="middle" font-size="13" font-weight="650" fill="var(--ink)" transform="rotate(-90 ${f1(X(0) - 14)} ${f1((Y(0) + Y(Wd)) / 2)})" style="font-stretch:88%">${fmt(Wd)}</text>
    <text x="${f1(X(L))}" y="${f1(y0 - 14)}" text-anchor="end" font-size="12" fill="var(--mut)">${ax.v0} tərəf ↑</text>
  </svg>`;
  const corners = [[X(0) - 13, Y(0) - 13], [X(L) + 13, Y(0) - 13], [X(0) - 13, Y(Wd) + 13], [X(L) + 13, Y(Wd) + 13]].map(([cx, cy], i) => `<button type="button" class="corner" style="left:${f1(cx)}px;top:${f1(cy)}px" data-act="pmCorner" data-i="${i}" aria-pressed="${!!cs[i]}" aria-label="Künc: ${CORNER_LBL[i]}"${notched.includes(i) ? ' disabled hidden' : ''}></button>`).join('');
  // kənarların «+» işarələri: toxun — addım, çək — istənilən qədər (sxemin oxları: u — sağa, v — aşağı)
  const ek = { l: ax.uAx + '0', r: ax.uAx + '1', t: ax.vAx === 'x' ? 'x0' : ax.vAx + '1', b: ax.vAx === 'x' ? 'x1' : ax.vAx + '0' }, ev0 = m.ext || {};
  const epos = { l: [X(0) - 24, Y(0) + Wd * k * 0.3], r: [X(L) + 24, Y(0) + Wd * k * 0.7], t: [X(0) + L * k * 0.72, Y(0) - 26], b: [X(0) + L * k * 0.28, Y(Wd) + 24] };
  const plus = (p.slant || p.kupe || p.free) ? '' : ['l', 'r', 't', 'b'].map(sd => { const kk = ek[sd], v = ev0[kk] || 0;
    return `<button type="button" class="eplus" data-ext="${kk}" data-side="${sd}" data-k="${k}" style="left:${f1(epos[sd][0])}px;top:${f1(epos[sd][1])}px" aria-label="${EXT_NM[kk]} tərəfdən uzat">+<i>${EXT_NM[kk]}${v ? ' ' + (v > 0 ? '+' : '') + fmt(v) : ''}</i></button>`; }).join('');
  el.style.height = f1(Hb) + 'px';
  el.innerHTML = svg + corners + plus + (bad ? '<div class="warn" style="position:absolute;left:0;bottom:-2px;font-size:13px">deşik kənardan çıxır</div>' : '');
}
function secInfo(b, sc) {
  const a = ['rəf dərinliyi ' + fmt(b.shelfD) + ' mm'];
  if (sc.kombi) a.push('kombi ' + fmt(sc.kombi.W) + '×' + fmt(sc.kombi.H) + '×' + fmt(sc.kombi.D) + ', yanlarda ' + fmt(Math.round((sc.w - sc.kombi.W) / 2)) + ' mm');
  if (sc.rod) a.push('asılqan altı ' + Math.round(sc.rod.clear) + ' mm');
  if (sc.drawers.length) a.push(sc.drawers.length + ' siyirmə × ' + Math.round(sc.drawers[0].hd) + ' mm');
  (sc.accs || []).forEach(q => a.push(E.ACC[q.kind].name.replace(/ \(.*\)/, '').toLowerCase() + (q.n > 1 ? ' × ' + q.n : '')));
  return a.join(' · ');
}
// Kombi bölməsi: cihazın ölçüsü/yeri, tüstü borusu, havalandırma, alt boru zonası
// kombinin altındakı / üstündəki rəflər: hər birinin hündürlüyü, ▲▼ ilə köçür, sil
function kombiShelvesHTML(c, s, side) {
  let b; try { b = E.build(c, S); } catch (e) { return ''; }
  const si = c.sections.indexOf(s), sc = b.secs[si]; if (!sc) return '';
  const nB = sc.shDepN || 0, ys = side === 'b' ? sc.shelves.slice(0, nB) : sc.shelves.slice(nB); if (!ys.length) return '';
  const zb = b.innerBot;
  return `<div class="kshl">${ys.map((y, j) => `<div class="kshr"><b>${j + 1}</b><span>${fmt(Math.round(y - zb))} mm</span><div class="seg" role="group"><button type="button" data-act="kShelf" data-side="${side}" data-j="${j}" data-op="-10" aria-label="10 mm aşağı">▼</button><button type="button" data-act="kShelf" data-side="${side}" data-j="${j}" data-op="10" aria-label="10 mm yuxarı">▲</button></div><button type="button" class="iconbtn" data-act="kShelf" data-side="${side}" data-j="${j}" data-op="del" aria-label="Rəfi sil">${ICO.trash}</button></div>`).join('')}
    <p class="info" style="margin:0">Hündürlük — bölmənin altından rəfin altına qədər. Dəqiq yazmaq üçün çertyojda rəfə toxunun.</p></div>`;
}
// kombinin yeri: aşağı / orta / yuxarı və ya mm ilə; bölmənin sxemi — altında və üstündə nə qalır
function kombiPosHTML(c, s, k) {
  const si = c.sections.indexOf(s); let R = null;
  try { R = E.kombiRange(c, S, si); } catch (e) { R = null; }
  if (!R) return '';
  const near = v => Math.abs(k.y - v) <= 5, H = R.zt - R.zb, pc = v => (100 * v / H).toFixed(1) + '%';
  const kb = E.clamp(k.y - R.zb, 0, H), kt = E.clamp(k.y + k.H - R.zb, 0, H);
  const zone = (y0, y1, kind, n, cls) => y1 - y0 < 1 ? '' : `<div class="kz ${cls}" style="bottom:${pc(y0)};height:${pc(y1 - y0)}">${kind === 'none' ? '' : `<b>${n} ${kind === 'drawers' ? 'siyirmə' : 'rəf'}</b>`}</div>`;
  const ab = k.above === 'drawers' && k.flue === 'top' ? 'shelves' : k.above;
  return `<div class="line kpos"><span>Kombinin yeri<br><span class="info">${R.ok ? 'altında ' + fmt(Math.max(0, R.below)) + ' mm, üstündə ' + fmt(Math.max(0, R.above)) + ' mm' : 'seçilən siyirmə və rəflər sığmır — sayı azaldın'}</span></span>
    <div class="seg" role="group" aria-label="Kombinin yeri">${[['low', 'Aşağı'], ['mid', 'Orta'], ['high', 'Yuxarı']].map(([v, l]) => `<button type="button" data-act="kombiPos" data-v="${v}" aria-pressed="${R.ok && near(R[v])}" title="${fmt(R[v])} mm">${l}</button>`).join('')}</div></div>
    <div class="kmap" aria-hidden="true">${zone(0, Math.max(0, kb - 150), k.below, k.bn, 'kzb')}${zone(Math.max(0, kb - 150), kb, 'none', 0, 'kzc')}<div class="kz kzk" style="bottom:${pc(kb)};height:${pc(kt - kb)}"><b>KOMBİ</b><small>${fmt(k.y)} mm</small></div>${zone(kt, H, ab, k.an, 'kza')}</div>
    <div class="dims">${stepFld('s.kombi.y', 'Kombinin altı yerdən', k.y, 10, 0, 3000)}</div>`;
}
// seçilən rəf / siyirmələr sığmırsa kombi sığdığı ən yaxın hündürlüyə köçürülür
function kombiFit() {
  const c = C(), s = SC(); if (!c || !s || !s.kombi) return;
  let R = null; try { R = E.kombiRange(E.normCabinet(E.clone(c), S), S, c.sections.indexOf(s)); } catch (e) { return; }
  if (!R) return;
  if (!R.ok) { toast('Seçilən rəf və siyirmələr bu bölməyə sığmır — sayı azaldın'); return; }
  const y = E.clamp(s.kombi.y, R.low, R.high);
  if (y !== s.kombi.y) { toast('Kombi ' + fmt(s.kombi.y) + ' → ' + fmt(y) + ' mm hündürlüyə köçürüldü — seçdikləriniz sığsın deyə'); s.kombi.y = y; }
}
function kombiHTML(c, s) {
  const k = s.kombi, other = c.sections.findIndex(x => x.kombi && x !== s);
  const sw = `<div class="line"><span>Kombi (qaz qazanı) bu bölmədə${other >= 0 && !k ? `<br><span class="info">indi ${other + 1}-ci bölmədədir — bura köçəcək</span>` : '<br><span class="info">arxa divar açılır, üstdə boru deşiyi; rəf və siyirmə — kombinin altında və üstündə</span>'}</span><button type="button" class="sw" role="switch" aria-checked="${!!k}" data-act="kombiTog" aria-label="Kombi bölməsi"></button></div>`;
  if (!k) return sw;
  const seg = (f, items) => `<div class="seg" role="group">${items.map(([v, l]) => `<button type="button" data-act="kombiSet" data-f="${f}" data-v="${v}" aria-pressed="${k[f] === v}">${l}</button>`).join('')}</div>`;
  return sw + `<div class="card kombibox">
    ${kombiPosHTML(c, s, k)}
    <div class="dims">${stepFld('s.kombi.W', 'Kombinin eni', k.W, 10, 250, 900)}${stepFld('s.kombi.H', 'Hündürlüyü', k.H, 10, 300, 1200)}${stepFld('s.kombi.D', 'Dərinliyi', k.D, 10, 150, 700)}</div>
    <div class="line"><span>Tüstü borusu</span>${seg('flue', [['top', 'yuxarı'], ['back', 'divara'], ['none', 'yoxdur']])}</div>
    ${k.flue === 'top' ? `<div class="dims">${stepFld('s.kombi.fd', 'Deşik Ø', k.fd, 5, 40, 300)}${stepFld('s.kombi.fz', 'Borunun mərkəzi divardan', k.fz, 5, 40, 700)}</div>` : ''}
    <div class="line"><span>Qapıda havalandırma<br><span class="info">aşağı və yuxarı barmaqlıq</span></span>${seg('vent', [['grille', 'barmaqlıq'], ['none', 'yoxdur']])}</div>
    <div class="line"><span>Kombinin altında<br><span class="info">borulardan önə qədər, kombidən 150 mm aşağı</span></span>${seg('below', [['none', 'boş'], ['drawers', 'siyirmə'], ['shelves', 'rəf']])}</div>
    ${k.below !== 'none' ? `<div class="line sub"><span>${k.below === 'drawers' ? 'Siyirmə' : 'Rəf'} sayı</span>${stepHTML('s.kombi.bn', k.bn, 1, 1, 8, 'in-s-kombi-bn', 'Say')}</div>` : ''}
    ${k.below === 'shelves' ? kombiShelvesHTML(c, s, 'b') : ''}
    <div class="line"><span>Kombinin üstündə<br><span class="info">${k.flue === 'top' ? 'boru yuxarı gedir: rəfdə boru deşiyi açılır, siyirmə olmur' : 'kombidən ' + E.kombiTopClr(k) + ' mm yuxarı'}</span></span>${seg('above', [['none', 'boş'], ['drawers', 'siyirmə'], ['shelves', 'rəf']]).replace('data-v="drawers"', 'data-v="drawers"' + (k.flue === 'top' ? ' class="kdis"' : ''))}</div>
    ${k.above !== 'none' ? `<div class="line sub"><span>${k.above === 'drawers' && k.flue !== 'top' ? 'Siyirmə' : 'Rəf'} sayı (üstdə)</span>${stepHTML('s.kombi.an', k.an, 1, 1, 8, 'in-s-kombi-an', 'Say')}</div>` : ''}
    ${k.above === 'shelves' || (k.above === 'drawers' && k.flue === 'top') ? kombiShelvesHTML(c, s, 'a') : ''}
    <div class="dims">${stepFld('s.kombi.pd', 'Alt panel arxadan kəsilsin (borular)', k.pd, 10, 0, 500)}</div>
    <p class="info" style="margin:0">Yanlarda ən azı 50 mm, önündə 20 mm, üstündə 100 mm boşluq yoxlanır. Kombinin pasportundakı ölçüləri yazın.</p>
  </div>`;
}
function renderSecEd() {
  if (ui.hl) { const s0 = SC(); ui.hl = s0 && s0.mode === 'manual' && s0.items.some(x => x.id === ui.hl.item) ? hlKeysFor(ui.hl.item) : null; if (!ui.hl) setTimeout(hl3D, 0); }
  const c = C(), el = $('#secEd');
  if (!c || !el) return;
  const b = E.build(c, S), sc = b.secs[ui.sec], s = c.sections[ui.sec];
  if (b.isFree) { el.innerHTML = freeEdHTML(c, b); return; }
  if (b.isCorner) { el.innerHTML = cornerEdHTML(c, b); return; }
  const autoDoors = sc.w <= 600 ? 1 : 2;
  ui.secK = { id: s.id, k: s.doors >= 0 ? s.doors : autoDoors, ant: b.antY !== null };
  const n = c.sections.length;
  el.innerHTML = `${cabCombosHTML(c, b)}
    <div class="row" style="justify-content:space-between;flex-wrap:nowrap">
      <h3>Bölmə ${ui.sec + 1}<span>iç en <b class="num" data-out="secw">${fmt(sc.w)}</b> mm</span></h3>
      <div class="row" style="flex-wrap:nowrap;gap:4px"><button type="button" class="iconbtn" data-act="secPrev" aria-label="Əvvəlki bölmə"${ui.sec === 0 ? ' disabled' : ''}>${ICO.left}</button><button type="button" class="iconbtn" data-act="secNext" aria-label="Növbəti bölmə"${ui.sec >= n - 1 ? ' disabled' : ''}>${ICO.right}</button></div>
    </div>
    ${n > 1 ? `<div class="line"><span>En</span><div class="seg" role="group" aria-label="Bölmə eni"><button type="button" data-act="secAuto" aria-pressed="${!(s.w > 0)}">Avto</button><button type="button" data-act="secFix" aria-pressed="${s.w > 0}">Sabit</button></div></div>` : ''}
    ${n > 1 && s.w > 0 ? `<div class="line sub"><span>İç en</span>${mmIn('s.w', s.w, 100, 3000, 'in-s-w', 'mm', 'İç en')}</div>` : ''}
    ${kombiHTML(c, s)}
    ${s.kombi ? '' : secPresetHTML(c, b)}
    ${s.kombi ? '' : `<div class="line"><span>Yerləşdirmə</span><div class="seg" role="group" aria-label="Yerləşdirmə"><button type="button" data-act="secMode" data-v="auto" aria-pressed="${s.mode !== 'manual'}">Avto</button><button type="button" data-act="secMode" data-v="manual" aria-pressed="${s.mode === 'manual'}">Əl ilə</button></div></div>
    ${s.mode === 'manual' ? manualHTML(b, sc, s) : `
    <div class="line"><span>Rəflər</span>${stepHTML('s.shelves', s.shelves, 1, 0, 30, 'in-s-shelves', 'Rəf sayı')}</div>
    <div class="line"><span>Asılqan borusu</span><button type="button" class="sw" role="switch" aria-checked="${s.rod}" data-toggle="s.rod" aria-label="Asılqan borusu"></button></div>
    ${s.rod ? `<div class="line sub"><span>Rəf arası (yuxarıdan)</span>${mmIn('s.gap', s.gap, 100, 1500, 'in-s-gap', 'mm', 'Rəf arası')}</div>` : ''}
    <div class="line"><span>Siyirmələr</span>${stepHTML('s.drawers', s.drawers, 1, 0, 12, 'in-s-drawers', 'Siyirmə sayı')}</div>
    ${s.drawers > 0 ? `<div class="line sub"><span>Bütün bölməni doldursun${(s.rod || s.shelves > 0) ? '<br><span class="info">rəf və asılqan olmadıqda</span>' : ''}</span><button type="button" class="sw" role="switch" aria-checked="${s.fill}" data-toggle="s.fill" aria-label="Bütün bölməni doldursun"${(s.rod || s.shelves > 0) ? ' disabled' : ''}></button></div>
      ${!sc.fill ? `<div class="line sub"><span>Siyirmə hündürlüyü</span>${mmIn('s.dh', s.dh > 0 ? s.dh : S.drawerH, 80, 600, 'in-s-dh', 'mm', 'Siyirmə hündürlüyü')}</div>` : ''}` : ''}
    ${accAddHTML(b, sc)}`}`}
    ${c.doors.type === 'hinged' ? `<div class="line"><span>${b.antY !== null ? 'Əsas qapı' : 'Qapı sayı'}</span><div class="seg" role="group" aria-label="Qapı sayı">${[-1, 0, 1, 2].map(v => `<button type="button" data-set="s.doors" data-v="${v}" data-vt="int" aria-pressed="${s.doors === v}">${v < 0 ? 'Avto · ' + autoDoors : v}</button>`).join('')}</div></div>
      ${b.antY !== null && !Array.isArray(s.dz) ? `<div class="fld"><span>Antresol qapısı <span class="info">— əsas qapıdan ayrıca</span></span><div class="seg" role="group" aria-label="Antresol qapısı">${[-1, 0, 1, 2].map(v => `<button type="button" data-set="s.adoors" data-v="${v}" data-vt="int" aria-pressed="${(s.adoors ?? -1) === v}">${v < 0 ? 'Əsas kimi (standart)' : v === 0 ? 'Yoxdur' : v}</button>`).join('')}</div></div>` : ''}` : ''}
    <div class="info" data-out="secinfo">${secInfo(b, sc)}</div>`;
}
// bölmənin hazır düzülüşü: 6 forma kiçik şəkillə; bölməni sola/sağa köçürmək (asılqan o biri tərəfdə olsun)
const SEC_ICON = {
  long: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 10h30M8 13h20"/><path d="M12 13v16M18 13v22M24 13v18" stroke-width="1.2"/>',
  double: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 10h30M8 13h20M3 25h30M8 28h20"/><path d="M12 13v8M18 13v9M24 13v7M12 28v9M18 28v11M24 28v8" stroke-width="1.2"/>',
  hangShelf: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 10h30M8 13h20M3 30h30M3 36.5h30"/><path d="M12 13v12M18 13v14M24 13v11" stroke-width="1.2"/>',
  hangDrw: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 10h30M8 13h20M3 29h30"/><rect x="5" y="31" width="26" height="5" rx="1"/><rect x="5" y="37" width="26" height="5" rx="1"/><path d="M12 13v10M18 13v12M24 13v9" stroke-width="1.2"/>',
  shelves: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 10.5h30M3 18h30M3 25.5h30M3 33h30"/>',
  drwShelf: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 11h30M3 19h30M3 27h30"/><rect x="5" y="29" width="26" height="6" rx="1"/><rect x="5" y="36" width="26" height="6" rx="1"/>',
  hangShelfDrw: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 10h30M8 13h20M3 27h30"/><rect x="5" y="30" width="26" height="5" rx="1"/><rect x="5" y="36.5" width="26" height="5" rx="1"/><path d="M12 13v9M18 13v11M24 13v8" stroke-width="1.2"/>',
  hangMid: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 10h30M3 17h30M8 20h20M3 37h30"/><path d="M12 20v10M18 20v13M24 20v9" stroke-width="1.2"/>',
  hangLow: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 10h30M3 17h30M3 24h30M8 27h20"/><path d="M12 27v9M18 27v12M24 27v8" stroke-width="1.2"/>',
  drawersMany: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 12h30"/><rect x="5" y="14" width="26" height="5" rx="1"/><rect x="5" y="20" width="26" height="5" rx="1"/><rect x="5" y="26" width="26" height="5" rx="1"/><rect x="5" y="32" width="26" height="5" rx="1"/><rect x="5" y="38" width="26" height="4" rx="1"/>',
  shelvesDense: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 8h30M3 13h30M3 18h30M3 23h30M3 28h30M3 33h30M3 38h30"/>',
  shoes: '<rect x="3" y="3" width="30" height="40" rx="2"/><path d="M3 11h30M3 19h30"/><path d="M4 27l28-3M4 33l28-3M4 39l28-3" stroke-width="1.3"/>',
  open: '<rect x="3" y="3" width="30" height="40" rx="2"/>',
};
// bütöv şkaf üçün hazır variantlar: bütün bölmələr bir toxunuşla
function cabCombosHTML(c, b) {
  const n = c.sections.length, L = E.cabCombos(n); if (!L.length) return '';
  const Hin = b.mainTop - b.innerBot, mins = Object.fromEntries(E.SEC_PRESETS.map(P => [P.id, P.min])), nm = Object.fromEntries(E.SEC_PRESETS.map(P => [P.id, P.name]));
  const cards = L.map((cb, i) => { const dis = cb.some(id => Hin < mins[id]), W = 36 * n;
    return `<button type="button" class="ccb" data-act="cabCombo" data-v="${i}"${dis ? ' disabled' : ''} title="${esc(cb.map(id => nm[id]).join(' | '))}"><svg viewBox="0 0 ${W} 46" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${cb.map((id, k) => `<g transform="translate(${k * 36} 0)">${SEC_ICON[id]}</g>`).join('')}</svg></button>`; }).join('');
  return `<details class="box flat ccbox"${ui.ccOpen ? ' open' : ''}><summary>Bütöv şkaf — hazır variantlar<span class="tag">${L.length} variant · ${n} bölmə</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="ccgrid">${cards}</div><p class="info" style="margin:0">Toxunun — bütün bölmələr dəyişir; sonra hər bölməni ayrıca dəyişmək və «⇄ Güzgü» ilə tərsinə çevirmək olar.</p></details>`;
}
function secPresetHTML(c, b) {
  if (c.doors && c.doors.type === 'sliding' && false) return '';
  const Hin = b.mainTop - b.innerBot, n = c.sections.length;
  const btns = E.SEC_PRESETS.map(P => {
    let dis = Hin < P.min, why = dis ? 'bölmə alçaqdır (' + fmt(Math.round(Hin)) + ' mm)' : '';
    if (!dis && /Drw|drw/.test(P.id)) { try { const c2 = JSON.parse(JSON.stringify(c)); Object.assign(c2.sections[ui.sec], E.secPreset(P.id, Hin, b.t, S.drawerH, E.drawerZone(c, S, ui.sec))); if (E.build(E.normCabinet(c2, S), S).warn.some(w => /dərinlik azdır/.test(w))) { dis = true; why = 'siyirmə üçün dərinlik azdır'; } } catch (e) { /* yox */ } }
    return `<button type="button" class="spb" data-act="secPreset" data-v="${P.id}"${dis ? ' disabled' : ''} title="${esc(P.name + (why ? ' — ' + why : ''))}"><svg viewBox="0 0 36 46" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${SEC_ICON[P.id]}</svg><span>${P.name}</span></button>`;
  }).join('');
  return `<div class="fld"><span>Hazır düzülüş<br><span class="info">bir toxunuşla — sonra hər şeyi dəyişmək olar</span></span><div class="spgrid">${btns}</div></div>
    ${n > 1 ? `<div class="line"><span>Bölmənin yeri</span><div class="row" style="flex-wrap:nowrap;gap:4px"><button type="button" class="btn" data-act="secSwap" data-v="-1"${ui.sec === 0 ? ' disabled' : ''}>← Sola</button><button type="button" class="btn" data-act="secSwap" data-v="1"${ui.sec >= n - 1 ? ' disabled' : ''}>Sağa →</button><button type="button" class="btn ghost" data-act="secMirror" title="Bütün bölmələrin sırasını tərsinə çevir">⇄ Güzgü</button></div></div>` : ''}`;
}
function consTag(c) {
  const d = { none: 'Qapısız', hinged: 'Petləli', sliding: 'Kupe' }[c.doors.type];
  const pl = { panel: 'sokol ' + fmt(c.plinth.h), legs: 'ayaq ' + fmt(c.plinth.h), none: 'sokolsuz' }[c.plinth.type];
  return [d, pl, E.matById(S, c.body).name].join(' · ');
}
// Konstruksiya qrupları: hansı açıqdır (yadda qalır) və başlıqda qısa cari seçim
function consOpen(k) { if (ui.consOpen && typeof ui.consOpen !== 'object') delete ui.consOpen; const o = ui.consOpen || {}; return o[k] === undefined ? k === 'doors' : !!o[k]; }
function consVals(c) {
  const m = id => E.matById(S, id).name;
  const T3 = { between: 'yanlar arasında', over: 'yanların üstündə', rails: '2 planka' };
  const doors = { none: 'Qapısız', hinged: 'Petləli', sliding: 'Kupe' }[c.doors.type] + (c.doors.type === 'sliding' ? (c.doors.count ? ' · ' + c.doors.count + ' qapı' : '') : ' · ' + (c.drawerType === 'facade' ? 'fasadlı siyirmə' : 'daxili siyirmə'));
  const base = { panel: 'LDSP sokol ' + fmt(c.plinth.h) + ' mm', legs: 'Ayaq ' + fmt(c.plinth.h) + ' mm', metal: 'Metal karkas ' + fmt(c.plinth.h) + ' mm', none: 'Yoxdur' }[c.plinth.type];
  const back = { dvp: 'DVP', ldsp: 'LDSP', none: 'Arxalıqsız' }[c.backType] || '';
  const wl = c.wall || {}, tr = c.trim || {}, w = [];
  if (wl.bh || wl.lh || wl.rh) w.push('plintus');
  if ((c.obst || []).length) w.push((c.obst || []).length + ' maneə');
  if (c.elev) w.push('montaj ' + fmt(c.elev));
  if (tr.l || tr.r || tr.top) w.push('planka');
  return { doors, mat: m(c.body) + (c.facade !== c.body ? ' / ' + m(c.facade) : ''), body: 'üst: ' + (T3[c.top] || '—') + (c.antresol > 0 ? ' · antresol ' + fmt(c.antresol) : ''), base, back, wall: w.join(', ') || 'yoxdur', wt: c.worktop && c.worktop.on ? fmt(c.worktop.t) + ' mm' : 'yoxdur', join: c.join && E.JOINS[c.join] ? E.JOINS[c.join].name : 'Ümumi (' + E.JOINS[S.join].short + ')' };
}
function renderCons() {
  const c = C(), el = $('#consForm');
  if (!c || !el) return;
  const opt = sel => S.materials.map(m => `<option value="${esc(m.id)}"${m.id === sel ? ' selected' : ''}>${esc(m.name)} · ${fmt(m.t)} mm</option>`).join('');
  const seg = (k, val, items, dis, vt) => `<div class="seg" role="group">${items.map(([v, l]) => `<button type="button" data-set="${k}" data-v="${v}"${vt ? ` data-vt="${vt}"` : ''} aria-pressed="${String(val) === String(v)}"${dis && dis(v) ? ' disabled' : ''}>${l}</button>`).join('')}</div>`;
  if (E.isFreeKind(c.kind)) {
    el.innerHTML = `<label class="fld"><span>Adı</span><input class="inp" id="in-c-name" data-k="c.name" value="${esc(c.name)}" autocomplete="off"></label>
      <div class="fld"><span>Neçə ədəd <span class="info">(eynisindən)</span></span>${stepHTML('c.qty', c.qty || 1, 1, 1, 999, 'in-c-qty', 'Say')}${(c.qty || 1) > 1 ? `<span class="info">Kəsim, furnitura, qiymət və hesabat ${c.qty} ədəd üçün hesablanır</span>` : ''}</div>
      <p class="info" style="margin:0">Hər panelin materialını ayrıca seçmək olar. «Korpus» və «Fasad» seçilmiş panellər buradakı materialla kəsilir.</p>
      <div class="fld"><span>Korpus materialı</span>${decPick('matSet', c.body, 'c.body')}</div>
      <div class="fld"><span>Fasad materialı (görünən panellər)</span>${decPick('matSet', c.facade, 'c.facade')}</div>
      ${E.hasThickBack(c, S) ? `<div class="fld"><span>Laminat arxa necə vurulsun?<br><span class="info">içəridən: yanların, altın və üstün arasına oturur, rəf və arakəsmələr arxa qalınlığı qədər qısa kəsilir; arxadan üstə: bütün qutunu arxadan örtür</span></span><div class="seg" role="group"><button type="button" data-set="c.backIn" data-vt="int" data-v="1" aria-pressed="${c.backIn !== false}">İçəridən</button><button type="button" data-set="c.backIn" data-vt="int" data-v="0" aria-pressed="${c.backIn === false}">Arxadan üstə</button></div></div>` : ''}
      <div class="fld"><span>Yığım üsulu</span><div class="seg" role="group" style="flex-wrap:wrap"><button type="button" data-set="c.join" data-v="" aria-pressed="${!c.join}">Ümumi (${E.JOINS[S.join].short})</button>${Object.keys(E.JOINS).map(j => `<button type="button" data-set="c.join" data-v="${j}" aria-pressed="${c.join === j}">${E.JOINS[j].name}</button>`).join('')}</div></div>
      <div class="row"><button type="button" class="btn" data-act="dupCab">${ICO.copy} Kopyala</button><button type="button" class="btn danger" data-act="delCab">${ICO.trash} Sil</button></div>`;
    $('#consTag').textContent = E.matById(S, c.body).name;
    return;
  }
  const isK = c.doors.type === 'sliding';
  const cv = consVals(c);
  const grp = (k, title, body) => `<details class="cg" data-cg="${k}"${consOpen(k) ? ' open' : ''}><summary><b>${title}</b><span class="cgv">${esc(cv[k] || '')}</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="cgb">${body}</div></details>`;
  el.innerHTML = `
    <label class="fld"><span>Şkafın adı</span><input class="inp" id="in-c-name" data-k="c.name" value="${esc(c.name)}" autocomplete="off"></label>
    <div class="fld"><span>Neçə ədəd <span class="info">(eyni şkafdan)</span></span>${stepHTML('c.qty', c.qty || 1, 1, 1, 999, 'in-c-qty', 'Say')}${(c.qty || 1) > 1 ? `<span class="info">Kəsim, furnitura, qiymət və hesabat ${c.qty} ədəd üçün hesablanır.</span>` : ''}</div>
    ${grp('doors', 'Qapı və siyirmə', `
    <div class="fld"><span>Qapılar</span>${seg('c.doors.type', c.doors.type, [['none', 'Yoxdur'], ['hinged', 'Petləli'], ['sliding', 'Kupe']])}</div>
    ${c.doors.type === 'hinged' ? drEntryHTML(E.kitchenOf(c) ? 'kitchen' : 'cab') : ''}
    ${c.doors.type === 'hinged' && c.elev > 0 ? (() => { const g = c.golaU > 0 ? 'gola' : c.fdrop > 0 ? 'drop' : '';
      return `<div class="fld"><span>Tutacaqsız açılış (altdan)<br><span class="info">asma modul: barmaq qapının altından tutur</span></span>${seg('', g, [['', 'Yoxdur'], ['drop', '⬇ Qapı aşağı düşür'], ['gola', '▭ Altında gola profil']], null, null).replace(/data-set=""/g, 'data-act="upGrip"')}</div>
      ${g === 'drop' ? `<div class="fld"><span>Qapı korpusdan aşağı (mm)</span>${seg('c.fdrop', c.fdrop, [[15, '15'], [20, '20'], [25, '25'], [30, '30']], null, 'int')}</div>` : ''}`; })() : ''}
    ${c.kis && P().plan && P().plan.on ? '<button type="button" class="btn drentry" data-act="dcOpen">👑 Tac · yan dekor · kürsü</button>' : ''}
    ${isK ? `<div class="fld"><span>Kupe qapı sayı</span>${seg('c.doors.count', c.doors.count, [[0, 'Avto'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], null, 'int')}</div>` : `<div class="fld"><span>Siyirmələr</span>${seg('c.drawerType', c.drawerType, [['internal', 'Daxili'], ['facade', 'Fasadlı']])}</div>`}
    ${c.sections.some(x => x.drawers > 0 || (x.mode === 'manual' && x.items.some(i => i.type === 'drawer'))) ? `<div class="fld"><span>Siyirmə relsi</span>${seg('c.slide', c.slide, [['side', 'Yandan bağlanan'], ['under', 'Altdan bağlanan (gizli)']])}<span class="info">${c.slide === 'under' ? 'Qutu eni = bölmə − ' + fmt(2 * S.underGap) + ' mm, uzunluq = rels − 10 mm, dib yanların kanalına girir' : 'Şarikli rels: qutu eni = bölmə − ' + fmt(2 * S.slideGap) + ' mm, dib altdan mıxlanır'}</span></div>` : ''}
    ${fitHTML(c)}
    `)}
    ${grp('mat', 'Material', `
    <div class="fld"><span>Korpus materialı</span>${decPick('matSet', c.body, 'c.body')}</div>
    <div class="fld"><span>Fasad və qapı materialı</span>${decPick('matSet', c.facade, 'c.facade')}</div>
    <label class="fld"><span>Arxa divar və siyirmə dibi</span><select class="inp" id="in-c-back" data-k="c.back">${opt(c.back)}</select></label>
    `)}
    ${grp('body', 'Üst, alt panel və antresol', `
    ${topBottomHTML(c, seg)}
    `)}
    ${grp('base', 'Sokol və ayaqlar', `
    <div class="fld"><span>Sokol</span>${seg('c.plinth.type', c.plinth.type, [['panel', 'LDSP sokol'], ['legs', 'Ayaqlar']].concat(E.isCornerKind(c.kind) || E.isFreeKind(c.kind) ? [] : [['metal', '🔩 Metal karkas']], [['none', 'Yoxdur']]))}</div>
    ${c.plinth.type !== 'none' ? `<div class="line sub"><span>${c.plinth.type === 'legs' || c.plinth.type === 'metal' ? 'Ayaq hündürlüyü' : 'Sokol hündürlüyü'}</span>${mmIn('c.plinth.h', c.plinth.h, 0, c.plinth.type === 'metal' ? 900 : 400, 'in-c-ph', 'mm', 'Sokol hündürlüyü')}</div>` : ''}
    ${c.plinth.type === 'metal' ? metalBaseHTML(c, seg) : ''}
    ${c.plinth.type === 'legs' ? legPickHTML(c) : ''}
    ${c.plinth.type === 'legs' ? `<div class="line sub"><span>Ön baza (ayaqların önünə)</span><button type="button" class="sw" role="switch" aria-checked="${c.plinth.front}" data-toggle="c.plinth.front" aria-label="Ön baza"></button></div>
      <div class="line sub"><span>Yan baza</span>${seg('c.plinth.sides', c.plinth.sides, [['none', 'Yox'], ['left', 'Sol'], ['right', 'Sağ'], ['both', 'İkisi']])}</div>` : ''}
    ${(c.plinth.type === 'panel' || (c.plinth.type === 'legs' && c.plinth.front)) ? `<div class="line sub"><span>Bazanın girintisi<br><span class="info">qapı/korpus önündən içəri</span></span>${mmIn('c.plinth.setback', c.plinth.setback, 0, 200, 'in-c-psb', 'mm', 'Girinti')}</div>` : ''}
    ${(c.plinth.type === 'panel' || (c.plinth.type === 'legs' && (c.plinth.front || c.plinth.sides !== 'none'))) ? `<div class="line sub"><span>Baza materialı</span>${seg('c.plinth.mat', c.plinth.mat || (c.plinth.type === 'legs' ? 'facade' : 'body'), [['facade', 'Fasad kimi'], ['body', 'Korpus kimi']])}</div>` : ''}
    `)}
    ${grp('back', 'Arxalıq', `
    <div class="fld"><span>Arxalıq</span>${seg('c.backType', c.backType, [['dvp', 'DVP'], ['ldsp', 'LDSP'], ['none', 'Arxalıqsız']])}</div>
    ${backPickHTML(c)}
    ${c.backType === 'ldsp' ? `<div class="fld"><span>LDSP arxalıq harada</span><div class="seg" role="group" style="flex-wrap:wrap"><button type="button" data-set="c.backFit" data-v="" aria-pressed="${c.backFit !== 'over'}">Yanların arasında</button><button type="button" data-set="c.backFit" data-v="over" aria-pressed="${c.backFit === 'over'}">Üstə (yanların arxasına)</button></div></div>` : ''}
    ${c.backType === 'dvp' ? `<div class="fld"><span>DVP necə bərkidilir</span><div class="seg" role="group" style="flex-wrap:wrap"><button type="button" data-set="c.backMount" data-v="" aria-pressed="${!c.backMount}">Ümumi (${S.backMount === 'groove' ? 'kanal' : 'mismar'})</button><button type="button" data-set="c.backMount" data-v="nail" aria-pressed="${c.backMount === 'nail'}">Mismarla vurulur</button><button type="button" data-set="c.backMount" data-v="groove" aria-pressed="${c.backMount === 'groove'}">Frezlə kanala salınır</button></div></div>` : ''}
    <p class="info" style="margin:0">${backNote(c)}</p>
    `)}
    ${grp('wall', 'Divar, montaj və plankalar', `
    <div class="fld"><span>Divar plintusu (döşəmədə)<br><span class="info">hündürlük × qalınlıq; 0 — yoxdur</span></span>
      ${[['b', 'Arxada'], ['l', 'Solda'], ['r', 'Sağda']].map(([w, lab]) => `<div class="line sub"><span>${lab}</span><div class="row" style="flex-wrap:nowrap;gap:6px">${mmIn('c.wall.' + w + 'h', c.wall[w + 'h'], 0, 300, 'in-c-w' + w + 'h', 'mm', lab + ' plintus hündürlüyü')}<span class="mut">×</span>${mmIn('c.wall.' + w + 't', c.wall[w + 't'], 0, 60, 'in-c-w' + w + 't', 'mm', lab + ' plintus qalınlığı')}</div></div>`).join('')}
      <span class="info" data-out="wallinfo">${wallInfo(c)}</span></div>
    ${obstHTML(c)}
    <div class="line"><span>Montaj hündürlüyü<br><span class="info">üst modullar üçün, yerdən</span></span>${mmIn('c.elev', c.elev, 0, 3000, 'in-c-elev', 'mm', 'Montaj hündürlüyü')}</div>
    <div class="fld"><span>Dekor planka (nalıçnik, tac)<br><span class="info">şkafın yanına və üstünə; əyri divarda yerində kəsilir</span></span>
      <div class="grid3"><label class="fld"><span>Sol</span>${mmIn('c.trim.l', c.trim.l, 0, 400, 'in-c-tl', 'mm', 'Sol planka')}</label><label class="fld"><span>Sağ</span>${mmIn('c.trim.r', c.trim.r, 0, 400, 'in-c-tr', 'mm', 'Sağ planka')}</label><label class="fld"><span>Üst (tac)</span>${mmIn('c.trim.top', c.trim.top, 0, 400, 'in-c-tt', 'mm', 'Üst tac planka')}</label></div></div>
    ${(c.trim.l || c.trim.r || c.trim.top) ? `<div class="line sub"><span>Planka materialı</span>${seg('c.trim.mat', c.trim.mat, [['facade', 'Fasad kimi'], ['body', 'Korpus kimi']])}</div>
    <div class="line sub"><span>Arxasına bərkitmə planka</span><button type="button" class="sw" role="switch" aria-checked="${c.trim.back}" data-toggle="c.trim.back" aria-label="Bərkitmə planka"></button></div>
    <div class="info sub" data-out="trimtot">${trimTot(c)}</div>` : ''}
    ${E.isCornerKind(c.kind) ? '' : `<div class="fld"><span>Dekor yan panel<br><span class="info">açıq qalan yana fasad materialından — döşəmədən şkafın üstünə, qapıların önünə qədər (+${fmt(E.matById(S, c.facade).t)} mm en)</span></span>${seg('c.sidePanel', c.sidePanel || '', [['', 'Yoxdur'], ['l', 'Solda'], ['r', 'Sağda'], ['both', 'Hər iki yanda']])}</div>`}
    `)}
    ${c.worktop ? grp('wt', 'Mətbəx səthi (stoleşnitsa)', `
    ${c.worktop ? `<div class="fld"><div class="line"><span>Səth var</span><button type="button" class="sw" role="switch" aria-checked="${c.worktop.on}" data-toggle="c.worktop.on" aria-label="Səth var"></button></div>
      ${c.worktop.on ? `<div class="grid2"><label class="fld"><span>Qalınlıq</span>${mmIn('c.worktop.t', c.worktop.t, 10, 60, 'in-wt-t', 'mm', 'Səth qalınlığı')}</label><label class="fld"><span>Öndən çıxıntı</span>${mmIn('c.worktop.over', c.worktop.over, 0, 60, 'in-wt-o', 'mm', 'Öndən çıxıntı')}</label></div>
      <div class="decors wtcols" role="group" aria-label="Səthin rəngi">${E.KIT_WT.map(([v, l]) => `<button type="button" class="decor" data-set="c.worktop.col" data-v="${v}" aria-pressed="${c.worktop.col === v}"><i style="background:${v}"></i><span>${l}</span></button>`).join('')}</div>` : ''}</div>` : ''}
    `) : ''}
    ${grp('join', 'Yığım üsulu', `
    <div class="fld"><span>Yığım üsulu</span><div class="seg" role="group" style="flex-wrap:wrap"><button type="button" data-set="c.join" data-v="" aria-pressed="${!c.join}">Ümumi (${E.JOINS[S.join].short})</button>${Object.keys(E.JOINS).map(j => `<button type="button" data-set="c.join" data-v="${j}" aria-pressed="${c.join === j}">${E.JOINS[j].name}</button>`).join('')}</div></div>
    <p class="info" style="margin:0">${esc(E.JOINS[E.joinOf(c, S)].note)}</p>
    `)}
    <div class="stdbox"><b>Bu ayarlar hər dəfə lazımdır?</b><span class="info">Üst/alt panel, sokol, arxa divar, siyirmə növü, antresol, materiallar və tutacaq yadda qalır — yeni şkaflar belə yaradılacaq. Ölçülər yadda saxlanmır.</span>
      <div class="row"><button type="button" class="btn" data-act="stdFromCab" data-v="kind">«${esc((E.PRESETS[c.kind] || {}).label || 'Bu növ')}» üçün standart et</button><button type="button" class="btn ghost" data-act="stdFromCab" data-v="*">Bütün şkaflar üçün</button></div></div>
    <div class="row"><button type="button" class="btn" data-act="dupCab">${ICO.copy} Kopyala</button><button type="button" class="btn danger" data-act="delCab">${ICO.trash} Sil</button></div>`;
  $$('details.cg', el).forEach(d => d.addEventListener('toggle', () => { (ui.consOpen || (ui.consOpen = {}))[d.dataset.cg] = d.open; saveLocal(); }));
  $('#consTag').textContent = consTag(c);
}
function nicheCalc(c) {
  const n = c.niche || {};
  const vals = ks => ks.map(k => parseFloat(n[k])).filter(v => v > 0);
  const ws = vals(['w1', 'w2', 'w3']), hs = vals(['h1', 'h2']);
  if (!ws.length && !hs.length) return null;
  const gp = parseFloat(n.gap), g = Number.isFinite(gp) ? gp : 10, d = parseFloat(n.d);
  const tr = c.trim || { l: 0, r: 0, top: 0 }, wl = c.wall || {}, b = E.build(c, S);
  const sideLow = b.pt === 'legs' ? b.Y0 : 0;
  const sk = (h, t2, tw) => (h > sideLow && !(tw > 0)) ? t2 : 0;
  const skW = sk(wl.lh, wl.lt, tr.l) + sk(wl.rh, wl.rt, tr.r);
  return { skW, W: ws.length ? Math.min(...ws) - g - tr.l - tr.r - skW : c.W, H: hs.length ? Math.min(...hs) - g - tr.top : c.H, D: d > 0 ? Math.min(c.D, d - g) : c.D, tr,
    skew: Math.max(ws.length > 1 ? Math.max(...ws) - Math.min(...ws) : 0, hs.length > 1 ? Math.max(...hs) - Math.min(...hs) : 0) };
}
function nicheRes(c) {
  const r = nicheCalc(c);
  $('#nicheTag').textContent = r ? `${fmt(r.W)} × ${fmt(r.H)}` : 'divar əyridirsə';
  if (!r) return '<span class="info">Divarlar düz olmur: eni üç yerdən, hündürlüyü iki yerdən ölçün. Ən kiçik ölçüdən boşluq çıxılır.</span>';
  return `<div><span class="info">Şkafın ölçüsü</span><br><b>${fmt(r.W)} × ${fmt(r.H)} × ${fmt(r.D)}</b>${r.skew > 0 ? `<br><span class="info"${r.skew > 15 ? ' style="color:var(--warn)"' : ''}>Əyrilik ${fmt(r.skew)} mm${r.skew > 15 ? ' — Konstruksiyada yan və ya üst planka verin' : ''}</span>` : ''}${r.skW ? '<br><span class="info">divar plintusu üçün ' + fmt(r.skW) + ' mm çıxılıb</span>' : ''}${(r.tr.l || r.tr.r || r.tr.top) ? '<br><span class="info">plankalar çıxılıb: sol ' + fmt(r.tr.l) + ', sağ ' + fmt(r.tr.r) + ', üst ' + fmt(r.tr.top) + '</span>' : ''}</div><button type="button" class="btn pri" data-act="applyNiche">Tətbiq et</button>`;
}
function renderNiche() {
  const c = C(), el = $('#nicheForm');
  if (!c || !el) return;
  const n = c.niche || {};
  const v = k => (n[k] === undefined || n[k] === null) ? '' : n[k];
  const nIn = (k, lab) => `<input class="inp" id="in-n-${k}" inputmode="decimal" data-k="n.${k}" data-type="numOrEmpty" value="${esc(v(k))}" placeholder="${lab}" aria-label="${lab}">`;
  el.innerHTML = `
    <div class="fld"><span>En: üstdən, ortadan, altdan</span><div class="grid3">${nIn('w1', 'üst')}${nIn('w2', 'orta')}${nIn('w3', 'alt')}</div></div>
    <div class="fld"><span>Hündürlük: soldan, sağdan</span><div class="grid2">${nIn('h1', 'sol')}${nIn('h2', 'sağ')}</div></div>
    <div class="grid2"><div class="fld"><span>Nişin dərinliyi</span>${nIn('d', 'mm')}</div><div class="fld"><span>Boşluq, mm</span><input class="inp" id="in-n-gap" inputmode="decimal" data-k="n.gap" data-type="numOrEmpty" value="${esc(v('gap') === '' ? 10 : v('gap'))}" aria-label="Boşluq"></div></div>
    <div class="nres" id="nres">${nicheRes(c)}</div>`;
}
function renderWarn() {
  const c = C(), el = $('#warnBox');
  if (!c || !el) return;
  const b = E.build(c, S);
  el.innerHTML = b.warn.map(w => `<div class="warn">${esc(w)}</div>`).join('');
  const bd = $('#warnBadge'); if (bd) { const nW = (E.build(C(), S).warn || []).length; bd.hidden = !nW; bd.textContent = nW; }
}
let tMini = 0;
function renderMini(now) {
  const go = () => {
    const el = $('#miniBox');
    if (!el || !C()) return;
    const A = calc();
    el.innerHTML = `<button type="button" data-act="tab" data-t="kesim"><b>${A.cut.total}</b><span>detal</span></button>`
      + `<button type="button" data-act="tab" data-t="xerite"><b>${A.nests.map(sheetsOf).join(' + ') || 0}</b><span>list</span></button>`
      + `<button type="button" data-act="tab" data-t="hesab"><b>${money(A.cost.final)}</b><span>təxmini qiymət</span></button>`;
    renderTop();
  };
  clearTimeout(tMini);
  if (now) go(); else tMini = setTimeout(go, 300);
}
function updateOuts() {
  const c = C();
  if (!c) return;
  const b = E.build(c, S), sc = b.secs[ui.sec];
  if (!sc) return;
  $$('[data-out=secw]').forEach(e => { e.textContent = fmt(sc.w); });
  $$('[data-out=secinfo]').forEach(e => { e.textContent = secInfo(b, sc); });
  $$('[data-out=depthinfo]').forEach(e => { e.innerHTML = depthInfo(c); });
  $$('[data-out=trimtot]').forEach(e => { e.innerHTML = trimTot(c); });
  $$('[data-out=wallinfo]').forEach(e => { e.textContent = wallInfo(c); });
  const s = SC();
  if (s && s.mode === 'manual') { const sp = itemSpans(b, s.items); s.items.forEach((it, i) => {
    $$(`[data-out=it${i}]`).forEach(e => { e.textContent = itemOther(b, s.items, sp, i); });
  }); }
  const ct = $('#consTag'); if (ct) ct.textContent = consTag(c);
  const nr = $('#nres'); if (nr) nr.innerHTML = nicheRes(c);
  const chip = $(`#cabChips [data-i="${ui.cab}"]`);
  if (chip) chip.innerHTML = `<b>${esc(c.name)}</b><span>${fmt(c.W)}×${fmt(c.H)}×${fmt(c.D)}</span>`;
}

/* ================= Kəsim siyahısı ================= */
/* ---------- Qapı ilə korpusun birləşməsi (nakladnoy / vkladnoy) ---------- */
const FIT_N = { l: 'Sol yan', r: 'Sağ yan', t: 'Üst', b: 'Alt', m: 'Arakəsmələr' };
function fitHTML(c) {
  const b = E.build(c, S);
  if (!(c.doors.type === 'hinged' || (c.drawerType === 'facade' && c.doors.type !== 'sliding' && c.sections.some(s => s.drawers > 0)))) return '';
  const F = c.fit, n = b.secs.length, tf = b.mats.facade.t;
  // ön görünüş sxemi: panelə toxun — qapı onun üstünə və ya içinə
  const VW = 300, VH = 190, k = Math.min((VW - 40) / b.W, (VH - 30) / b.H), ox = (VW - b.W * k) / 2, oy = 10;
  const X = x => ox + x * k, Y = y => oy + (b.H - y) * k, tt = Math.max(5, b.t * k);
  const on = f => F[f] === 'in';
  const pan = (f, x, y, w, h) => `<rect class="fitp${on(f) ? ' in' : ''}" data-act="fitT" data-v="${f}" x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="1.5"><title>${FIT_N[f]}: ${on(f) ? 'qapı içində' : 'qapı üstündə'}</title></rect>`;
  let svg = '';
  b.parts.filter(p => p.group === 'door' || p.group === 'drawer').forEach(p => { svg += `<rect x="${f1(X(p.box.x))}" y="${f1(Y(p.box.y + p.box.sy))}" width="${f1(p.box.sx * k)}" height="${f1(p.box.sy * k)}" fill="var(--front)" stroke="var(--ink)" stroke-width=".8" opacity=".85" pointer-events="none"/>`; });
  svg = pan('l', X(0) - 3, Y(b.H), tt + 3, b.H * k) + pan('r', X(b.W) - tt, Y(b.H), tt + 3, b.H * k) + pan('t', X(0), Y(b.H) - 3, b.W * k, tt + 3) + pan('b', X(0), Y(b.Y0 + b.t), b.W * k, tt + 3)
    + b.secs.slice(0, -1).map(sc => pan('m', X(sc.ex1) - 2, Y(b.innerTop), tt + 4, (b.innerTop - b.innerBot) * k)).join('') + svg;
  // yuxarıdan görünüş: yan panel və qapı
  const plan = side => { const inn = on(side), off = (c.sideOff || {})[side] || 0, sd = 34 + (inn ? 8 + off / 3 : 0);
    return `<svg width="120" height="64" viewBox="0 0 120 64" aria-hidden="true"><rect x="${side === 'l' ? 14 : 96}" y="6" width="10" height="${f1(sd)}" fill="${inn ? 'var(--acc)' : 'var(--board)'}" stroke="var(--ink)"/><rect x="${inn ? (side === 'l' ? 26 : 8) : (side === 'l' ? 12 : 6)}" y="${inn ? f1(6 + sd - 8 - off / 3) : 42}" width="${inn ? 86 : 102}" height="7" fill="var(--front)" stroke="var(--ink)"/><text x="60" y="60" text-anchor="middle" font-size="9" fill="var(--mut)">yuxarıdan</text></svg>`; };
  const sideRow = f => `<div class="fitrow"><div><b>${FIT_N[f]}</b><div class="seg" role="group"><button type="button" data-act="fitSet" data-f="${f}" data-v="over" aria-pressed="${!on(f)}">Qapı üstündə</button><button type="button" data-act="fitSet" data-f="${f}" data-v="in" aria-pressed="${on(f)}">Qapı içində</button></div>
    ${on(f) ? `<div class="line sub"><span>Qapıdan öndə<br><span class="info">+ irəli, − geri</span></span>${mmIn('c.sideOff.' + f, (c.sideOff || {})[f] || 0, -40, 150, 'in-so-' + f, 'mm', FIT_N[f] + ' öndə')}</div>` : ''}</div>${plan(f)}</div>`;
  const hk = b.hw.hingeKinds || {};
  return `<div class="fld fitbox"><span>Qapı ilə korpusun birləşməsi<br><span class="info">sxemdə panelə toxunun — qapı onun üstünə oturur və ya içinə girir (panel ${fmt(tf)} mm irəli çıxır)</span></span>
    <svg class="fitsvg" viewBox="0 0 ${VW} ${VH}" width="100%" role="group" aria-label="Qapı birləşməsi sxemi">${svg}</svg>
    <div class="fitleg"><span><i class="sw0"></i>qapı üstündə (nakladnoy)</span><span><i class="sw1"></i>qapı içində (vkladnoy)</span></div>
    ${sideRow('l')}${sideRow('r')}
    <div class="seg fitseg" role="group">${['t', 'b'].concat(n > 1 ? ['m'] : []).map(f => `<button type="button" data-act="fitT" data-v="${f}" aria-pressed="${on(f)}">${FIT_N[f]}: ${on(f) ? 'içində' : 'üstündə'}</button>`).join('')}</div>
    <div class="row"><button type="button" class="btn ghost" data-act="fitAll" data-v="over">Hamısı üstündə</button><button type="button" class="btn ghost" data-act="fitAll" data-v="in">Hamısı içində</button></div>
    <p class="info" style="margin:0">Petlə: ${[['full', 'nakladnoy'], ['half', 'yarım-nakladnoy (ümumi arakəsmə)'], ['inset', 'vkladnoy']].filter(([k2]) => hk[k2]).map(([k2, l]) => l + ' ×' + hk[k2]).join(', ') || '—'}. ${on('m') ? 'Arakəsmələr irəli çıxır, qapılar aralarında.' : n > 1 ? 'Qonşu qapılar ümumi arakəsmənin üstünə yarı-yarı oturur.' : ''}</p></div>`;
}
const fitKeyOf = k => /^a?side:L$/.test(k || '') ? 'l' : /^a?side:R$/.test(k || '') ? 'r' : k === 'top' || k === 'rail:f' ? 't' : k === 'bottom' ? 'b' : /^a?part:/.test(k || '') ? 'm' : null;
function fitPartHTML(info) {
  const f = fitKeyOf(info.p.key), c = info.c, b = info.b;
  if (!f || b.isKupe || !b.parts.some(p => p.group === 'door' || p.group === 'drawer')) return '';
  const inn = c.fit[f] === 'in';
  return `<h4 class="ph4" data-tl="Qapıya görə">Qapı ilə birləşmə</h4>
    <div class="seg" role="group"><button type="button" data-act="fitSet" data-f="${f}" data-v="over" aria-pressed="${!inn}">Qapı üstündə (nakladnoy)</button><button type="button" data-act="fitSet" data-f="${f}" data-v="in" aria-pressed="${inn}">Qapı içində (vkladnoy)</button></div>
    ${inn && (f === 'l' || f === 'r') ? `<div class="line"><span>Qapıdan öndə<br><span class="info">+ irəli, − geri</span></span>${mmIn('c.sideOff.' + f, c.sideOff[f] || 0, -40, 150, 'in-pso-' + f, 'mm', 'Qapıdan öndə')}</div>` : ''}
    <p class="info" style="margin:0">${inn ? 'Panel fasad qalınlığı (' + fmt(b.mats.facade.t) + ' mm)' + ((f === 'l' || f === 'r') && c.sideOff[f] ? (c.sideOff[f] > 0 ? ' + ' : ' − ') + fmt(Math.abs(c.sideOff[f])) + ' mm' : '') + ' irəli çıxır, qapı onun içinə girir.' : 'Qapı panelin ön kənarını örtür.'}${f === 'l' || f === 'r' ? ' 3D-də bu paneli tutub önə-arxaya çəkmək olar.' : ''}</p>`;
}
function setFit(f, v) {
  const c = C(); if (!c) return;
  c.fit = Object.assign({ l: 'over', r: 'over', t: 'over', b: 'over', m: 'over' }, c.fit || {});
  if (f === '*') Object.keys(c.fit).forEach(k => { c.fit[k] = v; }); else c.fit[f] = v || (c.fit[f] === 'in' ? 'over' : 'in');
  afterEdit('c.fit', 'btn');
}
/* ---------- Sərbəst konstruksiya: panellər ---------- */
const FP_ICO = {
  soft: '<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="9" rx="4"/><path d="M8 13.5h.01M12 13.5h.01M16 13.5h.01" stroke-width="2.5"/></svg>',
  rect: '<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="1"/></svg>',
  stone: '<svg class="ico" viewBox="0 0 24 24"><rect x="2" y="9" width="20" height="5" rx="1"/><path d="M6 11l3-1M13 12l4-1"/></svg>',
  basin: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 9h18l-2 7a3 3 0 0 1-3 2H8a3 3 0 0 1-3-2z"/><path d="M12 5v4"/></svg>',
  circle: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>',
  oval: '<svg class="ico" viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="10" ry="6"/></svg>',
  dshape: '<svg class="ico" viewBox="0 0 24 24"><path d="M2 8h20a10 9 0 0 1-20 0z"/></svg>',
  ring: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 9a12 12 0 0 1 18 0l-4 3a7 7 0 0 0-10 0z"/></svg>',
  leg: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 4h16M9 4l2 16h2l2-16"/></svg>',
  tube: '<svg class="ico" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="18"/></svg>',
  brace: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 4l16 16M20 4L4 20"/></svg>',
  curve: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 8a13 13 0 0 1 18 0"/><path d="M5 11a10 10 0 0 1 14 0"/></svg>' };
// Yazı masası: tərəf, tumba, siyirmə, qanad, üst hissə, rəf sayı, üst qalınlığı; metal üçün profil, rəng, divar qalınlığı; laminat rəngləri
// Loft: rəflər arası məsafə (bərabər / fərdi) və alt dolabın hündürlüyü, dərinliyi
function loftGapsHTML(c) {
  const g = c.gen; if (g.t !== 'loft' || g.v === 'wall') return '';
  const fbY = (E.METAL_BY[g.fprof] || E.METAL_BY[g.prof] || {}).b || 25, y0 = E.loftY0(g, fbY);
  const y0h = `<div class="dims">${stepFld('c.gen.y0', 'Alt rəf yerdən', Math.round(y0), 10, fbY, 1000)}</div><p class="info" style="margin:0">Döşəmədən alt rəfin altına qədər; rəfin profilinin altında ${fmt(Math.round(y0 - fbY))} mm boşluq qalır${y0 - fbY < 1 ? ' (profil döşəmədədir)' : ''}.</p>`;
  if (E.LOFT_FIXED.includes(g.v) || g.v === 'hanger') return y0h;
  const pr = E.METAL_BY[g.prof] || {}, fb = (E.METAL_BY[g.fprof] || pr).b || 25, st = g.tk && g.tk !== 'none' ? 36 : 18, L = E.loftLevels(g, st, fb), cab = g.v === 'cabinet';
  const custom = g.gmode === 'custom';
  let h = y0h + `<div class="fld"><span>Rəflər arası məsafə<br><span class="info">aralıq — rəfin üstündən yuxarı rəfin profilinin altına qədər (nə sığır), aşağıdan yuxarı</span></span><div class="seg" role="group"><button type="button" data-act="loftGapMode" data-v="eq" aria-pressed="${!custom}">Bərabər</button><button type="button" data-act="loftGapMode" data-v="custom" aria-pressed="${custom}">Fərdi</button></div></div>`;
  if (custom) h += `<div class="dims">${L.gaps.map((gp, i) => i === L.gaps.length - 1
      ? `<div class="fld"><span>${i + 1}-ci aralıq (ən üst, qalan)</span><div class="info" style="padding:10px 0">${fmt(Math.round(gp))} mm</div></div>`
      : (cab && i === 0 ? stepFld('c.gen.ch', 'Dolabın hündürlüyü', Math.round(gp), 10, 80, 2600) : stepFld('c.gen.gaps.' + i, (i + 1) + '-ci aralıq', Math.round(gp), 10, 80, 2600))).join('')}</div>`
    + `<div class="row"><button type="button" class="btn ghost" data-act="loftGapMode" data-v="custom" data-reset="1">Bərabər böl (yenidən)</button></div>`;
  else if (cab) h += `<p class="info" style="margin:0">Dolabın hündürlüyünü dəyişmək üçün «Fərdi» seçin — 1-ci aralıq dolabdır (indi ${fmt(Math.round(L.gaps[0]))} mm).</p>`;
  if (cab) h += `<div class="dims">${stepFld('c.gen.cd', 'Dolabın dərinliyi', Math.round(E.loftCabDepth(g)), 10, 150, g.D)}</div><p class="info" style="margin:0">Rəfdən dayaz dolabda qapı içəri çəkilir (rəf ${fmt(g.D)} mm).</p>`;
  return h;
}
function deskOptsHTML(c) {
  const g = c.gen, v = g.v, metal = E.DESK_METAL.includes(v);
  const sg = (k, items, cur, vt) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([x, l]) => `<button type="button" data-set="c.gen.${k}"${vt ? ` data-vt="${vt}"` : ''} data-v="${x}" aria-pressed="${String(cur) === String(x)}">${l}</button>`).join('')}</div>`;
  const box = (title, info, body) => `<div class="fld"><span>${title}${info ? `<br><span class="info">${info}</span>` : ''}</span>${body}</div>`;
  const cnt = (k, label, val, mn, mx) => stepFld('c.gen.' + k, label, val, 1, mn, mx).replace('>mm<', '>əd.<');
  const isL = v === 'lamL' || v === 'mL', hasPed = ['lamPed', 'lamPed2', 'mPed', 'mHyb', 'mHyb2'].includes(v), hasTw = hasPed || v === 'lamTower' || v === 'mShelf', hasHt = ['lamTop', 'lamTower', 'mTop'].includes(v), hasN = ['lamTop', 'lamTower', 'mShelf', 'mTop'].includes(v);
  const knee = Math.round(E.deskKnee(g));
  let h = `<p class="info" style="margin:0">Standart: hündürlük 750 mm, dərinlik 600 mm, diz üçün boşluq ən azı 600 mm (indi <b${knee < 600 ? ' style="color:#c0392b"' : ''}>${fmt(knee)} mm</b>).</p>`;
  if (E.DESK_SIDED.includes(v)) h += box(isL ? 'Yan qanad hansı tərəfdədir' : v === 'lamTower' ? 'Qüllə hansı tərəfdədir' : v === 'mShelf' ? 'Rəf hansı tərəfdədir' : 'Tumba hansı tərəfdədir', '', sg('side', [['L', 'Solda'], ['R', 'Sağda']], g.side));
  const d = [];
  if (isL) d.push(stepFld('c.gen.L2', 'Qanadın uzunluğu', g.L2, 10, 600, 3000));
  if (hasTw) d.push(stepFld('c.gen.tw', v === 'lamTower' ? 'Qüllənin eni' : v === 'mShelf' ? 'Rəfin eni' : 'Tumbanın eni', g.tw, 10, 300, 700));
  if (hasPed) d.push(cnt('nd', 'Siyirmə sayı (tumbada)', g.nd, 1, 5));
  if (hasHt) d.push(stepFld('c.gen.ht', 'Ümumi hündürlük', g.ht, 10, 900, 2600));
  if (hasN) d.push(cnt('n', v === 'lamTop' ? 'Rəf sayı (hər bölmədə)' : 'Rəf sayı', g.n, 1, 6));
  if (d.length) h += `<div class="dims">${d.join('')}</div>`;
  if (!metal) h += box('Arxa panel (diz qabağı)', 'ayaqları örtür və masanı bərkidir', sg('mod', [[1, 'Var'], [0, 'Yox']], g.mod ? 1 : 0, 'int'));
  h += box('Üstün qalınlığı', 'qalınlaşdırma: altdan eyni materialdan zolaq yapışdırılır, kromka enli olur', sg('tk', [['none', '18 mm'], ['front', 'Ön kənar 36 mm'], ['perim', 'Bütün kənarlar 36 mm']], g.tk));
  if (metal) { const profs = E.METAL.filter(m => !m.strip && !m.rod).map(m => [m.id, m.id]);
    h += box('Ayaq profili', 'loft masalarda adətən 40×20, 40×40 və ya 60×30', sg('prof', profs, g.prof))
      + box('Çərçivə profili (üstün altında)', 'ayaq profilindən enli ola bilməz', sg('fprof', profs, g.fprof))
      + `<div class="fld"><span>Metalın rəngi (toz boya)</span><div class="seg" role="group" style="flex-wrap:wrap">${METAL_FINS().map(k => finBtn('data-set="c.gen.fin"', k, g.fin === k)).join('')}</div></div>`
      + `<div class="fld"><span>Profilin divar qalınlığı</span>${wallSeg('data-set="c.gen.ws"', g.prof, g.ws)}</div>`; }
  const sw = (act, cur) => `${decPick(act, cur)}`;
  h += box(metal ? 'Üstün laminatı (rəngi)' : 'Üst və siyirmə fasadları', 'indi: ' + esc(E.matById(S, c.facade).name), sw('loftDecor', c.facade));
  if (!metal || v === 'mPed' || v === 'mHyb' || v === 'mHyb2') h += box(metal ? 'Tumbanın korpusu' : 'Korpus (yanlar, arxa panel, tumba)', 'indi: ' + esc(E.matById(S, c.body).name), sw('deskBody', c.body));
  return h;
}
// TV divarında qapılar: hər yuvaya növ (yox, LDSP, xonça, şüşə, alüminium) və açılış; şüşə / profil seçimi
function tvDoorRows(g, rows) {
  const opt = (items, cur) => items.map(([v, l]) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  return `<div class="tvdr">${rows.map(([k, label]) => { const q = (g.dr || {})[k] || { s: 'none', o: '' }, gl = q.s === 'glass' || q.s === 'alu' || q.s === 'win';
    return `<div class="tvdrow${q.s === 'none' ? ' off' : ''}"><span class="tvdl">${label}</span>
      <select class="inp" data-k="c.gen.dr.${k}.s" aria-label="${esc(label)}: qapının növü">${opt(Object.entries(E.TVD_STY), q.s)}</select>
      ${q.s !== 'none' ? `<select class="inp" data-k="c.gen.dr.${k}.o" aria-label="${esc(label)}: açılış">${opt([['', 'Açılış: avtomatik']].concat(Object.entries(E.TVD_OPEN)), q.o)}</select><select class="inp" data-k="c.gen.dr.${k}.hp" aria-label="${esc(label)}: tutacağın yeri">${opt(HP_OPTS.map(([v, l]) => [v, 'Tutacaq: ' + l.toLowerCase()]), q.hp || '')}</select>` : ''}
      ${gl ? `<select class="inp" data-k="c.gen.dr.${k}.gl" aria-label="${esc(label)}: şüşə">${opt([['', q.s === 'alu' ? 'Şüşə: matlı' : 'Şüşə: şəffaf']].concat(E.GLASS_TYPES), q.gl)}</select>` : ''}
      ${q.s === 'alu' ? `<select class="inp" data-k="c.gen.dr.${k}.pc" aria-label="${esc(label)}: profilin rəngi">${opt(E.PROF_COLORS.map(x => [x[0], 'Profil: ' + x[1]]), q.pc)}</select><select class="inp" data-k="c.gen.dr.${k}.pw" aria-label="${esc(label)}: profilin eni">${opt(E.PROF_W.map(x => [x[0], x[1]]), q.pw)}</select>` : ''}</div>`; }).join('')}</div>`;
}
function tvDoorsHTML(g, zone) {
  if (zone === 't') return `<div class="fld"><span>Qapılar</span>${tvDoorRows(g, Array.from({ length: g.nd }, (_, i) => ['t' + i, (i + 1) + '-ci qapı']))}</div>`;
  const n = zone === 'v' ? g.ns : g.nc, whole = ((g.dr || {})[zone] || {}).s !== 'none';
  return `<div class="fld"><span>Qapılar<br><span class="info">bütöv qapı (yuxarıdan aşağı) və ya istədiyiniz rəf aralığına ayrıca qapı; «Qapı yoxdur» — silinir</span></span>${tvDoorRows(g, [[zone, 'Bütöv qapı (bütün hündürlükdə)']])}${whole ? '' : tvDoorRows(g, Array.from({ length: n + 1 }, (_, j) => [zone + j, (j + 1) + '-ci aralıq' + (j === 0 ? ' (aşağı)' : j === n ? ' (yuxarı)' : '')]))}</div>`;
}
// TV divarı (simmetrik): kənar dolablar, yan rəflər, orta hissə (üst dolab + TV paneli), alt tumba
function tvSymHTML(c) {
  const g = c.gen, Z = E.tvSymZones(g), led = E.tvSymLed(g);
  const cnt = (k, label, val, mn, mx) => stepFld('c.gen.' + k, label, val, 1, mn, mx).replace('>mm<', '>əd.<');
  const part = (k, title, on, body) => `<div class="tvmp${on ? '' : ' off'}"><div class="line"><b>${title}</b><button type="button" class="sw" role="switch" aria-checked="${on}" data-toggle="c.gen.${k}" aria-label="${esc(title)}"></button></div>${on ? body : ''}</div>`;
  const bar = [['Dolab', Z.oc, '#cfcac0'], ['Rəflər', Z.tw, '#f3e3c3'], ['TV', Z.cw, '#e9e9e9'], ['Rəflər', Z.tw, '#f3e3c3'], ['Dolab', Z.oc, '#cfcac0']].filter(q => q[1] > 0);
  const rowsB = []; let k = 0; Z.secs.forEach((q, si) => { const nm = Z.secs.length === 3 ? ['sol rəfin altı', 'orta', 'sağ rəfin altı'][si] : 'orta'; for (let j = 0; j < q.n; j++, k++) rowsB.push(['b' + k, (k + 1) + '-ci qapı (' + nm + ')']); });
  const cells = (z, n, nm) => { const whole = ((g.dr || {})[z] || {}).s !== 'none'; return `<div class="fld"><span>${nm}: qapılar<br><span class="info">bütöv və ya istədiyiniz rəf aralığına</span></span>${tvDoorRows(g, [[z, 'Bütöv qapı (bütün hündürlükdə)']])}${whole ? '' : tvDoorRows(g, Array.from({ length: n + 1 }, (_, j) => [z + j, (j + 1) + '-ci aralıq' + (j === 0 ? ' (aşağı)' : j === n ? ' (yuxarı)' : '')]))}</div>`; };
  return `<div class="tvmbar" aria-hidden="true">${bar.map(([l, w, col]) => `<span style="flex:${w};background:${col};color:#333">${l}<br>${fmt(w)}</span>`).join('')}</div>
    <div class="dims">${stepFld('c.gen.W', 'Ümumi en (divar boyu)', g.W, 10, 1800, 6000)}${stepFld('c.gen.H', 'Hündürlük (tavana qədər)', g.H, 10, 1500, 3200)}</div>
    <p class="info" style="margin:0">Orta (TV) hissə = ümumi en − dolablar − rəflər = <b>${fmt(Z.cw)} mm</b>.</p>
    <div class="tvmp"><b>Alt tumba (bütün en boyu)</b><div class="dims">${stepFld('c.gen.bh', 'Tumbanın hündürlüyü (sokolla)', g.bh, 10, 300, 1000)}${stepFld('c.gen.pl', 'Sokol', g.pl, 10, 0, 200)}${stepFld('c.gen.D', 'Dərinlik (tumba, dolablar)', g.D, 10, 300, 700)}</div>
      <div class="fld"><span>Qapılar<br><span class="info">bölmələr ən çox 600 mm-lik qapılara bölünür</span></span>${tvDoorRows(g, rowsB)}</div></div>
    ${part('tow', 'Yan açıq rəflər (işıqlı)', g.tow, `<div class="dims">${stepFld('c.gen.tw', 'Hər birinin eni', g.tw, 10, 300, 1200)}${cnt('ns', 'Rəf sayı', g.ns, 0, 10)}${stepFld('c.gen.ud', 'Dərinlik (rəflər, üst dolab)', g.ud, 10, 200, 600)}</div>${cells('l', g.ns, 'Sol rəflər')}${cells('r', g.ns, 'Sağ rəflər')}`)}
    ${part('top', 'TV-nin üstündə dolab', g.top, `<div class="dims">${stepFld('c.gen.th', 'Hündürlüyü', g.th, 10, 250, 900)}${cnt('nt', 'Qapı sayı', g.nt, 1, 6)}</div><div class="fld"><span>Qapılar</span>${tvDoorRows(g, Array.from({ length: g.nt }, (_, i) => ['u' + i, (i + 1) + '-ci qapı']))}</div>`)}
    ${part('panel', 'TV arxa paneli', g.panel, '')}
    ${part('out', 'Kənarlarda hündür dolablar', g.out, `<div class="dims">${stepFld('c.gen.oc', 'Hər birinin eni', g.oc, 10, 300, 1000)}${cnt('no', 'İçində rəf sayı', g.no, 0, 10)}</div><div class="fld"><span>Qapılar</span>${tvDoorRows(g, [['oL', 'Sol dolab'], ['oR', 'Sağ dolab']])}</div>`)}
    <div class="line"><span>LED işıq<br><span class="info">yan rəflərin altında${led ? ' — ' + String(led).replace('.', ',') + ' m, hesaba düşür' : ''}</span></span><button type="button" class="sw" role="switch" aria-checked="${!!g.led}" data-toggle="c.gen.led" aria-label="LED işıq"></button></div>
    <div class="fld"><span>Rəng (qapılar, TV paneli)<br><span class="info">indi: ${esc(E.matById(S, c.facade).name)}</span></span>${decPick('loftDecor', c.facade)}</div>
    <div class="fld"><span>Korpus rəngi (yanlar, rəflər)<br><span class="info">indi: ${esc(E.matById(S, c.body).name)}</span></span>${decPick('deskBody', c.body)}</div>`;
}
// TV divarı: hər hissə ayrıca — reyka, TV paneli, asma tumba, vitrin, penal; aç/bağla, ölçü, say, rəng
function tvMediaHTML(c) {
  const g = c.gen, Z = E.tvMediaZones(g), led = E.tvMediaLed(g);
  const sg = (k, items, cur, vt) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([x, l]) => `<button type="button" data-set="c.gen.${k}"${vt ? ` data-vt="${vt}"` : ''} data-v="${x}" aria-pressed="${String(cur) === String(x)}">${l}</button>`).join('')}</div>`;
  const cnt = (k, label, val, mn, mx) => stepFld('c.gen.' + k, label, val, 1, mn, mx).replace('>mm<', '>əd.<');
  const sw = (k, cur) => `${decPick('tvmMat', cur, k)}`;
  const part = (k, title, on, body) => `<div class="tvmp${on ? '' : ' off'}"><div class="line"><b>${title}</b><button type="button" class="sw" role="switch" aria-checked="${on}" data-toggle="c.gen.${k}" aria-label="${esc(title)}"></button></div>${on ? body : ''}</div>`;
  const bar = [['Reyka', Z.sw, '#b98a5a'], ['TV zonası', Z.pw, '#e9e1d4'], ['Vitrin', Z.vw, '#2a2b2e'], ['Penal', Z.cw, '#a87b52']].filter(q => q[1] > 0);
  const ord = g.side === 'L' ? bar.slice().reverse() : bar;
  return `<div class="tvmbar" aria-hidden="true">${ord.map(([l, w, col]) => `<span style="flex:${w};background:${col};color:${/#2a|#a8|#b9/.test(col) ? '#fff' : '#333'}">${l}<br>${fmt(w)}</span>`).join('')}</div>
    <div class="dims">${stepFld('c.gen.W', 'Ümumi en (divar boyu)', g.W, 10, 1200, 6000)}${stepFld('c.gen.H', 'Hündürlük (vitrin, penal, reyka)', g.H, 10, 1500, 3200)}</div>
    <p class="info" style="margin:0">TV zonası = ümumi en − reyka − vitrin − penal = <b>${fmt(Z.pw)} mm</b>. Hissələri söndürmək, yerini dəyişmək olar.</p>
    <div class="fld"><span>Vitrin və penal hansı tərəfdədir</span>${sg('side', [['R', 'Sağda'], ['L', 'Solda']], g.side)}</div>
    ${part('slat', 'Reyka panel', g.slat, `<div class="dims">${stepFld('c.gen.sw', 'Reyka zonasının eni', g.sw, 10, 200, 1500)}</div>${slatOptsHTML(g, Z.sw)}`)}
    ${part('panel', 'TV arxa paneli', g.panel, `<div class="dims">${stepFld('c.gen.ph', 'Panelin hündürlüyü', g.ph, 10, 300, 2400)}${stepFld('c.gen.py', 'Döşəmədən aşağı ucu', g.py, 10, 0, 2500)}</div>`)}
    <div class="tvmp"><b>Asma tumba</b><div class="dims">${stepFld('c.gen.tl', 'Tumbanın eni', g.tl, 10, 600, 6000)}${stepFld('c.gen.th', 'Tumbanın hündürlüyü', g.th, 10, 200, 800)}${stepFld('c.gen.D', 'Tumbanın dərinliyi', g.D, 10, 250, 700)}${stepFld('c.gen.ty', 'Döşəmədən hündürlük', g.ty, 10, 0, 1200)}${cnt('nd', 'Bölmə (qapı) sayı', g.nd, 1, 6)}</div>${tvDoorsHTML(g, 't')}</div>
    ${part('vit', 'Vitrin (işıqlı rəflər)', g.vit, `<div class="dims">${stepFld('c.gen.vw', 'Vitrinin eni', g.vw, 10, 200, 1200)}${cnt('ns', 'Rəf sayı', g.ns, 0, 10)}</div>${tvDoorsHTML(g, 'v')}<div class="fld"><span>Vitrinin karkası və rəfləri<br><span class="info">indi: ${esc(E.matById(S, g.vmat).name)}</span></span>${sw('vmat', g.vmat)}</div>`)}
    ${part('col', 'Penal', g.col, `<div class="dims">${stepFld('c.gen.cw', 'Penalın eni', g.cw, 10, 200, 1200)}${cnt('nc', 'İçində rəf sayı', g.nc, 0, 10)}</div>${tvDoorsHTML(g, 'p')}`)}
    ${g.vit || g.col ? `<div class="dims">${stepFld('c.gen.kd', 'Vitrin və penalın dərinliyi', g.kd, 10, 150, 700)}</div>` : ''}
    ${g.vit && g.col ? `<div class="fld"><span>Vitrin və penalın yığılması<br><span class="info">bitişik: aralarında bir ortaq yan — lövhəyə qənaət, aralıq yox; ayrıca: iki qutu, ayrı daşınır və quraşdırılır</span></span>${sg('share', [[0, 'Ayrıca (iki yan)'], [1, 'Bitişik (ortaq yan)']], g.share ? 1 : 0, 'int')}</div>
      ${(() => { const sh = !!g.share, tv = sh ? (g.ctop === 'over' ? 'shOver' : g.ctop || 'in') : (g.ctop === 'shOver' ? 'over' : g.ctop === 'shIn' ? 'in' : g.ctop || 'in'), bv = sh ? (g.cbot === 'under' ? 'shUnder' : g.cbot || 'in') : (g.cbot === 'shUnder' ? 'under' : g.cbot === 'shIn' ? 'in' : g.cbot || 'in');
        return `<div class="fld"><span>Üst panel<br><span class="info">${sh ? 'ortaq: vitrin və penalın üstü bir lövhədir' : 'hər qutunun öz üst paneli'}</span></span>${sg('ctop', sh ? [['in', 'Ayrı-ayrı, içinə (standart)'], ['shIn', 'Ortaq, içinə vurulur'], ['shOver', 'Ortaq, yanların üstündən']] : [['in', 'Yanların arasında (standart)'], ['over', 'Yanların üstündə']], tv)}</div>
        <div class="fld"><span>Alt panel</span>${sg('cbot', sh ? [['in', 'Ayrı-ayrı, içinə (standart)'], ['shIn', 'Ortaq, içinə girir'], ['shUnder', 'Ortaq, yanların altında']] : [['in', 'Yanların arasında (standart)'], ['under', 'Yanların altında']], bv)}</div>`; })()}` : ''}
    <div class="line"><span>LED işıq<br><span class="info">TV panelinin arxası + vitrin rəflərinin altı${led ? ' — ' + String(led).replace('.', ',') + ' m, hesaba düşür' : ''}</span></span><button type="button" class="sw" role="switch" aria-checked="${!!g.led}" data-toggle="c.gen.led" aria-label="LED işıq"></button></div>
    <div class="fld"><span>Taxta hissələr (reyka, tumbanın üstü, penal)<br><span class="info">indi: ${esc(E.matById(S, g.wmat).name)}</span></span>${sw('wmat', g.wmat)}</div>
    <div class="fld"><span>Tumba qapıları və TV paneli<br><span class="info">indi: ${esc(E.matById(S, c.facade).name)} — «Fasad» rəngi</span></span>${decPick('loftDecor', c.facade)}</div>`;
}
// reyka: en, ara, düzülüş, arxalıq; sxem (ölçülərlə) — şəkildəki kimi
function slatOptsHTML(g, sw) {
  const L = E.slatLayout(g, sw), SP = E.slatSpan(g, g.H), H = SP.len, k = Math.min(300 / sw, 1), Wd = Math.round(sw * k), d1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const hk = 60 / g.H, yT = 30 + SP.rt * hk, hS = Math.max(4, H * hk);
  const sg = (kk, items, cur, vt) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([x, l]) => `<button type="button" data-set="c.gen.${kk}"${vt ? ` data-vt="${vt}"` : ''} data-v="${x}" aria-pressed="${String(cur) === String(x)}">${l}</button>`).join('')}</div>`;
  const sw2 = (kk, cur) => `${decPick('tvmMat', cur, kk)}`;
  const wc = (E.decorById(g.wmat) || {}).color || '#b98a5a', bc = g.back ? (E.decorById(g.bmat) || {}).color || '#222' : '#eee';
  const svg = `<svg class="slatsk" viewBox="-10 0 ${Wd + 20} 92" width="${Wd + 20}" height="92" aria-hidden="true"><line x1="0" y1="10" x2="${Wd}" y2="10" stroke="#333" stroke-width="1"/><line x1="0" y1="5" x2="0" y2="15" stroke="#333"/><line x1="${Wd}" y1="5" x2="${Wd}" y2="15" stroke="#333"/><text x="${Wd / 2}" y="24" text-anchor="middle" font-size="11" font-weight="700">${d1(sw / 1000)} m</text><rect x="0" y="30" width="${Wd}" height="60" fill="${bc}"/>${L.xs.map(x => `<rect x="${((x - L.rw / 2) * k).toFixed(1)}" y="${yT.toFixed(1)}" width="${Math.max(1, L.rw * k).toFixed(1)}" height="${hS.toFixed(1)}" fill="${wc}" stroke="rgba(0,0,0,.25)" stroke-width=".5"/>`).join('')}</svg>`;
  return `<div class="slatbox">${svg}<p class="info" style="margin:0"><b>${L.n} reyka</b> × ${fmt(L.rw)} mm, uzunluğu ${fmt(H)} mm — cəmi ${d1(L.n * H / 1000)} m; aralar ${d1(L.gap)} mm${L.edge > 0.5 ? ', kənarlarda ' + d1(L.edge) + ' mm' : ''}</p></div>
    <div class="dims">${stepFld('c.gen.rw', 'Reykanın eni', g.rw, 5, 20, 120)}${stepFld('c.gen.rg', 'Reykalar arası', g.rg, 5, 5, 100)}</div>
    <div class="fld"><span>Reykanın profili</span>${sg('rp', Object.entries(E.SLAT_PROF), g.rp || 'flat')}</div>
    <div class="fld"><span>Reykalar necə düzülür</span>${sg('ra', [['c', 'Ortada (kənarlarda bərabər boşluq)'], ['e', 'Kənardan kənara (ara bərabər bölünür)']], g.ra)}</div>
    <div class="line"><span>Arxalıq (reykaların arxasında lövhə)<br><span class="info">aralarda görünən fon — adətən qara və ya tünd</span></span><button type="button" class="sw" role="switch" aria-checked="${!!g.back}" data-toggle="c.gen.back" aria-label="Arxalıq"></button></div>
    ${g.back ? `<div class="dims">${stepFld('c.gen.rt', 'Yuxarıda reykasız zolaq', g.rt || 0, 10, 0, 2000)}${stepFld('c.gen.rb', 'Aşağıda reykasız zolaq', g.rb || 0, 10, 0, 2000)}</div>
    <div class="row">${[[0, 'Tavana qədər'], [100, '100'], [200, '200'], [300, '300']].map(([v, l]) => `<button type="button" class="btn ghost" data-set="c.gen.rt" data-vt="num" data-v="${v}" aria-pressed="${(g.rt || 0) === v}" style="min-height:34px">${v ? 'Yuxarıda ' + l + ' mm boş' : 'Reyka yuxarıya qədər'}</button>`).join('')}</div>
    <div class="fld"><span>Arxalığın rəngi<br><span class="info">indi: ${esc(E.matById(S, g.bmat).name)}</span></span>${sw2('bmat', g.bmat)}</div>` : ''}`;
}
function slatHTML(c) {
  const g = c.gen, sw = (kk, cur) => `${decPick('tvmMat', cur, kk)}`;
  return `<div class="dims">${stepFld('c.gen.W', 'En (reyka zonası)', g.W, 10, 60, 6000)}${stepFld('c.gen.H', 'Hündürlük (reykanın uzunluğu)', g.H, 10, 300, 3200)}</div>
    ${slatOptsHTML(g, g.W)}
    <div class="fld"><span>Reykaların rəngi<br><span class="info">indi: ${esc(E.matById(S, g.wmat).name)}</span></span>${sw('wmat', g.wmat)}</div>`;
}
function genThumb(g, v) {
  const c = E.normCabinet({ kind: 'free', panels: E.genPanels(Object.assign({}, g, g.t === 'hall' || g.t === 'van' || g.t === 'tru' || g.t === 'lau' || g.t === 'bed' || g.t === 'wic' || g.t === 'shop' ? E.GEN[g.t].vdef[v] : {}, { v })) }, S), b = E.build(c, S), fp = E.frontPrims(b, { compact: true }), pen = svgPen();
  layoutFront(fp, 120, 92, pen, { compact: true, scale: 0.5 });
  return `<svg viewBox="0 0 120 92" width="120" height="92" aria-hidden="true">${pen.out.join('')}</svg>`;
}
// qapı/siyirmə fasadı olan istənilən nümunədə: material (MDF də) və «xonça» — klassik CNC frez naxışı (+ qızılı patina)
function facOptsHTML(c) {
  const g = c.gen; let fac; try { fac = E.genPanels(g).filter(p => p.fac); } catch (e) { fac = []; } if (!fac.length) return '';
  const nD = fac.filter(p => p.hw === 'door' || !/Siyirmə/.test(p.name)).length, nS = fac.length - nD;
  const what = [nD ? nD + ' qapı' : '', nS ? nS + ' siyirmə üzü' : ''].filter(Boolean).join(' + ');
  const cur = g.dmat ? E.matById(S, g.dmat) : E.matById(S, c.facade);
  // kataloq (yuxarıdakı rənglər kimi «Dəyiş») + tez seçim: nümunənin rəngi və MDF fasadlar
  const sw = `${decPick('genDmat', g.dmat || c.facade)}<div class="seg wrap" role="group" aria-label="Tez seçim" style="margin-top:6px"><button type="button" data-act="genDmat" data-v="" aria-pressed="${!g.dmat}">Nümunənin rəngi (standart)</button>${E.MDF_FACADES.map(d => `<button type="button" data-act="genDmat" data-v="${d.id}" aria-pressed="${g.dmat === d.id}">${esc(d.name)}</button>`).join('')}</div>`;
  const big = fac.reduce((a, p) => (p.w * p.h > a.w * a.h ? p : a), fac[0]), pw = big.w, ph = big.h, xon = g.dsty === 'xonca', mdf = /^mdf/.test(cur.id || '');
  let h = `<div class="fld"><span>Qapı fasadlarının materialı<br><span class="info">${what} · indi: ${esc(cur.name)}${mdf ? ' — kvadrat metrlə hesablanır, kromka yoxdur' : ''}</span></span>${sw}</div>
    <div class="fld"><span>Fasadın üzü</span><div class="seg" role="group"><button type="button" data-set="c.gen.dsty" data-v="flat" aria-pressed="${!xon}">Düz</button><button type="button" data-set="c.gen.dsty" data-v="xonca" aria-pressed="${xon}">Xonça (CNC frez)</button></div></div>`;
  if (xon) {
    const groups = [...new Set(E.CNC.map(x => x.g))];
    h += groups.map(gr => `<div class="pgrp"><span class="info">${gr}</span><div class="pats">${E.CNC.filter(x => x.g === gr).map(x => `<button type="button" class="pat" data-set="c.gen.dpat" data-v="${x.id}" aria-pressed="${g.dpat === x.id}" aria-label="${esc(x.name)}">${cncSvg({ p: x.id, f: Math.min(g.df || S.frameW, Math.min(pw, ph) / 5), s: thumbStep(x.id, E.cncStepOf(x.id, 0, S), pw) }, pw, ph, 54, 72)}<span>${esc(x.name)}</span></button>`).join('')}</div></div>`).join('')
      + `<div class="dims">${stepFld('c.gen.df', 'Naxış kənardan (0 = standart ' + S.frameW + ')', g.df || 0, 5, 0, 300)}</div>
      <div class="line"><span>Qızılı patina<br><span class="info">yivlər qızılı rənglə boyanır («qızılı xonça»)</span></span><button type="button" class="sw" role="switch" aria-checked="${!!g.gold}" data-toggle="c.gen.gold" aria-label="Qızılı patina"></button></div>
      ${mdf ? '' : `<p class="info" style="margin:0">Xonça adətən MDF membran fasadda edilir. <button type="button" class="btn ghost" data-act="genDmat" data-v="mdf-membran" style="min-height:32px;padding:0 8px">MDF membran seç</button></p>`}`;
  }
  return h;
}
// Giriş dolabı: sütunlar (dolab / niş / komod / rəflər) — hər birinin eni və içi, antresol, qapılar, materiallar
// sütun silinəndə / yerini dəyişəndə qapı seçimləri (güzgü, şüşə …) sütunla birlikdə köçür
function hallDrMap(dr, f) { const o = {}; Object.keys(dr || {}).forEach(k => { const m = /^c(\d+)([a-z]\d+)$/.exec(k); if (!m) return; const n = f(+m[1]); if (n >= 0) o['c' + n + m[2]] = dr[k]; }); return o; }
function hallHTML(c) {
  const g = c.gen, cols = g.cols || [], I = E.hallInfo(g);
  const P0 = i => 'c.gen.cols.' + i + '.';
  const cnt = (k, label, val, mn, mx) => stepFld(k, label, val, 1, mn, mx).replace('>mm<', '>əd.<');
  const sel = (k, items, cur, lab) => `<select class="inp" data-k="${k}" aria-label="${esc(lab)}">${Object.entries(items).map(([v, l]) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const tg = (k, on, lab) => `<div class="line"><span>${lab}</span><button type="button" class="sw" role="switch" aria-checked="${!!on}" data-toggle="${k}" aria-label="${esc(lab)}"></button></div>`;
  const sg = (k, items, cur) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([x, l]) => `<button type="button" data-set="${k}" data-vt="int" data-v="${x}" aria-pressed="${String(cur) === String(x)}">${l}</button>`).join('')}</div>`;
  const sw = (kk, cur) => `${decPick('tvmMat', cur, kk)}`;
  const COLC = { wd: '#cfcac0', nic: '#f3e3c3', drw: '#d9d2c4', opn: '#e9e9e9' };
  const nb = q => q.w > 650 ? 2 : 1;
  const card = (q, i) => {
    let h = `<div class="tvmp hallc"><div class="line"><b>${i + 1}. ${esc(E.HALL_K[q.k])}</b><span class="row" style="gap:4px">
      <button type="button" class="btn ghost" data-act="hallMv" data-i="${i}" data-v="-1" aria-label="Sola"${i ? '' : ' disabled'}>←</button><button type="button" class="btn ghost" data-act="hallMv" data-i="${i}" data-v="1" aria-label="Sağa"${i < cols.length - 1 ? '' : ' disabled'}>→</button>
      <button type="button" class="btn ghost" data-act="hallDel" data-i="${i}" aria-label="Sütunu sil"${cols.length > 1 ? '' : ' disabled'}>✕</button></span></div>
      <div class="dims"><label class="fld"><span>Növü</span>${sel(P0(i) + 'k', E.HALL_K, q.k, 'Sütunun növü')}</label>${stepFld(P0(i) + 'w', 'Eni', q.w, 10, 250, 1600)}</div>`;
    if (q.k === 'wd') { h += `<div class="fld"><span>Qapı sayı</span>${sg(P0(i) + 'n', [[1, '1'], [2, '2'], [3, '3']], q.n)}</div>
      <div class="dims">${stepFld(P0(i) + 'bd', 'Altda siyirmə (0 — yoxdur)', q.bd, 10, 0, 700)}</div>
      <div class="fld"><span>İçi</span><div class="seg" role="group" style="flex-wrap:wrap">${Object.entries(E.HALL_IN).map(([k, l]) => `<button type="button" data-set="${P0(i)}in" data-v="${k}" aria-pressed="${q.in === k}">${esc(l)}</button>`).join('')}</div></div>
      <div class="fld"><span>Qapılar<br><span class="info">güzgü üçün: «Alüminium profil + şüşə» və ya «Şüşə» → Güzgü</span></span>${tvDoorRows(g, Array.from({ length: q.n }, (_, j) => ['c' + i + 'd' + j, (j + 1) + '-ci qapı']))}</div>`; }
    if (q.k === 'nic') { h += `<div class="dims"><label class="fld"><span>Arxalıq</span>${sel(P0(i) + 'back', E.HALL_BACK, q.back, 'Arxalıq')}</label><label class="fld"><span>Oturacaq</span>${sel(P0(i) + 'bb', E.HALL_BENCH, q.bb, 'Oturacaq')}</label></div>
      <div class="dims">${q.bb !== 'none' ? stepFld(P0(i) + 'bh', q.bb === 'cons' ? 'Konsolun hündürlüyü' : 'Oturacağın hündürlüyü', q.bh, 10, 300, 1100) : ''}${cnt(P0(i) + 'nh', 'Qarmaq sayı', q.nh, 0, 12)}${stepFld(P0(i) + 'uc', 'İçində üst dolab (0 — yoxdur)', q.uc, 10, 0, 900)}</div>
      ${tg(P0(i) + 'sh', q.sh, 'Qarmaqların üstündə rəf')}${q.bb !== 'none' && q.bb !== 'cons' ? tg(P0(i) + 'cush', q.cush, 'Yumşaq oturacaq (döşək)') : ''}${tg(P0(i) + 'led', q.led, 'LED işıq (nişin yuxarısında)')}${q.back !== 'soft' ? tg(P0(i) + 'mir', q.mir, 'Güzgü (arxa divarda)') : ''}
      ${q.uc ? `<div class="fld"><span>Üst dolabın qapıları</span>${tvDoorRows(g, Array.from({ length: nb(q) }, (_, j) => ['c' + i + 'u' + j, (j + 1) + '-ci qapı']))}</div>` : ''}
      ${q.bb === 'door' ? `<div class="fld"><span>Oturacaq qutusunun qapıları</span>${tvDoorRows(g, Array.from({ length: nb(q) }, (_, j) => ['c' + i + 'e' + j, (j + 1) + '-ci qapı']))}</div>` : ''}`; }
    if (q.k === 'drw') h += `<div class="dims">${stepFld(P0(i) + 'h', 'Hündürlüyü', q.h, 10, 300, 1500)}${cnt(P0(i) + 'n', 'Siyirmə sayı', q.n, 1, 6)}</div>`;
    if (q.k === 'opn') h += `<div class="dims">${cnt(P0(i) + 'ns', 'Rəf sayı', q.ns, 1, 10)}</div>${tg(P0(i) + 'rnd', q.rnd, 'Rəflərin küncləri oval')}`;
    if (q.k !== 'opn') h += tg(P0(i) + 'dc', q.dc, 'Siyirmə fasadlarına da xonça (CNC naxışı)');
    if (g.top) { h += tg(P0(i) + 'tp', q.tp, 'Üstündə antresol');
      if (q.tp) h += `<div class="fld"><span>Antresol qapıları</span>${tvDoorRows(g, Array.from({ length: q.k === 'wd' ? q.n : nb(q) }, (_, j) => ['c' + i + 't' + j, (j + 1) + '-ci qapı']))}</div>`; }
    return h + '</div>'; };
  const slat = cols.some(q => q.k === 'nic' && q.back === 'slat'), soft = cols.some(q => q.k === 'nic' && q.back === 'soft');
  return `<div class="tvmbar" aria-hidden="true">${cols.map(q => `<span style="flex:${q.w};background:${COLC[q.k]};color:#333">${esc(E.HALL_K[q.k].replace(/ \(.*\)/, ''))}<br>${fmt(q.w)}</span>`).join('')}</div>
    <div class="dims">${stepFld('c.gen.W', 'Ümumi en', g.W, 10, 600, 6000)}${stepFld('c.gen.H', 'Hündürlük (tavana qədər)', g.H, 10, 1800, 3000)}${stepFld('c.gen.D', 'Dərinlik', g.D, 10, 300, 800)}${stepFld('c.gen.pl', 'Sokol', g.pl, 10, 0, 200)}${stepFld('c.gen.top', 'Antresol (0 — yoxdur)', g.top, 10, 0, 900)}</div>
    ${cols.length > 1 ? `<div class="line"><span>Qonşu sütunlarda ortaq yan<br><span class="info">iki yan əvəzinə bir — lövhəyə qənaət, sütunlar sıx birləşir</span></span><button type="button" class="sw" role="switch" aria-checked="${!!g.share}" data-toggle="c.gen.share" aria-label="Ortaq yan"></button></div>` : ''}
    <p class="info" style="margin:0">Ümumi eni dəyişəndə sütunlar mütənasib dəyişir; sütunun enini dəyişəndə ümumi en özü hesablanır.${I.hooks ? ' Qarmaq: ' + I.hooks + ' əd.' : ''}${I.led ? ' · LED: ' + String(I.led).replace('.', ',') + ' m' : ''}${I.soft ? ' · Yumşaq panel: ' + String(I.soft).replace('.', ',') + ' m²' : ''}</p>
    ${cols.map(card).join('')}
    <div class="fld"><span>Sütun əlavə et</span><div class="row" style="flex-wrap:wrap">${Object.entries(E.HALL_K).map(([k, l]) => `<button type="button" class="btn" data-act="hallAdd" data-v="${k}"${cols.length >= 8 ? ' disabled' : ''}>+ ${esc(l.replace(/ \(.*\)/, ''))}</button>`).join('')}</div></div>
    ${slat ? `<div class="fld"><span>Reykaların rəngi</span>${sw('wmat', g.wmat)}</div><div class="fld"><span>Reyka arxalığının rəngi</span>${sw('bmat', g.bmat)}</div>` : ''}
    ${soft || cols.some(q => q.k === 'nic' && (q.bb === 'pouf' || (q.cush && !['none', 'cons'].includes(q.bb)))) ? `<div class="tvmp"><b>Parça (pufik, döşək, yumşaq panellər)</b>${fabHTML('hallFab', g.ft, g.fc)}<p class="info" style="margin:0">Parça detalları üzlükçüdə hazırlanır — kəsim siyahısına düşmür; hesabda parça m² ilə və iş ayrıca yazılır.</p></div>` : ''}
    <div class="fld"><span>Fasad rəngi (qapılar, siyirmələr)<br><span class="info">indi: ${esc(E.matById(S, c.facade).name)}</span></span>${decPick('loftDecor', c.facade)}</div>
    <div class="fld"><span>Korpus rəngi<br><span class="info">indi: ${esc(E.matById(S, c.body).name)}</span></span>${decPick('deskBody', c.body)}</div>`;
}
// Moydadır: ölçülər, montaj, tumba, üstlük (daş), çanaq, kran, güzgü, yan şkaf
function vanHTML(c) {
  const g = c.gen, G = E.vanGeo(Object.assign({}, g, E.vanNorm(g, S, g.v)));
  const sg = (k, items, cur, vt) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => `<button type="button" data-set="c.gen.${k}" data-v="${v}"${vt ? ` data-vt="${vt}"` : ''} aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  const ent = o => Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v[0] : typeof v === 'object' ? v.name : v]);
  const box = (title, info, body) => `<div class="fld"><span>${title}${info ? `<br><span class="info">${info}</span>` : ''}</span>${body}</div>`;
  const tg = (k, on, lab) => `<div class="line"><span>${lab}</span><button type="button" class="sw" role="switch" aria-checked="${!!on}" data-toggle="c.gen.${k}" aria-label="${esc(lab)}"></button></div>`;
  const stones = `<div class="seg" role="group" style="flex-wrap:wrap">${Object.entries(E.VAN_STONE).map(([k, s]) => `<button type="button" data-set="c.gen.stc" data-v="${k}" aria-pressed="${g.stc === k}" title="${esc(s[0])}"><i style="display:inline-block;width:16px;height:16px;border-radius:4px;vertical-align:-3px;margin-right:4px;border:1px solid #0002;background:linear-gradient(135deg,${s[1]} 40%,${s[2] || s[1]} 48%,${s[1]} 56%)"></i>${esc(s[0].replace(/ \(.*\)/, ''))}</button>`).join('')}</div>`;
  const dec = (act, cur) => `${decPick(act, cur)}`;
  const hasBox = g.fr !== 'none', tt = g.tt || E.VAN_TOP[g.stk].t;
  return `<div class="dims">${stepFld('c.gen.W', 'Eni (üstlük)', g.W, 10, 400, 2400)}${stepFld('c.gen.D', 'Dərinliyi', g.D, 10, 300, 650)}${hasBox || g.mt === 'frame' ? stepFld('c.gen.H', g.mt === 'frame' ? 'Asma siyirmənin hündürlüyü' : 'Tumbanın hündürlüyü', g.H, 10, 120, 900) : ''}
      ${g.mt === 'legs' ? stepFld('c.gen.lh', 'Ayağın hündürlüyü', g.lh, 10, 80, 700) : g.mt === 'plinth' ? stepFld('c.gen.pl', 'Sokol', g.pl, 10, 40, 200) : stepFld('c.gen.TH', 'Üstlüyün yerdən hündürlüyü', g.TH, 10, 600, 1000)}</div>
    <p class="info" style="margin:0">Üstlük yerdən ${fmt(Math.round(G.TH))} mm${G.TH < 780 || G.TH > 920 ? ' — adətən 820–900 mm olur' : ''}. Çanaq, kran, güzgü 3D-də görünür; hesabda daş m², deşiklər və çanaq ayrıca sətirdir.</p>
    ${box('Montaj', '', sg('mt', ent(E.VAN_MT), g.mt))}
    ${g.mt === 'legs' ? box('Ayaq', '', sg('leg', [['taper', 'Konus'], ['round', 'Dairəvi'], ['square', 'Kvadrat'], ['hairpin', 'Hairpin'], ['cabriole', 'Ceyran (klassik)']], g.leg) + sg('lf', [['gold', 'Qızılı'], ['black', 'Qara'], ['chrome', 'Xrom'], ['brass', 'Latun'], ['oak', 'Palıd']], g.lf)) : ''}
    ${g.mt === 'frame' ? box('Konsolun rəngi', '20×20 profil, altda rəf, önündə dəsmal borusu', sg('mf', [['black', 'Qara'], ['gold', 'Qızılı'], ['brass', 'Latun'], ['chrome', 'Xrom'], ['white', 'Ağ']], g.mf)) : ''}
    ${box('Tumba', '', sg('fr', ent(E.VAN_FR).filter(([k]) => g.mt !== 'frame' || k === 'drw' || k === 'none'), g.fr))}
    ${g.fr === 'drw' || g.fr === 'drwOpen' ? box('Siyirmə sayı (hündürlüyə)', '', sg('nd', [[1, '1'], [2, '2'], [3, '3']], g.nd, 'int')) : ''}
    ${hasBox && g.fr !== 'open' ? box('Bölmə sayı (enə)', '0 — özü seçir', sg('nc', [[0, 'Avto'], [1, '1'], [2, '2'], [3, '3'], [4, '4']], g.nc, 'int')) : ''}
    ${hasBox && g.mt !== 'frame' ? box('Üstlüyün forması', 'yumru uclarda açıq yarımdairə rəflər', sg('sh', ent(E.VAN_SH), g.sh)) : ''}
    <div class="tvmp"><b>Üstlük (daş)</b>
      ${box('Material', '', sg('stk', ent(E.VAN_TOP), g.stk))}
      ${box('Rəng, damar', '', stones)}
      <div class="dims">${stepFld('c.gen.tt', 'Qalınlıq (0 — standart ' + tt + ')', g.tt, 1, 0, 60)}${g.sh === 'rect' || !hasBox ? stepFld('c.gen.ap', 'Ön bort (0 — yoxdur)', g.ap, 10, 0, 300) : ''}${stepFld('c.gen.bsh', 'Arxa bort (0 — yoxdur)', g.bsh, 10, 0, 300)}</div>
      ${g.ap ? '<p class="info" style="margin:0">Bort: ön və yan kənar 45° birləşir (qalın daş görüntüsü).</p>' : ''}</div>
    <div class="tvmp"><b>Çanaq və kran</b>
      ${box('Çanaq', '', sg('bt', ent(E.VAN_BT), g.bt))}
      ${box('Forma', '', sg('bs', ent(E.VAN_BS), g.bs))}
      ${g.bt !== 'integ' ? box('Rəng', '', sg('bc', ent(E.VAN_BC).filter(([k]) => k !== 'stone'), g.bc)) : ''}
      ${g.W >= 1100 ? box('Çanaq sayı', '', sg('nb', [[1, '1'], [2, '2']], g.nb, 'int')) : ''}
      ${box('Kran', '', sg('fc', ent(E.VAN_FC), g.fc) + sg('ff', [['chrome', 'Xrom'], ['black', 'Qara'], ['gold', 'Qızılı'], ['brass', 'Latun'], ['graphite', 'Qrafit']], g.ff))}</div>
    <div class="tvmp"><b>Güzgü və işıq</b>
      ${box('Güzgü', '', sg('mir', ent(E.VAN_MIR), g.mir))}
      ${g.mir !== 'none' ? tg('mled', g.mled, 'Güzgünün arxasında LED (halo)') : ''}${hasBox ? tg('led', g.led, 'Tumbanın altında LED zolaq') : ''}</div>
    ${g.mt !== 'frame' ? `<div class="tvmp"><b>Yan şkaf</b>
      ${box('Növü', 'üstlüyün altında və ya yanında hündür penal', sg('sd', ent(E.VAN_SD), g.sd))}
      ${g.sd !== 'none' ? box('Tərəf', '', sg('sp', [['L', 'Sol'], ['R', 'Sağ']], g.sp)) + `<div class="dims">${stepFld('c.gen.sw', 'Eni', g.sw, 10, 200, 800)}${/^tall/.test(g.sd) ? stepFld('c.gen.th2', 'Penalın hündürlüyü', g.th2, 10, 900, 2400) : ''}</div>` : ''}</div>` : ''}
    ${hasBox ? box('Fasad üslubu', 'CNC xonça naxışı qapı və siyirmələrdə', sg('dsty', [['flat', 'Düz'], ['xonca', 'Xonça (CNC)']], g.dsty || 'flat')) + (g.dsty === 'xonca' ? sg('dpat', [['reedFull', 'Daraq'], ['ribs', 'Rif'], ['arch', 'Tağ'], ['wave', 'Dalğa'], ['chevron', 'Ziqzaq'], ['grid', 'Kvadrat'], ['circle', 'Dairə'], ['neoRound', 'Klassik']], g.dpat) : '') : ''}
    <div class="fld"><span>Fasad rəngi<br><span class="info">indi: ${esc(E.matById(S, c.facade).name)}</span></span>${dec('loftDecor', c.facade)}</div>
    ${genGlazeHTML(c)}
    <div class="fld"><span>Korpus rəngi<br><span class="info">indi: ${esc(E.matById(S, c.body).name)}</span></span>${dec('deskBody', c.body)}</div>`;
}
// Trümo: ölçülər, montaj, tumbalar, mərkəzi siyirmə, güzgü (lampalar, LED), üst rəflər, penal, pufik
function truHTML(c) {
  const g = c.gen, G = E.truGeo(Object.assign({}, g, E.truNorm(g, S, g.v)));
  const sg = (k, items, cur, vt) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => `<button type="button" data-set="c.gen.${k}" data-v="${v}"${vt ? ` data-vt="${vt}"` : ''} aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  const ent = o => Object.entries(o);
  const box = (title, info, body) => `<div class="fld"><span>${title}${info ? `<br><span class="info">${info}</span>` : ''}</span>${body}</div>`;
  const tg = (k, on, lab) => `<div class="line"><span>${lab}</span><button type="button" class="sw" role="switch" aria-checked="${!!on}" data-toggle="c.gen.${k}" aria-label="${esc(lab.replace(/<[^>]+>/g, ''))}"></button></div>`;
  const fins = [['gold', 'Qızılı'], ['black', 'Qara'], ['chrome', 'Xrom'], ['brass', 'Latun'], ['white', 'Ağ']];
  const hasPed = g.ped !== 'none', knee = G.kneeW < 500 || G.kneeH < 580;
  return `<div class="dims">${stepFld('c.gen.W', 'Eni (üstlük)', g.W, 10, 600, 2400)}${stepFld('c.gen.D', 'Dərinliyi', g.D, 10, 300, 650)}${stepFld('c.gen.TH', 'Üstlüyün hündürlüyü', g.TH, 10, 600, 850)}
      ${g.mt === 'legs' ? stepFld('c.gen.lh', 'Ayağın hündürlüyü', g.lh, 10, 80, 600) : g.mt === 'floor' ? stepFld('c.gen.pl', 'Sokol', g.pl, 10, 0, 150) : stepFld('c.gen.H', g.mt === 'frame' ? 'Asma tumbanın hündürlüyü' : 'Asma tumbanın hündürlüyü', g.H, 10, 150, 600)}</div>
    <p class="info" style="margin:0${knee ? ';color:#b3261e' : ''}">Diz yeri: ${fmt(G.kneeW)} mm en × ${fmt(G.kneeH)} mm hündürlük${knee ? ' — oturmaq üçün ən azı 500 × 600 mm lazımdır' : ''}. Güzgü, lampalar, LED 3D-də görünür; güzgü şüşə sifarişinə, lampalar və pufik hesaba düşür.</p>
    ${box('Montaj', '', sg('mt', ent(E.TRU_MT), g.mt))}
    ${g.mt === 'legs' ? box('Ayaq', '', sg('leg', [['taper', 'Konus'], ['round', 'Dairəvi'], ['square', 'Kvadrat'], ['hairpin', 'Hairpin'], ['cabriole', 'Ceyran (klassik)'], ['turned', 'Torna']], g.leg) + sg('lf', fins.concat([['oak', 'Palıd']]), g.lf)) : ''}
    ${g.mt === 'frame' ? box('Karkasın rəngi', '20×20 profil, altda tir', sg('mf', fins, g.mf)) : ''}
    <div class="tvmp"><b>Tumbalar</b>
      ${box('Yeri', '', sg('ped', ent(E.TRU_PED), g.ped))}
      ${hasPed ? box('İçi', '', sg('pk', ent(E.TRU_PK), g.pk)) + `<div class="dims">${stepFld('c.gen.pw', 'Tumbanın eni', g.pw, 10, 250, 600)}</div>` : ''}
      ${hasPed && g.pk === 'drw' ? box('Siyirmə sayı', '', sg('nd', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], g.nd, 'int')) : ''}
      ${g.mt === 'wall' && !hasPed ? '<p class="info" style="margin:0">Tumbasız asma trümo: üstlüyün altında asma siyirmə qutusu.</p>' : tg('cd', g.cd, 'Mərkəzi siyirmə (diz yerinin üstündə)<br><span class="info">zərgərlik, fırça və kosmetika üçün nazik siyirmə</span>')}
      ${G.cd ? `<div class="dims">${stepFld('c.gen.cdh', 'Mərkəzi siyirmənin hündürlüyü', g.cdh, 5, 80, 200)}</div>` : ''}
      ${tg('tk', g.tk, 'Qalın üstlük (36 mm görünüş)')}${tg('rad', g.rad, 'Üstlüyün küncləri yumru')}</div>
    <div class="tvmp"><b>Güzgü və işıq</b>
      ${box('Güzgü', '', sg('mir', ent(E.TRU_MIR), g.mir))}
      ${g.mir !== 'none' ? (g.mir !== 'tri' ? box('Bərkidilməsi', 'lövhədə — arxasında fasad rəngində lövhə, çərçivə kimi görünür', sg('mm', ent(E.TRU_MM), g.mm)) : '') + `<div class="dims">${stepFld('c.gen.mw', 'Güzgünün eni (0 — avto)', g.mw, 10, 0, 2000)}${g.mir !== 'round' ? stepFld('c.gen.mh', 'Hündürlüyü (0 — avto)', g.mh, 10, 0, 1600) : ''}</div>`
        + tg('bulb', g.bulb, 'Hollywood lampaları (güzgünün kənarında)') + tg('mled', g.mled, 'Güzgünün arxasında LED (halo)') + box('Çərçivə, lampa və ayaq metalı', '', sg('ff', fins, g.ff)) : ''}
      ${tg('led', g.led, 'Üstlüyün altında LED zolaq')}</div>
    <div class="tvmp"><b>Üstündə rəflər</b>
      ${box('Növü', 'güzgünün iki yanında', sg('sup', ent(E.TRU_SUP), g.sup))}
      ${g.sup !== 'none' ? `<div class="dims">${stepFld('c.gen.sw2', 'Eni', g.sw2, 10, 180, 500)}${stepFld('c.gen.sh2', 'Hündürlüyü', g.sh2, 10, 300, 1300)}${stepFld('c.gen.sd2', 'Dərinliyi', g.sd2, 10, 150, 400)}</div>` : ''}</div>
    <div class="tvmp"><b>Yanında hündür penal</b>
      ${box('Tərəf', '', sg('tc', ent(E.TRU_TC), g.tc))}
      ${g.tc !== 'none' ? box('Qapı', 'güzgü qapılı — tam boy güzgü', sg('tk2', ent(E.TRU_TK), g.tk2)) + `<div class="dims">${stepFld('c.gen.tw', 'Eni', g.tw, 10, 300, 700)}${stepFld('c.gen.th2', 'Hündürlüyü', g.th2, 10, 1200, 2600)}</div>` : ''}</div>
    <div class="tvmp"><b>Pufik</b>${tg('pouf', g.pouf, 'Pufik (diz yerinin altında)')}
      ${g.pouf ? fabHTML('hallFab', g.ft, g.fc) : ''}</div>
    ${box('Fasad üslubu', 'CNC xonça naxışı qapı və siyirmələrdə', sg('dsty', [['flat', 'Düz'], ['xonca', 'Xonça (CNC)']], g.dsty || 'flat')) + (g.dsty === 'xonca' ? sg('dpat', [['reedFull', 'Daraq'], ['ribs', 'Rif'], ['arch', 'Tağ'], ['wave', 'Dalğa'], ['chevron', 'Ziqzaq'], ['grid', 'Kvadrat'], ['circle', 'Dairə'], ['neoRound', 'Klassik']], g.dpat) : '')}
    <div class="fld"><span>Fasad rəngi<br><span class="info">indi: ${esc(E.matById(S, c.facade).name)}</span></span>${decPick('loftDecor', c.facade)}</div>
    ${genGlazeHTML(c)}
    <div class="fld"><span>Korpus və üstlük rəngi<br><span class="info">indi: ${esc(E.matById(S, c.body).name)}</span></span>${decPick('deskBody', c.body)}</div>`;
}
// Çamaşırxana: maşınların düzülüşü, alt / üst dolablar, çanaq, penal, qurutma
function lauHTML(c) {
  const g = c.gen, n = E.lauNorm(g, S, g.v), G = E.lauGeo(Object.assign({}, g, n));
  const sg = (k, items, cur, vt) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => `<button type="button" data-set="c.gen.${k}" data-v="${v}"${vt ? ` data-vt="${vt}"` : ''} aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  const ent = o => Object.entries(o);
  const box = (title, info, body) => `<div class="fld"><span>${title}${info ? `<br><span class="info">${info}</span>` : ''}</span>${body}</div>`;
  const tg = (k, on, lab) => `<div class="line"><span>${lab}</span><button type="button" class="sw" role="switch" aria-checked="${!!on}" data-toggle="c.gen.${k}" aria-label="${esc(lab.replace(/<[^>]+>/g, ''))}"></button></div>`;
  const fins = [['chrome', 'Xrom'], ['black', 'Qara'], ['gold', 'Qızılı'], ['brass', 'Latun'], ['white', 'Ağ']];
  const nw = Math.round(G.niches[0] ? G.niches[0].x1 - G.niches[0].x0 : 0);
  return `<div class="dims">${stepFld('c.gen.W', 'Eni (divar boyu)', n.W, 10, 650, 6000)}${stepFld('c.gen.H', 'Hündürlüyü (tavana qədər)', n.H, 10, 1800, 3000)}${stepFld('c.gen.D', 'Dərinliyi', n.D, 10, 450, 750)}
      ${n.lay !== 'raised' ? stepFld('c.gen.TH', 'Üstlüyün hündürlüyü', n.TH, 10, 850, 1300) : ''}${stepFld('c.gen.pl', 'Sokol', n.pl, 10, 0, 150)}</div>
    <p class="info" style="margin:0">Maşın yeri ${fmt(nw)} mm en${n.lay !== 'stack' ? ', üstlük ' + fmt(G.TH) + ' mm hündürlükdə' : ''}. Paltaryuyan və quruducu 3D-də görünür, hesaba düşmür; səbət, çanaq, ütü taxtası, quruducu və dəstlər hesaba düşür.</p>
    <div class="tvmp"><b>Paltaryuyan və quruducu</b>
      ${box('Düzülüş', '', sg('lay', ent(E.LAU_LAY), n.lay))}
      ${box('Maşınların yeri', '', sg('pos', ent(E.LAU_POS), n.pos))}
      <div class="dims">${stepFld('c.gen.aw', 'Maşının eni', n.aw, 5, 550, 700)}${stepFld('c.gen.ah', 'Maşının hündürlüyü', n.ah, 5, 600, 1000)}${stepFld('c.gen.ad', 'Maşının dərinliyi', n.ad, 5, 400, 700)}
        ${n.lay === 'raised' || n.lay === 'stack' ? stepFld('c.gen.ph', n.lay === 'stack' ? 'Podium (0 — yoxdur)' : 'Podiumun hündürlüyü', n.ph, 10, n.lay === 'stack' ? 0 : 200, 600) : ''}</div>
      ${n.lay === 'stack' ? tg('ps', n.ps, 'Maşınların arasında çəkilən rəf<br><span class="info">quraşdırma dəsti ilə — səbəti qoymaq üçün</span>') + tg('cov', n.cov, 'Maşınlar qapı arxasında (gizli)<br><span class="info">dərinlik ən azı ' + fmt(n.ad + 90) + ' mm</span>') : ''}</div>
    <div class="tvmp"><b>Alt dolablar və üstlük</b>
      ${G.bases.length ? box('İçi', '', sg('bk', ent(E.LAU_BK), n.bk)) : '<p class="info" style="margin:0">Alt dolab üçün yer qalmayıb — eni artırın.</p>'}
      ${G.bases.length ? tg('sink', n.sink, 'Çanaq (əl ilə yuma, ləkə çıxarma)') : ''}
      ${tg('thk', n.thk, 'Qalın üstlük (36 mm görünüş)')}</div>
    <div class="tvmp"><b>Üst dolablar</b>
      ${box('Növü', '', sg('up', ent(E.LAU_UP), n.up))}
      ${n.up !== 'none' ? `<div class="dims">${stepFld('c.gen.ug', 'Üstlükdən aralıq', n.ug, 10, 350, 900)}${stepFld('c.gen.ud', 'Dərinliyi', n.ud, 10, 250, 450)}</div>` + tg('led', n.led, 'Üst dolabın altında LED') : ''}</div>
    <div class="tvmp"><b>Qurutma</b>
      ${box('Paltar qurutmaq üçün', n.lay === 'stack' ? 'alt dolabların üstündə' : 'maşınların üstündə', sg('dry', ent(E.LAU_DRY), n.dry))}
      ${box('Metal rəngi', 'bar, quruducu, kran', sg('ff', fins, n.ff))}</div>
    <div class="tvmp"><b>Hündür penal</b>
      ${box('Tərəf', '', sg('tall', ent(E.LAU_TALL), n.tall))}
      ${n.tall !== 'none' ? box('İçi', '', sg('tk', ent(E.LAU_TK), n.tk)) + `<div class="dims">${stepFld('c.gen.tw', 'Eni', n.tw, 10, 350, 800)}</div>` : ''}</div>
    <div class="fld"><span>Fasad rəngi<br><span class="info">indi: ${esc(E.matById(S, c.facade).name)}</span></span>${decPick('loftDecor', c.facade)}</div>
    ${genGlazeHTML(c)}
    <div class="fld"><span>Korpus və üstlük rəngi<br><span class="info">indi: ${esc(E.matById(S, c.body).name)}</span></span>${decPick('deskBody', c.body)}</div>`;
}
function bedHTML(c) {
  const g = c.gen, n = E.bedNorm(g, S, g.v), G = E.bedGeo(Object.assign({}, g, n));
  const sg = (k, items, cur, vt) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => `<button type="button" data-set="c.gen.${k}" data-v="${v}"${vt ? ` data-vt="${vt}"` : ''} aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  const ent = o => Object.entries(o);
  const box = (title, info, body) => `<div class="fld"><span>${title}${info ? `<br><span class="info">${info}</span>` : ''}</span>${body}</div>`;
  const tg = (k, on, lab) => `<div class="line"><span>${lab}</span><button type="button" class="sw" role="switch" aria-checked="${!!on}" data-toggle="c.gen.${k}" aria-label="${esc(lab.replace(/<[^>]+>/g, ''))}"></button></div>`;
  const legs = [['taper', 'Konus'], ['round', 'Dairəvi'], ['square', 'Kvadrat'], ['hairpin', 'Hairpin'], ['cabriole', 'Ceyran (klassik)'], ['turned', 'Torna']];
  const fins = [['gold', 'Qızılı'], ['black', 'Qara'], ['chrome', 'Xrom'], ['brass', 'Latun'], ['oak', 'Palıd']];
  return `<p class="info" style="margin:0">Ümumi en ${fmt(G.W)} mm (tumbalar + yatağın yeri). Yataq 3D-də ölçü üçün görünür, hesaba düşmür.</p>
    <div class="tvmp"><b>Yataq</b>
      <div class="dims">${stepFld('c.gen.bw', 'Yatağın eni', n.bw, 10, 800, 2200)}${stepFld('c.gen.bl', 'Uzunluğu', n.bl, 10, 1800, 2200)}${stepFld('c.gen.mh', 'Döşəyin üstü (döşəmədən)', n.mh, 10, 300, 750)}${stepFld('c.gen.gap', 'Yataqla tumba arası', n.gap, 5, 0, 300)}</div>
      ${tg('bed', n.bed, 'Yatağı 3D-də göstər')}</div>
    <div class="tvmp"><b>Tumbalar</b>
      ${box('Harada', '', sg('side', ent(E.BED_SIDE), n.side))}
      <div class="dims">${stepFld('c.gen.nw', 'Eni', n.nw, 10, 300, 800)}${stepFld('c.gen.nh', 'Üstünün hündürlüyü', n.nh, 10, 300, 900)}${stepFld('c.gen.nd', 'Dərinliyi', n.nd, 10, 250, 550)}
        ${n.mt === 'floor' ? stepFld('c.gen.pl', 'Sokol', n.pl, 10, 0, 150) : n.mt === 'legs' ? stepFld('c.gen.lh', 'Ayağın hündürlüyü', n.lh, 10, 80, 400) : stepFld('c.gen.bh', 'Asma tumbanın hündürlüyü', n.bh, 10, 150, 600)}</div>
      ${box('İçi', '', sg('ty', ent(E.BED_TY), n.ty))}
      ${n.ty === 'drw' ? box('Siyirmə sayı', '', sg('nn', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], n.nn, 'int')) : ''}
      ${box('Montaj', '', sg('mt', ent(E.BED_MT), n.mt))}
      ${n.mt === 'legs' ? box('Ayaq', '', sg('leg', legs, n.leg) + sg('lf', fins, n.lf)) : ''}
      ${n.ty === 'door' ? '<p class="info" style="margin:0">Qapılar yataqdan kənara açılır: sol tumbanın petləsi solda, sağınkı sağda.</p>' : ''}</div>
    <div class="tvmp"><b>Başlıq (yatağın arxasındakı divar)</b>
      ${box('Növü', '', sg('hb', ent(E.BED_HB), n.hb))}
      ${n.hb !== 'none' ? box('Eni', '', sg('hbW', ent(E.BED_HBW), n.hbW)) + `<div class="dims">${stepFld('c.gen.hbH', 'Başlığın üstü (döşəmədən)', n.hbH, 10, 700, 2600)}</div>` : ''}
      ${n.hb === 'soft' ? fabHTML('hallFab', n.ft, n.fc) + '<p class="info" style="margin:0">Yumşaq panellər üzlükçüdə hazırlanır, hesaba parça və iş kimi düşür.</p>' : ''}</div>
    <div class="tvmp"><b>Rəf və işıq</b>
      ${tg('sh', n.sh, 'Yatağın üstündə rəf')}
      ${n.sh ? `<div class="dims">${stepFld('c.gen.shy', 'Rəfin hündürlüyü', n.shy, 10, 900, 2400)}${stepFld('c.gen.shd', 'Rəfin dərinliyi', n.shd, 10, 120, 350)}</div>` : ''}
      ${tg('led', n.led, 'LED işıq<br><span class="info">asma tumbanın altında, başlığın üstündə, rəfin altında</span>')}</div>
    <div class="fld"><span>Fasad rəngi<br><span class="info">indi: ${esc(E.matById(S, c.facade).name)}</span></span>${decPick('loftDecor', c.facade)}</div>
    ${genGlazeHTML(c)}
    <div class="fld"><span>Korpus rəngi<br><span class="info">indi: ${esc(E.matById(S, c.body).name)}</span></span>${decPick('deskBody', c.body)}</div>`;
}
function wicHTML(c) {
  const g = c.gen, n = E.wicNorm(g, S, g.v), G = E.wicGeo(Object.assign({}, g, n));
  ['bk', 'lf', 'rt'].forEach(k => { if (!Array.isArray(g[k]) || g[k].length !== n[k].length) g[k] = E.clone(n[k]); });
  const sg = (k, items, cur) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => `<button type="button" data-set="c.gen.${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  const ent = o => Object.entries(o);
  const box = (title, info, body) => `<div class="fld"><span>${title}${info ? `<br><span class="info">${info}</span>` : ''}</span>${body}</div>`;
  const tg = (k, on, lab) => `<div class="line"><span>${lab}</span><button type="button" class="sw" role="switch" aria-checked="${!!on}" data-toggle="c.gen.${k}" aria-label="${esc(lab.replace(/<[^>]+>/g, ''))}"></button></div>`;
  const sel = (k, items, cur, lab) => `<select class="inp" data-k="${k}" aria-label="${esc(lab)}">${Object.entries(items).map(([v, l]) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const fins = [['chrome', 'Xrom'], ['black', 'Qara'], ['gold', 'Qızılı'], ['brass', 'Latun'], ['white', 'Ağ']];
  const has = { bk: n.shp !== 'II', lf: n.shp !== 'I', rt: n.shp === 'U' || n.shp === 'II' };
  const wallBox = (wk, title) => { if (!has[wk]) return ''; const Wl = G.walls.find(w => w.id === wk), list = n[wk], cwOf = i => Wl ? Wl.cols.filter(q => q.i === i).reduce((a, q) => a + q.x1 - q.x0, 0) : 0, nsub = i => Wl ? Wl.cols.filter(q => q.i === i).length : 1;
    return `<div class="tvmp"><b>${title}</b>${list.map((q, i) => { const cw = Math.round(cwOf(i)), ns = nsub(i);
      return `<div class="hallc" style="border-top:1px solid var(--line);padding-top:6px;margin-top:6px"><div class="line"><b>${i + 1}.</b><span class="row" style="gap:4px">
        <button type="button" class="btn ghost" data-act="wicMv" data-w="${wk}" data-i="${i}" data-v="-1" aria-label="Sola"${i ? '' : ' disabled'}>←</button><button type="button" class="btn ghost" data-act="wicMv" data-w="${wk}" data-i="${i}" data-v="1" aria-label="Sağa"${i < list.length - 1 ? '' : ' disabled'}>→</button>
        <button type="button" class="btn ghost" data-act="wicDel" data-w="${wk}" data-i="${i}" aria-label="Sütunu sil"${list.length > 1 ? '' : ' disabled'}>✕</button></span></div>
        ${sel('c.gen.' + wk + '.' + i + '.k', Object.fromEntries(ent(E.WIC_COL).filter(([k]) => k !== 'cor')), q.k, 'Sütunun növü')}
        <div class="dims">${stepFld('c.gen.' + wk + '.' + i + '.w', 'Eni (0 — avtomatik)', q.w, 10, 0, 1200)}</div><p class="info" style="margin:0">indi ${ns > 1 ? ns + ' × ' + fmt(Math.round(cw / ns)) : fmt(cw)} mm${ns > 1 ? ' (enli olduğu üçün bölündü)' : ''}</p></div>`; }).join('')}
      <div class="row" style="flex-wrap:wrap;margin-top:6px"><button type="button" class="btn" data-act="wicAdd" data-w="${wk}"${list.length >= 10 ? ' disabled' : ''}>+ Sütun əlavə et</button></div>
      ${Wl && Wl.cols.some(q => q.auto) ? '<p class="info" style="margin:0">Küncdə künc rəfi avtomatik qoyulur.</p>' : ''}</div>`; };
  return `${box('Otağın forması', 'mebel hansı divarlar boyu düzülür', sg('shp', ent(E.WIC_SHP), n.shp))}
    <div class="dims">${stepFld('c.gen.RW', n.shp === 'II' ? 'Otağın eni (divardan divara)' : 'Arxa divarın uzunluğu', n.RW, 10, 900, 6000)}${n.shp !== 'I' ? stepFld('c.gen.RD', 'Yan divarın uzunluğu', n.RD, 10, 900, 6000) : ''}
      ${stepFld('c.gen.H', 'Hündürlük (tavana qədər)', n.H, 10, 1800, 3000)}${stepFld('c.gen.D', 'Dərinlik', n.D, 10, 300, 700)}${stepFld('c.gen.pl', 'Sokol', n.pl, 10, 0, 150)}</div>
    ${n.shp !== 'I' ? `<p class="info" style="margin:0">Ortada keçid: ${fmt(G.pass)} mm.</p>` : ''}
    ${wallBox('bk', n.shp === 'I' ? 'Divar boyu sütunlar' : 'Arxa divar')}${wallBox('lf', n.shp === 'II' ? 'Sol divar' : 'Sol divar')}${wallBox('rt', 'Sağ divar')}
    <div class="tvmp"><b>Qapılar və əlavələr</b>
      ${box('Qapılar', 'qarderob otağında adətən açıq olur', sg('dr', ent(E.WIC_DR).map(([k, l]) => [k, k === 'none' ? l + ' (standart)' : l]), n.dr))}
      ${tg('led', n.led, 'LED işıq (hər sütunun yuxarısında)')}${tg('back', n.back, 'Arxa panel<br><span class="info">yoxdursa divar görünür (rənglənmiş olmalıdır)</span>')}
      ${box('Ortada ada', 'hər iki tərəfdən siyirmələr', sg('isl', ent(E.WIC_ISL), n.isl))}
      ${n.isl !== 'none' ? `<div class="dims">${stepFld('c.gen.iw', 'Adanın uzunluğu', n.iw, 10, 600, 2000)}</div>${G.isl ? '' : '<p class="info" style="margin:0">Ada üçün yer çatmır — otağı böyüdün.</p>'}` : tg('puf', n.puf, 'Ortada pufik')}
      ${box('Metal rəngi', 'asılqan borusu, profil', sg('ff', fins, n.ff))}</div>
    <div class="fld"><span>Fasad rəngi (siyirmə, qapı)<br><span class="info">indi: ${esc(E.matById(S, c.facade).name)}</span></span>${decPick('loftDecor', c.facade)}</div>
    ${genGlazeHTML(c)}
    <div class="fld"><span>Korpus rəngi<br><span class="info">indi: ${esc(E.matById(S, c.body).name)}</span></span>${decPick('deskBody', c.body)}</div>`;
}
// qarderob otağı: asılqan borusu, çəkilən şalvarlıq, güzgü, kəmər asqısı, LED, ada şüşəsi — yalnız görüntü
function wicDeco3D(g, b) {
  const T = window.THREE, o = b.origin || { x: 0, y: 0, z: 0 }, fin = E.LEG_FIN[b.cab.gen.ff] ? b.cab.gen.ff : 'chrome', fm = metalMat(fin);
  const grpAt = (d) => { const q = new T.Group(); q.position.set(d.x - o.x, d.y - o.y, d.z - o.z); q.rotation.y = (d.ry || 0) * Math.PI / 180; q.userData.deco = true; g.add(q); return q; };
  const add = (geo, m, x, y, z, q) => { const ms = new T.Mesh(geo, m); ms.position.set(x, y, z); ms.castShadow = true; ms.userData.own = true; ms.userData.deco = true; q.add(ms); return ms; };
  E.wicDeco(b.cab.gen).forEach(d => { const q = grpAt(d);
    if (d.t === 'rod') { const r = add(new T.CylinderGeometry(12.5, 12.5, d.L - 4, 18), fm, 0, 0, 0, q); r.rotation.z = Math.PI / 2;
      [-1, 1].forEach(s => { const h = add(new T.CylinderGeometry(22, 22, 6, 18), fm, s * (d.L / 2 - 3), 0, 0, q); h.rotation.z = Math.PI / 2; }); }
    else if (d.t === 'trs') { const zb = -d.d / 2;
      [-1, 1].forEach(s => add(new T.BoxGeometry(14, 30, d.d), fm, s * (d.L / 2 - 10), d.h - 15, 0, q));
      add(new T.BoxGeometry(d.L - 20, 20, 20), fm, 0, d.h - 15, d.d / 2 - 10, q);
      const n = Math.max(4, Math.floor((d.L - 60) / 60));
      for (let k = 0; k < n; k++) { const r = add(new T.CylinderGeometry(6, 6, d.d - 40, 10), fm, -d.L / 2 + 40 + k * (d.L - 80) / (n - 1), d.h - 15, 0, q); r.rotation.x = Math.PI / 2; }
      void zb; }
    else if (d.t === 'mirror') add(new T.BoxGeometry(d.w, d.h, 5), glassMatFor('mirror'), 0, d.h / 2, 3, q);
    else if (d.t === 'belt') { add(new T.BoxGeometry(20, 40, 300), fm, 0, 0, 0, q); for (let k = 0; k < 6; k++) { const p = add(new T.CylinderGeometry(4, 4, 50, 8), fm, 20, -10, -120 + k * 48, q); p.rotation.z = Math.PI / 2; } }
    else if (d.t === 'led') { const lm = new T.MeshBasicMaterial({ color: 0xfff1cf }); lm.userData.own = true; add(new T.BoxGeometry(d.L, 3, 10), lm, 0, 0, 0, q); }
    else if (d.t === 'iglass') add(new T.BoxGeometry(d.w, 6, d.d), glassMatFor('clear'), 0, -9, 0, q);
  });
}
function shopHTML(c) {
  const g = c.gen, n = E.shopNorm(g, S, g.v), G = E.shopGeo(Object.assign({}, g, n));
  ['bk', 'lf', 'rt'].forEach(k => { if (!Array.isArray(g[k]) || g[k].length !== n[k].length) g[k] = E.clone(n[k]); });
  const sg = (k, items, cur) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => `<button type="button" data-set="c.gen.${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  const ent = o => Object.entries(o);
  const box = (title, info, body) => `<div class="fld"><span>${title}${info ? `<br><span class="info">${info}</span>` : ''}</span>${body}</div>`;
  const tg = (k, on, lab) => `<div class="line"><span>${lab}</span><button type="button" class="sw" role="switch" aria-checked="${!!on}" data-toggle="c.gen.${k}" aria-label="${esc(lab.replace(/<[^>]+>/g, ''))}"></button></div>`;
  const sel = (k, items, cur, lab) => `<select class="inp" data-k="${k}" aria-label="${esc(lab)}">${Object.entries(items).map(([v, l]) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const fins = [['chrome', 'Xrom'], ['black', 'Qara'], ['gold', 'Qızılı'], ['brass', 'Latun'], ['white', 'Ağ']];
  const has = { bk: n.shp !== 'II', lf: n.shp !== 'I', rt: n.shp === 'U' || n.shp === 'II' };
  const wallBox = (wk, title) => { if (!has[wk]) return ''; const Wl = G.walls.find(w => w.id === wk), list = n[wk], cwOf = i => Wl ? Wl.cols.filter(q => q.i === i).reduce((a, q) => a + q.x1 - q.x0, 0) : 0, nsub = i => Wl ? Wl.cols.filter(q => q.i === i).length : 1;
    return `<div class="tvmp"><b>${title}</b>${list.map((q, i) => { const cw = Math.round(cwOf(i)), ns = nsub(i);
      return `<div class="hallc" style="border-top:1px solid var(--line);padding-top:6px;margin-top:6px"><div class="line"><b>${i + 1}.</b><span class="row" style="gap:4px">
        <button type="button" class="btn ghost" data-act="wicMv" data-w="${wk}" data-i="${i}" data-v="-1" aria-label="Sola"${i ? '' : ' disabled'}>←</button><button type="button" class="btn ghost" data-act="wicMv" data-w="${wk}" data-i="${i}" data-v="1" aria-label="Sağa"${i < list.length - 1 ? '' : ' disabled'}>→</button>
        <button type="button" class="btn ghost" data-act="wicDel" data-w="${wk}" data-i="${i}" aria-label="Sütunu sil"${list.length > 1 ? '' : ' disabled'}>✕</button></span></div>
        ${sel('c.gen.' + wk + '.' + i + '.k', Object.fromEntries(ent(E.SHOP_COL).filter(([k]) => k !== 'cor')), q.k, 'Sütunun növü')}
        <div class="dims">${stepFld('c.gen.' + wk + '.' + i + '.w', 'Eni (0 — avtomatik)', q.w, 10, 0, 1200)}</div><p class="info" style="margin:0">indi ${ns > 1 ? ns + ' × ' + fmt(Math.round(cw / ns)) : fmt(cw)} mm${ns > 1 ? ' (enli olduğu üçün bölündü)' : ''}</p></div>`; }).join('')}
      <div class="row" style="flex-wrap:wrap;margin-top:6px"><button type="button" class="btn" data-act="wicAdd" data-w="${wk}"${list.length >= 12 ? ' disabled' : ''}>+ Sütun əlavə et</button></div>
      ${Wl && Wl.cols.some(q => q.auto) ? '<p class="info" style="margin:0">Küncdə künc rəfi avtomatik qoyulur.</p>' : ''}</div>`; };
  return `${box('Mağazanın forması', 'rəflər hansı divarlar boyu düzülür', sg('shp', ent(E.WIC_SHP), n.shp))}
    <div class="dims">${stepFld('c.gen.RW', n.shp === 'II' ? 'Mağazanın eni (divardan divara)' : 'Arxa divarın uzunluğu', n.RW, 10, 1200, 12000)}${stepFld('c.gen.RD', n.shp === 'I' ? 'Otağın dərinliyi (girişə qədər)' : 'Yan divarın uzunluğu', n.RD, 10, 1200, 12000)}
      ${stepFld('c.gen.H', 'Rəflərin hündürlüyü', n.H, 10, 1800, 3200)}${stepFld('c.gen.D', 'Rəflərin dərinliyi', n.D, 10, 250, 700)}${stepFld('c.gen.pl', 'Sokol', n.pl, 10, 0, 150)}</div>
    ${wallBox('bk', n.shp === 'I' ? 'Divar boyu sütunlar' : 'Arxa divar')}${wallBox('lf', 'Sol divar')}${wallBox('rt', 'Sağ divar')}
    <div class="tvmp"><b>Kassa piştaxtası</b>
      ${box('Növü', '', sg('cnt', ent(E.SHOP_CNT), n.cnt))}
      ${n.cnt !== 'none' ? box('Yeri', '', sg('cpos', ent(E.SHOP_CPOS).map(([k, l]) => [k, k === 'entr' ? l + ' (standart)' : l]), n.cpos)) + `<div class="dims">${stepFld('c.gen.cw', 'Uzunluğu', n.cw, 10, 800, 3000)}</div>` + (G.cnt ? '' : '<p class="info" style="margin:0">Piştaxta üçün yer çatmır — mağazanı böyüdün və ya qısaldın.</p>') : ''}</div>
    <div class="tvmp"><b>Ortada adalar</b>
      ${box('Növü', 'ətrafında 900–1000 mm keçid saxlanılır', sg('isl', ent(E.SHOP_ISL), n.isl))}
      ${n.isl !== 'none' ? `<div class="dims">${stepFld('c.gen.ni', 'Sayı', n.ni, 1, 1, 6).replace('>mm<', '>əd.<')}${stepFld('c.gen.il', 'Uzunluğu', n.il, 10, 600, 4000)}${stepFld('c.gen.ih', 'Hündürlüyü', n.ih, 10, 700, 1800)}</div>
        <p class="info" style="margin:0">${G.nIsl ? 'Sığır: ' + G.nIsl + ' ada, hər biri ' + fmt(G.isl[0].w) + ' mm' + (G.isl[0].rot ? ' (girişə doğru düzülüb)' : '') : 'Ada üçün yer çatmır — mağazanı böyüdün.'}</p>` : tg('puf', n.puf, 'Ortada pufiklər (ayaqqabı, geyim üçün)')}</div>
    <div class="tvmp"><b>Əlavələr</b>
      ${tg('led', n.led, 'LED işıq (rəflərin yuxarısında, vitrinlərdə)')}${tg('back', n.back, 'Arxa panel<br><span class="info">yoxdursa divar görünür</span>')}
      ${box('Metal rəngi', 'asılqan borusu, qarmaq, profil', sg('ff', fins, n.ff))}</div>
    <div class="fld"><span>Fasad rəngi (qapı, siyirmə)<br><span class="info">indi: ${esc(E.matById(S, c.facade).name)}</span></span>${decPick('loftDecor', c.facade)}</div>
    ${genGlazeHTML(c)}
    <div class="fld"><span>Korpus rəngi<br><span class="info">indi: ${esc(E.matById(S, c.body).name)}</span></span>${decPick('deskBody', c.body)}</div>`;
}
// mağaza: asılqan borusu, ekonom panel yivləri, qarmaqlar, güzgü, LED, şüşə vitrin qutusu — yalnız görüntü
function shopDeco3D(g, b) {
  const T = window.THREE, o = b.origin || { x: 0, y: 0, z: 0 }, fin = E.LEG_FIN[b.cab.gen.ff] ? b.cab.gen.ff : 'chrome', fm = metalMat(fin);
  const grpAt = (d) => { const q = new T.Group(); q.position.set(d.x - o.x, d.y - o.y, d.z - o.z); q.rotation.y = (d.ry || 0) * Math.PI / 180; q.userData.deco = true; g.add(q); return q; };
  const add = (geo, m, x, y, z, q) => { const ms = new T.Mesh(geo, m); ms.position.set(x, y, z); ms.castShadow = true; ms.userData.own = true; ms.userData.deco = true; q.add(ms); return ms; };
  const dark = new T.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.7 }); dark.userData.own = true;
  E.shopDeco(b.cab.gen).forEach(d => { const q = grpAt(d);
    if (d.t === 'rod') { const r = add(new T.CylinderGeometry(12.5, 12.5, d.L - 4, 18), fm, 0, 0, 0, q); r.rotation.z = Math.PI / 2;
      [-1, 1].forEach(s => { const h = add(new T.CylinderGeometry(22, 22, 6, 18), fm, s * (d.L / 2 - 3), 0, 0, q); h.rotation.z = Math.PI / 2; }); }
    else if (d.t === 'slat') { for (let y = 100; y < d.h; y += 100) add(new T.BoxGeometry(d.w - 4, 6, 2), dark, 0, y, 0.5, q); }
    else if (d.t === 'hook') { add(new T.BoxGeometry(30, 14, 6), fm, 0, 0, 3, q); const p = add(new T.CylinderGeometry(3, 3, 200, 8), fm, 0, 4, 106, q); p.rotation.x = Math.PI / 2 - 0.12; }
    else if (d.t === 'mirror') add(new T.BoxGeometry(d.w, d.h, 5), glassMatFor('mirror'), 0, d.h / 2, 3, q);
    else if (d.t === 'led') { const lm = new T.MeshBasicMaterial({ color: 0xfff1cf }); lm.userData.own = true; add(new T.BoxGeometry(d.L, 3, 10), lm, 0, 0, 0, q); }
    else if (d.t === 'vbox') { const gm = glassMatFor('clear'), e = 8;
      add(new T.BoxGeometry(d.w, 8, d.d), gm, 0, d.h - 4, 0, q);
      [-1, 1].forEach(s => { add(new T.BoxGeometry(d.w, d.h - 8, 6), gm, 0, (d.h - 8) / 2, s * (d.d / 2 - 3), q); add(new T.BoxGeometry(6, d.h - 8, d.d - 12), gm, s * (d.w / 2 - 3), (d.h - 8) / 2, 0, q); });
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => add(new T.BoxGeometry(e, d.h, e), fm, sx * (d.w / 2 - e / 2), d.h / 2, sz * (d.d / 2 - e / 2), q)); }
  });
}
function genHTML(c) {
  const g = c.gen, G = E.GEN[g.t];
  return `<div class="genbox"><b>${G.label}: nümunə seçin</b><div class="gens" role="group">${Object.keys(G.v).map(v => `<button type="button" class="gen" data-act="genV" data-v="${v}" aria-pressed="${g.v === v}">${genThumb(g, v)}<span>${esc(G.v[v])}</span></button>`).join('')}</div>
    ${g.t === 'van' ? vanHTML(c) : g.t === 'tru' ? truHTML(c) : g.t === 'lau' ? lauHTML(c) : g.t === 'bed' ? bedHTML(c) : g.t === 'wic' ? wicHTML(c) : g.t === 'shop' ? shopHTML(c) : g.t === 'hall' ? hallHTML(c) : g.t === 'slat' ? slatHTML(c) : g.t === 'tv' && g.v === 'sym' ? tvSymHTML(c) : g.t === 'tv' && g.v === 'media' ? tvMediaHTML(c) : `<div class="dims">${stepFld('c.gen.W', g.t === 'desk' && (g.v === 'lamL' || g.v === 'mL') ? 'En (divar boyu)' : 'En', g.W, 10, 300, 6000)}${stepFld('c.gen.H', (g.t === 'tv' || g.t === 'loft') && g.v === 'wall' ? 'Rəflərin hündürlüyü' : g.t === 'desk' ? 'Masanın hündürlüyü' : 'Hündürlük', g.H, 10, 150, 2600)}${stepFld('c.gen.D', 'Dərinlik', g.D, 10, 150, 2000)}</div>`}
    ${g.t === 'desk' ? deskOptsHTML(c) : ''}
    ${g.t === 'loft' ? `${['hall', 'tetris', 'honey', 'stepcab', 'slatstep'].includes(g.v) ? '' : `<div class="dims">${stepFld('c.gen.n', g.v === 'hanger' ? 'Rəf sayı (asılqanlı: 2)' : 'Rəf sayı (üst səth daxil)', g.n, 1, 2, 10).replace('>mm<', '>əd.<')}</div>`}${loftGapsHTML(c)}
      ${(() => { const sg = (k, items, cur) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => `<button type="button" data-set="c.gen.${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
        const box = (title, info, body) => `<div class="fld"><span>${title}${info ? `<br><span class="info">${info}</span>` : ''}</span>${body}</div>`;
        const profs = E.METAL.filter(m => !m.strip && !m.rod).map(m => [m.id, m.id]), pats = Object.keys(E.BRACE_PAT).map(k => [k, E.BRACE_PAT[k]]);
        const scope = [['full', 'Bütöv (yuxarıdan aşağı)'], ['level', 'Hər iki rəf arasında']];
        if (E.LOFT_FIXED.includes(g.v)) { const usesBr = ['ladder', 'tower', 'slats', 'corner', 'honey', 'slatstep'].includes(g.v);
          return `<p class="info" style="margin:0">Hazır dizayn: ölçüləri, profili, rəngi və laminatı dəyişin — rəflər, metal və hesab özü yenidən qurulur. Ayrı-ayrı paneli dəyişmək üçün aşağıdakı «Panellər» siyahısından istifadə edin.</p>`
            + box('Dirəklər (şaquli profil)', '', sg('prof', profs, g.prof)) + box('Rəfin altındakı profil', 'qalın və ya nazik', sg('fprof', profs, g.fprof))
            + (usesBr ? box(g.v === 'ladder' ? 'Yan pillələrin materialı' : g.v === 'slats' || g.v === 'slatstep' ? 'Millərin materialı' : g.v === 'honey' ? 'Pətək naxışının materialı' : 'Bərkitmənin materialı', '', sg('bmat', E.METAL.filter(m => m.rod || m.strip || ['10x10', '15x15', '20x20'].includes(m.id)).map(m => [m.id, m.rod ? 'Katanka ' + m.id : m.strip ? 'Zolaq ' + m.id : 'Profil ' + m.id]), g.bmat)) : ''); }
        if (g.v === 'wall') return box('Dirəklər (şaquli profil)', '', sg('prof', profs, g.prof)) + box('Konsol profili', '', sg('fprof', profs, g.fprof));
        const nLv = Math.max(2, g.n || 2), nodes = [[0, 'Döşəmə']].concat(Array.from({ length: nLv }, (_, i) => [i + 1, i === nLv - 1 ? 'Üst' : 'Rəf ' + (i + 1)]));
        const FN = { back: 'Arxa', front: 'Ön', left: 'Sol yan', right: 'Sağ yan' };
        const cbRow = (q, i) => { if (q.u1 !== undefined) return `<div class="cbrow"><b>${i + 1}</b><span class="cbtxt">${FN[q.f]}: ${fmt(q.y1)} → ${fmt(q.y2)} mm hündürlükdə${Math.abs(q.u1 - q.u2) >= 20 ? ', en ' + fmt(Math.abs(q.u1 - q.u2)) + ' mm' : ''}</span><select class="inp" data-k="c.gen.cb.${i}.p">${[['half', 'Tək xətt'], ['x', 'X']].map(([v, l]) => `<option value="${v}"${q.p === v ? ' selected' : ''}>${l}</option>`).join('')}</select><button type="button" class="iconbtn" data-act="loftCbFlip" data-v="${i}" aria-label="Güzgü kimi çevir" title="Güzgü kimi çevir">⇄</button><button type="button" class="iconbtn" data-act="loftCbDel" data-v="${i}" aria-label="Sil">${ICO.trash}</button></div>`;
          const sel = (f, items) => `<select class="inp" data-k="c.gen.cb.${i}.${f}"${f === 'a' || f === 'b' ? ' data-type="int"' : ''}>${items.map(([v, l]) => `<option value="${v}"${String(q[f]) === String(v) ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
          return `<div class="cbrow"><b>${i + 1}</b>${sel('f', [['back', 'Arxa'], ['front', 'Ön'], ['left', 'Sol yan'], ['right', 'Sağ yan']])}${sel('a', nodes)}<span>→</span>${sel('b', nodes)}${sel('p', [['half', 'Tək xətt'], ['x', 'X']])}${q.p === 'half' ? `<button type="button" class="iconbtn" data-act="loftCbFlip" data-v="${i}" aria-label="İstiqaməti çevir" title="İstiqaməti çevir">${(q.a <= q.b ? q.ua : q.ub) ? '╲' : '╱'}</button>` : ''}<button type="button" class="iconbtn" data-act="loftCbDel" data-v="${i}" aria-label="Sil">${ICO.trash}</button></div>`; };
        const rk = g.v === 'rack' || g.v === 'rackX', shp = rk ? g.shape || 'rect' : 'rect', SH = E.loftShape(g);
        const shapeH = (rk ? box('Forma', shp === 'arch' ? 'yuxarıda hər aralığın üstündə ön və arxada qövs — dirəklərin profilindən əyilir' : shp === 'cap' ? 'yan çərçivələr dar tərəfi yumru, əyilmiş tək boru; rəflər yumru hissələrin arasındadır' : '', sg('shape', Object.keys(E.LOFT_SHAPE).map(k => [k, E.LOFT_SHAPE[k]]), shp))
            + (shp === 'arch' ? `<div class="dims">${stepFld('c.gen.ah', 'Tağın hündürlüyü (0 — avtomatik: ' + fmt(SH.ah) + ')', g.ah || 0, 10, 0, 1300)}</div>` : '')
            + (shp === 'cap' ? box('Barmaqlıq (kapsulun içində şaquli çubuqlar)', 'material — «Bərkitmənin materialı»', sg('grill', [['none', 'Yoxdur'], ['mid', 'Ortadakı çərçivələrdə'], ['ends', 'Kənar çərçivələrdə'], ['all', 'Hamısında']], g.grill || 'none'))
              + (g.grill && g.grill !== 'none' ? `<div class="dims">${stepFld('c.gen.gn', 'Çubuq sayı', g.gn || 5, 1, 1, 12).replace('>mm<', '>əd.<')}</div>` + (g.bpat !== 'none' || g.spat !== 'none' || (g.cb || []).length ? '' : box('Bərkitmənin materialı', '', sg('bmat', E.METAL.filter(m => m.rod || m.strip || ['10x10', '15x15', '20x20'].includes(m.id)).map(m => [m.id, m.rod ? 'Katanka ' + m.id : m.strip ? 'Zolaq ' + m.id : 'Profil ' + m.id]), g.bmat))) : '') : '') : '')
          + (shp !== 'cap' && g.v !== 'hanger' ? box('Sokl (alt rəfin altı)', g.base === 'front' ? 'öndən lövhə ilə bağlanır — korpus materialından' : '', sg('base', [['none', 'Açıq'], ['front', 'Ön panel ilə bağlı']], g.base || 'none')) : '');
        return shapeH + box('Dirəklər (şaquli profil)', '', sg('prof', profs, g.prof))
          + box('Rəf necə oturur', g.sfit === 'notch' ? 'rəf tam ölçüdə, 4 küncü dirək qalınlığında kəsilir' : 'rəf dirəklərin arasına girir — kəsik yoxdur, uzunluq metaldan metala', sg('sfit', [['inside', 'Dirəklərin arasında (kəsiksiz)'], ['notch', 'Tam ölçü, künclər kəsilir']], g.sfit || 'inside'))
          + box('Rəf metala necə bərkidilir', g.fix === 'direct' ? 'ucuz variant: profil yoxdur — laminat birbaşa 4 dirəyə şurupla vurulur (hər küncdə 2 şurup); yüngül yük üçün' : 'rəf profilin (çərçivənin) üstünə oturur və şurupla bərkidilir', sg('fix', [['frame', 'Profil (çərçivə) üstündə'], ['direct', 'Birbaşa 4 dirəyə — ucuz']], g.fix || 'frame'))
          + (g.fix !== 'direct' && g.sfit !== 'notch' ? box('Rəfin yan kənarı', g.cover ? 'yan profil rəflə eyni səviyyədədir — rəfin sağ və sol kənarı görünmür; altında da dayaq profili var' : 'rəfin yan kənarı açıq görünür', sg('cover', [[0, 'Açıq'], [1, 'Metalla örtülü (rəflə eyni səviyyədə)']], g.cover ? 1 : 0).replace(/data-set="c\.gen\.cover"/g, 'data-set="c.gen.cover" data-vt="int"'))
            + (g.cover ? box('Örtük profili', 'rəfin qalınlığına uyğun: 18 mm rəfə 20×20, 36 mm rəfə 40×40 (və ya 60×30); «Avtomatik» — rəfdən nazik olmayan ən uyğun profil', sg('cprof', [['', 'Avtomatik']].concat(profs.map(([id]) => [id, id + ((E.METAL_BY[id] || {}).b < (g.tk && g.tk !== 'none' ? 36 : E.matById(S, c.facade).t) ? ' · nazik' : '')])), g.cprof || '')) : '') : '')
          + (g.fix === 'direct' ? '' : (() => { const fr0 = E.loftFrame(g), none = !fr0.f && !fr0.b && !fr0.m && !fr0.s, tb = (k, l) => `<button type="button" data-act="loftFr" data-v="${k}" aria-pressed="${k === 'none' ? none : fr0[k]}">${l}</button>`;
              return box('Rəfin altındakı çərçivə (profil)', none ? (g.cover && g.sfit !== 'notch' ? 'altda profil yoxdur — rəf yan kənarlardakı metala şurupla bərkidilir' : 'diqqət: rəf heç nəyə söykənmir — yan kənarı metalla örtün və ya profil seçin') : 'bir neçəsini birdən seçmək olar', `<div class="seg" role="group" style="flex-wrap:wrap">${tb('f', 'Öndə')}${tb('b', 'Arxada')}${tb('m', 'Ortada')}${tb('s', 'Yanlarda')}${tb('none', 'Heç yerdə')}</div>`); })())
          + (g.fix === 'direct' ? '' : box('Çərçivə profili', 'qalın və ya nazik — dirəkdən ayrıca', sg('fprof', profs, g.fprof)))
          + box('Bərkitmə — arxada', '', sg('bpat', pats, g.bpat)) + (g.bpat !== 'none' ? box('Arxa bərkitmə necə', '', sg('bsc', scope, g.bsc || 'full')) : '')
          + box('Bərkitmə — yanlarda', '', sg('spat', pats, g.spat)) + (g.spat !== 'none' ? box('Yan bərkitmə necə', '', sg('ssc', scope, g.ssc || 'full')) : '')
          + box('Nöqtədən nöqtəyə bərkitmə', '«Bərkitmə əlavə et» — 3D-də metalın istənilən yerinə (dirək, profil) siçanla 2 dəfə toxunun: başlanğıc və son. Mavi nöqtələr rəf səviyyələridir — yaxına toxunanda ora yapışır.', `${(g.cb || []).map(cbRow).join('')}<div class="row">${ui.cbPick ? `<button type="button" class="btn pri" data-act="loftCbCancel">Seçim gedir — ləğv et</button>` : `<button type="button" class="btn pri" data-act="loftCbAdd">${ICO.plus} Bərkitmə əlavə et (2 nöqtə)</button>`}<button type="button" class="btn ghost" data-act="loftCbList">Siyahıdan əlavə et</button></div>`)
          + (g.bpat !== 'none' || g.spat !== 'none' || (g.cb || []).length ? box('Bərkitmənin materialı', '', sg('bmat', E.METAL.filter(m => m.rod || m.strip || ['10x10', '15x15', '20x20'].includes(m.id)).map(m => [m.id, m.rod ? 'Katanka ' + m.id : m.strip ? 'Zolaq ' + m.id : 'Profil ' + m.id]), g.bmat)) : '')
          + (['vert', 'horz'].includes(g.bpat) || ['vert', 'horz'].includes(g.spat) ? `<div class="dims">${stepFld('c.gen.nb', 'Düz xətt sayı', g.nb, 1, 1, 8).replace('>mm<', '>əd.<')}</div>` : '');
      })()}
      <div class="fld"><span>Rəflərin qalınlaşdırılması (36 mm)<br><span class="info">altdan eyni materialdan zolaq yapışdırılır, kromka enli olur</span></span><div class="seg" role="group" style="flex-wrap:wrap">${[['none', 'Yox — 18 mm'], ['front', 'Ön kənar 36 mm'], ['perim', 'Bütün kənarlar 36 mm']].map(([k, l]) => `<button type="button" data-set="c.gen.tk" data-v="${k}" aria-pressed="${g.tk === k}">${l}</button>`).join('')}</div></div>
      <div class="fld"><span>Metalın rəngi (toz boya)<br><span class="info">qızılı tonlar və xrom toz boyada baha olur — hesabda ayrıca sayılır</span></span><div class="seg" role="group" style="flex-wrap:wrap">${METAL_FINS().map(k => finBtn('data-set="c.gen.fin"', k, g.fin === k)).join('')}</div></div>
      <div class="fld"><span>Profilin divar qalınlığı<br><span class="info">dirək və çərçivə üçün; çəkiyə və qiymətə təsir edir</span></span>${wallSeg('data-set="c.gen.ws"', g.prof, g.ws)}</div>
      <div class="fld"><span>Rəflərin laminatı (rəngi)<br><span class="info">indi: ${esc(E.matById(S, c.facade).name)}</span></span>${decPick('loftDecor', c.facade)}</div>
      <p class="info" style="margin:0">Rəflərin materialı — «Material» bölməsində fasad materialı (məs. Sonoma palıd).${g.v === 'wall' ? ' Divar rəfinin altı döşəmədən 900 mm-dədir — panelin «Yer» bölməsində dəyişmək olar.' : ''}</p>` : ''}
    ${['tv', 'table', 'rec'].includes(g.t) && !(g.t === 'tv' && (g.v === 'media' || g.v === 'sym')) ? `<div class="fld"><span>Fasad rəngi (görünən panellər, qapılar)</span>${decPick('matSet', c.facade, 'c.facade')}</div><div class="fld"><span>Korpus rəngi (yanlar, rəflər)</span>${decPick('matSet', c.body, 'c.body')}</div>` : ''}
    ${facOptsHTML(c)}
    <p class="info" style="margin:0">Ölçünü dəyişəndə bütün panellər nümunəyə görə yenidən qurulur.${g.edited ? ' <b>Diqqət:</b> panellərdə əl ilə etdiyiniz dəyişikliklər silinəcək.' : ''} Sonra hər paneli ayrıca dəyişmək olar.</p></div>`;
}
async function regenFree(force) {
  const c = C(); if (!c || !c.gen) return;
  if (c.gen.edited && !force) {
    const ok = await dialog('<p>Panellər nümunəyə görə yenidən qurulsun?</p><p class="info" style="margin:0">Panellərdə əl ilə etdiyiniz dəyişikliklər silinəcək.</p>', [{ label: 'Ləğv et', v: false }, { label: 'Yenidən qur', v: true, cls: 'pri' }]);
    if (!ok) { renderCabArea(); return; }
  }
  c.gen.edited = false; c.panels = E.genPanels(c.gen);
  if (ui.part && ui.part.startsWith('fp:')) closeSheets();
  const pj = P(); pj.cabinets[ui.cab] = E.normCabinet(c, S); touchP(); mark3D(); V.fitKey = ''; renderCabArea(); renderTop(); renderChips();
}
function freeDims() { const c = C(), el = $('#freeDims'); if (!c || !el) return; el.textContent = fmt(c.W) + ' × ' + fmt(c.H) + ' × ' + fmt(c.D) + ' mm'; }
const fpMatName = (c, fp) => fp.mat === 'back' ? 'arxa (' + E.matById(S, c.back).name + ')' : fp.mat === 'body' ? 'korpus (' + E.matById(S, c.body).name + ')' : fp.mat === 'facade' ? 'fasad (' + E.matById(S, c.facade).name + ')' : E.matById(S, fp.mat).name;
function freeEdHTML(c, b) {
  const rows = c.panels.map((fp, i) => { const p = b.parts.find(x => x.fp === fp.id);
    return `<div class="mitem fprow${ui.part === 'fp:' + fp.id ? ' hl' : ''}" data-act="fpOpen" data-v="${fp.id}" role="button" tabindex="0">
      <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b><span class="info">${i + 1}.</span> ${FP_ICO[fp.shape]} ${esc(fp.name)}</b><span class="row" style="gap:4px;flex-wrap:nowrap"><button type="button" class="iconbtn" data-act="fpDup" data-v="${fp.id}" aria-label="Kopyala">${ICO.copy}</button><button type="button" class="iconbtn" data-act="fpDel" data-v="${fp.id}" aria-label="Sil">${ICO.trash}</button></span></div>
      <span class="info">${E.FREE_SHAPES[fp.shape]}${p ? ' · ' + fmt(p.L) + '×' + fmt(p.Wd) + ' mm' : ''}${fp.shape === 'ring' || fp.shape === 'curve' ? '' : ' · ' + E.FREE_ORIENT[fp.orient].toLowerCase()} · ${esc(fpMatName(c, fp))}</span></div>`; }).join('');
  return `<p class="info" style="margin:0">Resepşn, TV stend, masa və s. — panelləri bir-bir əlavə edin: forması, ölçüsü, yeri və materialı ayrıca. Panelə toxunun — redaktə açılır. 3D-də panelə toxunub seçmək, seçiləni tutub sürüşdürmək olar.</p>
    ${rows || '<p class="info">Hələ panel yoxdur.</p>'}
    <div class="fpadd">${Object.keys(E.FREE_SHAPES).map(k => `<button type="button" class="btn" data-act="fpAdd" data-v="${k}">${FP_ICO[k]} ${E.FREE_SHAPES[k]}</button>`).join('')}</div>`;
}
function fpOutHTML(p) {
  const pi = partInfo(); if (!pi) return '';
  const M = p.matId ? E.matById(S, p.matId) : p.mat === 'facade' ? pi.b.mats.facade : pi.b.mats.body;
  return `<b class="num">${fmt(p.L)} × ${fmt(p.Wd)} × ${fmt(M.t)}</b> mm · ${esc(M.name)}${p.ops ? '<br><span class="info">' + esc(E.opsText(p.ops)) + '</span>' : ''}`;
}
function drawFpSketch(p) {
  const el = $('#fpSketch'); if (!el || !p || !p.free) return;
  const lp = p.free.loop, us = lp.map(q => q[0]), vs = lp.map(q => q[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
  const Wb = Math.min(420, el.clientWidth || 320), Hb = 150, k = Math.min((Wb - 20) / (u1 - u0 || 1), (Hb - 20) / (v1 - v0 || 1)), ox = (Wb - (u1 - u0) * k) / 2, oy = (Hb - (v1 - v0) * k) / 2;
  const d = 'M' + lp.map(([u, v]) => f1(ox + (u - u0) * k) + ',' + f1(oy + (v1 - v) * k)).join('L') + 'Z';
  el.innerHTML = `<svg width="${Wb}" height="${Hb}" viewBox="0 0 ${Wb} ${Hb}" aria-hidden="true"><path d="${d}" fill="${p.group === 'free-f' ? 'var(--front)' : 'var(--board)'}" stroke="var(--ink)" stroke-width="1.3"/></svg>`;
}
// parça: növ (velur, buklə …) və rəng — pufik, döşək, yumşaq panellər üçün
function fabHTML(act, ft, fc, attrs) {
  const fb = (f, v, on, inner, cls, title) => `<button type="button"${cls ? ' class="' + cls + '"' : ''} data-act="${act}" data-f="${f}" data-v="${v}"${attrs || ''} aria-pressed="${on}"${title ? ' title="' + esc(title) + '"' : ''}>${inner}</button>`;
  return `<div class="fld"><span>Parça növü <span class="info">· ${E.fabPrice(S, ft)} ₼/m²</span></span><div class="seg" role="group" style="flex-wrap:wrap">${E.FAB_TYPES.map(([k, l]) => fb('ft', k, ft === k, esc(l))).join('')}</div></div>
    <div class="fld"><span>Parçanın rəngi <span class="info">· ${esc((E.FAB_COLORS.find(x => x[0] === fc) || [0, fc])[1])}</span></span><div class="fins cols fabs" role="group" aria-label="Parçanın rəngi">${E.FAB_COLORS.map(([c0, n]) => fb('fc', c0, fc === c0, `<i style="background:${c0}"></i>${esc(n)}`, 'fin', n)).join('')}</div></div>`;
}
function fpEdHTML(c, b, p) {
  const fp = c.panels.find(x => x.id === p.fp); if (!fp) return '';
  const sh = fp.shape, rr = sh === 'ring' || sh === 'curve' || sh === 'leg' || sh === 'tube' || sh === 'brace';
  const nf = (k, label, v, min, max, unit, sub) => `<div class="line"><span>${label}${sub ? '<br><span class="info">' + sub + '</span>' : ''}</span>${mmIn('fp.' + k, v, min, max, 'in-fp-' + k, unit || 'mm', label)}</div>`;
  const hLab = fp.orient === 'flat' ? 'Dərinlik' : 'Hündürlük';
  let dims = '';
  if (sh === 'rect') dims = nf('w', 'En', fp.w, 20, 6000) + nf('h', hLab, fp.h, 20, 6000) + nf('r', 'Künc radiusu', fp.r, 0, 3000, 'mm', '0 — düz künc')
    + `<div class="row">${[[0, 'Düz'], [30, 'R30'], [100, 'R100'], [Math.min(fp.w, fp.h) / 2, 'Yarımdairə uclar']].map(([v, l]) => `<button type="button" class="btn ghost" data-act="fpSet" data-f="r" data-v="${v}" style="min-height:34px">${l}</button>`).join('')}</div>`;
  else if (sh === 'circle') dims = nf('w', 'Diametr', fp.w, 20, 6000);
  else if (sh === 'oval') dims = nf('w', 'En', fp.w, 20, 6000) + nf('h', hLab, fp.h, 20, 6000);
  else if (sh === 'dshape') dims = nf('w', 'En (düz tərəf)', fp.w, 20, 6000) + nf('h', 'Qövsün dərinliyi', fp.h, 20, 6000);
  else if (sh === 'ring') dims = nf('R2', 'Xarici radius', fp.R2, 60, 6000) + nf('R1', 'Daxili radius', fp.R1, 0, 6000) + nf('ang', 'Bucaq', fp.ang, 5, 300, '°');
  else if (sh === 'tube' || sh === 'brace') dims = `<div class="fld"><span>Profil</span><div class="seg" role="group" style="flex-wrap:wrap">${E.METAL.filter(m => sh === 'brace' ? (m.strip || m.rod || ['10x10', '15x15', '20x20'].includes(m.id)) : !m.strip && !m.rod).map(m => `<button type="button" data-act="fpSet" data-f="prof" data-v="${m.id}" aria-pressed="${fp.prof === m.id}">${m.rod ? 'Katanka ' + m.id : m.id}</button>`).join('')}</div></div>`
    + (sh === 'tube' ? `<div class="fld"><span>İstiqamət</span><div class="seg" role="group">${[['y', 'Şaquli (dirək)'], ['x', 'Soldan sağa'], ['z', 'Öndən arxaya']].map(([k, l]) => `<button type="button" data-act="fpSet" data-f="axis" data-v="${k}" aria-pressed="${fp.axis === k}">${l}</button>`).join('')}</div></div>` + nf('w', 'Uzunluq', fp.w, 20, 6000)
      : `<div class="fld"><span>Naxış</span><div class="seg" role="group" style="flex-wrap:wrap">${Object.keys(E.BRACE_PAT).filter(k => k !== 'none').map(k => `<button type="button" data-act="fpSet" data-f="pat" data-v="${k}" aria-pressed="${fp.pat === k}">${E.BRACE_PAT[k]}</button>`).join('')}</div></div>`
        + (fp.pat === 'vert' || fp.pat === 'horz' ? nf('nb', 'Xətt sayı', fp.nb, 1, 12, 'əd.') : fp.pat === 'half' || fp.pat === 'xcut' ? `<div class="row"><button type="button" class="btn ghost" data-act="fpSet" data-f="flip" data-v="${fp.flip ? 0 : 1}">Diaqonalı çevir</button></div>` : '')
        + `<div class="fld"><span>Müstəvi</span><div class="seg" role="group">${[['front', 'Arxada / öndə'], ['side', 'Yanda']].map(([k, l]) => `<button type="button" data-act="fpSet" data-f="orient" data-v="${k}" aria-pressed="${fp.orient === k}">${l}</button>`).join('')}</div></div>` + nf('w', 'En', fp.w, 20, 6000) + nf('h', 'Hündürlük', fp.h, 20, 6000))
    + (sh === 'tube' ? `<div class="fld"><span>Divar qalınlığı</span>${wallSeg('data-act="fpSet" data-f="ws"', fp.prof, fp.ws)}</div>` : '')
    + `<div class="fld"><span>Rəng</span><div class="seg" role="group" style="flex-wrap:wrap">${METAL_FINS().map(k => finBtn('data-act="fpSet" data-f="fin"', k, fp.fin === k)).join('')}</div></div>`;
  else if (sh === 'soft') dims = `<div class="fld"><span>Nədir</span><div class="seg" role="group" style="flex-wrap:wrap">${Object.entries(E.SOFT_K).map(([k, l]) => `<button type="button" data-act="fpSet" data-f="sk" data-v="${k}" aria-pressed="${fp.sk === k}">${esc(l)}</button>`).join('')}</div></div>`
    + nf('w', 'En', fp.w, 20, 6000) + nf('h', 'Hündürlük', fp.h, 10, 3000) + nf('sd', fp.sk === 'panel' ? 'Qalınlıq (porolon)' : 'Dərinlik', fp.sd, 10, 1500) + fabHTML('fpSet', fp.ft, fp.fc)
    + `<p class="info" style="margin:0">Parça detalı üzlükçüdə hazırlanır — kəsim siyahısına düşmür. Hesaba parça (səth × 1,3) və iş + porolon yazılır.</p>`;
  else if (sh === 'leg') dims = `<div class="pats legs" role="group">${E.LEGS.map(l => `<button type="button" class="pat" data-act="fpSet" data-f="leg" data-v="${l.id}" aria-pressed="${fp.leg === l.id}">${legIcon(l.id, fp.leg === l.id ? fp.fin : l.fin)}<span>${esc(l.name)}</span></button>`).join('')}</div>`
    + `<div class="seg" role="group" style="flex-wrap:wrap">${Object.keys(E.LEG_FIN).map(k => `<button type="button" data-act="fpSet" data-f="fin" data-v="${k}" aria-pressed="${fp.fin === k}">${E.LEG_FIN[k].name}</button>`).join('')}</div>`
    + nf('h', 'Hündürlük', fp.h, 20, 1200) + nf('w', 'Diametr / en', fp.w, 10, 200);
  else dims = nf('R2', 'Radius (xarici üz)', fp.R2, 60, 6000) + nf('ang', 'Bucaq', fp.ang, 5, 300, '°') + nf('h', 'Hündürlük', fp.h, 20, 3000);
  const mats = `${fp.mat === 'back' ? `<option value="back" selected>Arxa divar — ${esc(E.matById(S, c.back).name)}</option>` : ''}<option value="body"${fp.mat === 'body' ? ' selected' : ''}>Korpus — ${esc(E.matById(S, c.body).name)}</option><option value="facade"${fp.mat === 'facade' ? ' selected' : ''}>Fasad — ${esc(E.matById(S, c.facade).name)}</option>` + S.materials.map(m => `<option value="${esc(m.id)}"${fp.mat === m.id ? ' selected' : ''}>${esc(m.name)} · ${fmt(m.t)} mm</option>`).join('');
  return `<div class="pinfo" id="fpOut">${fpOutHTML(p)}</div>
    <div class="psk" id="fpSketch"></div>
    <h4 class="ph4" data-tl="Forma">Forma və ölçü</h4>
    <label class="fld"><span>Adı</span><input class="inp" data-k="fp.name" value="${esc(fp.name)}" maxlength="40"></label>
    <div class="seg fpshape" role="group" style="flex-wrap:wrap">${Object.keys(E.FREE_SHAPES).map(k => `<button type="button" data-act="fpShape" data-v="${k}" aria-pressed="${sh === k}">${FP_ICO[k]} ${E.FREE_SHAPES[k]}</button>`).join('')}</div>
    ${!rr ? `<div class="fld"><span>Necə durur</span><div class="seg" role="group" style="flex-wrap:wrap">${Object.keys(E.FREE_ORIENT).map(k => `<button type="button" data-act="fpSet" data-f="orient" data-v="${k}" aria-pressed="${fp.orient === k}">${E.FREE_ORIENT[k]}</button>`).join('')}</div></div>` : ''}
    ${dims}
    ${sh === 'rect' && fp.orient === 'front' ? `<div class="fld"><span>Fasadın üzü<br><span class="info">xonça — CNC frez naxışı; adətən MDF membranda</span></span><div class="seg" role="group" style="flex-wrap:wrap"><button type="button" data-act="fpCnc" data-f="off" data-v="${fp.id}" aria-pressed="${!fp.cnc}">Düz</button>${E.CNC.map(x => `<button type="button" data-act="fpCnc" data-f="${x.id}" data-v="${fp.id}" aria-pressed="${!!fp.cnc && fp.cnc.p === x.id}">${esc(x.name)}</button>`).join('')}</div>${fp.cnc ? `<div class="line"><span>Qızılı patina</span><button type="button" class="sw" role="switch" aria-checked="${!!fp.cnc.gold}" data-act="fpCnc" data-f="gold" data-v="${fp.id}" aria-label="Qızılı patina"></button></div>` : ''}</div>` : ''}
    ${sh === 'rect' && fp.orient === 'front' ? fpDoorHTML(fp) : ''}
    ${sh === 'curve' ? '<p class="info" style="margin:0">Əyri panel: kəsim siyahısına açılmış ölçü (qövs uzunluğu × hündürlük) düşür. Flex MDF, əyilən fanera və ya arxadan yarıq (kerf) kəsimi ilə əyilir.</p>' : ''}
    <h4 class="ph4" data-tl="Yer">Yeri</h4>
    <p class="info" style="margin:0">${rr ? 'X və Z — qövsün dairə mərkəzi' : 'X və Z — panelin mərkəzi'}; hündürlük — panelin alt kənarı döşəmədən.</p>
    ${nf('x', 'X — soldan sağa', fp.x, -5000, 12000)}${nf('z', 'Z — arxadan önə', fp.z, -5000, 12000)}${nf('y', 'Hündürlük (altı)', fp.y, -5000, 12000)}
    ${nf('rot', 'Fırlanma', fp.rot, -360, 360, '°', 'yuxarıdan baxanda')}
    <div class="row">${[-90, -15, 15, 90].map(v => `<button type="button" class="btn ghost" data-act="fpRot" data-v="${v}" style="min-height:34px">${v > 0 ? '+' : '−'}${Math.abs(v)}°</button>`).join('')}</div>
    ${sh === 'soft' ? '<div hidden>' : `<h4 class="ph4" data-tl="Material">Material və kromka</h4>
    ${matPickHTML('fp.mat', fp.mat === 'body' ? c.body : fp.mat === 'facade' ? c.facade : fp.mat === 'back' ? c.back : fp.mat, [['body', 'Korpus rəngi', fp.mat === 'body'], ['facade', 'Fasad rəngi', fp.mat === 'facade']].concat(fp.mat === 'back' || /arxa/i.test(fp.name) ? [['back', 'Arxa (DVP)', fp.mat === 'back']] : []), `<select class="inp" data-k="fp.mat" aria-label="Material">${mats}</select>`)}`}
    ${fp.orient === 'front' && (fp.mat === 'back' || /arxası/i.test(fp.name)) ? E.hasThickBack(c, S, fp.id) ? `<div class="fld"><span>Laminat arxa necə vurulsun?<br><span class="info">içəridən: yanların, altın və üstün arasına oturur, rəf və arakəsmələr arxa qalınlığı qədər qısa kəsilir; arxadan üstə: bütün qutunu arxadan örtür</span></span><div class="seg" role="group"><button type="button" data-set="c.backIn" data-vt="int" data-v="1" aria-pressed="${c.backIn !== false}">İçəridən</button><button type="button" data-set="c.backIn" data-vt="int" data-v="0" aria-pressed="${c.backIn === false}">Arxadan üstə</button></div></div>` : '' : ''}
    <div class="fld"><span>Kontur kromkası</span><div class="seg" role="group" style="flex-wrap:wrap"><button type="button" data-act="fpSet" data-f="edge" data-v="-1" aria-pressed="${fp.edge === -1}">Ümumi (${ethL(S.edge.front)})</button>${[0].concat(E.EDGE_TH).map(v => `<button type="button" data-act="fpSet" data-f="edge" data-v="${v}" aria-pressed="${fp.edge === v}">${ethL(v)}</button>`).join('')}</div></div>
    ${sh === 'soft' ? '</div>' : ''}
    ${sh === 'rect' && fp.orient === 'flat' ? `<div class="fld"><span>Qalınlaşdırma (2 × qalınlıq)<br><span class="info">masa üstü, rəf: altdan ${fmt(S.thickW || 80)} mm zolaq yapışdırılır</span></span><div class="seg" role="group" style="flex-wrap:wrap">${[['none', 'Yox'], ['front', 'Ön kənar'], ['perim', 'Bütün kənarlar']].map(([k, l]) => `<button type="button" data-act="fpSet" data-f="tk" data-v="${k}" aria-pressed="${fp.tk === k}">${l}</button>`).join('')}</div></div>` : ''}
    <div class="row"><button type="button" class="btn" data-act="fpDup" data-v="${fp.id}">${ICO.copy} Kopyala</button><button type="button" class="btn danger" data-act="fpDel" data-v="${fp.id}">${ICO.trash} Sil</button></div>`;
}
// istənilən öndən baxan paneli qapıya çevirmək: növ (LDSP, şüşə, alüminium), açılış, şüşə və profil
const HP_OPTS = [['', 'Avtomatik'], ['bottom', 'Aşağıda'], ['center', 'Ortada'], ['top', 'Yuxarıda']];
function fpDoorHTML(fp) {
  const b = (f, v, l, on) => `<button type="button" data-act="fpDoor" data-f="${f}" data-x="${v}" data-v="${fp.id}" aria-pressed="${on}">${l}</button>`;
  const isD = fp.hw === 'door', dst = fp.dst || '', op = fp.op || fp.hinge;
  let h = `<h4 class="ph4" data-tl="Qapı">Qapı</h4><div class="fld"><span>Bu panel nədir</span><div class="seg" role="group" style="flex-wrap:wrap">${b('hw', '', 'Adi panel', !fp.hw)}${b('hw', 'door', 'Qapı', isD)}${b('hw', 'drawer', 'Siyirmə fasadı', fp.hw === 'drawer')}</div></div>`;
  const hpRow = `<div class="fld"><span>Tutacağın yeri${!fp.hp ? ' <span class="info">· ' + (isD && fp.op === 'up' ? 'yuxarı açılan qapıda aşağıda, ortada' : isD && fp.op === 'down' ? 'aşağı açılan qapıda yuxarıda, ortada' : 'avtomatik') + '</span>' : ''}</span><div class="seg" role="group" style="flex-wrap:wrap">${HP_OPTS.map(([v, l]) => b('hp', v, l, (fp.hp || '') === v)).join('')}</div></div>`;
  if (!isD) return h + (fp.hw ? hpRow : '');
  h += hpRow;
  h += `<div class="fld"><span>Qapının növü</span><div class="seg" role="group" style="flex-wrap:wrap">${b('dst', '', 'LDSP / MDF', !dst)}${b('dst', 'glass', 'Şüşə (çərçivəsiz)', dst === 'glass')}${b('dst', 'alu', 'Alüminium profil + şüşə', dst === 'alu')}</div></div>
    <div class="fld"><span>Açılış</span><div class="seg" role="group" style="flex-wrap:wrap">${b('op', 'L', 'Petlə solda', op === 'L' && !fp.op)}${b('op', 'R', 'Petlə sağda', op === 'R' && !fp.op)}${b('op', 'up', 'Yuxarı (qaldırıcı)', fp.op === 'up')}${b('op', 'down', 'Aşağı açılır', fp.op === 'down')}</div></div>`;
  if (dst) h += `<div class="fld"><span>Şüşə</span><div class="seg" role="group" style="flex-wrap:wrap">${E.GLASS_TYPES.map(([v, l]) => b('gl', v, l, fp.gl === v)).join('')}</div></div>`;
  if (dst === 'alu') h += `<div class="fld"><span>Profil</span><div class="seg" role="group" style="flex-wrap:wrap">${E.PROF_COLORS.map(x => b('pfc', x[0], x[1], fp.pfc === x[0])).join('')}</div><div class="seg" role="group" style="flex-wrap:wrap">${E.PROF_W.map(x => b('pfw', x[0], x[1], fp.pfw === x[0])).join('')}</div></div>`;
  if (dst) h += `<p class="info" style="margin:0">LDSP kəsim siyahısına düşmür — «Şüşə və profil sifarişi»ndədir.</p>`;
  else if (!fp.op && fp.shape === 'rect' && fp.orient === 'front') { const bp = (E.build(C(), S).parts || []).find(q => q.key === 'fp:' + fp.id); h += glazeHTML(fp, bp, (f, v, l, on) => b(f, v, l, on), 'fp'); }
  return h;
}
const FP_DEF = { soft: { w: 800, h: 450, sd: 400, sk: 'pouf', ft: 'velur', fc: '#8b8f94' }, tube: { w: 1000, axis: 'y', prof: '25x25', fin: 'black' }, brace: { w: 800, h: 1200, prof: 'Ø8', pat: 'x', fin: 'black', orient: 'front' }, leg: { w: 45, h: 300, leg: 'taper' }, rect: { w: 800, h: 400, r: 0 }, circle: { w: 600, h: 600 }, oval: { w: 1200, h: 700 }, dshape: { w: 1200, h: 600 }, ring: { R1: 600, R2: 900, ang: 90 }, curve: { R2: 900, ang: 90, h: 750 } };
function fpCmd(a, t) {
  const c = C(); if (!c || !c.panels) return;
  const id = t.dataset.v, fp = c.panels.find(x => x.id === id) || (ui.part && c.panels.find(x => 'fp:' + x.id === ui.part));
  if (a === 'fpOpen') { openPart('fp:' + id); renderSecEd(); return; }
  if (a === 'fpAdd') {
    const b = E.build(c, S), o = b.origin || { x: 0, y: 0, z: 0 }, k = t.dataset.v, d = FP_DEF[k] || {};
    const n = E.fpanel(Object.assign({ name: E.FREE_SHAPES[k] + ' ' + (c.panels.length + 1), shape: k }, d));
    const half = k === 'ring' || k === 'curve' ? 0 : (n.w / 2);
    n.x = Math.round(o.x + (c.panels.length ? b.W : 0) + half + (c.panels.length ? 150 : 0)); n.z = Math.round(o.z + (c.panels.length ? b.D / 2 : 300)); n.y = k === 'curve' || k === 'leg' || k === 'soft' ? 0 : 700;
    c.panels.push(n); afterEdit('fp.add', 'btn'); openPart('fp:' + n.id); renderSecEd(); toast(E.FREE_SHAPES[k] + ' əlavə olundu — ölçü və yerini yazın'); return;
  }
  if (!fp) return;
  if (a === 'fpDup') { const n = Object.assign(E.clone(fp), { id: E.uid(), name: fp.name + ' (kopya)', x: fp.x + 100 }); c.panels.splice(c.panels.indexOf(fp) + 1, 0, n); afterEdit('fp.dup', 'btn'); openPart('fp:' + n.id); renderSecEd(); toast('Panel kopyalandı (100 mm sağa)'); return; }
  if (a === 'fpDel') { c.panels.splice(c.panels.indexOf(fp), 1); if (ui.part === 'fp:' + fp.id) closeSheets(); afterEdit('fp.del', 'btn'); toast('Panel silindi'); return; }
  if (a === 'fpShape') { const k = t.dataset.v; fp.shape = k; const d = FP_DEF[k]; if (k === 'circle') { fp.h = fp.w; } if (k === 'ring' || k === 'curve') { Object.assign(fp, { R2: fp.R2 || d.R2, ang: fp.ang || d.ang }); if (k === 'curve' && fp.h < 100) fp.h = d.h; } afterEdit('fp.shape', 'btn'); return; }
  if (a === 'fpSet') { const f = t.dataset.f, v = t.dataset.v; if (f === 'sk' && fp.sk !== v) { fp.sd = v === 'panel' ? 40 : v === 'cushion' ? 60 : 400; if (v === 'cushion') fp.h = 60; if (v === 'pouf' && fp.h < 300) fp.h = 450; }
    fp[f] = f === 'orient' || f === 'leg' || f === 'fin' || f === 'prof' || f === 'axis' || f === 'pat' || f === 'tk' || f === 'sk' || f === 'ft' || f === 'fc' ? v : f === 'flip' ? v === '1' : parseFloat(v); if (f === 'leg') fp.fin = (E.LEG_BY[v] || {}).fin; afterEdit('fp.' + f, 'btn'); return; }
  if (a === 'fpCnc') { const v = t.dataset.f; if (v === 'off') delete fp.cnc; else if (v === 'gold') fp.cnc = Object.assign({ p: 'classic', f: 0 }, fp.cnc, { gold: !(fp.cnc && fp.cnc.gold) }); else fp.cnc = Object.assign({ f: 0, gold: false }, fp.cnc, { p: v }); fp.fac = true; afterEdit('fp.cnc', 'btn'); return; }
  if (a === 'fpDoor') { const f = t.dataset.f, x = t.dataset.x;
    if (f === 'hw') { if (x) { fp.hw = x; fp.fac = true; } else { delete fp.hw; delete fp.dst; delete fp.op; } }
    else if (f === 'op') { if (x === 'up' || x === 'down') fp.op = x; else { delete fp.op; fp.hinge = x; } }
    else if (f === 'dst') { if (x) fp.dst = x; else delete fp.dst; }
    else if (f === 'pfw') fp.pfw = +x; else if (f === 'hp' && !x) delete fp.hp;
    else if (f === 'gzm' || f === 'gzf' || f === 'gzn') fp[f] = +x;
    else if (f === 'gz' || f === 'gzs') { fp[f] = x; delete fp.gzm; }
    else fp[f] = x;
    afterEdit('fp.' + f, 'btn'); return; }
  if (a === 'fpRot') { let r = (fp.rot || 0) + parseFloat(t.dataset.v); while (r > 180) r -= 360; while (r < -180) r += 360; fp.rot = r; afterEdit('fp.rot', 'btn'); }
}
function legIcon(style, fin) {
  const sil = E.legSil(style, 100, 40), F = E.LEG_FIN[fin] || {}, d = 'M' + sil.map(([x, y]) => f1(30 + x * 0.42) + ',' + f1(48 - y * 0.42)).join('L') + 'Z';
  return `<svg width="60" height="52" viewBox="0 0 60 52" aria-hidden="true"><rect x="8" y="2" width="44" height="6" rx="1" fill="var(--board)" stroke="var(--ink)" stroke-width=".8"/><path d="${d}" fill="${F.color || 'var(--board)'}" stroke="var(--ink)" stroke-width=".8"/></svg>`;
}
// metal ayaqlı karkas: profil, rəng, çərçivə
function metalBaseHTML(c, seg) {
  const pl = c.plinth, profs = E.METAL.filter(m => !m.rod && !m.strip && m.a >= 15);
  const fins = Object.keys(E.LEG_FIN).filter(k => E.LEG_FIN[k].metal || k === 'white');
  return `<div class="line sub"><span>Profil</span><select class="inp" id="in-c-mprof" data-k="c.plinth.prof" style="width:auto">${profs.map(m => `<option value="${esc(m.id)}"${m.id === pl.prof ? ' selected' : ''}>${esc(E.metalName(m.id))}</option>`).join('')}</select></div>
    <div class="line sub"><span>Rəng (toz boya)</span><select class="inp" id="in-c-mfin" data-k="c.plinth.fin" style="width:auto">${fins.map(k => `<option value="${k}"${k === pl.fin ? ' selected' : ''}>${esc(E.LEG_FIN[k].name)}</option>`).join('')}</select></div>
    <div class="fld"><span>Çərçivə (tirlər)</span>${seg('c.plinth.frame', pl.frame, [['top', 'Yalnız üst'], ['both', 'Üst və alt'], ['none', 'Yoxdur']])}</div>
    <p class="info" style="margin:0">Küncdə və ortada metal ayaqlar, aralarında tirlər qaynaqla birləşir; korpus üstünə qoyulub altdan şurupla bərkidilir. Metal kəsim siyahısı və toz boya hesabda avtomatik.</p>`;
}
function legPickHTML(c) {
  const L = c.plinth.leg || {}, cur = E.LEG_BY[L.style] || E.LEGS[0];
  return `<div class="fld sub"><span>Ayağın forması</span><div class="pats legs" role="group">${E.LEGS.map(l => `<button type="button" class="pat" data-act="legStyle" data-v="${l.id}" aria-pressed="${cur.id === l.id}">${legIcon(l.id, l.id === cur.id ? L.fin : l.fin)}<span>${esc(l.name)}</span></button>`).join('')}</div></div>
    <div class="fld sub"><span>Rəngi</span><div class="seg" role="group" style="flex-wrap:wrap">${Object.keys(E.LEG_FIN).map(k => `<button type="button" data-set="c.plinth.leg.fin" data-v="${k}" aria-pressed="${L.fin === k}">${E.LEG_FIN[k].name}</button>`).join('')}</div></div>
    <div class="grid2"><label class="fld"><span>Diametr / en</span>${mmIn('c.plinth.leg.d', L.d || cur.d, 10, 120, 'in-leg-d', 'mm', 'Ayaq diametri')}</label><label class="fld"><span>Sayı (0 — özü)</span>${mmIn('c.plinth.leg.n', L.n || 0, 0, 12, 'in-leg-n', 'əd.', 'Ayaq sayı')}</label></div>
    <p class="info" style="margin:0">«${esc(cur.name)}» — adətən ${cur.h[0]}–${cur.h[1]} mm, ${fmt((S.legPrices || {})[cur.id] !== undefined ? S.legPrices[cur.id] : cur.id === 'std' ? S.hw.leg : cur.price)} ₼/əd.</p>`;
}
const OBST = { column: { n: 'Kolon', d: 'şaquli beton sütun' }, beam: { n: 'Riger (kiriş)', d: 'tavan altında üfüqi beton' }, pipe: { n: 'Boru', d: 'su / qaz / isitmə borusu' } };
function obstHTML(c) {
  const L = c.obst || [];
  const f = (i, k, lab, v, min, max) => `<label class="fld"><span>${lab}</span>${mmIn('c.obst.' + i + '.' + k, v, min, max, 'in-ob-' + k + i, 'mm', lab)}</label>`;
  return `<div class="fld"><span>Kolon, riger, boru<br><span class="info">şkaf bunların ətrafında kəsilir: kolon — rəf və panellər arxadan kəsilir, arakəsmə qısalır; riger — yan panellərin yuxarı-arxa küncü, üst panel və arxalıq kəsilir</span></span>
    ${L.map((o, i) => `<div class="obrow"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div class="seg" role="group" style="flex-wrap:wrap">${Object.keys(OBST).map(k => `<button type="button" data-set="c.obst.${i}.type" data-v="${k}" aria-pressed="${o.type === k}">${OBST[k].n}</button>`).join('')}</div><button type="button" class="iconbtn" data-act="obstDel" data-i="${i}" aria-label="Sil">${ICO.trash}</button></div>
      <span class="info">${OBST[o.type].d}</span>
      ${o.type === 'beam'
        ? `<div class="grid2">${f(i, 'y', 'Altı döşəmədən', o.y, 0, 4000)}${f(i, 'd', 'Divardan çıxır', o.d, 0, 1500)}${f(i, 'x', 'Soldan başlayır', o.x, -500, 6500)}${f(i, 'w', 'Uzunluğu', o.w, 10, 7000)}</div>`
        : `<div class="grid3">${f(i, 'x', o.type === 'column' ? 'Soldan (sol kənarı)' : 'Soldan (mərkəzi)', o.x, -500, 6500)}${f(i, 'w', o.type === 'column' ? 'En' : 'Diametr', o.w, 10, 2000)}${f(i, 'd', o.type === 'column' ? 'Divardan çıxır' : 'Divardan (mərkəzi)', o.d, 0, 1500)}</div>`}</div>`).join('')}
    <div class="row"><button type="button" class="btn ghost" data-act="obstAdd" data-v="column">${ICO.plus} Kolon</button><button type="button" class="btn ghost" data-act="obstAdd" data-v="beam">${ICO.plus} Riger (kiriş)</button><button type="button" class="btn ghost" data-act="obstAdd" data-v="pipe">${ICO.plus} Boru</button></div></div>`;
}
// Mətbəx modulu: standart ölçülər bir toxunuşla
function kitchenChips(c) {
  const kt = E.kitchenOf(c), K = kt && E.KSTD[kt]; if (!K) return '';
  const row = (k, lab, list, cur) => `<div class="kchips"><span>${lab}</span>${list.map(v => `<button type="button" class="chip${Math.round(cur) === v ? ' on' : ''}" data-act="kstd" data-f="${k}" data-v="${v}">${v}</button>`).join('')}</div>`;
  const wt = c.worktop && c.worktop.on ? c.worktop.t : 0;
  return `<div class="kstd"><b>Mətbəx ${K.name} — standart ölçülər</b>
    ${row('W', 'En', K.W, c.W)}${row('H', kt === 'base' ? 'Hündürlük (səthsiz)' : 'Hündürlük', K.H, c.H)}${row('D', 'Dərinlik', K.D, c.D)}${K.elevStd ? row('elev', 'Altı yerdən', K.elevStd, c.elev) : ''}
    <span class="info">${kt === 'base' ? 'Korpus 720 + ayaq 100–150 mm; səthlə (' + (wt || 38) + ' mm) ' + fmt(c.H + (wt || 0)) + ' mm. Dərinlik qapı daxil; səth ' + fmt(c.D + ((c.worktop || {}).over || 20)) + ' mm.' : kt === 'wall' ? 'Üst modul səthdən 550–650 mm yuxarı asılır; dərinlik 300–350 mm.' : 'Penal: soba, soyuducu, mikrodalğalı üçün; hündürlük üst modulların üstü ilə bir səviyyədə.'}</span></div>`;
}
// Üst / alt panellər: antresol varsa antresol və əsas korpus ayrıca bloklarda
function topBottomHTML(c, seg) {
  const T3 = [['between', 'Yanlar arasında'], ['over', 'Yanların üstündə'], ['rails', '2 planka']];
  const botSeg = lab => `<div class="fld"><span>${lab}</span>${seg('c.bottom', c.plinth.type === 'panel' ? 'between' : c.bottom, [['between', 'Yanlar arasında'], ['under', 'Yanların altında']], v => v === 'under' && c.plinth.type === 'panel')}</div>`;
  const antH = `<div class="line"><span>Antresol hündürlüyü<br><span class="info">xarici: şkafın üstündən antresolun altına qədər · 0 — yoxdur</span></span>${mmIn('c.antresol', c.antresol, 0, 1500, 'in-c-ant', 'mm', 'Antresol')}</div>`;
  if (!(c.antresol > 0)) return `<div class="fld"><span>Üst panel</span>${seg('c.top', c.top, T3)}</div>${botSeg('Alt panel')}${antH}`;
  const kupe = c.doors.type === 'sliding', box = c.antMode === 'box' && !kupe;
  return `<div class="antparts"><b>Antresol</b>${antH}<p class="info" style="margin:0">${antInfo(c)}</p>
      ${!kupe ? `<div class="fld"><span>Yığılması</span>${seg('c.antMode', c.antMode, [['shared', 'Ümumi yanlarla'], ['box', 'Ayrıca korpus (qutu)']])}<span class="info">${box ? 'Antresol ayrıca qutudur: öz yanları, altı, üstü və arxası var — əsas korpusun üstünə qoyulur.' : 'Yan panellər yerdən yuxarıya qədər bütövdür, antresol onların arasındadır.'}</span></div>` : '<span class="info">Kupe şkafda antresol ümumi yanlarla qurulur.</span>'}
      <div class="fld"><span>Antresolun üstü <span class="info">(şkafın ən üstü)</span></span>${seg('c.top', c.top, T3)}</div>
      <div class="fld"><span>Antresolun altı</span>${box ? seg('c.abot', c.abot, [['between', 'Yanlar arasında'], ['under', 'Yanların altında'], ['rails', '2 planka']]) : seg('c.abot', c.abot === 'rails' ? 'rails' : 'between', [['between', 'Tam rəf (yanlar arasında)'], ['rails', '2 planka (ön və arxa)']])}</div></div>
    <div class="antparts"><b>Əsas (aşağı) korpus</b>
      ${box ? `<div class="fld"><span>Əsas korpusun üstü</span>${seg('c.ltop', c.ltop, T3)}</div>` : '<span class="info">Əsas korpusun üstü — antresolun altıdır (yuxarıda seçilir).</span>'}
      ${botSeg('Əsas korpusun altı')}</div>`;
}
function antInfo(c) {
  const b = E.build(c, S), t = b.t, A = c.antresol;
  if (!(b.antBox || b.antY !== null)) return '';
  const inner = A - 2 * t;
  if (b.antBox) { const as = b.parts.find(p => p.key === 'aside:L'); return 'Antresol qutusu ' + fmt(A) + ' mm: yanlar ' + fmt(as ? as.L : A) + ' mm' + (c.top === 'over' ? ' (üst panel ' + fmt(t) + ' mm yanların üstündə)' : '') + ', alt və üst panel ' + fmt(t) + ' mm, içi ' + fmt(inner) + ' mm. Aşağı korpus ' + fmt(c.H - A) + ' mm.'; }
  return 'Antresol ' + fmt(A) + ' mm: antresol rəfi ' + fmt(t) + ' + iç ' + fmt(inner) + ' + üst panel ' + fmt(t) + ' mm.';
}
function backNote(c) {
  const m = E.mountOf(c, S), G = S.groove;
  if (m === 'none') return 'Arxalıq yoxdur — şkaf divara bərkidilir, dərinlik tam korpusa gedir.';
  if (m === 'confirmat') return 'LDSP arxalıq yanların arasına oturur, konfirmatla bərkidilir; rəf və arakəsmələr ' + fmt(E.matById(S, c.body).t) + ' mm qısalır.';
  if (m === 'groove') return 'Yan, üst və alt panellərdə ' + fmt(G.w) + '×' + fmt(G.d) + ' mm kanal açılır (arxa kənardan ' + fmt(G.off) + ' mm). DVP kanala salınır, mismar lazım deyil; rəf və arakəsmələr ' + fmt(G.off + E.matById(S, c.back).t) + ' mm qısalır.';
  return 'DVP korpusun arxasına mismarla (və ya şurupla) vurulur, hər ~15 sm-dən bir; DVP qalınlığı ümumi dərinliyə daxildir.';
}
function joinNote(cut) {
  const js = Object.keys((cut && cut.hw && cut.hw.joins) || {});
  if (!js.length) return '';
  return 'Yığım: ' + js.map(j => E.JOINS[j].note).join(' ') + (js.includes('confirmat') ? '' : ' Siyirmə qutuları konfirmatla yığılır.');
}
// Kəsim siyahısı (E görünüşü): kromka sözlə, deşmə ayrıca sütunda ikonla
function edgeHuman(e) {
  const out = [];
  [...new Set(e.filter(v => v > 0))].sort((a, b) => b - a).forEach(th => {
    const u = e.slice(0, 2).filter(v => v === th).length, q = e.slice(2).filter(v => v === th).length;
    out.push(String(th).replace('.', ',') + ' mm: ' + [u ? u + ' uzun' : '', q ? q + ' qısa' : ''].filter(Boolean).join(', '));
  });
  return out.length ? out : ['kromkasız'];
}
function edgeCell(e) {
  const st = v => v >= 1 ? 'stroke="var(--ink)" stroke-width="3.6"' : v > 0 ? 'stroke="#c98a00" stroke-width="2.2"' : 'stroke="var(--rule)" stroke-width="1" stroke-dasharray="3 3"';
  return `<span class="egE"><svg width="40" height="24" viewBox="0 0 40 24" aria-hidden="true"><line x1="3" y1="3" x2="37" y2="3" ${st(e[0])}/><line x1="3" y1="21" x2="37" y2="21" ${st(e[1])}/><line x1="3" y1="3" x2="3" y2="21" ${st(e[2])}/><line x1="37" y1="3" x2="37" y2="21" ${st(e[3])}/></svg><span>${edgeHuman(e).map(x => `<span>${esc(x)}</span>`).join('')}</span></span>`;
}
// əməliyyatları ayrı-ayrı maddəyə bölür: başlıq (iri) + təfərrüat (kiçik, mövqelər)
function opsItems(o) {
  if (!o) return [];
  const out = [], one = (k, ob) => { const t = E.opsText(ob); if (!t) return; const i = t.indexOf(': '); const T = i > 0 ? t.slice(0, i) : t, D = i > 0 ? t.slice(i + 2) : ''; out.push({ k, t: T.charAt(0).toUpperCase() + T.slice(1), d: D }); };
  if (o.hinges) one('hinge', { hinges: o.hinges });
  if (o.handle) one('handle', { handle: o.handle });
  if (o.holes) one('hole', { holes: o.holes });
  if (o.r) one('cut', { r: o.r, corners: o.corners || [] });
  ['shape', 'thick', 'contour', 'groove', 'frame', 'cnc', 'cuts', 'notches'].forEach(k => { if (o[k]) one(k === 'groove' || k === 'frame' || k === 'cnc' ? 'mill' : 'cut', { [k]: o[k] }); });
  if (o.note) out.push({ k: 'note', t: o.note, d: '' });
  return out;
}
const DR_ICO = {
  hinge: '<circle cx="8" cy="8" r="5.5" fill="none" stroke="#b25e00" stroke-width="2"/>',
  handle: '<circle cx="3.5" cy="8" r="2.4" fill="currentColor"/><circle cx="12.5" cy="8" r="2.4" fill="currentColor"/>',
  hole: '<circle cx="8" cy="8" r="3" fill="currentColor"/>',
  mill: '<path d="M2 12h12M4 4h8v8" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  cut: '<path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.8"/>',
  note: '<path d="M3 4h10M3 8h10M3 12h6" stroke="currentColor" stroke-width="1.6"/>',
};
function drillHTML(items) {
  return items.map(it => `<div class="dri"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">${DR_ICO[it.k] || DR_ICO.note}</svg><div><b>${esc(it.t)}</b>${it.d ? `<span>${esc(it.d)}</span>` : ''}</div></div>`).join('');
}
function edgeGlyph(e) {
  const st = v => v >= 1 ? 'stroke="var(--ink)" stroke-width="3.2"' : v > 0 ? 'stroke="var(--ink)" stroke-width="1.3"' : 'stroke="var(--rule)" stroke-width="1" stroke-dasharray="2 2"';
  const code = E.edgeCode(e);
  return `<span class="eg"><svg width="30" height="20" viewBox="0 0 30 20" aria-hidden="true"><line x1="3" y1="3" x2="27" y2="3" ${st(e[0])}/><line x1="3" y1="17" x2="27" y2="17" ${st(e[1])}/><line x1="3" y1="3" x2="3" y2="17" ${st(e[2])}/><line x1="27" y1="3" x2="27" y2="17" ${st(e[3])}/></svg><span>${code === '—' ? '—' : code.split(' · ').map(x => `<span style="display:block;white-space:nowrap">${esc(x)}</span>`).join('')}</span></span>`;
}
const GLN = { clear: 'şəffaf', frosted: 'matlı', tinted: 'tonlu', mirror: 'güzgü' };
function emptyHTML() { return `<div class="empty"><b>Hələ şkaf yoxdur</b><button type="button" class="btn pri" data-act="addCabSheet">${ICO.plus} Şkaf əlavə et</button></div>`; }
/* ---------- Formalı detallar: mişar (formatkəsən) üçün ölçülü eskiz ---------- */
const OPP = { 'ön': 'arxa', 'arxa': 'ön', 'sol': 'sağ', 'sağ': 'sol', 'üst': 'alt', 'alt': 'üst' };
const isShaped = r => !!(r.ops && (r.ops.notches || r.ops.cuts || r.ops.rcuts || r.ops.r || r.ops.shape || (r.ops.holes && r.ops.holes.some(h => h.pipe))));
// eskiz: mm koordinatında (X — uzunluq, Y — en, aşağı doğru), kontur + ölçü xətləri + tərəf adları
function shapeDraw(r) {
  const L = r.cL, W = r.cW, o = r.ops || {}, smp = r.sample || {}, it = [];
  const ax = smp.box ? E.partAxes(smp) : { uAx: 'x', vAx: 'z', u0: 'sol', v0: 'ön' };
  let pts = [];
  if (smp.free && !smp.free.curve && smp.free.loop) {
    const lp = smp.free.loop, us = lp.map(q => q[0]), vs = lp.map(q => q[1]), u0 = Math.min(...us), v0 = Math.min(...vs), su = L / ((Math.max(...us) - u0) || 1), sv = W / ((Math.max(...vs) - v0) || 1);
    pts = lp.map(([u, v]) => [(u - u0) * su, (v - v0) * sv]);
  } else {
    let cur = null;
    E.partOutline(L, W, o).forEach(c => {
      if (c[0] === 'M') { cur = [c[1], c[2]]; pts.push(cur); }
      else if (c[0] === 'L') { cur = [c[1], c[2]]; pts.push(cur); }
      else { const [, cx, cy, rr, a0, a1] = c, n = 10; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); } }
    });
  }
  it.push({ t: 'path', pts, closed: true });
  // tərəflər: v=0 — yuxarıda
  const sV0 = ax.v0, sU0 = ax.u0;
  it.push({ t: 'side', x: L / 2, y: 0, s: sV0, pos: 'top' }, { t: 'side', x: L / 2, y: W, s: OPP[sV0] || '', pos: 'bottom' }, { t: 'side', x: 0, y: W / 2, s: sU0, pos: 'left' }, { t: 'side', x: L, y: W / 2, s: OPP[sU0] || '', pos: 'right' });
  it.push({ t: 'dim', a: [0, W], b: [L, W], off: 1, s: fmt(L), lvl: 2 }, { t: 'dim', a: [L, 0], b: [L, W], off: 1, s: fmt(W), lvl: 2 });
  (o.notches || []).forEach(n => {
    const uR = n.c % 2 === 1, vB = n.c >= 2, ua = uR ? L - n.du : 0, ub = uR ? L : n.du, va = vB ? W - n.dv : 0, vb = vB ? W : n.dv;
    const vl = vB ? va : vb, ul = uR ? ua : ub;
    it.push({ t: 'dim', a: [ua, vl], b: [ub, vl], off: vB ? -1 : 1, s: fmt(n.du), lvl: 0, inner: true });
    it.push({ t: 'dim', a: [ul, va], b: [ul, vb], off: uR ? -1 : 1, s: fmt(n.dv), lvl: 0, inner: true });
  });
  (o.cuts || []).forEach(c => {
    it.push({ t: 'dim', a: [c.u0, W - c.d], b: [c.u1, W - c.d], off: -1, s: fmt(c.u1 - c.u0), lvl: 0, inner: true });
    it.push({ t: 'dim', a: [c.u1, W - c.d], b: [c.u1, W], off: 1, s: fmt(c.d), lvl: 0, inner: true });
    it.push({ t: 'dim', a: [0, W], b: [c.u0, W], off: 1, s: fmt(c.u0), lvl: 1 });
  });
  if (o.r) it.push({ t: 'note', x: L / 2, y: W / 2 + 0.18 * W, s: 'künclər R' + fmt(o.r) });
  (o.holes || []).forEach(h => { it.push({ t: 'circle', x: h.u, y: h.v, r: h.d / 2 }); it.push({ t: 'note', x: h.u, y: h.v - h.d / 2 - 0.04 * W, s: 'Ø' + fmt(h.d) + ' (' + fmt(h.u) + '; ' + fmt(h.v) + ')' }); });
  if (o.shape) it.push({ t: 'note', x: L / 2, y: W / 2, s: o.shape.name });
  return { L, W, it, ax };
}
// eskizi SVG-yə və ya canvas-a çək: bir funksiya, iki "qələm"
function drawShape(sd, pen, Wpx, Hpx, ox, oy, sc) {
  sc = sc || 1;
  const g = { l: 52 * sc, r: 120 * sc, t: 26 * sc, b: 96 * sc };
  const k = Math.min((Wpx - g.l - g.r) / sd.L, (Hpx - g.t - g.b) / sd.W);
  const X = u => ox + g.l + (Wpx - g.l - g.r - sd.L * k) / 2 + u * k, Y = v => oy + g.t + v * k;
  sd.it.forEach(e => {
    if (e.t === 'path') pen.poly(e.pts.map(([u, v]) => [X(u), Y(v)]), e.closed);
    else if (e.t === 'circle') pen.circle(X(e.x), Y(e.y), Math.max(2 * sc, e.r * k));
    else if (e.t === 'note') pen.text(X(e.x), Y(e.y), e.s, 12, 'middle', '#66686d');
    else if (e.t === 'side') {
      const p = e.pos;
      // alt və sol tərəf adları ölçü xəttindən kənarda
      const dx = p === 'left' ? -8 : p === 'right' ? 82 : 0, dy = p === 'top' ? -8 : p === 'bottom' ? 82 : 4;
      pen.text(X(e.x) + dx * sc, Y(e.y) + dy * sc, e.s, 12, p === 'left' ? 'end' : p === 'right' ? 'start' : 'middle', '#c42b1c', true);
    } else if (e.t === 'dim') {
      const hz = Math.abs(e.a[1] - e.b[1]) < 1e-6, off = (e.inner ? 12 : 14 + e.lvl * 14) * e.off * sc;
      const x1 = X(e.a[0]), y1 = Y(e.a[1]), x2 = X(e.b[0]), y2 = Y(e.b[1]);
      if (hz) { const y = y1 + off; pen.line(x1, y1, x1, y); pen.line(x2, y2, x2, y); pen.line(x1, y, x2, y, true); pen.text((x1 + x2) / 2, y + (off > 0 ? 13 : -4) * sc, e.s, 12, 'middle', '#1b1c1e', true); }
      else { const xx = x1 + off; pen.line(x1, y1, xx, y1); pen.line(x2, y2, xx, y2); pen.line(xx, y1, xx, y2, true); pen.text(xx + (off > 0 ? 4 : -4) * sc, (y1 + y2) / 2 + 4 * sc, e.s, 12, off > 0 ? 'start' : 'end', '#1b1c1e', true); }
    }
  });
}
function shapeSVG(r, Wpx, Hpx) {
  const sd = shapeDraw(r), o = [];
  const pen = { poly: (p, c) => o.push(`<path d="M${p.map(q => f1(q[0]) + ',' + f1(q[1])).join('L')}${c ? 'Z' : ''}" fill="var(--board)" stroke="var(--ink)" stroke-width="1.4"/>`),
    circle: (x, y, rr) => o.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="var(--bg)" stroke="var(--ink)"/>`),
    line: (a, b, c, d, main) => o.push(`<line x1="${f1(a)}" y1="${f1(b)}" x2="${f1(c)}" y2="${f1(d)}" stroke="var(--mut)" stroke-width="${main ? 1 : 0.6}"/>`),
    text: (x, y, t, sz, an, col, bold) => o.push(`<text x="${f1(x)}" y="${f1(y)}" font-size="${sz}" text-anchor="${an}" fill="${col}"${bold ? ' font-weight="700"' : ''}>${esc(t)}</text>`) };
  drawShape(sd, pen, Wpx, Hpx, 0, 0);
  return `<svg viewBox="0 0 ${Wpx} ${Hpx}" width="100%" style="max-width:${Wpx}px" aria-hidden="true">${o.join('')}</svg>`;
}
function shapeCards(g) {
  const rows = g.rows.filter(isShaped); if (!rows.length) return '';
  return `<details class="box flat shapes" open><summary>Formalı detallar — mişar üçün eskiz (${rows.length})<svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary>
    <p class="info" style="margin:0">Qırmızı yazılar — detalın hansı tərəfi (ön/arxa, alt/üst, sol/sağ). Ölçülər kəsim ölçüsüdür, mm.</p>
    <div class="shgrid">${rows.map(r => `<div class="shcard"><b>№${r.no} · ${esc(r.name)}</b><span class="info">${fmt(r.cL)} × ${fmt(r.cW)} mm · ${r.qty} əd.${r.ops ? ' · ' + esc(E.opsText(r.ops)) : ''}</span>${shapeSVG(r, 360, Math.max(190, Math.min(320, 360 * r.cW / r.cL + 110)))}</div>`).join('')}</div></details>`;
}
// Metal profil kəsimi: profil, uzunluq (90° kəsim), say, ümumi metraj
// boru planı: hər 6 m-lik boruda hansı detallar kəsilir, qalıq nə qədərdir
function metalBarsHTML(cut) {
  const G = E.metalNest(cut, S); if (!G.length) return '';
  return `<div class="mbars"><h3>Boru planı <span class="info">${fmt(G[0].stock)} mm-lik borular, mişar ${fmt(S.metal.kerf)} mm</span></h3>${G.map(g => `<div class="mbg"><div class="mbh"><b>${esc(g.name)}</b><span>${g.nBars} boru · istifadə ${Math.round(g.util * 100)}% · ~${dec(g.kg, 1)} kq (alınan ${dec(g.kgBought, 1)} kq)${g.joints ? ' · ' + g.joints + ' uzadılma (qaynaq)' : ''}</span></div>
    ${g.bars.map((b, i) => `<div class="mbar"><span class="mbn">${i + 1}</span><div class="mbt">${b.pieces.map(pc => `<i style="width:${(pc.len / g.stock * 100).toFixed(2)}%" title="№${pc.no} · ${fmt(pc.len)} mm"><em>${fmt(pc.len)}</em><small>№${pc.no}</small></i>`).join('')}<i class="w" style="width:${(b.waste / g.stock * 100).toFixed(2)}%" title="qalıq ${fmt(b.waste)} mm">${b.waste >= 150 ? `<em>${fmt(b.waste)}</em>` : ''}</i></div></div>`).join('')}</div>`).join('')}</div>`;
}
function metalTableHTML(cut) {
  const M = cut.metal || []; if (!M.length) return '';
  const byP = {}; M.forEach(m => { const k = m.prof + '|' + (m.ws || 0); byP[k] = (byP[k] || 0) + m.len * m.qty; });
  const kg = Object.keys(byP).reduce((a, k) => { const [id, ws] = k.split('|'); return a + byP[k] / 1000 * E.metalKg(id, +ws); }, 0);
  return `<div class="mhead"><h2><i class="sw8" style="background:#26282c"></i>Metal profil kəsimi<span>qaynaq + toz boya</span></h2><span>${Object.keys(byP).map(k => E.metalName(...k.split('|').map((x, i) => i ? +x : x)) + ': ' + dec(byP[k] / 1000, 2) + ' m').join(' · ')} · ~${dec(kg, 1)} kq</span></div>
    <div class="scroll"><table class="cut"><thead><tr><th class="r">№</th><th>Profil</th><th>Harada</th><th class="r">Uzunluq</th><th class="r">Say</th><th>Rəng</th></tr></thead><tbody>${M.map(m => { const pr = E.METAL_BY[m.prof] || {};
      return `<tr><td class="no">${m.no}</td><td><b>${E.metalName(m.prof, m.ws)}</b></td><td class="nm">${esc(m.names.join(', '))}${m.brace ? '<span class="ops">bərkitmə — uclar yerində kəsilir/əyilir</span>' : ''}</td><td class="n">${fmt(m.len)}</td><td class="n"><b>${m.qty}</b></td><td>${esc((E.LEG_FIN[m.fin] || {}).name || '')}</td></tr>`; }).join('')}</tbody></table></div>
    ${metalBarsHTML(cut)}
    <p class="info" style="margin:0">Uzunluqlar 90° kəsimlə, qaynaq üçün ehtiyatsızdır. Dirəklər yerə tənzimlənən ayaqla oturur; rəflər çərçivənin üstünə şurupla bərkidilir.</p>`;
}
// montaj vərəqəsi (usta üçün): hər divarın ön görünüşü — modulların yeri soldan, asma relsi, səth, çıxışlar
function mountHTML() {
  const p = P(); if (!p.plan || !p.plan.on || !p.cabinets.some(c => c.kis)) return '';
  let M; try { M = E.kitMount(p, S); } catch (e) { console.warn(e); return ''; } if (!M || !M.walls.length) return '';
  const PC = { water: '#2563eb', drain: '#0e7490', gasp: '#ea580c', vent: '#475569', socket: '#a16207' };
  const wallSvg = w => { const sc = Math.min(0.12, 360 / Math.max(w.L, 1500)), Wp = w.L * sc, Hp = w.H * sc, X = v => 34 + v * sc, Y = v => 10 + (w.H - v) * sc; let g = '';
    g += `<rect x="${X(0)}" y="${Y(w.H)}" width="${Wp}" height="${Hp}" fill="#fafaf8" stroke="#a8a29e"/>`;
    const box = (q, fill) => { g += `<rect x="${X(q.s)}" y="${Y(q.y1)}" width="${q.W * sc}" height="${(q.y1 - q.y0) * sc}" fill="${fill}" stroke="#57534e" stroke-width=".7"/>`; if (q.W * sc > 14) g += `<text x="${X(q.s + q.W / 2)}" y="${Y((q.y0 + q.y1) / 2) + 3}" text-anchor="middle" font-size="8" fill="#1c1917">${q.no}</text>`; };
    w.low.forEach(q => box(q, q.tall ? '#e7e5e4' : '#f5f5f4')); w.up.forEach(q => box(q, '#fff')); w.ant.forEach(q => box(q, '#fafaf9'));
    w.railUp.concat(w.railAnt).forEach(r => { g += `<line x1="${X(r.a)}" y1="${Y(r.y)}" x2="${X(r.b)}" y2="${Y(r.y)}" stroke="#c42b1c" stroke-width="2"/>`; });
    w.pts.filter(q => PC[q.t]).forEach(q => { g += `<circle cx="${X(q.x + q.W / 2)}" cy="${Y(q.y)}" r="2.6" fill="${PC[q.t]}"><title>${esc(q.lab)}: soldan ${fmt(q.x + q.W / 2)}, yerdən ${fmt(q.y)}</title></circle>`; });
    // hündürlüklər solda: səth, üst modulların altı, relslər
    const hs = [[w.wt, 'səth']].concat(w.up.length ? [[w.up[0].y0, 'üst altı']] : []).concat(w.railUp.slice(0, 1).map(r => [r.y, 'rels'])).concat(w.railAnt.slice(0, 1).map(r => [r.y, 'rels']));
    hs.forEach(([v, t]) => { g += `<line x1="28" y1="${Y(v)}" x2="${X(0)}" y2="${Y(v)}" stroke="#78716c" stroke-width=".5"/><text x="27" y="${Y(v) + 3}" text-anchor="end" font-size="7.5" fill="${t === 'rels' ? '#c42b1c' : '#44403c'}">${fmt(v)}</text>`; });
    // ölçü zənciri: alt sıranın kənarları
    const xs = [...new Set([0, w.L].concat(w.low.flatMap(q => [q.s, q.s + q.W])))].sort((a, b) => a - b); g += `<line x1="${X(0)}" y1="${Y(0) + 8}" x2="${X(w.L)}" y2="${Y(0) + 8}" stroke="#57534e" stroke-width=".6"/>`;
    xs.forEach(v => { g += `<line x1="${X(v)}" y1="${Y(0) + 4}" x2="${X(v)}" y2="${Y(0) + 12}" stroke="#57534e" stroke-width=".6"/>`; });
    for (let i = 1; i < xs.length; i++) { const d = xs[i] - xs[i - 1]; if (d * sc > 18) g += `<text x="${X((xs[i] + xs[i - 1]) / 2)}" y="${Y(0) + 20}" text-anchor="middle" font-size="7.5">${fmt(d)}</text>`; }
    return `<svg viewBox="0 0 ${Math.round(Wp + 44)} ${Math.round(Hp + 34)}" width="${Math.round(Wp + 44)}" height="${Math.round(Hp + 34)}" role="img" aria-label="${w.name} divarı montaj">${g}</svg>`; };
  const list = (L, t) => L.length ? `<li><b>${t}:</b> ${L.map(q => `№${q.no} ${fmt(q.s)}–${fmt(q.s + q.W)}`).join(' · ')}</li>` : '';
  const rails = (L, t) => L.map(r => `<li><b style="color:#c42b1c">Asma relsi (${t}):</b> yerdən ${fmt(r.y)} mm (üst kənarı), soldan ${fmt(r.a)}–${fmt(r.b)}, uzunluq ${fmt(r.L)} mm · ${r.n} modul</li>`).join('');
  return `<div class="mhead"><h2><i class="sw8" style="background:#c42b1c"></i>Montaj vərəqəsi<span>usta üçün — divar üzrə</span></h2><span>asma relsi ${dec(M.railM, 1)} m · asma mexanizmi ${M.hang} əd.</span></div>
    <div class="wtruns">${M.walls.map(w => `<div class="mtrun"><div class="mbh"><b>${w.name} divarı · ${fmt(w.L)} mm</b><span>səth yerdən ${fmt(w.wt)} mm</span></div><div class="scroll">${wallSvg(w)}</div>
      <ul class="info wtl">${list(w.low, 'Alt sıra və penallar (soldan)')}${list(w.up, 'Üst sıra')}${list(w.ant, 'Antresol')}${rails(w.railUp, 'üst modullar')}${rails(w.railAnt, 'antresol')}</ul></div>`).join('')}</div>
    <p class="info" style="margin:0">Ölçülər divarın sol küncündən, millimetrlə. Asma relsi modulun yuxarısından 15 mm aşağı vurulur; hər asma modula 2 tənzimlənən asma mexanizmi (künc moduluna 3). Nöqtələr — su, kanalizasiya, qaz, ventilyasiya, rozetka. Ayaqlar tənzimlənəndir: döşəmə əyridirsə ən hündür nöqtədən başlayın.</p>`;
}
// mətbəx səthi: hər divarın səthi bir parça (künc birləşməsi, uzun sıra hissələrə), kəsiklər və listlər
const WT_END = { wall: 'divar', tall: 'penal', corner: 'künc birləşməsi', free: 'açıq uc' };
function worktopHTML(w) {
  if (!w || !w.pieces.length) return '';
  const mx = Math.max(...w.runs.map(r => r.len)), sc = 320 / Math.max(mx, 1500);
  const runSvg = r => { const L = r.len * sc, D = r.D * sc, H = D + 34; let g = '';
    r.pieces.forEach(pc => { const x = pc.x0 * sc; g += `<rect x="${x}" y="14" width="${pc.len * sc}" height="${D}" fill="${esc(r.col)}" fill-opacity=".55" stroke="#57534e" stroke-width=".8"/>`;
      if (pc.len * sc > 40) g += `<text x="${x + pc.len * sc / 2}" y="${14 + D + 13}" text-anchor="middle" font-size="9" fill="#1c1917">${r.pieces.length > 1 ? pc.k + ': ' : ''}${fmt(pc.len)}</text>`; });
    r.joints.filter(j => j.t === 'straight').forEach(j => { g += `<line x1="${j.at * sc}" y1="10" x2="${j.at * sc}" y2="${18 + D}" stroke="#c42b1c" stroke-width="1.4" stroke-dasharray="4 2"/>`; });
    (r.notches || []).forEach(q => { g += `<rect x="${q.x0 * sc}" y="14" width="${q.w * sc}" height="${q.d * sc}" fill="#fff" stroke="#c42b1c" stroke-width="1" stroke-dasharray="3 2"><title>${q.t === 'column' ? 'Kolon' : 'Boru'} üçün kəsik ${fmt(q.w)} × ${fmt(q.d)} mm</title></rect>`; });
    r.cuts.forEach(q => { const x = (q.at - q.w / 2) * sc, y = 14 + (r.D - q.front - q.d) * sc; g += `<rect x="${x}" y="${y}" width="${q.w * sc}" height="${q.d * sc}" rx="${q.t === 'sink' ? 3 : 1}" fill="${q.t === 'sink' ? '#bfdbfe' : '#1f2937'}" fill-opacity="${q.t === 'sink' ? 1 : .85}" stroke="#334155" stroke-width=".7"/>`; });
    g += `<line x1="0" y1="13" x2="${L}" y2="13" stroke="#78716c" stroke-width="3"/>`;   // divar tərəfi
    if (r.island) g = g.replace('stroke="#78716c" stroke-width="3"', 'stroke="none"');
    ['endA', 'endB'].forEach((e, i) => { if (r[e] === 'corner') g += `<text x="${i ? L - 2 : 2}" y="${14 + D / 2 + 3}" text-anchor="${i ? 'end' : 'start'}" font-size="8" fill="#c42b1c">⟂ künc</text>`; });
    return `<svg viewBox="-2 0 ${Math.round(L + 4)} ${Math.round(H)}" width="${Math.round(L + 4)}" height="${Math.round(H)}" role="img" aria-label="${esc(r.wall)} səthi">${g}</svg>`; };
  const apOn = P().kit && P().kit.apron && P().kit.apron.on;
  const apSvg = r => { const A = r.apron; if (!A) return ''; const L = r.len * sc, Hh = A.h * sc; let g = `<rect x="0" y="4" width="${L}" height="${Hh}" fill="#f1efe9" stroke="#57534e" stroke-width=".8"/>`;
    A.pieces.slice(1).forEach(pc => { g += `<line x1="${pc.x0 * sc}" y1="0" x2="${pc.x0 * sc}" y2="${Hh + 8}" stroke="#c42b1c" stroke-width="1.2" stroke-dasharray="4 2"/>`; });
    A.holes.forEach(q => { const w2 = q.w * q.n * sc, x = (q.at - q.w * q.n / 2) * sc, y = 4 + (A.h - q.y - q.h / 2) * sc; g += `<rect x="${x}" y="${y}" width="${Math.max(3, w2)}" height="${Math.max(3, q.h * sc)}" fill="#fde68a" stroke="#a16207" stroke-width=".8"><title>Rozetka kəsiyi: başdan ${fmt(q.at)}, aşağıdan ${fmt(q.y)} mm</title></rect>`; });
    return `<svg viewBox="-2 0 ${Math.round(L + 4)} ${Math.round(Hh + 22)}" width="${Math.round(L + 4)}" height="${Math.round(Hh + 22)}" role="img" aria-label="${esc(r.wall)} fartuku">${g}<text x="${L / 2}" y="${Hh + 18}" text-anchor="middle" font-size="9">${A.pieces.map(pc => pc.k + ': ' + fmt(pc.len)).join(' · ')} × ${fmt(A.h)}</text></svg>`; };
  const runs = w.runs.map(r => `<div class="wtrun"><div class="mbh"><b>${r.island ? esc(r.wall) : esc(r.wall) + ' divarı'} · ${fmt(r.len)} × ${fmt(r.D)} mm</b><span>${r.pieces.length} hissə · ${WT_END[r.endA]} — ${WT_END[r.endB]}</span></div>${runSvg(r)}
    ${apOn && r.apron ? `<div class="mbh" style="margin-top:6px"><b>Fartuk paneli · ${fmt(r.len)} × ${fmt(r.apron.h)} mm</b><span>${r.apron.pieces.length} hissə · ${r.apron.holes.length} rozetka kəsiyi · aşağı kənarı yerdən ${fmt(r.apron.bottom)} mm</span></div>${apSvg(r)}${r.apron.holes.length ? `<ul class="info wtl">${r.apron.holes.map(q => `<li>Rozetka kəsiyi ${fmt(q.w * q.n)} × ${fmt(q.h)} mm — başdan ${fmt(q.at)} mm (mərkəzi), aşağı kənardan ${fmt(q.y)} mm</li>`).join('')}</ul>` : ''}` : ''}
    ${r.cuts.length || r.joints.length || (r.notches || []).length ? `<ul class="info wtl">${r.cuts.map(q => `<li>${q.t === 'sink' ? 'Moyka' : 'Plitə'} kəsiyi ${fmt(q.w)} × ${fmt(q.d)} mm — mərkəzi sıranın başından ${fmt(q.at)} mm, ön kənardan ${fmt(q.front)} mm</li>`).join('')}${(r.notches || []).map(q => `<li>${q.t === 'column' ? 'Kolon' : 'Boru'} üçün arxa kənarda kəsik ${fmt(q.w)} × ${fmt(q.d)} mm — sıranın başından ${fmt(q.x0)} mm</li>`).join('')}${r.joints.map(j => `<li>${j.t === 'corner' ? 'Künc birləşməsi — ' + esc(j.with) + ' divarının səthinə söykənir (düz, 90°)' : 'Düz birləşmə — başdan ' + fmt(j.at) + ' mm (şkafların sərhədində)'}</li>`).join('')}</ul>` : ''}</div>`).join('');
  const shs = w.sheets.map((q, i) => `<div class="mbar"><span class="mbn">${i + 1}</span><div class="mbt">${q.pieces.map(pc => `<i style="width:${(pc.len / q.L * 100).toFixed(2)}%" title="${esc(pc.run)} ${pc.k} · ${fmt(pc.len)} mm"><em>${fmt(pc.len)}</em><small>${esc(pc.run)}${pc.of > 1 ? '-' + pc.k : ''}</small></i>`).join('')}${q.waste > 0 ? `<b style="width:${(q.waste / q.L * 100).toFixed(2)}%" title="qalıq ${fmt(q.waste)} mm"></b>` : ''}</div><span class="info">${fmt(q.L)}×${fmt(q.D)}</span></div>`).join('');
  return `<div class="mhead wthead"><h2><i class="sw8" style="background:${esc(w.pieces[0].col)}"></i>Mətbəx səthi (stoleşnitsa)<span>divar boyu bir parça</span></h2><span>${w.pieces.length} hissə · ${w.sheets.length} list · ${w.cuts + (w.notches || 0)} kəsik · ${w.joints} birləşmə · plintus ${dec(w.plinth / 1000, 1)} m · fartuk ~${dec(w.apron, 2)} m²</span></div>
    <div class="wtruns">${runs}</div>
    <div class="mbars"><h3>List planı <span class="info">${S.worktop.stock.map(fmt).join(' / ')} mm-lik listlər, mişar ${fmt(S.worktop.kerf)} mm</span></h3><div class="mbg">${shs}</div></div>
    ${w.warn.length ? `<div class="warn"><ul>${w.warn.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <p class="info" style="margin:0">Boz qalın xətt — divar tərəfi. Kəsik ölçüləri təxminidir: moyka və plitənin öz şablonu ilə dəqiqləşdirin. Künc birləşməsində uzun səth küncə qədər gedir, qısası ona söykənir.</p>`;
}
function renderKesim() {
  const p = P(), el = $('#kesimWrap');
  if (!p.cabinets.length) { el.innerHTML = '<h1 class="h">Kəsim siyahısı</h1>' + emptyHTML(); return; }
  const A = calc();
  const area = A.cut.groups.reduce((a, g) => a + g.area, 0);
  const ed = A.cut.edges, eks = Object.keys(ed).sort((a, b) => b - a);
  const edgeTot = eks.reduce((a, k) => a + ed[k], 0);
  const tables = A.cut.groups.map((g, gi) => {
    const M = g.mat, n = A.nests[gi], st = { k: '' };
    const rows = g.rows.map(r => {
      let pre = ''; const sec = cutSecOf(r, st);
      if (sec) pre = `<tr class="cabh${r.rk === 2 && cutMode() === 'mod' ? ' cabh-dr' : ''}"><td colspan="6">${esc(sec)}</td></tr>`;
      const fr = cutMode() === 'mod' && r.rk === 2;
      const refs = fr ? cutCabNm(r.ci) : !cutMode() && p.cabinets.length > 1 ? Object.keys(r.cabs).map(ci => 'Ş' + (+ci + 1) + (r.cabs[ci] > 1 ? '×' + r.cabs[ci] : '')).join(', ') : '';
      const dr = opsItems(r.ops);
      return pre + `<tr${dr.length ? ' class="has-dr"' : ''}><td class="no"><span class="nob">${r.no}</span></td><td class="nm"><b>${esc(r.name)}</b>${isShaped(r) ? ' <span class="shtag">forma — eskizə bax</span>' : ''}${refs ? `<span${fr ? ' class="drwhere"' : ''}>${fr ? '🚪 ' : ''}${esc(refs)}</span>` : ''}<span class="edm">Kromka: ${esc(edgeHuman(r.edges).join(' · '))}</span></td><td class="sz"><button type="button" class="szp szed" data-act="cutEd" data-v="${r.no}" title="Kəsim ölçüsünü dəyiş">${fmt(r.cL)} <i>×</i> ${fmt(r.cW)} <span class="szi">✎</span></button>${r.ovFrom ? `<span class="ovtag">dəyişdirilib · layihədə ${fmt(r.ovFrom.L)}×${fmt(r.ovFrom.W)}</span>` : ''}</td><td class="q${r.qty > 1 ? ' qm' : ''}"><b>${r.qty}</b></td><td class="ed">${edgeCell(r.edges)}</td><td class="dr">${dr.length ? drillHTML(dr) : '<span class="mut">—</span>'}</td></tr>${dr.length ? `<tr class="drrow"><td></td><td colspan="4">${drillHTML(dr)}</td></tr>` : ''}`;
    }).join('');
    return `<div class="mhead mhy"><h2><i class="sw8" style="background:${esc(M.color)}"></i>${esc(M.name)}<span>${fmt(M.t)} mm</span></h2><span>${g.count} detal · ${dec(g.area, 2)} m² · ${sheetsOf(n)} list${M.grain ? ' · tekstura boyunca' : ''}</span></div>
      <div class="scroll"><table class="cut cutE"><thead><tr><th class="c">№</th><th>Detal</th><th>Ölçü (U × E)</th><th class="c">Say</th><th>Kromka</th><th class="dr">Deşmə</th></tr></thead><tbody>${rows}</tbody></table></div>${shapeCards(g)}`;
  }).join('');
  const hw = A.cut.hw;
  const hwRows = [];
  const add = (n, v) => { if (v) hwRows.push(`<tr><td>${n}</td><td class="n">${v}</td></tr>`); };
  { const hk = hw.hingeKinds || {}; add('Petlə (menteşə)', hw.hinges ? hw.hinges + ' əd.' + ([['full', 'nakladnoy'], ['half', 'yarım-nakl.'], ['inset', 'vkladnoy']].some(([k]) => hk[k]) ? ' — ' + [['full', 'nakladnoy'], ['half', 'yarım-nakl.'], ['inset', 'vkladnoy']].filter(([k]) => hk[k]).map(([k, l]) => l + ' ' + hk[k]).join(', ') : '') : ''); }
  add('Şüşə qapı petləsi', hw.hingesGlass ? hw.hingesGlass + ' əd.' : '');
  add('Profil qapı petləsi', hw.hingesAlu ? hw.hingesAlu + ' əd.' : '');
  Object.keys(hw.slides).sort().forEach(L => add(E.slideName(L), hw.slides[L] + ' cüt'));
  add('Tutacaq', hw.handles ? hw.handles + ' əd.' : '');
  add('Ayaq', hw.legs ? hw.legs + ' əd.' : '');
  add('Sokol klipsi', hw.plinthClips ? hw.plinthClips + ' əd.' : '');
  add('Asılqan borusu', hw.rods ? dec(hw.rodLen / 1000, 2) + ' m · ' + hw.rods + ' əd.' : '');
  add('Boru tutucu', hw.rods ? hw.rods * 2 + ' əd.' : '');
  add('Rəf tutucu', hw.supports ? hw.supports + ' əd.' : '');
  add('Konfirmat (təxmini)', hw.confirmat ? '~' + hw.confirmat + ' əd.' : '');
  add('Minifiks (təxmini)', hw.minifix ? '~' + hw.minifix + ' əd.' : '');
  add('Şkant Ø8×30 (təxmini)', hw.dowels ? '~' + hw.dowels + ' əd.' : '');
  add('Uqolnik (təxmini)', hw.corners ? '~' + hw.corners + ' əd.' : '');
  add('Uqolnik şurupu 4×16', hw.cornerScrews ? '~' + hw.cornerScrews + ' əd.' : '');
  add('DVP mismarı / şurupu (təxmini)', hw.backScrews ? '~' + hw.backScrews + ' əd.' : '');
  add('Arxalıq kanalı (frez)', hw.grooveM ? dec(hw.grooveM, 1) + ' m' : '');
  add('H-profil (arxalıq birləşməsi)', hw.hProfile ? dec(hw.hProfile / 1000, 2) + ' m' : '');
  const edgeRows = eks.map(k => `<tr><td>Kromka ${k.replace('.', ',')} mm</td><td class="n">${dec(ed[k], 1)} m</td></tr>`).join('');
  const kupe = hw.kupe.map(k => `<tr><td>${esc(k.name)}</td><td class="n">${k.n} əd.</td><td class="n">${fmt(k.w)} × ${fmt(k.h)}</td><td class="n">${dec(k.rail / 1000, 2)} m</td></tr>`).join('');
  el.innerHTML = `
    <h1 class="h">Kəsim siyahısı</h1>
    <div class="kpis">
      <div class="kpi"><b>${A.cut.total}</b><span>detal</span></div>
      <div class="kpi"><b>${dec(area, 1)} m²</b><span>ümumi sahə</span></div>
      <div class="kpi"><b>${A.nests.map(sheetsOf).join(' + ')}</b><span>list: ${A.nests.map(n => esc(n.mat.name)).join(', ')}</span></div>
      <div class="kpi"><b>${dec(edgeTot, 1)} m</b><span>kromka: ${eks.map(k => k.replace('.', ',') + ' mm — ' + dec(ed[k], 1)).join(', ')}</span></div>
    </div>
    <div class="acts">
      <button type="button" class="btn pri" data-act="copyCut">${ICO.copy} Mətni kopyala</button>
      <button type="button" class="btn" data-act="pdfShop">${ICO.file} PDF — sex üçün</button><button type="button" class="btn" data-act="pdfAsm">${ICO.file} PDF — yığım ustası üçün</button>${P().erp ? `<button type="button" class="btn pri" data-act="erpSend">📤 ERP-yə göndər (${esc(P().erp.code || P().erp.id)})</button><button type="button" class="btn" data-act="erpHes">✂️ Kəsimə göndər (hesabat)</button><button type="button" class="btn" data-act="erpAsm" title="Yığım təlimatı ERP-də yığım ustasının ekranına səhifə-səhifə düşür">🔩 Yığım ustasına göndər</button>` : ''}
      <button type="button" class="btn" data-act="csv">${ICO.down} CSV (Excel)</button>
      <button type="button" class="btn" data-act="dxf" data-v="parts" title="Hər detalın konturu, deşiklər, petlə kasaları, kanal və CNC frez — laylara bölünüb">${ICO.down} DXF — detallar (CNC)</button>
      <button type="button" class="btn" data-act="dxf" data-v="sheets" title="List xəritəsi: detallar listin üstündə yerləşdirilib">${ICO.down} DXF — list xəritəsi (CNC)</button>
    </div>
    <div class="row" style="justify-content:space-between"><div class="seg wrap" role="group" aria-label="Siyahının görünüşü">${[['mod', 'Modullar, qapılar sonda (standart)'], ['cab', 'Modullar, qapılar içində'], ['all', 'Birləşdirilmiş']].map(([v, l]) => `<button type="button" data-act="cutView" data-v="${v}" aria-pressed="${(ui.cutView || 'mod') === v}">${l}</button>`).join('')}</div><span class="info">Uzunluq × en, mm${S.edge.sub === 'all' ? ' · bütün kromka çıxılıb' : S.edge.sub === 'thick' ? ' · 1 mm+ kromka çıxılıb' : ' · hazır ölçü'}</span></div>
    ${tables}
    ${metalTableHTML(A.cut)}
    ${worktopHTML(A.cost.wtp)}
    ${mountHTML()}
    <div class="two">
      <div><h2 class="h2">Kromka</h2><table><tbody>${edgeRows || '<tr><td>—</td></tr>'}</tbody></table></div>
      <div><h2 class="h2">Furnitura</h2><table><tbody>${hwRows.join('') || '<tr><td>—</td></tr>'}</tbody></table></div>
    </div>
    ${A.cut.orders.length ? `<h2 class="h2">Şüşə, güzgü və profil sifarişi</h2><div class="scroll"><table><thead><tr><th>Detal</th><th>Növ</th><th class="r">Qapı</th><th class="r">Şüşə</th><th class="r">Profil</th></tr></thead><tbody>${A.cut.orders.map(o => `<tr><td>${esc(o.name)}<br><span class="info">${esc(o.cab)}</span></td><td>${{ glass: 'şüşə qapı', alu: 'profil + şüşə', kupe: 'kupe doldurma', mir: 'qapıya yapışdırılır (' + (o.side === 'in' ? 'içəridə' : 'çöldə') + ')', win: 'qapının pəncərəsinə' }[o.kind]} · ${GLN[o.glass] || (E.GLASS_NAME[o.glass] || '').toLowerCase()}${o.gcol ? ' ' + esc(o.gcol) : ''}${o.holes ? ' · ' + o.holes + ' deşik Ø6' : ''}</td><td class="n">${fmt(o.w)} × ${fmt(o.h)}</td><td class="n">${fmt(o.gw)} × ${fmt(o.gh)}</td><td class="n">${o.prof ? dec(o.prof, 2) + ' m' : '—'}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${kupe ? `<h2 class="h2">Kupe qapıları — profil sifarişi üçün</h2><div class="scroll"><table><thead><tr><th>Şkaf</th><th class="r">Say</th><th class="r">En × hündürlük</th><th class="r">Rels (üst və alt, hərəsi)</th></tr></thead><tbody>${kupe}</tbody></table></div>` : ''}
    <p class="legend">Kromka: U — uzun tərəf, Q — qısa tərəf. Qalın xətt — 1 mm və qalın, nazik xətt — 0,4/0,8 mm kromka. Uzunluq tekstura boyunca götürülür. Kromka metrajına hər kənar üçün ${fmt(S.edge.extra)} mm ehtiyat${S.edge.waste ? ' və ' + fmt(S.edge.waste) + '% itki' : ''} əlavə olunub. ${esc(joinNote(A.cut))}</p>`;
}

/* ================= Xəritə (ERP-dəki «Lövhə üzərində bölmə» ilə eyni) ================= */
// Hər material üçün: lövhələr → parçalar {n (kəsim №), k (neçənci ədəd), x, y, w, h (mm, lövhə küncündən), r (çevrilib)}
// Avtomatik — mühərrikin yerləşdirməsi; əl ilə: sürüşdür (kənara/qonşuya yapışır, mişar boşluğu saxlanır), iki toxunuş — 90°
let mapRO = null, mapW = 0, mapNests = null, mapLay = null, mapDrag = null, mapTap = null, mapBound = false;
const XCOL = ['#bfdbfe', '#bbf7d0', '#fde68a', '#fecaca', '#e9d5ff', '#fbcfe8', '#a5f3fc', '#fed7aa', '#d9f99d', '#fda4af', '#c7d2fe', '#99f6e4'];
function mapOpts() {
  if (!ui.mapOpts || typeof ui.mapOpts !== 'object' || Array.isArray(ui.mapOpts)) ui.mapOpts = {};
  const o = ui.mapOpts;
  o.kerf = +o.kerf; o.trim = +o.trim; if (o.kerf > 50) o.kerf = 50; if (o.trim > 200) o.trim = 200;
  if (o.noRotate !== undefined) { o.rot = !o.noRotate; delete o.noRotate; }
  if (!(o.kerf >= 0)) o.kerf = +S.kerf || 0;
  if (!(o.trim >= 0)) o.trim = +S.trim || 0;
  if (!['', 'uz', 'en'].includes(o.yon)) o.yon = '';
  if (o.mode !== 'max') o.mode = 'easy';
  if (o.rot === undefined) o.rot = true;
  if (o.texdir !== 'v') o.texdir = 'h';
  o.tex = !!o.tex;
  return o;
}
function xCfg(M) { const o = mapOpts(); return { bw: M.L, bh: M.W, kerf: o.kerf, trim: o.trim, rot: o.rot && !M.grain, tex: o.tex || !!M.grain ? (M.grain ? 'h' : o.texdir) : '', yon: o.yon }; }
function xKey() { return 'skaf.map.' + P().id; }
function xLoad() { try { return JSON.parse(localStorage.getItem(xKey()) || 'null') || {}; } catch (e) { return {}; } }
function xSave() { try { const g = {}; (mapLay || []).forEach(L => { if (L.manual) g[L.mat.id] = L.boards; }); if (Object.keys(g).length) localStorage.setItem(xKey(), JSON.stringify(g)); else localStorage.removeItem(xKey()); } catch (e) { } }
function xCollides(b, self, x, y, w, h, kf) {
  for (const o of b.pieces) { if (o === self) continue; if (x < o.x + o.w + kf - 1e-6 && x + w + kf > o.x + 1e-6 && y < o.y + o.h + kf - 1e-6 && y + h + kf > o.y + 1e-6) return true; }
  return false;
}
function xFindSpot(b, w, h, c) {
  const xs = [c.trim], ys = [c.trim];
  b.pieces.forEach(o => { xs.push(o.x + o.w + c.kerf); ys.push(o.y + o.h + c.kerf); });
  xs.sort((a, q) => a - q); ys.sort((a, q) => a - q);
  for (const y of ys) for (const x of xs) if (x + w <= c.bw - c.trim + 1e-6 && y + h <= c.bh - c.trim + 1e-6 && !xCollides(b, null, x, y, w, h, c.kerf)) return { x, y };
  return null;
}
// bir materialın avtomatik yerləşdirməsi (mühərrik) → lövhələr
function xAuto(g, n) {
  const sizes = {}; g.rows.forEach(r => { sizes[r.no] = { w: r.cL, h: r.cW, name: r.name }; });
  const cnt = {};
  return n.sheets.map(s => ({ strips: s.strips || null, pieces: s.placed.map(p => { const k = cnt[p.no] = (cnt[p.no] || 0) + 1; return { n: p.no, k: k - 1, x: p.x, y: p.y, w: p.w, h: p.h, r: p.rot ? 1 : 0 }; }) }));
}
// əl ilə düzəldilmiş yerləşdirməni layihə dəyişəndə saxla: uyğun parçalar yerində qalır, yeniləri boş yerə düşür
function xSync(L, saved, g) {
  // uyğunlaşdırma ölçüyə görədir (nömrəyə yox): şkaf əlavə olunanda kəsim nömrələri sürüşür, amma eyni ölçülü parça yerində qalır
  const c = xCfg(L.mat), over = new Set(L.over.map(o => o.no)), pool = {}, want = [];
  g.rows.forEach(r => { if (over.has(r.no)) return; for (let k = 0; k < r.qty; k++) { const e = { n: r.no, k, w: r.cL, h: r.cW, used: false }; want.push(e); (pool[r.cL + 'x' + r.cW] || (pool[r.cL + 'x' + r.cW] = [])).push(e); } });
  const take = (w, h) => { const a = pool[w + 'x' + h]; const e = a && a.find(x => !x.used); if (e) e.used = true; return e; };
  let boards = saved.map(b => ({ pieces: (b.pieces || []).map(q => {
    if (!(q.w > 0 && q.h > 0) || q.x < c.trim - 1e-6 || q.y < c.trim - 1e-6 || q.x + q.w > c.bw - c.trim + 1e-6 || q.y + q.h > c.bh - c.trim + 1e-6) return null;
    let e = take(q.w, q.h), r = 0;
    if (!e && c.rot) { e = take(q.h, q.w); r = 1; }
    return e ? { e, n: e.n, k: e.k, x: q.x, y: q.y, w: q.w, h: q.h, r } : null;
  }).filter(Boolean) }));
  // üst-üstə düşənləri (parametr dəyişibsə) çıxar
  boards.forEach(b => { const keep = []; b.pieces.forEach(q => { if (xCollides({ pieces: keep }, null, q.x, q.y, q.w, q.h, c.kerf)) q.e.used = false; else keep.push(q); }); b.pieces = keep.map(q => { delete q.e; return q; }); });
  boards = boards.filter(b => b.pieces.length);
  want.forEach(p => {
    if (p.used) return;
    const ors = [[p.w, p.h]]; if (c.rot && p.w !== p.h) ors.push([p.h, p.w]);
    for (const b of boards) for (let oi = 0; oi < ors.length; oi++) { const sp = xFindSpot(b, ors[oi][0], ors[oi][1], c); if (sp) { b.pieces.push({ n: p.n, k: p.k, x: sp.x, y: sp.y, w: ors[oi][0], h: ors[oi][1], r: oi }); return; } }
    const o0 = ors.find(o => o[0] <= c.bw - 2 * c.trim && o[1] <= c.bh - 2 * c.trim) || ors[0];
    boards.push({ pieces: [{ n: p.n, k: p.k, x: c.trim, y: c.trim, w: o0[0], h: o0[1], r: o0 === ors[0] ? 0 : 1 }] });
  });
  return boards;
}
function reNest(force) {
  const A = calc(), o = mapOpts(), saved = force ? {} : xLoad();
  mapNests = E.nestAll(A.cut, S, { kerf: o.kerf, trim: o.trim, noRotate: !o.rot, dir: o.yon, mode: o.mode });
  mapLay = A.cut.groups.map((g, gi) => {
    const n = mapNests[gi], L = { mat: n.mat, over: n.over, names: {}, manual: false, easy: n.easy };
    L.info = xInfo(g, A); g.rows.forEach(r => { L.names[r.no] = r.name; });
    const sv = saved[n.mat.id];
    if (sv && sv.length) { L.boards = xSync(L, sv, g); L.manual = true; } else L.boards = xAuto(g, n);
    return L;
  });
  if (force) xSave();
}
// kəsim xəritəsi: detalın adı, kromkası, modulu (nömrə → məlumat)
function xInfo(g, A) {
  const cabs = P().cabinets, many = cabs.length > 1, out = {};
  g.rows.forEach(r => { const ks = Object.keys(r.cabs || {}).map(Number).filter(i => i >= 0), cab = many && ks.length === 1 && cabs[ks[0]] ? cabs[ks[0]].name : '';
    out[r.no] = { name: r.name, edges: (r.edges || [0, 0, 0, 0]).map(x => +x || 0), cab }; });
  return out;
}
// kromka: kənarın qalınlığına görə xətt (2 mm — qırmızı qalın, 1 mm — narıncı, 0,4–0,8 mm — göy qırıq)
const XEDGE = [[1.5, '#dc2626', 4.5, ''], [0.8, '#ea580c', 3.5, ''], [0.01, '#2563eb', 3, '7 4']];
const xEdgeSt = t => XEDGE.find(q => t >= q[0]) || null;
// [yuxarı, aşağı, sol, sağ]: detal çevrilməyibsə uzun tərəflər üfüqidir
const xSides = (e, r) => r ? [e[2], e[3], e[0], e[1]] : [e[0], e[1], e[2], e[3]];
function xEdgeLegend() {
  const li = (q, lab) => `<span class="xel"><svg width="34" height="10" aria-hidden="true"><line x1="2" y1="5" x2="32" y2="5" stroke="${q[1]}" stroke-width="${q[2] * 0.8}"${q[3] ? ` stroke-dasharray="${q[3]}"` : ''}/></svg>${lab}</span>`;
  return `<div class="xleg xkr"><b>Kromka:</b>${li(XEDGE[0], '2 mm (qalın)')}${li(XEDGE[1], '1 mm')}${li(XEDGE[2], '0,4–0,8 mm (nazik)')}<span class="xel mut">xətt yoxdur — kromka yoxdur</span></div>`;
}
function xSzKey(p) { return Math.min(p.w, p.h) + '×' + Math.max(p.w, p.h); }
function xColors(L) { const sz = {}; let i = 0; L.boards.forEach(b => b.pieces.forEach(p => { const k = xSzKey(p); if (sz[k] === undefined) sz[k] = i++; })); return sz; }
// qalıq (boş) düzbucaqlılar — ERP-dəki kimi: ən böyük boş düzbucaqlını tap, çıxar, təkrarla
function xFree(b, c) {
  const t = c.trim, kf = c.kerf, xe = new Set([t, c.bw - t]), ye = new Set([t, c.bh - t]);
  const occ = b.pieces.map(p => ({ x0: p.x, y0: p.y, x1: Math.min(c.bw - t, p.x + p.w + kf), y1: Math.min(c.bh - t, p.y + p.h + kf) }));
  occ.forEach(o => { [o.x0, o.x1].forEach(v => { if (v > t && v < c.bw - t) xe.add(v); }); [o.y0, o.y1].forEach(v => { if (v > t && v < c.bh - t) ye.add(v); }); });
  const xs = [...xe].sort((a, q) => a - q), ys = [...ye].sort((a, q) => a - q), nx = xs.length - 1, ny = ys.length - 1;
  if (nx < 1 || ny < 1) return [];
  const g = [];
  for (let j = 0; j < ny; j++) { g[j] = []; for (let i = 0; i < nx; i++) { const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; g[j][i] = !occ.some(o => cx > o.x0 && cx < o.x1 && cy > o.y0 && cy < o.y1); } }
  const out = [];
  for (let it = 0; it < 8; it++) {
    let best = null; const hh = new Array(nx).fill(0);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) hh[i] = g[j][i] ? hh[i] + 1 : 0;
      for (let a1 = 0; a1 < nx; a1++) { let mh = 1e9; for (let a2 = a1; a2 < nx; a2++) { if (!hh[a2]) break; mh = Math.min(mh, hh[a2]); const top = j - mh + 1, w = xs[a2 + 1] - xs[a1], h = ys[j + 1] - ys[top]; if (Math.min(w, h) >= 80 && (!best || w * h > best.w * best.h)) best = { i0: a1, i1: a2, j0: top, j1: j, x: xs[a1], y: ys[top], w, h }; } }
    }
    if (!best || best.w * best.h < 40000) break;
    out.push(best);
    for (let jj = best.j0; jj <= best.j1; jj++) for (let ii = best.i0; ii <= best.i1; ii++) g[jj][ii] = false;
  }
  return out;
}
const xn = v => Math.round(v * 10) / 10;
function xBoardSvg(L, b, gi, bi, W, sz) {
  const c = xCfg(L.mat), sc = W / c.bw, H = Math.round(c.bh * sc), t = c.trim, gsp = 22 / sc;
  let s = `<svg data-g="${gi}" data-b="${bi}" width="${W}" height="${H}" viewBox="0 0 ${c.bw} ${c.bh}" style="background:#f8fafc;border:2px solid #94a3b8;border-radius:6px;touch-action:none;display:block;max-width:100%">`;
  if (c.tex) s += `<defs><pattern id="xtx${gi}_${bi}" width="${xn(gsp)}" height="${xn(gsp)}" patternUnits="userSpaceOnUse"><g stroke="#7c5a2e" stroke-width="${xn(1.4 / sc)}" opacity=".38">${c.tex === 'h' ? `<line x1="0" y1="${xn(gsp / 2)}" x2="${xn(gsp)}" y2="${xn(gsp / 2)}"/>` : `<line x1="${xn(gsp / 2)}" y1="0" x2="${xn(gsp / 2)}" y2="${xn(gsp)}"/>`}</g></pattern></defs>`;
  s += `<rect x="${t}" y="${t}" width="${c.bw - 2 * t}" height="${c.bh - 2 * t}" fill="${c.tex ? `url(#xtx${gi}_${bi})` : 'none'}" fill-opacity=".5" stroke="#94a3b8" stroke-dasharray="${xn(8 / sc)} ${xn(6 / sc)}" stroke-width="${xn(1.5 / sc)}"/>`;
  const fr = xFree(b, c);
  fr.forEach(f => {
    s += `<rect class="xq" x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="#fff" fill-opacity=".55" stroke="#64748b" stroke-width="${xn(1.5 / sc)}" stroke-dasharray="${xn(4 / sc)} ${xn(4 / sc)}" style="pointer-events:none"/>`;
    if (f.w * sc > 58 && f.h * sc > 16) s += `<text x="${f.x + f.w / 2}" y="${f.y + f.h / 2}" font-size="${xn(Math.min(12 / sc, f.h * 0.4))}" text-anchor="middle" dominant-baseline="middle" fill="#475569" font-style="italic" style="pointer-events:none">qalıq ${fmt(f.w)}×${fmt(f.h)}</text>`;
  });
  // 1-ci kəsiklər: lövhəni zolaqlara bölən tam xətlər (asan kəsim; əl ilə düzəlişdən sonra göstərilmir)
  if (!L.manual && b.strips) b.strips.forEach((z, zi) => {
    const v = z.y !== undefined, e = (v ? z.y + z.h : z.x + z.w) - c.kerf / 2, lim = v ? c.bh - t : c.bw - t;
    if (e < lim - 1) s += v ? `<line class="xcut" x1="${t}" y1="${xn(e)}" x2="${c.bw - t}" y2="${xn(e)}" stroke="#dc2626" stroke-width="${xn(1.6 / sc)}" stroke-dasharray="${xn(10 / sc)} ${xn(5 / sc)}" style="pointer-events:none"/>`
      : `<line class="xcut" x1="${xn(e)}" y1="${t}" x2="${xn(e)}" y2="${c.bh - t}" stroke="#dc2626" stroke-width="${xn(1.6 / sc)}" stroke-dasharray="${xn(10 / sc)} ${xn(5 / sc)}" style="pointer-events:none"/>`;
  });
  b.pieces.forEach((p, pi) => {
    s += `<g data-pi="${pi}" data-g="${gi}" data-b="${bi}" transform="translate(${p.x},${p.y})" style="cursor:grab"><title>№${p.n} ${esc(L.names[p.n] || '')} — ${fmt(p.w)}×${fmt(p.h)}</title><rect width="${p.w}" height="${p.h}" fill="${XCOL[sz[xSzKey(p)] % XCOL.length]}" stroke="#1e3a8a" stroke-width="${xn(2 / sc)}"/>`;
    if (c.tex) s += `<rect width="${p.w}" height="${p.h}" fill="url(#xtx${gi}_${bi})" style="pointer-events:none"/>`;
    const I = (L.info && L.info[p.n]) || { name: L.names[p.n] || '', edges: [0, 0, 0, 0], cab: '' }, sd = xSides(I.edges, p.r);
    // kromka xətləri: detalın içində, kənara yapışıq
    { const ins = 3.2 / sc, segs = [[ins, ins, p.w - ins, ins], [ins, p.h - ins, p.w - ins, p.h - ins], [ins, ins, ins, p.h - ins], [p.w - ins, ins, p.w - ins, p.h - ins]];
      sd.forEach((t, k) => { const q = t > 0 && xEdgeSt(t); if (q) s += `<line class="xedge" data-e="${k}" x1="${xn(segs[k][0])}" y1="${xn(segs[k][1])}" x2="${xn(segs[k][2])}" y2="${xn(segs[k][3])}" stroke="${q[1]}" stroke-width="${xn(q[2] / sc)}"${q[3] ? ` stroke-dasharray="${q[3].split(' ').map(v => xn(v / sc)).join(' ')}"` : ''} stroke-linecap="butt" style="pointer-events:none"/>`; }); }
    // ölçülər öz kənarında: yuxarıda — üfüqi tərəf, solda (şaquli yazı) — şaquli tərəf; nömrə və ad qalan yerin ortasında
    { const ew = fmt(p.w), eh = fmt(p.h), pad = 7 / sc, tw = (t2, f) => String(t2).length * f * 0.58, ok = f => p.w >= tw(ew, f) + 2 * pad && p.h >= tw(eh, f) + 2 * pad && p.w >= 2 * f + pad && p.h >= 2 * f + pad;
      let es = 12 / sc; while (es > 6 / sc && !ok(es)) es -= 0.5 / sc;
      const has = ok(es), ox = has ? es + pad : 0, oy = has ? es + pad : 0, iw = p.w - ox - pad, ih = p.h - oy - pad, lab = p.n + (p.r ? '↻' : ''), ms = Math.max(0, Math.min(13 / sc, ih * 0.75, iw / (lab.length * 0.62 + 0.3)));
      const T = (x, y, f, txt, o) => `<text x="${xn(x)}" y="${xn(y)}" font-size="${xn(f)}" text-anchor="${(o && o.a) || 'middle'}" dominant-baseline="middle"${o && o.w ? ` font-weight="${o.w}"` : ''} fill="${(o && o.c) || '#0f172a'}"${o && o.i ? ' font-style="italic"' : ''} style="pointer-events:none">${esc(txt)}</text>`;
      if (has) s += T(p.w / 2, pad + es / 2, es, ew, { w: 600 }) + `<text transform="translate(${xn(pad + es / 2)},${xn(p.h / 2)}) rotate(-90)" font-size="${xn(es)}" font-weight="600" text-anchor="middle" dominant-baseline="middle" fill="#0f172a" style="pointer-events:none">${eh}</text>`;
      const cx = ox + iw / 2, cy = oy + ih / 2, nm = I.name || '', nf = Math.min(11 / sc, ih * 0.3, iw / (nm.length * 0.56 + 0.4)), cf = Math.min(9.5 / sc, ih * 0.22, iw / ((I.cab || '').length * 0.56 + 0.4));
      const ms2 = Math.min(13 / sc, p.h * 0.6), thin = has && ms * sc < 10 && ms2 > ms && p.w / 2 + tw(ew, es) / 2 + tw(lab, ms2) + 3 * pad < p.w;   // nazik detal: nömrə sağda, iri; ad solda
      if (thin) { s += T(p.w - pad - tw(lab, ms2) / 2, p.h / 2, ms2, lab, { w: 700 });
        const hv = p.h - oy - pad, room2 = p.w - 2 * pad - tw(lab, ms2) - ox - pad, f3 = Math.min(10.5 / sc, hv * 0.85, room2 / (nm.length * 0.56 + 0.2));
        if (nm && f3 * sc >= 6.5) s += T(ox + pad * 0.3, oy + hv / 2, f3, nm, { a: 'start', c: '#1e293b', w: 500 });   // ölçünün altında
        else { const room = p.w / 2 - tw(ew, es) / 2 - ox - 2 * pad, f2 = Math.min(10 / sc, p.h * 0.45, room / (nm.length * 0.56 + 0.2));
          if (nm && f2 * sc >= 6) s += T(ox + pad * 0.5, p.h / 2 + es * 0.25, f2, nm, { a: 'start', c: '#334155' }); } }
      else if (ms * sc >= 5) {
        const showN = nm && nf * sc >= 6.5 && ih >= ms + nf * 1.25, showC = showN && I.cab && cf * sc >= 6 && ih >= ms + nf * 1.25 + cf * 1.3, hT = ms + (showN ? nf * 1.25 : 0) + (showC ? cf * 1.25 : 0), y0 = cy - hT / 2;
        s += T(cx, y0 + ms / 2, ms, lab, { w: 700 });
        if (showN) s += T(cx, y0 + ms + nf * 0.7, nf, nm, { c: '#1e293b', w: 500 });
        if (showC) s += T(cx, y0 + ms + nf * 1.25 + cf * 0.65, cf, I.cab, { c: '#475569', i: 1 }); } }
    s += '</g>';
  });
  { const cuts = s.match(/<line class="xcut"[^>]*\/>/g) || []; if (cuts.length) s = s.replace(/<line class="xcut"[^>]*\/>/g, '') + cuts.join(''); }
  return { svg: s + '</svg>', fr };
}
// list işçi sahəsinə sığmayan parçalar: hansı, nə ölçüdə, niyə; bir toxunuşla düzəliş (listi böyüt / kənar təmizləməni sıfırla)
function xOverFix(L) {
  const M = L.mat, c = xCfg(M), t = c.trim, seen = new Set(), list = [];
  L.over.forEach(x => { if (!seen.has(x.no)) { seen.add(x.no); list.push({ no: x.no, w: x.w, h: x.h, name: x.name || L.names[x.no] || '', n: L.over.filter(y => y.no === x.no).length }); } });
  const fits = (p, bw, bh, tt) => (p.w <= bw - 2 * tt && p.h <= bh - 2 * tt) || (c.rot && p.h <= bw - 2 * tt && p.w <= bh - 2 * tt);
  list.forEach(p => { p.grainOnly = !c.rot && M.grain && ((p.h <= M.L - 2 * t && p.w <= M.W - 2 * t)); });   // çevrilsə sığardı — damar mane olur
  let nL = M.L, nW = M.W;
  list.forEach(p => { if (p.grainOnly || fits(p, nL, nW, t)) return;
    const a1 = [Math.max(nL, p.w + 2 * t), Math.max(nW, p.h + 2 * t)], a2 = c.rot ? [Math.max(nL, p.h + 2 * t), Math.max(nW, p.w + 2 * t)] : null;
    [nL, nW] = a2 && a2[0] * a2[1] < a1[0] * a1[1] ? a2 : a1; });
  return { list, t, rot: c.rot, nL: Math.ceil(nL), nW: Math.ceil(nW), ok: nL <= 6000 && nW <= 3000 && (nL > M.L || nW > M.W), trim0: t > 0 && list.every(p => fits(p, M.L, M.W, 0)) };
}
function xOverHTML(L, gi) {
  const M = L.mat, f = xOverFix(L);
  return `<div class="warn xover"><div><b>Diqqət: ${f.list.length} parça listə sığmır, xəritəyə düşmür.</b> List ${fmt(M.L)} × ${fmt(M.W)} mm, kənardan ${fmt(f.t)} mm təmizləmə ilə işçi sahə <b>${fmt(M.L - 2 * f.t)} × ${fmt(M.W - 2 * f.t)}</b> mm${M.grain ? '; teksturalı material — parça damar boyunca qalır, çevrilmir' : !f.rot ? '; parçaları çevirmək bağlıdır' : ''}.
    <ul>${f.list.map(p => `<li>№${p.no} ${esc(p.name)} — <b>${fmt(p.w)} × ${fmt(p.h)}</b>${p.n > 1 ? ' (' + p.n + ' əd.)' : ''}${p.grainOnly ? ' <span class="mut">— çevrilsə sığır, amma damar (tekstura) istiqaməti mane olur: detalda damar istiqamətini dəyişin</span>' : ''}</li>`).join('')}</ul>
    <div class="row">${f.ok ? `<button type="button" class="btn pri xofix" data-g="${gi}" data-l="${f.nL}" data-w="${f.nW}">Listi ${fmt(f.nL)} × ${fmt(f.nW)} et</button>` : ''}${f.trim0 ? `<button type="button" class="btn xotrim">Kənar təmizləməni 0 et</button>` : ''}</div>
    ${!f.ok && f.list.some(p => !p.grainOnly) ? '<p class="info" style="margin:4px 0 0">Bu ölçüdə list yoxdur — parçanı bölmək (birləşdirmə) və ya ölçüsünü «Kəsim» bölməsində dəyişmək lazımdır.</p>' : ''}</div></div>`;
}
let xlBusy = false;
const XLIST = [[2800, 2070], [2750, 1830], [2440, 1830], [2440, 1220]];   // tez seçim: yayılmış list ölçüləri
function renderXerite() {
  const p = P(), el = $('#xeriteWrap');
  if (!p.cabinets.length) { el.innerHTML = '<h1 class="h">Kəsim xəritəsi</h1>' + emptyHTML(); return; }
  if (!mapLay) reNest();
  const o = mapOpts(), anyMan = mapLay.some(L => L.manual), anyGrain = mapLay.some(L => L.mat.grain);
  el.innerHTML = `<h1 class="h">Kəsim xəritəsi</h1>
    <div class="xset">
      <h2>Lövhə üzərində bölmə <span class="info" style="font-weight:400">(parçanı sürüşdürüb yerini dəyişə bilərsiniz)</span></h2>
      <div class="xrow">
        <label class="fld"><span>Mişar qalınlığı (mm)</span><input class="inp num" id="xKerf" type="number" inputmode="decimal" min="0" max="50" step="0.5" value="${o.kerf}"></label>
        <label class="fld"><span>Kənardan təmizləmə (mm)</span><input class="inp num" id="xTrim" type="number" inputmode="numeric" min="0" max="200" step="1" value="${o.trim}"></label>
        <label class="fld"><span>Kəsim üsulu</span><select class="inp" id="xMode"><option value="easy"${o.mode === 'easy' ? ' selected' : ''}>Asan kəsim — eyni ölçülər bir zolaqda</option><option value="max"${o.mode === 'max' ? ' selected' : ''}>Maksimum qənaət</option></select></label>
        <label class="fld"><span>Kəsmə istiqaməti</span><select class="inp" id="xYon"><option value=""${o.yon === '' ? ' selected' : ''}>Ən qənaətli (avtomatik)</option><option value="uz"${o.yon === 'uz' ? ' selected' : ''}>Uzunluq istiqaməti</option><option value="en"${o.yon === 'en' ? ' selected' : ''}>Eninə istiqamət</option></select></label>
      </div>
      <div class="xrow" style="gap:14px;align-items:center">
        <label class="xchk"><input type="checkbox" id="xRot" ${o.rot ? 'checked' : ''}> Parçaları çevirməyə icazə ver</label>
        <label class="xchk"><input type="checkbox" id="xTex" ${o.tex ? 'checked' : ''}> Teksturalı material</label>
        <select class="inp" id="xTexDir" style="width:auto" title="Tekstura (damar) istiqaməti"><option value="h"${o.texdir === 'h' ? ' selected' : ''}>Damar: lövhənin uzunluğu boyunca ↔</option><option value="v"${o.texdir === 'v' ? ' selected' : ''}>Damar: lövhənin eni boyunca ↕</option></select>
        <button type="button" class="btn pri" data-act="xRepack">✨ Avtomatik yerləşdir</button>
        <button type="button" class="btn wa" data-act="xWa">📲 WhatsApp-da ustaya göndər</button>
        <button type="button" class="btn" data-act="xPdf">${ICO.file} Xəritə PDF</button>
        ${anyMan ? '<span class="xman">Əl ilə düzəliş edilib</span>' : ''}
      </div>
      ${anyGrain ? '<p class="info" style="margin:8px 0 0">Teksturalı (damarlı) materialların parçaları çevrilmir — damar həmişə lövhənin uzunluğu boyunca qalır.</p>' : ''}
    </div>
    ${xEdgeLegend()}
    ${mapLay.map((L, gi) => {
      const M = L.mat, sh = L.boards.length, used = L.boards.reduce((a, b) => a + b.pieces.reduce((q, x) => q + x.w * x.h, 0), 0);
      const sz = xColors(L), cnt = {}; L.boards.forEach(b => b.pieces.forEach(x => { const k = xSzKey(x); cnt[k] = (cnt[k] || 0) + 1; }));
      return `<div class="mhead"><h2><i class="sw8" style="background:${esc(M.color)}"></i>${esc(M.name)}<span>${fmt(M.L)} × ${fmt(M.W)}</span></h2><span>${sh} lövhə · istifadə ${sh ? Math.round(used / (M.L * M.W * sh) * 100) : 0}%${L.manual ? ' · <b>əl ilə</b>' : L.easy ? ` · ${L.easy.strips} zolaq, ${L.easy.setups} mişar ayarı` : ''}</span></div>
      <div class="xlist" data-mid="${esc(M.id)}"><span>List ölçüsü:</span><input class="inp num xlL" type="number" inputmode="numeric" min="300" max="6000" step="1" value="${M.L}" aria-label="${esc(M.name)} — list uzunluğu"><i>×</i><input class="inp num xlW" type="number" inputmode="numeric" min="300" max="3000" step="1" value="${M.W}" aria-label="${esc(M.name)} — list eni"><span class="mut">mm</span>${XLIST.map(([l, w]) => `<button type="button" class="btn ghost xlp" data-l="${l}" data-w="${w}" aria-pressed="${M.L === l && M.W === w}">${fmt(l)}×${fmt(w)}</button>`).join('')}</div>
      <div class="xleg">${Object.keys(sz).sort((a, b) => sz[a] - sz[b]).map(k => `<span><i style="background:${XCOL[sz[k] % XCOL.length]}"></i>${k} <b>(${cnt[k]})</b></span>`).join('')}</div>
      ${L.over.length ? xOverHTML(L, gi) : ''}
      <div class="xboards">${L.boards.map((b, bi) => `<figure class="xfig" data-g="${gi}" data-b="${bi}"></figure>`).join('')}</div>`;
    }).join('')}
    <p class="info"><b>Parçaya bir dəfə toxunun — kəsim ölçüsünü (uzunluq × en) dəyişə bilərsiniz.</b> Parçanı sürüşdürün: kənara və digər parçalara avtomatik yapışır, mişar qalınlığı qədər boşluq saxlanılır. Üst-üstə düşən yerə qoymaq olmur. Çevirmə icazəsi varsa, parçaya iki dəfə toxunub 90° çevirin. Rəqəm — kəsim siyahısındakı detal nömrəsidir. <b>Asan kəsim</b>də eyni ölçülü parçalar bir zolaqda, eyni istiqamətdə düzülür: qırmızı qırıq xətt — 1-ci kəsik (lövhəni zolaqlara bölür), sonra zolaq parçalara kəsilir. Lövhə sayı «Maksimum qənaət»dən çox olmur.</p>`;
  const relay = (msg) => { if (anyMan && !confirm(msg)) { renderXerite(); return; } reNest(true); renderXerite(); };
  const num = (id, lo, hi) => Math.max(lo, Math.min(hi, parseFloat(String($(id).value).replace(',', '.')) || 0));
  $('#xKerf').onchange = () => { o.kerf = num('#xKerf', 0, 50); saveLocal(); relay('Əl ilə düzəlişlər silinib avtomatik yenidən yerləşdirilsin?'); };
  $('#xTrim').onchange = () => { o.trim = num('#xTrim', 0, 200); saveLocal(); relay('Əl ilə düzəlişlər silinib avtomatik yenidən yerləşdirilsin?'); };
  $('#xMode').onchange = () => { o.mode = $('#xMode').value; saveLocal(); relay('Əl ilə düzəlişlər silinib avtomatik yenidən yerləşdirilsin?'); };
  $('#xYon').onchange = () => { o.yon = $('#xYon').value; saveLocal(); relay('Əl ilə düzəlişlər silinib avtomatik yenidən yerləşdirilsin?'); };
  $('#xRot').onchange = () => { o.rot = $('#xRot').checked; saveLocal(); relay('Əl ilə düzəlişlər silinib avtomatik yenidən yerləşdirilsin?'); };
  // list ölçüsü (materialın ayarı): dəyişəndə bu materialın xəritəsi yenidən qurulur
  const setList = (mid, L, W) => {
    const m = S.materials.find(x => x.id === mid); if (!m) return;
    L = Math.round(Math.max(300, Math.min(6000, L || m.L))); W = Math.round(Math.max(300, Math.min(3000, W || m.W)));
    if (L === m.L && W === m.W) return;
    const sv = xLoad();
    if (sv[mid] && !confirm('Bu materialda əl ilə düzəlişlər var — list ölçüsü dəyişəndə silinib avtomatik yerləşdiriləcək. Davam edilsin?')) { renderXerite(); return; }
    m.L = L; m.W = W; delete sv[mid];
    try { if (Object.keys(sv).length) localStorage.setItem(xKey(), JSON.stringify(sv)); else localStorage.removeItem(xKey()); } catch (e) { }
    touchS(); xlBusy = true; try { renderXerite(); } finally { xlBusy = false; } toast(m.name + ': list ' + fmt(L) + ' × ' + fmt(W) + ' mm');
  };
  $$('.xofix', el).forEach(b => { b.onclick = () => setList(mapLay[+b.dataset.g].mat.id, +b.dataset.l, +b.dataset.w); });
  $$('.xotrim', el).forEach(b => { b.onclick = () => { $('#xTrim').value = 0; $('#xTrim').onchange(); }; });
  $$('.xlist', el).forEach(r => {
    const mid = r.dataset.mid, rd = c => parseFloat(String(r.querySelector(c).value).replace(',', '.'));
    const go = () => setList(mid, rd('.xlL'), rd('.xlW'));   // iki xana: sətirdən çıxanda və ya Enter ilə tətbiq olunur (uzunluqdan enə keçəndə yenilənmir)
    r.addEventListener('focusout', e => { if (!xlBusy && r.isConnected && !r.contains(e.relatedTarget)) go(); });   // yenidən çəkiləndə köhnə sətrin fokus itkisi sayılmır
    r.querySelectorAll('input').forEach(i => { i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; });
    r.querySelectorAll('.xlp').forEach(b => { b.onclick = () => setList(mid, +b.dataset.l, +b.dataset.w); });
  });
  $('#xTex').onchange = () => { o.tex = $('#xTex').checked; saveLocal(); drawMaps(); };
  $('#xTexDir').onchange = () => { o.texdir = $('#xTexDir').value; saveLocal(); drawMaps(); };
  drawMaps();
  bindMapDrag();
  if (!mapRO) mapRO = new ResizeObserver(() => { const w = $('#xeriteWrap').clientWidth; if (Math.abs(w - mapW) > 1 && ui.tab === 'xerite' && !mapDrag) drawMaps(); });
  mapRO.disconnect(); mapRO.observe($('#xeriteWrap'));
}
function drawMaps() {
  if (!mapLay) reNest();
  const wrap = $('#xeriteWrap'); mapW = wrap.clientWidth;
  $$('.xfig', wrap).forEach(fig => {
    const gi = +fig.dataset.g, bi = +fig.dataset.b, L = mapLay[gi], b = L && L.boards[bi];
    if (!b) return;
    const W = Math.max(260, Math.min(760, (fig.parentNode.clientWidth || 620) - 4)), sz = xColors(L);
    const { svg, fr } = xBoardSvg(L, b, gi, bi, W, sz), M = L.mat;
    const used = b.pieces.reduce((a, x) => a + x.w * x.h, 0), fa = fr.reduce((a, f) => a + f.w * f.h, 0);
    fig.innerHTML = `<figcaption><b>Lövhə ${bi + 1}</b> · ${b.pieces.length} parça · istifadə ${Math.round(used / (M.L * M.W) * 100)}%</figcaption>${svg}`
      + (fr.length ? `<div class="xql"><b>Qalıqlar:</b> ${fr.map(f => fmt(f.w) + '×' + fmt(f.h)).join(' · ')} <span class="mut">(cəmi ${dec(fa / 1e6, 2)} m²)</span></div>` : '<div class="xql"><b>Qalıq yoxdur</b></div>');
  });
}
function xToSvg(svg, e) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
function xSnap(v, cands, thr) { let best = v, bd = thr + 1; cands.forEach(cv => { const d = Math.abs(cv - v); if (d < bd) { bd = d; best = cv; } }); return bd <= thr ? best : v; }
function xRotate(gi, bi, pi) {
  const L = mapLay[gi], b = L.boards[bi], p = b.pieces[pi], c = xCfg(L.mat);
  if (!c.rot) { toast(L.mat.grain ? 'Teksturalı materialın parçası çevrilmir.' : 'Çevirmək üçün «Parçaları çevirməyə icazə ver» xanasını işarələyin.'); return; }
  if (p.x + p.h > c.bw - c.trim + 1e-6 || p.y + p.w > c.bh - c.trim + 1e-6 || xCollides(b, p, p.x, p.y, p.h, p.w, c.kerf)) { toast('Çevirmək üçün yer yoxdur.'); return; }
  const w = p.w; p.w = p.h; p.h = w; p.r = p.r ? 0 : 1; L.manual = true; xSave(); renderXerite();
}
function bindMapDrag() {
  if (mapBound) return; mapBound = true;
  const wrap = $('#xeriteWrap');
  wrap.addEventListener('pointerdown', e => {
    const g = e.target.closest && e.target.closest('g[data-pi]'); if (!g || e.button > 0 || !mapLay) return;
    const gi = +g.dataset.g, bi = +g.dataset.b, L = mapLay[gi], b = L && L.boards[bi], p = b && b.pieces[+g.dataset.pi]; if (!p) return;
    const svg = g.ownerSVGElement, pt = xToSvg(svg, e);
    mapDrag = { L, b, p, gi, bi, pi: +g.dataset.pi, svg, g, ox: pt.x - p.x, oy: pt.y - p.y, sx: p.x, sy: p.y, nx: p.x, ny: p.y, moved: false, bad: false, fill: g.querySelector('rect').getAttribute('fill') };
    g.parentNode.appendChild(g); g.style.cursor = 'grabbing';
    try { svg.setPointerCapture(e.pointerId); } catch (er) { }
    e.preventDefault();
  });
  wrap.addEventListener('pointermove', e => {
    const d = mapDrag; if (!d) return;
    const c = xCfg(d.L.mat), pt = xToSvg(d.svg, e), p = d.p, t = c.trim, kf = c.kerf, k = d.svg.clientWidth / c.bw, thr = 14 / k;
    let nx = pt.x - d.ox, ny = pt.y - d.oy;
    if (Math.abs(nx - d.sx) + Math.abs(ny - d.sy) > 3 / k) d.moved = true;
    if (!d.moved) return;
    const xc = [t, c.bw - t - p.w], yc = [t, c.bh - t - p.h];
    d.b.pieces.forEach(q => { if (q === p) return; xc.push(q.x + q.w + kf, q.x - kf - p.w, q.x, q.x + q.w - p.w); yc.push(q.y + q.h + kf, q.y - kf - p.h, q.y, q.y + q.h - p.h); });
    nx = Math.round(xSnap(nx, xc, thr) * 10) / 10; ny = Math.round(xSnap(ny, yc, thr) * 10) / 10;
    nx = Math.max(t, Math.min(c.bw - t - p.w, nx)); ny = Math.max(t, Math.min(c.bh - t - p.h, ny));
    d.nx = nx; d.ny = ny; d.bad = xCollides(d.b, p, nx, ny, p.w, p.h, kf);
    d.g.setAttribute('transform', `translate(${nx},${ny})`);
    const r = d.g.querySelector('rect'); r.setAttribute('stroke', d.bad ? '#dc2626' : '#1e3a8a'); r.setAttribute('fill', d.bad ? '#fecaca' : d.fill);
    e.preventDefault();
  });
  const up = () => {
    const d = mapDrag; if (!d) return; mapDrag = null;
    if (d.moved) {
      mapTap = null;
      if (d.bad) toast('Parçalar üst-üstə düşür, əvvəlki yerinə qaytarıldı.');
      else if (d.nx !== d.sx || d.ny !== d.sy) { d.p.x = d.nx; d.p.y = d.ny; d.L.manual = true; xSave(); }
      renderXerite(); return;
    }
    d.g.style.cursor = 'grab';
    // iki toxunuş (və ya iki klik) — 90° çevir
    const now = Date.now(), id = d.gi + ':' + d.bi + ':' + d.pi;
    if (mapTap && mapTap.id === id && now - mapTap.t < 400) { clearTimeout(mapTap.tm); mapTap = null; xRotate(d.gi, d.bi, d.pi); }
    else { if (mapTap) clearTimeout(mapTap.tm); const no = d.p.n; mapTap = { id, t: now, tm: setTimeout(() => { if (mapTap && mapTap.id === id) { mapTap = null; cutEdOpen(no); } }, 420) }; }
  };
  wrap.addEventListener('pointerup', up);
  wrap.addEventListener('pointercancel', () => { if (mapDrag) { mapDrag = null; renderXerite(); } });
}

/* ================= Hesab ================= */
const COSTC = { mat: '#c9a46b', edge: '#7d6a4f', hw: '#5b7083', metal: '#2b2d31', labor: '#ffc61a', del: '#9aa3ad' };
function renderHesab() {
  const p = P(), el = $('#hesabWrap');
  if (!p.cabinets.length) { el.innerHTML = '<h1 class="h">Hesab</h1>' + emptyHTML(); return; }
  const c = calc().cost;
  el.innerHTML = `
    <h1 class="h">Hesab</h1>
    <div class="total">
      <div class="big">
        <div id="hesTop"></div>
        <div class="pay">
          <label class="fld"><span>Razılaşdırılmış qiymət, ₼</span><input class="inp" id="in-pr-agreed" inputmode="decimal" data-k="pr.agreed" data-type="num" data-min="0" data-max="100000000" value="${c.agreed || ''}" placeholder="${c.calc}"></label>
          <label class="fld"><span>Beh (avans), ₼</span><input class="inp" id="in-pr-paid" inputmode="decimal" data-k="pr.paid" data-type="num" data-min="0" data-max="100000000" value="${c.paid || ''}" placeholder="0"></label>
          ${P().erp ? '<button type="button" class="btn pri" data-act="dealOpen" style="grid-column:1/-1">🤝 Razılaşma, müqavilə və imza</button>' : ''}
        </div>
        <div class="rest"><span>Qalıq</span><b data-out="rest">${money(c.rest)}</b></div>
        <div class="acts" style="margin:14px 0 0"><button type="button" class="btn pri" data-act="pdfCustomer">${ICO.file} PDF — müştəri üçün</button><button type="button" class="btn" data-act="copyQuote">${ICO.copy} Təklifi kopyala</button></div>
      </div>
      <div>
        <div class="adj">
          <label class="fld"><span>İşçilik, %</span><input class="inp" id="in-pr-labor" inputmode="decimal" data-k="pr.laborPct" data-type="num" data-min="0" data-max="500" value="${fin(c.laborPct)}"></label>
          <label class="fld"><span>Çatdırılma, ₼</span><input class="inp" id="in-pr-del" inputmode="decimal" data-k="pr.delivery" data-type="num" data-min="0" data-max="100000" value="${fin(c.delivery)}"></label>
          <label class="fld"><span>Endirim, ₼</span><input class="inp" id="in-pr-disc" inputmode="decimal" data-k="pr.discount" data-type="num" data-min="0" data-max="1000000" value="${c.discount || ''}" placeholder="0"></label>
        </div>
        <div class="scroll" id="hesTable"></div>
        <p class="info">Qiymətlər nümunədir: material, kromka və furnitura qiymətlərini «Ayarlar»da öz qiymətlərinizlə dəyişin.</p>
      </div>
    </div>`;
  renderHesabOut();
}
function renderHesabOut() {
  const top = $('#hesTop'), tb = $('#hesTable');
  if (!top || !tb) return;
  const c = calc().cost;
  const matOnly = c.lines.filter(l => l.k === 'mat').reduce((a, l) => a + l.sum, 0);
  const edgeOnly = c.lines.filter(l => l.k === 'edge').reduce((a, l) => a + l.sum, 0);
  const parts = [['Material', matOnly, COSTC.mat], ['Kromka', edgeOnly, COSTC.edge], ['Furnitura', c.hwTotal, COSTC.hw]].concat(c.metalTotal ? [['Metal', c.metalTotal, COSTC.metal]] : [], [['İşçilik', c.labor, COSTC.labor]]).concat([ ['Çatdırılma', c.delivery, COSTC.del]]);
  const sum = parts.reduce((a, x) => a + Math.max(0, x[1]), 0) || 1;
  top.innerHTML = `<div class="lbl">${c.agreed > 0 ? 'Razılaşdırılmış qiymət' : 'Təxmini qiymət'}</div>
    <div class="val">${money(c.final)}</div>
    <div class="bar" aria-hidden="true">${parts.map(x => `<i style="width:${(Math.max(0, x[1]) / sum * 100).toFixed(2)}%;background:${x[2]}"></i>`).join('')}</div>
    <div class="bl">${parts.map(x => `<span><i style="background:${x[2]}"></i>${x[0]} ${money(x[1])}</span>`).join('')}</div>
    ${c.agreed > 0 ? `<p class="info" style="margin:10px 0 0">Hesablanan qiymət: ${money(c.calc)}</p>` : `<p class="info" style="margin:10px 0 0">10 ₼-ə yuvarlaqlaşdırılıb${c.discount ? ', endirim çıxılıb' : ''}.</p>`}`;
  const row = l => `<tr><td>${esc(l.name)}${l.note ? ` <span class="info">${esc(l.note)}</span>` : ''}</td><td class="n">${l.u === 'm' || l.u === 'm²' ? dec(l.q, 1) : fin(l.q)} ${l.u}</td><td class="n">${dec(l.unit, 2)}</td><td class="n">${money(l.sum)}</td></tr>`;
  tb.innerHTML = `<table class="ctable"><thead><tr><th>Maddə</th><th class="r">Miqdar</th><th class="r">Qiymət</th><th class="r">Cəmi</th></tr></thead><tbody>
    ${c.lines.map(row).join('')}${c.hwl.map(row).join('')}
    ${(c.metl || []).length ? `<tr class="sub"><td colspan="4"><b>Metal karkas</b> <span class="info">${dec(c.metalKg, 1)} kq · ${c.mnest.map(g => g.name + ': ' + g.nBars + ' boru').join(' · ')}</span></td></tr>${c.metl.map(row).join('')}<tr><td>Metal cəmi</td><td></td><td></td><td class="n"><b>${money(c.metalTotal)}</b></td></tr>` : ''}
    <tr><td>İşçilik (${fin(c.laborPct)}%)</td><td></td><td></td><td class="n">${money(c.labor)}</td></tr>
    <tr><td>Çatdırılma və quraşdırma</td><td></td><td></td><td class="n">${money(c.delivery)}</td></tr>
    ${c.discount ? `<tr><td>Endirim</td><td></td><td></td><td class="n">−${money(c.discount)}</td></tr>` : ''}
    <tr><td><b>Cəmi</b></td><td></td><td></td><td class="n"><b>${money(c.calc)}</b></td></tr></tbody></table>`;
  $$('[data-out=rest]').forEach(e => { e.textContent = money(c.rest); });
  const ag = $('#in-pr-agreed'); if (ag) ag.placeholder = String(c.calc);
}

/* ================= Layihələr ================= */
function renderProjects() {
  const all = live(), counts = {};
  all.forEach(p => { counts[p.status] = (counts[p.status] || 0) + 1; });
  $('#projBody').innerHTML = `
    <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn pri" data-act="newProject">${ICO.plus} Yeni layihə</button><button type="button" class="btn" data-act="erpOpen">📋 ERP sifarişləri</button></div>
    <input class="inp" type="search" id="pSearch" placeholder="Axtar: ad, telefon, ünvan" value="${esc(ui.q)}" aria-label="Layihə axtar" autocomplete="off">
    <div class="chips" role="toolbar" aria-label="Status filtri">${[['all', 'Hamısı', all.length], ...E.STATUSES.map(s => [s.id, s.label, counts[s.id] || 0])].map(([id, l, n]) => `<button type="button" class="chip" style="min-height:40px;flex-direction:row;gap:6px;align-items:center" data-act="pfilter" data-v="${id}" aria-pressed="${ui.filter === id}"><b>${l}</b><span>${n}</span></button>`).join('')}</div>
    <div class="plist" id="plist"></div>
    <p class="info syncNote">${SYNC_TXT[Cloud.state]}</p>`;
  renderPList();
}
function renderPList() {
  const q = (ui.q || '').toLocaleLowerCase('az').trim();
  const list = live().filter(p => (ui.filter === 'all' || p.status === ui.filter)
    && (!q || [p.customer.name, p.customer.phone, p.customer.address, ...p.cabinets.map(c => c.name)].join(' ').toLocaleLowerCase('az').includes(q)));
  const el = $('#plist');
  if (!el) return;
  el.innerHTML = list.length ? list.map(p => {
    const st = E.STATUSES.find(s => s.id === p.status);
    return `<div class="pitem${p.id === ui.cur ? ' cur' : ''}">
      <button type="button" class="pmain" data-act="openProject" data-id="${esc(p.id)}">
        <span class="prow"><b>${p.erp ? '<span class="erpst" style="background:#1b1c1e">ERP ' + esc(p.erp.code || p.erp.id) + '</span> ' : ''}${esc(p.customer.name || 'Adsız layihə')}</b><em>${p.summary ? money(p.summary.final) : ''}</em></span>
        <span>${esc([p.customer.phone, p.customer.address].filter(Boolean).join(' · ') || '—')}</span>
        <span class="prow"><span class="status st-${p.status}">${st ? st.label : ''}</span><span>${cabCount(p)} şkaf · ${dateAz(p.measureDate) || dateAz(tsDate(p.created))}</span></span>
      </button>
      <button type="button" class="iconbtn" style="height:auto" data-act="projMenu" data-id="${esc(p.id)}" aria-label="Əməliyyatlar">${ICO.dots}</button></div>`;
  }).join('') : '<p class="info">Heç nə tapılmadı.</p>';
}
function newProject() {
  const p = E.normProject({ measureDate: today() }, S);
  projects.set(p.id, p);
  ui.cur = p.id; ui.cab = 0; ui.sec = 0; ui.openCust = true;
  touchP(p);
  closeSheets();
  setTab('olcu');
  renderCust(); openSheet('#shCust');
  openTpl();
}

/* ================= Ayarlar ================= */
function setNum(k, label, v, unit, min, max) { return `<label class="fld"><span>${label}</span>${mmIn(k, v, min, max, 'in-' + k.replace(/\./g, '-'), unit, label)}</label>`; }
function renderSettings() {
  const opts = sel => S.materials.map(m => `<option value="${esc(m.id)}"${m.id === sel ? ' selected' : ''}>${esc(m.name)}</option>`).join('');
  const segS = (k, val, items) => `<div class="seg" role="group">${items.map(([v, l]) => `<button type="button" data-set="${k}" data-v="${v}" data-vt="num" aria-pressed="${+val === +v}">${l}</button>`).join('')}</div>`;
  const H = S.hw;
  $('#setBody').innerHTML = `
    <p class="note head">Ayarlar bütün layihələrə aiddir. Qiymətlər nümunədir — öz qiymətlərinizi yazın.</p>
    <p class="info" style="margin:0" id="buildInfo">Versiya: ${esc((window.SKAF_BUILD && window.SKAF_BUILD.sha) || 'yerli')}${window.SKAF_BUILD && window.SKAF_BUILD.at ? ' · ' + esc(window.SKAF_BUILD.at) : ''}</p>
    <h4 class="ph4 tabmark" data-tl="Əsas">Əsas</h4>
    <h3>Sex</h3>
    <div class="grid2"><label class="fld"><span>Sexin adı</span><input class="inp" id="s-shop" data-k="set.shop.name" value="${esc(S.shop.name)}" placeholder="PDF başlığında görünür"></label><label class="fld"><span>Telefon</span><input class="inp" id="s-phone" type="tel" data-k="set.shop.phone" value="${esc(S.shop.phone)}"></label></div>
    ${catHTML()}
    <h3>Materiallar</h3>
    ${S.materials.map((m, i) => `<div class="mcard">
      <div class="mh"><input type="color" id="m-${i}-color" data-k="m.${i}.color" value="${esc(m.color)}" aria-label="Rəng"><input class="inp" id="m-${i}-name" data-k="m.${i}.name" value="${esc(m.name)}" aria-label="Materialın adı"><button type="button" class="iconbtn" data-act="delMat" data-i="${i}" aria-label="Materialı sil"${S.materials.length < 2 ? ' disabled' : ''}>${ICO.trash}</button></div>
      <div class="grid3">${setNum('m.' + i + '.t', 'Qalınlıq', m.t, 'mm', 1, 60)}${setNum('m.' + i + '.L', 'List uzunluğu', m.L, 'mm', 300, 6000)}${setNum('m.' + i + '.W', 'List eni', m.W, 'mm', 300, 3000)}</div>
      <div class="grid3">${setNum('m.' + i + '.price', 'List qiyməti', m.price, '₼', 0, 100000)}${setNum('m.' + i + '.m2', 'və ya 1 m²', m.m2, '₼', 0, 100000)}<div class="fld"><span>Tekstura</span><button type="button" class="sw" role="switch" aria-checked="${m.grain}" data-toggle="m.${i}.grain" aria-label="Tekstura istiqaməti nəzərə alınsın"></button></div></div>
      <div class="decrow">${decorImg(m) ? `<img class="decimg" src="${decorImg(m)}" alt="">` : `<i class="decimg" style="background:${esc(m.color)}"></i>`}<div class="decinfo"><b>Dekor şəkli</b><span class="info">nümunənin fotosu — 3D-də real görünüş; liflər şaquli olsun, şəkil düz və bərabər işıqda</span>
        <div class="row"><label class="btn ghost">${m.img ? 'Dəyiş' : 'Şəkil yüklə'}<input type="file" accept="image/*" data-matimg="${i}" hidden></label>${m.img ? `<button type="button" class="btn ghost" data-act="matImgDel" data-i="${i}">Sil</button>` : ''}</div></div></div>
      ${m.img ? `<div class="grid3">${setNum('m.' + i + '.tmm', 'Şəkildəki sahənin eni', m.tmm || 600, 'mm', 100, 3000)}</div>` : ''}
    </div>`).join('')}
    <button type="button" class="btn" data-act="addMat">${ICO.plus} Material əlavə et</button>
    <div class="fld"><span>Yığım üsulu<br><span class="info">bütün şkaflar üçün; hər şkafda ayrıca dəyişmək olar</span></span><div class="seg" role="group" style="flex-wrap:wrap">${Object.keys(E.JOINS).map(j => `<button type="button" data-set="set.join" data-v="${j}" aria-pressed="${S.join === j}">${E.JOINS[j].name}</button>`).join('')}</div></div>
    <p class="info" style="margin:0">${esc(E.JOINS[S.join].note)}</p>
    <div class="fld"><span>DVP arxalığın bərkidilməsi<br><span class="info">bütün şkaflar üçün; hər şkafda ayrıca dəyişmək olar</span></span><div class="seg" role="group" style="flex-wrap:wrap"><button type="button" data-set="set.backMount" data-v="nail" aria-pressed="${S.backMount === 'nail'}">Mismarla vurulur</button><button type="button" data-set="set.backMount" data-v="groove" aria-pressed="${S.backMount === 'groove'}">Frezlə kanala salınır</button></div></div>
    <div class="grid2">${setNum('set.groove.off', 'Kanal arxa kənardan', S.groove.off, 'mm', 4, 60)}${setNum('set.groove.d', 'Kanalın dərinliyi', S.groove.d, 'mm', 3, 14)}${setNum('set.groove.w', 'Kanalın eni (frez)', S.groove.w, 'mm', 2, 12)}${setNum('set.groove.gap', 'Kanalda boşluq', S.groove.gap, 'mm', 0, 4)}</div>
    <div class="grid3"><label class="fld"><span>Yeni şkaf: korpus</span><select class="inp" id="s-dbody" data-k="set.def.body">${opts(S.def.body)}</select></label><label class="fld"><span>fasad</span><select class="inp" id="s-dfac" data-k="set.def.facade">${opts(S.def.facade)}</select></label><label class="fld"><span>arxa</span><select class="inp" id="s-dback" data-k="set.def.back">${opts(S.def.back)}</select></label></div>
    <h3>Kəsim</h3>
    <div class="grid2">${setNum('set.kerf', 'Mişar qalınlığı', S.kerf, 'mm', 0, 10)}${setNum('set.trim', 'Listin kənar kəsimi', S.trim, 'mm', 0, 50)}</div>
    <h4 class="ph4 tabmark" data-tl="Kromka">Kromka</h4>
    <h3>PVC kromka</h3>
    <p class="info" style="margin:0">PVC kromka qalınlığı hər detal növü üçün. Konkret detalda fərqli lazımdırsa — detala basın, «Kromka» bölməsində hər tərəfi ayrıca seçin.</p>
    ${[['front', 'Korpusun ön kənarları', 'yan, rəf, arakəsmə'], ['facade', 'Qapı və fasadlar', 'dörd tərəfi'], ['thin', 'Görünən yan kənarlar', 'üst/alt panelin yan ucları'], ['drawer', 'Siyirmə qutusu', 'yan və ön/arxa'], ['plinth', 'Sokol', 'üst kənar']].map(([k, l, d]) =>
      `<div class="fld"><span>${l}<br><span class="info">${d}</span></span>${segS('set.edge.' + k, S.edge[k], (k === 'front' || k === 'facade' ? [] : [[0, 'Yox']]).concat(E.EDGE_TH.map(v => [v, ethL(v) + ' mm'])))}</div>`).join('')}
    <div class="fld"><span>Kəsim ölçüsündən kromkanı çıx</span><div class="seg" role="group" style="flex-wrap:wrap">${[['none', 'Çıxma'], ['thick', '1 mm və qalın'], ['all', 'Hamısını (0,4 də)']].map(([v, l]) => `<button type="button" data-set="set.edge.sub" data-v="${v}" aria-pressed="${S.edge.sub === v}">${l}</button>`).join('')}</div></div>
    <p class="info" style="margin:0">${S.edge.sub === 'none' ? 'Kəsim siyahısında hazır ölçü yazılır — sex kromkanı özü nəzərə alır.' : 'Məsələn 600 mm qapı, 4 tərəfi 2 mm: kəsim ' + (600 - 4) + ' mm olur.'}</p>
    <div class="grid2">${setNum('set.edge.extra', 'Hər kənara ehtiyat', S.edge.extra, 'mm', 0, 200)}${setNum('set.edge.waste', 'Əlavə itki', S.edge.waste, '%', 0, 50)}</div>
    <div class="grid2">${E.EDGE_TH.map(v => setNum('set.edge.prices.' + E.ePK(v), 'Kromka ' + ethL(v) + ' mm, 1 m', S.edge.prices[E.ePK(v)], '₼', 0, 100)).join('')}</div>
    <h4 class="ph4 tabmark" data-tl="Standartlar">Standartlar</h4>
    ${stdHTML()}
    <h4 class="ph4 tabmark" data-tl="Qapı və siyirmə">Qapı və siyirmə</h4>
    <h3>Qapı, siyirmə, rəf</h3>
    <div class="grid2">
      ${setNum('set.doorGap', 'Qapılar arası boşluq', S.doorGap, 'mm', 0, 10)}${setNum('set.hingeEdge', 'Petlə kasası kənardan', S.hingeEdge, 'mm', 10, 50)}${setNum('set.hingeOffset', 'Petlə altdan/üstdən', S.hingeOffset, 'mm', 40, 300)}${setNum('set.frameW', 'CNC naxışı kənardan', S.frameW, 'mm', 10, 200)}${setNum('set.cncStep', 'CNC xətləri arası addım', S.cncStep, 'mm', 30, 500)}${setNum('set.aluDeduct', 'Profil: şüşə qapıdan kiçik', S.aluDeduct, 'mm', 0, 120)}${setNum('set.shelfSetback', 'Rəf öndən geri', S.shelfSetback, 'mm', 0, 100)}
      ${setNum('set.kupeZone', 'Kupe qapı zonası', S.kupeZone, 'mm', 40, 200)}${setNum('set.kupeOverlap', 'Kupe qapı üst-üstə', S.kupeOverlap, 'mm', 0, 100)}
      ${setNum('set.kupeDeduct', 'Kupe hündürlükdən çıx', S.kupeDeduct, 'mm', 0, 150)}${setNum('set.slideGap', 'Yandan rels boşluğu, hər tərəf', S.slideGap, 'mm', 0, 40)}${setNum('set.underGap', 'Gizli rels boşluğu, hər tərəf', S.underGap, 'mm', 0, 40)}${setNum('set.underGroove', 'Dib kanalının dərinliyi', S.underGroove, 'mm', 0, 15)}
      ${setNum('set.drawerH', 'Siyirmə hündürlüyü', S.drawerH, 'mm', 80, 600)}${setNum('set.backGap', 'DVP kənardan içəri', S.backGap, 'mm', 0, 20)}
      ${setNum('set.railW', 'Üst planka eni', S.railW, 'mm', 50, 200)}
    </div>
    <h4 class="ph4 tabmark" data-tl="Qiymətlər">Qiymətlər</h4>
    <h3>Furnitura qiymətləri</h3>
    <div class="grid2">
      ${setNum('set.hw.hinge', 'Petlə', H.hinge, '₼', 0, 1000)}${setNum('set.hw.slide', 'Şarikli rels (cüt)', H.slide, '₼', 0, 1000)}${setNum('set.hw.slideUnder', 'Gizli rels (cüt)', H.slideUnder, '₼', 0, 1000)}
      ${Object.keys(E.WT_TYPES).map(k => setNum('set.wtPrices.' + k, 'Səth: ' + E.WT_TYPES[k].name + ', 1 m', E.wtPrice(S, k), '₼', 0, 100000)).join('')}${setNum('set.hw.railHang', 'Asma relsi (montaj şinası), 1 m', H.railHang !== undefined ? H.railHang : 7, '₼', 0, 1000)}${setNum('set.hw.hanger', 'Asma mexanizmi', H.hanger !== undefined ? H.hanger : 3, '₼', 0, 1000)}${setNum('set.hw.golaL', 'Gola profil L, 1 m', H.golaL !== undefined ? H.golaL : 18, '₼', 0, 1000)}${setNum('set.hw.golaC', 'Gola profil C, 1 m', H.golaC !== undefined ? H.golaC : 22, '₼', 0, 1000)}${setNum('set.hw.hingeGlass', 'Şüşə qapı petləsi', H.hingeGlass, '₼', 0, 1000)}${setNum('set.hw.hingeAlu', 'Profil qapı petləsi', H.hingeAlu, '₼', 0, 1000)}${E.LOCK_TYPES.map(([k, nm, pk]) => setNum('set.hw.' + pk, nm, H[pk] !== undefined ? H[pk] : 0, '₼', 0, 1000)).join('')}${''}${setNum('set.hw.hingeFold', 'Künc petləsi 90° (qatlanan qapı)', H.hingeFold !== undefined ? H.hingeFold : 6, '₼', 0, 1000)}${setNum('set.hw.obstCut', 'Detalda kəsik (kolon / boru), 1 əd.', H.obstCut !== undefined ? H.obstCut : 4, '₼', 0, 1000)}${setNum('set.hw.pouf', 'Pufik / yumşaq oturacaq: iş + porolon, 1 əd.', H.pouf !== undefined ? H.pouf : 40, '₼', 0, 10000)}${setNum('set.hw.cush', 'Oturacaq döşəyi: iş + porolon, 1 əd.', H.cush !== undefined ? H.cush : 20, '₼', 0, 10000)}${setNum('set.hw.softM2', 'Yumşaq divar paneli: iş + porolon, 1 m²', H.softM2 !== undefined ? H.softM2 : 30, '₼', 0, 10000)}${E.FAB_TYPES.map(([k, l]) => setNum('set.hw.fab_' + k, 'Parça: ' + l + ', 1 m²', E.fabPrice(S, k), '₼', 0, 10000)).join('')}${setNum('set.hw.obstHole', 'Detalda boru deşiyi, 1 əd.', H.obstHole !== undefined ? H.obstHole : 3, '₼', 0, 1000)}${setNum('set.hw.cncM2', 'CNC frez, 1 m² fasad', H.cncM2, '₼', 0, 10000)}${setNum('set.hw.patinaM2', 'Qızılı patina, 1 m² fasad', H.patinaM2, '₼', 0, 10000)}${setNum('set.hw.glassM2', 'Şüşə, 1 m²', H.glassM2, '₼', 0, 10000)}${setNum('set.hw.mirrorM2', 'Güzgü, 1 m²', H.mirrorM2, '₼', 0, 10000)}${setNum('set.hw.aluM', 'Alüminium profil, 1 m', H.aluM, '₼', 0, 1000)}${setNum('set.hw.plinthClip', 'Sokol klipsi', H.plinthClip, '₼', 0, 100)}${setNum('set.hw.leg', 'Ayaq', H.leg, '₼', 0, 1000)}${ACC_ORDER.map(q => setNum('set.hw.acc.' + q, E.ACC[q].name + (E.ACC[q].perM ? ', 1 m' : ''), (H.acc || {})[q] !== undefined ? H.acc[q] : E.ACC[q].price, '₼', 0, 10000)).join('')}
      ${setNum('set.hw.rod', 'Asılqan borusu, 1 m', H.rod, '₼', 0, 1000)}${setNum('set.hw.rodHolder', 'Boru tutucu', H.rodHolder, '₼', 0, 1000)}
      ${setNum('set.hw.support', 'Rəf tutucu', H.support, '₼', 0, 100)}${setNum('set.hw.confirmat', 'Konfirmat', H.confirmat, '₼', 0, 100)}${E.METAL.map(m => setNum('set.metalPrices.' + m.id.replace('x', '_'), E.metalName(m.id) + (m.rod || m.strip ? '' : ' (standart qalınlıq; başqa qalınlıq çəkiyə görə hesablanır)') + ', 1 m', E.metalPrice(S, m.id), '₼', 0, 500)).join('')}<div class="fld" style="grid-column:1/-1"><span>Metal hesabı<br><span class="info">metr ilə (+ tullantı %) və ya bütöv boru ilə (alınan boru sayı × boru qiyməti)</span></span><div class="seg" role="group"><button type="button" data-set="set.metal.bill" data-v="m" aria-pressed="${S.metal.bill !== 'bar'}">Metr ilə</button><button type="button" data-set="set.metal.bill" data-v="bar" aria-pressed="${S.metal.bill === 'bar'}">Bütöv boru ilə</button></div></div>${setNum('set.metal.stock', 'Borunun uzunluğu', S.metal.stock, 'mm', 1000, 12000)}${setNum('set.metal.kerf', 'Mişar kəsimi (metal)', S.metal.kerf, 'mm', 0, 10)}${setNum('set.metal.waste', 'Metal tullantısı (metr ilə)', S.metal.waste, '%', 0, 50)}${setNum('set.hw.paintM2', 'Toz boya, 1 m²', H.paintM2, '₼', 0, 500)}${setNum('set.hw.weld', 'Qaynaq, 1 birləşmə', H.weld, '₼', 0, 100)}${setNum('set.hw.metalFoot', 'Metal ayaq tənzimləyicisi', H.metalFoot, '₼', 0, 100)}${setNum('set.hw.metalScrew', 'Şurup (rəf → metal)', H.metalScrew, '₼', 0, 10)}${E.LEGS.filter(l => l.id !== 'std').map(l => setNum('set.legPrices.' + l.id, 'Ayaq: ' + l.name, (S.legPrices || {})[l.id] !== undefined ? S.legPrices[l.id] : l.price, '₼', 0, 1000)).join('')}${setNum('set.hw.backNail', 'DVP mismarı', H.backNail, '₼', 0, 100)}${setNum('set.hw.grooveM', 'Kanal frezi, 1 m', H.grooveM, '₼', 0, 100)}${setNum('set.hw.hProfileM', 'H-profil, 1 m', H.hProfileM, '₼', 0, 100)}${setNum('set.hw.minifix', 'Minifiks', H.minifix, '₼', 0, 100)}${setNum('set.hw.dowel', 'Şkant', H.dowel, '₼', 0, 100)}${setNum('set.hw.corner', 'Uqolnik', H.corner, '₼', 0, 100)}${setNum('set.hw.cornerScrew', 'Uqolnik şurupu', H.cornerScrew, '₼', 0, 100)}
      ${setNum('set.hw.kupeSet', 'Kupe qapı dəsti', H.kupeSet, '₼', 0, 10000)}${setNum('set.hw.kupeRail', 'Kupe relsi, 1 m', H.kupeRail, '₼', 0, 1000)}
    </div>
    <h3>Furnitura firması</h3>
    <p class="info">Petlə, rels, qaldırıcı mexanizm və mətbəx aksesuarları seçilən firmanın adı və qiyməti ilə hesaba düşür. Mətbəx qurucusunda hər mətbəx üçün ayrıca firma seçmək olar. Qiymətlər təxminidir — öz alış qiymətlərinizi yazın.</p>
    <div class="seg" role="group" style="flex-wrap:wrap">${Object.keys(E.HW_BRANDS).map(b => `<button type="button" data-set="set.hwBrand" data-v="${b}" aria-pressed="${(S.hwBrand || 'std') === b}">${esc(E.HW_BRANDS[b].name)}</button>`).join('')}</div>
    <div class="line"><span>Petlələr damperli<br><span class="info">mətbəxdən kənar şkaflar üçün (mətbəxdə — qurucuda)</span></span><button type="button" class="sw" role="switch" aria-checked="${!!S.hwSoft}" data-toggle="set.hwSoft" aria-label="Damperli petlə"></button></div>
    ${Object.keys(E.HW_BRANDS).map(b => `<details class="box" style="margin-top:6px"><summary>${esc(E.HW_BRANDS[b].name)}<span class="tag">qiymətlər</span></summary><div class="grid2" style="padding:0 12px 12px">${Object.keys(E.HW_ITEMS).filter(k => E.HW_BRANDS[b].m[k] || b === 'std').map(k => { const q = E.hwItem(S, b, k); return setNum('set.hwBrandP.' + b + '.' + k, esc(q.name) + (q.u !== 'əd.' ? ', 1 ' + q.u : ''), q.price, '₼', 0, 100000); }).join('')}</div></details>`).join('')}
    <h4 class="ph4 tabmark" data-tl="Mətbəx">Mətbəx</h4>
    <h3>Mətbəx qaydaları</h3>
    ${(() => { const KR = E.kitRules(S), sg = (k, cur, items) => `<div class="seg" role="group" style="flex-wrap:wrap">${items.map(([v, l]) => `<button type="button" data-set="set.kit.${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
      return `<p class="info" style="margin:0">Mətbəx qurucusu modulları bu qaydalarla düzür. Qurulmuş mətbəxdə hər modulun növünü sonradan ayrıca dəyişmək olar.</p>
    <div class="grid2">
      ${setNum('set.kit.edge', 'Çıxış (su, qaz) modulun kənarından ən azı', KR.edge, 'mm', 0, 300)}${setNum('set.kit.narrowW', 'Dar alt modul — bundan dar olanlar', KR.narrowW, 'mm', 150, 600)}
      <div class="fld" style="grid-column:1/-1"><span>Plitənin altı (duxovka yoxdursa)</span>${sg('hobUnder', KR.hobUnder, [['drawers', 'Siyirmələr'], ['base', 'Adi şkaf']])}</div>
      <div class="fld" style="grid-column:1/-1"><span>Plitənin yanındakı alt modullar</span>${sg('hobSide', KR.hobSide, [['base', 'Adi şkaf'], ['drawers', 'Siyirməli']])}</div>
      <div class="fld" style="grid-column:1/-1"><span>Duxovka penalının altı</span>${sg('tallDr', KR.tallDr, [[true, 'Siyirmələr'], [false, 'Qapılı şkaf']])}</div>
      <div class="fld" style="grid-column:1/-1"><span>Dar alt modul</span>${sg('narrowFill', KR.narrowFill, [['cargo', 'Kargo (çəkilən səbət)'], ['door', 'Qapılı, rəfli']])}</div>
    </div>
    <p class="info" style="margin:0">Çıxış qaydası: moyka su / kanalizasiya, plitə qaz çıxışının üstünə qoyulur — ən yaxşısı modulun ortası; alınmasa modul sürüşür, amma çıxış onun sol və sağ kənarından ən azı yuxarıdakı qədər içəridə qalır. Qalan alt modullar adi (qapılı) şkafdır.</p>`; })()}
    <h3>Mətbəx səthi (stoleşnitsa)</h3>
    <p class="info" style="margin:0">Otaq planı olan mətbəxdə səth divar boyu bir parça hesablanır: listlər, moyka / plitə kəsikləri, birləşmələr, plintus. Planı yoxdursa — şkafların eni ilə metr.</p>
    <div class="grid2">
      <div class="fld" style="grid-column:1/-1"><span>Səth hesabı</span><div class="seg" role="group"><button type="button" data-set="set.worktop.bill" data-v="sheet" aria-pressed="${S.worktop.bill !== 'm'}">Bütöv list ilə</button><button type="button" data-set="set.worktop.bill" data-v="m" aria-pressed="${S.worktop.bill === 'm'}">İşlənən metr ilə</button></div></div>
      ${setNum('set.hw.worktopM', 'Səth, 1 m (600 mm en)', H.worktopM, '₼', 0, 10000)}${S.worktop.stock.map((v, i) => setNum('set.worktop.stock.' + i, 'List uzunluğu ' + (i + 1), v, 'mm', 1000, 6000)).join('')}
      ${setNum('set.worktop.wideD', 'Enli list (ada üçün)', S.worktop.wideD, 'mm', 700, 1500)}${setNum('set.worktop.kerf', 'Mişar kəsimi (səth)', S.worktop.kerf, 'mm', 0, 10)}
      ${setNum('set.worktop.cut', 'Moyka / plitə kəsiyi', S.worktop.cut, '₼', 0, 1000)}${setNum('set.worktop.joint', 'Birləşmə (bolt + germetik)', S.worktop.joint, '₼', 0, 1000)}
      ${setNum('set.worktop.plinthM', 'Plintus, 1 m', S.worktop.plinthM, '₼', 0, 1000)}${setNum('set.worktop.endCap', 'Uc qapağı / kromka', S.worktop.endCap, '₼', 0, 1000)}
      ${setNum('set.worktop.apronM2', 'Fartuk, 1 m² (0 — hesaba düşmür)', S.worktop.apronM2, '₼', 0, 10000)}${setNum('set.worktop.apronH', 'Fartukun hündürlüyü (0 — üst modula qədər)', S.worktop.apronH, 'mm', 0, 1200)}
    </div>
    <h4 class="ph4 tabmark" data-tl="Qiymətlər">Qiymətlər</h4>
    <details class="box" style="margin-top:12px"><summary>Tutacaq qiymətləri (${E.HANDLES.length} model)<svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary>
      <p class="info">Xrom üçün qiymət. Qızılı və bürünc +30%, şampan +20%, qara və qrafit +5% hesablanır.</p>
      <div class="grid2">${E.HANDLES.map(x => setNum('set.handlePrices.' + x.id, x.name, (S.handlePrices && S.handlePrices[x.id] != null) ? S.handlePrices[x.id] : x.price, '₼', 0, 10000)).join('')}</div></details>
    <h3>Qiymət</h3>
    <div class="grid2">${setNum('set.laborPct', 'İşçilik', S.laborPct, '%', 0, 500)}${setNum('set.delivery', 'Çatdırılma', S.delivery, '₼', 0, 100000)}</div>
    <h4 class="ph4 tabmark" data-tl="Məlumat">Məlumat</h4>
    <h3>Məlumat</h3>
    <div class="row"><button type="button" class="btn" data-act="exportJson">${ICO.down} Yedək faylı</button><button type="button" class="btn" data-act="importJson">Yedəkdən bərpa et</button><button type="button" class="btn" data-act="newSample">Nümunə layihə</button></div>
    <p class="info syncNote">${SYNC_TXT[Cloud.state]}</p>
    ${errLogHTML()}`;
  tabify($('#setBody'), 'Əsas', 'stab');
}
/* ---------- Standartlar: hər mebel növü üçün yadda qalan ayarlar ---------- */
const STD_LABEL = { top: { between: 'Yanlar arasında', over: 'Yanların üstündə', rails: '2 planka' }, bottom: { between: 'Yanlar arasında', under: 'Yanların altında' },
  backType: { dvp: 'DVP', ldsp: 'LDSP', none: 'Arxalıqsız' }, backMount: { nail: 'Mismarla', groove: 'Kanala (frez)' }, backFit: { inset: 'Yanların arasında', over: 'Üstə' }, drawerType: { internal: 'Daxili', facade: 'Fasadlı' }, antMode: { shared: 'Ümumi yanlarla', box: 'Ayrıca korpus' },
  join: { confirmat: 'Konfirmat (şrup)', minifix: 'Minifiks', corner: 'Zaqatovka + uqolnik' },
  antJoint: { full: 'Hər ikisi tam panel', lowRails: 'Aşağının üstü planka', antRails: 'Antresolun altı planka' }, ltop: { between: 'Yanlar arasında', over: 'Yanların üstündə', rails: '2 planka' }, abot: { between: 'Yanlar arasında', under: 'Yanların altında', rails: '2 planka' }, 'plinth.type': { panel: 'LDSP sokol', legs: 'Ayaqlar', none: 'Yoxdur' } };
function stdHTML() {
  const kind = ui.stdKind && (ui.stdKind === '*' || E.PRESETS[ui.stdKind]) ? ui.stdKind : '*';
  const st = (S.std && S.std[kind]) || {}, all = (S.std && S.std['*']) || {};
  const tpl = kind === '*' ? null : E.normCabinet(Object.assign({ kind }, E.PRESETS[kind].make()), S);
  const get = f => f.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), st);
  const hint = f => { const v = kind !== '*' && f.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), all); return v !== undefined && v !== '' ? 'ümumi standart: ' + ((STD_LABEL[f] || {})[v] || v)   : tpl && f.split('.').reduce((o, k) => o && o[k], tpl) === undefined ? 'ümumi ayar' : tpl ? 'şablonda: ' + ((STD_LABEL[f] || {})[f.split('.').reduce((o, k) => o && o[k], tpl)] || f.split('.').reduce((o, k) => o && o[k], tpl)) : 'şablonda olduğu kimi'; };
  const seg = (f, label) => { const v = get(f), items = Object.entries(STD_LABEL[f]);
    return `<div class="fld"><span>${label}<br><span class="info">${v === undefined ? hint(f) : 'standart seçilib'}</span></span><div class="seg" role="group" style="flex-wrap:wrap"><button type="button" data-act="stdSet" data-f="${f}" data-v="" aria-pressed="${v === undefined}">Dəyişmə</button>${items.map(([k, l]) => `<button type="button" data-act="stdSet" data-f="${f}" data-v="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div></div>`; };
  const mat = (f, label) => { const v = get(f); return `<label class="fld"><span>${label}</span><select class="inp" data-std="${f}"><option value="">Dəyişmə (${esc(hint(f))})</option>${S.materials.map(m => `<option value="${esc(m.id)}"${v === m.id ? ' selected' : ''}>${esc(m.name)} · ${fmt(m.t)} mm</option>`).join('')}</select></label>`; };
  const num = (f, label) => { const v = get(f); return `<div class="line"><span>${label}<br><span class="info">${v === undefined ? 'boş — ' + hint(f) : 'standart'}</span></span><div class="inpmm" data-u="mm"><input class="inp" inputmode="decimal" data-std="${f}" value="${v === undefined ? '' : fin(v)}" placeholder="—"></div></div>`; };
  const hd = get('handle') || {};
  const kinds = [['*', 'Bütün şkaflar']].concat(Object.keys(E.PRESETS).map(k => [k, E.PRESETS[k].label]));
  const count = k => Object.keys((S.std && S.std[k]) || {}).length;
  return `<p class="info" style="margin:0">Burada hər mebel növü üçün standartı bir dəfə seçirsiniz — yeni şkaf əlavə edəndə özü belə yaradılır. Konkret işdə fərqli lazım olsa, həmin şkafın Konstruksiyasında dəyişirsiniz. «Dəyişmə» — şablondakı kimi qalır.</p>
    <label class="fld"><span>Hansı mebel üçün</span><select class="inp" id="std-kind">${(() => { const o = ([k, l]) => `<option value="${k}"${k === kind ? ' selected' : ''}>${esc(l)}${count(k) ? ' · ' + count(k) + ' standart' : ''}</option>`; return o(kinds[0]) + E.PRESET_GROUPS.map(g => `<optgroup label="${esc(g.label)}">${g.kinds.filter(k => E.PRESETS[k]).map(k => o([k, E.PRESETS[k].label])).join('')}</optgroup>`).join(''); })()}</select></label>
    ${seg('join', 'Yığım üsulu')}${seg('top', 'Üst panel')}${seg('bottom', 'Alt panel')}${seg('plinth.type', 'Sokol / baza')}${num('plinth.h', 'Sokol hündürlüyü')}
    ${seg('backType', 'Arxalıq')}${seg('backMount', 'DVP bərkidilməsi')}${seg('drawerType', 'Siyirmələr')}${num('antresol', 'Antresol hündürlüyü')}${seg('antMode', 'Antresolun yığılması')}${seg('ltop', 'Əsas korpusun üstü (antresol qutusu ilə)')}${seg('abot', 'Antresolun altı')}
    ${mat('body', 'Korpus materialı')}${mat('facade', 'Fasad materialı')}${mat('back', 'Arxa divar materialı')}
    <div class="grid2"><label class="fld"><span>Tutacaq</span><select class="inp" data-std="handle.id"><option value="">Dəyişmə</option>${E.HANDLES.map(h => `<option value="${h.id}"${hd.id === h.id ? ' selected' : ''}>${esc(h.name)}</option>`).join('')}</select></label>
      <label class="fld"><span>Tutacaq rəngi</span><select class="inp" data-std="handle.fin"><option value="">Dəyişmə</option>${E.FINISHES.filter(f => f.id !== 'custom').map(f => `<option value="${f.id}"${hd.fin === f.id ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label></div>
    <div class="grid3">${['W', 'H', 'D'].map(f => `<label class="fld"><span>${{ W: 'En', H: 'Hündürlük', D: 'Dərinlik' }[f]}</span><div class="inpmm" data-u="mm"><input class="inp" inputmode="decimal" data-std="${f}" value="${get(f) === undefined ? '' : fin(get(f))}" placeholder="${tpl ? fmt(tpl[f]) : '—'}"></div></label>`).join('')}</div>
    ${count(kind) ? `<div class="row"><button type="button" class="btn ghost" data-act="stdReset">Bu növün standartlarını sil</button></div>` : ''}`;
}
function stdPut(f, v) {
  const kind = ui.stdKind && (ui.stdKind === '*' || E.PRESETS[ui.stdKind]) ? ui.stdKind : '*';
  S.std = S.std || {}; const st = S.std[kind] = S.std[kind] || {};
  const ks = f.split('.'); let o = st;
  for (let i = 0; i < ks.length - 1; i++) { o = o[ks[i]] = (o[ks[i]] && typeof o[ks[i]] === 'object') ? o[ks[i]] : {}; }
  if (v === '' || v === undefined || v === null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = v;
  if (st.plinth && !Object.keys(st.plinth).length) delete st.plinth;
  if (st.handle && !Object.keys(st.handle).length) delete st.handle;
  if (st.handle && !st.handle.id) { const fin0 = st.handle.fin; st.handle = Object.assign({ id: 'bar-128' }, st.handle); if (!fin0) delete st.handle.fin; }
  if (!Object.keys(st).length) delete S.std[kind];
  S = E.normSettings(S); touchS();
}

/* ================= Şablonlar ================= */
// şablonun hazır rəngi; mətbəx modulu layihədəki mətbəxlə eyni rəngdə olsun
function tplLook(kind) {
  const L = E.tplLook(kind); if (!L || !E.kitchenOf({ kind })) return L;
  const k0 = (P().cabinets || []).find(c => E.kitchenOf(c));
  return k0 ? { facade: k0.facade, body: k0.body, handle: k0.handle ? E.clone(k0.handle) : null } : L;
}
function tplS() { const S2 = E.clone(S); Object.keys(E.PRESETS).forEach(k => { const L = E.tplLook(k); if (L) [L.facade, L.body].forEach(id => id && E.ensureDecor(S2, id)); if (/^kp/.test(k)) E.tplDecors(k, E.newCabinet(k, S2, '', true)).forEach(id => E.ensureDecor(S2, id)); }); return S2; }
function newTplCab(kind, S1, name) {
  const L = tplLook(kind), c = E.newCabinet(kind, S1, name, true);
  if (L && E.kitchenOf({ kind })) { if (L.facade) c.facade = L.facade; if (L.body) c.body = L.body; if (L.handle) c.handle = E.clone(L.handle); }
  return E.normCabinet(c, S1);
}
function openTpl() {
  const ST = tplS();
  const card = k => {
    const pr = E.PRESETS[k], c = newTplCab(k, ST), b = E.build(c, ST), L = tplLook(k);
    const mc = id => ((ST.materials || []).find(m => m.id === id) || {}).color;
    const real = (L || c.gen) && mc(c.body) && mc(c.facade) ? { body: mc(c.body), facade: mc(c.facade), inner: shadeHex(mc(c.body), 0.82) } : null;
    const fp = E.frontPrims(b, Object.assign({ compact: true }, real ? { real } : {})), pen = svgPen();
    if (real) fp.prims.forEach(q => { const f = q.fill === 'board' ? real.body : q.fill === 'front' ? real.facade : q.fill === 'inner' ? real.inner : null; if (f) q.fill = f; });
    layoutFront(fp, 150, 110, pen, { compact: true, scale: 0.6 });
    return `<button type="button" class="tpl" data-act="addCab" data-kind="${k}"><div class="th"><svg viewBox="0 0 150 110" aria-hidden="true">${pen.out.join('')}</svg></div><b>${pr.label}</b><span>${pr.desc}${/\d\s*×\s*\d/.test(pr.desc) ? '' : ' · ' + c.W + '×' + c.H + '×' + c.D}</span></button>`;
  };
  const G = E.PRESET_GROUPS.map(g => ({ ...g, kinds: g.kinds.filter(k => E.PRESETS[k]) })), seen = new Set(G.flatMap(g => g.kinds)),
    rest = Object.keys(E.PRESETS).filter(k => !seen.has(k));
  if (rest.length) G.push({ id: 'other', label: 'Digər', desc: '', kinds: rest });
  const cur = G.some(g => g.id === ui.tplGrp) ? ui.tplGrp : 'all';
  $('#tplGrid').innerHTML = `<div class="kitnew"><b>🍳 Mətbəx qurucusu</b><span class="info">Düz, L, U və ada — ölçünü yazın, modullar qaydalarla özü düzülür; kolon, riger və boru olan yerdə avtomatik kəsilir</span><div class="row"><button type="button" class="btn pri" data-act="kitOpen">Mətbəxi qur</button></div></div><div class="sknew"><b>✏️ Boş eskiz — müştərinin yanında özüm çəkim</b><div class="row">${[['skW', 'En', 2000], ['skH', 'Hündürlük', 2400], ['skD', 'Dərinlik', 600]].map(([id, l, v]) => `<label>${l}<input class="inp num" id="${id}" type="number" inputmode="numeric" min="150" max="6000" step="10" value="${v}"></label>`).join('')}<button type="button" class="btn skmet" data-act="skMetal" aria-pressed="${!!ui.skMetal}" title="Şkaf yox — metal stelaj (dirəklər + rəflər) çəkilsin">🔩 Metal</button><button type="button" class="btn pri" data-act="skNew">Çəkməyə başla</button></div>${ui.skMetal ? '<div class="info skmi">🔩 <b>Metal stelaj</b>: bu ölçülərdə metal dirəklər və üst səth açılır. Barmaqla <b>üfüqi xətt</b> — rəf, <b>şaquli xətt</b> — ara dirək. Hündürlük ən çox 2600 mm.</div>' : ''}</div><div class="tplnav" role="group" aria-label="Bölmə">${[{ id: 'all', label: 'Hamısı' }].concat(G).map(g => `<button type="button" data-act="tplGrp" data-v="${g.id}" aria-pressed="${cur === g.id}">${esc(g.label)}</button>`).join('')}</div>`
    + G.filter(g => cur === 'all' || g.id === cur).map(g => `<section class="tplgrp"><h3>${esc(g.label)}<span>${esc(g.desc)} · ${g.kinds.length}</span></h3><div class="tpls">${g.kinds.map(card).join('')}</div></section>`).join('');
  if ($('#shTpl').hidden) openSheet('#shTpl');
}

/* ================= Vərəqələr, dialoq, bildiriş ================= */
/* ================= Mətbəx qurucusu (vərəqə) ================= */
const KIT_OBJ = { column: 'Kolon', beam: 'Riger', pipe: 'Boru (stoyak)', water: 'Su / kanalizasiya', drain: 'Kanalizasiya', socket: 'Rozetka (plitə)', gasp: 'Qaz çıxışı (kran)', vent: 'Ventilyasiya (aspirator)', window: 'Pəncərə', door: 'Qapı', gas: 'Qaz sayğacı' };
const KIT_PT = ['water', 'drain', 'gasp', 'vent', 'socket'];
const PT_STY = { water: { c: '#2563eb', l: 'Su' }, drain: { c: '#1e3a8a', l: 'Kan' }, gasp: { c: '#d97706', l: 'Qaz' }, vent: { c: '#475569', l: 'Ven' }, socket: { c: '#dc2626', l: 'Roz' } };
function kitState() {
  const k = ui.kit = Object.assign({ room: { A: 3600, B: 3000, H: 2700 }, objs: [] }, isObjU(ui.kit) ? ui.kit : {});
  k.room = Object.assign({ A: 3600, B: 3000, H: 2700 }, k.room || {});
  { const f0 = k.o && k.o.fridge; if (f0 && +f0.gL === 3 && +f0.gR === 3 && +f0.gT === 10) Object.assign(f0, { gL: 30, gR: 30, gT: 50 }, +f0.W === 560 ? { W: 600 } : {}); }   // köhnə ilkin boşluqlar (3/3/10) — yeni qayda: xalis ölçü + 30 / 30 / 50
  k.o = E.normKitchen(Object.assign({}, E.KIT_DEF, k.o || {}));
  const p = P(), m = k.o.shape === 'U' ? 3 : k.o.shape === 'L' ? 2 : 1, n = p.plan && p.plan.on ? p.plan.walls.length : 4;
  const w0 = (k.o.walls[0] || 0) % n; k.o.walls = Array.from({ length: m }, (_, i) => (w0 + i) % n);
  return k;
}
function isObjU(v) { return v && typeof v === 'object' && !Array.isArray(v); }
const kitHasPlan = () => { const p = P(); return !!(p.plan && p.plan.on); };
function kitPlanObj() { const k = kitState(); if (kitHasPlan()) return P().plan; const pl = E.kitchenRoom(k.room.A, k.room.B, k.room.H); pl.objs = k.objs; return E.normPlan(pl); }
function kitProject() { const p = P(); return kitHasPlan() ? p : Object.assign({}, p, { cabinets: [], plan: kitPlanObj() }); }
function kitObjList() { return kitHasPlan() ? P().plan.objs : kitState().objs; }
function openKit() { kitState(); openSheet('#shKit'); renderKit(); }
// variant şəkillərində cihaz işarələri (hərf əvəzinə): [en, hündürlük, SVG]
const KIC_S = 'fill="none" stroke="#1c1917" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"';
const KICON = {
  fridge: [32, 140, `<g ${KIC_S}><rect x="1" y="2" width="30" height="136" rx="3"/><line x1="1" y1="50" x2="31" y2="50"/><line x1="26" y1="20" x2="26" y2="38"/><line x1="26" y1="62" x2="26" y2="90"/></g>`],
  wm: [32, 44, `<g ${KIC_S}><rect x="0" y="0" width="32" height="44" rx="3"/><circle cx="16" cy="24" r="11"/><circle cx="16" cy="24" r="6"/><line x1="4" y1="5" x2="10" y2="5"/></g>`],
  hood: [30, 26, `<g ${KIC_S}><path d="M0 26 L7 8 L23 8 L30 26 Z"/><line x1="12" y1="8" x2="12" y2="0"/><line x1="18" y1="8" x2="18" y2="0"/></g>`],
  sink: [76, 62, `<g transform="translate(-22 -5)"><g ${KIC_S}><path d="M22 30 H98"/><path d="M28 30 V58 Q28 66 36 66 H84 Q92 66 92 58 V30"/><path d="M60 30 V12 Q60 6 68 6 H74 V16"/><circle cx="60" cy="60" r="3"/></g></g>`],
  hob: [84, 40, `<g transform="translate(-18 -13)"><g ${KIC_S}><path d="M18 22 H102"/><path d="M34 22 V14 H56 V22"/><path d="M68 22 V16 H88 V22"/></g><g fill="#ea580c"><path d="M40 52 q-6 -10 2 -18 q0 8 6 6 q4 6 -2 12 q-2 -6 -6 0Z"/><path d="M62 52 q-6 -10 2 -18 q0 8 6 6 q4 6 -2 12 q-2 -6 -6 0Z"/><path d="M80 52 q-6 -10 2 -18 q0 8 6 6 q4 6 -2 12 q-2 -6 -6 0Z"/></g></g>`],
  oven: [76, 70, `<g transform="translate(-22 -10)"><g ${KIC_S}><rect x="22" y="10" width="76" height="70" rx="3"/><path d="M22 24 H98"/><circle cx="34" cy="17" r="3"/><circle cx="86" cy="17" r="3"/><path d="M40 30 H80"/><rect x="32" y="38" width="56" height="34" rx="3"/></g><g fill="#ea580c"><path d="M50 68 q-4 -6 1 -11 q0 5 4 4 q3 4 -1 7Z"/><path d="M68 68 q-4 -6 1 -11 q0 5 4 4 q3 4 -1 7Z"/></g></g>`],
  penal: [34, 120, `<g ${KIC_S}><rect x="1" y="1" width="32" height="118" rx="2"/><line x1="17" y1="1" x2="17" y2="119"/><line x1="12" y1="52" x2="12" y2="66"/><line x1="22" y1="52" x2="22" y2="66"/></g>`],
  mw: [92, 50, `<g transform="translate(-14 -20)"><g ${KIC_S}><rect x="14" y="20" width="92" height="50" rx="3"/><rect x="22" y="28" width="58" height="34" rx="2"/><path d="M90 30 v28"/><path d="M32 52 q6 -6 12 0 q6 6 12 0 q6 -6 12 0"/><path d="M32 42 q6 -6 12 0 q6 6 12 0 q6 -6 12 0"/></g></g>`]
};
// işarəni düzbucaqlının (px) içinə yerləşdirir; sığmasa '' qaytarır (onda hərf yazılır)
function kIcon(k, bx, by, bw, bh, max) {
  const I = KICON[k]; if (!I) return ''; const [iw, ih, g] = I, z = Math.min(bw * 0.78 / iw, bh * 0.78 / ih, max || 0.5);
  if (iw * z < 11 || ih * z < 9) return '';
  return `<g transform="translate(${(bx + (bw - iw * z) / 2).toFixed(1)} ${(by + (bh - ih * z) / 2).toFixed(1)}) scale(${z.toFixed(3)})">${g}</g>`;
}
const PT_PILL = { socket: '220' };
// ön görünüş (hər divar): alt sıra, üst sıra, penallar, maneələr
function kitPreviewSVG(pl, plan) {
  const H = plan.H, out = [];
  pl.runs.forEach(r => {
    const L = r.r1 - r.r0, sc = 300 / Math.max(L, 1500), wpx = Math.max(160, L * sc), hpx = H * sc, y = v => hpx - v * sc, x = v => (v - r.r0) * sc;
    let s = `<svg class="kitsvg" viewBox="-4 -16 ${Math.round(wpx + 8)} ${Math.round(hpx + 34)}" width="${Math.round(wpx + 8)}" role="img" aria-label="${PLAN_N(r.wi)} divarı"><rect x="0" y="0" width="${wpx}" height="${hpx}" fill="#fafaf8" stroke="#c8c6bf"/>`;
    plan.objs.filter(q => q.w === r.wi && KIT_OBJ[q.t] && !KIT_PT.includes(q.t)).forEach(q => { const a = Math.max(r.r0, q.x), b = Math.min(r.r1, q.x + q.W); if (b <= a) return; const oh = q.H || H;
      s += `<rect x="${x(a)}" y="${y(q.y + oh)}" width="${(b - a) * sc}" height="${oh * sc}" fill="${q.t === 'window' ? '#dbeafe' : q.t === 'door' ? '#f1f5f9' : 'url(#kh)'}" stroke="#94a3b8"><title>${KIT_OBJ[q.t]}</title></rect>`; });
    // künc modulunun qanadı əvvəlki divarın sonunda
    pl.mods.filter(md => ['corner', 'cornerUp', 'cornerAnt'].includes(md.role) && pl.runs.some((r2, i) => r2.wi === md.wi && i > 0 && pl.runs[i - 1].wi === r.wi)).forEach(md => { const a = r.r1 - md.W2, y0 = md.role === 'corner' ? 0 : md.role === 'cornerUp' ? pl.K.uElev : pl.K.antElev, hh = md.role === 'corner' ? pl.K.wt : md.role === 'cornerUp' ? pl.K.uH : pl.K.antH; s += `<rect x="${x(a)}" y="${y(y0 + hh)}" width="${md.W2 * sc}" height="${hh * sc}" fill="#e7e5e4" stroke="#57534e" stroke-width=".8" stroke-dasharray="3 2"><title>${md.role === 'corner' ? 'Künc modulu' : md.role === 'cornerUp' ? 'Üst künc modulu' : 'Künc antresolu'} (qanad)</title></rect><text x="${x(a) + md.W2 * sc / 2}" y="${y(y0 + hh / 2) + 4}" text-anchor="middle" font-size="10">K</text>`; });
    pl.mods.filter(md => md.wi === r.wi).forEach(md => {
      const tall = md.role === 'fridge' || md.role === 'ovenTall' || md.role === 'mwTall' || md.role === 'penal' || md.krow === 'tall', W = md.W, x0 = md.s, ko = pl.o, uTop = pl.K.uElev + pl.K.uH, hoodY = ko.hood.type === 'built' && ko.hood.align === 'line' ? pl.K.uElev : Math.min(uTop - 150, ko.wt + ko.hood.clr), F = ko.fridge;
      let y0 = md.row === 'ant' ? pl.K.antElev : md.row === 'up' ? (md.role === 'hood' || md.role === 'hoodFree' ? hoodY : pl.K.uElev) : 0, h = md.row === 'ant' ? pl.K.antH : md.row === 'up' ? (md.role === 'hood' || md.role === 'hoodFree' ? uTop - hoodY : pl.K.uH) : tall ? pl.K.tallH : pl.K.wt;
      if (md.role === 'fridge') { const top = F.to === 'ceil' ? pl.K.ceilH : pl.K.tallH; if (F.type === 'free' && F.box === 'open') h = F.H; else if (F.type === 'free' && F.box === 'top') { s += `<rect x="${x(x0 + F.gL)}" y="${y(F.H)}" width="${F.W * sc}" height="${F.H * sc}" fill="#d1fae5" stroke="#57534e" stroke-width=".8" stroke-dasharray="3 2"><title>Soyuducu ${fmt(F.W)}×${fmt(F.H)}</title></rect>`; y0 = F.H + F.gT; h = top - y0; } else h = top; }
      const col = { sink: '#bfdbfe', dw: '#e0e7ff', hob: '#fecaca', fridge: '#d1fae5', ovenTall: '#fde68a', mwTall: '#fde68a', penal: '#ede9fe', mwUpper: '#fef3c7', corner: '#e7e5e4', cornerUp: '#e7e5e4', cornerAnt: '#e7e5e4', hood: '#fee2e2', hoodFree: 'none', drawers: '#f5f5f4', narrow: '#f5f5f4', ant: '#f1f5f9', wm: '#cffafe' }[md.role] || '#ffffff';
      s += `<rect x="${x(x0)}" y="${y(y0 + h)}" width="${W * sc}" height="${h * sc}" fill="${col}" stroke="${md.kept ? '#1c1917' : '#57534e'}" stroke-width="${md.kept ? 2 : 0.8}"${md.role === 'hoodFree' ? ' stroke-dasharray="4 3"' : ''}><title>${esc(md.name)} · ${fmt(md.W)} mm</title></rect>`;
      const lab = { sink: 'M', dw: 'Q', wm: 'PY', hob: 'P', fridge: 'S', ovenTall: 'D', mwTall: 'MD', mwUpper: 'MD', corner: 'K', cornerUp: 'K', cornerAnt: 'K', hood: 'A', hoodFree: ko.hood.type === 'none' ? '' : 'A' }[md.role] || '';
      if (md.role === 'fridge' && F.type !== 'none' && !(F.type === 'free' && F.box === 'top')) { const pt = F.type === 'built' || F.box === 'side' ? (pl.K.tB || 18) : 0, fx = x0 + pt + F.gL, fw = Math.min(F.W, W - 2 * pt), fh = Math.min(F.H, h - F.gT);   // soyuducunun özü (xalis ölçü), ətrafında boşluqlar
        s += `<rect x="${x(fx)}" y="${y(fh)}" width="${fw * sc}" height="${fh * sc}" fill="none" stroke="#0f766e" stroke-width=".8" stroke-dasharray="3 2"><title>Soyuducu ${fmt(F.W)} × ${fmt(F.H)} — yanlardan ${fmt(F.gL)} / ${fmt(F.gR)}, üstdən ${fmt(F.gT)} mm boşluq</title></rect>`;
        if (W * sc > 26) s += `<text x="${x(x0) + W * sc / 2}" y="${y(Math.min(F.H, h) * 0.07) + 3}" text-anchor="middle" font-size="8" fill="#0f766e">${fmt(F.W)}</text>`; }
      { const bx = x(x0), by = y(y0 + h), bw = W * sc, bh = h * sc; let ic = '';
        if (md.role === 'fridge' && F.type !== 'none') { const fb = F.type === 'free' && F.box === 'top'; ic = fb ? kIcon('fridge', x(x0 + F.gL), y(F.H), F.W * sc, F.H * sc, 9) : kIcon('fridge', bx, y(Math.min(F.H, h)), bw, Math.min(F.H, h) * sc * 0.84, 9); }
        else if (md.role === 'wm') ic = kIcon('wm', bx, by, bw, bh, 1);
        else if (md.role === 'hood' || (md.role === 'hoodFree' && ko.hood.type !== 'none')) ic = kIcon('hood', bx, by, bw, bh, 1);
        else if (md.role === 'sink') ic = kIcon('sink', bx, by, bw, bh, 0.5);
        else if (md.role === 'hob') ic = kIcon('hob', bx, by, bw, bh, 0.5);
        else if (md.role === 'ovenTall') ic = kIcon('oven', bx, by + bh * 0.3, bw, bh * 0.4, 0.5);
        else if (md.role === 'mwTall') { const a = kIcon('mw', bx, by + bh * 0.12, bw, bh * 0.26, 0.45), b = kIcon('oven', bx, by + bh * 0.42, bw, bh * 0.3, 0.45); ic = a && b ? a + b : ''; }
        else if (md.role === 'mwUpper') ic = kIcon('mw', bx, by, bw, bh, 0.45);
        else if (md.role === 'penal') ic = kIcon('penal', bx, by, bw, bh, 9);
        if (ic) s += `<g class="kic" data-r="${md.role}">${ic}</g>`;
        else if (W * sc > 14 && lab && !(md.role === 'fridge' && F.type === 'free' && F.box === 'top')) s += `<text x="${bx + bw / 2}" y="${y(y0 + h / 2) + 4}" text-anchor="middle" font-size="10" fill="#1c1917">${lab}</text>`; }
      if (md.row !== 'up' && md.row !== 'ant' && W * sc > 22) s += `<text x="${x(x0) + W * sc / 2}" y="${hpx + 12}" text-anchor="middle" font-size="8" fill="#57534e">${fmt(md.W)}</text>`;
    });
    // su, kanalizasiya, qaz, ventilyasiya, rozetka — modulların arxasında qalır: şaquli qırıq xətt ilə üstdən göstərilir
    const lanes = [];   // düymələr üst-üstə düşməsin: hər biri boş ilk cərgəyə
    plan.objs.filter(q => q.w === r.wi && KIT_PT.includes(q.t)).sort((a, b) => a.x - b.x).forEach(q => { const cx = q.x + q.W / 2; if (cx < r.r0 - 1 || cx > r.r1 + 1) return; const P0 = PT_STY[q.t]; let li = lanes.findIndex(v => x(cx) - v >= 24); if (li < 0) { li = lanes.length < 4 ? lanes.length : 0; } lanes[li] = x(cx); const ly0 = 10 + li * 13;
      s += `<line x1="${x(cx)}" y1="0" x2="${x(cx)}" y2="${hpx}" stroke="${P0.c}" stroke-width="1.2" stroke-dasharray="4 3"><title>${KIT_OBJ[q.t]} — soldan ${fmt(Math.round(cx))} mm, yerdən ${fmt(q.y)} mm</title></line><circle cx="${x(cx)}" cy="${y(q.y)}" r="3.2" fill="${P0.c}"/><g class="kpill"><rect x="${x(cx) - 11}" y="${ly0 - 8}" width="22" height="11" rx="5.5" fill="${P0.c}"/><text x="${x(cx)}" y="${ly0}" text-anchor="middle" font-size="8" font-weight="700" fill="#fff">${q.num ? q.num : PT_PILL[q.t] || P0.l}</text></g>`; });
    s += `<text x="0" y="-5" font-size="11" font-weight="700" fill="#1c1917">${PLAN_N(r.wi)} divarı · ${fmt(Math.round(L))} mm</text></svg>`;
    out.push(s);
  });
  return `<svg width="0" height="0" style="position:absolute"><defs><pattern id="kh" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#e7e5e4"/><line x1="0" y1="0" x2="0" y2="6" stroke="#a8a29e" stroke-width="2"/></pattern></defs></svg><div class="kitprev">${out.join('')}</div>
    <div class="info kitleg">${['fridge', 'sink', 'hob', 'hood', 'oven', 'mw', 'wm', 'penal'].map((k, i) => `<span class="kleg"><svg viewBox="0 0 ${KICON[k][0]} ${KICON[k][1]}" width="${Math.round(KICON[k][0] * 18 / Math.max(KICON[k][0], KICON[k][1]))}" height="${Math.round(KICON[k][1] * 18 / Math.max(KICON[k][0], KICON[k][1]))}" aria-hidden="true">${KICON[k][2]}</svg> ${['soyuducu', 'moyka', 'plitə', 'aspirator', 'duxovka', 'mikrodalğalı', 'paltaryuyan', 'penal'][i]}</span>`).join(' ')} · Q — qabyuyan · K — künc · qırıq çərçivəli aspirator — modulsuz · ştrix — kolon / riger / boru (modul kəsilir) · qırıq şaquli xətt — su, kanalizasiya, qaz, ventilyasiya, rozetka (220) arxada</div>`;
}
const PLAN_N = i => 'ABCDEFGHIJKLMNOP'[i] || '?';
function renderKit() {
  const el = $('#kitBody'); if (!el) return;
  const k = kitState(), o = k.o, hasPl = kitHasPlan(), plan = kitPlanObj(), m = o.walls.length;
  const seg = (path, cur, items) => `<div class="seg" role="group">${items.map(([v, l]) => `<button type="button" data-kit="${path}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  const num = (path, v, lab, min, max) => `<label class="fld"><span>${lab}</span><div class="inpmm" data-u="mm"><input class="inp" inputmode="numeric" data-kit="${path}" data-min="${min}" data-max="${max}" value="${fin(v)}"></div></label>`;
  const nW = plan.walls.length;
  let pl; try { pl = E.kitchenPlan(kitProject(), S, o); } catch (e) { pl = { ok: false, msg: String(e.message || e) }; }
  const objs = kitObjList(), kw = new Set(o.walls);
  const ptOf = key => { if (!['sink', 'hob'].includes(key)) return null; const order = key === 'sink' ? [['drain'], ['water']] : [['vent']].concat(o.hob.gas ? [] : [['socket']], [['gasp']]); for (const ts of order) { const q = objs.find(z => ts.includes(z.t) && kw.has(z.w)); if (q) return q; } return null; };
  const kp = key => key === 'dwPin' || key === 'wmPin' ? 'o.' + key : 'o.' + key + '.pin';
  const kOpen = key => { const st = ui.kitOpen || (ui.kitOpen = { room: 1, app: 1 }); return !!st[key]; };
  const SH = { line: 'Düz', L: 'L-forma', U: 'U-forma' }, wl = o.walls.map(wi => PLAN_N(wi) + ' ' + fmt(plan.walls[wi] ? plan.walls[wi].L : 0)).join(', ');
  const sumRoom = SH[o.shape] + ' · ' + wl + ' mm' + (o.island.on ? ' · ada' : '');
  const sumApp = [o.fridge.type === 'none' ? '' : 'soyuducu ' + fmt(o.fridge.W), o.hob.gas ? 'qaz plitə' : 'elektrik plitə', o.dw ? 'qabyuyan ' + o.dw : '', o.wm.type !== 'none' ? 'paltaryuyan' : '', o.oven.place === 'tall' ? 'duxovka penalda' : o.oven.place === 'hob' ? 'duxovka plitə altında' : '', o.mw.place !== 'none' ? 'mikrodalğalı' : '', o.penal.n ? o.penal.n + ' penal' : ''].filter(Boolean).join(' · ');
  const nPt = objs.filter(q => KIT_PT.includes(q.t)).length, nOb = objs.filter(q => KIT_OBJ[q.t] && !KIT_PT.includes(q.t)).length, nPin = ['sink', 'hob', 'fridge', 'oven', 'mw'].filter(x => o[x] && o[x].pin && o[x].pin.on).length + (o.dwPin && o.dwPin.on ? 1 : 0) + (o.wmPin && o.wmPin.on ? 1 : 0);
  const sumPts = (nPt ? nPt + ' çıxış' : 'çıxış yazılmayıb') + (nOb ? ' · ' + nOb + ' maneə' : '') + (nPin ? ' · ' + nPin + ' sabit' : '');
  const sumSize = 'səth ' + fmt(o.wt) + (o.upper.on ? ' · üst ' + fmt(o.upper.H) : ' · üst modul yox') + (o.ant.on ? ' · antresol' : '');
  const sumAcc = E.HW_BRANDS[o.acc.brand || S.hwBrand || 'std'].name.replace(/ \(.*\)/, '') + ' · ' + (['soft', 'bin', 'dryer', 'cutlery', 'rail', 'led', 'tray', 'grill'].filter(k => o.acc[k]).length + (o.acc.lift === 'HK' ? 1 : 0)) + ' seçim';
  const sumLight = [o.acc.led && o.upper.on ? 'altda' : '', o.light.inside && o.upper.on ? 'içində' : '', o.light.top && o.upper.on ? 'üstdə' : '', o.light.plinth ? 'sokolda' : ''].filter(Boolean).join(' · ') || 'yoxdur';
  const sumLook = E.WT_TYPES[o.wtType].name.replace(/ \(.*\)| \d+ mm/g, '') + ' · ' + (o.gola.on ? 'gola · ' : '') + [o.extra && o.extra.sokl === false ? '' : 'sokol', o.extra && o.extra.panel === false ? '' : 'panel', o.extra && o.extra.fill === false ? '' : 'planka'].filter(Boolean).join(' · ');
  el.innerHTML = `
  <p class="info" style="margin:0">Addım-addım doldurun — modullar standart qaydalarla özü düzülür. Nəticə və «Mətbəxi qur» ən aşağıdadır.</p>
  <details class="box kstep" data-ks="room"${kOpen('room') ? ' open' : ''}><summary><span class="kno">1</span><span class="kst">Otaq və forma</span><span class="tag">${esc(sumRoom)}</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="kbody">
  <div class="fld"><span>Forma</span>${seg('o.shape', o.shape, [['line', 'Düz'], ['L', 'L-forma'], ['U', 'U-forma']])}</div>
  ${o.shape !== 'line' ? `<div class="fld"><span>Alt künc modulu</span>${seg('o.cornerT', o.cornerT, [['L', 'L-forma (qapılı)'], ['diag', 'Diaqonal']])}</div>
  <div class="line"><span>Moyka küncdə<br><span class="info">alt künc modulu künc moyka modulu olur (su çıxışına ən yaxın künc)</span></span><button type="button" class="sw" role="switch" aria-checked="${o.sinkCorner}" data-kit="o.sinkCorner" data-v="${!o.sinkCorner}" aria-label="Moyka küncdə"></button></div>
  <div class="fld"><span>Üst künc</span>${seg('o.cornerUp', o.cornerUp, [['L', 'L-forma modul'], ['diag', 'Diaqonal modul'], ['blind', 'Boş (kor künc)']])}<span class="info">Künc modulu olmasa, küncdə üst modulların qapıları bir-birinə dəyə bilər.</span></div>` : ''}
  <div class="line"><span>Ada / bar stolu</span><button type="button" class="sw" role="switch" aria-checked="${o.island.on}" data-kit="o.island.on" data-v="${!o.island.on}" aria-label="Ada"></button></div>
  ${o.island.on ? `<div class="grid3">${num('o.island.L', o.island.L, 'Ada uzunluğu', 600, 4000)}${num('o.island.D', o.island.D, 'Ada səthinin eni', 500, 1200)}${num('o.island.aisle', o.island.aisle, 'Keçid', 800, 2000)}</div>` : ''}
  ${hasPl ? `<div class="fld"><span>Mətbəx ${m > 1 ? 'divarları (künc aralarında)' : 'divarı'}</span><div class="seg" role="group" style="flex-wrap:wrap">${plan.walls.map((w, i) => `<button type="button" data-kit="o.walls.0" data-v="${i}" aria-pressed="${o.walls[0] === i}">${PLAN_N(i)}${m > 1 ? '→' + Array.from({ length: m - 1 }, (_, j) => PLAN_N((i + j + 1) % nW)).join('→') : ''} · ${fmt(w.L)}</button>`).join('')}</div></div>`
    : `<p class="info" style="margin:0">Otaq planı yoxdur — divar ölçülərini yazın, plan özü yaranacaq.${m > 1 ? ' Künc A divarının sonundadır.' : ''}</p><div class="grid3">${num('room.A', k.room.A, 'A divarı', 1000, 30000)}${num('room.B', k.room.B, 'B divarı', 1000, 30000)}${num('room.H', k.room.H, 'Tavan', 2000, 6000)}</div>`}
  <div class="grid3">${o.walls.map((wi, i) => num('o.runs.' + i, o.runs[i] || 0, PLAN_N(wi) + ' boyu mətbəx' + (o.runs[i] ? '' : ' (0 — bütün divar)'), 0, 30000)).join('')}</div>
  </div></details>
  <details class="box kstep" data-ks="app"${kOpen('app') ? ' open' : ''}><summary><span class="kno">2</span><span class="kst">Cihazlar</span><span class="tag">${esc(sumApp)}</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="kbody">
  <h4 class="kitsub">Soyuducu</h4>
  <div class="fld">${seg('o.fridge.type', o.fridge.type, [['built', 'Quraşdırılan (penalda)'], ['free', 'Sərbəst (yerdən oturur)'], ['none', 'Yoxdur']])}</div>
  ${o.fridge.type !== 'none' ? `
  <div class="grid3">${num('o.fridge.W', o.fridge.W, 'Soyuducunun eni', 400, 1200)}${num('o.fridge.H', o.fridge.H, 'Hündürlüyü', 800, 2400)}${num('o.fridge.D', o.fridge.D, 'Dərinliyi', 400, 900)}</div>
  <div class="grid3">${num('o.fridge.gL', o.fridge.gL, 'Soldan boşluq', 0, 300)}${num('o.fridge.gR', o.fridge.gR, 'Sağdan boşluq', 0, 300)}${num('o.fridge.gT', o.fridge.gT, 'Üstdən boşluq', 0, 600)}</div>
  <p class="info" style="margin:0">Yazılan ölçü soyuducunun özünün (xalis) ölçüsüdür; modul ona görə hesablanır: en ${fmt(o.fridge.W)} + ${fmt(o.fridge.gL)} + ${fmt(o.fridge.gR)} mm boşluq${o.fridge.type === 'built' || o.fridge.box === 'side' ? ' + yan panellər 2 × ' + fmt(kitTB()) : ''} = <b>${fmt(fridgeOut(o.fridge))} mm</b> (variantlarda soyuducu yeri bu enlə görünür), üstdən ${fmt(o.fridge.gT)} mm. ${o.fridge.type === 'built' ? 'Penalın nişi: ' + fmt(o.fridge.W + o.fridge.gL + o.fridge.gR) + ' × ' + fmt(o.fridge.H + o.fridge.gT) + ' mm (soyuducunun təlimatındakı niş ölçüsü ilə yoxlayın). Soyuducunun qapısına fasad bərkidilir.' : 'Sərbəst soyuducu üçün təlimatda yandan 20–50, üstdən 50–100 mm boşluq tövsiyə olunur (havalandırma, qapının açılması).'}</p>
  ${o.fridge.type === 'free' ? `<div class="fld"><span>Kənarları</span>${seg('o.fridge.box', o.fridge.box, [['open', 'Açıq qalsın'], ['top', 'Yalnız üst qutu'], ['side', 'Yan panel + üst qutu']])}</div>` : ''}
  ${o.fridge.type === 'built' || o.fridge.box !== 'open' ? `<div class="fld"><span>${o.fridge.type === 'built' ? 'Penal' : 'Üst qutu'} hara qədər</span>${seg('o.fridge.to', o.fridge.to, [['line', 'Üst modulların xəttinə'], ['ceil', 'Tavana qədər']])}</div>` : ''}
  ${o.fridge.type === 'built' ? `<div class="fld"><span>Soyuducu fasadı</span>${seg('o.fridge.doors', o.fridge.doors, [[1, '1 qapı'], [2, '2 qapı (dondurucu ayrı)']])}</div>` : ''}
  <div class="fld"><span>Harada</span>${seg('o.fridge.side', o.fridge.side, [['start', 'Xəttin başında'], ['end', 'Xəttin sonunda']])}</div>` : ''}
  <h4 class="kitsub">Moyka, plitə, qabyuyan, paltaryuyan</h4>
  <div class="grid3">${num('o.sink.W', o.sink.W, 'Moykanın eni', 300, 1200)}${num('o.hob.W', o.hob.W, 'Plitənin eni', 300, 1200)}</div>
  <p class="info" style="margin:0">Altındakı modul: moyka — ${fmt(kitStdU(Math.max(450, o.sink.W)))} mm, plitə — ${fmt(o.oven.place === 'hob' ? Math.max(600, kitStdU(Math.max(o.hob.W, o.oven.W + 5))) : kitStdU(Math.max(450, o.hob.W)))} mm</p>
  <div class="fld"><span>Plitə növü</span>${seg('o.hob.gas', o.hob.gas, [[true, 'Qaz'], [false, 'Elektrik / induksiya']])}</div>
  <div class="fld"><span>Qabyuyan</span>${seg('o.dw', o.dw, [[0, 'Yoxdur'], [450, '450'], [600, '600']])}</div>
  <div class="fld"><span>Paltaryuyan</span>${seg('o.wm.type', o.wm.type, [['none', 'Yoxdur'], ['built', 'Quraşdırılan (fasadlı)'], ['free', 'Sərbəst (səthin altında)']])}</div>
  ${o.wm.type !== 'none' ? `<div class="grid3"><div class="fld"><span>Eni</span>${seg('o.wm.W', o.wm.W, [[600, '600'], [450, '450 (dar)']])}</div>${num('o.wm.H', o.wm.H, 'Hündürlüyü', 600, 950)}</div>` : ''}
  <p class="info" style="margin:0">Qabyuyan və paltaryuyan su / kanalizasiya xəttinə yaxın — moykanın yanında qoyulur, paltaryuyan plitənin yanına qoyulmur.</p>
  <h4 class="kitsub">Duxovka və mikrodalğalı</h4>
  <div class="fld"><span>Duxovka</span>${seg('o.oven.place', o.oven.place, [['hob', 'Plitənin altında'], ['tall', 'Penalda'], ['none', 'Yoxdur']])}</div>
  ${o.oven.place !== 'none' ? `<div class="grid3">${num('o.oven.W', o.oven.W, 'Duxovkanın eni', 450, 900)}${num('o.oven.H', o.oven.H, 'Hündürlüyü', 350, 900)}${num('o.oven.D', o.oven.D, 'Dərinliyi', 300, 650)}</div>` : ''}
  <div class="fld"><span>Mikrodalğalı</span>${seg('o.mw.place', o.mw.place, [['none', 'Yoxdur'], ['upper', 'Üst modulda'], ['tall', 'Penalda']])}</div>
  ${o.mw.place !== 'none' ? `<div class="grid3">${num('o.mw.W', o.mw.W, 'Mikrodalğalının eni', 400, 900)}${num('o.mw.H', o.mw.H, 'Hündürlüyü', 250, 600)}${num('o.mw.D', o.mw.D, 'Dərinliyi', 250, 600)}</div>` : ''}
  ${o.oven.place === 'tall' || o.mw.place === 'tall' ? `<div class="grid3">${o.oven.place === 'tall' ? num('o.oven.y', o.oven.y, 'Penalda duxovkanın altı, yerdən (0 — standart ' + E.KIT_OVEN_Y + ')', 0, 1400) : ''}${o.mw.place === 'tall' && (o.oven.place !== 'tall' || !o.mw.stack) ? num('o.mw.y', o.mw.y, 'Penalda mikrodalğalının altı, yerdən (0 — standart ' + (o.oven.place === 'tall' ? E.KIT_MW_UP : E.KIT_MW_Y) + ')', 0, 1900) : ''}</div>
  ${o.oven.place === 'tall' && o.mw.place === 'tall' ? `<div class="fld"><span>Mikrodalğalı penalda harada</span>${seg('o.mw.stack', o.mw.stack, [[1, 'Duxovkanın düz üstündə (standart)'], [0, 'Yuxarıda — arada qapılı rəf']])}</div>` : ''}
  <p class="info" style="margin:0">Standart: duxovka döşəmədən ${E.KIT_OVEN_Y} mm${o.mw.place === 'tall' ? (o.oven.place === 'tall' ? (o.mw.stack ? ', mikrodalğalı onun düz üstündə — arada siyirmə və qapı olmur, duxovka ilə birlikdə qalxıb-enir' : ', mikrodalğalı yuxarıda (standart ' + E.KIT_MW_UP + ' mm), arada qapılı rəf') : ', mikrodalğalı ' + E.KIT_MW_Y + ' mm') : ''}. Müştəri istəsə — rəqəmi yazın. Sonradan penalın özündə də dəyişir.</p>` : ''}
  <h4 class="kitsub">Aspirator</h4>
  <div class="fld"><span>Forması</span>${seg('o.hood.type', o.hood.type, [['built', 'Daxili (şkafda, teleskopik)'], ['chimney', 'Divar (günbəz / T)'], ['incline', 'Maili'], ['none', 'Yoxdur']])}</div>
  ${o.hood.type !== 'none' ? `<div class="fld"><span>Eni</span>${seg('o.hood.W', o.hood.W, [[500, '500'], [600, '600'], [900, '900']])}</div>
  <div class="grid3">${num('o.hood.clr', o.hood.clr, 'Plitədən hündürlük', 400, 1000)}</div>
  ${o.hood.type === 'built' ? `<div class="fld"><span>Aspirator modulunun altı</span>${seg('o.hood.align', o.hood.align, [['clr', 'Plitədən hündürlüyə görə'], ['line', 'Üst modullarla bir xətdə']])}</div>` : ''}
  <p class="info" style="margin:0">Tövsiyə: qazda 650–750, elektrik / induksiyada 550–650 mm. ${o.hood.type === 'built' ? 'Aspirator modulu bu hündürlükdən üst modulların xəttinə qədər, altı aspirator üçün kəsilir.' : 'Plitənin üstündə modul qoyulmur — aspiratorun yeri boş saxlanılır.'}</p>` : ''}
  <h4 class="kitsub">Əlavə penal</h4>
  <div class="fld"><span>Sayı</span>${seg('o.penal.n', o.penal.n, [[0, 'Yoxdur'], [1, '1'], [2, '2'], [3, '3']])}</div>
  ${o.penal.n ? `<div class="fld"><span>Eni</span>${seg('o.penal.W', o.penal.W, [[400, '400'], [450, '450'], [500, '500'], [600, '600']])}</div>${num('o.penal.W', o.penal.W, 'Başqa en', 300, 1000)}
  <div class="fld"><span>Yeri</span>${seg('o.penal.at', o.penal.at, [['next', 'Soyuducu / duxovka penalının yanında'], ['other', 'Xəttin o biri başında']])}</div>
  <p class="info" style="margin:0">Rəfli saxlama penalı (en 450-dən çoxdursa — iki qapı), hündürlüyü digər penallarla bir xətdə; antresol açıqdırsa üstündə antresol olur.</p>` : ''}
  </div></details>
  <details class="box kstep" data-ks="pts"${kOpen('pts') ? ' open' : ''}><summary><span class="kno">3</span><span class="kst">Çıxışlar və sabit yerlər</span><span class="tag">${esc(sumPts)}</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="kbody">
  <h4 class="kitsub">İdeal düzülüş</h4>
  <p class="info" style="margin:0">Yalnız otağın ölçüsü və seçdiyiniz cihazlarla: su, kanalizasiya, qaz, ventilyasiya və rozetkalar nəzərə alınmadan ən yaxşı düzülüş və bu çıxışların əslində harada olmalı olduğu (usta üçün).</p>
  <div class="row"><button type="button" class="btn${ui.kitIdeal ? ' pri' : ''}" data-kact="ideal">💡 ${ui.kitIdeal ? 'İdeal düzülüşü gizlət' : 'İdeal düzülüşü göstər'}</button></div>
  ${ui.kitIdeal ? kitIdealHTML(k, plan) : ''}
  <h4 class="kitsub">Çıxışlar və maneələr (kolon, riger, boru, pəncərə)</h4>
  <p class="info" style="margin:0">${hasPl ? 'Otaq planındakı obyektlər — burada dəyişəndə planda da dəyişir.' : 'Mətbəx yaradılanda plana yazılır.'} «Soldan» — divarın sol küncündən, mm.</p>
  <div class="kitobjs">${objs.map((q, i) => KIT_OBJ[q.t] ? `<div class="kitobj${kw.has(q.w) ? '' : ' off'}"${q.lab ? ` title="${esc(q.lab)}"` : ''}><select class="inp" data-kit="obj.${i}.t">${Object.keys(KIT_OBJ).map(t => `<option value="${t}"${t === q.t ? ' selected' : ''}>${KIT_OBJ[t]}</option>`).join('')}</select>
    <select class="inp" data-kit="obj.${i}.w">${plan.walls.map((w, j) => `<option value="${j}"${j === q.w ? ' selected' : ''}>${PLAN_N(j)} divarı</option>`).join('')}</select>
    ${(() => { const Lw = plan.walls[q.w] ? plan.walls[q.w].L : 3000, pt = KIT_PT.includes(q.t), xl = pt ? q.x + q.W / 2 : q.x, xr = pt ? Lw - q.x - q.W / 2 : Lw - q.x - q.W; return num('obj.' + i + '.xl', Math.round(xl), pt ? 'Soldan (mərkəzi)' : 'Soldan', 0, 30000) + num('obj.' + i + '.xr', Math.round(xr), pt ? 'Sağdan (mərkəzi)' : 'Sağdan', 0, 30000); })()}${KIT_PT.includes(q.t) ? '' : num('obj.' + i + '.W', q.W, 'En', 20, 30000)}${['water', 'vent', 'door'].includes(q.t) ? '' : num('obj.' + i + '.D', q.D, 'Çıxıntı', 0, 3000)}${['beam', 'window', 'water', 'vent', 'gas'].includes(q.t) ? num('obj.' + i + '.y', q.y, q.t === 'beam' ? 'Altı (yerdən)' : 'Yerdən', 0, 6000) : ''}${['beam', 'window', 'gas'].includes(q.t) ? num('obj.' + i + '.H', q.H, 'Hündürlük', 0, 6000) : ''}
    <button type="button" class="iconbtn" data-kact="objDel" data-i="${i}" aria-label="Sil">×</button></div>` : '').join('')}</div>
  <div class="row" style="flex-wrap:wrap">${[['water', '+ Su / kanalizasiya'], ['vent', '+ Ventilyasiya'], ['socket', '+ Rozetka (plitə)'], ['gasp', '+ Qaz çıxışı'], ['column', '+ Kolon'], ['beam', '+ Riger'], ['pipe', '+ Boru'], ['window', '+ Pəncərə']].map(([t, l]) => `<button type="button" class="btn ghost" data-kact="objAdd" data-v="${t}">${l}</button>`).join('')}</div>
  <h4 class="kitsub">Sabit yerlər</h4>
  <p class="info" style="margin:0">Moyka, plitə və ya soyuducu mütləq müəyyən yerdə olmalıdırsa (su, kanalizasiya, qaz, aspirator çıxışı), yerini yazın — modullar ona görə düzülür. Ölçü mətbəx xəttinin sol və ya sağ ucundan götürülür (düz mətbəxdə — divarın küncündən). Burada yer yazılmayıbsa: moyka su / kanalizasiya çıxışının, plitə qaz çıxışının (yoxdursa ventilyasiyanın) üstünə qoyulur — ən yaxşısı modulun ortası, alınmasa çıxış modulun kənarından ən azı ${fmt(E.kitRules(S).edge)} mm içəridə qalır (Ayarlar → Mətbəx qaydaları). Quranda bu modullar sabitlənir.</p>
  ${[['sink', 'Moyka', o.sink.pin], ['hob', 'Plitə', o.hob.pin]].concat(o.fridge.type !== 'none' ? [['fridge', 'Soyuducu', o.fridge.pin]] : [], o.oven.place === 'tall' ? [['oven', o.mw.place === 'tall' ? 'Duxovka + mikrodalğalı penalı' : 'Duxovka penalı', o.oven.pin]] : [], o.mw.place === 'tall' && o.oven.place !== 'tall' ? [['mw', 'Mikrodalğalı penalı', o.mw.pin]] : [], o.mw.place === 'upper' ? [['mw', 'Mikrodalğalı (üst modul)', o.mw.pin]] : [], o.dw ? [['dwPin', 'Qabyuyan', o.dwPin]] : [], o.wm.type !== 'none' ? [['wmPin', 'Paltaryuyan', o.wmPin]] : []).map(([key, lab, q]) => { const pt = ptOf(key), usePt = !!pt && q.src !== 'man';   // moyka / plitə: yuxarıda yazılan çıxışın ölçüsü götürülür
    return `<div class="kpin"><div class="line"><span><b>${lab}</b>${q.on ? (usePt ? ` — ${KIT_OBJ[pt.t].toLowerCase()} çıxışının üstündə (soldan ${fmt(Math.round(pt.x + pt.W / 2))} mm)` : ` — ${q.ref === 'L' ? 'soldan' : 'sağdan'} ${fmt(q.v)} mm, ${q.to === 'c' ? 'mərkəzinə' : 'yaxın kənarına'} qədər`) : pt ? ' — sabit deyil (çıxışa yaxın qoyulur)' : ' — özü seçilir'}</span><button type="button" class="sw" role="switch" aria-checked="${q.on}" data-kit="${kp(key)}.on" data-v="${!q.on}" aria-label="${lab} sabit yer"></button></div>
    ${q.on ? pinRes(key, pl) : ''}
    ${q.on && usePt ? `<div class="row"><button type="button" class="btn ghost" data-kit="${kp(key)}.src" data-v="man">Başqa ölçü yaz (çıxışdan fərqli yer)</button></div>` : ''}
    ${q.on && !usePt && pt ? `<div class="row"><button type="button" class="btn ghost" data-kit="${kp(key)}.src" data-v="pt">Çıxışın ölçüsünü götür (soldan ${fmt(Math.round(pt.x + pt.W / 2))} mm)</button></div>` : ''}
    ${q.on && !usePt && !pt && ['sink', 'hob'].includes(key) ? `<p class="info" style="margin:0">Yuxarıda ${key === 'sink' ? 'su / kanalizasiya' : 'ventilyasiya, rozetka və ya qaz'} çıxışı yazsanız, ölçü oradan götürüləcək — burada yazmaq lazım olmayacaq.</p>` : ''}
    ${q.on && !usePt ? `<div class="grid3">${num(kp(key) + '.v', q.v, 'Məsafə', 0, 30000)}<div class="fld"><span>Haradan</span>${seg(kp(key) + '.ref', q.ref, [['L', 'Soldan'], ['R', 'Sağdan']])}</div><div class="fld"><span>Nəyə qədər</span>${seg(kp(key) + '.to', q.to, [['c', 'Mərkəzinə'], ['e', 'Kənarına']])}</div></div>` : ''}</div>`; }).join('')}
  </div></details>
  <details class="box kstep" data-ks="size"${kOpen('size') ? ' open' : ''}><summary><span class="kno">4</span><span class="kst">Hündürlük və antresol</span><span class="tag">${esc(sumSize)}</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="kbody">
  <div class="grid3">${num('o.wt', o.wt, 'İş səthi (yerdən)', 760, 960)}${num('o.baseD', o.baseD, 'Alt modul dərinliyi', 450, 650)}${num('o.upper.gap', o.upper.gap, 'Səthdən üst modula', 400, 800)}</div>
  <div class="line"><span>Üst modullar</span><button type="button" class="sw" role="switch" aria-checked="${o.upper.on}" data-kit="o.upper.on" data-v="${!o.upper.on}" aria-label="Üst modullar"></button></div>
  <div class="line"><span>Antresol<br><span class="info">üst modulların və penalların üstündə, tavana doğru</span></span><button type="button" class="sw" role="switch" aria-checked="${o.ant.on}" data-kit="o.ant.on" data-v="${!o.ant.on}" aria-label="Antresol"></button></div>
  ${o.ant.on ? (() => { const top = o.upper.on ? o.wt + o.upper.gap + o.upper.H : 2170, room = Math.min(3000, plan.H - 20) - top, hh = o.ant.H > 0 ? Math.min(o.ant.H, room) : room;
    return `<div class="fld"><span>Antresolun hündürlüyü</span>${seg('o.ant.H', o.ant.H, [[300, '300'], [350, '350'], [400, '400'], [0, 'Tavana qədər']])}</div>
    <div class="grid3">${num('o.ant.H', o.ant.H || Math.max(0, room), 'Hündürlük (əl ilə)', 150, 900)}</div>
    <p class="info" style="margin:0">${room < 150 ? 'Üst modullardan tavana cəmi ' + fmt(Math.max(0, room)) + ' mm qalır — antresol sığmır.' : 'Antresol: ' + fmt(hh) + ' mm hündürlük, altı yerdən ' + fmt(top) + ' mm' + (o.ant.H > room ? ' (tavana sığmadığı üçün azaldıldı)' : '') + '.'}</p>
    <div class="fld"><span>Üst modulların üstündəki antresolun dərinliyi</span>${seg('o.ant.depth', o.ant.depth, [['upper', 'Üst modullar kimi (' + fmt(o.upper.D) + ')'], ['tall', 'Penal kimi (' + fmt(o.baseD) + ')']])}<span class="info">Penalın üstündəki antresol həmişə penal dərinliyindədir (' + fmt(o.baseD) + ' mm).</span></div>
    <div class="fld"><span>Antresolun açılışı</span>${seg('o.ant.handle', o.ant.handle, [['same', 'Tutacaqlı (digərləri kimi)'], ['push', 'Bas-aç (tutacaqsız)']])}</div>`; })() : ''}
  ${o.upper.on ? `<div class="fld"><span>Üst modulun hündürlüyü</span>${seg('o.upper.H', o.upper.H, [[720, '720'], [920, '920'], [Math.max(300, Math.min(1000, plan.H - o.wt - o.upper.gap - 20)), 'Tavana qədər']])}</div>` : ''}
  </div></details>
  <details class="box kstep" data-ks="look"${kOpen('look') ? ' open' : ''}><summary><span class="kno">5</span><span class="kst">Səth, rəng və tutacaq</span><span class="tag">${esc(sumLook)}</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="kbody">
  <h4 class="kitsub">İş səthi (dəzgah üstü)</h4>
  <div class="wtgrid" role="group">${Object.keys(E.WT_TYPES).map(k => { const T = E.WT_TYPES[k], pr = E.wtPrice(S, k); return `<button type="button" class="wtcard" data-kit="o.wtType" data-v="${k}" aria-pressed="${o.wtType === k}"><b>${esc(T.name)}</b><span class="wtp">${fmt(pr)} ₼ / m${T.bill === 'm' ? ' · ölçü ilə' : ' · list'}</span><span class="wtbad">${Object.keys(E.WT_PROPS).map(p => `<i title="${E.WT_PROPS[p]}: ${['', 'zəif', 'orta', 'yüksək'][T.p[p]]}"><em>${{ water: '💧', heat: '🔥', scratch: '✦', stain: '◐' }[p]}</em>${'●'.repeat(T.p[p])}${'○'.repeat(3 - T.p[p])}</i>`).join('')}${T.seam ? '<i title="Tikişsiz birləşmə"><em>⟷</em>tikişsiz</i>' : ''}</span><span class="info">${esc(T.note)}</span></button>`; }).join('')}</div>
  <p class="info" style="margin:0">💧 su · 🔥 isti qab · ✦ cızılma · ◐ ləkə: ●●● yüksək, ●○○ zəif. Səthin qalınlığına görə alt modulların hündürlüyü dəyişir (səth yerdən ${fmt(o.wt)} mm qalır). Qiymətlər təxminidir — Parametrlərdə dəyişin.</p>
  <div class="line"><span>Fartuk paneli<br><span class="info">səth ilə üst modullar arası divar paneli — ölçü, hissələr və rozetka kəsikləri Kəsim bölməsində</span></span><button type="button" class="sw" role="switch" aria-checked="${o.apron.on}" data-kit="o.apron.on" data-v="${!o.apron.on}" aria-label="Fartuk paneli"></button></div>
  <div class="fld"><span>Siyirməli modullarda siyirmə sayı</span>${seg('o.drN', o.drN, [[2, '2'], [3, '3'], [4, '4']])}<span class="info">Bütün siyirməli modullarda (plitə altı da) eyni — fasadların üfüqi xətləri mətbəx boyu bir səviyyədə olur.</span></div>
  ${o.upper.on ? `<div class="fld"><span>Vitrin (alüminium çərçivəli şüşə qapı)</span>${seg('o.vitr.glass', o.vitr.glass, [['none', 'Yoxdur'], ['ends', 'Üst sıranın uclarında'], ['all', 'Bütün üst modullar']])}</div>
  <div class="fld"><span>Açıq rəf</span>${seg('o.vitr.open', o.vitr.open, [['none', 'Yoxdur'], ['ends', 'Üst sıranın sərbəst ucunda']])}<span class="info">Divara və ya penala söykənməyən uc modul (en ≤ 600) qapısız açıq rəf olur.</span></div>` : ''}
  <h4 class="kitsub">Tutacaq</h4>
  <div class="fld">${seg('o.gola.on', o.gola.on, [[false, 'Adi tutacaq'], [true, 'Gola profil (tutacaqsız)']])}</div>
  ${o.gola.on ? `<div class="fld"><span>Profil yeri (fasad üstdən qısalır)</span>${seg('o.gola.G', o.gola.G, [[25, '25'], [30, '30'], [35, '35'], [40, '40']])}</div>
  <div class="fld"><span>Profilin rəngi</span>${seg('o.gola.col', o.gola.col, [['steel', 'Alüminium'], ['black', 'Qara'], ['white', 'Ağ'], ['gold', 'Qızılı']])}</div>
  <div class="fld"><span>Üst modullar necə açılsın?</span>${seg('o.gola.up', o.gola.up, [['drop', '⬇ Qapı aşağı düşür'], ['short', '⬆ Korpus qısa, qapı yerində'], ['gola', '▭ Altında gola profil'], ['push', 'Bas-aç'], ['same', 'Adi tutacaq']])}
    <span class="info">${{ drop: 'Korpus yerində qalır, qapı korpusun altından ' + fmt(o.gola.ud) + ' mm aşağı düşür — barmaq altdan tutur. Qapı ' + fmt(o.gola.ud) + ' mm uzun kəsilir, səthlə aralıq bir az azalır.', short: 'Qapılar yerində (alt xətt eyni), korpus altdan ' + fmt(o.gola.ud) + ' mm qısa və bir o qədər yuxarı asılır — qapı korpusun altından çıxır, barmaq altdan tutur.', gola: 'Üst modulların altında da gola profil: qapı altdan ' + fmt(o.gola.G) + ' mm qısa, profil metrlə hesaba düşür.', push: 'Qapılar tutacaqsız, bas-aç mexanizmi ilə.', same: 'Üst modullarda adi tutacaq.' }[o.gola.up]} Penallar və antresol — ${o.gola.up === 'same' ? 'adi tutacaq' : 'bas-aç'}.</span></div>
  ${o.gola.up === 'drop' || o.gola.up === 'short' ? `<div class="fld"><span>Qapı korpusdan nə qədər aşağı (mm)</span>${seg('o.gola.ud', o.gola.ud, [[15, '15'], [20, '20'], [25, '25'], [30, '30']])}</div>` : ''}
  <p class="info" style="margin:0">Alt modulların qapı və siyirmə fasadları üstdən ${fmt(o.gola.G)} mm qısa olur: səthin altında L-profil, siyirmələr arasında C-profil (metrlə hesaba düşür). Yan panellərdə profil üçün kəsik — sexdə.</p>` : ''}
  <h4 class="kitsub">Rənglər</h4>
  ${(() => { const cl = o.col || {}, dec = (path, cur, list, def) => `${decPick('kitDec', cur || '', path)}<div class="seg wrap" role="group" aria-label="Tez seçim" style="margin-top:6px">${def ? `<button type="button" data-kit="${path}" data-v="" aria-pressed="${!cur}">${def}</button>` : ''}${list.filter(d2 => /^mdf/.test(d2.id)).map(d2 => `<button type="button" data-kit="${path}" data-v="${d2.id}" aria-pressed="${cur === d2.id}">${esc(d2.name)}</button>`).join('')}</div>`;
    const facs = decList().concat(E.MDF_FACADES);
    return catBar() + `<div class="fld"><span>Fasad (alt modullar)</span>${dec('o.col.fac', cl.fac, facs, 'Standart')}</div>`
      + (o.penal && o.penal.n || o.fridge ? `<div class="fld"><span>Penalların fasadı</span>${dec('o.col.facT', cl.facT, facs, 'Alt ilə eyni (standart)')}</div>` : '')
      + (o.upper.on ? `<div class="fld"><span>Üst modulların fasadı</span>${dec('o.col.facU', cl.facU, facs, 'Alt ilə eyni')}</div>` : '')
      + `<div class="fld"><span>Korpus (içi, yanlar)</span>${dec('o.col.body', cl.body, decList(), 'Standart')}</div>`
      + `<div class="fld"><span>İş səthi (stoleşnitsa)</span><div class="decors" role="group">${E.KIT_WT.map(([v, l]) => `<button type="button" class="decor" data-kit="o.col.wt" data-v="${v}" aria-pressed="${(cl.wt || '#d9d4cb') === v}"><i style="background:${v}"></i><span>${l}</span></button>`).join('')}</div></div>`
      + `<div class="fld"><span>Avadanlığın rəngi (soyuducu, duxovka, mikrodalğalı, aspirator)</span>${seg('o.col.app', cl.app || 'inox', Object.keys(E.KAPP_COL).map(k2 => [k2, E.KAPP_COL[k2].name]))}</div>`; })()}
  <h4 class="kitsub">Tac, yan dekor, kürsü, doldurucu</h4>
  <div class="grid3">${num('o.wallGap', o.wallGap, 'Divardan montaj boşluğu', 0, 100)}</div>
  <p class="info" style="margin:0">Divar ölçüsü tam yazılır. Divara söykənən ucda bu qədər yer boş saxlanılır, modullar divara dirənmir; boşluq yan planka ilə bağlanır və planka yerində divara uyğun kəsilir. 0 — boşluqsuz.</p>
  ${(() => { const x = o.extra || {}; return `<div class="line"><span>Sokol — divar boyu bir parça<br><span class="info">ayaqların önündə, künc birləşməsi ilə; kəsimə və hesaba düşür</span></span><button type="button" class="sw" role="switch" aria-checked="${x.sokl !== false}" data-kit="o.extra.sokl" data-v="${x.sokl === false}" aria-label="Sokol"></button></div>`
    + (x.sokl !== false ? `<div class="grid3">${num('o.extra.sb', x.sb == null ? 50 : x.sb, 'Qapılardan içəri', 0, 150)}</div><div class="fld"><span>Sokolun materialı</span>${seg('o.extra.pmat', x.pmat || 'facade', [['facade', 'Fasad kimi'], ['body', 'Korpus kimi']])}</div>` : '')
    + `<div class="fld"><span>Alt modulların üstü<br><span class="info">moyka, plitə və maşın yerləri həmişə plankalı qalır</span></span>${seg('o.extra.btop', x.btop || 'rails', [['rails', '2 planka (standart)'], ['full', 'Bütöv list']])}</div>`
    + `<div class="line"><span>Tac — üst modulların üstündə bir parça<br><span class="info">düz planka, karniz və ya tavana qədər</span></span><button type="button" class="sw" role="switch" aria-checked="${!!x.tac}" data-kit="o.extra.tac" data-v="${!x.tac}" aria-label="Tac"></button></div>`
    + (x.tac ? `<div class="fld"><span>Tacın növü</span>${seg('o.extra.tacType', x.tacType || 'flat', E.KTAC_TYPES)}</div>${(x.tacType || 'flat') !== 'ceil' ? `<div class="grid3">${num('o.extra.tacH', x.tacH || 60, 'Tacın hündürlüyü', 20, 400)}</div>` : ''}` : '')
    + `<div class="line"><span>Üst modulların altında işıq plankası<br><span class="info">LED lenti gizlədir</span></span><button type="button" class="sw" role="switch" aria-checked="${!!x.light}" data-kit="o.extra.light" data-v="${!x.light}" aria-label="İşıq plankası"></button></div>`
    + `<div class="line"><span>Açıq yanlara dekor panel<br><span class="info">sıranın divara söykənməyən ucunda (alt, üst və penal)</span></span><button type="button" class="sw" role="switch" aria-checked="${x.panel !== false}" data-kit="o.extra.panel" data-v="${x.panel === false}" aria-label="Dekor panel"></button></div>`
    + `<div class="line"><span>Kiçik boşluqlara doldurucu planka<br><span class="info">divarla modul arasında qalan boşluq qonşu modulun yan plankası ilə bağlanır</span></span><button type="button" class="sw" role="switch" aria-checked="${x.fill !== false}" data-kit="o.extra.fill" data-v="${x.fill === false}" aria-label="Doldurucu"></button></div>`; })()}
  </div></details>
  <details class="box kstep" data-ks="acc"${kOpen('acc') ? ' open' : ''}><summary><span class="kno">6</span><span class="kst">Furnitura və aksesuarlar</span><span class="tag">${esc(sumAcc)}</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="kbody">
  ${(() => { const A = o.acc, bk = A.brand || S.hwBrand || 'std', sw = (k, lab, sub) => `<div class="line"><span>${lab}${sub ? `<br><span class="info">${sub}</span>` : ''}</span><button type="button" class="sw" role="switch" aria-checked="${!!A[k]}" data-kit="o.acc.${k}" data-v="${!A[k]}" aria-label="${esc(lab)}"></button></div>`;
    const it = k => E.hwItem(S, bk, k), row = k => { const q = it(k); return `<li><span>${esc(q.name)}${q.std ? ' <span class="info">(bu firmada yoxdur — standart)</span>' : ''}</span><b>${fmt(q.price)} ₼ / ${q.u}</b></li>`; };
    return `<div class="fld"><span>Firma</span>${seg('o.acc.brand', A.brand, [['', 'Parametrlərdəki (' + E.HW_BRANDS[S.hwBrand || 'std'].name.replace(/ \(.*\)/, '') + ')']].concat(Object.keys(E.HW_BRANDS).map(b => [b, E.HW_BRANDS[b].name])))}</div>`
      + sw('soft', 'Petlələr damperli', 'qapı yavaş, səssiz bağlanır')
      + `<div class="fld"><span>Üst modulların qapısı</span>${seg('o.acc.lift', A.lift, [['HK', 'Qaldırıcı mexanizm (yuxarı açılır)'], ['none', 'Petlə (yana açılır)']])}<span class="info">Qaldırıcıda üst modulda bir qapı olur (en 1200 mm-ə qədər).</span></div>`
      + sw('tray', 'Moyka altında alüminium poddon', 'su sızanda şkafın dibini qoruyur') + sw('grill', 'Sokolda ventilyasiya barmaqlığı', 'quraşdırılan soyuducu və duxovka qızmasın') + sw('bin', 'Moyka altında zibil qabı') + sw('dryer', 'Moyka üstündə qabquruducu') + sw('cutlery', 'Siyirmədə qaşıq-çəngəl qabı')
      + (o.shape !== 'line' ? sw('corner', 'Künc modulunda mexanizm', 'karusel və ya çəkilən künc') : '')
      + sw('rail', 'Relinq (fartuk boyu)', 'səth uzunluğunun yarısı qədər, ən çox 3 m')
      + `<p class="info" style="margin:0">Seçilən firmanın qiymətləri (təxmini, «Parametrlər → Qiymətlər → Furnitura firması»nda dəyişin) — hesaba bu adlarla düşür:</p><ul class="kprice">${['hingeSoft', 'hinge', 'slide', 'slideUnder', 'liftHK', 'cargo', 'corner', 'bin', 'tray', 'dryer', 'cutlery', 'grill', 'rail', 'led'].filter(k => k !== (A.soft ? 'hinge' : 'hingeSoft')).map(row).join('')}</ul>`; })()}
  </div></details>
  <details class="box kstep" data-ks="light"${kOpen('light') ? ' open' : ''}><summary><span class="kno">7</span><span class="kst">İşıqlandırma</span><span class="tag">${esc(sumLight)}</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="kbody">
  ${(() => { const Lt = o.light, sw2 = (path, on, lab, sub) => `<div class="line"><span>${lab}${sub ? `<br><span class="info">${sub}</span>` : ''}</span><button type="button" class="sw" role="switch" aria-checked="${!!on}" data-kit="${path}" data-v="${!on}" aria-label="${esc(lab)}"></button></div>`;
    return (o.upper.on ? sw2('o.acc.led', o.acc.led, 'Üst modulların altında LED', 'iş səthini işıqlandırır — ən vacib işıq') + sw2('o.light.inside', Lt.inside, 'Üst modulların içində LED', 'qapı açılanda və ya vitrində') + sw2('o.light.top', Lt.top, 'Üst modulların üstündə LED', 'tavana yönəlmiş dekor işıq') : '<p class="info" style="margin:0">Üst modullar yoxdur.</p>')
      + sw2('o.light.plinth', Lt.plinth, 'Sokolda LED', 'döşəməyə yönəlmiş gecə işığı')
      + `<div class="fld"><span>İdarəetmə</span>${seg('o.light.sw', Lt.sw, [['sensor', 'Sensor açar (hər zonaya bir)'], ['wall', 'Divar açarı (elektrik ustası)']])}</div>`
      + `<p class="info" style="margin:0">LED lent 12 V, alüminium profillə. Qida bloku 60 W — hər ~5 m lentə bir; rozetkası üst modulun üstündə olur (İdeal düzülüşdə göstərilir). Hamısı seçilən firmanın qiyməti ilə hesaba düşür.</p>`; })()}
  </div></details>
  <h3 class="kith">Nəticə</h3>
  ${pl.ok ? kitPreviewSVG(pl, plan) + `
    ${pl.tri.sum ? `<div class="kittri">İş üçbucağı: soyuducu–moyka <b>${fmt(pl.tri.fs)}</b> · moyka–plitə <b>${fmt(pl.tri.sh)}</b> · plitə–soyuducu <b>${fmt(pl.tri.hf)}</b> · cəmi <b>${fmt(pl.tri.sum)}</b> mm</div>` : ''}
    <div class="kitsum">${pl.mods.length + pl.island.length} modul: ${pl.mods.filter(q => q.row !== 'up').length} alt${pl.mods.some(q => q.row === 'up') ? ', ' + pl.mods.filter(q => q.row === 'up').length + ' üst' : ''}${pl.island.length ? ', ' + pl.island.length + ' ada' : ''} · iş səthi ${fmt(pl.K.wt)} mm, alt modul ${fmt(pl.K.baseH)} mm</div>
    ${pl.warn.length ? `<div class="warn kitw"><div style="min-width:0;flex:1"><b>Diqqət (${pl.warn.length})</b><div class="info" style="color:var(--mut)">Xəbərdarlığa toxunun — həll təklif olunacaq</div><ul>${pl.warn.map((w, i) => `<li><button type="button" class="kwb" data-kact="kwfix" data-i="${i}">${esc(w)}</button><div class="kfix" id="kfix${i}" hidden></div></li>`).join('')}</ul></div></div>` : '<div class="kitok">✓ Bütün erqonomika qaydaları ödənir</div>'}
    ${pl.info.length ? `<ul class="info kiti">${pl.info.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}` : `<div class="warn">${esc(pl.msg)}</div>`}
  <details class="box kstep" data-ks="vars"${kOpen('vars') ? ' open' : ''}><summary><span class="kno">↺</span><span class="kst">Başqa variantlar</span><span class="tag">fərqli düzülüşlər</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="kbody">
  <p class="info" style="margin:0">Sabit yerlər və çıxışlar dəyişmədən, qalan modulların fərqli düzülüşləri. Birini seçin — aşağıdakı ilkin baxış və «Mətbəxi qur» onunla olacaq.</p>
  <div class="kvars" id="kitVars"><span class="info">Hesablanır…</span></div>
  </div></details>
  <div class="kitbar">
  <div class="line kbsw"><span>Köhnə şkafları əvəz et</span><button type="button" class="sw" role="switch" aria-checked="${o.replace}" data-kit="o.replace" data-v="${!o.replace}" aria-label="Əvəz et"></button></div>
  <div class="row"><button type="button" class="btn pri" data-kact="apply"${pl.ok ? '' : ' disabled'}>🍳 Mətbəxi qur</button></div>
  </div>`;
  clearTimeout(kitVarT); kitVarT = setTimeout(() => renderKitVars(o, plan), 30);
}
let kitVarT = 0;
// variantların kiçik şəkilləri (seçiləndə o.variant)
const kitTB = () => (E.matById(S, (S.def || {}).body || 'ldsp-white') || { t: 18 }).t;
const fridgeOut = F => F.type === 'none' ? 0 : F.W + F.gL + F.gR + (F.type === 'built' || F.box === 'side' ? 2 * kitTB() : 0);
// variant şəklinə iki dəfə basanda — böyüdülmüş görünüş (bir basış: seçim / tətbiq)
let kvLast = null, kvPend = 0;
// ikinci basış eyni yerdədirsə (ilk basışdan sonra siyahı yenidən çəkilə bilər — hədəf element dəyişir) — həmin variant böyüdülür
document.addEventListener('click', e => { const now = Date.now();
  if (kvLast && now - kvLast.t < 400 && Math.hypot(e.clientX - kvLast.x, e.clientY - kvLast.y) < 30) { const b0 = document.querySelector(kvLast.sel) || kvLast.el; kvLast = null;
    if (b0) { e.stopImmediatePropagation(); e.preventDefault(); clearTimeout(kvPend); kvPend = 0; kvZoom(b0); return; } }
  const b = e.target.closest && e.target.closest('.kvar'); if (!b) { kvLast = null; return; }
  const box = b.closest('[id]'), sel = (box ? '#' + box.id + ' ' : '') + (b.dataset.kvar != null ? '.kvar[data-kvar="' + b.dataset.kvar + '"]' : '.kvar[data-v="' + b.dataset.v + '"]');
  kvLast = { sel, el: b, t: now, x: e.clientX, y: e.clientY }; }, true);
function kvZoom(b) {
  const old = $('#kvZoom'); if (old) old.remove();
  const post = b.dataset.kvar != null, name = (b.querySelector('.kvh b') || {}).innerHTML || '', d = document.createElement('div');
  d.id = 'kvZoom'; d.className = 'kvzoom'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  d.innerHTML = `<div class="kvzin"><div class="kvzh"><b>${name}</b><button type="button" class="btn ghost" data-kvz="x" aria-label="Bağla">✕</button></div><div class="kvzb">${(b.querySelector('.kitprev') || {}).innerHTML || ''}</div>${b.querySelector('.kitleg') ? '<div class="info kitleg">' + b.querySelector('.kitleg').innerHTML + '</div>' : ''}${post ? `<button type="button" class="btn pri" data-kvz="ok">Bu variantı tətbiq et</button>` : ''}</div>`;
  d.querySelectorAll('.kvzb svg.kitsvg').forEach(sv => { const w = +sv.getAttribute('width') || 300; sv.setAttribute('width', Math.round(w * 2)); sv.style.maxWidth = 'none'; sv.style.height = 'auto'; });
  const close = () => { d.remove(); document.removeEventListener('keydown', esc1, true); }, esc1 = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); close(); } };
  d.addEventListener('click', e => { const t = e.target.closest('[data-kvz]'); if (e.target === d || (t && t.dataset.kvz === 'x')) close(); else if (t && t.dataset.kvz === 'ok') { close(); kitVarApply(+b.dataset.kvar); } });
  document.addEventListener('keydown', esc1, true); document.body.appendChild(d); const x = d.querySelector('[data-kvz="x"]'); if (x) x.focus();
}
function kitVarsHTML(V, plan, cur, attr) {
  if (!V.length) return '<span class="info">Variant tapılmadı</span>';
  if (V.length === 1) return '<span class="info">Bu şərtlərlə bir variant var — sabit yerlər və çıxışlar düzülüşü tam müəyyən edir.</span>';
  const CN = { ideal: ['İdeal', 'Moyka və plitə tam yazılan yerdədir (sabit yer / su, ventilyasiya xətti)'], alt: ['Alternativ', 'Moyka / plitə ±tolerans içində sürüşüb — çıxış modulun içində qalır'], forced: ['Məcburi', 'Sabit yer və ya çıxış pozulub — dəyişiklik lazımdır'] };
  let last = '';
  return '<span class="info" style="grid-column:1/-1;margin:0">Variantın şəklinə iki dəfə basın — böyük görünür.</span>' + V.map((x, k) => { const w = x.plan.warn.length, pl = x.plan.keepMods && x.plan.keepMods.length ? Object.assign({}, x.plan, { mods: x.plan.mods.concat(x.plan.keepMods) }) : x.plan, c = x.plan.cat || 'ideal', d = x.plan.dev || {};
    const why = c === 'ideal' ? '' : [d.sink ? 'moyka ' + fmt(d.sink) + ' mm' : '', d.hob ? 'plitə ' + fmt(d.hob) + ' mm' : ''].filter(Boolean).join(', ') + (d.sink || d.hob ? (c === 'alt' ? ' sürüşüb' : ' aralı') : '') + (c === 'forced' && x.plan.warn.some(q => /^Alınmadı/.test(q)) ? (d.sink || d.hob ? '; ' : '') + 'sabit yer alınmadı' : '');
    const head = c !== last ? `<div class="kvgrp kv-${c}"><b>${CN[c][0]} variantlar</b><span class="info">${CN[c][1]}</span></div>` : ''; last = c;
    return head + `<button type="button" class="kvar" ${attr}="${x.v}" aria-pressed="${x.v === cur}"><span class="kvh"><b>Variant ${k + 1} <span class="kvtag kv-${c}">${CN[c][0]}</span></b><span class="${w ? 'kvw' : 'kvok'}">${w ? w + ' xəbərdarlıq' : '✓ qaydalar ödənir'}</span></span>${why ? `<span class="info" style="font-size:12px">${esc(why)}</span>` : ''}${kitPreviewSVG(pl, plan)}</button>`; }).join('') + (V.some(x => x.plan.keepMods && x.plan.keepMods.length) ? '<span class="info" style="grid-column:1/-1">Qalın çərçivə — sabitlənmiş modul (yerində qalır).</span>' : '');
}
// sabit yerin nəticəsi: ilkin baxışda harada qoyuldu (moyka / plitə — ideal yer ± tolerans, penallar — dəqiq)
function pinRes(key, pl) {
  if (!pl || !pl.ok) return '';
  const role = { sink: 'sink', hob: 'hob', fridge: 'fridge', oven: 'ovenTall', mw: pl.o.mw.place === 'upper' ? 'mwUpper' : 'mwTall', dwPin: 'dw', wmPin: 'wm' }[key], m = pl.mods.find(q => q.role === role); if (!m) return '';
  const L = (kitPlanObj().walls[m.wi] || {}).L || 0, tol = ['sink', 'hob'].includes(key), e = E.kitRules(S).edge;
  return `<p class="info" style="margin:0">${tol ? 'İdeal yer — mərkəzi çıxışın (və ya yazılan nöqtənin) üstündə; mane olan varsa modul sürüşə bilər, nöqtə onun kənarından ən azı ' + fmt(e) + ' mm içəridə qalır. ' : 'Dəqiq yer. '}İlkin baxışda: <b>soldan ${fmt(m.s)}–${fmt(m.s + m.W)} mm</b>${L ? ' (sağdan ' + fmt(Math.round(L - m.s - m.W)) + '–' + fmt(Math.round(L - m.s)) + ')' : ''}</p>`;
}
// xəbərdarlığa toxunanda: onu aradan qaldıran variant və ya ayar dəyişikliyi təklif olunur
function kitWarnFix(i) {
  const box = $('#kfix' + i); if (!box) return;
  if (!box.hidden) { box.hidden = true; return; }
  const k = kitState(), o = k.o, pl = E.kitchenPlan(kitProject(), S, o); if (!pl.ok || !pl.warn[i]) return;
  const w = pl.warn[i], dg = w.search(/\d/), key = (dg > 8 ? w.slice(0, dg) : w.slice(0, 30)).trim();
  const out = [], btn = (path, v, label) => out.push(`<button type="button" class="btn ghost" data-kit="${path}" data-v="${esc(String(v))}">${esc(label)}</button>`);
  // 1) eyni şərtlərlə bu xəbərdarlığı olmayan variantlar
  let V = []; try { V = E.kitchenVariants(kitProject(), S, o); } catch (e) { V = []; }
  V.filter(x => x.v !== pl.variant && !x.plan.warn.some(q => q.startsWith(key))).sort((a, b) => a.plan.warn.length - b.plan.warn.length).slice(0, 2)
    .forEach(x => btn('o.variant', x.v, 'Variant ' + (V.indexOf(x) + 1) + '-ə keç — bu xəbərdarlıq yoxdur (cəmi ' + x.plan.warn.length + ')'));
  // 2) ayar dəyişiklikləri
  const PIN = { moyka: 'o.sink.pin.on', plitə: 'o.hob.pin.on', soyuducu: 'o.fridge.pin.on', duxovka: 'o.oven.pin.on', mikrodalğalı: 'o.mw.pin.on', qabyuyan: 'o.dwPin.on', paltaryuyan: 'o.wmPin.on' };
  const am = /^Alınmadı: (\S+)/.exec(w); if (am && PIN[am[1]]) btn(PIN[am[1]], false, '«' + am[1] + '» sabit yerini söndür — proqram özü yer seçsin');
  if (/soyuducu/i.test(w) && /üçbucağı/.test(w) && o.fridge.type !== 'none' && !o.fridge.pin.on) btn('o.fridge.side', o.fridge.side === 'end' ? 'start' : 'end', 'Soyuducunu xəttin o biri ucuna keçir');
  if (/Moykanın yanında səth|iş zonası/.test(w) && o.dw === 600) btn('o.dw', 450, 'Qabyuyanı 450 mm et (yer açılır)');
  if (/Moykanın yanında səth|iş zonası|moyka–plitə/.test(w) && o.hob.pin.on) btn('o.hob.pin.on', false, 'Plitənin sabit yerini söndür — moykadan uzağa çəkilsin');
  // sabit moyka / plitə ilə yaranan erqonomika problemləri: konkret yeni ölçü təklif olunur
  const md = r0 => pl.mods.find(q => q.role === r0), S0 = md('sink'), H0 = md('hob'), F0 = md('fridge'), U = pl.U;
  const pinV = (key, cU, W) => { const q = o[key].pin, a = cU - W / 2; return Math.round(q.ref === 'L' ? (q.to === 'c' ? cU : a) : (q.to === 'c' ? U - cU : U - a - W)); };
  const fromL = cU => ' (mərkəzi soldan ' + fmt(Math.round(cU)) + ' mm)';
  if (S0 && H0 && o.hob.pin.on && /moyka–plitə|iş zonası|Plitənin yanında səth/.test(w)) [[600, 'iş zonası 600 mm — ən az'], [900, 'iş zonası 900 mm — ideal']].forEach(([g, lab]) => {
    const right = H0.u >= S0.u, cU = right ? S0.u + S0.W + g + H0.W / 2 : S0.u - g - H0.W / 2;
    if (cU - H0.W / 2 >= 0 && cU + H0.W / 2 <= U) btn('o.hob.pin.v', pinV('hob', cU, H0.W), 'Plitəni ' + (right ? 'sağa' : 'sola') + ' çək — ' + lab + fromL(cU)); });
  if (S0 && o.sink.pin.on && /Moykanın yanında səth azdır/.test(w)) {
    const tall = pl.mods.filter(q => ['fridge', 'ovenTall', 'mwTall', 'penal'].includes(q.role)), lt = tall.find(q => Math.abs(q.u + q.W - S0.u) < 60), rt = tall.find(q => Math.abs(S0.u + S0.W - q.u) < 60);
    if (lt) { const cU = lt.u + lt.W + 450 + S0.W / 2; btn('o.sink.pin.v', pinV('sink', cU, S0.W), 'Moykanı sağa çək — penalla arasında 450 mm səth' + fromL(cU) + ' (su xəttindən uzaqlaşa bilər)'); }
    if (rt) { const cU = rt.u - 450 - S0.W / 2; if (cU > S0.W / 2) btn('o.sink.pin.v', pinV('sink', cU, S0.W), 'Moykanı sola çək — penalla arasında 450 mm səth' + fromL(cU) + ' (su xəttindən uzaqlaşa bilər)'); }
  }
  // xəbərdarlıqda adı çəkilən sabit yerləri söndürmək
  [['moyka', 'sink', 'o.sink.pin.on'], ['plitə', 'hob', 'o.hob.pin.on'], ['soyuducu', 'fridge', 'o.fridge.pin.on']].forEach(([word, key, path]) => {
    if (o[key].pin.on && new RegExp(word, 'i').test(w) && !(am && am[1] === word) && !out.some(x => x.includes('data-kit="' + path + '"'))) btn(path, false, '«' + word[0].toUpperCase() + word.slice(1) + '» sabit yerini söndür — proqram özü yer seçsin'); });
  if (/Paltaryuyan .*hündürdür/.test(w)) btn('o.wm.H', 820, 'Paltaryuyanın hündürlüyünü 820 mm et');
  if (/Mikrodalğalı üçün üst modul tapılmadı|Mikrodalğalı üst modula sığmır/.test(w)) btn('o.mw.place', 'tall', 'Mikrodalğalını penala keçir');
  if (/aspirator yoxdur/.test(w)) btn('o.hood.type', 'built', 'Daxili aspirator qoy');
  if (/Antresol üçün yer yoxdur/.test(w)) btn('o.ant.on', false, 'Antresolu söndür');
  if (/Qabyuyan üçün yer tapılmadı/.test(w)) btn('o.dw', 0, 'Qabyuyanı çıxar');
  if (/Paltaryuyan üçün yer tapılmadı/.test(w)) btn('o.wm.type', 'none', 'Paltaryuyanı çıxar');
  box.innerHTML = out.length ? `<span class="info">Həll:</span>${out.join('')}` : '<span class="info">Bu xəbərdarlıq üçün hazır həll tapılmadı — ölçüləri əl ilə dəyişin və ya başqa variant seçin.</span>';
  box.hidden = false;
}
function renderKitVars(o, plan) {
  const el = $('#kitVars'); if (!el) return;
  let V = []; try { V = E.kitchenVariants(kitProject(), S, o); } catch (e) { console.warn(e); }
  el.innerHTML = kitVarsHTML(V, plan, o.variant, 'data-kit="o.variant" data-v');
}
const kitStdU = w => [300, 400, 450, 500, 600, 800, 900, 1000, 1200].find(x => x >= w - 0.5) || Math.ceil(w / 50) * 50;
function kitSet(path, raw, isNum) {
  const k = kitState(), parts = path.split('.');
  let v = raw === 'true' ? true : raw === 'false' ? false : raw;
  if (isNum || (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v))) v = parseFloat(String(v).replace(',', '.')) || 0;
  if (parts[0] === 'obj') {
    const L = kitObjList(), q = L[+parts[1]]; if (!q) return;
    if (parts[2] === 'xl' || parts[2] === 'xr') {   // soldan / sağdan (nöqtələrdə — mərkəzinə qədər)
      const pl0 = kitPlanObj(), Lw = pl0.walls[q.w] ? pl0.walls[q.w].L : 3000, pt = KIT_PT.includes(q.t);
      q.x = Math.max(0, parts[2] === 'xl' ? (pt ? v - q.W / 2 : v) : (pt ? Lw - v - q.W / 2 : Lw - v - q.W));
    } else q[parts[2]] = parts[2] === 't' ? raw : v;
    if (kitHasPlan()) { P().plan = E.normPlan(P().plan); touchP(); } else k.objs = E.normPlan(Object.assign(E.kitchenRoom(k.room.A, k.room.B, k.room.H), { objs: k.objs })).objs;
    saveLocal(); renderKit(); return;
  }
  let t = k; for (let i = 0; i < parts.length - 1; i++) { if (!isObjU(t[parts[i]]) && !Array.isArray(t[parts[i]])) t[parts[i]] = /^\d+$/.test(parts[i + 1]) ? [] : {}; t = t[parts[i]]; }
  t[parts[parts.length - 1]] = v;
  if (/\.pin\.v$|^o\.(dw|wm)Pin\.v$/.test(path)) t.src = 'man';   // əl ilə ölçü yazılıb — çıxışdan yox, bu ölçüdən
  if (path === 'o.shape') k.o.runs = [];
  // soyuducu növü dəyişəndə ölçü və boşluqlar həmin növün standartına qayıdır
  if (path === 'o.fridge.type') ['W', 'H', 'D', 'gL', 'gR', 'gT'].forEach(f => { delete k.o.fridge[f]; });
  if (path === 'o.hob.gas') delete k.o.hood.clr;
  saveLocal(); renderKit();
}
function kitObjAdd(t) {
  const k = kitState(), plan = kitPlanObj(), wi = k.o.walls[0] || 0, L = plan.walls[wi] ? plan.walls[wi].L : 3000, T0 = E.PLAN_OBJ[t];
  const q = { id: E.uid(), t, w: wi, x: t === 'beam' ? 0 : t === 'column' ? Math.max(0, L - T0.W) : Math.round(L / 2), W: t === 'beam' ? L : T0.W, H: T0.H, D: T0.D, y: T0.y < 0 ? plan.H - T0.H : T0.y };
  if (kitHasPlan()) { P().plan.objs.push(q); P().plan = E.normPlan(P().plan); touchP(); } else { k.objs.push(q); }
  saveLocal(); renderKit();
}
// ideal düzülüş: çıxışlarsız ən yaxşı yerləşmə və çıxışların tövsiyə olunan yerləri
function kitIdealHTML(k, plan) {
  let r; try { r = E.kitIdeal(kitProject(), S, k.o); } catch (e) { console.warn(e); r = { ok: false, msg: 'Hesablanmadı' }; }
  if (!r.ok) return `<p class="info">${esc(r.msg)}</p>`;
  ui.kitIdealR = r;
  const pv = Object.assign({}, plan, { objs: (plan.objs || []).filter(q => !KIT_PT.includes(q.t)).concat(r.objs.map((q, i) => Object.assign({}, q, { num: i + 1 }))) });
  const rows = r.objs.map((q, i) => `<li><span class="kino" style="background:${PT_STY[q.t].c}">${i + 1}</span><span><b>${esc(q.lab || KIT_OBJ[q.t] || q.t)}</b><br><span class="info">${PLAN_N(q.w)} divarı · soldan ${fmt(Math.round(q.x + q.W / 2))} mm · yerdən ${fmt(q.y)} mm</span></span></li>`).join('');
  return `<div class="kideal">${kitPreviewSVG(r.plan, pv)}
    ${r.plan.warn.length ? `<details class="box flat"><summary>Bu ölçüdə qaçılmaz qeydlər (${r.plan.warn.length})</summary><ul class="info">${r.plan.warn.map(w => `<li>${esc(w)}</li>`).join('')}</ul></details>` : '<p class="info" style="margin:0">✓ Bütün qaydalar ödənir.</p>'}
    <ol class="kilist">${rows}</ol>
    <p class="info" style="margin:0">Hündürlüklər ümumi tövsiyədir: su 500–600, kanalizasiya 300–450, cihaz rozetkaları qonşu modulda 100–300, səth üstü rozetkalar səthdən 150–200 mm yuxarı, aspirator rozetkası 2000–2100 və ya üst modulların üstü. Plitə, duxovka üçün ayrıca güc xətti. Rozetka moykanın altında və plitənin düz üstündə olmur. Cihazın təlimatı ilə yoxlayın.</p>
    <div class="row" style="flex-wrap:wrap"><button type="button" class="btn" data-kact="idealPts">Çıxışları plana yaz</button><button type="button" class="btn pri" data-kact="idealBuild">Bu düzülüşlə mətbəxi qur</button></div></div>`;
}
function kitIdealUse(build) {
  const r = ui.kitIdealR; if (!r || !r.ok) return;
  const L = kitObjList(), oldN = L.filter(q => KIT_PT.includes(q.t)).length;
  if (oldN && !confirm('Yazılmış ' + oldN + ' çıxış (su, kanalizasiya, qaz, ventilyasiya, rozetka) silinib ideal yerlərlə əvəz olunsun?')) return;
  const keep = L.filter(q => !KIT_PT.includes(q.t)), pts = r.objs.map(q => Object.assign({ id: E.uid(), H: E.PLAN_OBJ[q.t].H, D: 0 }, q));
  L.length = 0; keep.concat(pts).forEach(q => L.push(q));
  const k = kitState(); ['sink', 'hob', 'fridge', 'oven', 'mw'].forEach(key => { if (k.o[key] && k.o[key].pin) k.o[key].pin.on = false; });   // sabit yerlər — artıq çıxışlardan
  if (kitHasPlan()) { P().plan = E.normPlan(P().plan); touchP(); }
  saveLocal();
  if (!build) { ui.kitIdeal = false; renderKit(); toast(pts.length + ' çıxış plana yazıldı'); return; }
  // ideal düzülüş dəqiq onun kimi qurulur (çıxışlar plana yazılır)
  const p = P(); if (!kitHasPlan()) p.plan = kitPlanObj();
  const n0 = p.cabinets.filter(c => k.o.walls.includes(c.pw) || (c.kis && c.pw < 0)).length;
  if (k.o.replace && n0 && !confirm(n0 + ' şkaf (bu divarlarda və köhnə adada) yeni mətbəxlə əvəz olunsun?')) return;
  const pr = Object.assign({}, p, { plan: E.normPlan(Object.assign({}, p.plan, { objs: p.plan.objs.filter(q => !KIT_PT.includes(q.t)) })) });
  const res = E.kitchenApply(pr, S, Object.assign({}, r.o, { variant: r.variant }));
  if (!res.ok) { toast(res.msg); return; }
  const objs = p.plan.objs; p.cabinets = res.project.cabinets; p.plan = E.normPlan(Object.assign({}, res.project.plan, { objs })); p.kit = Object.assign({}, res.project.kit, { variant: r.variant }); k.o.variant = r.variant;
  ['kplinth', 'ktac', 'klight'].forEach(k => { if (res.project[k]) p[k] = res.project[k]; else delete p[k]; });
  ui.cab = Math.max(0, p.cabinets.findIndex(c => c.id === res.added[0])); ui.all = false; ui.sec = 0; ui.kitIdeal = false;
  touchP(); mark3D(); closeSheets(); renderAll(); setTab('3d');
  toast('İdeal mətbəx quruldu: ' + res.added.length + ' modul, ' + pts.length + ' çıxış plana yazıldı');
}
function kitApply() {
  const k = kitState(), p = P();
  if (!kitHasPlan()) p.plan = kitPlanObj();
  const walls = k.o.walls, n0 = p.cabinets.filter(c => walls.includes(c.pw) || (c.kis && c.pw < 0)).length;
  if (k.o.replace && n0 && !confirm(n0 + ' şkaf (bu divarlarda və köhnə adada) yeni mətbəxlə əvəz olunsun?')) return;
  { const cl = k.o.col || {}; let ch = false; [cl.fac, cl.facU, cl.body].forEach(id => { if (id && E.ensureDecor(S, id)) ch = true; }); if (ch) touchS(); }   // seçilən laminat / MDF materiallar siyahısına düşür
  const r = E.kitchenApply(p, S, k.o);
  if (!r.ok) { toast(r.msg); return; }
  p.cabinets = r.project.cabinets; p.plan = r.project.plan; p.kit = r.project.kit; ['kplinth', 'ktac', 'klight'].forEach(k => { if (r.project[k]) p[k] = r.project[k]; else delete p[k]; });
  const i0 = p.cabinets.findIndex(c => c.id === r.added[0]); ui.cab = Math.max(0, i0); ui.all = false; ui.sec = 0; ui.sketch = false; ui.scope = 'all';
  touchP(); mark3D(); closeSheets(); renderAll(); setTab('3d');
  { const nc = colList().length; toast('Mətbəx quruldu: ' + r.added.length + ' modul' + (r.plan.warn.length ? ' · ' + r.plan.warn.length + ' xəbərdarlıq' : '') + (nc ? ' · ' + nc + ' açılış problemi («Bütün şkaflar»da)' : '')); }
}
function bindKit() {
  const el = $('#kitBody'); if (!el || el.dataset.b) return; el.dataset.b = '1';
  el.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.ks) { ui.kitOpen = ui.kitOpen || { room: 1, app: 1 }; ui.kitOpen[d.dataset.ks] = d.open ? 1 : 0; } }, true);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-kit],[data-kact]'); if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
    if (b.dataset.kit) { kitSet(b.dataset.kit, b.dataset.v); return; }
    const a = b.dataset.kact;
    if (a === 'objAdd') kitObjAdd(b.dataset.v);
    else if (a === 'objDel') { const L = kitObjList(); L.splice(+b.dataset.i, 1); if (kitHasPlan()) touchP(); saveLocal(); renderKit(); }
    else if (a === 'apply') kitApply();
    else if (a === 'ideal') { ui.kitIdeal = !ui.kitIdeal; renderKit(); }
    else if (a === 'idealPts') kitIdealUse(false);
    else if (a === 'idealBuild') kitIdealUse(true);
    else if (a === 'kwfix') kitWarnFix(+b.dataset.i);
  });
  el.addEventListener('change', e => { const t = e.target; if (!t.dataset || !t.dataset.kit) return; let v = t.value; if (t.tagName === 'INPUT') { const n = parseFloat(String(v).replace(',', '.')) || 0, mn = +t.dataset.min, mx = +t.dataset.max; v = String(Math.max(isFinite(mn) ? mn : -1e9, Math.min(isFinite(mx) ? mx : 1e9, n))); } kitSet(t.dataset.kit, v, t.tagName === 'INPUT'); });
}
function openSheet(id) {
  ['#shProjects', '#shSettings', '#shTpl', '#shPart', '#shRoom', '#shGal', '#shCust', '#shErp', '#shDeal', '#shHes', '#shKit', '#shDoors', '#shDecor'].forEach(s => { $(s).hidden = s !== id; });
  if (id === '#shKit') bindKit();
  if (ui.part) { ui.part = null; drawFront(); hl3D(); }
  $('#scrim').hidden = false;
  if (id === '#shProjects') renderProjects();
  if (id === '#shSettings') renderSettings();
  const f = $(id).querySelector('button,input');
  if (f) setTimeout(() => f.focus({ preventScroll: true }), 30);
}
function closeSheets() {
  const wasSettings = !$('#shSettings').hidden;
  ['#shProjects', '#shSettings', '#shTpl', '#shPart', '#shRoom', '#shGal', '#shCust', '#shErp', '#shDeal', '#shHes', '#shKit', '#shDoors', '#shDecor'].forEach(s => { $(s).hidden = true; });
  $('#scrim').hidden = true;
  if (ui.part) { ui.part = null; drawFront(); hl3D(); }
  if (wasSettings) { S = E.normSettings(S); const p = P(); p.cabinets = p.cabinets.map(c => E.normCabinet(c, S)); REV++; saveLocal(); renderAll(); }
}
let dlgRes = null;
function dialog(html, buttons) {
  return new Promise(res => {
    dlgRes = res;
    $('#dlgIn').innerHTML = html + `<div class="row">${buttons.map((b, i) => `<button type="button" class="btn ${b.cls || ''}" data-act="dlg" data-i="${i}">${b.label}</button>`).join('')}</div>`;
    $('#dlg').hidden = false;
    $('#dlg').dataset.vals = JSON.stringify(buttons.map(b => b.v));
    const btn = $('#dlgIn .btn.pri') || $('#dlgIn .btn'); if (btn) btn.focus();
  });
}
function closeDialog(v) { $('#dlg').hidden = true; const r = dlgRes; dlgRes = null; if (r) r(v); }
let tToast = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tToast); tToast = setTimeout(() => t.classList.remove('on'), 2600); }

/* ================= 3D ================= */
const V = { ok: false, failed: false, loading: null, r: null, scene: null, cam: null, ctl: null, root: null, floor: null, dyn: [], labels: [], dirty: true, running: false, need: false, fitKey: '', lineMat: null, geo: new Map(), t: 0, kupeMat: null };
const THREE_URLS = ['vendor/three.min.js', 'vendor/OrbitControls.js'];
function loadThree() {
  if (window.THREE && window.THREE.OrbitControls) return Promise.resolve();
  if (V.loading) return V.loading;
  const add = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.appendChild(s); });
  V.loading = (window.THREE ? Promise.resolve() : add(THREE_URLS[0])).then(() => window.THREE.OrbitControls ? null : add(THREE_URLS[1]));
  V.loading.catch(() => { V.loading = null; });
  return V.loading;
}
function msg3D(t) { const m = $('#vmsg'); m.textContent = t || ''; m.hidden = !t; }
function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#e9e7e1'; }
// Studiya mühiti: isti boz otaq + yuxarıda böyük işıq qutusu, yanlarda pəncərə/işıq — PMREM ilə əks xəritəsi
function envMap(r) {
  const T = window.THREE, es = new T.Scene(), pm = new T.PMREMGenerator(r);
  const room = new T.Mesh(new T.BoxGeometry(40, 20, 40), new T.MeshBasicMaterial({ color: new T.Color(1.0, 0.96, 0.9), side: T.BackSide })); room.position.y = 9; es.add(room);
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ color: new T.Color(0.55, 0.5, 0.45) })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.9; es.add(floor);
  const box = (w, h, c, pos, rot) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c, c, c * 0.96), side: T.DoubleSide })); m.position.set(...pos); if (rot) m.rotation.set(...rot); es.add(m); };
  box(16, 12, 9, [0, 18.5, 0], [Math.PI / 2, 0, 0]);          // tavan işıq qutusu
  box(12, 8, 6, [-19.5, 9, 2], [0, Math.PI / 2, 0]);        // sol pəncərə
  box(8, 9, 3, [19.5, 8, -4], [0, -Math.PI / 2, 0]);        // sağ yumşaq işıq
  box(14, 6, 2.2, [0, 7, 19.5], [0, Math.PI, 0]);             // önd(ən) əks
  const tex = pm.fromScene(es, 0.035).texture; pm.dispose(); return tex;
}
// Metal rəngi → fiziki xassə (toz boya mat, xrom güzgü, qızılı tonlar metalik)
const FIN_PHYS = { chrome: [1, 0.12], black: [0.3, 0.52], white: [0.08, 0.45], graphite: [0.5, 0.42], grey: [0.55, 0.38], gold: [0.62, 0.32], rosegold: [0.6, 0.32], champagne: [0.55, 0.34], brightgold: [0.72, 0.24], matgold: [0.5, 0.46], brass: [0.58, 0.4], bronze: [0.55, 0.42] };
function metalMat(fin) {
  const key = 'fin:' + fin; if (matCache.has(key)) return matCache.get(key);
  const T = window.THREE, F = E.LEG_FIN[fin] || {}, ph = FIN_PHYS[fin] || [0.7, 0.35], col = new T.Color(F.color || '#26282c'); col.convertSRGBToLinear();
  const m = new T.MeshStandardMaterial({ color: col, metalness: ph[0], roughness: ph[1], envMapIntensity: ph[0] > 0.8 ? 1.5 : 1 }); matCache.set(key, m); return m;
}
// Taxta teksturası real ölçüdə: UV = mm / 900, liflər «gAx» oxu boyunca (lövhənin uzunluğu)
function woodUV(geo, gAx) {
  const pos = geo.attributes.position; if (!geo.attributes.normal) geo.computeVertexNormals();
  const nor = geo.attributes.normal, uv = new Float32Array(pos.count * 2), K = ['x', 'y', 'z'], S9 = 900;
  for (let i = 0; i < pos.count; i++) {
    const c = { x: pos.getX(i), y: pos.getY(i), z: pos.getZ(i) }, n = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))];
    const nAx = K[n.indexOf(Math.max(...n))], pl = K.filter(k => k !== nAx);
    let u, v; if (gAx !== nAx) { v = c[gAx]; u = c[pl.find(k => k !== gAx)]; } else { u = c[pl[0]]; v = c[pl[1]]; }
    uv[i * 2] = u / S9; uv[i * 2 + 1] = v / S9;
  }
  geo.setAttribute('uv', new window.THREE.BufferAttribute(uv, 2));
  return geo;
}
const longAx = (sx, sy, sz) => sx >= sy && sx >= sz ? 'x' : sy >= sz ? 'y' : 'z';
function woodMat(hex, dir) {
  const key = 'w' + hex + dir; if (matCache.has(key)) return matCache.get(key);
  const T = window.THREE, base = grainMat(hex, dir), t = base.map.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping;
  const m = new T.MeshStandardMaterial({ color: base.color.clone(), map: t, roughness: 0.6, envMapIntensity: 0.45 }); matCache.set(key, m); return m;
}
// Materialın görünüşü: teksturalı dekor — taxta; düz rəng — yarımmat laminat
// hazır dekorun fotosu (js/decors.js) və ya istifadəçinin yüklədiyi şəkil
// laminat kataloqları: seçilmiş kataloq bütün rəng seçimlərində göstərilir (Ayarlar → Materiallar → Kataloq)
(() => { const M = window.DECOR_IMG = window.DECOR_IMG || {}, Th = window.DECOR_TH = window.DECOR_TH || {}; E.ALL_DECORS.forEach(d => { if (d.pic) { M[d.id] = d.pic; Th[d.id] = d.pic.replace(/\/([^/]+)\.\w+$/, '/t/$1.jpg'); } }); })();
const decCat = () => E.DECOR_CATS.some(c => c.id === S.decCat) ? S.decCat : 'std';
const decList = () => (E.DECOR_CATS.find(c => c.id === decCat()) || E.DECOR_CATS[0]).list;
const catBar = () => `<div class="seg deccat" role="group" aria-label="Laminat kataloqu">${E.DECOR_CATS.map(c => `<button type="button" data-act="decCat" data-v="${c.id}" aria-pressed="${decCat() === c.id}">${esc(c.name)} · ${c.list.length}</button>`).join('')}</div>`;
const SRF_N = { B: 'bute', G: 'gloss', BG: 'bute / gloss', M: 'soft touch' };
function catHTML() {
  const L = decList(), grps = [...new Set(L.map(d => d.grp || ''))];
  return `<h3>Laminat kataloqu</h3>${catBar()}<p class="info" style="margin:0">${(() => { const C0 = E.DECOR_CATS.find(c => c.id === decCat()); return C0 && C0.site ? esc(C0.name + ' (' + C0.site + ') — ' + C0.note) + '. Rəngə toxunun — materiallara əlavə olunur, qiymətini aşağıda yazın. Rənglər ekranda fərqli görünə bilər — nümunə ilə yoxlayın.' : 'Proqramın əsas dekorları. Rəngə toxunun — materiallara əlavə olunur.'; })()} Seçilmiş kataloq şkafların rəng seçimində də göstərilir.</p>`
    + grps.map(g => `${g ? `<p class="info" style="margin:6px 0 0"><b>${esc(g)}</b></p>` : ''}<div class="decors" role="group">${L.filter(d => (d.grp || '') === g).map(d => { const on = S.materials.some(m => m.id === d.id); return `<button type="button" class="decor" data-act="catAdd" data-v="${d.id}" aria-pressed="${on}" title="${esc(d.name + (d.tex ? ' · ' + d.tex : '') + (d.srf ? ' · ' + SRF_N[d.srf] : ''))}"><i style="${decorBg(d)}"></i><span>${esc(d.name.replace(/^(Embapanel|LDSP|Kastamonu Evogloss|Kastamonu|Egger) /, ''))}${d.srf && d.srf !== 'B' ? ' <small>' + SRF_N[d.srf] + '</small>' : ''}</span></button>`; }).join('')}</div>`).join('');
}
// Laminat seçimi: yerində yalnız indiki rəng və son seçilənlər; «Dəyiş» → pəncərə: axtarış (ad, kod), kataloq, qrup
const decRecent = () => { try { const r = JSON.parse(localStorage.getItem('skafDecRecent') || '[]'); return Array.isArray(r) ? r : []; } catch (e) { return []; } };
function decRemember(id) { if (!id) return; const r = [id].concat(decRecent().filter(x => x !== id)).slice(0, 8); try { localStorage.setItem('skafDecRecent', JSON.stringify(r)); } catch (e) { /* yaddaş dolub */ } }
const decNm = d => String(d.name || '').replace(/^LDSP /, '');
const decOf = id => E.decorById(id) || (S.materials || []).find(m => m.id === id);
function decPick(act, cur, k) {
  const m = decOf(cur) || E.matById(S, cur) || { id: cur, name: '—', color: '#ddd' }, ka = k ? ` data-k="${k}"` : '';
  const rec = decRecent().filter(id => id !== cur).map(decOf).filter(Boolean).slice(0, 6);
  return `<div class="dpick"><button type="button" class="dpcur" data-act="decOpen" data-a="${act}"${ka} data-cur="${esc(cur || '')}" aria-label="Laminat rəngini dəyiş: ${esc(m.name)}"><i style="${decorBg(m)}"></i><span><b>${esc(decNm(m))}</b><small>toxunun — kataloqdan, axtarışla seçin</small></span><em>Dəyiş ›</em></button>`
    + (rec.length ? `<div class="dprec" role="group" aria-label="Son seçilənlər"><small>son:</small>${rec.map(d => `<button type="button" class="dpsw" data-act="${act}"${ka} data-v="${d.id}" title="${esc(d.name)}" aria-label="${esc(d.name)}"><i style="${decorBg(d)}"></i></button>`).join('')}</div>` : '') + '</div>';
}
const DP = { a: '', k: '', cur: '', q: '', grp: '' };
const DEC_SYN = { 'palıd': ['oak', 'meşe'], 'qoz': ['walnut', 'ceviz', 'qoz'], 'ağ': ['white', 'beyaz', 'ağ'], 'qara': ['black', 'siyah', 'qara'], 'boz': ['grey', 'gray', 'gri', 'boz'], 'krem': ['cream', 'krem', 'beige', 'bej'],
  'bej': ['beige', 'bej', 'cream'], 'beton': ['concrete', 'beton'], 'mərmər': ['marble', 'mermer', 'mərmər'], 'daş': ['stone', 'granite', 'slate', 'taş', 'daş'], 'ağac': ['ağac', 'oak', 'walnut', 'wood', 'pine', 'maple', 'ash', 'ceviz'],
  'şam': ['pine', 'çam'], 'ağcaqayın': ['maple', 'akçaağaç'], 'göyrüş': ['ash', 'dişbudak'], 'metal': ['metal', 'steel', 'alu'], 'qızılı': ['gold', 'altın'], 'yaşıl': ['green', 'yeşil', 'yaşıl'], 'mavi': ['blue', 'mavi'],
  'qırmızı': ['red', 'kırmızı', 'qırmızı'], 'antrasit': ['anthracite', 'antrasit'], 'parlaq': ['gloss', 'parlak', 'pg'], 'mat': ['mat', 'matt', 'soft'], 'qəhvəyi': ['brown', 'kahve', 'qəhvəyi'], 'tünd': ['dark', 'koyu'], 'açıq': ['light', 'açık'] };
function decModalBody() {
  const cat = E.DECOR_CATS.find(c => c.id === decCat()) || E.DECOR_CATS[0], q = DP.q.trim().toLowerCase(), ka = DP.k ? ` data-k="${DP.k}"` : '';
  // axtarış: hər söz (və ya onun ingiliscə / türkcə qarşılığı) adda olmalıdır — «ağ palıd», «qoz», «H3309»
  const qs = q.split(/\s+/).filter(Boolean).map(w => [w].concat(DEC_SYN[w] || Object.keys(DEC_SYN).filter(k => k.length > 2 && w.length > 2 && k.startsWith(w)).flatMap(k => DEC_SYN[k])));
  const mine = !q && DP.tab === 'mine';
  let L = mine ? (S.materials || []).filter(m => m.t >= 10) : cat.list, more = 0;
  if (q) { const seen = new Set(); L = E.ALL_DECORS.filter(d => { if (seen.has(d.id)) return false; seen.add(d.id); const s = (d.name + ' ' + (d.tex || '') + ' ' + (d.grp || '') + ' ' + (d.clr || '')).toLowerCase(); return qs.every(w => w.some(x => s.includes(x))); }); if (L.length > 150) { more = L.length - 150; L = L.slice(0, 150); } }
  const grps = q || mine ? [] : [...new Set(cat.list.map(d => d.grp || ''))].filter(Boolean);
  if (!q && DP.grp && grps.includes(DP.grp)) L = L.filter(d => d.grp === DP.grp);
  const tile = d => `<button type="button" class="decor" data-act="${DP.a}"${ka} data-v="${d.id}" aria-pressed="${DP.cur === d.id}" title="${esc(d.name)}"><i style="${decorBg(d)}"></i><span>${esc(decNm(d).replace(/^(Embapanel|Kastamonu Evogloss|Kastamonu|Egger) /, ''))}${mine && d.t ? ' <small>' + fmt(d.t) + ' mm</small>' : ''}</span></button>`;
  const rec = decRecent().map(decOf).filter(Boolean);
  const tabs = `<div class="seg deccat" role="group" aria-label="Bölmə"><button type="button" data-act="decMine" aria-pressed="${mine}">Mənim materiallarım · ${(S.materials || []).filter(m => m.t >= 10).length}</button>${E.DECOR_CATS.map(c => `<button type="button" data-act="decCat" data-v="${c.id}" aria-pressed="${!mine && decCat() === c.id}">${esc(c.name)} · ${c.list.length}</button>`).join('')}</div>`;
  return (q ? `<p class="info" style="margin:0">Bütün kataloqlarda: ${L.length + more} rəng${more ? ' (ilk 150 göstərilir)' : ''}</p>` : tabs
      + (grps.length > 1 ? `<div class="seg dm-grp" role="group" aria-label="Qrup">${[['', 'Hamısı']].concat(grps.map(g => [g, g])).map(([v, l]) => `<button type="button" data-act="decGrp" data-v="${esc(v)}" aria-pressed="${DP.grp === v || (!v && !grps.includes(DP.grp))}">${esc(l)}</button>`).join('')}</div>` : ''))
    + (!q && !mine && rec.length ? `<p class="info" style="margin:4px 0 0"><b>Son seçilənlər</b></p><div class="decors">${rec.map(tile).join('')}</div><p class="info" style="margin:4px 0 0"><b>${esc(cat.name)}</b></p>` : '')
    + (L.length ? `<div class="decors" role="group">${L.map(tile).join('')}</div>` : '<p class="info">Tapılmadı — başqa söz və ya kod yazın.</p>')
    + (mine ? '<p class="info" style="margin:0">Kataloqdan seçilən rəng özü materiallara əlavə olunur; qiymətini Ayarlar → Materiallar-da yazın.</p>' : '');
}
function decModalRender() {
  let m = $('#decModal');
  if (!m) { m = document.createElement('div'); m.id = 'decModal'; m.className = 'dmodal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Laminat rəngi seçin');
    m.innerHTML = `<div class="dm-bg" data-act="decClose"></div><div class="dm-box"><div class="dm-h"><b>Laminat rəngi seçin</b><button type="button" class="iconbtn" data-act="decClose" aria-label="Bağla">✕</button></div>
      <input id="decQ" class="inp" type="search" autocomplete="off" placeholder="Axtar: ad və ya kod — məs. palıd, ağ, H3309, A473" aria-label="Laminat axtar"><div class="dm-body"></div></div>`;
    document.body.appendChild(m); }
  const b = m.querySelector('.dm-body'), sc = b.scrollTop; b.innerHTML = decModalBody(); b.scrollTop = sc;
}
function decOpenModal(t) { const cur = t.dataset.cur || '', inCat = (E.DECOR_CATS.find(c => c.id === decCat()) || { list: [] }).list.some(d => d.id === cur);
  Object.assign(DP, { a: t.dataset.a, k: t.dataset.k || '', cur, q: '', grp: '', tab: inCat || E.decorById(cur) ? '' : 'mine' }); decModalRender(); const b = $('#decModal .dm-body'); b.scrollTop = 0;
  const on = b.querySelector('.decor[aria-pressed="true"]'); if (on) on.scrollIntoView({ block: 'center' }); }
// Kəsim ölçüsünü dəyişmək (kəsim siyahısı və xəritədən): yalnız kəsim / xəritə / hesab üçün; 3D və şkafın ölçüsü dəyişmir
function cutRowByNo(no) { for (const g of calc().cut.groups) { const r = g.rows.find(x => x.no === no); if (r) return { g, r }; } return null; }
function cutEdOpen(no) {
  const f = cutRowByNo(+no); if (!f) return; const { g, r } = f;
  let m = $('#cutEd'); if (m) m.remove();
  m = document.createElement('div'); m.id = 'cutEd'; m.className = 'dmodal cuted'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Detalın kəsim ölçüsü');
  m.dataset.key = r.ovKey; m.dataset.no = r.no;
  const o0 = r.ovFrom || { L: r.cL, W: r.cW };
  m.innerHTML = `<div class="dm-bg" data-act="cutEdClose"></div><div class="dm-box"><div class="dm-h"><b>№${r.no} · ${esc(r.name)}</b><button type="button" class="iconbtn" data-act="cutEdClose" aria-label="Bağla">✕</button></div>
    <div class="dm-body"><p class="info" style="margin:0 0 8px">${esc(g.mat.name)} · ${fmt(g.mat.t)} mm · ${r.qty} ədəd · list ${fmt(g.mat.L)} × ${fmt(g.mat.W)}</p>
    <p style="margin:0 0 10px">İndiki kəsim ölçüsü: <b>${fmt(r.cL)} × ${fmt(r.cW)}</b> mm${r.ovFrom ? ` <span class="info">(layihədən: ${fmt(o0.L)} × ${fmt(o0.W)})</span>` : ''}</p>
    <div class="grid2"><label class="fld"><span>Uzunluq (U), mm</span><input class="inp num" id="cutEdL" type="number" inputmode="decimal" min="10" max="6000" step="0.5" value="${r.cL}"></label>
    <label class="fld"><span>En (E), mm</span><input class="inp num" id="cutEdW" type="number" inputmode="decimal" min="10" max="6000" step="0.5" value="${r.cW}"></label></div>
    <p class="info" style="margin:8px 0">Yeni ölçü bu detalın hamısına (${r.qty} əd.) kəsim siyahısında, xəritədə, kromka və hesabda tətbiq olunur. Şkafın 3D modeli və ölçüləri dəyişmir.</p>
    <p class="info" id="cutEdMsg" style="margin:0 0 8px;color:#b42318"></p>
    <div class="row"><button type="button" class="btn pri" data-act="cutEdSave">Yadda saxla</button>${r.ovFrom ? `<button type="button" class="btn" data-act="cutEdReset">↺ Layihədəki ölçüyə qaytar (${fmt(o0.L)} × ${fmt(o0.W)})</button>` : ''}<button type="button" class="btn ghost" data-act="cutEdClose">Bağla</button></div></div></div>`;
  document.body.appendChild(m);
  const i = $('#cutEdL'); i.focus(); i.select();
  m.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); cutEdSave(); } if (e.key === 'Escape') cutEdClose(); });
}
function cutEdClose() { const m = $('#cutEd'); if (m) m.remove(); }
function cutEdApply(key, v) {
  const p = P(); if (!key) return;
  if (v) p.cutOv = Object.assign({}, p.cutOv, { [key]: v }); else if (p.cutOv) { delete p.cutOv[key]; if (!Object.keys(p.cutOv).length) delete p.cutOv; }
  cutEdClose(); touchP(); reNest(true);
  if (ui.tab === 'xerite') renderXerite(); else if (ui.tab === 'kesim') renderKesim(); else renderAll();
}
function cutEdSave() {
  const m = $('#cutEd'); if (!m) return;
  const rd = id => parseFloat(String($(id).value).replace(',', '.')), L = rd('#cutEdL'), W = rd('#cutEdW'), f = cutRowByNo(+m.dataset.no), M = f && f.g.mat, msg = $('#cutEdMsg');
  if (!(L >= 10 && W >= 10 && L <= 6000 && W <= 6000)) { msg.textContent = 'Ölçü 10–6000 mm arasında olmalıdır.'; return; }
  if (M && !((L <= M.L && W <= M.W) || (!M.grain && L <= M.W && W <= M.L))) { msg.textContent = `Bu ölçü listdən (${fmt(M.L)} × ${fmt(M.W)}) böyükdür — xəritəyə düşməyəcək. Yenə də saxlamaq üçün bir daha basın.`; if (m.dataset.warned !== L + 'x' + W) { m.dataset.warned = L + 'x' + W; return; } }
  const o0 = f && (f.r.ovFrom || { L: f.r.cL, W: f.r.cW }), r5 = v => Math.round(v * 2) / 2;
  cutEdApply(m.dataset.key, o0 && r5(L) === o0.L && r5(W) === o0.W ? null : { L: r5(L), W: r5(W) });
  toast('Kəsim ölçüsü yeniləndi: ' + fmt(r5(L)) + ' × ' + fmt(r5(W)) + ' mm');
}
function decClose() { const m = $('#decModal'); if (m) m.remove(); }
// kataloq kafeli: bir faylda (sprite) bütün kataloq — bir sorğu, keşdə qalır; yoxdursa ayrıca kiçik şəkil
const decorBg = d => { const S2 = window.DECOR_SPR, q = S2 && S2.map[d.id], f = q && S2.files[q[0]];
  if (f) { const [u, c, r] = f, px = c > 1 ? q[1] / (c - 1) * 100 : 0, py = r > 1 ? q[2] / (r - 1) * 100 : 0; return `background:${d.color} url(${u}) ${+px.toFixed(3)}% ${+py.toFixed(3)}%/${c * 100}% ${r * 100}% no-repeat`; }
  return decorBg0(d); };
const decorBg0 = d => { const u = (window.DECOR_TH && window.DECOR_TH[d.id]) || (window.DECOR_IMG && window.DECOR_IMG[d.id]); return u ? `background:${d.color} url(${u}) center/cover` : `background:${d.color}`; };
const decorImg = M => M && (M.img || (window.DECOR_IMG && window.DECOR_IMG[M.id])) || '';
function surfMat(M, kind, dir) { return decorImg(M) ? photoMat(M) : M && M.grain ? woodMat(M.color, dir || 'v') : matFor(M ? M.color : '#dddddd', kind || 'body'); }
// dekorun fotosu → real ölçüdə tekstura (UV = mm / 900; şəkil «tmm» mm enindədir)
function photoMat(M) {
  // kataloq dekoru: şəklin real ölçüsü (en tmm × hündürlük tmh, mm), güzgü təkrarı (tikiş görünməsin), səthə görə parıltı
  const D = (!M.img && E.decorById(M.id)) || {}, src = decorImg(M), tw = M.img ? (M.tmm || 600) : (D.tmm || 1200), th = M.img ? tw : (D.tmh || tw), mir = !!D.cat && D.tex === 'Ağac',
    key = 'img' + M.id + src.length + '|' + tw + 'x' + th; if (matCache.has(key)) return matCache.get(key);
  const T = window.THREE, tex = new T.TextureLoader().load(src, () => kick()); tex.encoding = T.sRGBEncoding; tex.wrapS = tex.wrapT = mir ? T.MirroredRepeatWrapping : T.RepeatWrapping;
  tex.repeat.set(900 / tw, 900 / th); tex.anisotropy = V.r ? Math.min(16, V.r.capabilities.getMaxAnisotropy()) : 1;
  const rough = D.srf === 'G' ? 0.22 : D.srf === 'M' ? 0.85 : 0.62, env = D.srf === 'G' ? 0.9 : 0.35;
  const m = new T.MeshStandardMaterial({ color: new T.Color(0.62, 0.6, 0.58), map: tex, roughness: rough, envMapIntensity: env }); matCache.set(key, m); return m;
}
// yüklənən şəkli kiçilt (ən çox 768 px, JPEG) — layihə faylı ağırlaşmasın
function loadDecorImg(i, file) {
  const m = S.materials[i]; if (!m || !file) return;
  if (!/^image\//.test(file.type)) { toast('Şəkil faylı seçin'); return; }
  const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => {
    const k = Math.min(1, 768 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    // orta rəng — 2D sxemlər və nümunə kartları üçün
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let r = 0, g = 0, b = 0, n = 0; for (let j = 0; j < d.length; j += 16) { r += d[j]; g += d[j + 1]; b += d[j + 2]; n++; }
    m.img = cv.toDataURL('image/jpeg', 0.85); m.color = '#' + [r, g, b].map(x => Math.round(x / n).toString(16).padStart(2, '0')).join('');
    touchS(); matCache.clear(); renderSettings(); mark3D(); toast('Dekor şəkli əlavə olundu');
  }; im.onerror = () => toast('Şəkil açılmadı'); im.src = rd.result; }; rd.readAsDataURL(file);
}
function init3D() {
  if (V.ok) return true;
  if (V.failed) return false;
  try {
    const T = window.THREE;
    const r = new T.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.outputEncoding = T.sRGBEncoding;
    $('#viewer .cv').appendChild(r.domElement);
    V.r = r;
    V.scene = new T.Scene();
    V.cam = new T.PerspectiveCamera(35, 1, 10, 80000);
    // seçilmiş detalı 3D-də də yuxarı-aşağı sürüşdür — OrbitControls-dan əvvəl tutulur
    r.domElement.addEventListener('pointerdown', drag3DStart, true);
    r.domElement.addEventListener('pointerup', tap3D);
    r.domElement.addEventListener('pointermove', measHover); r.domElement.addEventListener('pointerleave', () => { if (V.measH) { V.measH = null; measDraw(); } });
    V.ctl = new T.OrbitControls(V.cam, r.domElement);
    V.ctl.enableDamping = true; V.ctl.dampingFactor = 0.12; V.ctl.screenSpacePanning = true;
    V.ctl.maxPolarAngle = Math.PI * 0.5; V.ctl.minDistance = 250; V.ctl.maxDistance = 40000;
    V.ctl.addEventListener('change', kick); V.ctl.addEventListener('start', kick);
    // yaxınlaşma kursorun / barmaqların göstərdiyi nöqtəyə; iki barmaqla həm sıxıb-açmaq, həm sürüşdürmək
    V.ctl.enableZoom = false; V.ctl.mouseButtons.MIDDLE = T.MOUSE.PAN; V.ctl.touches.TWO = -1;
    r.domElement.addEventListener('wheel', e => { if (!V.ok) return; e.preventDefault(); zoomAt3D(Math.pow(1.0018, e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY), e.clientX, e.clientY); }, { passive: false });
    nav3DTouch(r.domElement); applyNav3D();
    // real işıq: otaq mühitindən əks (metal, lak, laminat parıltısı) + kino tonlaması
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.95; r.physicallyCorrectLights = false;
    try { V.scene.environment = envMap(r); } catch (e) { logErr(e, 'env'); }
    V.scene.add(new T.HemisphereLight(0xffffff, 0x8f8a80, V.scene.environment ? 0.32 : 0.82));
    const d1 = new T.DirectionalLight(0xfff6ea, V.scene.environment ? 0.85 : 0.78); d1.position.set(-0.55, 1.1, 1); V.scene.add(d1); V.d1 = d1; V.hemi = V.scene.children[0];
    r.shadowMap.type = T.PCFSoftShadowMap;
    // qrafika kartı yaddaşı itirsə (çox ağır render və s.) — ekranı ağartma, sakitcə bərpa et
    r.domElement.addEventListener('webglcontextlost', ev => { ev.preventDefault(); V.lost = true; logErr(new Error('WebGL context lost'), 'gl'); try { msg3D('3D qrafika bərpa olunur…'); } catch (x) { /* yox */ } }, false);
    r.domElement.addEventListener('webglcontextrestored', () => { V.lost = false; try { msg3D(''); } catch (x) { /* yox */ } V.fitKey = ''; matCache.forEach(m => { m.needsUpdate = true; }); V.dirty = true; kick(); }, false);
    const d2 = new T.DirectionalLight(0xffffff, 0.28); d2.position.set(1, 0.35, -0.7); V.scene.add(d2);
    V.lineMat = new T.LineBasicMaterial({ color: 0x26272a, transparent: true, opacity: 0.38 });
    V.dimMat = new T.LineBasicMaterial({ color: 0xc79100 });
    V.kupeMat = null;
    new ResizeObserver(() => resize3D()).observe($('#viewer'));
    V.ok = true;
    applyTheme3D();
  } catch (e) { V.failed = true; msg3D('Bu cihazda 3D görünüş işləmir (WebGL yoxdur). Ön görünüş «Ölçü» bölməsindədir.'); return false; }
  return true;
}
// 3D gəzinti: kursor nöqtəsinə yaxınlaşma, sürüşdürmə rejimi (bir barmaq / sol düymə ilə yana çəkmək), düymələr
function pt3DAt(cx, cy) {
  const T = window.THREE, el = V.r.domElement, rc = el.getBoundingClientRect();
  const m = new T.Vector2(((cx - rc.left) / rc.width) * 2 - 1, -((cy - rc.top) / rc.height) * 2 + 1), ray = new T.Raycaster(); ray.setFromCamera(m, V.cam);
  const vis = o => { for (let x = o; x; x = x.parent) if (x.visible === false) return false; return true; };
  const h = V.root ? ray.intersectObject(V.root, true).find(q => q.object.isMesh && vis(q.object) && !(q.object.material && q.object.material.transparent && q.object.material.opacity < 0.3)) : null;
  if (h) return h.point;
  const dir = new T.Vector3(); V.cam.getWorldDirection(dir);
  const pl = new T.Plane().setFromNormalAndCoplanarPoint(dir, V.ctl.target), out = new T.Vector3();
  return ray.ray.intersectPlane(pl, out) ? out : V.ctl.target.clone();
}
function zoomAt3D(f, cx, cy) {
  if (!V.ok || !V.cam || !(f > 0)) return;
  const c = V.ctl, P0 = cx == null ? c.target.clone() : pt3DAt(cx, cy), d = V.cam.position.distanceTo(c.target);
  f = Math.min(Math.max(f, c.minDistance / d), c.maxDistance / d); if (Math.abs(f - 1) < 1e-4) return;
  V.cam.position.sub(P0).multiplyScalar(f).add(P0); c.target.sub(P0).multiplyScalar(f).add(P0);
  c.update(); kick();
}
function pan3D(dx, dy) {   // ekran pikselləri ilə: kamera və hədəf birlikdə yana / yuxarı çəkilir
  if (!V.ok) return;
  const T = window.THREE, el = V.r.domElement, d = V.cam.position.distanceTo(V.ctl.target), k = 2 * d * Math.tan(V.cam.fov * Math.PI / 360) / el.clientHeight;
  const x = new T.Vector3().setFromMatrixColumn(V.cam.matrix, 0).multiplyScalar(-dx * k), y = new T.Vector3().setFromMatrixColumn(V.cam.matrix, 1).multiplyScalar(dy * k);
  V.cam.position.add(x).add(y); V.ctl.target.add(x).add(y); V.ctl.update(); kick();
}
function nav3DTouch(el) {
  let t0 = null;
  const two = e => { const a = e.touches[0], b = e.touches[1]; return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }; };
  el.addEventListener('touchstart', e => { if (e.touches.length === 2) { t0 = two(e); e.preventDefault(); } else t0 = null; }, { passive: false, capture: true });
  el.addEventListener('touchmove', e => { if (e.touches.length !== 2 || !t0) return; e.preventDefault(); e.stopImmediatePropagation();
    const q = two(e); if (q.d > 10 && t0.d > 10) zoomAt3D(t0.d / q.d, q.x, q.y); pan3D(q.x - t0.x, q.y - t0.y); t0 = q; }, { passive: false, capture: true });
  el.addEventListener('touchend', e => { if (e.touches.length < 2) t0 = null; }, { capture: true });
}
function applyNav3D() {
  if (!V.ctl) return; const T = window.THREE, pan = !!ui.pan3d;
  V.ctl.mouseButtons.LEFT = pan ? T.MOUSE.PAN : T.MOUSE.ROTATE; V.ctl.mouseButtons.RIGHT = pan ? T.MOUSE.ROTATE : T.MOUSE.PAN; V.ctl.touches.ONE = pan ? T.TOUCH.PAN : T.TOUCH.ROTATE;
  const b = $('#pan3dBtn'); if (b) b.setAttribute('aria-pressed', String(pan));
}
function applyTheme3D() {
  if (!V.ok) return;
  V.scene.background = new window.THREE.Color(cssVar('--scene'));
  if (V.root) mark3D();
  kick();
}
function resize3D() {
  if (!V.ok) return;
  const el = $('#viewer'), w = el.clientWidth, h = el.clientHeight;
  if (!w || !h) return;
  V.r.setSize(w, h, false);
  V.cam.aspect = w / h; V.cam.updateProjectionMatrix();
  kick();
}
function placeViewer() {
  const v = $('#viewer');
  const wide = window.matchMedia('(min-width: 1000px)').matches;
  const host = ui.tab === '3d' ? $('#stage3d') : (wide && ui.tab === 'olcu' && C() ? $('#side3d') : null);
  if (!host) { v.hidden = true; return; }
  if (v.parentNode !== host) host.appendChild(v);
  v.hidden = false;
  render3DTools();
  if (!C()) { msg3D('Şkaf əlavə edin.'); return; }
  if (V.failed) return;
  if (!V.ok) msg3D('3D hazırlanır…');
  loadThree().then(() => {
    if (!init3D()) return;
    msg3D('');
    resize3D();
    if (V.dirty) rebuild3D(); else kick();
  }).catch(() => msg3D('3D kitabxanası yüklənmədi. İnternet bağlantısını yoxlayıb yenidən açın.'));
}
function mark3D() {
  V.dirty = true;
  if (V.ok && !$('#viewer').hidden) { clearTimeout(V.t); V.t = setTimeout(() => { if (V.dirty) rebuild3D(); }, 140); }
}
function render3DTools() {
  const p = P(), c = C();
  if (!p) return;
  $('#scopeSeg').hidden = p.cabinets.length < 2 && !(p.plan && p.plan.on && p.cabinets.length);
  $$('[data-door]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.door === ui.door)));
  $$('[data-scope]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.scope === ui.scope)));
  $('#dimsBtn').setAttribute('aria-pressed', String(ui.dims)); if ($('#measBtn')) $('#measBtn').setAttribute('aria-pressed', String(!!ui.meas)); { const wb = $('#warn3dBtn'); if (wb) { const n = V.warnN || 0, on = ui.warn3d !== false; wb.setAttribute('aria-pressed', String(on)); wb.classList.toggle('bad', on && n > 0); wb.classList.toggle('ok', on && !n); wb.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + (on && !n ? '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>' : '<path d="M12 3.5 21.5 20h-19z"/><path d="M12 10v4.5M12 17.2v.1"/>') + '</svg><span class="lb">' + (on ? (n ? 'Səhv' : 'Səhvsiz') : 'Yoxla') + '</span>' + (on && n ? '<b class="cnt">' + n + '</b>' : ''); wb.title = on ? (n ? n + ' xəbərdarlıq — işarələri gizlətmək üçün toxunun' : 'Məntiqi səhv tapılmadı') : 'Səhvləri 3D-də göstər'; } }
  $('#roomBtn').setAttribute('aria-pressed', String(!!(p.room && p.room.on)));
  $('#vinfo').innerHTML = c ? (ui.scope === 'all' && p.cabinets.length > 1 ? `${p.cabinets.length} şkaf ${p.plan && p.plan.on ? 'ölçülmüş otaqda' : E.computeLayout(p, S).isL ? 'L-forma düzülüb' : 'yan-yana'}` : `${esc(c.name)} · <b>${fmt(c.W)} × ${fmt(c.H)} × ${fmt(c.D)}</b> mm`) : '';
}
const matCache = new Map();
function matFor(hex, kind) {
  const key = hex + kind;
  if (matCache.has(key)) return matCache.get(key);
  const T = window.THREE;
  const col = new T.Color(hex); col.convertSRGBToLinear();
  const m = kind === 'metal' ? new T.MeshStandardMaterial({ color: col, metalness: 0.85, roughness: 0.3 })
    : kind === 'lacq' ? new T.MeshPhysicalMaterial({ color: col, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.12 })
    : new T.MeshStandardMaterial({ color: col, roughness: kind === 'back' ? 0.95 : 0.58, metalness: 0, envMapIntensity: 0.45 });
  matCache.set(key, m);
  return m;
}
// Bölmə aksesuarları — sadə metal/plastik formalar (ölçü və yer göstərmək üçün)
function accMesh(g, q) {
  const T = window.THREE, metal = matFor('#b9bec6', 'metal'), dark = matFor('#3d3f44', 'metal'), soft = matFor('#6b4b3a', 'plain');
  const x0 = q.x0 + 14, x1 = q.x1 - 14, w = Math.max(20, x1 - x0), z0 = q.z0 + 20, d = Math.max(60, q.d - 50), zc = z0 + d / 2;
  const box = (sx, sy, sz, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(Math.max(1, sx), Math.max(1, sy), Math.max(1, sz)), m); o.position.set(x, y, z); o.userData.pacc = q.item; o.userData.accSec = q.sec; g.add(o); return o; };
  const cyl = (r, len, m, x, y, z, ax) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, Math.max(1, len), 12), m); if (ax === 'x') o.rotation.z = Math.PI / 2; if (ax === 'z') o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.userData.pacc = q.item; o.userData.accSec = q.sec; g.add(o); return o; };
  const cx = (x0 + x1) / 2;
  for (let k = 0; k < q.n; k++) {
    const y0 = q.y0 + k * q.h, h = q.h, yt = y0 + h;
    switch (q.kind) {
      case 'trouser': { // çərçivə + uzununa çubuqlar
        box(w, 20, 20, metal, cx, yt - 10, z0 + d - 10); box(w, 20, 20, metal, cx, yt - 10, z0 + 10);
        box(20, 20, d, metal, x0 + 10, yt - 10, zc); box(20, 20, d, metal, x1 - 10, yt - 10, zc);
        const n = Math.max(3, Math.floor(w / 70)); for (let j = 1; j < n; j++) cyl(6, d - 30, dark, x0 + j * w / n, yt - 10, zc, 'z');
        break; }
      case 'lift': { // iki yan qol + boru
        box(18, h * 0.9, 30, metal, x0 + 9, yt - h * 0.45, zc); box(18, h * 0.9, 30, metal, x1 - 9, yt - h * 0.45, zc);
        cyl(12, w - 36, metal, cx, yt - 60, zc, 'x'); cyl(6, h * 0.45, dark, x1 - 40, yt - h * 0.75, z0 + d - 20);
        break; }
      case 'pullRod': box(20, 30, d - 20, metal, cx, yt - 15, zc); for (let j = 0; j < 5; j++) cyl(4, 40, dark, cx, yt - 50, z0 + 40 + j * (d - 80) / 4); break;
      case 'tray': box(w, h * 0.8, d, soft, cx, y0 + h * 0.4, zc); { const nx = Math.max(2, Math.floor(w / 140)); for (let j = 1; j < nx; j++) box(4, h * 0.82, d - 8, matFor('#e6dccd', 'plain'), x0 + j * w / nx, y0 + h * 0.41, zc); } break;
      case 'basket': box(w, 6, d, metal, cx, y0 + 3, zc); [z0 + 3, z0 + d - 3].forEach(z => box(w, h * 0.9, 4, metal, cx, y0 + h * 0.45, z)); [x0 + 2, x1 - 2].forEach(x => box(4, h * 0.9, d, metal, x, y0 + h * 0.45, zc)); break;
      case 'shoe': { const yy = y0 + h * 0.3; cyl(6, w, metal, cx, yy, z0 + d - 20, 'x'); cyl(6, w, metal, cx, yy + h * 0.45, z0 + 40, 'x'); box(14, h * 0.6, d, metal, x0 + 7, yy + h * 0.2, zc); box(14, h * 0.6, d, metal, x1 - 7, yy + h * 0.2, zc); break; }
      case 'laundry': box(w * 0.9, h * 0.95, d * 0.9, matFor('#d8cfc0', 'plain'), cx, y0 + h * 0.48, zc); break;
      case 'iron': box(Math.min(w, 380), 20, d, matFor('#dfe3e8', 'plain'), cx, y0 + h - 30, zc); box(Math.min(w, 380), 40, 30, metal, cx, y0 + h - 60, z0 + d - 15); break;
      case 'belt': box(30, h, d - 30, metal, x1 - 15, y0 + h / 2, zc); for (let j = 0; j < 6; j++) cyl(4, 50, dark, x1 - 45, y0 + h * 0.2 + j * h * 0.12, z0 + 40 + j * (d - 90) / 5, 'x'); break;
      case 'mirror': { const o = box(8, h, d - 40, matFor('#dde6ee', 'metal'), x1 - 10, y0 + h / 2, zc); o.material = matFor('#dde6ee', 'metal'); break; }
      case 'led': box(w, 8, 18, matFor('#fff6d8', 'plain'), cx, yt - 4, z0 + d - 20); break;
    }
  }
}
// Render üçün: kənarları yumrulanmış qutu (kromka işığı tutur); tekstura ən böyük üzə proyeksiya olunur
function roundBoxGeo(sx, sy, sz) {
  const T = window.THREE, d = { x: sx, y: sy, z: sz }, th = ['x', 'y', 'z'].reduce((a, k) => d[k] < d[a] ? k : a, 'z');
  const A = th === 'x' ? sz : sx, B = th === 'y' ? sz : sy, t = d[th], r = Math.min(1.6, t / 4, A / 6, B / 6);
  const sh = new T.Shape(), a = A / 2 - r, b = B / 2 - r;
  sh.moveTo(-a, -b); sh.lineTo(a, -b); sh.lineTo(a, b); sh.lineTo(-a, b); sh.lineTo(-a, -b);
  const geo = new T.ExtrudeGeometry(sh, { depth: Math.max(0.2, t - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 2 });
  geo.translate(0, 0, -(t - 2 * r) / 2);
  if (th === 'x') geo.rotateY(Math.PI / 2); else if (th === 'y') geo.rotateX(-Math.PI / 2);
  return geo;
}
function boxMesh(sx, sy, sz, mat, gAx) {
  const T = window.THREE;
  const hq = V.hq && Math.min(sx, sy, sz) >= 3; gAx = gAx || longAx(sx, sy, sz);
  const key = (hq ? 'r' : '') + Math.round(sx * 2) + '|' + Math.round(sy * 2) + '|' + Math.round(sz * 2) + gAx;
  let g = V.geo.get(key);
  if (!g) {
    if (V.geo.size > 800) { V.geo.forEach(x => { x.geo.dispose(); x.edge.dispose(); }); V.geo.clear(); }
    const geo = woodUV(hq ? roundBoxGeo(sx, sy, sz) : new T.BoxGeometry(Math.max(0.5, sx), Math.max(0.5, sy), Math.max(0.5, sz)), gAx);
    g = { geo, edge: hq ? new T.BufferGeometry() : new T.EdgesGeometry(geo) };
    V.geo.set(key, g);
  }
  const m = new T.Mesh(g.geo, mat);
  m.add(new T.LineSegments(g.edge, V.lineMat));
  return m;
}
const texCache = new Map();
function grainMat(hex, dir) {
  const key = 'g' + hex + dir;
  if (matCache.has(key)) return matCache.get(key);
  const T = window.THREE, N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, N, N);
  if (dir === 'h') x.setTransform(0, 1, 1, 0, 0, 0);   // üfüqi tekstura: x və y yer dəyişir
  let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  // geniş yumşaq zolaqlar (taxtanın rəng dəyişməsi)
  for (let i = 0; i < 26; i++) { const p0 = rnd() * N, w = 10 + rnd() * 60; x.fillStyle = `rgba(${90 + rnd() * 40 | 0},${58 + rnd() * 25 | 0},28,${0.025 + rnd() * 0.06})`; x.fillRect(p0, 0, w, N); }
  // «katedral» qövsləri — palıdın tipik naxışı
  for (let c = 0; c < 1; c++) {
    const cx = N * (0.25 + 0.5 * c) + (rnd() - 0.5) * 120, top = rnd() * N;
    for (let k = 0; k < 9; k++) { const w = 14 + k * 13, h = 120 + k * 46; x.strokeStyle = `rgba(80,50,22,${0.03 + rnd() * 0.04})`; x.lineWidth = 1 + rnd() * 2.2; x.beginPath(); x.moveTo(cx - w, top + h * 2.2); x.quadraticCurveTo(cx - w * 0.9, top - h * 0.1 + k * 6, cx, top + k * 10); x.quadraticCurveTo(cx + w * 0.9, top - h * 0.1 + k * 6, cx + w, top + h * 2.2); x.stroke(); }
  }
  // uzun düz liflər
  for (let i = 0; i < 340; i++) {
    let px = rnd() * N; const a = 0.03 + rnd() * 0.12;
    x.strokeStyle = `rgba(${60 + rnd() * 40 | 0},${38 + rnd() * 22 | 0},16,${a})`; x.lineWidth = 0.35 + rnd() * 1.3;
    x.beginPath(); x.moveTo(px, 0);
    for (let y = 0; y <= N; y += 8) { px += (rnd() - 0.5) * 0.9 + Math.sin(y / 170 + i) * 0.25; x.lineTo(px, y); }
    x.stroke();
  }
  // məsamələr
  for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(60,38,18,${0.06 + rnd() * 0.14})`; x.fillRect(rnd() * N, rnd() * N, 0.8 + rnd() * 0.8, 3 + rnd() * 9); }
  const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = V.r ? Math.min(8, V.r.capabilities.getMaxAnisotropy()) : 1;
  const col = new T.Color(hex); col.convertSRGBToLinear();
  const m = new T.MeshStandardMaterial({ color: col, map: tex, roughness: 0.62 });
  matCache.set(key, m);
  return m;
}
// şüşənin görünüşü: rəng, şəffaflıq, kələ-kötürlük (lakobel — qeyri-şəffaf rəngli şüşə)
const GLASS_LOOK = { clear: ['#bfe3f0', 0.3, 0.05], frosted: ['#e8f1f4', 0.75, 0.6], tinted: ['#6c7a80', 0.55, 0.1], bronze: ['#9c7a55', 0.55, 0.08], graphite: ['#3c4146', 0.62, 0.08],
  satin: ['#eef3f4', 0.85, 0.75], fluted: ['#d5e9ef', 0.6, 0.35], pattern: ['#e3eef0', 0.72, 0.5] };
function glassMatFor(kind, col) {
  const key = 'glass-' + kind + (kind === 'lacobel' ? col || '' : '');
  if (matCache.has(key)) return matCache.get(key);
  const T = window.THREE, L = GLASS_LOOK[kind] || GLASS_LOOK.clear;
  // güzgü: tam metal material qarşısındakı tünd fonu əks etdirib qara görünürdü — kupe güzgüsü kimi bir az öz işığı (bütün modullarda: qapı, niş, penal)
  const m = kind === 'mirror' ? (c0 => new T.MeshStandardMaterial({ color: c0, metalness: 0.8, roughness: 0.16, envMapIntensity: 1.5, emissive: c0.clone().multiplyScalar(0.2) }))(new T.Color('#dfe6ec').convertSRGBToLinear())
    : kind === 'lacobel' ? new T.MeshStandardMaterial({ color: new T.Color(col || '#f4f4f0').convertSRGBToLinear(), metalness: 0.1, roughness: 0.12 })
    : new T.MeshStandardMaterial({ color: new T.Color(L[0]).convertSRGBToLinear(), transparent: true, opacity: L[1], roughness: L[2], metalness: 0.05 });
  matCache.set(key, m);
  return m;
}
// kupe hissəsi: güzgü (gümüşü / bürünc / qrafit tonlu) və ya şüşə (növünə görə)
function kupeGlassMat(q) {
  if (q.f !== 'mirror') return glassMatFor(q.gl || 'clear');
  // kupe güzgüsü: tam metal güzgü qarşısındakı tünd fonu əks etdirib qara görünür — bir az öz işığı və yumşaq əks
  const mt = q.mt || '', key = 'kmir-' + mt; if (matCache.has(key)) return matCache.get(key);
  const T = window.THREE, hex = mt === 'bronze' ? '#c29a74' : mt === 'graphite' ? '#7d838a' : '#dfe6ec', col = new T.Color(hex).convertSRGBToLinear();
  const m = new T.MeshStandardMaterial({ color: col, metalness: 0.8, roughness: 0.16, envMapIntensity: 1.5, emissive: col.clone().multiplyScalar(mt === 'graphite' ? 0.12 : 0.2) });
  matCache.set(key, m); return m;
}
function glassDoor(p) {
  const T = window.THREE, bx = p.box, gobj = new T.Group(), o = p.order || {};
  const gmat = glassMatFor(o.glass || 'clear', o.gcol);
  if (p.style === 'alu') {
    const pf = p.prof || {}, pw = pf.w === 45 ? 45 : 20, fm = matFor((E.PROF_COLORS.find(q => q[0] === pf.c) || E.PROF_COLORS[0])[2], 'metal');
    [[0, bx.sy / 2 - pw / 2, bx.sx, pw], [0, -bx.sy / 2 + pw / 2, bx.sx, pw], [-bx.sx / 2 + pw / 2, 0, pw, bx.sy], [bx.sx / 2 - pw / 2, 0, pw, bx.sy]].forEach(([x, y, w, h]) => { const m = boxMesh(w, h, bx.sz, fm); m.position.set(x, y, 0); gobj.add(m); });
    const gl = new T.Mesh(new T.BoxGeometry(bx.sx - 2 * pw + 4, bx.sy - 2 * pw + 4, 4), gmat); gl.userData.own = true; gobj.add(gl);
  } else {
    const gl = new T.Mesh(new T.BoxGeometry(bx.sx, bx.sy, bx.sz), gmat); gl.userData.own = true;
    gl.add(new T.LineSegments(new T.EdgesGeometry(gl.geometry), V.lineMat)); gl.children[0].userData.own = true;
    gobj.add(gl);
  }
  return gobj;
}
// zamok: sərbəst kənarda kiçik silindr (açar yeri) — pivot koordinatlarında
function addLock3D(p, pivot) {
  const L = p.lock; if (!L) return;
  const T = window.THREE, bx = p.box, px = p.hinge === 'L' ? bx.x : bx.x + bx.sx;
  const r = L.t === 'rfid' ? 18 : L.t === 'magnet' ? 0 : 10; if (!r) return;
  const geo = L.t === 'rfid' ? new T.BoxGeometry(30, 60, 6) : new T.CylinderGeometry(r, r, 6, 20); if (L.t !== 'rfid') geo.rotateX(Math.PI / 2);
  const m = new T.Mesh(geo, matFor(L.t === 'rfid' ? '#1d1e20' : '#c9cdd2', 'metal')); m.userData.own = true; m.userData.pkey = p.key;
  m.position.set(bx.x + L.u - px, L.v - bx.sy / 2, bx.sz + 3); pivot.add(m);
}
// CNC naxışı: qapının ön üzündə 6 mm-lik tünd yiv zolaqları (pivot koordinatlarında)
// qapıda güzgü (çöldə / içəridə) və pəncərə (çərçivə + arxadan şüşə / güzgü) — pivot koordinatlarında
function addGlaze3D(p, pivot, baseMat) {
  if (!p.mirror && !p.wins) return;
  const T = window.THREE, bx = p.box, pv = pivot.position, X = u => bx.x + u - pv.x, Y = v => bx.y + v - pv.y, Z = z => z - pv.z;
  const put = (m, x, y, z) => { m.position.set(x, y, z); m.userData.own = true; m.userData.pkey = p.key; pivot.add(m); return m; };
  if (p.mirror) { const M = p.mirror;
    put(new T.Mesh(new T.BoxGeometry(M.w, M.h, 4), kupeGlassMat({ f: 'mirror', mt: M.mt })), X(M.x0 + M.w / 2), Y(M.y0 + M.h / 2), Z(M.side === 'in' ? bx.z - 2 : bx.z + bx.sz + 2)); }
  if (p.wins) {
    // bütöv qapı gövdəsinin yerinə çərçivə (dikmələr + tirlər), pəncərədə şüşə görünür
    const empty = new T.BufferGeometry();
    pivot.children.slice().forEach(ch => ch.traverse(o => { if (o.isMesh || o.isLineSegments) { o.geometry = empty; o.raycast = () => {}; } }));
    const W = p.wins, f = W[0].x0, cz = Z(bx.z + bx.sz / 2), fr = (x0, y0, w, h) => { if (w > 0.5 && h > 0.5) put(boxMesh(w, h, bx.sz, baseMat), X(x0 + w / 2), Y(y0 + h / 2), cz); };
    fr(0, 0, f, bx.sy); fr(bx.sx - f, 0, f, bx.sy);
    let y = 0; W.forEach(q => { fr(f, y, bx.sx - 2 * f, q.y0 - y); y = q.y0 + q.h; }); fr(f, y, bx.sx - 2 * f, bx.sy - y);
    W.forEach(q => put(new T.Mesh(new T.BoxGeometry(q.gw, q.gh, 4), q.gl === 'mirror' ? kupeGlassMat({ f: 'mirror' }) : glassMatFor(q.gl)), X(q.x0 + q.w / 2), Y(q.y0 + q.h / 2), Z(bx.z + 3)));
  }
}
function addGrooves(p, pivot, baseMat) {
  addGlaze3D(p, pivot, baseMat);
  if (!p.ops || !p.ops.cnc) return;
  const T = window.THREE, bx = p.box, gw = 3, pos = [];
  const pv = pivot.position, z = bx.z + bx.sz + 0.5 - pv.z;
  E.cncPaths(p.ops.cnc, bx.sx, bx.sy).forEach(pp => {
    const pts = pp.closed ? pp.pts.concat([pp.pts[0]]) : pp.pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const [u0, v0] = pts[i], [u1, v1] = pts[i + 1], dx = u1 - u0, dy = v1 - v0, l = Math.hypot(dx, dy); if (l < 0.01) continue;
      const nx = -dy / l * gw, ny = dx / l * gw, ex = dx / l * gw, ey = dy / l * gw;
      const A = [u0 - ex + nx, v0 - ey + ny], B = [u0 - ex - nx, v0 - ey - ny], C = [u1 + ex - nx, v1 + ey - ny], D = [u1 + ex + nx, v1 + ey + ny];
      [A, B, C, A, C, D].forEach(([u, v]) => pos.push(bx.x + u - pv.x, bx.y + v - pv.y, z));
    }
  });
  if (!pos.length) return;
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const col = p.ops.cnc.gold ? new T.Color('#c9a03a') : (baseMat && baseMat.color ? baseMat.color.clone() : new T.Color('#888888')).multiplyScalar(0.55);
  const key = 'groove' + col.getHexString();
  let m = matCache.get(key);
  if (!m) { m = new T.MeshStandardMaterial({ color: col, roughness: 0.9, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); matCache.set(key, m); }
  const mesh = new T.Mesh(geo, m); mesh.userData.own = true; pivot.add(mesh);
}
// Tutacağın 3D modeli; parent — qapı pivotu (ox = pivotun x-i, oy, oz) və ya siyirmə qrupu (dünya koordinatı)
function addHandle3D(p, parent, ox, oy, oz) {
  const pl = p.handle; if (!pl || pl.off || pl.none) return;
  const T = window.THREE, M = pl.m, bx = p.box, mat = matFor(pl.col, pl.fin === 'white' || M.t === 'leather' ? 'body' : 'metal');
  const g = new T.Group(), X = bx.x + pl.u - ox, Y = bx.y + pl.v - oy, Z = bx.z + bx.sz - oz;
  const box = (sx, sy, sz, x, y, z) => { const m = boxMesh(sx, sy, sz, mat); m.position.set(x, y, z); g.add(m); };
  const cyl = (r, l, x, y, z, ax) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, l, 16), mat); m.userData.own = true; if (ax === 'x') m.rotation.z = Math.PI / 2; if (ax === 'z') m.rotation.x = Math.PI / 2; m.position.set(x, y, z); g.add(m); };
  const hz = pl.orient === 'h';
  if (M.full) box(bx.sx, 18, 22, bx.x + bx.sx / 2 - ox, bx.y + bx.sy - 9 - oy, Z + 4);
  else if (M.edge) { const top = pl.pos !== 'bottom'; box(pl.len, M.th, 24, X, (top ? bx.y + bx.sy + M.th / 2 - 4 : bx.y - M.th / 2 + 4) - oy, Z - 8); }
  else if (M.t === 'knob') { cyl(M.size / 2, 24, X, Y, Z + 12, 'z'); }
  else if (M.t === 'knobSq') box(M.size, M.size, 24, X, Y, Z + 12);
  else if (M.t === 'inset') box(hz ? pl.len : M.th, hz ? M.th : pl.len, 2, X, Y, Z + 1);
  else {
    const L = pl.len, th = M.th, d = M.t === 'shell' ? 14 : 30;
    if (M.t === 'bar') cyl(th / 2, L, X, Y, Z + d, hz ? 'x' : 'y');
    else box(hz ? L : th, hz ? th : L, M.t === 'flat' ? 8 : th, X, Y, Z + d);
    if (M.t !== 'shell') (M.cc ? [-M.cc / 2, M.cc / 2] : [0]).forEach(o => box(8, 8, d, hz ? X + o : X, hz ? Y : Y + o, Z + d / 2));
  }
  parent.add(g);
}
// Mebel ayağı: torna formaları Lathe ilə, ceyran ayaq çarpaz siluyetlə, hairpin metal çubuqla
function legMesh(style, h, d, fin, bodyCol) {
  const T = window.THREE, F = E.LEG_FIN[fin] || {}, col = F.color || bodyCol || '#b48a5f', mat = F.metal ? metalMat(fin) : surfMat(fin === 'body' ? { color: col } : { color: col, grain: ['oak', 'walnut', 'wenge'].includes(fin) }), g = new T.Group();
  const add = (geo, x, y, z) => { const m = new T.Mesh(geo, mat); m.userData.own = true; m.castShadow = true; m.position.set(x || 0, y || 0, z || 0); g.add(m); return m; };
  const half = E.legHalf(style, h, d);
  if (half) add(new T.LatheGeometry(half.map(([x, y]) => new T.Vector2(Math.max(0.3, x), y)), 28));
  else if (style === 'cabriole') {
    const sh = new T.Shape(); E.legSil(style, h, d).forEach(([x, y], i) => { if (i) sh.lineTo(x, y); else sh.moveTo(x, y); });
    [0, Math.PI / 2].forEach(ry => { const geo = new T.ExtrudeGeometry(sh, { depth: d * 0.55, bevelEnabled: true, bevelThickness: d * 0.08, bevelSize: d * 0.06, bevelSegments: 2 }); geo.translate(0, 0, -d * 0.275); const m = add(geo); m.rotation.y = ry; });
  } else if (style === 'hairpin') {
    const rr = Math.max(4, d * 0.09);
    [-1, 1].forEach(sg => { const path = new T.LineCurve3(new T.Vector3(sg * d * 0.45, h, 0), new T.Vector3(0, d * 0.15, 0)); add(new T.TubeGeometry(path, 4, rr, 8, false)); });
    add(new T.SphereGeometry(rr * 1.3, 10, 8), 0, d * 0.15, 0);
  } else if (style === 'square') {
    const geo = new T.CylinderGeometry(d / Math.SQRT2, d * 0.7 / Math.SQRT2, h, 4, 1); geo.rotateY(Math.PI / 4); geo.translate(0, h / 2, 0); add(geo);
  } else { const geo = new T.BoxGeometry(d, h, d); geo.translate(0, h / 2, 0); add(geo); }
  return g;
}
// parça detalı (pufik, döşək, yumşaq panel): yumru kənarlı, tutqun parça materialı; eko-dəri bir az parlaq
function softMesh(p) {
  const T = window.THREE, F = p.free, s0 = p.soft, w = s0.w, h = s0.h, d = s0.d, bv = Math.max(2, Math.min(18, d / 3, w / 6, h / 6)), r = Math.max(1, Math.min(30, (w - 2 * bv) / 4, (h - 2 * bv) / 4));
  const sh = new T.Shape(), x0 = -w / 2 + bv, y0 = -h / 2 + bv, x1 = w / 2 - bv, y1 = h / 2 - bv;
  sh.moveTo(x0 + r, y0); sh.lineTo(x1 - r, y0); sh.quadraticCurveTo(x1, y0, x1, y0 + r); sh.lineTo(x1, y1 - r); sh.quadraticCurveTo(x1, y1, x1 - r, y1); sh.lineTo(x0 + r, y1); sh.quadraticCurveTo(x0, y1, x0, y1 - r); sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0);
  const geo = new T.ExtrudeGeometry(sh, { depth: Math.max(1, d - 2 * bv), bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 4, curveSegments: 6 });
  geo.translate(0, 0, -(d - 2 * bv) / 2); geo.computeVertexNormals();
  const key = 'fab' + s0.t + s0.c; let m = matCache.get(key);
  if (!m) { const P = { color: new T.Color(s0.c).convertSRGBToLinear(), envMapIntensity: 0.25, roughness: s0.t === 'eko' ? 0.55 : 0.95, metalness: 0 }; m = new T.MeshStandardMaterial(P); matCache.set(key, m); }
  const mesh = new T.Mesh(geo, m); mesh.userData.own = true; mesh.userData.pkey = p.key; mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.position.set(F.c.x, F.c.y, F.c.z); mesh.rotation.y = F.rot; return mesh;
}
function freeMesh(p, mat) {
  const T = window.THREE, F = p.free, sh = new T.Shape();
  let geo;
  if (p.rp === 'round' && F.plane === 'xy') {   // yarımdairə reyka: en kəsiyi — arxası düz, önü yumru
    const us = F.loop.map(q => q[0]), vs = F.loop.map(q => q[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    const w = u1 - u0, d = F.depth, N = 16;
    sh.moveTo(u0, d / 2); for (let i = 0; i <= N; i++) { const a = Math.PI - i / N * Math.PI, x = (u0 + u1) / 2 + Math.cos(a) * w / 2; sh.lineTo(x, d / 2 - Math.max(0.12, Math.sin(a)) * d); } sh.lineTo(u1, d / 2); sh.closePath();
    geo = new T.ExtrudeGeometry(sh, { depth: v1 - v0, bevelEnabled: false, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2); geo.translate(0, v0, 0);
  } else {
    F.loop.forEach(([u, v], i) => { if (i) sh.lineTo(u, v); else sh.moveTo(u, v); });
    (F.holes || []).forEach(h => { const hp = new T.Path(); h.forEach(([u, v], i) => { if (i) hp.lineTo(u, v); else hp.moveTo(u, v); }); sh.holes.push(hp); });   // daş üstlükdə çanaq və kran deşikləri
    geo = new T.ExtrudeGeometry(sh, { depth: F.depth, bevelEnabled: false, curveSegments: 1 });
    geo.translate(0, 0, -F.depth / 2);
  }
  if (F.plane === 'xz') geo.rotateX(Math.PI / 2); else if (F.plane === 'zy') geo.rotateY(-Math.PI / 2);
  if (!p.metal) { geo.computeBoundingBox(); const bb = geo.boundingBox; woodUV(geo, longAx(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z)); }
  const m = new T.Mesh(geo, mat); m.userData.own = true; m.userData.pkey = p.key;
  const ln = new T.LineSegments(new T.EdgesGeometry(geo, 25), V.lineMat); ln.userData.own = true; m.add(ln);
  m.position.set(F.c.x, F.c.y, F.c.z); m.rotation.y = F.rot; m.castShadow = true; m.receiveShadow = true;
  return m;
}
function shapeMesh(p, mat) {
  const T = window.THREE, bx = p.box, o = p.ops, ax = E.partAxes(p), L = p.L, Wd = p.Wd;
  const sh = new T.Shape();
  E.partOutline(L, Wd, o).forEach(c => { if (c[0] === 'M') sh.moveTo(c[1], c[2]); else if (c[0] === 'L') sh.lineTo(c[1], c[2]); else sh.absarc(c[1], c[2], c[3], c[4], c[5], false); });
  (o.holes || []).forEach(h => { const hp = new T.Path(); hp.absarc(h.u, h.v, h.d / 2, 0, Math.PI * 2, true); sh.holes.push(hp); });
  const thick = { x: bx.sx, y: bx.sy, z: bx.sz }[ax.th];
  const geo = new T.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false, curveSegments: 20 });
  const unit = k => new T.Vector3(k === 'x' ? 1 : 0, k === 'y' ? 1 : 0, k === 'z' ? 1 : 0);
  const U = unit(ax.uAx), Vd = ax.vAx === 'x' ? unit('x') : unit(ax.vAx).multiplyScalar(-1), Th = unit(ax.th);
  const org = new T.Vector3(bx.x, bx.y, bx.z);
  if (ax.vAx === 'z') org.z = bx.z + bx.sz; else if (ax.vAx === 'y') org.y = bx.y + bx.sy;
  const m4 = new T.Matrix4().makeBasis(U, Vd, Th).setPosition(org);
  geo.applyMatrix4(m4);
  if (m4.determinant() < 0) { const idx = geo.index; if (idx) { for (let i = 0; i < idx.count; i += 3) { const t0 = idx.getX(i); idx.setX(i, idx.getX(i + 2)); idx.setX(i + 2, t0); } } else { const pos = geo.attributes.position, nrm = geo.attributes.normal; for (let i = 0; i < pos.count; i += 3) { for (const at of [pos, nrm]) { if (!at) continue; const t = [at.getX(i), at.getY(i), at.getZ(i)]; at.setXYZ(i, at.getX(i + 2), at.getY(i + 2), at.getZ(i + 2)); at.setXYZ(i + 2, t[0], t[1], t[2]); } } } }
  geo.computeVertexNormals(); woodUV(geo, ax.uAx);
  const mesh = new T.Mesh(geo, mat);
  const ln = new T.LineSegments(new T.EdgesGeometry(geo, 30), V.lineMat);
  ln.userData.own = true; mesh.userData.own = true; mesh.add(ln);
  return mesh;
}
// mətbəx avadanlığının sadə 3D görüntüsü: eyni olması vacib deyil — yeri boş qalmasın
function kapp3D(g, q) {
  const T = window.THREE, C0 = (E.KAPP_COL[q.col] || E.KAPP_COL.inox).c, mk = q.col === 'inox' ? 'metal' : 'plain', dk = '#1d1f22', st = '#9aa0a6';
  const box = (w, h, d, x, y, z, c, k) => { const m = new T.Mesh(new T.BoxGeometry(Math.max(1, w), Math.max(1, h), Math.max(1, d)), matFor(c, k || 'plain')); m.position.set(x, y, z); m.userData.own = true; m.castShadow = true; g.add(m); return m; };
  const cyl = (r, h, x, y, z, c, k) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 20), matFor(c, k || 'plain')); m.position.set(x, y, z); m.userData.own = true; g.add(m); return m; };
  const { x, y, z, w, h, d } = q, cx = x + w / 2, fz = z + d;
  if (q.t === 'led') { const m = new T.Mesh(new T.BoxGeometry(Math.max(1, w), Math.max(1, h), Math.max(1, d)), new T.MeshBasicMaterial({ color: '#ffd84d' })); m.position.set(cx, y + h / 2, z + d / 2); m.userData.own = true; g.add(m);
    const gl = new T.Mesh(new T.PlaneGeometry(Math.max(1, w), 480), new T.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.22, depthWrite: false })); gl.position.set(cx, y - 240, 3); gl.userData.own = true; g.add(gl); return; }   // LED zolağı və divarda işıq ləkəsi
  if (q.t === 'fridge') { box(w, h, d, cx, y + h / 2, z + d / 2, C0, mk); if (q.doors === 2) box(w - 4, 6, 2, cx, y + h * 0.36, fz + 1, '#55585c');
    box(14, h * 0.3, 20, x + w - 40, y + h * 0.6, fz + 12, st, 'metal'); if (q.doors === 2) box(14, h * 0.16, 20, x + w - 40, y + h * 0.2, fz + 12, st, 'metal'); }
  else if (q.t === 'oven') { box(w, h, d, cx, y + h / 2, z + d / 2, C0, mk); box(w - 80, h * 0.56, 2, cx, y + h * 0.4, fz + 1, dk); box(w - 20, h * 0.14, 2, cx, y + h * 0.89, fz + 1, '#3a3c40'); box(w - 120, 12, 18, cx, y + h * 0.76, fz + 12, st, 'metal'); }
  else if (q.t === 'mw') { box(w, h, d, cx, y + h / 2, z + d / 2, C0, mk); box(w * 0.62, h * 0.7, 2, x + w * 0.36, y + h / 2, fz + 1, dk); box(w * 0.22, h * 0.7, 2, x + w * 0.83, y + h / 2, fz + 1, '#3a3c40'); }
  else if (q.t === 'dw') { box(w, h, d, cx, y + h / 2, z + d / 2, C0, mk); box(w - 20, 50, 2, cx, y + h - 35, fz + 1, '#3a3c40'); }
  else if (q.t === 'wm') { box(w, h, d, cx, y + h / 2, z + d / 2, C0, mk); box(w - 20, 90, 2, cx, y + h - 55, fz + 1, '#3a3c40'); const r0 = Math.min(w, h) * 0.32, cy = y + h * 0.45;
    const d1 = cyl(r0, 6, cx, cy, fz + 3, '#9aa0a6', 'metal'); d1.rotation.x = Math.PI / 2; const d2 = cyl(r0 * 0.78, 8, cx, cy, fz + 5, '#25282c'); d2.rotation.x = Math.PI / 2; }
  else if (q.t === 'hob') { box(w, 6, d, cx, y + 3, z + d / 2, '#111214');
    [[0.27, 0.3], [0.73, 0.3], [0.27, 0.72], [0.73, 0.72]].forEach(([fx, fzz], i) => { const px = x + w * fx, pz = z + d * fzz;
      if (q.gas) { cyl(i === 2 ? 48 : 38, 12, px, y + 12, pz, '#4a4d52', 'metal'); cyl(16, 6, px, y + 21, pz, '#1a1a1a'); } else cyl(i === 2 ? 90 : 70, 1, px, y + 6.6, pz, '#3b2c2c'); }); }
  else if (q.t === 'sink') { box(w, 5, d, cx, y + 2.5, z + d / 2, C0, 'metal'); box(w * 0.5, 2, d - 90, x + w * 0.3, y + 5.5, z + d / 2, '#7f858c', 'metal');
    const fx = x + w * 0.3, fzz = z + 35; cyl(14, 260, fx, y + 130, fzz, '#b9bec4', 'metal'); box(22, 22, 180, fx, y + 250, fzz + 90, '#b9bec4', 'metal'); }
  else if (q.t === 'hood') {
    if (q.k === 'built') { box(w, h, d, cx, y + h / 2, z + d / 2, C0, mk); box(w - 20, 4, d - 60, cx, y + 1, z + d / 2 - 10, '#55585c'); return; }
    const ch = Math.min(160, h), cw = Math.min(280, w * 0.45);
    box(cw, h - ch, 220, cx, y + ch + (h - ch) / 2, z + 110, C0, mk);
    if (q.k === 'incline') { const m = box(w, 420, 50, cx, y + 210, z + d - 120, dk); m.rotation.x = -0.45; box(w, ch, 220, cx, y + ch / 2 + 300, z + 110, C0, mk); }
    else { box(w, 40, d, cx, y + 20, z + d / 2, C0, mk); box(w * 0.7, ch - 40, d * 0.75, cx, y + 40 + (ch - 40) / 2, z + d * 0.375, C0, mk); }
  }
}
/* ================= Moydadır: daş üstlük, çanaq, kran, güzgü (3D) ================= */
// daş teksturası: əsas rəng, yumşaq ləkələr, damarlar (travertin — laylar, beton — xırda nöqtələr); 1 təkrar ≈ 1800 mm
function stoneMat(st) {
  const key = 'stone:' + st.c + ':' + st.k; if (matCache.has(key)) return matCache.get(key);
  const T = window.THREE, info = makeTex(key, (x, N, r) => {
    x.fillStyle = st.col; x.fillRect(0, 0, N, N);
    const dark = parseInt(st.col.slice(1, 3), 16) < 110;
    for (let i = 0; i < 60; i++) { const gx = r() * N, gy = r() * N, g2 = x.createRadialGradient(gx, gy, 0, gx, gy, 30 + r() * 140); const c0 = dark ? '255,255,255' : '90,85,80'; g2.addColorStop(0, `rgba(${c0},${0.03 + r() * 0.05})`); g2.addColorStop(1, `rgba(${c0},0)`); x.fillStyle = g2; x.fillRect(0, 0, N, N); }
    if (st.c === 'travertine') { for (let i = 0; i < 70; i++) { const y = r() * N; x.strokeStyle = `rgba(120,95,60,${0.08 + r() * 0.2})`; x.lineWidth = 0.6 + r() * 3; x.beginPath(); x.moveTo(0, y); for (let s = 0; s <= N; s += 32) x.lineTo(s, y + Math.sin(s / 60 + i) * 3 * r()); x.stroke(); }
      for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(110,90,60,${0.1 + r() * 0.2})`; x.fillRect(r() * N, r() * N, 2 + r() * 12, 1 + r() * 2.5); } }
    else if (st.c === 'concrete') { for (let i = 0; i < 2400; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,40,40'},${r() * 0.09})`; const s = 1 + r() * 4; x.fillRect(r() * N, r() * N, s, s); } }
    if (st.vein) { x.lineCap = 'round'; x.lineJoin = 'round'; const vc = st.vein, rgb = [1, 3, 5].map(i => parseInt(vc.slice(i, i + 2), 16)).join(',');
      const nV = st.c === 'statuario' ? 7 : st.c === 'calacatta' ? 9 : 14;
      for (let v = 0; v < nV; v++) { let px = r() * N, py = r() * N, ang = (r() - 0.5) * 1.2 + (r() < 0.5 ? 0 : Math.PI);
        const main = r() < 0.4, wd = main ? 2 + r() * (st.c === 'statuario' ? 7 : 4) : 0.5 + r() * 1.5;
        for (let s = 0; s < 22; s++) { const nx = px + Math.cos(ang) * 30, ny = py + Math.sin(ang) * 30; ang += (r() - 0.5) * 0.9;
          x.strokeStyle = `rgba(${rgb},${(main ? 0.35 : 0.18) + r() * 0.3})`; x.lineWidth = wd * (0.5 + r()); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo((px + nx) / 2 + (r() - 0.5) * 14, (py + ny) / 2 + (r() - 0.5) * 14, nx, ny); x.stroke();
          if (r() < 0.12) { x.lineWidth = wd * 0.4; x.beginPath(); x.moveTo(nx, ny); x.lineTo(nx + (r() - 0.5) * 90, ny + (r() - 0.5) * 90); x.stroke(); }
          px = (nx + N) % N; py = (ny + N) % N; } } }
  }, 1800, 1800);
  const t = info.tex.clone(); t.needsUpdate = true; t.repeat.set(0.5, 0.5);
  const m = new T.MeshStandardMaterial({ map: t, roughness: st.k === 'kgr' ? 0.32 : 0.22, metalness: 0, envMapIntensity: 0.7 }); matCache.set(key, m); return m;
}
// çanaq: dairəvi / oval — tornalanmış kasa (oval — z üzrə sıxılır), düzbucaqlı / kvadrat — divarları və dibi
function basinMesh(p, stoneP) {
  const T = window.THREE, B = p.basin, F = p.free, w = B.w, d = B.d, h = B.h, gr = new T.Group();
  const col = B.col || '#f6f6f3', dark = parseInt(col.slice(1, 3), 16) < 90;
  const mat = stoneP ? stoneMat(stoneP.stone) : new T.MeshStandardMaterial({ color: new T.Color(col).convertSRGBToLinear(), roughness: dark ? 0.55 : 0.12, metalness: 0, envMapIntensity: 0.8, side: T.DoubleSide });
  if (!stoneP) mat.userData.own = true;
  const add = (geo, m) => { const ms = new T.Mesh(geo, m); ms.castShadow = true; ms.receiveShadow = true; ms.userData.own = true; ms.userData.pkey = p.key; gr.add(ms); return ms; };
  const wall = B.bt === 'vessel' ? 7 : 6;
  if (B.bs === 'round' || B.bs === 'oval') {
    const r = w / 2, pts = B.bt === 'vessel' ? [[0, 0], [r * 0.42, 0], [r * 0.6, h * 0.08], [r * 0.84, h * 0.34], [r * 0.97, h * 0.72], [r, h], [r - wall, h], [r * 0.95 - wall, h * 0.72], [r * 0.82 - wall, h * 0.36], [r * 0.58 - wall, h * 0.14], [0, h * 0.1]]
      : [[0, 0], [r * 0.5, 0], [r * 0.78, h * 0.2], [r * 0.95, h * 0.6], [r, h], [r - wall, h], [r * 0.93 - wall, h * 0.6], [r * 0.75 - wall, h * 0.22], [r * 0.48 - wall, wall], [0, wall]];
    const geo = new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(Math.max(0, a), b)), 48); geo.scale(1, 1, d / w); geo.translate(0, -h / 2, 0);
    if (stoneP) woodUV(geo, 'x'); add(geo, mat);
  } else {
    const rr = (W2, D2, R) => { const s = new T.Shape(), x0 = -W2 / 2, y0 = -D2 / 2; R = Math.min(R, W2 / 2 - 1, D2 / 2 - 1);
      s.moveTo(x0 + R, y0); s.lineTo(x0 + W2 - R, y0); s.absarc(x0 + W2 - R, y0 + R, R, -Math.PI / 2, 0); s.lineTo(x0 + W2, y0 + D2 - R); s.absarc(x0 + W2 - R, y0 + D2 - R, R, 0, Math.PI / 2);
      s.lineTo(x0 + R, y0 + D2); s.absarc(x0 + R, y0 + D2 - R, R, Math.PI / 2, Math.PI); s.lineTo(x0, y0 + R); s.absarc(x0 + R, y0 + R, R, Math.PI, Math.PI * 1.5); return s; };
    const R0 = Math.min(40, w / 4, d / 4), outer = rr(w, d, R0), inner = rr(w - 2 * wall, d - 2 * wall, Math.max(2, R0 - wall));
    const hp = new T.Path(inner.getPoints(8).reverse()); outer.holes.push(hp);
    const wg = new T.ExtrudeGeometry(outer, { depth: h, bevelEnabled: false, curveSegments: 8 }); wg.rotateX(-Math.PI / 2); wg.translate(0, -h / 2, 0); if (stoneP) woodUV(wg, 'x'); add(wg, mat);
    const bg = new T.ExtrudeGeometry(rr(w - 2 * wall + 1, d - 2 * wall + 1, Math.max(2, R0 - wall)), { depth: wall, bevelEnabled: false, curveSegments: 8 }); bg.rotateX(-Math.PI / 2); bg.translate(0, -h / 2, 0); if (stoneP) woodUV(bg, 'x'); add(bg, mat);
  }
  // drenaj qapağı
  const dr = add(new T.CylinderGeometry(19, 19, 3, 20), metalMat('chrome')); dr.position.set(0, -h / 2 + (B.bt === 'vessel' ? h * 0.1 : wall) + 1.5, 0);
  gr.position.set(F.c.x, F.c.y, F.c.z); return gr;
}
// güzgü: mühit əksi zəif olan səhnədə də açıq görünsün — yumşaq diaqonal əks (kanvas)
function vanMirrorMat() {
  if (matCache.has('vanMirror')) return matCache.get('vanMirror');
  const T = window.THREE, info = makeTex('vanMirror', (x, N) => { const g2 = x.createLinearGradient(0, N, N, 0); g2.addColorStop(0, '#9fadb6'); g2.addColorStop(0.45, '#dfe7ec'); g2.addColorStop(0.55, '#f4f8fa'); g2.addColorStop(1, '#b4c1c9'); x.fillStyle = g2; x.fillRect(0, 0, N, N); }, 1200, 1200);
  const t = info.tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  const m = new T.MeshStandardMaterial({ map: t, metalness: 0.15, roughness: 0.08, envMapIntensity: 1.2 }); m.userData.vanMirror = true; matCache.set('vanMirror', m); return m;
}
// kran, güzgü, dəsmal borusu, LED zolaq — konstruksiyanın koordinatında (b.origin çıxılır)
function vanDeco3D(g, b) {
  const T = window.THREE, o = b.origin || { x: 0, y: 0, z: 0 };
  const add = (geo, m, x, y, z, grp) => { const ms = new T.Mesh(geo, m); ms.position.set(x, y, z); ms.castShadow = true; ms.userData.own = true; ms.userData.deco = true; (grp || g).add(ms); return ms; };
  const grpAt = (x, y, z) => { const q = new T.Group(); q.position.set(x - o.x, y - o.y, z - o.z); q.userData.deco = true; g.add(q); return q; };
  const shapeOf = (sh, w, h, inflate) => { const s = new T.Shape(), a = inflate || 0, W2 = w / 2 + a, H2 = h / 2 + a;
    if (sh === 'round') { s.absarc(0, 0, W2, 0, Math.PI * 2, false); return s; }
    if (sh === 'arch') { s.moveTo(-W2, -H2); s.lineTo(W2, -H2); s.lineTo(W2, H2 - W2); s.absarc(0, H2 - W2, W2, 0, Math.PI, false); s.lineTo(-W2, -H2); return s; }
    if (sh === 'pill') { s.moveTo(-W2, -H2 + W2); s.absarc(0, -H2 + W2, W2, Math.PI, Math.PI * 2, false); s.lineTo(W2, H2 - W2); s.absarc(0, H2 - W2, W2, 0, Math.PI, false); s.lineTo(-W2, -H2 + W2); return s; }
    const R = 20 + a; s.moveTo(-W2 + R, -H2); s.lineTo(W2 - R, -H2); s.absarc(W2 - R, -H2 + R, R, -Math.PI / 2, 0); s.lineTo(W2, H2 - R); s.absarc(W2 - R, H2 - R, R, 0, Math.PI / 2); s.lineTo(-W2 + R, H2); s.absarc(-W2 + R, H2 - R, R, Math.PI / 2, Math.PI); s.lineTo(-W2, -H2 + R); s.absarc(-W2 + R, -H2 + R, R, Math.PI, Math.PI * 1.5); return s; };
  (b.cab.gen.t === 'tru' ? E.truDeco(b.cab.gen) : b.cab.gen.t === 'lau' ? E.lauDeco(b.cab.gen) : b.cab.gen.t === 'bed' ? E.bedDeco(b.cab.gen) : E.vanDeco(b.cab.gen)).forEach(d => {
    if (d.t === 'appl') { lauAppl3D(T, add, grpAt, d); return; }
    if (d.t === 'bed') { bed3D(T, add, grpAt, d); return; }
    if (d.t === 'sink') { const q = grpAt(d.x, d.y, d.z), st = metalMat('chrome'), dk = new T.MeshStandardMaterial({ color: 0x6f747a, metalness: 0.8, roughness: 0.35 }); dk.userData.own = true;
      add(new T.BoxGeometry(d.w + 40, 2, d.d + 40), st, 0, 1, 0, q); add(new T.BoxGeometry(d.w, 3, d.d), dk, 0, 1.5, 0, q);
      const dr = add(new T.CylinderGeometry(22, 22, 4, 20), st, 0, 3, d.d / 2 - 70, q); return; }
    if (d.t === 'rack') { const q = grpAt(d.x, d.y, 0), fm2 = metalMat(d.fin || 'chrome');
      [-1, 1].forEach(s0 => { add(new T.BoxGeometry(20, d.h, 20), fm2, s0 * d.w / 2, d.h / 2, 10, q); const arm = add(new T.BoxGeometry(14, 14, d.d), fm2, s0 * d.w / 2, d.h - 7, d.d / 2, q); });
      for (let k = 0; k < 6; k++) { const r = add(new T.CylinderGeometry(5, 5, d.w, 10), fm2, 0, d.h - 7 - k * 5, 40 + k * (d.d - 60) / 5, q); r.rotation.z = Math.PI / 2; }
      return; }
    const fm = metalMat(d.fin || 'chrome');
    if (d.t === 'faucet') { const q = grpAt(d.x, d.y, d.z);
      if (d.ft === 'wall') { const pl = add(new T.CylinderGeometry(32, 32, 8, 24), fm, 0, 0, 4, q); pl.rotation.x = Math.PI / 2;
        const sp = add(new T.CylinderGeometry(11, 11, d.reach, 16), fm, 0, 0, d.reach / 2, q); sp.rotation.x = Math.PI / 2;
        add(new T.BoxGeometry(10, 10, 60), fm, 0, 70, 34, q); const kn = add(new T.CylinderGeometry(22, 22, 14, 20), fm, 0, 70, 8, q); kn.rotation.x = Math.PI / 2; }
      else { const Hh = d.ft === 'tall' ? 290 : 170;
        add(new T.CylinderGeometry(24, 26, 16, 24), fm, 0, 8, 0, q); add(new T.CylinderGeometry(15, 15, Hh, 20), fm, 0, Hh / 2 + 16, 0, q);
        const sp = add(new T.CylinderGeometry(11, 11, d.reach, 16), fm, 0, Hh + 6, d.reach / 2, q); sp.rotation.x = Math.PI / 2;
        add(new T.CylinderGeometry(9, 11, 24, 14), fm, 0, Hh - 6, d.reach - 6, q);
        const lv = add(new T.BoxGeometry(9, 9, 70), fm, 0, Hh - 40, -32, q); lv.rotation.x = -0.35; }
    } else if (d.t === 'bulb') { const q = grpAt(d.x, d.y, d.z), bm = new T.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffe2a8, emissiveIntensity: 0.9, roughness: 0.3 }); bm.userData.own = true;
      const base = add(new T.CylinderGeometry(14, 14, 22, 14), metalMat(b.cab.gen.ff || 'chrome'), 0, 0, -12, q); base.rotation.x = Math.PI / 2; add(new T.SphereGeometry(24, 16, 12), bm, 0, 0, 10, q);
    } else if (d.t === 'mirror') { const q = grpAt(d.x, d.y + d.h / 2, d.z); if (d.ry) q.rotation.y = d.ry;
      const mg = new T.ExtrudeGeometry(shapeOf(d.sh, d.w, d.h), { depth: 5, bevelEnabled: false, curveSegments: 40 }); { mg.computeBoundingBox(); const bb = mg.boundingBox, P2 = mg.attributes.position, uv = new Float32Array(P2.count * 2); for (let i = 0; i < P2.count; i++) { uv[i * 2] = (P2.getX(i) - bb.min.x) / (bb.max.x - bb.min.x); uv[i * 2 + 1] = (P2.getY(i) - bb.min.y) / (bb.max.y - bb.min.y); } mg.setAttribute('uv', new T.BufferAttribute(uv, 2)); }
      add(mg, vanMirrorMat(), 0, 0, 2, q);
      if (d.led) { const hm = new T.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.55 }); hm.userData.own = true; add(new T.ShapeGeometry(shapeOf(d.sh, d.w, d.h, 28), 40), hm, 0, 0, 0.6, q); }
      else if (d.sh !== 'rect') add(new T.ExtrudeGeometry(shapeOf(d.sh, d.w, d.h, 7), { depth: 4, bevelEnabled: false, curveSegments: 40 }), metalMat(b.cab.gen.ff || 'black'), 0, 0, 0, q);
    } else if (d.t === 'bar') { const q = grpAt((d.x0 + d.x1) / 2, d.y, d.z), L = d.x1 - d.x0;
      const r = add(new T.CylinderGeometry(9, 9, L - 40, 16), fm, 0, 0, 0, q); r.rotation.z = Math.PI / 2;
      [-1, 1].forEach(s => { const a = add(new T.CylinderGeometry(7, 7, 40, 12), fm, s * (L / 2 - 20), 0, -20, q); a.rotation.x = Math.PI / 2; });
    } else if (d.t === 'led') { const lm = new T.MeshBasicMaterial({ color: 0xfff1cf }); lm.userData.own = true; const q = grpAt((d.x0 + d.x1) / 2, d.y, d.z); add(new T.BoxGeometry(d.x1 - d.x0, 3, 10), lm, 0, 0, 0, q); }
  });
}
// yataq: çərçivə, döşək, yorğan, yastıqlar (yalnız görüntü, hesaba düşmür)
function bed3D(T, add, grpAt, d) {
  const mk = (c, o) => { const m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85, metalness: 0 }, o || {})); m.userData.own = true; return m; };
  const q = grpAt(d.x, 0, d.z), W = d.w, L = d.l, mh = d.h, fh = Math.max(120, mh - 220), fr = mk(d.fc || '#c9c1b4'), mat = mk('#f4f2ee'), duv = mk('#e6e1d8'), pil = mk('#fbfaf7');
  add(new T.BoxGeometry(W + 40, fh - 60, L + 20), fr, 0, 60 + (fh - 60) / 2, 10, q);   // çərçivə
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(new T.BoxGeometry(40, 60, 40), mk('#3a3632'), sx * (W / 2 - 20), 30, sz * (L / 2 - 30) + 10, q));
  add(new T.BoxGeometry(W, mh - fh, L - 10), mat, 0, fh + (mh - fh) / 2, 5, q);   // döşək
  add(new T.BoxGeometry(W + 30, 40, L * 0.62), duv, 0, mh + 15, L * 0.19 + 5, q);   // yorğan
  const n = W > 1300 ? 2 : 1, pw = Math.min(650, (W - 80) / n);
  for (let i = 0; i < n; i++) { const p = add(new T.BoxGeometry(pw, 110, 380), pil, (i - (n - 1) / 2) * (pw + 30), mh + 60, -L / 2 + 230, q); p.rotation.x = -0.25; }
  if (d.hb) add(new T.BoxGeometry(W + 40, 1000 - 60, 80), fr, 0, 60 + (1000 - 60) / 2, -L / 2 - 30, q);   // çarpayının öz başlığı
}
// çamaşırxana: paltaryuyan / quruducu — ağ korpus, idarə paneli, dairəvi qapı (yalnız görüntü, hesaba düşmür)
function lauAppl3D(T, add, grpAt, d) {
  const mk = (c, o) => { const m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.45, metalness: 0.05 }, o || {})); m.userData.own = true; return m; };
  const body = mk(0xf4f4f2), panel = mk(0xe6e7e8), dark = mk(0x2a2d31, { roughness: 0.3 }), glass = mk(d.k === 'dryer' ? 0x3b4048 : 0x5b6b78, { transparent: true, opacity: 0.85, roughness: 0.1, metalness: 0.3 }), ring = metalMat(d.fin || 'chrome');
  const q = grpAt(d.x, d.y, d.z - d.d), W = d.w, H = d.h, D = d.d;
  add(new T.BoxGeometry(W, H, D - 20), body, 0, H / 2, (D - 20) / 2, q);
  add(new T.BoxGeometry(W - 6, 110, 6), panel, 0, H - 60, D - 17, q);                                 // idarə paneli
  add(new T.BoxGeometry(150, 60, 6), dark, -W / 2 + 110, H - 60, D - 14, q);                        // dispenser / ekran
  const kn = add(new T.CylinderGeometry(26, 26, 18, 24), ring, W / 2 - 150, H - 60, D - 8, q); kn.rotation.x = Math.PI / 2;
  add(new T.BoxGeometry(90, 26, 4), dark, W / 2 - 60, H - 60, D - 13, q);
  const cy = H - 120 - (H - 120) / 2 + 10, R = Math.min(W, H) * 0.3;
  const tor = add(new T.TorusGeometry(R, 22, 14, 40), ring, 0, cy, D - 6, q);
  const gl = add(new T.CylinderGeometry(R - 14, R - 14, 10, 40), glass, 0, cy, D - 6, q); gl.rotation.x = Math.PI / 2;
  if (d.k === 'dryer') add(new T.BoxGeometry(W - 120, 40, 4), panel, 0, 60, D - 18, q);              // quruducu: kondensat qabı
  add(new T.BoxGeometry(W - 30, 40, 4), mk(0xd9dadb), 0, 22, D - 18, q);
}
// Dəhliz dolabı: asılqan borusu (xrom), qarmaqlar (tutacaq rəngində), nişdə güzgü — yalnız görüntü, hesab engine-dədir
function hallDeco3D(g, b) {
  const T = window.THREE, o = b.origin || { x: 0, y: 0, z: 0 }, hf = (b.cab.handle && E.LEG_FIN[b.cab.handle.fin]) ? b.cab.handle.fin : 'black';
  const chrome = metalMat('chrome'), hm = metalMat(hf);
  const add = (geo, m, x, y, z) => { const ms = new T.Mesh(geo, m); ms.position.set(x - o.x, y - o.y, z - o.z); ms.castShadow = true; ms.userData.own = true; ms.userData.deco = true; g.add(ms); return ms; };
  E.hallDeco(b.cab.gen).forEach(d => {
    if (d.t === 'rod') { const L = d.x1 - d.x0 - 4, r = add(new T.CylinderGeometry(12.5, 12.5, L, 18), chrome, (d.x0 + d.x1) / 2, d.y, d.z); r.rotation.z = Math.PI / 2;
      [d.x0 + 3, d.x1 - 3].forEach(x => { const h = add(new T.CylinderGeometry(22, 22, 6, 18), chrome, x, d.y, d.z); h.rotation.z = Math.PI / 2; }); }
    else if (d.t === 'hook') { add(new T.BoxGeometry(18, 56, 6), hm, d.x, d.y, d.z + 3);
      const pin = add(new T.CylinderGeometry(4.5, 4.5, 78, 10), hm, d.x, d.y + 14, d.z + 6 + 34); pin.rotation.x = Math.PI / 2 - 0.42;
      add(new T.SphereGeometry(7, 12, 8), hm, d.x, d.y + 30, d.z + 6 + 70); }
    else if (d.t === 'mirror') { add(new T.BoxGeometry(d.w, d.h, 5), glassMatFor('mirror'), d.x, d.y + d.h / 2, d.z + 3); }
  });
}
function cabGroup(b, withDims) {
  const T = window.THREE, g = new T.Group(); g.userData.cabId = b.cab && b.cab.id;
  const lacq = /MDF|lak|boya|akril|glyanes/i.test(b.mats.facade.name), mB = surfMat(b.mats.body), mF = lacq ? matFor(b.mats.facade.color, 'lacq') : surfMat(b.mats.facade), mK = matFor(b.mats.back.color, 'back');
  const drawers = {};
  b.parts.forEach(p => {
    const bx = p.box;
    if (p.hidden) return;
    if (p.soft) { g.add(softMesh(p)); return; }
    if (p.stone) { g.add(freeMesh(p, stoneMat(p.stone))); return; }
    if (p.basin) { g.add(basinMesh(p, p.basin.bt === 'integ' ? b.parts.find(q => q.stone && q.free && q.free.plane === 'xz') : null)); return; }
    if (p.leg) { const m = legMesh(p.leg.style, p.leg.h, p.leg.d, p.leg.fin, b.mats.body.color); m.position.set(p.free.c.x, p.free.c.y - p.leg.h / 2, p.free.c.z); m.rotation.y = p.free.rot; m.traverse(o => { if (o.isMesh) o.userData.pkey = p.key; }); g.add(m); return; }
    if (p.metal) { const mm = metalMat(p.metal.fin);
      if (p.metal.brace) { const F = p.free, pr = E.METAL_BY[p.metal.prof] || {}, grp = new T.Group();
        (F.bars || []).forEach(q => { const d = Math.hypot(q[2] - q[0], q[3] - q[1]), geo = pr.rod ? new T.CylinderGeometry(pr.a / 2, pr.a / 2, d, 10) : new T.BoxGeometry(pr.b || 20, d, F.depth);
          const m = new T.Mesh(geo, mm); m.userData.own = true; m.userData.pkey = p.key; m.position.set((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 0); m.rotation.z = Math.atan2(q[3] - q[1], q[2] - q[0]) - Math.PI / 2; grp.add(m); });
        if (F.plane === 'zy') grp.rotation.y = -Math.PI / 2; const outer = new T.Group(); outer.add(grp); outer.position.set(F.c.x, F.c.y, F.c.z); outer.rotation.y = F.rot; g.add(outer); }
      else if (p.free) g.add(freeMesh(p, mm));
      else { const geo = new T.BoxGeometry(bx.sx, bx.sy, bx.sz), m = new T.Mesh(geo, mm); m.position.set(bx.x + bx.sx / 2, bx.y + bx.sy / 2, bx.z + bx.sz / 2); m.userData.own = true; m.userData.pkey = p.key; m.castShadow = true; m.receiveShadow = true; const ln = new T.LineSegments(new T.EdgesGeometry(geo, 25), V.lineMat); ln.userData.own = true; m.add(ln); g.add(m); }
      return; }
    if (p.slant) { g.add(freeMesh({ key: p.key, free: p.slant }, p.matId ? surfMat(E.matById(S, p.matId)) : mB)); return; }
    // sərbəst konstruksiyada qapı / siyirmə fasadı: adi şkaflardakı kimi açılır (petlə tərəfindən, yuxarı, aşağı; siyirmə önə çəkilir)
    if (p.free && p.fhw && p.free.plane === 'xy' && !p.free.rot) {
      const glassy = p.style === 'glass' || p.style === 'alu', fm = p.matId ? surfMat(E.matById(S, p.matId)) : p.mat === 'facade' ? mF : p.mat === 'back' ? mK : mB;
      const obj = glassy ? glassDoor(p) : freeMesh(p, fm), cx = bx.x + bx.sx / 2, cy = bx.y + bx.sy / 2;
      if (glassy) obj.traverse(o2 => { if (o2.isMesh) o2.userData.pkey = p.key; });
      if (p.fhw === 'drawer') { const dg = new T.Group(); dg.userData.cabId = b.cab && b.cab.id; g.add(dg);
        if (glassy) obj.position.set(cx, cy, bx.z + bx.sz / 2); dg.add(obj); addGrooves(p, dg, fm); addHandle3D(p, dg, 0, 0, 0);
        V.dyn.push({ k: 'drawer', o: dg, cur: 0, tg: 0, depth: p.fsl || 400 }); return; }
      const hs = p.lift ? 'T' : p.fop === 'down' ? 'B' : p.hinge === 'R' || (p.ops && p.ops.hinges && p.ops.hinges.side === 'R') ? 'R' : 'L';
      const pivot = new T.Group(); pivot.position.set(hs === 'L' ? bx.x : hs === 'R' ? bx.x + bx.sx : cx, hs === 'T' ? bx.y + bx.sy : hs === 'B' ? bx.y : cy, bx.z);
      if (glassy) obj.position.set(cx - pivot.position.x, cy - pivot.position.y, bx.sz / 2);
      else obj.position.set(p.free.c.x - pivot.position.x, p.free.c.y - pivot.position.y, p.free.c.z - pivot.position.z);
      pivot.add(obj); addGrooves(p, pivot, fm); addHandle3D(p, pivot, pivot.position.x, pivot.position.y, pivot.position.z); addLock3D(p, pivot); g.add(pivot);
      V.dyn.push(Object.assign({ k: 'door', o: pivot, sign: hs === 'L' ? -1 : 1, cur: 0, tg: 0, pkey: p.key }, hs === 'T' ? { lift: true } : hs === 'B' ? { down: true } : {}));
      return; }
    if (p.free) { const fm = p.matId ? surfMat(E.matById(S, p.matId)) : p.mat === 'facade' ? mF : p.mat === 'back' ? mK : mB; g.add(freeMesh(p, fm));
      if (p.handle && p.free.rot && p.free.plane === 'xy' && Array.isArray(p.free.loop)) {   // yan divardakı (fırlanmış) fasad: tutacaq öz ön üzündə
        const F = p.free, xs = F.loop.map(q => q[0]), ys = F.loop.map(q => q[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), d = F.depth, hg = new T.Group();
        hg.position.set(F.c.x, F.c.y, F.c.z); hg.rotation.y = F.rot; addHandle3D({ handle: p.handle, box: { x: Math.min(...xs), y: Math.min(...ys), z: -d / 2, sx: w, sy: h, sz: d } }, hg, 0, 0, 0); g.add(hg); }
      else if (p.handle) addHandle3D(p, g, 0, 0, 0);
      // «xonça» CNC naxışı: ön üzdə yivlər (qapı kimi pivot koordinatlarında)
      if (p.ops && p.ops.cnc && p.free.plane === 'xy') { const bx = p.box, pv = new T.Group(); pv.position.set(p.hinge === 'L' ? bx.x : bx.x + bx.sx, bx.y + bx.sy / 2, bx.z); addGrooves(p, pv, fm); g.add(pv); }
      return; }
    if (p.rot !== undefined) {
      let rm = p.mat === 'facade' ? mF : p.mat === 'back' ? mK : mB;
      const gm2 = p.mat === 'facade' ? b.mats.facade : null;
      if (gm2 && gm2.grain && p.group === 'door') rm = woodMat(gm2.color, 'v');
      const grp = new T.Group(); grp.position.set(p.c.x, p.c.y, p.c.z); grp.rotation.y = p.rot;
      // künc qapısı: petlə kənarında fırlanır (Açıq / Bağlı / Qapısız) — adi qapılar kimi
      // qatlanan qapı: kiçik qanad (leaf) 90° künc petləsi ilə əsas qapının ön üzünə qatlanır — ox ön üzdə, künc ucundan qapı qalınlığı qədər içəridə
      const isDoor = p.group === 'door', left = p.hinge === 'L', lf = p.fold === 'leaf', fo = lf ? p.dim.d + 1 : 0;
      const ox = isDoor ? (left ? -p.dim.w / 2 + fo : p.dim.w / 2 - fo) : 0, oz = isDoor ? (lf ? p.dim.d / 2 : -p.dim.d / 2) : 0;
      const host = isDoor ? new T.Group() : grp; if (isDoor) { host.position.set(ox, 0, oz); grp.add(host); }
      const ms = boxMesh(p.dim.w, p.dim.h, p.dim.d, rm, isDoor ? 'y' : undefined); ms.position.set(-ox, 0, -oz); if (isDoor) ms.userData.pkey = p.key; host.add(ms);
      if (p.handle) addHandle3D({ handle: p.handle, box: { x: -p.dim.w / 2 - ox, y: -p.dim.h / 2, z: -p.dim.d / 2 - oz, sx: p.dim.w, sy: p.dim.h, sz: p.dim.d } }, host, 0, 0, 0);
      if (isDoor) V.dyn.push({ k: 'door', o: host, sign: left ? -1 : 1, cur: 0, tg: 0, fold: p.fold || '' });
      g.add(grp);
      // qatlanan cüt: kiçik qanad əsas qapının petləsinə bağlanır — birlikdə açılır
      if (p.fold) { const F = g.userData.fold || (g.userData.fold = {}); F[p.fold] = p.fold === 'main' ? host : grp;
        if (F.main && F.leaf) { g.updateMatrixWorld(true); F.main.attach(F.leaf); } }
      return;
    }
    let mat = p.mat === 'facade' ? mF : p.mat === 'back' ? mK : mB;
    if (p.matId) mat = surfMat(E.matById(S, p.matId));
    const gm = p.matId ? E.matById(S, p.matId) : p.mat === 'facade' ? b.mats.facade : null;
    const front = p.group === 'door' || p.name === 'Siyirmə fasadı';
    if (gm && gm.grain && front) mat = woodMat(gm.color, 'v');
    if (p.col && front) mat = matFor(p.col, 'lacq');   // Qapılar rejimində seçilmiş rəng (boyalı / akril fasad)
    if (p.group === 'door' && (p.style === 'glass' || p.style === 'alu')) {
      const obj = glassDoor(p);
      const pivot = new T.Group(), left = p.hinge === 'L';
      pivot.position.set(left ? bx.x : bx.x + bx.sx, bx.y + bx.sy / 2, bx.z);
      obj.position.set(left ? bx.sx / 2 : -bx.sx / 2, 0, bx.sz / 2);
      obj.traverse(o2 => { if (o2.isMesh) o2.userData.pkey = p.key; });
      pivot.add(obj); addHandle3D(p, pivot, pivot.position.x, pivot.position.y, pivot.position.z); addLock3D(p, pivot); g.add(pivot);
      V.dyn.push({ k: 'door', o: pivot, sign: left ? -1 : 1, cur: 0, tg: 0, pkey: p.key });
      return;
    }
    const shaped = p.ops && (p.ops.r || p.ops.holes || p.ops.notches || p.ops.cuts || p.ops.rcuts);
    let mesh = null;
    if (shaped) { try { mesh = shapeMesh(p, mat); } catch (e) { mesh = null; } }
    if (mesh) { mesh.userData.pkey = p.key; mesh.userData.pdr = p.dr; }
    if (mesh) {
      if (p.group === 'door') {
        const pivot = new T.Group(), left = p.hinge === 'L';
        pivot.position.set(left ? bx.x : bx.x + bx.sx, bx.y + bx.sy / 2, bx.z);
        mesh.geometry.translate(-pivot.position.x, -pivot.position.y, -pivot.position.z);
        mesh.children.forEach(ch => ch.geometry.translate(-pivot.position.x, -pivot.position.y, -pivot.position.z));
        pivot.add(mesh); addGrooves(p, pivot, mat); addHandle3D(p, pivot, pivot.position.x, pivot.position.y, pivot.position.z); addLock3D(p, pivot); g.add(pivot);
        V.dyn.push({ k: 'door', o: pivot, sign: left ? -1 : 1, cur: 0, tg: 0, pkey: p.key });
      } else if (p.dr) {
        let dg = drawers[p.dr];
        if (!dg) { dg = drawers[p.dr] = new T.Group(); dg.userData.depth = 0; dg.userData.cabId = b.cab && b.cab.id; g.add(dg); V.dyn.push({ k: 'drawer', o: dg, cur: 0, tg: 0 }); }
        dg.add(mesh); addHandle3D(p, dg, 0, 0, 0);
      } else g.add(mesh);
      return;
    }
    mesh = boxMesh(bx.sx, bx.sy, bx.sz, mat, front && gm && gm.grain ? (p.grainH ? (bx.sx >= bx.sz ? 'x' : 'z') : 'y') : undefined);
    mesh.userData.pkey = p.key; mesh.userData.pdr = p.dr;
    if (p.group === 'door' && p.lift) {   // qaldırıcı mexanizm: qapı yuxarı qalxır (üst kənarı ətrafında)
      const pivot = new T.Group(); pivot.position.set(bx.x + bx.sx / 2, bx.y + bx.sy, bx.z);
      mesh.position.set(0, -bx.sy / 2, bx.sz / 2); pivot.add(mesh); addGrooves(p, pivot, mat); addHandle3D(p, pivot, pivot.position.x, pivot.position.y, pivot.position.z); g.add(pivot);
      V.dyn.push({ k: 'door', lift: true, o: pivot, sign: 1, cur: 0, tg: 0, pkey: p.key });
    } else if (p.group === 'door') {
      const pivot = new T.Group(), left = p.hinge === 'L';
      pivot.position.set(left ? bx.x : bx.x + bx.sx, bx.y + bx.sy / 2, bx.z);
      mesh.position.set(left ? bx.sx / 2 : -bx.sx / 2, 0, bx.sz / 2);
      pivot.add(mesh); addGrooves(p, pivot, mat); addHandle3D(p, pivot, pivot.position.x, pivot.position.y, pivot.position.z); addLock3D(p, pivot); g.add(pivot);
      V.dyn.push({ k: 'door', o: pivot, sign: left ? -1 : 1, cur: 0, tg: 0, pkey: p.key });
    } else if (p.dr) {
      let dg = drawers[p.dr];
      if (!dg) { dg = drawers[p.dr] = new T.Group(); dg.userData.depth = 0; dg.userData.cabId = b.cab && b.cab.id; g.add(dg); V.dyn.push({ k: 'drawer', o: dg, cur: 0, tg: 0 }); }
      dg.userData.depth = Math.max(dg.userData.depth, p.Lr || 0);
      mesh.position.set(bx.x + bx.sx / 2, bx.y + bx.sy / 2, bx.z + bx.sz / 2);
      dg.add(mesh); addHandle3D(p, dg, 0, 0, 0);
    } else {
      mesh.position.set(bx.x + bx.sx / 2, bx.y + bx.sy / 2, bx.z + bx.sz / 2);
      g.add(mesh);
    }
  });
  if (b.worktop) { const wt = b.worktop, m = new T.Mesh(new T.BoxGeometry(wt.W, wt.t, wt.D), matFor(wt.col || '#d9d4cb', 'body')); m.userData.own = true; m.castShadow = true; m.receiveShadow = true; m.position.set(wt.W / 2, b.H + wt.t / 2, wt.D / 2 - (b.extB || 0) - (wt.back || 0)); g.add(m); }
  if (b.worktopL) { const wt = b.worktopL; wt.boxes.forEach(q => { const m = new T.Mesh(new T.BoxGeometry(q.sx, wt.t, q.sz), matFor(wt.col || '#d9d4cb', 'body')); m.userData.own = true; m.castShadow = true; m.receiveShadow = true; m.position.set(q.x + q.sx / 2, b.H + wt.t / 2, q.z + q.sz / 2); g.add(m); }); }   // künc modulunun L-forma səthi
  (b.obst || []).forEach(o => {
    if (o.type === 'beam') { const hh = Math.max(200, b.H + 200 - o.y), mesh = new T.Mesh(new T.BoxGeometry(o.w, hh, o.d), matFor('#cfc9bf', 'body')); mesh.userData.own = true; mesh.castShadow = true; mesh.position.set(o.x + o.w / 2, o.y + hh / 2, o.z0 + o.d / 2); g.add(mesh); return; }
    const m = matFor(o.type === 'column' ? '#cfc9bf' : '#b9bec4', o.type === 'column' ? 'body' : 'metal'), hh = b.H + 300;
    const geo = o.type === 'column' ? new T.BoxGeometry(o.w, hh, o.d) : new T.CylinderGeometry(o.w / 2, o.w / 2, hh, 20);
    const mesh = new T.Mesh(geo, m); mesh.userData.own = true; mesh.castShadow = true;
    mesh.position.set(o.type === 'column' ? o.x + o.w / 2 : o.x, hh / 2, o.type === 'column' ? o.z0 + o.d / 2 : o.zc); g.add(mesh);
  });
  if (b.pt === 'legs' && b.P > 0) (b.legs || []).forEach(l => { const m = legMesh(l.style, l.h, l.d, l.fin, b.mats.body.color); m.position.set(l.x, 0, l.z); g.add(m); });
  (b.cornerRods || []).forEach(r => {
    const dx = r.b[0] - r.a[0], dz = r.b[2] - r.a[2], len = Math.hypot(dx, dz) - 6;
    const cyl = new T.Mesh(new T.CylinderGeometry(12, 12, Math.max(1, len), 18), matFor('#c3c8cf', 'metal'));
    cyl.userData.own = true; cyl.rotation.z = Math.PI / 2; const gr = new T.Group(); gr.add(cyl); gr.rotation.y = -Math.atan2(dz, dx);
    gr.position.set((r.a[0] + r.b[0]) / 2, r.a[1], (r.a[2] + r.b[2]) / 2); g.add(gr);
  });
  b.secs.forEach(sc => (sc.accs || []).forEach(q => accMesh(g, q)));
  (b.appl || []).forEach(q => kapp3D(g, q));   // mətbəx avadanlığı (görüntü)
  (b.kombi || []).forEach(k => {   // kombi cihazı (ağ qutu) və tüstü borusu
    const T2 = window.THREE, box = new T2.Mesh(new T2.BoxGeometry(k.sx, k.sy, k.sz), matFor('#f4f4f2', 'plain')); box.position.set(k.x + k.sx / 2, k.y + k.sy / 2, k.z + k.sz / 2); g.add(box);
    const pnl = new T2.Mesh(new T2.BoxGeometry(k.sx * 0.6, 60, 4), matFor('#3d3f44', 'plain')); pnl.position.set(k.x + k.sx / 2, k.y + 70, k.z + k.sz + 2); g.add(pnl);
    if (k.flue === 'top') { const len = Math.max(50, b.H + 150 - (k.y + k.sy)), fl = new T2.Mesh(new T2.CylinderGeometry(k.fd / 2 - 15, k.fd / 2 - 15, len, 20), matFor('#d9dbde', 'metal')); fl.position.set(k.xc, k.y + k.sy + len / 2, k.zc); g.add(fl); }
    else if (k.flue === 'back') { const fl = new T2.Mesh(new T2.CylinderGeometry(k.fd / 2 - 15, k.fd / 2 - 15, 220, 20), matFor('#d9dbde', 'metal')); fl.rotation.x = Math.PI / 2; fl.position.set(k.xc, k.y + k.sy + 120, k.z + 60); g.add(fl); }
  });
  b.rods.forEach(r => {
    const len = r.x1 - r.x0 - 6;
    const cyl = new T.Mesh(new T.CylinderGeometry(12, 12, len, 18), matFor('#c3c8cf', 'metal'));
    cyl.rotation.z = Math.PI / 2; cyl.position.set((r.x0 + r.x1) / 2, r.y, r.z);
    cyl.userData.rodY = r.y; cyl.userData.rodSec = r.sec; cyl.userData.rodCab = b.cab && b.cab.id;
    g.add(cyl);
  });
  if (b.kupe.length) {
    const km = new T.MeshStandardMaterial({ color: new T.Color(b.mats.facade.color).convertSRGBToLinear(), roughness: 0.6, transparent: true, opacity: 1 });
    b.kupe.forEach(k => {
      const sg = k.seg || [{ y: 0, h: k.h, f: k.fill, mt: '', gl: 'clear', matId: k.matId }];
      // köhnə görünüş: bütöv qapı, profil fasad rəngində — dəyişmir
      if (sg.length === 1 && !k.pc) {
        const special = k.fill !== 'ldsp' ? kupeGlassMat(sg[0]) : null;
        // laminat kupe qapı: dekorun özü (foto/tekstura) — qapı gizlədiləndə şəffaflaşır deyə ayrıca nüsxə
        const KM = k.matId ? E.matById(S, k.matId) : b.mats.facade;
        const kmat = special ? km : (() => { const m0 = surfMat(KM, 'body', 'v').clone(); m0.transparent = true; m0.opacity = 1; return m0; })();
        const mesh = boxMesh(k.w, k.h, 20, kmat, special ? undefined : 'y');
        if (special) { const inner = new T.Mesh(new T.BoxGeometry(k.w - 40, k.h - 40, 22), special); inner.userData.own = true; mesh.add(inner); }
        mesh.position.set(k.x + k.w / 2, k.y + k.h / 2, b.D - b.zone * (k.track ? 0.72 : 0.36));
        g.add(mesh); V.dyn.push({ k: 'kupe', o: mesh, mat: kmat, cur: 1, tg: 1 }); return;
      }
      // kombinə qapı: hissələr (LDSP / güzgü / şüşə) + profil çərçivəsi və aralarında arakəsmə (impost)
      const grp = new T.Group(), own = [], pw = k.pw === 45 ? 45 : 20, ip = 10;
      const pm = (() => { const m0 = (k.pc ? matFor((E.PROF_COLORS.find(q => q[0] === k.pc) || E.PROF_COLORS[0])[2], 'metal') : km).clone(); m0.transparent = true; own.push(m0); return m0; })();
      const add = (w, h, d, m, x, y, z, ax) => { const ms = boxMesh(w, h, d, m, ax); ms.position.set(x, y, z || 0); grp.add(ms); return ms; };
      sg.forEach((q, i) => { const y0 = q.y + (i ? ip / 2 : pw), y1 = q.y + q.h - (i < sg.length - 1 ? ip / 2 : pw), h = y1 - y0, cy = -k.h / 2 + (y0 + y1) / 2;
        if (h <= 2) return;
        if (q.f === 'ldsp') { const KM = q.matId ? E.matById(S, q.matId) : b.mats.facade, m0 = surfMat(KM, 'body', 'v').clone(); m0.transparent = true; own.push(m0); add(k.w - 2 * pw + 4, h, 16, m0, 0, cy, 0, 'y'); }
        else add(k.w - 2 * pw + 4, h, 6, kupeGlassMat(q), 0, cy, 0);
        if (i) add(k.w - 2 * pw, ip, 22, pm, 0, -k.h / 2 + q.y, 0); });
      add(pw, k.h, 24, pm, -k.w / 2 + pw / 2, 0, 0); add(pw, k.h, 24, pm, k.w / 2 - pw / 2, 0, 0);
      add(k.w - 2 * pw, pw, 22, pm, 0, -k.h / 2 + pw / 2, 0); add(k.w - 2 * pw, pw, 22, pm, 0, k.h / 2 - pw / 2, 0);
      grp.traverse(o => { if (o.isMesh) o.userData.own = true; });
      grp.position.set(k.x + k.w / 2, k.y + k.h / 2, b.D - b.zone * (k.track ? 0.72 : 0.36));
      g.add(grp); V.dyn.push({ k: 'kupe', o: grp, mat: own[0], mats: own, cur: 1, tg: 1 });
    });
  }
  Object.values(drawers).forEach(dg => { const d = V.dyn.find(x => x.o === dg); if (d) d.depth = dg.userData.depth || 300; });
  if (b.isFree && b.cab && b.cab.gen && b.cab.gen.t === 'hall') { try { hallDeco3D(g, b); } catch (e) { console.warn(e); } }
  if (b.isFree && b.cab && b.cab.gen && (b.cab.gen.t === 'van' || b.cab.gen.t === 'tru' || b.cab.gen.t === 'lau' || b.cab.gen.t === 'bed')) { try { vanDeco3D(g, b); } catch (e) { console.warn(e); } }
  if (b.isFree && b.cab && b.cab.gen && b.cab.gen.t === 'wic') { try { wicDeco3D(g, b); } catch (e) { console.warn(e); } }
  if (b.isFree && b.cab && b.cab.gen && b.cab.gen.t === 'shop') { try { shopDeco3D(g, b); } catch (e) { console.warn(e); } }
  if (withDims) dims3D(g, b, withDims);
  if (ui.cbPick && b.cab && b.cab.id === ui.cbPick.cab) {
    const A = ui.cbPick.A, geo = new T.SphereGeometry(16, 14, 10), nm = new T.MeshBasicMaterial({ color: '#2f6bff', depthTest: false, transparent: true, opacity: 0.8 });
    E.loftNodes(b.cab, b).forEach(n => { const m = new T.Mesh(geo, nm); m.renderOrder = 999; m.position.set(n.x, n.y, n.z); m.userData.own = true; m.userData.node = n; g.add(m); });
    if (A) { const m = new T.Mesh(new T.SphereGeometry(26, 16, 12), new T.MeshBasicMaterial({ color: '#f5c400', depthTest: false })); m.renderOrder = 1000; m.position.set(A.at.x, A.at.y, A.at.z); m.userData.own = true; g.add(m); }
  }
  return g;
}
// 3D ölçü xətti: a→b nöqtələri, off — kənara çıxma vektoru, pri — kiçik rəqəm daha vacibdir (üst-üstə düşəndə o qalır)
function dimLine3(g, a, b, off, text, small, pri) {
  const T = window.THREE, ext = 0.22;
  const P = (q, k) => new T.Vector3(q[0] + off[0] * k, q[1] + off[1] * k, q[2] + off[2] * k);
  const ln = pts => { const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), V.dimMat); l.userData.own = true; g.add(l); };
  ln([P(a, 1), P(b, 1)]); ln([P(a, 0.08), P(a, 1 + ext)]); ln([P(b, 0.08), P(b, 1 + ext)]);
  const el = document.createElement('div'); el.className = 'vlab' + (small ? ' s' : ''); el.textContent = text;
  $('#vlabels').appendChild(el);
  V.labels.push({ el, g, p: P([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], 1), pri: pri || 1 });
}
function dims3D(g, b, mode) {
  if (b.isFree) {
    dimLine3(g, [0, 0, b.D], [b.W, 0, b.D], [0, 0, 150], fmt(Math.round(b.W)), false, 1);
    dimLine3(g, [b.W, 0, b.D], [b.W, b.H, b.D], [130, 0, 0], fmt(Math.round(b.H)), false, 2);
    if (mode === 'full') dimLine3(g, [b.W, 0, 0], [b.W, 0, b.D], [150, 0, 0], fmt(Math.round(b.D)), true, 3);
    return;
  }
  if (b.isCorner) {
    const K = b.corner, right = K.side === 'right', W = b.W, H = b.H, W2 = K.W2, ox = right ? W : 0, sx = right ? -1 : 1;
    if (mode !== 'full') { dimLine3(g, [0, H, 0], [W, H, 0], [0, 120, 0], fmt(W), true, 2); dimLine3(g, [ox, H, 0], [ox, H, W2], [0, 120, 0], fmt(W2), true, 2); return; }
    dimLine3(g, [0, H, 0], [W, H, 0], [0, 110, -110], 'A ' + fmt(W), false, 1);
    dimLine3(g, [ox, H, 0], [ox, H, W2], [-sx * 110, 110, 0], 'B ' + fmt(W2), false, 1);
    if (mode === 'full') {
      const ex = right ? 0 : W;
      dimLine3(g, [ex, 0, b.Dtot], [ex, H, b.Dtot], [sx * 140, 0, 0], fmt(H), false, 2);
      dimLine3(g, [ex, 0, 0], [ex, 0, b.D], [sx * 140, 0, 0], fmt(b.D), true, 3);
      if (K.type === 'L') dimLine3(g, [ox, 0, W2], [ox + sx * K.D2, 0, W2], [0, 0, 140], fmt(K.D2), true, 3);
    }
    return;
  }
  const front = b.D + b.extF, x0 = -b.trim.l, x1 = b.W + b.trim.r, many = b.secs.length > 1;
  if (mode !== 'full') {
    dimLine3(g, [x0, 0, front], [x1, 0, front], [0, 0, 150], fmt(b.Wtot), false, 2);
    dimLine3(g, [x1, 0, front], [x1, b.Htot, front], [110, 0, 0], fmt(b.Htot), true, 4);
    return;
  }
  dimLine3(g, [x0, 0, front], [x1, 0, front], [0, 0, many ? 280 : 140], fmt(b.Wtot), false, 1);
  if (many) b.secs.forEach(sc => dimLine3(g, [sc.ex0, 0, front], [sc.ex1, 0, front], [0, 0, 130], fmt(sc.w), true, 3));
  dimLine3(g, [x0, 0, front], [x0, b.Htot, front], [-140, 0, 0], fmt(b.Htot), false, 1);
  dimLine3(g, [x1, 0, 0], [x1, 0, front], [150, 0, 0], fmt(b.Dtot), false, 2);
  if (b.P > 0) dimLine3(g, [x1, 0, front], [x1, b.P, front], [110, 0, 0], fmt(b.P), true, 4);
  if (b.antY !== null) dimLine3(g, [x1, b.antY + b.t, front], [x1, b.innerTop, front], [110, 0, 0], fmt(Math.round(b.innerTop - b.antY - b.t)), true, 4);
}
// «Hamısı»: divarlar boyunca ümumi uzunluqlar
function runDims3D(root, LY) {
  const T = window.THREE, by = { A: [], B: [] };
  LY.items.forEach(it => { if (it.wall === 'A' || it.wall === 'C') by.A.push(it); if (LY.isL && (it.wall === 'B' || it.wall === 'C')) by.B.push(it); });
  if (by.A.length > 1 || (LY.isL && by.A.length)) {
    const xs = by.A.flatMap(it => it.world.map(q => q[0])), zs = by.A.flatMap(it => it.world.filter(q => Math.abs(q[1]) < 5 || true).map(q => q[1]));
    const zA = Math.max(...by.A.filter(it => it.wall === 'A').flatMap(it => it.world.map(q => q[1])).concat([700]));
    void zs; dimLine3(root, [Math.min(...xs), 0, zA], [Math.max(...xs), 0, zA], [0, 0, 480], (LY.isL ? 'A divarı · ' : 'Cəmi · ') + fmt(Math.max(...xs) - Math.min(...xs)), false, 0);
  }
  if (LY.isL && by.B.length) {
    const zs = by.B.flatMap(it => it.world.map(q => q[1])), left = LY.side !== 'right';
    const ext = by.B.map(it => it.wall === 'B' ? (left ? Math.max(...it.world.map(q => q[0])) : Math.min(...it.world.map(q => q[0]))) : (left ? it.D : -it.D));
    const xb = left ? Math.max(...ext) : Math.min(...ext);
    dimLine3(root, [xb, 0, Math.min(...zs)], [xb, 0, Math.max(...zs)], [left ? 480 : -480, 0, 0], 'B divarı · ' + fmt(Math.max(...zs) - Math.min(...zs)), false, 0);
  }
  void T;
}
function disposeRoot() {
  if (!V.root) return;
  V.scene.remove(V.root);
  V.root.traverse(o => { if (o.userData && o.userData.own && o.geometry) o.geometry.dispose(); if (o.isMesh && o.geometry && o.geometry.type === 'CylinderGeometry') o.geometry.dispose(); if (o.isLine && !o.isLineSegments && o.geometry) o.geometry.dispose(); if (o.material && o.material.userData && o.material.userData.own) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  V.dyn.forEach(d => { if (d.k === 'kupe') (d.mats || [d.mat]).forEach(m => { if (m && m.dispose) m.dispose(); }); });
  V.root = null; V.dyn = []; V.labels = [];
  $('#vlabels').innerHTML = '';
}
function rebuild3D(instant) {
  if (!V.ok) return;
  const T = window.THREE, p = P();
  V.dirty = false;
  disposeRoot();
  if (V.floor) { V.scene.remove(V.floor); V.floor.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); V.floor = null; }
  const planOn = !!(p.plan && p.plan.on) && (ui.scope === 'all' || !p.cabinets.length);
  if (!p.cabinets.length && !planOn) { msg3D('Şkaf əlavə edin.'); kick(); return; }
  const multi = (ui.scope === 'all' && p.cabinets.length > 1) || (planOn && p.cabinets.length > 0);
  const idx = !p.cabinets.length ? [] : multi ? p.cabinets.map((c, i) => i) : [ui.cab];
  V.root = new T.Group();
  const LY = multi ? E.computeLayout(p, S) : null;
  const B3 = [];
  idx.forEach(i => {
    const c = p.cabinets[i], b = E.build(c, S);
    const g = cabGroup(b, ui.dims ? (multi ? 'brief' : 'full') : false); B3.push({ i, c, b, g });
    if (multi) { const it = LY.items.find(x => x.i === i); if (it) { g.position.set(it.x, c.elev, it.z); g.rotation.y = it.rot; } }
    V.root.add(g);
  });
  if (multi && ui.dims && LY && !LY.plan) runDims3D(V.root, LY);
  // mətbəx sokolu: divar boyu bir parça (şkafların altında, qapılardan içəri)
  if (multi && planOn && p.kplinth) { try { const KP = E.kitchenPlinth(p, S); (KP ? KP.pieces : []).forEach(pc => { const c0 = p.cabinets[pc.ci], M = E.matById(S, KP.mat === 'body' ? c0.body : c0.facade);
      const m = new T.Mesh(new T.BoxGeometry(pc.len, pc.h, pc.t), matFor(M.color, 'body')); m.position.set((pc.a[0] + pc.b[0]) / 2, pc.h / 2, (pc.a[1] + pc.b[1]) / 2); m.rotation.y = pc.rot; m.castShadow = true; m.userData.own = true; V.root.add(m); }); } catch (e) { console.warn(e); } }
  // mətbəx tacı və alt işıq plankası
  if (multi && planOn && (p.ktac || p.klight)) ['tac', 'light'].forEach(md => { try { const K = E.kitchenStrips(p, S, md); (K ? K.pieces : []).forEach(pc => { const c0 = p.cabinets[pc.ci], M = E.matById(S, K.mat === 'body' ? c0.body : c0.facade);
      const m = new T.Mesh(new T.BoxGeometry(pc.len, pc.h, pc.t), matFor(M.color, 'body')); m.position.set((pc.a[0] + pc.b[0]) / 2, pc.y + pc.h / 2, (pc.a[1] + pc.b[1]) / 2); m.rotation.y = pc.rot; m.castShadow = true; m.userData.own = true; m.userData.kdecor = md; V.root.add(m);
      if (md === 'light') { const led = new T.Mesh(new T.BoxGeometry(Math.max(1, pc.len - 20), 4, 10), new T.MeshBasicMaterial({ color: 0xfff3c4 })); led.position.copy(m.position); led.position.y = pc.y + 2; led.rotation.y = pc.rot; led.translateZ(-pc.t / 2 - 8); V.root.add(led); } }); } catch (e) { console.warn(e); } });
  if (planOn) { try { const rg = buildPlanRoom(p.plan, p.room || {}); rg.userData.room = true; roomBehind(rg); V.root.add(rg); } catch (e) { console.warn(e); } }
  if (planOn && ui.dims !== false) { try { V.root.add(ptLines3D(p.plan)); } catch (e) { console.warn(e); } }   // su / qaz / ventilyasiya xətləri — şkafların arxasında qalsa da görünür
  V.scene.add(V.root);
  if (multi && !ui.all && !V.noRoom && !V.hq && p.cabinets.length > 1) { try { selHL3D(p.cabinets[ui.cab]); } catch (e) { console.warn(e); } }
  if (ui.hl || ui.part) { try { hl3D(); } catch (e) { /* yox */ } }
  { const mk = p.id + '|' + idx.join(','); if (V.measKey !== mk && !V.noRoom && !V.hq) { V.measKey = mk; V.meas = []; V.measA = null; } }
  if (!V.noRoom && !V.hq) { try { measDraw(true); } catch (e) { console.warn(e); } }
  { const wp = $('#warnPop'); if (wp) wp.remove(); V.warnG = []; V.warnN = 0; if (!V.noRoom && !V.hq && !ui.meas && ui.warn3d !== false) { try { warn3D(B3); } catch (e) { console.warn(e); } } }
  const box = new T.Box3().setFromObject(V.root), ctr = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
  V.root.position.x -= ctr.x; V.root.position.z -= ctr.z;
  const RM = p.room || {}, roomOn = !!RM.on && !V.noRoom && !planOn;
  if (roomOn) { try { const rg = buildRoom(box, multi ? E.computeLayout(p, S) : null, RM); rg.userData.room = true; roomBehind(rg); V.root.add(rg); } catch (e) { console.warn(e); } }
  setShadows(roomOn || planOn, box);
  // döşəmə: kölgə və tor
  V.floor = new T.Group();
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const cx = cv.getContext('2d'), gr = cx.createRadialGradient(64, 64, 6, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.30)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
  const sh = new T.Mesh(new T.PlaneGeometry(size.x * 1.35 + 500, size.z * 2.2 + 700), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 1; V.floor.add(sh);
  const gs = Math.ceil(Math.max(4000, size.x * 2.4, size.z * 4) / 500) * 500;
  const gc = new T.Color(cssVar('--grid'));
  const grid = new T.GridHelper(gs, gs / 250, gc, gc);
  grid.material.transparent = true; grid.material.opacity = 0.55; V.floor.add(grid);
  V.scene.add(V.floor);
  V.floor.visible = !roomOn && !planOn;
  const key = p.id + '|' + idx.join(',') + '|' + Math.round(size.x / 100) + '|' + Math.round(size.y / 100);
  if (key !== V.fitKey) { V.fitKey = key; fitCam('iso'); }
  applyMode(true);
  render3DTools();
  kick();
}
function fitCam(view, noShift, goalOverride) {
  if (!V.root) return;
  const T = window.THREE;
  V.root.updateMatrixWorld(true);
  const box = new T.Box3();
  V.root.children.forEach(ch => { if (!ch.userData.room) box.expandByObject(ch); });
  if (box.isEmpty()) return;
  const ctr = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
  const pts = [];
  for (let i = 0; i < 8; i++) pts.push(new T.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z));
  const DIRS = { front: [0, 0.03, 1], rFront: [0.05, 0.16, 1], isoR: [0.62, 0.3, 1], close: [-0.42, 0.22, 1], high: [-0.45, 0.85, 0.85] };
  const dir = new T.Vector3(...(DIRS[view] || [-0.6, 0.32, 1]));
  dir.normalize();
  const goal = goalOverride || (noShift ? 0.86 : 0.78);
  let dist = Math.max(800, size.length() * 1.6);
  for (let it = 0; it < 8; it++) {
    V.cam.position.copy(ctr).addScaledVector(dir, dist);
    V.cam.near = Math.max(5, dist / 40); V.cam.far = dist * 30;
    V.cam.lookAt(ctr); V.cam.updateProjectionMatrix(); V.cam.updateMatrixWorld(true);
    let m = 0;
    pts.forEach(q => { const v = q.clone().project(V.cam); m = Math.max(m, Math.abs(v.x), Math.abs(v.y)); });
    if (!Number.isFinite(m) || m <= 0) break;
    if (Math.abs(m - goal) < 0.008) break;
    dist *= m / goal;
  }
  const shift = noShift ? 0 : 0.12 * dist * Math.tan(V.cam.fov * Math.PI / 360);
  const tgt = ctr.clone(); tgt.y += shift;
  V.cam.position.copy(tgt).addScaledVector(dir, dist);
  V.ctl.target.copy(tgt); V.cam.updateProjectionMatrix(); V.ctl.update();
  kick();
}
function applyMode(instant) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  V.dyn.forEach(d => {
    if (d.k === 'door') { d.tg = ui.door === 'open' ? 1.75 : 0; d.o.visible = ui.door !== 'hidden'; }
    else if (d.k === 'drawer') d.tg = ui.door === 'open' ? (d.depth || 300) * 0.55 : 0;
    else if (d.k === 'kupe') { d.tg = ui.door === 'open' ? 0.2 : 1; d.o.visible = ui.door !== 'hidden'; }
    if (instant || reduce) { d.cur = d.tg; applyDyn(d); }
  });
  kick();
}
function applyDyn(d) {
  if (d.k === 'door') { if (d.lift) d.o.rotation.x = -Math.min(d.cur, 1.4); else if (d.down) d.o.rotation.x = Math.min(d.cur, 1.45);
    // qatlanan künc qapısı: əvvəl kiçik qanad küncdən qatlanır, sonra ikisi birlikdə kənardakı petlədən açılır
    else if (d.fold === 'leaf') d.o.rotation.y = d.sign * Math.PI / 2 * Math.min(1, d.cur / 1.75 / 0.45);
    else if (d.fold === 'main') d.o.rotation.y = d.sign * 1.75 * Math.max(0, (d.cur / 1.75 - 0.45) / 0.55);
    else d.o.rotation.y = d.sign * d.cur; }
  else if (d.k === 'drawer') d.o.position.z = d.cur;
  else if (d.k === 'kupe') (d.mats || [d.mat]).forEach(m => { m.opacity = d.cur; m.transparent = d.cur < 0.99; m.depthWrite = d.cur > 0.5; });
}
function stepDyn() {
  let moving = false;
  V.dyn.forEach(d => {
    const diff = d.tg - d.cur;
    if (Math.abs(diff) > (d.k === 'drawer' ? 0.5 : 0.002)) { d.cur += diff * 0.16; moving = true; } else d.cur = d.tg;
    applyDyn(d);
  });
  return moving;
}
function kick() { if (!V.ok) return; V.need = true; if (!V.running) { V.running = true; requestAnimationFrame(tick); } }
function tick() {
  if (!V.ok || $('#viewer').hidden || V.rendering || V.lost) { V.running = false; return; }
  const lv = liveLerp();
  const moved = V.ctl.update();
  const anim = stepDyn() || lv;
  V.r.render(V.scene, V.cam);
  updateLabels();
  const again = moved || anim || V.need;
  V.need = false;
  if (again) requestAnimationFrame(tick); else V.running = false;
}
function updateLabels() {
  if (!V.labels.length) return;
  const el = $('#viewer'), w = el.clientWidth, h = el.clientHeight;
  const placed = [];
  V.labels.slice().sort((a, b) => (a.pri ?? 1) - (b.pri ?? 1)).forEach(l => {
    const v = l.p.clone().applyMatrix4(l.g.matrixWorld).project(V.cam);
    if (v.z > 1) { l.el.style.display = 'none'; return; }
    const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
    if (!l.sz) { l.el.style.display = ''; l.sz = [l.el.offsetWidth || 40, l.el.offsetHeight || 20]; }
    const r = [x - l.sz[0] / 2 - 2, y - l.sz[1] / 2 - 2, x + l.sz[0] / 2 + 2, y + l.sz[1] / 2 + 2];
    if (!l.warn && placed.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) { l.el.style.display = 'none'; return; }
    placed.push(r);
    l.el.style.display = '';
    l.el.style.transform = `translate(${x}px, ${y}px) translate(-50%,-50%)`;
  });
}
// bütün mətbəx (bütün şkaflar birlikdə) — müştəri təqdimatı üçün
async function snapAll(w, h, view) {
  try { await loadThree(); } catch (e) { return null; }
  if (!init3D()) return null;
  const T = window.THREE, prev = { scope: ui.scope, door: ui.door, dims: ui.dims };
  try {
    Object.assign(ui, { scope: 'all', door: 'closed', dims: false });
    V.noRoom = true; V.fitKey = ''; rebuild3D(true); if (V.floor) V.floor.visible = false;
    const oldPR = V.r.getPixelRatio(), oldSize = V.r.getSize(new T.Vector2()), bg = V.scene.background;
    V.r.setPixelRatio(1); V.r.setSize(w, h, false); V.cam.aspect = w / h; V.cam.updateProjectionMatrix(); fitCam(view || 'iso', true);
    V.scene.background = new T.Color('#ffffff'); V.r.render(V.scene, V.cam);
    const url = V.r.domElement.toDataURL('image/png'); V.scene.background = bg;
    V.r.setPixelRatio(oldPR); V.r.setSize(Math.max(1, oldSize.x), Math.max(1, oldSize.y), false);
    const img = new Image(); img.src = url; await img.decode(); return img;
  } catch (e) { return null; }
  finally { Object.assign(ui, prev); V.noRoom = false; V.fitKey = ''; V.dirty = true; if (!$('#viewer').hidden) { resize3D(); rebuild3D(true); } }
}
// mətbəx təklifinin qısa təsviri: forma, ölçülər, fasad, səth, furnitura, aksesuarlar, işıq
function kitSpecLines(p) {
  const k = p.kit; if (!k) return []; const o = E.normKitchen(k), out = [];
  const SH = { line: 'Düz', L: 'L-forma', U: 'U-forma' }, G = p.plan && p.plan.on ? E.planGeom(p.plan) : null;
  out.push(['Forma', SH[o.shape] + (G ? ' · ' + o.walls.map(wi => PLAN_N(wi) + ' ' + fmt(G.walls[wi] ? G.walls[wi].L : 0)).join(', ') + ' mm' : '')]);
  const mat = id => (S.materials.find(m => m.id === id) || {}).name || id, c0 = p.cabinets.find(c => c.kis && !(c.elev > 0)), u0 = p.cabinets.find(c => c.kis && c.elev > 0);
  if (c0) out.push(['Fasad', mat(c0.facade) + (u0 && u0.facade !== c0.facade ? ' (alt) · ' + mat(u0.facade) + ' (üst)' : '') + (o.gola.on ? ' · gola profil (tutacaqsız)' : '')]);
  out.push(['İş səthi', E.WT_TYPES[o.wtType].name]);
  out.push(['Texnika', [o.fridge.type === 'none' ? '' : 'soyuducu ' + fmt(o.fridge.W), (o.hob.gas ? 'qaz' : 'elektrik') + ' plitə ' + fmt(o.hob.W), o.oven.place === 'tall' ? 'duxovka penalda' : o.oven.place === 'hob' ? 'duxovka plitə altında' : '', o.dw ? 'qabyuyan ' + o.dw : '', o.wm.type !== 'none' ? 'paltaryuyan' : '', o.mw.place !== 'none' ? 'mikrodalğalı' : '', o.hood.type !== 'none' ? 'aspirator' : ''].filter(Boolean).join(', ')]);
  const B = E.HW_BRANDS[o.acc.brand || S.hwBrand || 'std'].name, A = o.acc;
  out.push(['Furnitura', B + (A.soft ? ', damperli petlələr' : '') + (A.lift === 'HK' && o.upper.on ? ', üst modullar qaldırıcı mexanizmlə' : '')]);
  out.push(['Aksesuarlar', [A.bin && 'zibil qabı', A.tray && 'moyka poddonu', A.dryer && 'qabquruducu', A.cutlery && 'qaşıq qabı', A.corner && o.shape !== 'line' && 'künc mexanizmi', A.rail && 'relinq', A.grill && 'ventilyasiya barmaqlığı', o.apron.on && 'fartuk paneli', o.vitr.glass !== 'none' && 'vitrin', o.vitr.open !== 'none' && 'açıq rəf'].filter(Boolean).join(', ') || '—']);
  const L = o.light; out.push(['İşıq', [A.led && o.upper.on && 'üst modulların altı', L.inside && o.upper.on && 'içi', L.top && o.upper.on && 'üstü', L.plinth && 'sokol'].filter(Boolean).join(', ') || '—']);
  return out;
}
async function snap3D(ci, w, h) {
  try { await loadThree(); } catch (e) { return null; }
  if (!init3D()) return null;
  const T = window.THREE;
  const prev = { cab: ui.cab, scope: ui.scope, door: ui.door, dims: ui.dims };
  try {
    Object.assign(ui, { cab: ci, scope: 'one', door: 'closed', dims: false });
    V.noRoom = true; V.fitKey = ''; rebuild3D(true);
    if (V.floor) V.floor.visible = false;
    const oldPR = V.r.getPixelRatio(), oldSize = V.r.getSize(new T.Vector2()), bg = V.scene.background;
    V.r.setPixelRatio(1); V.r.setSize(w, h, false);
    V.cam.aspect = w / h; V.cam.updateProjectionMatrix(); fitCam('iso', true);
    V.scene.background = new T.Color('#ffffff');
    V.r.render(V.scene, V.cam);
    const url = V.r.domElement.toDataURL('image/png');
    V.scene.background = bg;
    V.r.setPixelRatio(oldPR); V.r.setSize(Math.max(1, oldSize.x), Math.max(1, oldSize.y), false);
    const img = new Image(); img.src = url;
    await img.decode();
    return img;
  } catch (e) { return null; }
  finally {
    Object.assign(ui, prev); V.noRoom = false;
    V.fitKey = ''; V.dirty = true;
    if (!$('#viewer').hidden) { resize3D(); rebuild3D(true); }
  }
}


/* ================= İnteryer: otaq, döşəmə, əşyalar və render ================= */
const WALL_COLS = [['#f4f1ea', 'Ağ'], ['#e8e3da', 'Krem'], ['#d9d7d2', 'Açıq boz'], ['#d8c8b0', 'Bej'], ['#b9b49a', 'Zeytun'], ['#9fb0b8', 'Göy-boz'], ['#c27b5e', 'Terrakota'], ['#4f6355', 'Tünd yaşıl'], ['#3f4652', 'Qrafit']];
const WALL_T = [['paint', 'Boya'], ['plaster', 'Dekor suvaq'], ['brick', 'Kərpic'], ['stripes', 'Divar kağızı'], ['slats', 'Taxta panel']];
const FLOORS = [['oakL', 'Açıq palıd laminat', '#c9a57c'], ['oakD', 'Qoz (tünd)', '#6b4a33'], ['oakG', 'Boz palıd', '#a49b8f'], ['weave', 'Parket (hörmə)', '#b88d60'], ['tile', 'Kafel 60×60', '#d6d3cd'], ['marble', 'Mərmər', '#eeece8'], ['concrete', 'Beton', '#9b9893']];
const texCacheR = new Map();
function rndGen(seed) { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function shade(hex, f) { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f)))); return `rgb(${c[0]},${c[1]},${c[2]})`; }
// ölçü: tex — kətan (px), mm — bir təkrarın ölçüsü (mm)
function makeTex(key, draw, mmW, mmH) {
  if (texCacheR.has(key)) return texCacheR.get(key);
  const T = window.THREE, N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d'); draw(x, N, rndGen(key.length * 7919 + 13));
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding;
  t.anisotropy = V.r ? Math.min(8, V.r.capabilities.getMaxAnisotropy()) : 1;
  const o = { tex: t, mmW, mmH }; texCacheR.set(key, o); return o;
}
function grainLines(x, X0, Y0, w, h, col, r, n) { x.strokeStyle = col; for (let i = 0; i < n; i++) { const y = Y0 + r() * h; x.globalAlpha = 0.05 + r() * 0.12; x.lineWidth = 0.6 + r() * 1.6; x.beginPath(); x.moveTo(X0, y); for (let t = 0; t <= w; t += 32) x.lineTo(X0 + t, y + Math.sin(t / 50 + i) * 2 * r()); x.stroke(); } x.globalAlpha = 1; }
function floorTex(id) {
  const base = (FLOORS.find(f => f[0] === id) || FLOORS[0])[2];
  if (id === 'oakL' || id === 'oakD' || id === 'oakG') return makeTex('f' + id, (x, N, r) => {
    const rows = 6, rh = N / rows;
    for (let i = 0; i < rows; i++) { let pos = -r() * N; while (pos < N) { const L = N * (0.55 + r() * 0.45); x.fillStyle = shade(base, 0.88 + r() * 0.24); x.fillRect(pos, i * rh, L, rh); grainLines(x, pos, i * rh, L, rh, id === 'oakD' ? '#2a1a10' : '#5a3d22', r, 14); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(pos, i * rh, 1.5, rh); pos += L; } x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, i * rh, N, 1.5); }
    // kənardan təkrar zolaqlarını düzəlt: birinci sətir son sətirlə eyni olmasın deyə problem yoxdur (sətirlər tam)
  }, 1200, 1200);
  if (id === 'weave') return makeTex('fweave', (x, N, r) => {
    const q = N / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const hor = (i + j) % 2 === 0; for (let k = 0; k < 3; k++) { x.fillStyle = shade(base, 0.85 + r() * 0.28); const a = k * q / 3; if (hor) { x.fillRect(i * q, j * q + a, q, q / 3); grainLines(x, i * q, j * q + a, q, q / 3, '#4a301a', r, 4); } else { x.fillRect(i * q + a, j * q, q / 3, q); } x.fillStyle = 'rgba(0,0,0,.3)'; if (hor) x.fillRect(i * q, j * q + a, q, 1.2); else x.fillRect(i * q + a, j * q, 1.2, q); } }
  }, 1200, 1200);
  if (id === 'tile' || id === 'marble') return makeTex('f' + id, (x, N, r) => {
    const n = id === 'tile' ? 2 : 1, q = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = shade(base, 0.96 + r() * 0.06); x.fillRect(i * q, j * q, q, q); }
    if (id === 'marble') { x.lineCap = 'round'; for (let v = 0; v < 26; v++) { x.strokeStyle = `rgba(90,90,95,${0.04 + r() * 0.12})`; x.lineWidth = 0.6 + r() * 3; x.beginPath(); let px = r() * N, py = r() * N; x.moveTo(px, py); for (let s = 0; s < 8; s++) { px += (r() - 0.3) * 120; py += (r() - 0.5) * 90; x.lineTo(px, py); } x.stroke(); } }
    x.fillStyle = 'rgba(80,78,74,.55)'; for (let i = 0; i <= n; i++) { x.fillRect(i * q - 1, 0, 2, N); x.fillRect(0, i * q - 1, N, 2); }
  }, 1200, 1200);
  return makeTex('fconc', (x, N, r) => { x.fillStyle = base; x.fillRect(0, 0, N, N); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,40,40'},${r() * 0.08})`; const s = 1 + r() * 6; x.fillRect(r() * N, r() * N, s, s); } }, 1500, 1500);
}
function wallTex(id) {
  if (id === 'paint') return null;
  if (id === 'plaster') return makeTex('wpl', (x, N, r) => { x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '60,55,50'},${r() * 0.07})`; const s = 8 + r() * 46; x.beginPath(); x.ellipse(r() * N, r() * N, s, s * (0.4 + r() * 0.6), r() * 3, 0, 7); x.fill(); } }, 1000, 1000);
  if (id === 'brick') return makeTex('wbr', (x, N, r) => { x.fillStyle = '#f0ece6'; x.fillRect(0, 0, N, N); const rows = 8, rh = N / rows, bw = N / 4; for (let i = 0; i < rows; i++) for (let j = -1; j < 5; j++) { const ox = (i % 2) * bw / 2; const g = 0.62 + r() * 0.3; x.fillStyle = `rgb(${255 * g | 0},${248 * g | 0},${240 * g | 0})`; x.fillRect(j * bw + ox + 3, i * rh + 3, bw - 6, rh - 6); } }, 1040, 600);
  if (id === 'stripes') return makeTex('wst', (x, N) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#ebe7e1'; x.fillRect(i * N / 8, 0, N / 8, N); } x.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 8; i++) x.fillRect(i * N / 8, 0, 2, N); }, 800, 800);
  return makeTex('wsl', (x, N, r) => { x.fillStyle = '#3a3532'; x.fillRect(0, 0, N, N); const n = 6, w = N / n; for (let i = 0; i < n; i++) { x.fillStyle = shade('#ffffff', 0.86 + r() * 0.14); x.fillRect(i * w + 3, 0, w - 7, N); } }, 330, 330);
}
function texMat(info, color, len, hgt, rough) {
  const T = window.THREE, m = new T.MeshStandardMaterial({ color: new T.Color(color).convertSRGBToLinear(), roughness: rough || 0.9 });
  if (info) { const t = info.tex.clone(); t.needsUpdate = true; t.repeat.set(len / info.mmW, hgt / info.mmH); m.map = t; }
  m.userData.own = true; return m;
}
function buildRoom(box, LY, RM) {
  const T = window.THREE, g = new T.Group(), O = RM.objs || {};
  const own = m => { m.userData.own = true; if (m.geometry) m.geometry.userData = { own: true }; return m; };
  const mesh = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.userData.own = true; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const std = (hex, rough, metal, extra) => Object.assign(new T.MeshStandardMaterial({ color: new T.Color(hex).convertSRGBToLinear(), roughness: rough === undefined ? 0.8 : rough, metalness: metal || 0 }), extra || {});
  const side = LY && LY.side === 'right' ? 'right' : 'left';
  const zW = box.min.z - 2, Hroom = Math.max(2700, box.max.y + 250);
  // A divarı (arxa) və B divarı (yan)
  let ax0 = box.min.x - 700, ax1 = box.max.x + 700;
  if (O.window) { if (side === 'left') ax1 = Math.max(ax1, box.max.x + 2100); else ax0 = Math.min(ax0, box.min.x - 2100); }
  if (LY && LY.A > 0) { if (side === 'left') ax1 = Math.max(ax1, box.min.x + LY.A); else ax0 = Math.min(ax0, box.max.x - LY.A); }
  const xB = side === 'left' ? (LY && LY.isL ? box.min.x - 2 : ax0) : (LY && LY.isL ? box.max.x + 2 : ax1);
  if (side === 'left') ax0 = Math.max(ax0, xB); else ax1 = Math.min(ax1, xB);
  let bz1 = Math.max(box.max.z + 2200, zW + 3200); if (LY && LY.isL && LY.B > 0) bz1 = Math.max(bz1, zW + LY.B);
  const lenA = ax1 - ax0, lenB = bz1 - zW, wt = wallTex(RM.wallT);
  const wA = mesh(new T.PlaneGeometry(lenA, Hroom), texMat(wt, RM.wall, lenA, Hroom), (ax0 + ax1) / 2, Hroom / 2, zW); wA.castShadow = false;
  const wB = mesh(new T.PlaneGeometry(lenB, Hroom), texMat(wt, shadeHex(RM.wall, 0.96), lenB, Hroom), xB, Hroom / 2, (zW + bz1) / 2); wB.castShadow = false;
  wB.rotation.y = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
  const ft = floorTex(RM.floor), fl = mesh(new T.PlaneGeometry(lenA, lenB), texMat(ft, '#ffffff', lenA, lenB, RM.floor === 'marble' || RM.floor === 'tile' ? 0.35 : 0.62), (ax0 + ax1) / 2, 0, (zW + bz1) / 2);
  fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
  // divar plintusu
  const bbM = std('#f2f0ec', 0.6);
  mesh(new T.BoxGeometry(lenA, 70, 14), bbM, (ax0 + ax1) / 2, 35, zW + 7);
  mesh(new T.BoxGeometry(14, 70, lenB), bbM, xB + (side === 'left' ? 7 : -7), 35, (zW + bz1) / 2);
  // pəncərə
  const freeX = side === 'left' ? [box.max.x + 250, ax1 - 250] : [ax0 + 250, box.min.x - 250];
  if (O.window && freeX[1] - freeX[0] > 900) {
    const ww = Math.min(1400, freeX[1] - freeX[0]), cx = (freeX[0] + freeX[1]) / 2, y0 = 850, wh = Math.min(1450, Hroom - y0 - 250), fm = std('#f7f7f5', 0.4);
    mesh(new T.PlaneGeometry(ww - 60, wh - 60), std('#dfeefa', 0.1, 0, { emissive: new T.Color('#cfe6f7'), emissiveIntensity: 0.85 }), cx, y0 + wh / 2, zW + 3).castShadow = false;
    [[cx, y0 + 25, ww, 50], [cx, y0 + wh - 25, ww, 50], [cx - ww / 2 + 25, y0 + wh / 2, 50, wh], [cx + ww / 2 - 25, y0 + wh / 2, 50, wh], [cx, y0 + wh / 2, 40, wh]].forEach(([x, y, w, h]) => mesh(new T.BoxGeometry(w, h, 70), fm, x, y, zW + 35));
    mesh(new T.BoxGeometry(ww + 120, 30, 220), fm, cx, y0 - 15, zW + 110);
  }
  const front = box.max.z, endX = side === 'left' ? box.max.x : box.min.x, sgn = side === 'left' ? 1 : -1;
  // bitki
  if (O.plant) {
    const px = endX + sgn * 380, pz = Math.min(front - 150, zW + 420);
    mesh(new T.CylinderGeometry(170, 130, 360, 24), std('#b56a4a', 0.85), px, 180, pz);
    const lm = std('#3f6b3a', 0.75), r = rndGen(11);
    for (let i = 0; i < 14; i++) { const l = mesh(new T.SphereGeometry(70, 12, 8), lm, px + (r() - 0.5) * 260, 520 + r() * 520, pz + (r() - 0.5) * 260); l.scale.set(0.55, 2.2 + r(), 0.25); l.rotation.set((r() - 0.5) * 1.2, r() * 6, (r() - 0.5) * 1.2); }
  }
  // döşəmə lampası
  if (O.lamp) {
    const lx = (side === 'left' ? box.min.x : box.max.x) + (LY && LY.isL ? sgn * 900 : -sgn * 450), lz = front + 500, mm = std('#2b2b2b', 0.4, 0.6);
    mesh(new T.CylinderGeometry(160, 170, 20, 24), mm, lx, 10, lz);
    mesh(new T.CylinderGeometry(12, 12, 1500, 10), mm, lx, 760, lz);
    const sh = mesh(new T.CylinderGeometry(170, 230, 280, 28, 1, true), std('#f3e9d6', 0.9, 0, { emissive: new T.Color('#ffd9a0'), emissiveIntensity: 0.55, side: T.DoubleSide }), lx, 1560, lz); sh.castShadow = false;
    const pl = new T.PointLight(0xffd6a0, 0.28, 3200, 2); pl.position.set(lx, 1500, lz); g.add(pl);
  }
  // xalça
  if (O.rug) {
    const rw = Math.min(2400, Math.max(1400, box.max.x - box.min.x)), rx = (box.min.x + box.max.x) / 2 + (LY && LY.isL ? sgn * 400 : 0), rz = front + 1000;
    const rt = makeTex('rug', (x, N, r) => { x.fillStyle = '#c9b8a2'; x.fillRect(0, 0, N, N); x.strokeStyle = '#7c5f49'; x.lineWidth = 18; x.strokeRect(30, 30, N - 60, N - 60); x.lineWidth = 5; x.strokeRect(62, 62, N - 124, N - 124); for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(80,60,40,${r() * 0.06})`; x.fillRect(r() * N, r() * N, 2, 2); } }, 1, 1);
    const rtx = rt.tex.clone(); rtx.needsUpdate = true; const m = new T.MeshStandardMaterial({ map: rtx, roughness: 1 }); m.userData.own = true;
    const rug = mesh(new T.BoxGeometry(rw, 10, 1500), m, rx, 5, rz); rug.castShadow = false;
  }
  // kreslo
  if (O.chair) {
    const cx = (box.min.x + box.max.x) / 2 - sgn * 500, cz = front + 1900, fm = std('#6f7f8c', 0.95), lg = std('#5a4030', 0.6), c = new T.Group();
    const add = (geo, m, x, y, z) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; q.userData.own = true; c.add(q); };
    add(new T.BoxGeometry(760, 180, 720), fm, 0, 330, 0); add(new T.BoxGeometry(760, 520, 160), fm, 0, 640, 280);
    add(new T.BoxGeometry(130, 330, 720), fm, -315, 500, 0); add(new T.BoxGeometry(130, 330, 720), fm, 315, 500, 0);
    [[-330, -300], [330, -300], [-330, 300], [330, 300]].forEach(([x, z]) => add(new T.CylinderGeometry(18, 12, 240, 8), lg, x, 120, z));
    c.position.set(cx, 0, cz); c.rotation.y = Math.PI + sgn * 0.45; g.add(c);
  }
  g.traverse(o => { if (o.isMesh) { o.userData.own = true; if (o.material) o.material.userData.own = true; } });
  g.userData.bounds = { x0: ax0, x1: ax1, z0: zW, z1: bz1, h: Hroom };
  return g;
}
function shadeHex(hex, f) { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }
function setShadows(on, box) {
  const T = window.THREE;
  if (!!V.r.shadowMap.enabled !== on) { V.r.shadowMap.enabled = on; V.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); matCache.forEach(m => { m.needsUpdate = true; }); }
  V.d1.castShadow = on;
  V.hemi.intensity = on ? 0.62 : 0.82;
  if (on) {
    const sz = box.getSize(new T.Vector3()), R = Math.max(3500, sz.length() * 1.1);
    V.d1.position.set(-0.55, 1.1, 1).normalize().multiplyScalar(R * 1.6);
    const sc = V.d1.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 10; sc.far = R * 4; sc.updateProjectionMatrix();
    V.d1.shadow.mapSize.set(2048, 2048); V.d1.shadow.bias = -0.0006; V.d1.shadow.normalBias = 2;
    if (V.d1.shadow.map) { V.d1.shadow.map.dispose(); V.d1.shadow.map = null; }
    V.root.children.forEach(ch => { if (ch.userData.room) return; ch.traverse(o => { if (o.isMesh) { const tr = o.material && o.material.transparent; o.castShadow = !tr; o.receiveShadow = true; } }); });
  } else V.d1.position.set(-0.55, 1.1, 1);
}
function renderRoomSheet() {
  const p = P(), R = p.room, el = $('#roomBody');
  if (!el) return;
  const custom = !WALL_COLS.some(c => c[0].toLowerCase() === R.wall.toLowerCase());
  el.innerHTML = `
    <div class="line head"><span><b>Otağı göstər</b><br><span class="info">divarlar, döşəmə, işıq və kölgələr</span></span><button type="button" class="sw" role="switch" aria-checked="${R.on}" data-toggle="p.room.on" aria-label="Otağı göstər"></button></div>
    <h4 class="ph4" data-tl="Divar">Divarın rəngi</h4>
    <div class="fins">${WALL_COLS.map(([c, n]) => `<button type="button" class="fin" data-set="p.room.wall" data-v="${c}" aria-pressed="${R.wall.toLowerCase() === c}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>
    <label class="line"><span>Öz rəngi${custom ? ' (seçilib)' : ''}</span><input type="color" class="inp" style="width:72px;padding:2px" data-k="p.room.wall" value="${esc(R.wall)}"></label>
    <h4 class="ph4 nt">Divarın üzlüyü</h4>
    <div class="seg" role="group" style="flex-wrap:wrap">${WALL_T.map(([v, n]) => `<button type="button" data-set="p.room.wallT" data-v="${v}" aria-pressed="${R.wallT === v}">${n}</button>`).join('')}</div>
    <h4 class="ph4">Döşəmə</h4>
    <div class="fins">${FLOORS.map(([v, n, c]) => `<button type="button" class="fin" data-set="p.room.floor" data-v="${v}" aria-pressed="${R.floor === v}"><i style="background:${c};border-radius:4px"></i>${n}</button>`).join('')}</div>
    <h4 class="ph4">Əşyalar</h4>
    ${[['window', 'Pəncərə'], ['plant', 'Bitki (gül)'], ['lamp', 'Döşəmə lampası'], ['rug', 'Xalça'], ['chair', 'Kreslo']].map(([k, n]) => `<div class="line"><span>${n}</span><button type="button" class="sw" role="switch" aria-checked="${!!R.objs[k]}" data-toggle="p.room.objs.${k}" aria-label="${n}"></button></div>`).join('')}
    <p class="info">Şkafların rəngi, teksturası, qapıları və tutacaqları layihədə seçdiyiniz materiallardan götürülür. Bütün şkafları birlikdə görmək üçün «Hamısı» seçin.</p>
    <h4 class="ph4" data-tl="Render">Rakurslar (hər biri ayrıca şəkil)</h4>
    <div class="fins">${RVIEWS.map(([v, n]) => `<button type="button" class="fin" data-act="roomView" data-v="${v}" aria-pressed="${R.views.includes(v)}">${n}</button>`).join('')}</div>
    <h4 class="ph4 nt">Render keyfiyyəti</h4>
    <div class="seg" role="group" style="flex-wrap:wrap">${[[8, 'Sürətli'], [32, 'Yüksək'], [64, 'Ən yüksək'], [128, 'Ultra'], [256, 'Maksimum']].map(([v, n]) => `<button type="button" data-set="p.room.q" data-v="${v}" data-vt="int" aria-pressed="${R.q === v}">${n}</button>`).join('')}</div>
    <div class="seg" role="group" style="margin-top:8px">${[[1920, '1920 px'], [2400, '2400 px'], [3200, '3200 px']].map(([v, n]) => `<button type="button" data-set="p.room.px" data-v="${v}" data-vt="int" aria-pressed="${R.px === v}">${n}</button>`).join('')}</div>
    <p class="info">Yüksək keyfiyyətdə şəkil bir neçə dəfə çəkilib birləşdirilir: yumşaq kölgələr, künclərdə təbii qaralma, hamar kənarlar, metal tutacaqlarda əks olunma. «Ultra» və «Maksimum» şəkli 1,5 dəfə böyük çəkib kiçildir (əlavə kəskinlik). Kompüterdə «Maksimum» + 3 rakurs təxminən 3–6 dəqiqə çəkir.</p>
    <h4 class="ph4" data-tl="Real render">⚡ Real render (fizika)</h4>
    <p class="info" style="margin:0">İşıq fizikaya görə hesablanır: divardan-divara əks olunan işıq, fasadda parıltı, şüşədən keçən işıq, təbii yumşaq kölgə. Model, ölçü və dekor eynidir. <b>3D-də istədiyiniz rakursu qurun</b> — şəkil həmin baxışdan çəkilir. Şəkil saniyə-saniyə təmizlənir, istədiyiniz an saxlaya bilərsiniz.</p>
    <div class="seg" role="group" style="flex-wrap:wrap">${PTQ.map(([v, n, smp, px]) => `<button type="button" data-set="p.room.ptq" data-v="${v}" aria-pressed="${(R.ptq || 'max') === v}">${n} · ${smp} keçid · ${px} px</button>`).join('')}</div>
    <div class="row"><button type="button" class="btn pri" data-act="ptStart">⚡ Real render başlat</button></div>
    <div class="row keep"><button type="button" class="btn pri" data-act="doRender">Render — ${R.views.length} şəkil çək</button>${V.gallery ? '<button type="button" class="btn" data-act="galOpen">Son renderlər</button>' : ''}</div>
    <p class="info keep" style="margin:0">Render bitəndə hər şəkildə «AI ilə foto-real et» düyməsi olacaq.</p>`;
  tabify(el, 'Otaq');
}
// Ətraf mühit xəritəsi: işıqlı panelləri olan neytral otaq — metal və laklı səthlərdə əks olunma, yumşaq ümumi işıq
function envMap() {
  if (V.env) return V.env;
  const T = window.THREE, sc = new T.Scene();
  const box = new T.Mesh(new T.BoxGeometry(10, 6, 10), new T.MeshBasicMaterial({ color: new T.Color(0.32, 0.31, 0.29), side: T.BackSide })); box.position.y = 3; sc.add(box);
  const fl = new T.Mesh(new T.PlaneGeometry(10, 10), new T.MeshBasicMaterial({ color: new T.Color(0.35, 0.3, 0.26) })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; sc.add(fl);
  const panel = (w, h, x, y, z, ry, rx, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k * 0.98, k * 0.93), side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); sc.add(m); };
  panel(6, 4, 0, 5.95, 0, 0, Math.PI / 2, 1.2);          // tavan işığı
  panel(3, 2.4, -4.9, 2.8, 2, Math.PI / 2, 0, 2.6);     // pəncərə (sol)
  panel(4, 2, 0, 2.6, 4.95, 0, 0, 0.8);                 // ön divar
  const pm = new T.PMREMGenerator(V.r); V.env = pm.fromScene(sc, 0.04).texture; pm.dispose();
  sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return V.env;
}
function allMatsUpdate() { V.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); matCache.forEach(m => { m.needsUpdate = true; }); }
const RVIEWS = [['iso', 'Sol 3/4'], ['isoR', 'Sağ 3/4'], ['rFront', 'Öndən'], ['close', 'Yaxın plan'], ['high', 'Yuxarıdan'], ['cur', 'Cari baxış']];
async function doRender() {
  if (!V.ok || V.rendering) return;
  const T = window.THREE, p = P(), R = p.room || {}, N = R.q || 32;
  const W = Math.min(R.px || 2400, V.r.capabilities.maxTextureSize || 2400), H = Math.round(W * 3 / 4) & ~1;
  const views = (R.views && R.views.length ? R.views : ['iso']);
  const maxRB = Math.min(V.r.capabilities.maxTextureSize || 4096, (V.r.getContext().getParameter(V.r.getContext().MAX_RENDERBUFFER_SIZE)) || 4096);
  const ss = N >= 128 && W * 1.5 <= maxRB ? 1.5 : 1, Wi = Math.round(W * ss), Hi = Math.round(H * ss);
  closeSheets();
  const camPos = V.cam.position.clone(), camTg = V.ctl.target.clone();
  const prevDims = ui.dims; ui.dims = false; V.hq = true; rebuild3D(true);
  V.cam.position.copy(camPos); V.ctl.target.copy(camTg); V.ctl.update();
  V.rendering = true;
  const oldPR = V.r.getPixelRatio(), oldSize = V.r.getSize(new T.Vector2());
  const st = { tm: V.r.toneMapping, ex: V.r.toneMappingExposure, env: V.scene.environment, lines: V.lineMat.visible, hemi: V.hemi.intensity, d1i: V.d1.intensity, d1p: V.d1.position.clone(), ms: V.d1.shadow.mapSize.x };
  const d2 = V.scene.children.find(o => o.isDirectionalLight && o !== V.d1), d2i = d2 ? d2.intensity : 0;
  const smap = N >= 128 ? 4096 : 2048;
  const sky = new T.DirectionalLight(0xf4f6ff, 1.05); sky.castShadow = true; sky.shadow.mapSize.set(smap, smap); sky.shadow.bias = -0.0006; sky.shadow.normalBias = 2; V.scene.add(sky);
  let catcher = null, envSave = []; const out = [], t0 = Date.now();
  try {
    const box = new T.Box3(); V.root.children.forEach(ch => { if (!ch.userData.room) box.expandByObject(ch); });
    const roomOn = V.root.children.some(ch => ch.userData.room);
    if (!roomOn) { catcher = new T.Mesh(new T.PlaneGeometry(40000, 40000), new T.ShadowMaterial({ opacity: 0.22 })); catcher.rotation.x = -Math.PI / 2; catcher.position.y = 0.5; catcher.receiveShadow = true; V.scene.add(catcher); if (V.floor) V.floor.visible = false; }
    setShadows(true, box);
    V.r.toneMapping = T.ACESFilmicToneMapping; V.r.toneMappingExposure = 0.82; V.scene.environment = envMap();
    V.lineMat.visible = false; V.hemi.intensity = 0.06; V.d1.intensity = 1.9; if (d2) d2.intensity = 0.05;
    V.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { if ('envMapIntensity' in m) { envSave.push([m, m.envMapIntensity]); m.envMapIntensity = (m.metalness || 0) > 0.5 || m.clearcoat ? 1 : 0.38; } }); });
    V.d1.shadow.mapSize.set(4096, 4096); if (V.d1.shadow.map) { V.d1.shadow.map.dispose(); V.d1.shadow.map = null; }
    allMatsUpdate();
    const sz = box.getSize(new T.Vector3()), Rd = Math.max(3500, sz.length() * 1.1), sc = sky.shadow.camera;
    sc.left = -Rd; sc.right = Rd; sc.top = Rd; sc.bottom = -Rd; sc.near = 10; sc.far = Rd * 4; sc.updateProjectionMatrix();
    V.r.setPixelRatio(1); V.r.setSize(Wi, Hi, false); V.cam.aspect = Wi / Hi; V.cam.updateProjectionMatrix();
    const acc = document.createElement('canvas'); acc.width = Wi; acc.height = Hi; const ax = acc.getContext('2d');
    const grp = document.createElement('canvas'); grp.width = Wi; grp.height = Hi; const gx = grp.getContext('2d');
    const key = new T.Vector3(-0.55, 1.1, 1).normalize(), G = Math.min(8, N);
    for (let vi = 0; vi < views.length; vi++) {
      const vw = views[vi];
      if (vw === 'cur') { V.cam.position.copy(camPos); V.ctl.target.copy(camTg); V.ctl.update(); }
      else fitCam(vw, true, vw === 'close' ? 1.18 : vw === 'high' ? 0.9 : 0.86);
      V.cam.updateMatrixWorld(true);
      const cam0 = V.cam.position.clone(), focD = cam0.distanceTo(V.ctl.target), camR = new T.Vector3().setFromMatrixColumn(V.cam.matrixWorld, 0), camU = new T.Vector3().setFromMatrixColumn(V.cam.matrixWorld, 1);
      const rnd = rndGen(97 + vi * 31);
      ax.clearRect(0, 0, Wi, Hi); gx.clearRect(0, 0, Wi, Hi);
      let g = 0, k = 0;
      for (let i = 0; i < N; i++) {
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.14;
        V.d1.position.copy(key.clone().add(new T.Vector3(Math.cos(a) * rr, Math.sin(a) * rr * 0.6, Math.sin(a) * rr)).normalize().multiplyScalar(Rd * 1.6));
        const u = rnd(), v = rnd(), th = 2 * Math.PI * u, ph = Math.acos(0.25 + 0.75 * v);
        sky.position.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.abs(Math.sin(ph) * Math.sin(th)) * 0.8 + 0.2).normalize().multiplyScalar(Rd * 1.6);
        const aa = rnd() * Math.PI * 2, ar = Math.sqrt(rnd()) * focD * (vw === 'close' ? 0.005 : 0.0035);
        V.cam.position.copy(cam0).addScaledVector(camR, Math.cos(aa) * ar).addScaledVector(camU, Math.sin(aa) * ar); V.cam.lookAt(V.ctl.target);
        V.cam.setViewOffset(Wi, Hi, rnd() - 0.5, rnd() - 0.5, Wi, Hi);
        V.r.render(V.scene, V.cam);
        gx.globalAlpha = 1 / (k + 1); gx.drawImage(V.r.domElement, 0, 0); k++;
        if (k === G || i === N - 1) { ax.globalAlpha = 1 / (g + 1); ax.drawImage(grp, 0, 0); g++; k = 0; gx.globalAlpha = 1; gx.clearRect(0, 0, Wi, Hi); }
        if (i % 2 === 1 || N <= 8) {
          const done = (vi * N + i + 1) / (views.length * N), el = (Date.now() - t0) / 1000, left = done > 0.02 ? Math.round(el / done - el) : null;
          msg3D(`Render ${vi + 1}/${views.length} · ${Math.round(done * 100)}%${left !== null ? ' · ~' + (left >= 60 ? Math.round(left / 60) + ' dəq' : left + ' san') + ' qalıb' : ''}`);
          await new Promise(r => requestAnimationFrame(r));
        }
      }
      V.cam.clearViewOffset(); V.cam.position.copy(cam0); V.cam.lookAt(V.ctl.target);
      ax.globalAlpha = 1;
      // son emal: kiçiltmə (supersampling), kontrast, vinyet
      const fin = document.createElement('canvas'); fin.width = W; fin.height = H; const fx = fin.getContext('2d');
      fx.imageSmoothingEnabled = true; fx.imageSmoothingQuality = 'high';
      fx.filter = 'contrast(1.07) saturate(1.06)'; fx.drawImage(acc, 0, 0, W, H); fx.filter = 'none';
      const vg = fx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.6);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.22)'); fx.fillStyle = vg; fx.fillRect(0, 0, W, H);
      out.push({ view: vw, name: (RVIEWS.find(r => r[0] === vw) || [0, vw])[1], url: fin.toDataURL('image/jpeg', 0.94), ai: null });
    }
  } catch (e) { console.warn(e); toast('Render alınmadı — keyfiyyəti və ya ölçünü azaldıb yenidən cəhd edin'); }
  finally {
    msg3D('');
    V.cam.clearViewOffset(); envSave.forEach(([m, v]) => { m.envMapIntensity = v; });
    V.scene.remove(sky); if (sky.shadow.map) sky.shadow.map.dispose();
    if (catcher) { V.scene.remove(catcher); catcher.geometry.dispose(); catcher.material.dispose(); }
    V.r.toneMapping = st.tm; V.r.toneMappingExposure = st.ex; V.scene.environment = st.env; V.lineMat.visible = st.lines;
    V.hemi.intensity = st.hemi; V.d1.intensity = st.d1i; V.d1.position.copy(st.d1p); if (d2) d2.intensity = d2i;
    V.d1.shadow.mapSize.set(st.ms || 2048, st.ms || 2048); if (V.d1.shadow.map) { V.d1.shadow.map.dispose(); V.d1.shadow.map = null; }
    allMatsUpdate();
    V.r.setPixelRatio(oldPR); V.r.setSize(Math.max(1, oldSize.x), Math.max(1, oldSize.y), false);
    V.rendering = false; V.hq = false; resize3D(); ui.dims = prevDims; rebuild3D(true);
    V.cam.position.copy(camPos); V.ctl.target.copy(camTg); V.ctl.update(); kick();
  }
  if (!out.length) return;
  V.gallery = { items: out, W, H, N, secs: Math.round((Date.now() - t0) / 1000) };
  renderGallery(); openSheet('#shGal');
}
/* ---------- Real render: path tracing (three-gpu-pathtracer, WebGL) — eyni səhnə, fiziki işıq ----------
   Kitabxana yalnız burada yüklənir (vendor/pathtracer.js, three r187 ayrıca nüsxə) — əsas 3D-yə toxunmur. */
const isTouch = () => (navigator.maxTouchPoints || 0) > 0 || /iPad|iPhone|Android/i.test(navigator.userAgent);
const PTQ = [['fast', 'Sürətli', 200, 1280], ['high', 'Yüksək', 700, 1920], ['max', 'Maksimum', 2000, 2400]];
const PTS = { run: false };
function ptLoad() {
  if (window.PT) return Promise.resolve(window.PT);
  return new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'vendor/pathtracer.js'; sc.onload = () => window.PT ? ok(window.PT) : no(new Error('Kitabxana açılmadı')); sc.onerror = () => no(new Error('Real render kitabxanası yüklənmədi — internetə qoşulub bir dəfə açın')); document.head.appendChild(sc); });
}
function ptAttr(T, a) {
  const n = a.count, k = a.itemSize, arr = new Float32Array(n * k);
  for (let i = 0; i < n; i++) { arr[i * k] = a.getX(i); if (k > 1) arr[i * k + 1] = a.getY(i); if (k > 2) arr[i * k + 2] = a.getZ(i); if (k > 3) arr[i * k + 3] = a.getW(i); }
  return new T.BufferAttribute(arr, k, a.normalized);
}
// köhnə materialı (r13x) yeni fiziki materiala çevirir; tətbiq rəngləri artıq xətti saxlayır (convertSRGBToLinear) — olduğu kimi köçürülür
function ptMaterial(T, m, cache, texs) {
  if (cache.has(m.uuid)) return cache.get(m.uuid);
  const N = new T.MeshPhysicalMaterial();
  const srgb = (dst, c) => dst.setRGB(c.r, c.g, c.b, T.LinearSRGBColorSpace);
  if (m.color) srgb(N.color, m.color);
  N.roughness = m.roughness !== undefined ? m.roughness : 0.7; N.metalness = m.metalness !== undefined ? m.metalness : 0;
  if (m.clearcoat) { N.clearcoat = m.clearcoat; N.clearcoatRoughness = m.clearcoatRoughness || 0.1; }
  if (m.map && m.map.image) {
    let t = texs.get(m.map.uuid);
    if (!t) { const o = m.map; t = new T.Texture(o.image); t.wrapS = o.wrapS; t.wrapT = o.wrapT; t.repeat.copy(o.repeat); t.offset.copy(o.offset); t.rotation = o.rotation || 0; t.flipY = o.flipY; t.colorSpace = o.encoding === 3001 ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; texs.set(o.uuid, t); }
    N.map = t;
  }
  N.side = m.side === 1 ? T.BackSide : m.side === 2 ? T.DoubleSide : T.FrontSide;
  if (m.transparent && m.opacity < 0.98) {
    if (m.opacity < 0.75) { N.transmission = 1; N.roughness = Math.min(N.roughness, 0.06); N.ior = 1.5; N.thickness = 4; N.metalness = 0; }
    else { N.transparent = true; N.opacity = m.opacity; }
  }
  if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.01 && (m.emissiveIntensity || 1) > 0) { srgb(N.emissive, m.emissive); N.emissiveIntensity = (m.emissiveIntensity || 1) * 4; }   // pəncərə, lampa — işıq mənbəyi
  if (m.isMeshBasicMaterial && !m.map) { N.roughness = 0.9; }
  cache.set(m.uuid, N);
  return N;
}
// 3D-dəki səhnəni (ölçü/xətt/kölgə qəbuledicisi olmadan) yeni three-yə köçürür
function ptCapture(T) {
  const sc = new T.Scene(), cache = new Map(), texs = new Map(), imgs = new Set();
  V.root.updateMatrixWorld(true);
  const shown = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const M4 = new T.Matrix4(), M5 = new T.Matrix4();
  V.root.traverse(o => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position || !shown(o)) return;
    const ms = [].concat(o.material || []); if (!ms.length || ms.some(m => m.isShadowMaterial || m.isLineBasicMaterial || m.isSpriteMaterial || (m.transparent && m.opacity < 0.02))) return;
    const g0 = o.geometry, g = new T.BufferGeometry();
    ['position', 'normal', 'uv'].forEach(k => { if (g0.attributes[k]) g.setAttribute(k, ptAttr(T, g0.attributes[k])); });
    if (g0.index) g.setIndex(new T.BufferAttribute(Uint32Array.from(g0.index.array), 1));
    (g0.groups || []).forEach(q => g.addGroup(q.start, q.count, q.materialIndex));
    if (!g.attributes.normal) g.computeVertexNormals();
    const mat = Array.isArray(o.material) ? o.material.map(m => ptMaterial(T, m, cache, texs)) : ptMaterial(T, o.material, cache, texs);
    ms.forEach(m => { if (m.map && m.map.image && m.map.image.tagName === 'IMG') imgs.add(m.map.image); });
    const add = mw => { const n = new T.Mesh(g, mat); n.matrixAutoUpdate = false; n.matrix.copy(mw); sc.add(n); };
    M4.fromArray(o.matrixWorld.elements);
    if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { const a = new o.matrixWorld.constructor(); o.getMatrixAt(i, a); M5.fromArray(a.elements); add(M4.clone().multiply(M5)); } }
    else add(M4.clone());
  });
  sc.updateMatrixWorld(true);
  return { sc, imgs: [...imgs] };
}
async function ptStart() {
  if (!V.ok) { if (!init3D()) { toast('3D bu cihazda açılmadı'); return; } }
  if (PTS.run) return;
  const p = P(), R = p.room || {}, Q = PTQ.find(q => q[0] === (R.ptq || 'max')) || PTQ[2];
  closeSheets(); setTab('3d');
  const view = $('#ptView'); view.hidden = false; $('#ptMsg').textContent = 'Kitabxana yüklənir…'; $('#ptProg').style.width = '0%'; $('#ptTitle').textContent = 'Real render · ' + Q[1];
  let PT;
  try { PT = await ptLoad(); } catch (e) { toast(e.message); view.hidden = true; return; }
  const T = PT.THREE;
  // ölçü xətləri olmadan, yüksək keyfiyyətli 3D
  const camPos = V.cam.position.clone(), camTg = V.ctl.target.clone(), prevDims = ui.dims;
  ui.dims = false; V.hq = true; rebuild3D(true); V.cam.position.copy(camPos); V.ctl.target.copy(camTg); V.ctl.update(); V.cam.updateMatrixWorld(true);
  const cvMain = V.r.domElement, asp = (cvMain.clientWidth || 4) / (cvMain.clientHeight || 3);
  let cap;
  try { cap = ptCapture(T); } catch (e) { logErr(e, 'pt capture'); toast('Səhnə köçürülmədi'); view.hidden = true; ui.dims = prevDims; V.hq = false; rebuild3D(true); return; }
  const roomOn = !!(V.root && V.root.children.some(ch => ch.userData.room));
  const box0 = new window.THREE.Box3(); V.root.children.forEach(ch => { if (!ch.userData.room) box0.expandByObject(ch); });
  const rbox = new window.THREE.Box3().setFromObject(V.root);
  ui.dims = prevDims; V.hq = false; rebuild3D(true); V.cam.position.copy(camPos); V.ctl.target.copy(camTg); V.ctl.update(); kick();
  $('#ptMsg').textContent = 'Şəkillər hazırlanır…';
  await Promise.all(cap.imgs.map(im => im.complete ? 0 : new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); setTimeout(r, 8000); })));
  // ölçü: maksimum en, cihazın imkanına görə
  const W = Q[3], H = Math.round(W / asp / 2) * 2;
  const cv = document.createElement('canvas'); cv.id = 'ptCv'; $('#ptCv').replaceWith(cv); cv.width = W; cv.height = H;   // əvvəlki kontekst buraxılıb — hər dəfə yeni kanvas
  let r;
  try { r = new T.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); }
  catch (e) { toast('Bu cihazda real render açılmadı (WebGL2 lazımdır)'); view.hidden = true; return; }
  const maxT = r.capabilities.maxTextureSize || 4096;
  if (W > maxT) { r.dispose(); toast('Ölçü bu cihaz üçün böyükdür — «Yüksək» seçin'); view.hidden = true; return; }
  r.setPixelRatio(1); r.setSize(W, H, false); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.9; r.outputColorSpace = T.SRGBColorSpace;
  const sc = cap.sc, c0 = box0.isEmpty() ? new window.THREE.Vector3() : box0.getCenter(new window.THREE.Vector3()), s0 = box0.isEmpty() ? new window.THREE.Vector3(2000, 2000, 600) : box0.getSize(new window.THREE.Vector3());
  // ətraf: yumşaq səma (yuxarı açıq, aşağı isti boz) — bütün əks olunmalar ondan
  const env = new PT.GradientEquirectTexture(); env.topColor.set(0xffffff); env.bottomColor.set(0x8d857b); env.exponent = 2; env.update();
  sc.environment = env; sc.environmentIntensity = roomOn ? 0.5 : 0.45;
  sc.background = roomOn ? env : new T.Color(0xf2efea); sc.backgroundIntensity = 1;
  if (!roomOn) {   // studiya: şkaf real kimi divarın önündə — mat döşəmə, arxa divar, pəncərə kimi əsas işıq və yumşaq əks işıq
    const mt = (r0, g0, b0, ro) => new T.MeshPhysicalMaterial({ color: new T.Color().setRGB(r0, g0, b0, T.SRGBColorSpace), roughness: ro });
    const fl = new T.Mesh(new T.PlaneGeometry(40000, 40000), mt(0.80, 0.76, 0.71, 0.85)); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.5; sc.add(fl);
    const wl = new T.Mesh(new T.PlaneGeometry(40000, 12000), mt(0.84, 0.82, 0.78, 0.95)); wl.position.set(c0.x, 6000, (box0.isEmpty() ? 0 : box0.min.z) - 3); sc.add(wl);
    const L = new PT.ShapedAreaLight(new T.Color(0xfff1e0), 11, Math.max(1200, s0.y * 0.7), Math.max(1400, s0.y * 0.9)); L.position.set(c0.x - s0.x * 0.5 - 1500, c0.y + s0.y * 0.9, c0.z + Math.max(2600, s0.x * 1.1)); L.lookAt(c0.x, c0.y * 0.7, c0.z); sc.add(L);
    const L2 = new PT.ShapedAreaLight(new T.Color(0xeaf0ff), 3, 3000, 2000); L2.position.set(c0.x + s0.x + 2200, c0.y + 1200, c0.z + 2400); L2.lookAt(c0.x, c0.y, c0.z); sc.add(L2);
  } else {   // otaq: tavanda geniş işıq
    const rs = rbox.getSize(new window.THREE.Vector3()), rc = rbox.getCenter(new window.THREE.Vector3());
    const L = new PT.ShapedAreaLight(new T.Color(0xfff2e2), 6, Math.max(1200, rs.x * 0.45), Math.max(900, rs.z * 0.45)); L.position.set(rc.x, rbox.max.y - 20, rc.z); L.lookAt(rc.x, 0, rc.z); sc.add(L);
  }
  const cam = new T.PerspectiveCamera(V.cam.fov, W / H, Math.max(1, V.cam.near), V.cam.far);
  const cm = new T.Matrix4().fromArray(V.cam.matrixWorld.elements); cm.decompose(cam.position, cam.quaternion, cam.scale); cam.updateMatrixWorld(true);
  const pt = new PT.WebGLPathTracer(r);
  pt.bounces = Q[0] === 'max' ? 10 : Q[0] === 'high' ? 7 : 5; pt.transmissiveBounces = 10; pt.filterGlossyFactor = 0.5; pt.minSamples = 1; pt.fadeDuration = 0; pt.renderDelay = 0; pt.dynamicLowRes = false;
  pt.tiles.set(isTouch() ? 3 : 2, isTouch() ? 3 : 2);
  const dq = new PT.FullScreenQuad(new PT.DenoiseMaterial({ map: null, blending: T.NoBlending }));
  pt.renderToCanvasCallback = (target, rr, quad) => {
    const n = pt.samples;
    if ($('#ptDen').checked && n >= 4) { dq.material.map = target.texture; dq.material.sigma = Math.max(1.6, 5 * Math.sqrt(16 / Math.max(16, n))); dq.material.threshold = n > 400 ? 0.015 : 0.03; dq.render(rr); }
    else { const ac = rr.autoClear; rr.autoClear = false; quad.render(rr); rr.autoClear = ac; }
  };
  $('#ptMsg').textContent = 'Səhnə qurulur (BVH)…'; await new Promise(res => setTimeout(res, 30));
  try { pt.setScene(sc, cam); } catch (e) { logErr(e, 'pt scene'); toast('Real render qurulmadı: ' + e.message); r.dispose(); view.hidden = true; return; }
  let wake = null; try { if (navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); } catch (e) { /* yox */ }
  Object.assign(PTS, { run: true, pt, r, sc, dq, target: Q[2], t0: Date.now(), wake, W, H, name: 'Real render · ' + Q[1] });
  const step = () => {
    if (!PTS.run || PTS.pt !== pt) return;
    try { pt.renderSample(); } catch (e) { logErr(e, 'pt sample'); toast('Render dayandı: ' + e.message); ptFinish(true); return; }
    const n = Math.floor(pt.samples), el = (Date.now() - PTS.t0) / 1000, k = Math.min(1, n / PTS.target), left = k > 0.02 ? Math.round(el / k - el) : null;
    $('#ptProg').style.width = (k * 100).toFixed(1) + '%';
    $('#ptMsg').textContent = n + ' / ' + PTS.target + ' keçid · ' + Math.round(el) + ' san' + (left !== null && k < 1 ? ' · ~' + (left >= 60 ? Math.round(left / 60) + ' dəq' : left + ' san') + ' qalıb' : '');
    if (n >= PTS.target) { $('#ptMsg').textContent = 'Hazırdır · ' + n + ' keçid · ' + Math.round(el) + ' san — «Saxla» basın'; PTS.done = true; return; }
    requestAnimationFrame(step);
  };
  PTS.done = false; requestAnimationFrame(step);
}
function ptFinish(save) {
  const S2 = PTS; if (!S2.pt) { $('#ptView').hidden = true; return; }
  S2.run = false;
  if (save) {
    const url = $('#ptCv').toDataURL('image/jpeg', 0.95), secs = Math.round((Date.now() - S2.t0) / 1000), it = { view: 'pt', name: S2.name + ' · ' + Math.floor(S2.pt.samples) + ' keçid', url, ai: null };
    if (V.gallery && V.gallery.items) V.gallery.items.unshift(it); else V.gallery = { items: [it], W: S2.W, H: S2.H, N: Math.floor(S2.pt.samples), secs };
  }
  try { S2.pt.dispose(); } catch (e) { /* yox */ }
  try { S2.dq.material.dispose(); S2.sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); } catch (e) { /* yox */ }
  try { S2.r.dispose(); S2.r.forceContextLoss(); } catch (e) { /* yox */ }
  try { if (S2.wake) S2.wake.release(); } catch (e) { /* yox */ }
  Object.keys(S2).forEach(k => { delete S2[k]; }); S2.run = false;
  $('#ptView').hidden = true;
  if (save) { renderGallery(); openSheet('#shGal'); toast('Real render saxlanıldı'); }
}
/* ---------- Render qalereyası və AI ilə foto-real emal ---------- */
const AIK = 'skaf.ai';
function aiCfg() { return Object.assign({ prov: 'openai', key: '', model: 'gpt-image-2.6-sunburst', extra: '', strength: 0.7, claude: true, src: 'device' }, LS.get(AIK) || {}); }
const AIINFO = { at: 0, d: null, err: '' };
function aiInfoLoad(force) {
  const c = erpCfg(); if (!c.url || !c.key || (!force && Date.now() - AIINFO.at < 60000)) return; AIINFO.at = Date.now();
  erpFetch('?a=aiinfo').then(j => { AIINFO.d = j; AIINFO.err = ''; }).catch(e => { AIINFO.d = null; AIINFO.err = e.message; }).then(() => { if ($('#shGal') && !$('#shGal').hidden) { const o = $('#galBody details:not(.aiprm)'), op = o && o.open; renderGallery(); const d = $('#galBody details:not(.aiprm)'); if (d && op) d.open = true; } });
}
const aiOnErp = () => aiCfg().src === 'erp';
const aiHasKey = () => aiOnErp() ? !!(erpCfg().url && erpCfg().key) : !!aiCfg().key;
const aiClaudeOn = () => { const c = erpCfg(); return aiCfg().claude !== false && !!(c.url && c.key); };
function renderGallery() {
  const G = V.gallery, el = $('#galBody'); if (!G || !el) return;
  const ai = aiCfg(); if (ai.src === 'erp' || aiClaudeOn()) aiInfoLoad();
  el.innerHTML = `<p class="info" style="margin:0">${G.items.length} şəkil · ${G.W}×${G.H} px · ${G.N} keçid · ${G.secs >= 60 ? Math.round(G.secs / 60) + ' dəq' : G.secs + ' san'}</p>
    ${G.items.map((it, i) => `<div class="gitem">
      <div class="row" style="justify-content:space-between"><b>${esc(it.name)}</b><span class="info">${it.ai === 'busy' ? (it.st || 'AI işləyir…') : ''}</span></div>
      <img src="${it.url}" alt="${esc(it.name)}">
      ${it.ai && it.ai !== 'busy' ? `<div class="info" style="margin-top:6px">AI foto-real variant</div><img src="${it.ai}" alt="AI">` : ''}
      ${it.prompt && it.ai !== 'busy' ? `<details class="aiprm"><summary class="info">Prompt${it.pby ? ' — ' + esc(it.pby) : ''}</summary><p class="info">${esc(it.prompt)}</p></details>` : ''}
      <div class="row"><button type="button" class="btn" data-act="galDl" data-i="${i}">Yüklə</button>
        ${it.ai && it.ai !== 'busy' ? `<button type="button" class="btn" data-act="galDlAi" data-i="${i}">AI şəklini yüklə</button>` : ''}
        <button type="button" class="btn pri" data-act="galAi" data-i="${i}"${it.ai === 'busy' ? ' disabled' : ''}>${it.ai && it.ai !== 'busy' ? 'AI ilə yenidən' : 'AI ilə foto-real et'}</button></div>
    </div>`).join('')}
    <div class="row"><button type="button" class="btn pri" data-act="galAll">Hamısını yüklə</button></div>
    <details class="box"><summary>AI render ayarları${aiHasKey() ? '' : ' <span class="tag">açar yoxdur</span>'}<svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><div class="cons">
      <p class="info">AI xidməti proqramın çəkdiyi şəkli götürür və eyni rakursda foto kimi yenidən çəkir: real işıq, əks olunma, faktura. Ödənişli xidmətdir — açarı xidmətin saytında alırsınız. ${ai.src === 'erp' ? 'Açar ERP serverində saxlanır, telefonlarda olmur.' : 'Açar yalnız bu cihazda saxlanır.'}</p>
      <div class="seg" role="group"><button type="button" data-act="aiProv" data-v="openai" aria-pressed="${ai.prov === 'openai'}">OpenAI</button><button type="button" data-act="aiProv" data-v="stability" aria-pressed="${ai.prov === 'stability'}">Stability AI</button></div>
      <div class="fld"><span>Açar harada saxlanır</span><div class="seg" role="group"><button type="button" data-act="aiSrc" data-v="device" aria-pressed="${ai.src !== 'erp'}">Bu cihazda</button><button type="button" data-act="aiSrc" data-v="erp" aria-pressed="${ai.src === 'erp'}">ERP serverində</button></div></div>
      ${ai.src === 'erp' ? `<p class="info" style="margin:0">${!(erpCfg().url && erpCfg().key) ? '<b class="warn-t">ERP bağlantısı qurulmayıb</b> — əvvəl Ayarlar → ERP.' : AIINFO.d ? (AIINFO.d[ai.prov] ? '✓ Serverdə ' + (ai.prov === 'openai' ? 'OpenAI' : 'Stability') + ' açarı var. Telefona açar yazmaq lazım deyil.' : '<b class="warn-t">Serverdə ' + (ai.prov === 'openai' ? 'OPENAI_API_KEY' : 'STABILITY_API_KEY') + ' yoxdur</b> — ERP-nin config.local.php faylına yazın.') + (AIINFO.d.claude ? '' : ' Claude açarı (AI_API_KEY) da yoxdur.') : AIINFO.err ? 'ERP: ' + esc(AIINFO.err) : 'Server yoxlanır…'}</p>` : `<label class="fld"><span>API açarı</span><input class="inp" type="password" autocomplete="off" data-ai="key" value="${esc(ai.key)}" placeholder="sk-…"></label>`}
      ${ai.prov === 'openai' ? `<label class="fld"><span>Model</span><input class="inp" data-ai="model" value="${esc(ai.model)}"></label>` : `<label class="fld"><span>Formaya sadiqlik (0–1)<br><span class="info">yuxarı — ölçü və forma dəqiq qalır</span></span><input class="inp" inputmode="decimal" data-ai="strength" value="${esc(String(ai.strength))}"></label>`}
      <div class="fld"><span>Promptu kim yazsın</span><div class="seg" role="group"><button type="button" data-act="aiCl" data-v="1" aria-pressed="${ai.claude !== false}">Claude (ERP)</button><button type="button" data-act="aiCl" data-v="0" aria-pressed="${ai.claude === false}">Sadə şablon</button></div></div>
      <p class="info" style="margin:0">${ai.claude === false ? 'Prompt proqramdakı materiallardan avtomatik yığılır.' : erpCfg().url && erpCfg().key ? 'Claude şəklə baxır, şkafları, qapı və siyirmə sayını, dekorları görür və şəkil xidməti üçün dəqiq prompt yazır. Claude açarı ERP serverində saxlanır (config.local.php → AI_API_KEY).' : '<b class="warn-t">ERP bağlantısı qurulmayıb</b> — Claude ERP üzərindən işləyir, hələlik sadə şablon istifadə olunur.'}</p>
      <label class="fld"><span>Əlavə istək (ingiliscə daha yaxşı işləyir)</span><input class="inp" data-ai="extra" value="${esc(ai.extra)}" placeholder="məs. scandinavian style, evening light"></label>
      <p class="info" style="margin:0">${ai.prov === 'openai' ? 'OpenAI: platform.openai.com → API keys. Şəkil başına təxminən 0,1–0,3 $.' : 'Stability AI: platform.stability.ai → API keys. «Structure» rejimi şkafın formasını dəqiq saxlayır.'}</p>
    </div></details>`;
}
function aiPrompt() {
  const p = P(), R = p.room || {}, c = C(), mats = new Set();
  p.cabinets.forEach(cb => { const b = E.matById(S, cb.body), f = E.matById(S, cb.facade); mats.add(`carcass ${b.name} (${b.color})`); mats.add(`fronts ${f.name} (${f.color})${/MDF/i.test(f.name) ? ' lacquered' : ''}`); });
  const fl = (FLOORS.find(f => f[0] === R.floor) || [0, 'oak laminate'])[1], wt = (WALL_T.find(w => w[0] === R.wallT) || [0, 'paint'])[1];
  void c;
  return `Turn this 3D visualization into a photorealistic interior photograph. Keep EXACTLY the same camera angle, composition, furniture geometry, proportions, number and position of doors, drawers, shelves and handles. Do not add, remove or move any furniture part. Materials: ${[...mats].join('; ')}; metal handles. Room: wall color ${R.wall} (${wt}), floor: ${fl}. Natural soft daylight, realistic global illumination and contact shadows, subtle reflections, high detail wood texture, professional architectural photography, 35mm lens, sharp focus.${aiCfg().extra ? ' ' + aiCfg().extra : ''}`;
}
/* Claude (ERP serveri üzərindən) 3D şəklə baxıb şəkil xidməti üçün prompt yazır; alınmasa sadə şablon */
function aiCtx() {
  const p = P(), R = p.room || {}, L = [];
  p.cabinets.forEach(cb => { const b = E.matById(S, cb.body), f = E.matById(S, cb.facade), hd = cb.handle || {}, h = hd.none ? 'none (push-to-open)' : E.HANDLE_BY[hd.id] ? E.HANDLE_BY[hd.id].type + ' ' + (E.HANDLE_BY[hd.id].size || '') + ' ' + ((E.FIN_BY[hd.fin] || {}).name || hd.fin || '') : '';
    L.push(`- ${cb.name || cb.kind}: ${fmt(cb.W)}×${fmt(cb.H)}×${fmt(cb.D)} mm; carcass ${b.name} (${b.color}); fronts ${f.name} (${f.color})${/MDF/i.test(f.name) ? ', lacquered MDF' : ''}${h ? '; handles ' + h : ''}`); });
  const fl = (FLOORS.find(f => f[0] === R.floor) || [0, 'oak laminate'])[1], wt = (WALL_T.find(w => w[0] === R.wallT) || [0, 'paint'])[1];
  return `Furniture (${p.cabinets.length}):\n${L.join('\n')}\nRoom: wall color ${R.wall || 'white'} (${wt}); floor ${fl}.\nFallback template prompt: ${aiPrompt()}`;
}
async function aiJpeg(src, max) {
  const im = new Image(); im.src = src; await im.decode();
  const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
  cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.85);
}
async function aiClaudePrompt(it) {
  const ai = aiCfg(), j = await erpFetch('?a=aiprompt', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: (await aiJpeg(it.url, 1568)).split(',')[1], ctx: aiCtx(), extra: ai.extra || '', prov: ai.prov }) });
  return String(j.prompt || '');
}
async function aiRender(i) {
  const G = V.gallery, it = G && G.items[i], ai = aiCfg(); if (!it) return;
  if (!aiHasKey()) { toast(aiOnErp() ? 'Əvvəl ERP bağlantısını qurun (Ayarlar → ERP)' : 'Əvvəlcə aşağıda AI render ayarlarına API açarını yazın'); const d = $('#galBody details:not(.aiprm)'); if (d) d.open = true; return; }
  it.ai = 'busy'; it.st = ''; renderGallery();
  try {
    let url, prompt = '';
    if (aiClaudeOn()) {
      it.st = 'Claude prompt yazır…'; renderGallery();
      try { prompt = await aiClaudePrompt(it); it.pby = 'Claude'; } catch (e) { toast('Claude: ' + String(e && e.message || e).slice(0, 120) + ' — sadə şablonla davam edirəm'); }
    }
    if (!prompt) { prompt = aiPrompt(); it.pby = 'şablon'; }
    it.prompt = prompt; it.st = 'AI şəkli çəkir…'; renderGallery();
    if (aiOnErp()) {
      const j = await erpFetch('?a=airender', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prov: ai.prov, image: (await aiJpeg(it.url, 2048)).split(',')[1], prompt, model: ai.model || '', strength: Math.max(0, Math.min(1, +ai.strength || 0.7)) }) });
      url = 'data:' + (j.mime || 'image/jpeg') + ';base64,' + j.image;
    } else if (ai.prov === 'openai') {
      const r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: 'Bearer ' + ai.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: ai.model || 'gpt-image-2.6-sunburst', prompt, images: [{ image_url: it.url }], size: '2048x1536', quality: 'high', output_format: 'jpeg', n: 1 }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status));
      url = 'data:image/jpeg;base64,' + j.data[0].b64_json;
    } else {
      const fd = new FormData(); fd.append('image', await (await fetch(it.url)).blob(), 'render.jpg'); fd.append('prompt', prompt.slice(0, 10000));
      fd.append('control_strength', String(Math.max(0, Math.min(1, +ai.strength || 0.7)))); fd.append('output_format', 'jpeg');
      const r = await fetch('https://api.stability.ai/v2beta/stable-image/control/structure', { method: 'POST', headers: { Authorization: 'Bearer ' + ai.key, Accept: 'image/*' }, body: fd });
      if (!r.ok) { const t = await r.text().catch(() => ''); throw new Error(t.slice(0, 200) || ('HTTP ' + r.status)); }
      const blob = await r.blob(); url = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
    }
    it.ai = url; toast('AI şəkli hazırdır');
  } catch (e) {
    it.ai = null;
    const m = String(e && e.message || e);
    toast(/Failed to fetch|NetworkError|Load failed/i.test(m) ? 'AI xidmətinə qoşulmaq olmadı — interneti yoxlayın; brauzer bloklayırsa kompüter proqramında sınayın' : 'AI xətası: ' + m.slice(0, 140));
  }
  renderGallery();
}

/* ================= İxrac: mətn, CSV, JSON ================= */
function cutText() {
  const p = P(), A = calc();
  const L = [];
  L.push('*Kəsim siyahısı* — ' + (p.customer.name || 'Adsız layihə'));
  L.push((dateAz(p.measureDate) || dateAz(today())) + ' · ' + cabCount(p) + ' şkaf');
  p.cabinets.forEach((c, i) => L.push('Ş' + (i + 1) + ': ' + c.name + ' — ' + fmt(c.W) + '×' + fmt(c.H) + '×' + fmt(c.D)));
  A.cut.groups.forEach((g, gi) => {
    L.push('');
    L.push('*' + g.mat.name + ', ' + fmt(g.mat.t) + ' mm* — ' + g.count + ' detal, ' + dec(g.area, 2) + ' m², ' + sheetsOf(A.nests[gi]) + ' list' + (g.mat.grain ? ' (tekstura boyunca)' : ''));
    g.rows.forEach(r => L.push(r.no + ') ' + r.name + ' — ' + fmt(r.cL) + '×' + fmt(r.cW) + ' — ' + r.qty + ' əd.' + (r.edges.some(Boolean) ? ' · kromka ' + E.edgeCode(r.edges) : '') + (r.ops ? ' · ' + E.opsText(r.ops) : '')));
  });
  const ed = A.cut.edges;
  L.push('');
  L.push('Kromka: ' + Object.keys(ed).sort((a, b) => b - a).map(k => k.replace('.', ',') + ' mm — ' + dec(ed[k], 1) + ' m').join(', '));
  L.push('(Uzunluq × en, mm. U — uzun tərəf, Q — qısa tərəf.)');
  return L.join('\n');
}
function quoteText() {
  const p = P(), c = calc().cost, L = [];
  L.push('*Kommersiya təklifi* — ' + (p.customer.name || 'müştəri'));
  p.cabinets.forEach((cb, i) => L.push((i + 1) + ') ' + cb.name + ': ' + fmt(cb.W) + '×' + fmt(cb.H) + '×' + fmt(cb.D) + ' mm, ' + specLine(cb)));
  L.push('');
  L.push('Qiymət: ' + money(c.final));
  if (c.paid) L.push('Beh: ' + money(c.paid) + ' · Qalıq: ' + money(c.rest));
  if (p.dueDate) L.push('Təhvil: ' + dateAz(p.dueDate));
  if (S.shop.name || S.shop.phone) L.push([S.shop.name, S.shop.phone].filter(Boolean).join(', '));
  return L.join('\n');
}
function specLine(c) {
  const b = E.build(c, S);
  const a = [];
  a.push(b.isKupe ? 'kupe qapı ' + b.kupe.length + ' əd.' : b.isHinged ? 'petləli qapı ' + b.doorsInfo.length + ' əd.' : 'qapısız');
  const sh = b.secs.reduce((s, x) => s + x.shelves.length + (x.drawerShelf !== null ? 1 : 0), 0), dr = b.secs.reduce((s, x) => s + x.drawers.length, 0), rd = b.rods.length;
  if (sh) a.push(sh + ' rəf'); if (dr) a.push(dr + ' siyirmə'); if (rd) a.push(rd + ' asılqan');
  a.push('korpus ' + b.mats.body.name);
  if (b.isHinged || b.isKupe || dr) a.push('fasad ' + b.mats.facade.name);
  return a.join(', ');
}
function csvText() {
  const p = P(), A = calc(), sep = ';';
  const q = v => { const s = String(v == null ? '' : v); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = [['№', 'Material', 'Qalınlıq', 'Detal', 'Uzunluq', 'En', 'Say', 'Kromka U1', 'Kromka U2', 'Kromka Q1', 'Kromka Q2', 'Tekstura', 'Şkaf', 'Emal'].join(sep)];
  A.cut.groups.forEach(g => g.rows.forEach(r => rows.push([r.no, g.mat.name, fmt(g.mat.t), r.name, fmt(r.cL), fmt(r.cW), r.qty, ...r.edges.map(e => e ? fin(e) : ''), g.mat.grain ? 'bəli' : 'xeyr',
    Object.keys(r.cabs).map(ci => 'Ş' + (+ci + 1) + ' ' + (p.cabinets[ci] ? p.cabinets[ci].name : '') + (r.cabs[ci] > 1 ? ' ×' + r.cabs[ci] : '')).join(', '), E.opsText(r.ops)].map(q).join(sep))));
  return '﻿' + rows.join('\r\n');
}
let DL = null;
function getDL() {
  if (!DL) DL = (window.claude && typeof window.claude.use === 'function') ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : Promise.resolve(null);
  return DL;
}
const MIME = { pdf: 'application/pdf', csv: 'text/csv;charset=utf-8', json: 'application/json' };
const blobToB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(b); });
async function saveLocalFile(name, data) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: MIME[name.split('.').pop()] || 'application/octet-stream' });
  const Cap = window.Capacitor;
  if (Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins.Filesystem && Cap.Plugins.Share) {
    try {
      const { Filesystem, Share } = Cap.Plugins;
      await Filesystem.writeFile({ path: name, data: await blobToB64(blob), directory: 'CACHE' });
      const { uri } = await Filesystem.getUri({ path: name, directory: 'CACHE' });
      await Share.share({ title: name, files: [uri], url: uri });
      return true;
    } catch (e) { if (!/cancel/i.test(String(e && e.message))) toast('Fayl paylaşılmadı'); return false; }
  }
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (mobile && navigator.canShare && window.File) {
    try {
      const file = new File([blob], name, { type: blob.type });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return true; }
    } catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast('Fayl yükləndi');
  return true;
}
async function saveFile(name, data) {
  const dl = window.claude ? await Promise.race([getDL(), new Promise(r => setTimeout(() => r(null), 5000))]) : null;
  if (!dl) return saveLocalFile(name, data);
  try {
    const r = await dl.save({ filename: name, data });
    if (r && r.status === 'saved') toast('Fayl yükləndi');
    return true;
  } catch (e) {
    const c = e && e.code;
    toast(c === 'declined' ? 'Yükləmə ləğv edildi' : c === 'host_unavailable' ? 'Bu tətbiq faylı saxlaya bilmir — səhifəni brauzerdə açın' : c === 'rate_limited' ? 'Bir az gözləyib yenidən cəhd edin' : 'Fayl yüklənmədi');
    return false;
  }
}
async function copyText(s) {
  try { await navigator.clipboard.writeText(s); toast('Kopyalandı — WhatsApp-a yapışdıra bilərsiniz'); }
  catch (e) {
    await dialog(`<p>Mətni seçib kopyalayın:</p><textarea class="inp" readonly id="cpTa">${esc(s)}</textarea>`, [{ label: 'Bağla', v: 0, cls: 'pri' }]);
  }
}
function fileBase() { const p = P(); return safeName((p.customer.name || 'Layihe') + ' ' + dateAz(today())); }

/* ================= PDF (canvas → PDF) ================= */
const PG = { w: 1654, h: 2339, m: 104 };
function pdfDoc(title) { return { title, pages: [], ctx: null, y: 0 }; }
function addPage(doc) {
  const c = document.createElement('canvas'); c.width = PG.w; c.height = PG.h;
  const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, PG.w, PG.h);
  doc.pages.push(c); doc.ctx = x; doc.y = PG.m + 128;
  const p = P();
  x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = '#1b1c1e'; x.font = `800 40px ${FONT}`;
  x.fillText(S.shop.name || 'Mebel sexi', PG.m, PG.m + 34);
  x.font = `500 24px ${FONT}`; x.fillStyle = '#66686d';
  x.fillText([S.shop.phone, doc.title].filter(Boolean).join(' · '), PG.m, PG.m + 72);
  x.textAlign = 'right'; x.fillStyle = '#1b1c1e'; x.font = `700 30px ${FONT}`;
  x.fillText(fitTxt(x, p.customer.name || 'Adsız layihə', 700), PG.w - PG.m, PG.m + 34);
  x.font = `500 24px ${FONT}`; x.fillStyle = '#66686d';
  x.fillText(dateAz(today()), PG.w - PG.m, PG.m + 72);
  x.textAlign = 'left'; x.fillStyle = '#ffc61a'; x.fillRect(PG.m, PG.m + 92, PG.w - 2 * PG.m, 8);
  return x;
}
function needH(doc, h) { if (!doc.ctx || doc.y + h > PG.h - PG.m - 30) addPage(doc); }
function fitTxt(x, s, max) { s = String(s); if (x.measureText(s).width <= max) return s; while (s.length > 1 && x.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; }
function wrapTxt(x, s, max) { const out = []; String(s).split('\n').forEach(par => { let line = ''; par.split(/\s+/).forEach(w => { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }); out.push(line); }); return out; }
function pH2(doc, s, sub) {
  needH(doc, 120);
  const x = doc.ctx;
  x.fillStyle = '#1b1c1e'; x.font = `760 34px ${FONT}`; x.textAlign = 'left';
  x.fillText(fitTxt(x, s, sub ? 900 : PG.w - 2 * PG.m), PG.m, doc.y + 36);
  if (sub) { x.font = `500 23px ${FONT}`; x.fillStyle = '#66686d'; x.textAlign = 'right'; x.fillText(fitTxt(x, sub, 520), PG.w - PG.m, doc.y + 36); x.textAlign = 'left'; }
  x.fillStyle = '#1b1c1e'; x.fillRect(PG.m, doc.y + 50, PG.w - 2 * PG.m, 3);
  doc.y += 70;
}
function pText(doc, s, o) {
  o = o || {};
  const size = o.size || 25, x0 = o.x || PG.m, w = o.w || PG.w - 2 * PG.m;
  doc.ctx.font = `${o.weight || 500} ${size}px ${FONT}`;
  wrapTxt(doc.ctx, s, w).forEach(l => {
    needH(doc, size * 1.45);
    const x = doc.ctx; x.font = `${o.weight || 500} ${size}px ${FONT}`; x.fillStyle = o.color || '#1b1c1e'; x.textAlign = 'left';
    x.fillText(l, x0, doc.y + size);
    doc.y += size * 1.45;
  });
}
function pKV(doc, pairs) {
  const colW = (PG.w - 2 * PG.m) / 2;
  for (let i = 0; i < pairs.length; i += 2) {
    needH(doc, 70);
    const x = doc.ctx;
    [pairs[i], pairs[i + 1]].forEach((pr, j) => {
      if (!pr) return;
      const cx = PG.m + j * colW;
      x.font = `500 21px ${FONT}`; x.fillStyle = '#66686d'; x.fillText(pr[0], cx, doc.y + 22);
      x.font = `600 26px ${FONT}`; x.fillStyle = '#1b1c1e'; x.fillText(fitTxt(x, pr[1] || '—', colW - 30), cx, doc.y + 54);
    });
    doc.y += 74;
  }
  doc.y += 6;
}
function edgeGlyphPdf(x, gx, gy, e) {
  const seg = (v, x1, y1, x2, y2) => { x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.strokeStyle = v ? '#1b1c1e' : '#c9c4ba'; x.lineWidth = v >= 1 ? 5 : v > 0 ? 2 : 1.4; x.setLineDash(v ? [] : [4, 4]); x.stroke(); };
  seg(e[0], gx, gy, gx + 44, gy); seg(e[1], gx, gy + 24, gx + 44, gy + 24); seg(e[2], gx, gy, gx, gy + 24); seg(e[3], gx + 44, gy, gx + 44, gy + 24);
  x.setLineDash([]);
}
function pTable(doc, cols, rows, o) {
  o = o || {};
  const rh = o.rh || 46, fs = o.fs || 23, TWd = PG.w - 2 * PG.m, ws = cols.map(c => c.w * TWd);
  const head = () => {
    const x = doc.ctx; let cx = PG.m;
    x.fillStyle = '#f1efe9'; x.fillRect(PG.m, doc.y, TWd, rh);
    x.font = `650 ${fs - 2}px ${FONT}`; x.fillStyle = '#55575c';
    cols.forEach((c, i) => { x.textAlign = c.a === 'r' ? 'right' : 'left'; x.fillText(c.h, c.a === 'r' ? cx + ws[i] - 10 : cx + 10, doc.y + rh / 2 + fs * 0.36); cx += ws[i]; });
    x.textAlign = 'left'; doc.y += rh;
  };
  needH(doc, rh * 3); head();
  rows.forEach(r => {
    if (doc.y + rh > PG.h - PG.m - 30) { addPage(doc); head(); }
    const x = doc.ctx;
    if (r.section) { x.fillStyle = '#f7f6f2'; x.fillRect(PG.m, doc.y, TWd, rh); x.fillStyle = '#1b1c1e'; x.font = `700 ${fs}px ${FONT}`; x.fillText(fitTxt(x, r.section, TWd - 20), PG.m + 10, doc.y + rh / 2 + fs * 0.36); doc.y += rh; return; }
    let cx = PG.m;
    cols.forEach((c, i) => {
      const v = r[i];
      if (c.glyph) {
        edgeGlyphPdf(x, cx + 10, doc.y + rh / 2 - 12, v);
        x.font = `500 ${fs - 3}px ${FONT}`; x.fillStyle = '#1b1c1e'; x.textAlign = 'left';
        x.fillText(fitTxt(x, E.edgeCode(v), ws[i] - 76), cx + 66, doc.y + rh / 2 + fs * 0.33);
      } else {
        x.font = `${c.b ? 700 : 500} ${fs}px ${FONT}`; x.fillStyle = c.mut ? '#66686d' : '#1b1c1e'; x.textAlign = c.a === 'r' ? 'right' : 'left';
        x.fillText(fitTxt(x, v == null ? '' : String(v), ws[i] - 20), c.a === 'r' ? cx + ws[i] - 10 : cx + 10, doc.y + rh / 2 + fs * 0.36);
        x.textAlign = 'left';
      }
      cx += ws[i];
    });
    x.fillStyle = '#e4e1d9'; x.fillRect(PG.m, doc.y + rh - 1.5, TWd, 1.5);
    doc.y += rh;
  });
  doc.y += 18;
}
function pFront(doc, ci, x0, w, h) {
  const c = P().cabinets[ci], b = E.build(c, S), x = doc.ctx;
  const fp = E.frontPrims(b, { sel: -1, partDims: true });
  fp.prims.forEach(pr => { if (pr.t === 'badge') { const sc = b.secs[+pr.s - 1]; pr.w = sc ? sc.w : 0; pr.sel = false; } });
  x.save(); x.translate(x0, doc.y);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
  layoutFront(fp, w, h, canvasPen(x, 1.9), { scale: 1.9 });
  x.restore();
}
async function pdfBlob(doc) {
  const enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const put = v => { const b = typeof v === 'string' ? enc.encode(v) : v; parts.push(b); len += b.length; };
  const imgs = [];
  for (const c of doc.pages) {
    let data = null, filter = 'DCTDecode';
    if (typeof CompressionStream !== 'undefined') {
      try {
        const id = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, rgb = new Uint8Array(c.width * c.height * 3);
        for (let i = 0, j = 0; i < id.length; i += 4) { rgb[j++] = id[i]; rgb[j++] = id[i + 1]; rgb[j++] = id[i + 2]; }
        const st = new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'));
        data = new Uint8Array(await new Response(st).arrayBuffer()); filter = 'FlateDecode';
      } catch (e) { data = null; }
    }
    if (!data) { const bl = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92)); data = new Uint8Array(await bl.arrayBuffer()); filter = 'DCTDecode'; }
    imgs.push({ data, filter, w: c.width, h: c.height });
  }
  const obj = (id, f) => { offs[id] = len; put(id + ' 0 obj\n'); f(); put('\nendobj\n'); };
  put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  const n = imgs.length, PW = 595.28, PHh = 841.89;
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => put('<< /Type /Pages /Kids [' + imgs.map((_, i) => (3 + 3 * i) + ' 0 R').join(' ') + '] /Count ' + n + ' >>'));
  imgs.forEach((im, i) => {
    const pid = 3 + 3 * i, cid = pid + 1, iid = pid + 2, content = 'q ' + PW + ' 0 0 ' + PHh + ' 0 0 cm /Im' + i + ' Do Q';
    obj(pid, () => put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PHh + '] /Resources << /XObject << /Im' + i + ' ' + iid + ' 0 R >> >> /Contents ' + cid + ' 0 R >>'));
    obj(cid, () => put('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream'));
    obj(iid, () => { put('<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /' + im.filter + ' /Length ' + im.data.length + ' >>\nstream\n'); put(im.data); put('\nendstream'); });
  });
  const total = 3 + 3 * n, xref = len;
  let xr = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
  for (let i = 1; i < total; i++) xr += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  put(xr); put('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}
function pdfFooters(doc) {
  const p = P();
  doc.pages.forEach((c, i) => {
    const x = c.getContext('2d');
    x.font = `500 21px ${FONT}`; x.fillStyle = '#7a7c80'; x.textAlign = 'right';
    x.fillText((i + 1) + ' / ' + doc.pages.length, PG.w - PG.m, PG.h - PG.m + 40);
    x.textAlign = 'left';
    x.fillText(fitTxt(x, (p.customer.name || 'Adsız layihə') + ' · ' + doc.title, 1100), PG.m, PG.h - PG.m + 40);
  });
}
function pInfo(doc) {
  const p = P(), st = E.STATUSES.find(s => s.id === p.status);
  pKV(doc, [['Müştəri', p.customer.name], ['Telefon', p.customer.phone], ['Ünvan', p.customer.address], ['Status', st ? st.label : ''], ['Ölçü tarixi', dateAz(p.measureDate)], ['Təhvil tarixi', dateAz(p.dueDate)]]);
  if (p.customer.note) { pText(doc, 'Qeyd: ' + p.customer.note, { size: 23, color: '#3a3c40' }); doc.y += 8; }
}
async function buildShopPdf() {
  const p = P(), A = calc(), doc = pdfDoc('Sex üçün kəsim hesabatı');
  addPage(doc);
  pInfo(doc);
  pH2(doc, 'Şkaflar', p.cabinets.length + ' ədəd');
  pTable(doc, [{ h: 'Ş', w: 0.06 }, { h: 'Ad', w: 0.32 }, { h: 'En × hünd. × dər.', w: 0.24, a: 'r' }, { h: 'Konstruksiya', w: 0.38 }],
    p.cabinets.map((c, i) => ['Ş' + (i + 1), c.name, fmt(c.W) + ' × ' + fmt(c.H) + ' × ' + fmt(c.D), consTag(c)]));
  const fw = (PG.w - 2 * PG.m - 40) / 2;
  for (let i = 0; i < p.cabinets.length; i += 2) {
    const hs = [i, i + 1].filter(j => j < p.cabinets.length).map(j => { const c = p.cabinets[j]; return Math.min(640, Math.max(440, (fw - 160) * c.H / c.W + 150)); });
    const h = Math.max(...hs);
    needH(doc, h + 60);
    [i, i + 1].forEach((j, k) => {
      if (j >= p.cabinets.length) return;
      const x = doc.ctx, x0 = PG.m + k * (fw + 40);
      x.font = `700 25px ${FONT}`; x.fillStyle = '#1b1c1e'; x.fillText(fitTxt(x, 'Ş' + (j + 1) + ' · ' + p.cabinets[j].name, fw), x0, doc.y + 26);
    });
    doc.y += 40;
    [i, i + 1].forEach((j, k) => { if (j < p.cabinets.length) pFront(doc, j, PG.m + k * (fw + 40), fw, h); });
    doc.y += h + 24;
  }
  // yığım qeydləri: usta üst/alt panelin harada durduğunu səhv salmasın (tam təlimat — ayrıca PDF)
  pH2(doc, 'Yığım qeydləri', 'ətraflı: «PDF — yığım ustası üçün»');
  p.cabinets.forEach((c, i) => { try { const k = E.assemblyPlan(E.build(c, S), S).key; if (k.length) pText(doc, 'Ş' + (i + 1) + ' · ' + c.name + ': ' + k.join(' · '), { size: 23 }); } catch (e) { /* yox */ } });
  A.cut.groups.forEach((g, gi) => {
    addPage(doc);
    pH2(doc, g.mat.name + ', ' + fmt(g.mat.t) + ' mm', g.count + ' detal · ' + dec(g.area, 2) + ' m² · ' + sheetsOf(A.nests[gi]) + ' list');
    const rows = [], st = { k: '' };
    g.rows.forEach(r => {
      const sec = cutSecOf(r, st); if (sec) rows.push({ section: sec });
      const fr = cutMode() === 'mod' && r.rk === 2;
      rows.push([r.no, r.name + (fr ? ' — ' + cutCabNm(r.ci) : '') + (r.ops ? ' · ' + E.opsText(r.ops) : ''), fmt(r.cL), fmt(r.cW), r.qty, r.edges, Object.keys(r.cabs).map(ci => 'Ş' + (+ci + 1) + (r.cabs[ci] > 1 ? '×' + r.cabs[ci] : '')).join(', ')]);
    });
    pTable(doc, [{ h: '№', w: 0.06, a: 'r', mut: true }, { h: 'Detal', w: 0.27 }, { h: 'Uzunluq', w: 0.12, a: 'r' }, { h: 'En', w: 0.1, a: 'r' }, { h: 'Say', w: 0.07, a: 'r', b: true }, { h: 'Kromka', w: 0.26, glyph: true }, { h: 'Şkaf', w: 0.12, mut: true }], rows);
    pShapes(doc, g);
  });
  if ((A.cut.metal || []).length) {
    pH2(doc, 'Metal profil kəsimi', 'qaynaq + toz boya; uzunluqlar 90° kəsimlə');
    pTable(doc, [{ h: '№', w: 0.06, a: 'r', mut: true }, { h: 'Profil', w: 0.16, b: true }, { h: 'Harada', w: 0.42 }, { h: 'Uzunluq', w: 0.13, a: 'r' }, { h: 'Say', w: 0.09, a: 'r', b: true }, { h: 'Rəng', w: 0.14, mut: true }],
      A.cut.metal.map(m => { const pr = E.METAL_BY[m.prof] || {}; return [m.no, E.metalName(m.prof, m.ws), m.names.join(', ') + (m.brace ? ' (bərkitmə)' : ''), fmt(m.len), m.qty, (E.LEG_FIN[m.fin] || {}).name || '']; }));
    pBars(doc, E.metalNest(A.cut, S));
  }
  // mətbəx səthi: hər divarın hissələri, kəsiklər və birləşmələr (sexdə kəsmək üçün)
  { const w = A.cost.wtp; if (w && w.pieces.length) {
    pH2(doc, 'Mətbəx səthi (stoleşnitsa)', w.pieces.length + ' hissə · ' + w.sheets.length + ' list · plintus ' + dec(w.plinth / 1000, 1) + ' m');
    pTable(doc, [{ h: 'Sıra', w: 0.14, b: true }, { h: 'Hissə', w: 0.1 }, { h: 'Uzunluq', w: 0.13, a: 'r', b: true }, { h: 'En', w: 0.1, a: 'r' }, { h: 'Kəsiklər və birləşmə', w: 0.53 }],
      w.runs.flatMap(r => r.pieces.map(pc => [r.island ? r.wall : r.wall + ' divarı', pc.k + ' / ' + pc.of, fmt(pc.len), fmt(pc.D),
        pc.cuts.map(q => (q.t === 'sink' ? 'moyka ' : 'plitə ') + fmt(q.w) + '×' + fmt(q.d) + ' — başdan ' + fmt(q.at) + ', öndən ' + fmt(q.front)).concat((pc.notches || []).map(q => (q.t === 'column' ? 'kolon' : 'boru') + ' üçün arxa kənarda kəsik ' + fmt(q.w) + '×' + fmt(q.d) + ' — başdan ' + fmt(q.x0))).concat(pc.corner ? ['künc birləşməsi (söykənən tərəf)'] : []).join('; ') || '—'])));
    pText(doc, 'Listlər: ' + w.sheets.map((q, i) => (i + 1) + ') ' + fmt(q.L) + '×' + fmt(q.D) + ' — ' + q.pieces.map(pc => pc.run + (pc.of > 1 ? '-' + pc.k : '') + ' ' + fmt(pc.len)).join(', ') + (q.waste ? ', qalıq ' + fmt(q.waste) : '')).join('; '), { size: 21, color: '#66686d' });
    pText(doc, 'Kəsik ölçüləri təxminidir — moyka və plitənin öz şablonu ilə dəqiqləşdirin.', { size: 20, color: '#66686d' });
  } }
  pH2(doc, 'Kromka və furnitura');
  const ed = A.cut.edges, hw = A.cut.hw, rows = [];
  Object.keys(ed).sort((a, b) => b - a).forEach(k => rows.push(['Kromka ' + k.replace('.', ',') + ' mm', dec(ed[k], 1) + ' m']));
  if (hw.hinges) rows.push(['Petlə (menteşə)', hw.hinges + ' əd.']);
  Object.keys(hw.slides).sort().forEach(L => rows.push([E.slideName(L), hw.slides[L] + ' cüt']));
  if (hw.handles) rows.push(['Tutacaq', hw.handles + ' əd.']);
  if (hw.legs) rows.push(['Ayaq', hw.legs + ' əd.']);
  if (hw.plinthClips) rows.push(['Sokol klipsi', hw.plinthClips + ' əd.']);
  if (hw.rods) { rows.push(['Asılqan borusu', dec(hw.rodLen / 1000, 2) + ' m · ' + hw.rods + ' əd.']); rows.push(['Boru tutucu', hw.rods * 2 + ' əd.']); }
  if (hw.supports) rows.push(['Rəf tutucu', hw.supports + ' əd.']);
  if (hw.confirmat) rows.push(['Konfirmat (təxmini)', '~' + hw.confirmat + ' əd.']);
  if (hw.minifix) rows.push(['Minifiks (təxmini)', '~' + hw.minifix + ' əd.']);
  if (hw.dowels) rows.push(['Şkant Ø8×30 (təxmini)', '~' + hw.dowels + ' əd.']);
  if (hw.corners) rows.push(['Uqolnik (təxmini)', '~' + hw.corners + ' əd.']);
  if (hw.cornerScrews) rows.push(['Uqolnik şurupu 4×16', '~' + hw.cornerScrews + ' əd.']);
  if (hw.backScrews) rows.push(['DVP mismarı / şurupu (təxmini)', '~' + hw.backScrews + ' əd.']);
  if (hw.grooveM) rows.push(['Arxalıq kanalı (frez)', dec(hw.grooveM, 1) + ' m']);
  if (hw.hProfile) rows.push(['H-profil (arxalıq birləşməsi)', dec(hw.hProfile / 1000, 2) + ' m']);
  pTable(doc, [{ h: 'Ad', w: 0.6 }, { h: 'Miqdar', w: 0.4, a: 'r' }], rows);
  if (hw.kupe.length) {
    pH2(doc, 'Kupe qapıları — profil sifarişi üçün');
    pTable(doc, [{ h: 'Şkaf', w: 0.4 }, { h: 'Say', w: 0.12, a: 'r' }, { h: 'En × hündürlük', w: 0.26, a: 'r' }, { h: 'Rels, hərəsi', w: 0.22, a: 'r' }], hw.kupe.map(k => [k.name, k.n + ' əd.', fmt(k.w) + ' × ' + fmt(k.h), dec(k.rail / 1000, 2) + ' m']));
  }
  pText(doc, 'U — uzun tərəf, Q — qısa tərəf. Ölçülər: uzunluq × en, mm; uzunluq tekstura boyunca. ' + (S.edge.sub === 'all' ? 'Kəsim ölçülərindən bütün kromka çıxılıb.' : S.edge.sub === 'thick' ? 'Kəsim ölçülərindən 1 mm və qalın kromka çıxılıb.' : 'Ölçülər hazır detalındır (kromka daxil).') + ' Kromka metrajına hər kənara ' + fmt(S.edge.extra) + ' mm ehtiyat əlavə olunub. ' + joinNote(A.cut), { size: 21, color: '#66686d' });
  A.nests.forEach((n, ni) => {
    const M = n.mat;
    const avail = PG.h - PG.m - 30 - (PG.m + 128) - 70;
    n.sheets.forEach((sh, si) => {
      const sp = E.sheetPrims(sh, n, xInfo(A.cut.groups[ni], A)), w = Math.min(PG.w - 2 * PG.m, (avail / 2 - 80) * sp.w / sp.h + 2), h = sp.h * (w - 2) / sp.w + 2;
      if (si === 0 || doc.y + h + 90 > PG.h - PG.m - 30) { addPage(doc); if (si === 0) pH2(doc, 'Kəsim xəritəsi: ' + M.name, sheetsOf(n) + ' list · ' + fmt(M.L) + ' × ' + fmt(M.W) + ' · istifadə ' + Math.round(n.util * 100) + '%'); }
      const x = doc.ctx;
      x.font = `700 25px ${FONT}`; x.fillStyle = '#1b1c1e'; x.textAlign = 'left';
      x.fillText('List ' + (si + 1) + ' — ' + sh.placed.length + ' detal, ' + Math.round(sh.util * 100) + '%', PG.m, doc.y + 26);
      doc.y += 40;
      x.save(); x.translate(PG.m, doc.y); layoutSheet(sp, w, canvasPen(x, 1.9), { scale: 1.9 }); x.restore();
      doc.y += h + 34;
    });
  });
  pdfFooters(doc);
  return pdfBlob(doc);
}
async function buildCustomerPdf() {
  const p = P(), c = calc().cost, doc = pdfDoc('Kommersiya təklifi');
  addPage(doc);
  const x0 = doc.ctx;
  x0.font = `800 54px ${FONT}`; x0.fillStyle = '#1b1c1e'; x0.fillText('Kommersiya təklifi', PG.m, doc.y + 52); doc.y += 84;
  pInfo(doc);
  const kitP = p.kit && p.cabinets.some(c => c.kis) && p.cabinets.length > 4;
  if (kitP) {   // mətbəx: bütöv görüntü (3D və ön), xüsusiyyətlər, modulların siyahısı — hər modul ayrıca deyil
    const w = PG.w - 2 * PG.m, h = Math.round(w * 0.56);
    needH(doc, h + 120); pH2(doc, 'Mətbəx', p.cabinets.length + ' modul');
    const img = await snapAll(Math.round(w), h, 'iso'); if (img) { doc.ctx.drawImage(img, PG.m, doc.y, w, h); doc.y += h + 20; }
    const img2 = await snapAll(Math.round(w), Math.round(w * 0.42), 'front'); if (img2) { needH(doc, w * 0.42 + 30); doc.ctx.drawImage(img2, PG.m, doc.y, w, w * 0.42); doc.y += w * 0.42 + 20; }
    needH(doc, 360); pH2(doc, 'Nə daxildir', '');
    kitSpecLines(p).forEach(([a, b]) => { pText(doc, a + ': ' + b, { size: 24 }); });
    doc.y += 10; needH(doc, 200); pH2(doc, 'Modullar', 'en × hündürlük × dərinlik, mm');
    p.cabinets.forEach((cb, i) => pText(doc, (i + 1) + '. ' + cb.name + ' — ' + fmt(cb.W) + ' × ' + fmt(cb.H) + ' × ' + fmt(cb.D), { size: 21, color: '#3a3c40' }));
    doc.y += 16;
  }
  for (let i = 0; i < (kitP ? 0 : p.cabinets.length); i++) {
    const cb = p.cabinets[i];
    const w = (PG.w - 2 * PG.m - 40) / 2, h = Math.min(760, Math.max(480, (w - 150) * cb.H / cb.W + 150));
    needH(doc, h + 200);
    pH2(doc, (i + 1) + '. ' + cb.name, fmt(cb.W) + ' × ' + fmt(cb.H) + ' × ' + fmt(cb.D) + ' mm');
    pFront(doc, i, PG.m, w, h);
    const img = await snap3D(i, Math.round(w), Math.round(h));
    if (img) doc.ctx.drawImage(img, PG.m + w + 40, doc.y, w, h);
    doc.y += h + 16;
    pText(doc, specLine(cb) + '.', { size: 24, color: '#3a3c40' });
    doc.y += 10;
  }
  needH(doc, 420);
  const x = doc.ctx;
  x.fillStyle = '#f6f5f1'; x.fillRect(PG.m, doc.y, PG.w - 2 * PG.m, 250);
  x.fillStyle = '#ffc61a'; x.fillRect(PG.m, doc.y, 10, 250);
  x.fillStyle = '#66686d'; x.font = `500 26px ${FONT}`; x.fillText(c.agreed > 0 ? 'Qiymət' : 'Qiymət (material, furnitura' + (c.metalTotal ? ', metal karkas' : '') + ', istehsal, çatdırılma)', PG.m + 40, doc.y + 56);
  x.fillStyle = '#1b1c1e'; x.font = `800 92px ${FONT}`; x.fillText(money(c.final), PG.m + 40, doc.y + 160);
  x.font = `600 28px ${FONT}`; x.textAlign = 'right';
  if (c.paid) { x.fillText('Beh: ' + money(c.paid), PG.w - PG.m - 40, doc.y + 120); x.fillText('Qalıq: ' + money(c.rest), PG.w - PG.m - 40, doc.y + 165); }
  if (p.dueDate) { x.fillStyle = '#66686d'; x.font = `500 24px ${FONT}`; x.fillText('Təhvil: ' + dateAz(p.dueDate), PG.w - PG.m - 40, doc.y + 215); }
  x.textAlign = 'left';
  doc.y += 300;
  needH(doc, 140);
  const y = doc.y + 80, half = (PG.w - 2 * PG.m) / 2;
  doc.ctx.fillStyle = '#1b1c1e';
  doc.ctx.fillRect(PG.m, y, half - 60, 2); doc.ctx.fillRect(PG.m + half + 60, y, half - 60, 2);
  doc.ctx.font = `500 22px ${FONT}`; doc.ctx.fillStyle = '#66686d';
  doc.ctx.fillText('Müştəri', PG.m, y + 34); doc.ctx.fillText('Usta', PG.m + half + 60, y + 34);
  doc.y = y + 60;
  pdfFooters(doc);
  return pdfBlob(doc);
}
// PDF: boru planı — hər boru bir zolaq, detallar uzunluğu ilə
function pBars(doc, G) {
  if (!G.length) return;
  pH2(doc, 'Boru planı', fmt(G[0].stock) + ' mm-lik borular · mişar ' + fmt(S.metal.kerf) + ' mm');
  const x = doc.ctx, W0 = PG.w - 2 * PG.m - 70;
  G.forEach(g => { needH(doc, 70 + g.bars.length * 54); const xc = doc.ctx;
    xc.font = `700 24px ${FONT}`; xc.fillStyle = '#1b1c1e'; xc.textAlign = 'left'; xc.fillText(g.name + ' — ' + g.nBars + ' boru, istifadə ' + Math.round(g.util * 100) + '%, ~' + dec(g.kg, 1) + ' kq' + (g.joints ? ', ' + g.joints + ' uzadılma' : ''), PG.m, doc.y + 28); doc.y += 44;
    g.bars.forEach((b, i) => { const y = doc.y; xc.font = `600 20px ${FONT}`; xc.fillStyle = '#66686d'; xc.textAlign = 'right'; xc.fillText(String(i + 1), PG.m + 40, y + 30); let bx = PG.m + 60;
      b.pieces.forEach(pc => { const w = pc.len / g.stock * W0; xc.fillStyle = '#e9e4d8'; xc.fillRect(bx, y + 6, w - 3, 36); xc.strokeStyle = '#1b1c1e'; xc.lineWidth = 1.5; xc.strokeRect(bx, y + 6, w - 3, 36);
        if (w > 70) { xc.fillStyle = '#1b1c1e'; xc.textAlign = 'center'; xc.font = `600 18px ${FONT}`; xc.fillText(fmt(pc.len) + (w > 150 ? '  №' + pc.no : ''), bx + w / 2, y + 31); } bx += w; });
      const ww = b.waste / g.stock * W0; if (ww > 2) { xc.fillStyle = '#f4f1ea'; xc.fillRect(bx, y + 6, ww, 36); xc.setLineDash([6, 5]); xc.strokeStyle = '#9aa3ad'; xc.strokeRect(bx, y + 6, ww, 36); xc.setLineDash([]); if (ww > 70) { xc.fillStyle = '#9aa3ad'; xc.textAlign = 'center'; xc.fillText(fmt(b.waste), bx + ww / 2, y + 31); } }
      xc.textAlign = 'left'; doc.y += 50; });
    doc.y += 14; });
}
let pdfBusy = false;
// PDF: formalı detalların ölçülü eskizləri (2 sütun)
function pShapes(doc, g) {
  const rows = g.rows.filter(isShaped); if (!rows.length) return;
  pH2(doc, 'Formalı detallar — mişar üçün', 'qırmızı — detalın tərəfi; ölçülər kəsim ölçüsüdür, mm');
  const colW = (PG.w - 2 * PG.m - 40) / 2, S2 = 2;
  for (let i = 0; i < rows.length; i += 2) {
    const pair = rows.slice(i, i + 2), hs = pair.map(r => Math.max(380, Math.min(660, colW * r.cW / r.cL + 260))), h = Math.max(...hs);
    needH(doc, h + 70);
    pair.forEach((r, k) => {
      const x = doc.ctx, x0 = PG.m + k * (colW + 40), y0 = doc.y;
      x.font = `700 23px ${FONT}`; x.fillStyle = '#1b1c1e'; x.textAlign = 'left'; x.fillText(fitTxt(x, '№' + r.no + ' · ' + r.name + ' — ' + fmt(r.cL) + ' × ' + fmt(r.cW) + ' · ' + r.qty + ' əd.', colW), x0, y0 + 24);
      x.font = `500 19px ${FONT}`; x.fillStyle = '#66686d'; x.fillText(fitTxt(x, r.ops ? E.opsText(r.ops) : '', colW), x0, y0 + 50);
      const pen = {
        poly: (p, c) => { x.beginPath(); p.forEach((q, j) => j ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); if (c) x.closePath(); x.fillStyle = '#efe7d6'; x.fill(); x.strokeStyle = '#1b1c1e'; x.lineWidth = 2.4; x.stroke(); },
        circle: (cx, cy, rr) => { x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#1b1c1e'; x.lineWidth = 1.6; x.stroke(); },
        line: (a, b, c, d, main) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.strokeStyle = '#66686d'; x.lineWidth = main ? 1.6 : 1; x.stroke(); },
        text: (tx, ty, t, sz, an, col, bold) => { x.font = `${bold ? 700 : 500} ${sz * S2}px ${FONT}`; x.fillStyle = col; x.textAlign = an === 'middle' ? 'center' : an === 'end' ? 'right' : 'left'; x.fillText(t, tx, ty); x.textAlign = 'left'; } };
      drawShape(shapeDraw(r), pen, colW, h - 60, x0, y0 + 60, S2);
    });
    doc.y += h + 30;
  }
}

/* ---------- Yığım təlimatı (usta üçün): addım-addım şəkil + sözlə izah ---------- */
// Çəkiliş: ön üz düz ölçüdə, dərinlik yuxarı-sağa (kabinet proyeksiyası) — ustanın gözü ilə önündən baxış
function asmNumMap(ci) {
  const cut = E.cutList(P(), S, cutMode() || true), rows = [];
  cut.groups.forEach(g => g.rows.forEach(r => { if (r.ci === ci) rows.push(r); }));
  return p => { const r = rows.find(q => q.name === p.name && Math.abs(q.L - p.L) < 0.6 && Math.abs(q.W - p.Wd) < 0.6) || rows.find(q => q.name === p.name && Math.abs(q.L - p.Wd) < 0.6 && Math.abs(q.W - p.L) < 0.6); return r ? r.no : null; };
}
function asmOffset(bx, dir, W) {
  if (!dir) return [0, 0, 0];
  const sx = dir[0] ? (bx.x + bx.sx / 2 < W / 2 ? -1 : 1) * 260 : 0;
  return [sx, dir[1] * 320, dir[2] * 340];
}
function asmDraw(x, X0, Y0, w, h, b, done, cur, opt) {
  opt = opt || {};
  const D = b.D, kx = 0.36, ky = 0.27, W = b.Wtot || b.W;
  const pr = (px, py, pz) => [px + (D - pz) * kx, py + (D - pz) * ky];
  const items = [];
  done.forEach(o => items.push({ bx: o.box, st: 'done', o }));
  cur.forEach(o => { const off = asmOffset(o.box, opt.dir, W), bx = Object.assign({}, o.box, { x: o.box.x + off[0], y: o.box.y + off[1], z: o.box.z + off[2] }); items.push({ bx, st: 'cur', o, from: o.box, off }); });
  if (!items.length) return;
  let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9;
  items.forEach(({ bx }) => [[bx.x, bx.y, bx.z], [bx.x + bx.sx, bx.y + bx.sy, bx.z], [bx.x, bx.y, bx.z + bx.sz], [bx.x + bx.sx, bx.y + bx.sy, bx.z + bx.sz]].forEach(([a, c, d]) => { const [u, v] = pr(a, c, d); mnx = Math.min(mnx, u); mxx = Math.max(mxx, u); mny = Math.min(mny, v); mxy = Math.max(mxy, v); }));
  const k = Math.min((w - 40) / (mxx - mnx || 1), (h - 40) / (mxy - mny || 1)), ox = X0 + (w - (mxx - mnx) * k) / 2, oy = Y0 + h - (h - (mxy - mny) * k) / 2;
  const S2 = (a, c, d) => { const [u, v] = pr(a, c, d); return [ox + (u - mnx) * k, oy - (v - mny) * k]; };
  const poly = (pts, fill, stroke, lw, dash) => { x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } x.setLineDash(dash || []); x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); x.setLineDash([]); };
  const COL = { done: ['#efede7', '#f8f7f3', '#dcd9d1', '#8a8c90', 1.1], cur: ['#ffd24a', '#ffe48c', '#e8b62a', '#1b1c1e', 2.2], rod: ['#b9bec6', '#d4d8dd', '#9ea4ad', '#3d3f44', 1.6] };
  const box = (bx, st, kind) => {
    const c = kind === 'rod' ? COL.rod : COL[st], x1 = bx.x + bx.sx, y1 = bx.y + bx.sy, z1 = bx.z + bx.sz, dash = kind === 'acc' ? [7, 5] : null;
    if (kind === 'acc') { poly([S2(bx.x, bx.y, z1), S2(x1, bx.y, z1), S2(x1, y1, z1), S2(bx.x, y1, z1)], st === 'cur' ? 'rgba(255,210,74,.35)' : null, c[3], c[4], dash); return; }
    poly([S2(bx.x, y1, z1), S2(x1, y1, z1), S2(x1, y1, bx.z), S2(bx.x, y1, bx.z)], c[1], c[3], c[4] * 0.7);      // üst
    poly([S2(x1, bx.y, z1), S2(x1, bx.y, bx.z), S2(x1, y1, bx.z), S2(x1, y1, z1)], c[2], c[3], c[4] * 0.7);      // sağ yan
    poly([S2(bx.x, bx.y, z1), S2(x1, bx.y, z1), S2(x1, y1, z1), S2(bx.x, y1, z1)], c[0], c[3], c[4]);           // ön
  };
  const order = (a, c) => (a.bx.z + a.bx.sz) - (c.bx.z + c.bx.sz) || a.bx.y - c.bx.y || a.bx.x - c.bx.x;
  items.filter(i => i.st === 'done').sort(order).forEach(i => box(i.bx, 'done', i.o.kind));
  const cs = items.filter(i => i.st === 'cur').sort(order);
  x.save(); if (opt.alpha) x.globalAlpha = opt.alpha;
  cs.forEach(i => box(i.bx, 'cur', i.o.kind));
  x.restore();
  // oxlar: yerindən çıxarılmış detal hara gedir
  cs.forEach(i => {
    if (!(Math.abs(i.off[0]) + Math.abs(i.off[1]) + Math.abs(i.off[2]))) return;
    const f = i.from, a = S2(i.bx.x + i.bx.sx / 2, i.bx.y + i.bx.sy / 2, i.bx.z + i.bx.sz), c = S2(f.x + f.sx / 2, f.y + f.sy / 2, f.z + f.sz);
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 30) return;
    const ux = (c[0] - a[0]) / L, uy = (c[1] - a[1]) / L, e = [c[0] - ux * 12, c[1] - uy * 12];
    x.strokeStyle = '#c47f00'; x.lineWidth = 3; x.setLineDash([10, 7]); x.beginPath(); x.moveTo(a[0] + ux * 26, a[1] + uy * 26); x.lineTo(e[0], e[1]); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#c47f00'; x.beginPath(); x.moveTo(c[0], c[1]); x.lineTo(e[0] - uy * 9 - ux * 10, e[1] + ux * 9 - uy * 10); x.lineTo(e[0] + uy * 9 - ux * 10, e[1] - ux * 9 - uy * 10); x.closePath(); x.fill();
  });
  // nömrələr
  const tags = opt.tags || (i => i.o.no);
  const placed = [];
  (opt.tagAll ? items : cs).forEach(i => {
    const n = tags(i); if (n == null || n === '') return;
    const bx = i.bx, c = S2(bx.x + bx.sx / 2, bx.y + bx.sy / 2, bx.z + bx.sz), r = 19;
    if (placed.some(q => q.n === n && (opt.uniq || Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) < 60))) return;
    for (let g = 0; g < 6 && placed.some(q => Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) < 2 * r + 4); g++) c[0] += 2 * r + 6;
    placed.push({ n, c });
    x.beginPath(); x.arc(c[0], c[1], r, 0, 2 * Math.PI); x.fillStyle = '#ffffff'; x.fill(); x.lineWidth = 2.4; x.strokeStyle = '#1b1c1e'; x.stroke();
    x.fillStyle = '#1b1c1e'; x.font = `760 ${String(n).length > 2 ? 15 : 19}px ${FONT}`; x.textAlign = 'center'; x.fillText(String(n), c[0], c[1] + 7); x.textAlign = 'left';
  });
}
function asmFasteners(ci) {
  const hw = E.cutList({ cabinets: [P().cabinets[ci]] }, S, false).hw, a = [];
  if (hw.confirmat) a.push('Konfirmat ~' + hw.confirmat);
  if (hw.minifix) a.push('Minifiks ~' + hw.minifix);
  if (hw.dowels) a.push('Şkant ~' + hw.dowels);
  if (hw.corners) a.push('Uqolnik ~' + hw.corners);
  if (hw.supports) a.push('Rəf tutucu ' + hw.supports);
  if (hw.hinges) a.push('Petlə ' + hw.hinges);
  Object.keys(hw.slides || {}).forEach(L => a.push(E.slideName(L) + ' ' + hw.slides[L] + ' cüt'));
  if (hw.handles) a.push('Tutacaq ' + hw.handles);
  if (hw.legs) a.push('Ayaq ' + hw.legs);
  if (hw.rods) a.push('Boru tutucu ' + hw.rods * 2);
  if (hw.backScrews) a.push('DVP mismarı ~' + hw.backScrews);
  return a;
}
function pAsmCabinet(doc, ci) {
  const c = P().cabinets[ci], b = E.build(c, S), plan = E.assemblyPlan(b, S), numOf = asmNumMap(ci);
  const tag = p => { const n = numOf(p); return n == null ? '' : n; };
  addPage(doc);
  pH2(doc, 'Ş' + (ci + 1) + ' · ' + c.name + ' — yığım', fmt(c.W) + ' × ' + fmt(c.H) + ' × ' + fmt(c.D) + ' mm');
  // əsas qeydlər — sarı qutu
  if (plan.key.length) { const x = doc.ctx, lines = plan.key, lh = 42, hBox = 30 + lines.length * lh + 20;
    needH(doc, hBox + 20);
    x.fillStyle = '#fff4cc'; x.fillRect(PG.m, doc.y, PG.w - 2 * PG.m, hBox); x.fillStyle = '#ffc61a'; x.fillRect(PG.m, doc.y, 10, hBox);
    x.fillStyle = '#1b1c1e'; x.font = `760 26px ${FONT}`; x.fillText('DİQQƏT — bu şkaf belə yığılır:', PG.m + 30, doc.y + 38);
    x.font = `650 27px ${FONT}`; lines.forEach((l, i) => x.fillText(fitTxt(x, '• ' + l, PG.w - 2 * PG.m - 60), PG.m + 30, doc.y + 38 + (i + 1) * lh));
    doc.y += hBox + 22; }
  { const fz = asmFasteners(ci); if (fz.length) pText(doc, 'Bərkidicilər: ' + fz.join(' · '), { size: 23, color: '#3a3c40' }); }
  pText(doc, 'Dairədəki rəqəm — kəsim hesabatındakı detal nömrəsidir (detalın etiketi). Sarı — bu addımda qoyulan detal, boz — artıq yığılıb. Ox detalın yerinə gedişini göstərir.', { size: 21, color: '#66686d' });
  doc.y += 6;
  // ümumi görünüş (qapısız)
  { const all = b.parts.filter(p => p.box && !p.leg && E.asmStepOf(p) !== 'doors' && E.asmStepOf(p) !== 'drawers'), h = 720;
    needH(doc, h + 20);
    asmDraw(doc.ctx, PG.m, doc.y, PG.w - 2 * PG.m, h, b, all.map(p => ({ box: p.box, no: tag(p) })), [], { tagAll: true, tags: i => i.o.no });
    doc.y += h + 20; }
  const done = [];
  plan.steps.forEach((stp, si) => {
    const cur = [];
    stp.groups.forEach(g => g.parts.forEach(p => cur.push({ box: p.box, no: tag(p), name: p.name })));
    stp.extra.forEach(e => cur.push({ box: e.box, kind: e.kind, no: '' }));
    const lines = [];
    stp.notes.forEach(n => lines.push({ s: n, b: true }));
    stp.groups.forEach(g => { const n = tag(g.parts[0]); lines.push({ s: (n !== '' ? '№' + n + '  ' : '') + g.name + ' ' + fmt(g.L) + ' × ' + fmt(g.W) + (g.qty > 1 ? '  × ' + g.qty + ' əd.' : '') + (g.text ? ' — ' + g.text : '') }); });
    stp.extra.forEach(e => lines.push({ s: e.s }));
    // mətnin hündürlüyü
    let x = doc.ctx; const tw = (PG.w - 2 * PG.m) * 0.45; x.font = `500 23px ${FONT}`;
    const wrapped = lines.map(l => ({ b: l.b, ls: wrapTxt(x, l.s, tw) }));
    const textH = wrapped.reduce((a, l) => a + l.ls.length * 32 + 10, 0), drawH = Math.max(560, Math.min(820, textH + 60)), blockH = Math.max(drawH, textH + 70) + 30;
    needH(doc, Math.min(blockH, PG.h - PG.m * 2 - 200));
    const y0 = doc.y, dw = (PG.w - 2 * PG.m) * 0.53;
    x = doc.ctx;   // needH yeni səhifə aça bilər
    x.fillStyle = '#1b1c1e'; x.beginPath(); x.arc(PG.m + 26, y0 + 26, 26, 0, 2 * Math.PI); x.fill();
    x.fillStyle = '#ffffff'; x.font = `800 28px ${FONT}`; x.textAlign = 'center'; x.fillText(String(si + 1), PG.m + 26, y0 + 36); x.textAlign = 'left';
    x.fillStyle = '#1b1c1e'; x.font = `760 30px ${FONT}`; x.fillText(stp.title, PG.m + 66, y0 + 36);
    x.strokeStyle = '#e4e1d9'; x.lineWidth = 2; x.strokeRect(PG.m, y0 + 60, dw, drawH);
    asmDraw(x, PG.m, y0 + 60, dw, drawH, b, done.slice(), cur, { uniq: cur.length > 10, dir: stp.dir, alpha: stp.id === 'back' ? 0.6 : stp.id === 'doors' ? 0.92 : 0 });
    let ty = y0 + 90; const tx = PG.m + dw + 34;
    wrapped.forEach(l => { x.font = `${l.b ? 700 : 500} 23px ${FONT}`; x.fillStyle = l.b ? '#8a5a00' : '#1b1c1e'; l.ls.forEach(t => { if (ty > PG.h - PG.m - 40) return; x.fillText(t, tx, ty); ty += 32; }); ty += 10; });
    doc.y = Math.max(y0 + 60 + drawH, ty) + 34;
    cur.forEach(o => { if (stp.id !== 'doors') done.push(o); });
  });
}
// yığım təlimatının səhifələri ayrıca JPEG: ERP-də usta səhifə-səhifə vərəqləyir
async function buildAsmPages() {
  const p = P(), doc = pdfDoc('Yığım təlimatı');
  p.cabinets.forEach((c, ci) => pAsmCabinet(doc, ci));
  pdfFooters(doc);
  const out = [];
  for (const c of doc.pages) out.push(await new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('səhifə şəklə çevrilmədi')), 'image/jpeg', 0.85)));
  return out;
}
// səhifələri bir-bir ERP-yə: dəst tam gələndə ERP köhnəsini əvəz edir (yarımçıq qalsa köhnə dəst görünür)
async function erpAsmPages(p, prog) {
  const pages = await buildAsmPages(), dest = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
  if (!pages.length) throw new Error('yığım təlimatında səhifə yoxdur');
  for (let i = 0; i < pages.length; i++) {
    if (prog) prog(i + 1, pages.length);
    const send = () => { const fd = new FormData(); fd.append('id', String(p.erp.id)); fd.append('dest', dest); fd.append('no', String(i + 1)); fd.append('cem', String(pages.length)); fd.append('file', pages[i], 'sehife-' + (i + 1) + '.jpg'); return erpFetch('?a=page', { method: 'POST', body: fd }); };
    try { await send(); } catch (e) { if (/Naməlum əməliyyat/.test(e.message)) throw new Error('ERP serveri köhnədir — səhifə-səhifə baxış hələ qurulmayıb'); await send(); }
  }
  return pages.length;
}
// yalnız yığım ustası üçün: PDF + səhifələr
async function erpAsmSend(btn) {
  const p = P(); if (!p.erp) return;
  if (!p.cabinets.length) { alert('Layihədə şkaf yoxdur.'); return; }
  if (btn) btn.disabled = true;
  try {
    try { await document.fonts.load(`700 24px "Archivo"`); } catch (e) { }
    toast('Yığım təlimatı hazırlanır…');
    const blob = await buildAsmPdf(), fd = new FormData(); fd.append('id', String(p.erp.id)); fd.append('kind', 'asm'); fd.append('file', blob, 'Yigim ' + (p.erp.code || p.erp.id) + '.pdf');
    await erpFetch('?a=file', { method: 'POST', body: fd });
    const n = await erpAsmPages(p, (i, t) => toast('Yığım ustasına göndərilir: səhifə ' + i + ' / ' + t));
    toast('Yığım ustasına göndərildi: ' + n + ' səhifə');
  } catch (e) { alert('Yığım təlimatı göndərilmədi: ' + e.message); }
  finally { if (btn) btn.disabled = false; }
}
async function buildAsmPdf() {
  const p = P(), doc = pdfDoc('Yığım təlimatı');
  p.cabinets.forEach((c, ci) => pAsmCabinet(doc, ci));
  pdfFooters(doc);
  return pdfBlob(doc);
}
/* ================= ERP (Axça) ilə əlaqə ================= */
// Sifariş ERP-də yaranır → burada «ERP sifarişləri» siyahısında görünür → ölçüyə başlayanda layihə ona bağlanır →
// «ERP-yə göndər» layihəni, xülasəni, qiyməti və PDF-ləri sifarişə yazır. Açar yalnız bu cihazda saxlanır.
const ERPK = 'skaf.erp';
const ERP_ST = { gozleyir: ['Ölçüyə gediləcək', '#c77700'], olculur: ['Ölçülür', '#2563eb'], hazir: ['Eskiz hazır', '#15803d'], tesdiq: ['Təsdiqləndi', '#0f766e'], lazim_deyil: ['Lazım deyil', '#6b7280'] };
function erpCfg() { return Object.assign({ url: '', key: '' }, LS.get(ERPK) || {}); }
function erpBase(u) { u = String(u || '').trim().replace(/\/+$/, '').replace(/\/skaf_api\.php.*$/, ''); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u; return u; }
async function erpFetch(q, opt) {
  const c = erpCfg(); if (!c.url || !c.key) throw new Error('Əvvəl ERP ünvanını və açarını yazın');
  let r, j;
  try { r = await fetch(erpBase(c.url) + '/skaf_api.php' + q, Object.assign({ headers: { 'X-Skaf-Key': c.key } }, opt || {}, { headers: Object.assign({ 'X-Skaf-Key': c.key }, (opt && opt.headers) || {}) })); }
  catch (e) { throw new Error('ERP-yə qoşulmaq olmadı — internet və ya ünvanı yoxlayın'); }
  j = await r.json().catch(() => null);
  if (!r.ok || !j || j.ok === false) throw new Error((j && j.msg) || ('ERP xətası ' + r.status));
  return j;
}
const erpPill = st => { const s2 = ERP_ST[st] || [st, '#6b7280']; return `<span class="erpst" style="background:${s2[1]}">${esc(s2[0])}</span>`; };
const erpDT = v => { if (!v) return ''; const d = new Date(String(v).replace(' ', 'T')); return isNaN(d) ? esc(v) : d.toLocaleDateString('az-AZ', { day: '2-digit', month: '2-digit' }) + ' ' + d.toTimeString().slice(0, 5); };
/* ===== Eskiz variantları (ERP): «Variant 1», «Variant 2» … saxlanır, hər biri sonra açılır; müştəriyə yalnız baxış linki ===== */
const VARS = { id: 0, list: null, link: '', busy: false, err: '' };
const varDT = v => v ? String(v).slice(8, 10) + '.' + String(v).slice(5, 7) + ' ' + String(v).slice(11, 16) : '';
function erpVarsHTML(p) {
  if (VARS.id !== p.erp.id) { VARS.id = p.erp.id; VARS.list = null; VARS.link = ''; VARS.err = ''; setTimeout(() => erpVarsLoad(), 0); }
  const L = VARS.list;
  return `<div class="erpvars"><b>Eskiz variantları</b>
    <span class="info" style="color:#3d3f44">Müştəri ilə danışarkən hər dəyişikliyi ayrıca variant kimi saxlayın. Müştəri linklə yalnız baxır — fırladır, yaxınlaşdırır, qiymət görmür.</span>
    ${VARS.err ? `<span class="warn-t">${esc(VARS.err)}</span>` : ''}
    ${L === null ? `<span class="info">${VARS.busy ? 'Yüklənir…' : ''}</span>` : L.length ? L.map(v => `<div class="erpvar"><span><b>${esc(v.ad)}</b><br><span class="info">${esc(varDT(v.at))}</span></span>
      <span class="acts"><button type="button" class="btn" data-act="varOpen" data-v="${v.no}">Aç</button><button type="button" class="btn" data-act="varSend" data-v="${v.no}">Göndər</button><button type="button" class="btn ghost" data-act="varDel" data-v="${v.no}" aria-label="${esc(v.ad)} — sil">🗑</button></span></div>`).join('') : '<span class="info">Hələ variant yoxdur.</span>'}
    <div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn pri" data-act="varSave"${VARS.busy ? ' disabled' : ''}>💾 Yeni variant kimi saxla</button>${L && L.length ? '<button type="button" class="btn" data-act="varSend" data-v="0">🔗 Bütün variantların linki</button>' : ''}</div></div>`;
}
function erpVarsRefresh() { const p = P(); if (p && p.erp && typeof renderCust === 'function') try { renderCust(); } catch (e) { /* panel bağlıdır */ } }
async function erpVarsLoad() {
  const p = P(); if (!p || !p.erp) return;
  VARS.busy = true; VARS.err = ''; erpVarsRefresh();
  try { const j = await erpFetch('?a=variants&id=' + p.erp.id); if (VARS.id === p.erp.id) { VARS.list = j.variants || []; VARS.link = j.link || ''; } }
  catch (e) { VARS.err = e.message; VARS.list = VARS.list || []; }
  VARS.busy = false; erpVarsRefresh();
}
async function erpVarSave() {
  const p = P(); if (!p || !p.erp || VARS.busy) return;
  if (!p.cabinets.length) { alert('Eskizdə şkaf yoxdur.'); return; }
  const n = (VARS.list || []).reduce((a, v) => Math.max(a, v.no), 0) + 1, ad = prompt('Variantın adı', 'Variant ' + n);
  if (ad === null) return;
  VARS.busy = true; erpVarsRefresh();
  try {
    const proj = JSON.parse(JSON.stringify(p)); delete proj.summary;
    const j = await erpFetch('?a=variant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.erp.id, project: proj, settings: liveSanS(), ad: ad.trim() || 'Variant ' + n, by: 'variant' }) });
    VARS.list = j.variants || VARS.list; toast(j.msg || 'Saxlanıldı');
  } catch (e) { alert('Variant saxlanmadı: ' + e.message); }
  VARS.busy = false; erpVarsRefresh();
}
async function erpVarOpen(no) {
  const p = P(), v = (VARS.list || []).find(x => x.no === no); if (!p || !p.erp || !v) return;
  if (!confirm(v.ad + ' açılsın? Ekrandakı eskiz onunla əvəz olunacaq — saxlanmayan dəyişiklik varsa, əvvəl «Yeni variant kimi saxla» basın.')) return;
  try {
    const j = await erpFetch('?a=variant&id=' + p.erp.id + '&no=' + no);
    const np = E.normProject(Object.assign({}, j.project, { id: p.id, deleted: false, sample: false }), S); np.erp = p.erp; if (p.price) np.price = p.price;
    projects.set(np.id, np); ui.cab = 0; ui.sec = 0; touchP(np); renderAll(); toast(v.ad + ' açıldı');
  } catch (e) { alert('Variant açılmadı: ' + e.message); }
}
function erpVarLink(no) { const L = VARS.link; if (!L) return ''; return no ? L.replace('#', '&v=' + no + '#') : L; }
async function erpVarSend(no) {
  if (!VARS.link) await erpVarsLoad();
  const p = P(), link = erpVarLink(no); if (!link) { alert('Link alınmadı: ' + (VARS.err || 'ERP cavab vermədi')); return; }
  const v = (VARS.list || []).find(x => x.no === no), txt = 'Mebelinizin eskizi' + (v ? ' (' + v.ad + ')' : '') + ' — linki açıb 3D-də fırladaraq baxa bilərsiniz: ' + link;
  try { if (navigator.clipboard) await navigator.clipboard.writeText(link); } catch (e) { /* icazə yoxdur */ }
  let ph = String((p.customer && p.customer.phone) || '').replace(/\D/g, ''); if (ph.startsWith('0')) ph = '994' + ph.slice(1); else if (ph.length === 9) ph = '994' + ph;
  window.open('https://wa.me/' + (ph.length >= 11 ? ph : '') + '?text=' + encodeURIComponent(txt), '_blank'); toast('Link kopyalandı');
}
async function erpVarDel(no) {
  const p = P(), v = (VARS.list || []).find(x => x.no === no); if (!p || !p.erp || !v) return;
  if (!confirm(v.ad + ' silinsin? Müştəridəki link bu variantı artıq göstərməyəcək.')) return;
  try { const j = await erpFetch('?a=variant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.erp.id, do: 'del', no }) }); VARS.list = j.variants || []; }
  catch (e) { alert('Silinmədi: ' + e.message); }
  erpVarsRefresh();
}
function erpLinkHTML(p) {
  if (!p.erp) return `<div class="erplink" id="erpLinkBox"><b>ERP sifarişi · müştəriyə eskiz göndərmək</b><span class="info" style="color:#3d3f44">Bu layihə ERP sifarişinə bağlı deyil. Eskizi variant kimi saxlayıb müştəriyə link göndərmək üçün əvvəl onu müştərinin ERP sifarişinə bağlayın.</span><div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn pri" data-act="erpLinkPick">🔗 Mövcud ERP sifarişinə bağla</button><button type="button" class="btn pri" data-act="erpNew">➕ ERP-də yeni sifariş yarat</button></div><span class="info" style="color:#3d3f44">Sifariş ERP-dən gəlməyibsə — «yeni sifariş yarat»: ölçü və eskiz ERP-yə yazılır, sonra müştəriyə link göndərə bilərsiniz.</span></div>`;
  return `<div class="erplink" id="erpLinkBox"><b>ERP sifarişi: ${esc(p.erp.code || p.erp.id)}</b><span style="font-size:13px">${p.erp.sent ? 'Son göndərmə: ' + esc(p.erp.sent) : 'Hələ göndərilməyib'}</span>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn pri" data-act="dealOpen">🤝 Razılaşma və müqavilə</button><button type="button" class="btn" data-act="erpSend">📤 ERP-yə göndər</button><button type="button" class="btn" data-act="erpHes">✂️ Kəsimə göndər</button><button type="button" class="btn ghost" data-act="erpUnlink">Bağlantını sil</button></div>${erpVarsHTML(p)}</div>`;
}
// ═══ «Qapılar» rejimi: layihənin bütün qapıları bir yerdə ═══
// Ümumi — hamısı; Şkaflar — mətbəxdən başqa; Mətbəx — alt / üst / penal ayrıca. Eyni qapılar qrup olur, toplu dəyişmə, yoxlama, bir toxunuşla düzəliş.
const DR = { tab: 'all', sel: new Set(), only: '', open: {} };
const drId = d => d.ci + '|' + (d.key || d.pkey || '#' + d.di);
function doorsList() { return E.doorCheck(P(), S); }
function openDoors(tab) { if (tab) DR.tab = tab; DR.sel.clear(); openSheet('#shDoors'); renderDoors(); }
function drSvg(d, bw, bh) {
  const k = Math.min((bw - 6) / d.w, (bh - 6) / d.h), w = d.w * k, h = d.h * k, x = (bw - w) / 2, y = (bh - h) / 2;
  const mt = E.matById(S, d.matId), fill = d.style === 'glass' || d.style === 'alu' ? (d.glass === 'mirror' ? '#cfd8dc' : d.glass === 'lacobel' ? '#3c5068' : '#cfe6ef') : (d.col || mt.color || '#ddd');
  const pc = d.prof ? (E.PROF_COLORS.find(q => q[0] === d.prof.c) || [0, 0, '#aaa'])[2] : null, pw = d.prof ? Math.max(1.5, d.prof.w * k) : 0;
  let s = `<svg width="${bw}" height="${bh}" viewBox="0 0 ${bw} ${bh}" aria-hidden="true"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}" stroke="${pc || 'var(--ink)'}" stroke-width="${pc ? f1(pw) : 1}"/>`;
  if (d.mirror && d.mirror.side === 'out') s += `<rect x="${f1(x + d.mirror.x0 * k)}" y="${f1(y + h - (d.mirror.y0 + d.mirror.h) * k)}" width="${f1(d.mirror.w * k)}" height="${f1(d.mirror.h * k)}" fill="#cfd8dc" stroke="rgba(0,0,0,.3)" stroke-width=".8"/>`;
  (d.wins || []).forEach(q => { s += `<rect x="${f1(x + q.x0 * k)}" y="${f1(y + h - (q.y0 + q.h) * k)}" width="${f1(q.w * k)}" height="${f1(q.h * k)}" fill="${q.gl === 'mirror' ? '#cfd8dc' : '#cfe6ef'}" stroke="rgba(0,0,0,.45)" stroke-width=".8"/>`; });
  if (d.cnc) s += `<rect x="${f1(x + w * 0.16)}" y="${f1(y + h * 0.1)}" width="${f1(w * 0.68)}" height="${f1(h * 0.8)}" fill="none" stroke="${d.gold ? '#c9a227' : 'rgba(0,0,0,.35)'}" stroke-width="1"/>`;
  const hx = d.hinge === 'L' ? x + 2.5 : x + w - 2.5;
  if (d.hingeN && !d.lift) d.hingePos.forEach(v => { s += `<circle cx="${f1(hx)}" cy="${f1(y + h - v * k)}" r="1.8" fill="#777"/>`; });
  if (d.handle && d.handle !== 'push-open') { const ux = d.hinge === 'L' ? x + w - 5 : x + 5; s += `<line x1="${f1(ux)}" x2="${f1(ux)}" y1="${f1(y + h * 0.42)}" y2="${f1(y + h * 0.58)}" stroke="#333" stroke-width="2" stroke-linecap="round"/>`; }
  if (d.lock) s += `<circle cx="${f1(d.hinge === 'L' ? x + w - 5 : x + 5)}" cy="${f1(y + h * 0.3)}" r="2.2" fill="#c9a227"/>`;
  return s + '</svg>';
}
function drDesc(d) {
  const st = { flat: 'Düz', cnc: 'Xonça', glass: 'Şüşə', alu: 'Profil + şüşə' }[d.style] || d.style;
  return [st + (d.cnc ? ' · ' + ((E.CNC.find(x => x.id === d.cnc) || {}).name || d.cnc) + (d.gold ? ' (patina)' : '') : ''),
    d.glass && (d.style === 'glass' || d.style === 'alu') ? E.GLASS_NAME[d.glass] : '', d.prof ? (E.PROF_COLORS.find(q => q[0] === d.prof.c) || [])[1] + ' ' + d.prof.w + ' mm' : '',
    d.glaze ? (d.glaze.t === 'mir' ? 'güzgü ' + (d.glaze.side === 'in' ? 'içəridə' : 'çöldə') : (d.glaze.n === 2 ? '2 pəncərə' : 'pəncərə') + ' · ' + (E.GLASS_NAME[d.glaze.gl] || '').toLowerCase()) : '',
    d.col ? (d.colName || d.col) : d.mat, d.handle || 'tutacaqsız', d.lock ? (E.LOCK_BY[d.lock] || {}).name : ''].filter(Boolean).join(' · ');
}
const DRD_ICO = { err: '⛔', warn: '⚠️', info: 'ℹ️', ok: '✓' };
function renderDoors() {
  const el = $('#doorsBody'); if (!el) return;
  const all = doorsList(), p = P();
  if (!all.length) { el.innerHTML = `<div class="card empty" style="gap:8px;padding:16px"><b>Layihədə qapı yoxdur</b><span class="mut small">Petləli qapılı şkaf və ya mətbəx modulu əlavə edin.</span></div>`; return; }
  const cnt = t => all.filter(d => t === 'all' || d.grp === t).length;
  if (DR.tab !== 'all' && !cnt(DR.tab)) DR.tab = 'all';
  const L = all.filter(d => DR.tab === 'all' || d.grp === DR.tab);
  const nE = L.filter(d => d.lvl === 'err').length, nW = L.filter(d => d.lvl === 'warn').length;
  const ids = new Set(L.map(drId)); [...DR.sel].forEach(k => { if (!ids.has(k)) DR.sel.delete(k); });
  const tgt = DR.sel.size ? L.filter(d => DR.sel.has(drId(d))) : L, ed = tgt.filter(d => d.key);
  const fixes = L.flatMap(d => d.issues.filter(x => x.fix && x.lvl !== 'info').map(x => [d, x]));
  let h = `<div class="seg drtabs" role="group" aria-label="Qapılar">${[['all', 'Ümumi'], ['cab', 'Şkaflar'], ['kitchen', 'Mətbəx']].map(([v, l]) => `<button type="button" data-act="drTab" data-v="${v}" aria-pressed="${DR.tab === v}"${cnt(v) || v === 'all' ? '' : ' disabled'}>${l} <span class="info">${cnt(v)}</span></button>`).join('')}</div>`;
  h += `<div class="drsum ${nE ? 'bad' : nW ? 'warn' : 'good'}"><b>${L.length} qapı</b> · ${doorGroupsN(L)} növ · ${nE ? `<span>⛔ ${nE} səhv</span>` : ''} ${nW ? `<span>⚠️ ${nW} xəbərdarlıq</span>` : ''}${!nE && !nW ? '✓ hamısı qaydasındadır' : ''}
    ${fixes.length ? `<button type="button" class="btn pri" data-act="drFixAll">🔧 Hamısını düzəlt (${fixes.length})</button>` : ''}</div>`;
  // yoxlama nəticəsi
  const bad = L.filter(d => d.issues.some(x => x.lvl !== 'info'));
  if (bad.length) h += `<details class="cg drchk" open><summary><b>Yoxlama — ${bad.length} qapıda problem</b></summary><div class="cgb">${bad.map(d => d.issues.filter(x => x.lvl !== 'info').map(x => `<div class="drissue lv-${x.lvl}"><span>${DRD_ICO[x.lvl]} <b>${esc(d.cab)}</b> · ${esc(d.name)} ${fmt(d.w)}×${fmt(d.h)}: ${esc(x.msg)}</span>${x.fix && d.key ? `<button type="button" class="btn" data-act="drFix" data-id="${esc(drId(d))}" data-f="${esc(JSON.stringify(x.fix))}">Düzəlt</button>` : ''}${d.key || d.pkey ? `<button type="button" class="btn ghost" data-act="drEdit" data-id="${esc(drId(d))}">✎</button>` : ''}</div>`).join('')).join('')}</div></details>`;
  // açılış: qapı 90°-yə açılanda divara / qonşu şkafa dəyirmi (ölçülmüş otaqda)
  if (DR.tab !== 'cab' && p.plan && p.plan.on) { h += colHTML(); }
  // toplu dəyişmə
  h += `<div class="card allbox drcol">${doorColHTML()}</div>`;
  h += drBulkHTML(ed, DR.sel.size);
  // qruplar: mətbəxdə alt / üst / penal ayrıca
  const zones = DR.tab === 'kitchen' || DR.tab === 'all' ? [...new Set(L.map(d => d.zone))] : ['Şkaflar'];
  zones.forEach(z => {
    const Z = L.filter(d => d.zone === z); if (!Z.length) return;
    h += `<h4 class="ph4 nt drzone">${esc(z)} <span class="info">${Z.length} qapı</span></h4>`;
    E.doorGroups(Z).forEach(g => {
      const d = g.d, all1 = g.doors.every(q => DR.sel.has(drId(q))), lv = g.doors.some(q => q.lvl === 'err') ? 'err' : g.doors.some(q => q.lvl === 'warn') ? 'warn' : 'ok';
      h += `<div class="card drg lv-${lv}"><div class="drgh"><button type="button" class="drpic" data-act="drSelG" data-ids="${esc(g.doors.map(drId).join(','))}" aria-pressed="${all1}" title="Seç">${drSvg(d, 54, 74)}</button>
        <div class="drgt"><b>${g.doors.length} ədəd · ${fmt(d.w)} × ${fmt(d.h)} mm</b><span class="info">${esc(drDesc(d))}</span><span class="info">Kənar bandı: ${esc([...new Set(d.edges)].map(v => v ? String(v).replace('.', ',') + ' mm' : 'yox').join(' / '))} · petlə ${d.lift ? 'yox (qaldırıcı)' : d.hingeN + ' ədəd'}</span></div>
        <button type="button" class="chk" data-act="drSelG" data-ids="${esc(g.doors.map(drId).join(','))}" aria-pressed="${all1}">${all1 ? '☑' : '☐'} seç</button></div>
        <div class="drlist">${g.doors.map(q => `<div class="drrow lv-${q.lvl}"><button type="button" class="chk" data-act="drSel" data-id="${esc(drId(q))}" aria-pressed="${DR.sel.has(drId(q))}">${DR.sel.has(drId(q)) ? '☑' : '☐'}</button><span class="drn">${DRD_ICO[q.lvl]} ${esc(q.cab)} <span class="info">· ${esc(q.name)}</span></span>
          ${q.key && !q.lift && q.hinge ? `<button type="button" class="btn" data-act="drHinge" data-id="${esc(drId(q))}" title="Petlə tərəfini dəyiş">${q.hinge === 'L' ? '◧ sol' : 'sağ ◨'}</button>` : ''}
          ${q.key || q.pkey ? `<button type="button" class="btn ghost" data-act="drEdit" data-id="${esc(drId(q))}" title="Qapını redaktə et">✎</button>` : `<span class="info">künc</span>`}</div>`).join('')}</div></div>`;
    });
  });
  h += `<details class="cg"><summary><b>Ümumi qapı ayarları</b> <span class="info">bütün layihələr</span></summary><div class="cgb">
    <div class="line"><span>Qapılar arası boşluq</span>${mmIn('set.doorGap', S.doorGap, 0, 10, 'in-dr-gap', 'mm', 'Qapılar arası boşluq')}</div>
    <div class="line"><span>Petlə kasası kənardan</span>${mmIn('set.hingeEdge', S.hingeEdge, 10, 50, 'in-dr-he', 'mm', 'Petlə kasası kənardan')}</div>
    <div class="line"><span>Petlə altdan / üstdən</span>${mmIn('set.hingeOffset', S.hingeOffset, 40, 300, 'in-dr-ho', 'mm', 'Petlə altdan')}</div>
    <div class="line"><span>Profil: şüşə qapıdan kiçik</span>${mmIn('set.aluDeduct', S.aluDeduct, 0, 120, 'in-dr-ad', 'mm', 'Profil çıxımı')}</div>
    <p class="info" style="margin:0">Qaydalar: qapı eni 600 mm-ə qədər (700-dən sonra səhv), hündürlük 2400 mm-ə qədər; petlə sayı hündürlüyə görə (≤900 — 2, ≤1600 — 3, ≤2000 — 4, daha hündür — 5; enli qapıya +1); petlələr arası ən azı 70 mm, kənardan 40 mm; petlə rəfin səviyyəsinə düşməsin; zamok tutacağa dəyməsin; çərçivəsiz şüşədə Ø19 kilid olmaz; mətbəxdə üst qapıların altı, alt qapıların üstü bir xəttdə olsun.</p></div></details>`;
  el.innerHTML = h;
}
function drEntryHTML(tab) {
  let L = []; try { L = doorsList(); } catch (e) { /* yox */ }
  const nE = L.filter(d => d.lvl === 'err').length, nW = L.filter(d => d.lvl === 'warn').length;
  return `<button type="button" class="btn drentry" data-act="drOpen" data-v="${tab}">🚪 Qapılar rejimi · ${L.length} qapı${nE ? ' · ⛔ ' + nE : ''}${nW ? ' · ⚠️ ' + nW : ''}</button>`;
}
function doorGroupsN(L) { return E.doorGroups(L).length; }
function drBulkHTML(ed, nSel) {
  const who = nSel ? `seçilmiş ${ed.length} qapıya` : `bu bölmədəki ${ed.length} qapının hamısına`;
  const b = (a, v, l, on) => `<button type="button" data-act="${a}" data-v="${esc(v)}" aria-pressed="${!!on}">${l}</button>`;
  const one = (f) => { const s = new Set(ed.map(f)); return s.size === 1 ? [...s][0] : undefined; };
  const st = one(d => d.style), cn = one(d => d.cnc), gl = one(d => d.glass), lk = one(d => d.lock || ''), cl = one(d => d.col || '');
  const hs = E.HANDLE_TYPES.map(x => [x.t, x.name]);
  return `<details class="cg drbulk" ${nSel ? 'open' : ''}><summary><b>Toplu dəyiş</b> <span class="info">${who}</span></summary><div class="cgb">
    ${nSel ? `<div class="row"><button type="button" class="btn ghost" data-act="drSelNone">Seçimi təmizlə</button></div>` : '<p class="info" style="margin:0">Qrupun şəklinə toxunub seçin — dəyişiklik yalnız seçilənlərə gedəcək.</p>'}
    <div class="fld"><span>Görünüş</span><div class="seg wrap" role="group">${[['flat', 'Düz'], ['cnc', 'Xonça'], ['glass', 'Şüşə'], ['alu', 'Profil + şüşə']].map(([v, l]) => b('drB', 'style:' + v, l, st === v)).join('')}</div></div>
    ${st === 'cnc' ? `<div class="fld"><span>Xonça naxışı</span><div class="pats">${E.CNC.map(x => `<button type="button" class="pat" data-act="drB" data-v="cnc:${x.id}" aria-pressed="${cn === x.id}" title="${esc(x.name)}">${cncSvg({ p: x.id, f: x.id === 'lineH' || x.id === 'lineV' ? 0 : 60, s: 100 }, 300, 450, 30, 44)}</button>`).join('')}</div></div>
      <div class="fld"><span>Qızılı patina</span><div class="seg">${b('drB', 'gold:', 'Yoxdur', false)}${b('drB', 'gold:1', 'Var', ed.length && ed.every(d => d.gold))}</div></div>` : ''}
    ${st === 'glass' || st === 'alu' ? `<div class="fld"><span>Şüşə</span><div class="seg wrap">${E.GLASS_TYPES.map(g => b('drB', 'glass:' + g[0], g[1], gl === g[0])).join('')}</div></div>` : ''}
    ${st === 'alu' ? `<div class="fld"><span>Profil rəngi</span><div class="fins" role="group">${E.PROF_COLORS.map(([id, n, hx]) => `<button type="button" class="fin" data-act="drB" data-v="pc:${id}"><i style="background:${hx}"></i>${esc(n)}</button>`).join('')}</div></div>
      <div class="fld"><span>Profil eni</span><div class="seg">${E.PROF_W.map(([w, n]) => b('drB', 'pw:' + w, n, ed.length && ed.every(d => d.prof && d.prof.w === w))).join('')}</div></div>` : ''}
    <div class="fld"><span>Güzgü / şüşə</span><div class="seg wrap" role="group">${[['', 'Yoxdur'], ['mir', 'Güzgü çöldə'], ['mirIn', 'Güzgü içəridə'], ['win', 'Pəncərə + şüşə'], ['winM', 'Pəncərə + güzgü']].map(([v, l]) => b('drB', 'gz:' + v, l, ed.length && ed.every(d => (d.glaze ? (d.glaze.t === 'mir' ? (d.glaze.side === 'in' ? 'mirIn' : 'mir') : d.glaze.gl === 'mirror' ? 'winM' : 'win') : '') === v))).join('')}</div></div>
    ${st !== 'glass' && st !== 'alu' ? `<div class="fld"><span>Rəng</span><div class="fins cols" role="group"><button type="button" class="fin" data-act="drB" data-v="col:" aria-pressed="${cl === ''}"><i style="background:#eee"></i>Material</button>${E.FAC_COLORS.map(([c0, n]) => `<button type="button" class="fin" data-act="drB" data-v="col:${c0}" aria-pressed="${cl === c0}" title="${esc(n)}"><i style="background:${c0}"></i>${esc(n.replace(/ \(.*\)/, ''))}</button>`).join('')}</div></div>` : ''}
    <div class="fld"><span>Kənar bandı (4 tərəf)</span><div class="seg">${[0].concat(E.EDGE_TH).map(v => b('drB', 'edge:' + v, v ? String(v).replace('.', ',') + ' mm' : 'Yox', ed.length && ed.every(d => d.edges && d.edges.every(q => q === v)))).join('')}</div></div>
    <div class="fld"><span>Tutacaq</span><div class="seg wrap">${hs.map(([t, n]) => b('drB', 'handle:' + t, n, false)).join('')}${b('drB', 'handle:none', 'Yoxdur (push)', false)}</div></div>
    <div class="fld"><span>Zamok</span><div class="seg wrap">${[['', 'Yoxdur']].concat(E.LOCK_TYPES.map(l => [l[0], l[1]])).map(([v, n]) => b('drB', 'lock:' + v, n, lk === v)).join('')}</div></div>
    <div class="fld"><span>Petlələr</span><div class="seg wrap">${b('drB', 'hinge:flip', 'Tərəfi çevir', false)}${b('drB', 'hinge:L', 'Hamısı solda', false)}${b('drB', 'hinge:R', 'Hamısı sağda', false)}${b('drB', 'hinge:auto', 'Avtomatik', false)}${b('drB', 'hingeN:rule', 'Sayı qaydaya görə', false)}</div></div>
    <div class="fld"><span>Ölçü</span><div class="seg wrap">${b('drB', 'size:-2', 'Hər tərəfdən 1 mm kiçilt', false)}${b('drB', 'size:-4', '2 mm kiçilt', false)}${b('drB', 'size:auto', 'Avtomatik ölçü', false)}</div></div>
  </div></details>`;
}
// qapının mods obyektini dəyiş (fn(m, d) → true: dəyişdi)
function drMod(list, fn) {
  const p = P(), touched = new Set(); let n = 0;
  list.forEach(d => { if (!d.key) return; const c = p.cabinets[d.ci]; if (!c) return; c.mods = c.mods || {}; const m = c.mods[d.key] = c.mods[d.key] || {}; if (fn(m, d, c) !== false) { n++; touched.add(d.ci); } });
  touched.forEach(i => { p.cabinets[i] = E.normCabinet(p.cabinets[i], S); });
  if (n) { touchP(); mark3D(); render3DTools(); safeAll([renderChips, renderCabArea, renderTop, renderWarn]); }
  return n;
}
function drApplyFix(m, f, d) {
  switch (f.t) {
    case 'resetSize': delete m.fw; delete m.fh; break;
    case 'hingeN': m.hingeN = f.n; delete m.hingePos; break;
    case 'hingeAuto': delete m.hingePos; break;
    case 'hingePos': m.hingePos = f.pos.slice(); m.hingeN = f.pos.length; break;
    case 'style': m.style = f.v; if (f.v === 'alu' && !m.prof) m.prof = { c: 'silver', w: 20 }; break;
    case 'profW': m.prof = Object.assign({ c: 'silver' }, m.prof || {}, { w: f.v }); break;
    case 'lock': m.lock = Object.assign({ y: 0 }, m.lock || {}, { t: f.v }); break;
    case 'lockAuto': if (m.lock) m.lock.y = 0; break;
    case 'cncF': m.cnc = Object.assign({}, m.cnc || {}, { f: f.v }); break;
    case 'gzm': m.gzm = f.v; break;
    case 'gzf': m.gzf = f.v; break;
    case 'handleEdge': { const c = P().cabinets[d.ci]; m.handle = Object.assign({}, E.normHandle(m.handle && !m.handle.none ? m.handle : c.handle, c.handle), { edge: f.v, orient: 'v' }); break; }
    case 'handleH': { const c = P().cabinets[d.ci]; m.handle = Object.assign({}, E.normHandle(m.handle && !m.handle.none ? m.handle : c.handle, c.handle), { orient: 'h' }); break; }
    default: return false;
  }
}
function drBulk(v) {
  const all = doorsList(), L = all.filter(d => DR.tab === 'all' || d.grp === DR.tab), tg = (DR.sel.size ? L.filter(d => DR.sel.has(drId(d))) : L).filter(d => d.key);
  if (!tg.length) { toast('Dəyişiləcək qapı yoxdur'); return; }
  const i = v.indexOf(':'), k = v.slice(0, i), x = v.slice(i + 1);
  const n = drMod(tg, (m, d, c) => {
    switch (k) {
      case 'style': m.style = x; if (x === 'cnc' && !m.cnc) m.cnc = { p: 'classic', f: 0, s: 0 }; if (x === 'alu' && !m.prof) m.prof = { c: 'silver', w: 20 }; if (x === 'glass' && m.lock && m.lock.t === 'cam') m.lock.t = 'glass'; break;
      case 'cnc': m.style = 'cnc'; m.cnc = Object.assign({ f: 0, s: 0 }, m.cnc || {}, { p: x }); break;
      case 'gold': m.cnc = Object.assign({ p: 'classic', f: 0, s: 0 }, m.cnc || {}); if (x) m.cnc.gold = true; else delete m.cnc.gold; break;
      case 'glass': m.glass = x; break;
      case 'gz': ['gz', 'gzs', 'gzm', 'gzt', 'gzf', 'gzg', 'gzn'].forEach(q => delete m[q]); if (!x) break;
        if (m.style === 'glass' || m.style === 'alu') m.style = 'flat';
        if (x === 'mir' || x === 'mirIn') { m.gz = 'mir'; if (x === 'mirIn') m.gzs = 'in'; } else { m.gz = 'win'; if (x === 'winM') m.gzg = 'mirror'; } break;
      case 'pc': m.prof = Object.assign({ w: 20 }, m.prof || {}, { c: x }); break;
      case 'pw': m.prof = Object.assign({ c: 'silver' }, m.prof || {}, { w: +x }); break;
      case 'col': if (x) { m.col = x; m.colName = (E.FAC_COLORS.find(q => q[0] === x) || [])[1] || ''; } else { delete m.col; delete m.colName; } break;
      case 'edge': m.edges = [+x, +x, +x, +x]; break;
      case 'handle': if (x === 'none') m.handle = { none: true }; else { const H0 = E.HANDLES.find(h => h.t === x && (h.size === 128 || h.size === 160)) || E.HANDLES.find(h => h.t === x); if (!H0) return false; m.handle = Object.assign({}, E.normHandle(m.handle && !m.handle.none ? m.handle : c.handle, c.handle), { id: H0.id }); delete m.handle.none; } break;
      case 'lock': if (x) m.lock = Object.assign({ y: 0 }, m.lock || {}, { t: x }); else delete m.lock; break;
      case 'hinge': if (x === 'flip') m.hside = d.hinge === 'L' ? 'R' : 'L'; else if (x === 'auto') delete m.hside; else m.hside = x; delete m.hingePos; break;
      case 'hingeN': m.hingeN = E.doorHingeN(d.h, d.w, 1); delete m.hingePos; break;
      case 'size': if (x === 'auto') { delete m.fw; delete m.fh; } else { m.fw = d.w + +x; m.fh = d.h + +x; } break;
      default: return false;
    }
  });
  toast(n + ' qapı dəyişdi'); renderDoors();
}
function drFind(id) { return doorsList().find(d => drId(d) === id); }
function drFixAll() {
  const L = doorsList().filter(d => DR.tab === 'all' || d.grp === DR.tab); let n = 0;
  // bir neçə dövrə: bir düzəliş başqa problemi aça bilər (məs. petlə sayı → petlə yeri)
  for (let r = 0; r < 3; r++) {
    const cur = doorsList().filter(d => L.some(q => drId(q) === drId(d))), todo = cur.filter(d => d.key && d.issues.some(x => x.fix && x.lvl !== 'info'));
    if (!todo.length) break;
    n += drMod(todo, (m, d) => { let ch = false; d.issues.filter(x => x.fix && x.lvl !== 'info').forEach(x => { if (drApplyFix(m, x.fix, d) !== false) ch = true; }); return ch; });
  }
  const left = doorsList().filter(d => (DR.tab === 'all' || d.grp === DR.tab) && d.lvl === 'err').length;
  toast(n + ' düzəliş edildi' + (left ? ' · ' + left + ' qapıda əl ilə baxmaq lazımdır' : '')); renderDoors();
}
function drEdit(id) {
  const d = drFind(id); if (!d || !(d.key || d.pkey)) return;
  ui.cab = d.ci; ui.all = false; ensureCur(); renderChips(); renderCabArea(); mark3D(); render3DTools();
  $('#shDoors').hidden = true; $('#scrim').hidden = true;
  if (ui.tab !== 'olcu') setTab('olcu');
  setTimeout(() => openPart(d.key || d.pkey), 30);
}
function drActs(a, t) {
  switch (a) {
    case 'drOpen': openDoors(t.dataset.v); return true;
    case 'drTab': DR.tab = t.dataset.v; DR.sel.clear(); renderDoors(); return true;
    case 'drSel': { const k = t.dataset.id; if (DR.sel.has(k)) DR.sel.delete(k); else DR.sel.add(k); renderDoors(); return true; }
    case 'drSelG': { const ks = t.dataset.ids.split(','), on = ks.every(k => DR.sel.has(k)); ks.forEach(k => on ? DR.sel.delete(k) : DR.sel.add(k)); renderDoors(); return true; }
    case 'drSelNone': DR.sel.clear(); renderDoors(); return true;
    case 'drB': drBulk(t.dataset.v); return true;
    case 'drFix': { const d = drFind(t.dataset.id); if (!d) return true; const f = JSON.parse(t.dataset.f); drMod([d], m => drApplyFix(m, f, d)); toast('Düzəldildi'); renderDoors(); return true; }
    case 'drFixAll': drFixAll(); return true;
    case 'drHinge': { const d = drFind(t.dataset.id); if (!d) return true; drMod([d], m => { m.hside = d.hinge === 'L' ? 'R' : 'L'; delete m.hingePos; }); renderDoors(); return true; }
    case 'drEdit': drEdit(t.dataset.id); return true;
  }
  return false;
}
// ═══ Mətbəx: tac · yan dekor · kürsü — bir pəncərədə, canlı (mətbəxi yenidən qurmadan) ═══
function openDecor() { openSheet('#shDecor'); renderDecor(); }
function kitBaseCabs() { const p = P(); return p.cabinets.map((c, i) => [c, i]).filter(([c]) => c.kis && !(c.elev > 0) && c.plinth && c.plinth.type === 'legs'); }
function renderDecor() {
  const el = $('#decorBody'); if (!el) return;
  const p = P(), planOn = p.plan && p.plan.on, kit = p.cabinets.some(c => c.kis);
  if (!kit || !planOn) { el.innerHTML = `<div class="card empty" style="gap:8px;padding:16px"><b>Bu bölmə mətbəx üçündür</b><span class="mut small">Mətbəx qurucusu ilə ölçülmüş otaqda mətbəx qurun — tac, kürsü və yan dekor divar boyu bir parça hesablanır.</span><button type="button" class="btn pri" data-act="kitOpen">🍳 Mətbəx qurucusu</button></div>`; return; }
  const sw = (k, on, lab, sub) => `<div class="line"><span>${lab}${sub ? `<br><span class="info">${sub}</span>` : ''}</span><button type="button" class="sw" role="switch" aria-checked="${!!on}" data-act="dcTog" data-k="${k}" aria-label="${esc(lab)}"></button></div>`;
  const sg = (k, cur, items) => `<div class="seg wrap" role="group">${items.map(([v, l]) => `<button type="button" data-act="dcSet" data-k="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  const nm = (k, v, min, max, lab) => `<div class="line"><span>${lab}</span><div class="inpmm" data-u="mm"><input class="inp" inputmode="decimal" data-dk="${k}" data-min="${min}" data-max="${max}" value="${fin(v)}" aria-label="${esc(lab)}"></div></div>`;
  const sum = (K, what) => !K ? '' : `<div class="dcsum"><b>${K.pieces.filter(q => q.kind !== 'cap').length} hissə · ${fmt(Math.round(K.total))} mm</b>${K.corners ? ' · ' + K.corners + ' künc/uc' : ''}${K.joins ? ' · ' + K.joins + ' birləşmə' : ''}${what || ''}</div>${(K.warn || []).map(w => `<div class="warn">${esc(w)}</div>`).join('')}`;
  let h = `<p class="info" style="margin:0">Hamısı divar boyu bir parça hesablanır: küncdə birləşmə, açıq ucda divara qayıdış, uzun divarda list uzunluğuna görə birləşmə. Kəsim siyahısına və qiymətə düşür. Dəyişiklik dərhal 3D-də görünür.</p>`;
  // 1) kürsü
  let KP = null; try { KP = p.kplinth ? E.kitchenPlinth(p, S) : null; } catch (e) { console.warn(e); }
  const bc = kitBaseCabs(), legH = bc.length ? bc[0][0].plinth.h : 100, X = p.kplinth || { sb: 50, mat: 'facade' };
  h += `<details class="cg dcg" open><summary><b>🦶 Kürsü (sokol)</b><span class="cgv">${p.kplinth ? 'var' : 'yoxdur'}</span></summary><div class="cgb">
    ${sw('kplinth', !!p.kplinth, 'Kürsü — ayaqların önündə bir parça', 'alt modullar, penallar və qabyuyanın önü; künc birləşməsi, açıq ucda yan parça')}
    ${p.kplinth ? `<div class="fld"><span>Hündürlük (ayaqlar)</span>${sg('legH', legH, [[100, '100'], [120, '120'], [150, '150']])}</div>${nm('legH', legH, 60, 250, 'Öz ölçü')}
    <p class="info" style="margin:0">Hündürlük bütün alt modullarda ayaq qədər dəyişir; iş səthinin hündürlüyü yerində qalır, korpus və qapılar uyğun qısalır.</p>
    ${nm('kplinth.sb', X.sb, 0, 150, 'Qapılardan içəri')}
    <div class="fld"><span>Material</span>${sg('kplinth.mat', X.mat, [['facade', 'Fasad kimi'], ['body', 'Korpus kimi']])}</div>
    ${sum(KP, KP ? ' · ' + KP.clips + ' klips' : '')}` : ''}</div></details>`;
  // 2) yan dekor
  let OS = []; try { OS = E.kitOpenSides(p, S); } catch (e) { console.warn(e); }
  const rowN = { low: 'alt', up: 'üst', tall: 'penal' };
  h += `<details class="cg dcg" open><summary><b>▮ Yan dekor panellər</b><span class="cgv">${OS.filter(o => o.on).length} / ${OS.length}</span></summary><div class="cgb">
    <p class="info" style="margin:0">Sıranın divara və qonşuya söykənməyən açıq yanları. Panel fasad materialından, döşəmədən (alt modulda kürsünü də örtür) modulun üstünə qədər, qapılarla bir müstəvidə.</p>
    ${OS.length ? `<div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn" data-act="dcSideAll" data-v="1">Hamısına qoy</button><button type="button" class="btn ghost" data-act="dcSideAll" data-v="0">Hamısını götür</button></div>
    ${OS.map(o => `<div class="line"><span>${esc(o.name)} <span class="info">· ${rowN[o.row]} · ${o.side === 'l' ? 'sol' : 'sağ'} yan</span></span><button type="button" class="sw" role="switch" aria-checked="${o.on}" data-act="dcSide" data-i="${o.i}" data-v="${o.side}" aria-label="Yan panel"></button></div>`).join('')}` : '<p class="info" style="margin:0">✓ Açıq yan yoxdur — bütün uclar divara və ya qonşuya söykənir.</p>'}</div></details>`;
  // 3) tac
  let KT = null; try { KT = p.ktac ? E.kitchenStrips(p, S, 'tac') : null; } catch (e) { console.warn(e); }
  const T = p.ktac || E.normKtac({});
  h += `<details class="cg dcg" open><summary><b>👑 Tac (üst kənar)</b><span class="cgv">${p.ktac ? (E.KTAC_TYPES.find(q => q[0] === T.type) || [])[1] : 'yoxdur'}</span></summary><div class="cgb">
    ${sw('ktac', !!p.ktac, 'Tac — üst modulların və penalların üstündə', 'divar boyu bir parça; dərinlik dəyişən yerdə (üst modul → penal) pillə')}
    ${p.ktac ? `<div class="fld"><span>Növü</span>${sg('ktac.type', T.type, E.KTAC_TYPES)}</div>
    ${T.type !== 'ceil' ? `<div class="fld"><span>Hündürlük</span>${sg('ktac.h', T.h, [[40, '40'], [60, '60'], [80, '80'], [100, '100'], [150, '150']])}</div>${nm('ktac.h', T.h, 20, 400, 'Öz ölçü')}` : `<p class="info" style="margin:0">Tavana qədər: hündürlük otağın hündürlüyündən avtomatik (${KT ? fmt(KT.h) : '—'} mm), yerində divara və tavana uyğun kəsilir.</p>`}
    ${nm('ktac.over', T.over, 0, 60, 'Qapılardan önə çıxıntı')}
    ${T.type === 'karniz' ? nm('ktac.cap', T.cap, 0, 80, 'Qapağın önə çıxıntısı') : ''}
    <div class="fld"><span>Material</span>${sg('ktac.mat', T.mat, [['facade', 'Fasad kimi'], ['body', 'Korpus kimi']])}</div>
    ${sw('ktac.ret', T.ret, 'Açıq ucda divara qayıdış', 'sıranın açıq ucunda tac yandan da bağlanır')}
    ${sum(KT, KT ? ' · səviyyə ' + fmt(KT.T) + ' mm' : '')}` : ''}</div></details>`;
  // 4) işıq plankası
  let KL = null; try { KL = p.klight ? E.kitchenStrips(p, S, 'light') : null; } catch (e) { console.warn(e); }
  const LT = p.klight || E.normKlight({});
  h += `<details class="cg dcg"><summary><b>💡 Alt işıq plankası</b><span class="cgv">${p.klight ? fmt(LT.h) + ' mm' : 'yoxdur'}</span></summary><div class="cgb">
    ${sw('klight', !!p.klight, 'Üst modulların altında planka', 'LED lenti gizlədir, işıq gözə düşmür; aspirator modulunda kəsilir')}
    ${p.klight ? `<div class="fld"><span>Hündürlük</span>${sg('klight.h', LT.h, [[30, '30'], [40, '40'], [60, '60']])}</div>${nm('klight.back', LT.back, 0, 40, 'Qapılardan içəri')}
    <div class="fld"><span>Material</span>${sg('klight.mat', LT.mat, [['facade', 'Fasad kimi'], ['body', 'Korpus kimi']])}</div>${sum(KL)}` : ''}</div></details>`;
  h += `<p class="info" style="margin:0">Divarla modul arasındakı kiçik boşluqlara doldurucu planka mətbəx qurucusunda (5-ci addım) seçilir və mətbəx qurulanda qoyulur.</p>`;
  el.innerHTML = h;
}
function dcAfter() { const p = P(); p.cabinets = p.cabinets.map(c => E.normCabinet(c, S)); const n = E.normProject(p, S); ['kplinth', 'ktac', 'klight'].forEach(k => { if (n[k]) p[k] = n[k]; else delete p[k]; }); touchP(); mark3D(); safeAll([renderTop, renderChips, renderCabArea, renderWarn, renderDecor]); }
function dcSetPath(k, v) {
  const p = P();
  if (k === 'legH') { const h = Math.max(60, Math.min(250, +v || 100)); kitBaseCabs().forEach(([c]) => { const d = h - c.plinth.h; c.plinth.h = h; void d; }); dcAfter(); return; }
  const [o, f] = k.split('.'); if (!p[o]) return; p[o][f] = v; dcAfter();
}
function dcActs(a, t) {
  const p = P();
  switch (a) {
    case 'dcOpen': openDecor(); return true;
    case 'dcTog': { const k = t.dataset.k;
      if (k === 'kplinth') { if (p.kplinth) delete p.kplinth; else p.kplinth = { sb: 50, mat: 'facade' }; }
      else if (k === 'ktac') { if (p.ktac) delete p.ktac; else p.ktac = E.normKtac({}); }
      else if (k === 'klight') { if (p.klight) delete p.klight; else p.klight = E.normKlight({}); }
      else { const [o, f] = k.split('.'); if (p[o]) p[o][f] = !p[o][f]; }
      dcAfter(); return true; }
    case 'dcSet': { const v = t.dataset.v; dcSetPath(t.dataset.k, /^-?\d+(\.\d+)?$/.test(v) ? +v : v); return true; }
    case 'dcSide': { const c = p.cabinets[+t.dataset.i]; if (!c) return true; const s0 = c.sidePanel || '', has = k => s0 === k || s0 === 'both', sd = t.dataset.v, on = !has(sd), o2 = sd === 'l' ? 'r' : 'l';
      c.sidePanel = on ? (has(o2) ? 'both' : sd) : (has(o2) ? o2 : 'none'); dcAfter(); return true; }
    case 'dcSideAll': { const on = t.dataset.v === '1'; E.kitOpenSides(p, S).forEach(o => { const c = p.cabinets[o.i], s0 = c.sidePanel || '', has = k => s0 === k || s0 === 'both', o2 = o.side === 'l' ? 'r' : 'l';
        if (on && !has(o.side)) c.sidePanel = has(o2) ? 'both' : o.side; if (!on && has(o.side)) c.sidePanel = has(o2) ? o2 : 'none'; }); dcAfter(); return true; }
  }
  return false;
}
function renderErp() {
  const c = erpCfg(), E2 = ui.erp || (ui.erp = { f: 'olcu', q: '', list: null, busy: false, err: '' });
  const cfgForm = `<details class="box"${c.url && c.key && !E2.err ? '' : ' open'}><summary>ERP bağlantısı${c.url && c.key ? ' — ' + esc(erpBase(c.url)) : ' — <b class="warn-t">qurulmayıb</b>'}</summary><div class="form" style="padding:8px 0">
      <label class="fld"><span>ERP ünvanı</span><input class="inp" data-erp="url" value="${esc(c.url)}" placeholder="məs. axca.az" autocomplete="off" inputmode="url"></label>
      <label class="fld"><span>Açar (SKAF_API_KEY)</span><input class="inp" type="password" data-erp="key" value="${esc(c.key)}" autocomplete="off"></label>
      <button type="button" class="btn" data-act="erpPing">Bağlantını yoxla</button>
      <p class="info" style="margin:0">Açar ERP serverindəki config.local.php faylındakı SKAF_API_KEY ilə eyni olmalıdır. Yalnız bu cihazda saxlanır.</p></div></details>`;
  const list = E2.list;
  const lk = E2.linkTo && projects.get(E2.linkTo), nw = E2.newFor && projects.get(E2.newFor);
  if (nw) {
    const cu = nw.customer, ttl = E2.newTitle !== undefined ? E2.newTitle : erpNewTitle(nw);
    $('#erpBody').innerHTML = `${cfgForm}
    <div class="erplink"><b>➕ ERP-də yeni sifariş — «${esc(cu.name || 'Adsız layihə')}»</b><span class="info" style="color:#3d3f44">Sifariş ERP-də «xüsusi istehsal» kimi açılır, ölçü «hazır» olur, eskiz və qiymət ona yazılır.</span></div>
    <div class="form" style="padding:0">
      <label class="fld"><span>Müştəri *</span><input class="inp" id="erpN-name" value="${esc(cu.name)}" autocomplete="off"></label>
      <label class="fld"><span>Telefon *</span><input class="inp" id="erpN-phone" type="tel" inputmode="tel" value="${esc(cu.phone)}" placeholder="+994"></label>
      <label class="fld"><span>Ünvan</span><input class="inp" id="erpN-addr" value="${esc(cu.address)}" autocomplete="off"></label>
      <label class="fld"><span>Məhsulun adı</span><input class="inp" id="erpN-title" value="${esc(ttl)}" autocomplete="off"></label>
      <div class="fld"><span>Kateqoriya (ERP)</span><div class="row" style="gap:6px;flex-wrap:wrap">${E2.cats ? (E2.cats.length ? E2.cats.map(c => `<label class="chk"><input type="checkbox" class="erpN-cat" value="${c.id}"${(E2.newCats || []).includes(c.id) ? ' checked' : ''}> ${esc(c.ad)}</label>`).join('') : '<span class="info">ERP-də kateqoriya yoxdur</span>') : '<span class="info">Yüklənir…</span>'}</div></div>
      ${E2.err ? `<div class="aistat err"><b>Alınmadı</b><span>${esc(E2.err)}</span></div>` : ''}
      <div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn pri" data-act="erpCreate"${E2.busy ? ' disabled' : ''}>${E2.busy ? 'Yaradılır…' : '➕ Sifarişi yarat və eskizi yaz'}</button><button type="button" class="btn ghost" data-act="erpNewCancel">Ləğv et</button></div>
    </div>`;
    return;
  }
  $('#erpBody').innerHTML = `${cfgForm}
    ${lk ? `<div class="erplink"><b>🔗 «${esc(lk.customer.name || 'Adsız layihə')}» hansı sifarişə bağlansın?</b><span class="info" style="color:#3d3f44">Sifarişi seçin — çəkdiyiniz eskiz həmin sifarişə bağlanacaq, sonra variant kimi saxlayıb müştəriyə göndərə bilərsiniz.</span><div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn" data-act="erpNew">➕ Siyahıda yoxdur — yeni sifariş yarat</button><button type="button" class="btn ghost" data-act="erpLinkCancel">Ləğv et</button></div></div>` : ''}
    <div class="seg" role="group"><button type="button" data-act="erpF" data-v="olcu" aria-pressed="${E2.f === 'olcu'}">Ölçüyə gediləcək</button><button type="button" data-act="erpF" data-v="all" aria-pressed="${E2.f === 'all'}">Bütün sifarişlər</button></div>
    <div class="row" style="gap:6px"><input class="inp" type="search" id="erpQ" value="${esc(E2.q)}" placeholder="Axtar: kod, ad, telefon, ünvan" style="flex:1"><button type="button" class="btn" data-act="erpLoad">Yenilə</button></div>
    ${E2.err ? `<div class="aistat err"><b>Alınmadı</b><span>${esc(E2.err)}</span></div>` : ''}
    ${E2.busy ? '<p class="info">Yüklənir…</p>' : ''}
    ${list ? (list.length ? list.map(o => {
      const loc = live().find(q => q.erp && q.erp.id === o.id);
      return `<div class="erpo"><div class="row1"><b>${esc(o.code)} · ${esc(o.musteri || '—')}</b>${erpPill(o.olcu_status)}</div>
        <span>${esc(o.mehsul || '')}${o.en ? ' · ' + fmt(o.en) + '×' + fmt(o.hundurluk) + '×' + fmt(o.derinlik) : ''}</span>
        ${o.olcu_tarix ? `<span><b>Ölçü: ${erpDT(o.olcu_tarix)}</b>${o.olcu_usta ? ' · ' + esc(o.olcu_usta) : ''}</span>` : ''}
        <span class="info">${[o.telefon ? `<a href="tel:${esc(o.telefon.replace(/[^\d+]/g, ''))}">${esc(o.telefon)}</a>` : '', o.unvan ? `<a href="https://maps.google.com/?q=${encodeURIComponent(o.unvan)}" target="_blank" rel="noopener">${esc(o.unvan)}</a>` : ''].filter(Boolean).join(' · ')}${o.aciqlama ? '<br>' + esc(o.aciqlama.slice(0, 160)) : ''}</span>
        <div class="acts"><button type="button" class="btn pri" data-act="erpOrder" data-id="${o.id}">${lk && !loc ? '🔗 Bu sifarişə bağla' : loc ? 'Layihəni aç' : o.rev ? 'Eskizi yüklə' : '📐 Ölçüyə başla'}</button>${o.olcu_status === 'gozleyir' ? '' : ''}</div></div>`;
    }).join('') : '<p class="info">Sifariş yoxdur.</p>') : (c.url && c.key ? '<p class="info">«Yenilə» basın.</p>' : '')}`;
}
async function erpLoad() {
  const E2 = ui.erp; E2.busy = true; E2.err = ''; renderErp();
  try { E2.list = (await erpFetch('?a=orders&f=' + E2.f + '&q=' + encodeURIComponent(E2.q || ''))).orders || []; }
  catch (e) { E2.err = e.message; }
  E2.busy = false; renderErp();
}
// «Müştəriyə göndər»: bağlı layihədə variantlar bölməsini açır, bağlı deyilsə əvvəl ERP sifarişinə bağlamağı təklif edir
function shareOpen() {
  const p = P(); if (!p) return;
  renderCust(); openSheet('#shCust');
  setTimeout(() => { const el = $(p.erp ? '#shCust .erpvars' : '#erpLinkBox'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 80);
}
function erpLinkPick() {
  const p = P(); if (!p) return;
  const E2 = ui.erp || (ui.erp = { f: 'olcu', q: '', list: null, busy: false, err: '' });
  E2.linkTo = p.id; if (E2.f === 'olcu') E2.f = 'all';
  E2.list = null; erpOpenSheet();
}
// ERP-siz layihə üçün ERP-də yeni sifariş: forma ERP pəncərəsində
const erpNewTitle = p => { const n = [...new Set((p.cabinets || []).map(c => c.name).filter(Boolean))]; return n.length ? n.slice(0, 3).join(', ') + (n.length > 3 ? ' və s.' : '') : 'Mebel'; };
function erpNew() {
  const p = P(); if (!p || p.erp) return;
  const E2 = ui.erp || (ui.erp = { f: 'olcu', q: '', list: null, busy: false, err: '' });
  E2.newFor = p.id; E2.linkTo = ''; E2.err = ''; E2.newTitle = undefined; E2.newCats = E2.newCats || [];
  openSheet('#shErp'); renderErp();
  const c = erpCfg(); if (!c.url || !c.key) { E2.err = 'Əvvəl yuxarıda ERP bağlantısını qurun'; renderErp(); return; }
  if (!E2.cats) erpFetch('?a=cats').then(j => { E2.cats = j.cats || []; }).catch(() => { E2.cats = []; }).then(() => { if (E2.newFor) renderErp(); });
}
async function erpCreate() {
  const E2 = ui.erp, p = E2 && projects.get(E2.newFor); if (!p || E2.busy) return;
  const v = id => (($('#' + id) || {}).value || '').trim();
  const f = { musteri: v('erpN-name'), telefon: v('erpN-phone'), unvan: v('erpN-addr'), title: v('erpN-title') };
  E2.newCats = [...document.querySelectorAll('#erpBody .erpN-cat:checked')].map(x => +x.value); E2.newTitle = f.title;
  if (!f.musteri) { E2.err = 'Müştərinin adını yazın'; renderErp(); return; }
  if (f.telefon.replace(/\D/g, '').length < 7) { E2.err = 'Müştərinin telefonunu yazın'; renderErp(); return; }
  Object.assign(p.customer, { name: f.musteri, phone: f.telefon, address: f.unvan || p.customer.address });
  E2.busy = true; E2.err = ''; renderErp();
  try {
    let qiymet = 0; if (ui.cur === p.id) { try { qiymet = Math.round(calc().cost.final * 100) / 100; } catch (e) { /* qiymət sonra göndərilir */ } }
    const proj = JSON.parse(JSON.stringify(p)); delete proj.summary;
    const j = await erpFetch('?a=create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign(f, { qiymet, kat: E2.newCats, project: proj })) });
    p.erp = { id: j.id, code: j.code, rev: j.rev || 0, sent: new Date().toLocaleString('az-AZ').slice(0, 17) };
    E2.newFor = ''; E2.busy = false; E2.list = null;
    ui.cur = p.id; touchP(p); closeSheets(); renderAll();
    toast('ERP-də sifariş yaradıldı: ' + j.code); shareOpen();
  } catch (e) { E2.busy = false; E2.err = e.message; renderErp(); }
}
function erpOpenSheet() { if (ui.erp) ui.erp.newFor = ''; openSheet('#shErp'); renderErp(); const c = erpCfg(); if (c.url && c.key) erpLoad(); }
// ERP sifarişindən layihə: mövcud bağlı layihəni açır, ERP-də daha yeni eskiz varsa soruşur, yoxdursa yenisini yaradır
async function erpOrder(id) {
  const E2 = ui.erp || (ui.erp = { f: 'olcu', q: '', list: null });
  E2.busy = true; E2.err = ''; if (!$('#shErp').hidden) renderErp();
  let o;
  try { o = (await erpFetch('?a=order&id=' + id)).order; } catch (e) { E2.busy = false; E2.err = e.message; openSheet('#shErp'); renderErp(); return; }
  E2.busy = false;
  let p = live().find(q => q.erp && q.erp.id === o.id);
  const lk = !p && E2.linkTo && projects.get(E2.linkTo); E2.linkTo = '';
  if (lk && !lk.erp) {
    if (o.project && !confirm('Bu sifarişdə ERP-də başqa eskiz var. «' + (lk.customer.name || 'Adsız layihə') + '» layihəsi bu sifarişə bağlansın? ERP-dəki eskiz növbəti göndərmədə bununla əvəz olunacaq.')) { renderErp(); return; }
    lk.erp = { id: o.id, code: o.code, rev: o.rev || 0, sent: '' };
    if (!lk.customer.name && o.musteri) lk.customer.name = o.musteri;
    if (!lk.customer.phone && o.telefon) lk.customer.phone = o.telefon;
    if (!lk.customer.address && o.unvan) lk.customer.address = o.unvan;
    ui.cur = lk.id; touchP(lk); closeSheets(); renderAll();
    toast('Layihə ERP sifarişi ' + o.code + '-ə bağlandı');
    shareOpen(); return;
  }
  if (p && o.project && o.rev > (p.erp.rev || 0) && confirm('ERP-də bu sifarişin daha yeni eskizi var (başqa cihazdan göndərilib). Yüklənsin? Bu cihazdakı dəyişikliklər əvəz olunacaq.')) {
    const np = E.normProject(Object.assign({}, o.project, { id: p.id }), S); np.erp = { id: o.id, code: o.code, rev: o.rev, sent: p.erp.sent }; projects.set(np.id, np); p = np;
  } else if (!p && o.project) {
    const np = E.normProject(Object.assign({}, o.project, { id: live().some(q => q.id === o.project.id) ? E.uid() : o.project.id, deleted: false, sample: false }), S);
    np.erp = { id: o.id, code: o.code, rev: o.rev, sent: o.updated_at || '' }; projects.set(np.id, np); p = np;
  } else if (!p) {
    p = E.normProject({ measureDate: (o.olcu_tarix || '').slice(0, 10) || today(), customer: { name: o.musteri || '', phone: o.telefon || '', address: o.unvan || '', note: [o.mehsul, o.aciqlama, o.qeyd].filter(Boolean).join(' · ').slice(0, 500) } }, S);
    p.erp = { id: o.id, code: o.code, rev: 0, sent: '' }; projects.set(p.id, p);
  }
  ui.cur = p.id; ui.cab = 0; ui.sec = 0; touchP(p);
  closeSheets(); setTab('olcu'); renderAll();
  if (o.olcu_status === 'gozleyir') erpFetch('?a=save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: o.id, olcu_status: 'olculur', by: 'ölçü başladı' }) }).catch(() => {});
  toast('ERP sifarişi ' + o.code + ' açıldı' + (p.cabinets.length ? '' : ' — şkaf əlavə edin'));
  if (!p.cabinets.length) openTpl();
}
const cabCount = p => (p.cabinets || []).reduce((a, c) => a + (c.qty > 1 ? +c.qty : 1), 0);
// hesabatdan əvvəl: hər şkafdan neçə ədəd (eyni komoddan 5 ədəd və s.)
function hesOpen() { if (!P().erp) return; openSheet('#shHes'); renderHes(); }
function hesSetQ(i, v) {
  const p = P(), cb = p.cabinets[i]; if (!cb) return;
  v = Math.max(1, Math.min(999, Math.round(+v) || 1)); if (v > 1) cb.qty = v; else delete cb.qty;
  touchP(p); renderHes(); try { renderAll(); } catch (e) { /* yox */ }
}
function renderHes() {
  const el = $('#hesBody'), p = P(); if (!el || !p) return;
  const H = E.erpHesabat(p, S), nL = H.parts.laminant, nM = H.parts.mdf;
  el.innerHTML = `<p class="info" style="margin:0">Eyni şkafdan bir neçə ədəd lazımdırsa, sayını yazın — hesabatda bütün detallar o qədər ədəd çıxacaq. Qiymət də buna görə hesablanır.</p>
    ${p.cabinets.map((cb, i) => `<div class="fld hesrow"><span><b>${esc(cb.name || 'Şkaf ' + (i + 1))}</b><br><span class="info">${fmt(cb.W)} × ${fmt(cb.H)} × ${fmt(cb.D)} mm</span></span>
      <div class="step"><button type="button" data-act="hesQ" data-i="${i}" data-d="-1" aria-label="Azalt">−</button><input id="hesQ${i}" inputmode="numeric" data-hesq="${i}" value="${cb.qty || 1}" aria-label="Say"><button type="button" data-act="hesQ" data-i="${i}" data-d="1" aria-label="Artır">+</button></div></div>`).join('')}
    <div class="card" style="gap:4px">${nL ? `<span>Laminant: <b>${H.items.laminant.length}</b> sıra, <b id="hesNL">${nL}</b> parça</span>` : ''}${nM ? `<span>MDF: <b>${H.items.mdf.length}</b> sıra, <b>${nM}</b> parça</span>` : ''}${!nL && !nM ? '<span>Kəsiləcək detal yoxdur.</span>' : ''}</div>
    <p class="info" style="margin:0">Hesabat tapşırığı açıqdırsa bitəcək və kəsim ustasının ekranına düşəcək.</p>
    <button type="button" class="btn pri" data-act="erpHesGo" ${!nL && !nM ? 'disabled' : ''}>✂️ Kəsimə göndər (${esc(p.erp.code || p.erp.id)})</button>`;
}
// kəsim hesabatı: ERP-dəki hesabat formasının özü (laminant / MDF) — kəsim ustasının ekranına düşür
async function erpHes(btn) {
  const p = P(); if (!p.erp) return;
  const H = E.erpHesabat(p, S), nL = H.parts.laminant, nM = H.parts.mdf;
  if (!nL && !nM) { alert('Kəsiləcək detal yoxdur.'); return; }
  if (!(btn && btn.dataset.act === 'erpHesGo') && !confirm('Kəsim hesabatı ERP-yə verilsin?\n' + [nL ? 'Laminant: ' + H.items.laminant.length + ' sıra, ' + nL + ' parça' : '', nM ? 'MDF: ' + H.items.mdf.length + ' sıra, ' + nM + ' parça' : ''].filter(Boolean).join('\n') + '\n\nHesabat tapşırığı açıqdırsa bitəcək və kəsim ustasının ekranına düşəcək.')) return;
  if (btn) btn.disabled = true;
  try {
    const proj = JSON.parse(JSON.stringify(p)); delete proj.summary;
    const sv = await erpFetch('?a=save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.erp.id, project: proj, by: 'kəsim hesabatı' }) });
    const r = await erpFetch('?a=hesabat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.erp.id, items: { laminant: H.items.laminant, mdf: H.items.mdf }, board: H.board, by: 'tətbiq' }) });
    p.erp.rev = sv.rev || p.erp.rev; touchP(p);
    if (btn && btn.dataset.act === 'erpHesGo') closeSheets();
    alert(Object.values(r.result || {}).map(x => (x.ok ? '✓ ' : '✗ ') + x.msg).join('\n') || 'Göndərildi');
  } catch (e) { alert('Kəsim hesabatı göndərilmədi: ' + e.message); }
  finally { if (btn) btn.disabled = false; }
}
// layihəni, xülasəni, qiyməti və PDF-ləri ERP-yə göndərir
async function erpSend(btn) {
  const p = P(); if (!p.erp) return;
  if (btn) btn.disabled = true;
  try {
    const A = calc(), nn = A.nests.reduce((a, n) => a + sheetsOf(n), 0), area = A.cut.groups.reduce((a, g) => a + (g.area || 0), 0);
    const summary = { cabinets: p.cabinets.length, parts: A.cut.total, area: dec(area, 2), sheets: nn, list: p.cabinets.map(c => c.name + ' ' + fmt(c.W) + '×' + fmt(c.H) + '×' + fmt(c.D)) };
    toast('ERP-yə göndərilir: layihə…');
    const proj = JSON.parse(JSON.stringify(p)); delete proj.summary;
    const r = await erpFetch('?a=save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.erp.id, project: proj, summary, qiymet: Math.round(A.cost.final * 100) / 100, olcu_status: 'hazir', by: 'eskiz göndərildi' }) });
    const files = [['shop', 'Kesim', buildShopPdf], ['asm', 'Yigim', buildAsmPdf], ['offer', 'Teklif', buildCustomerPdf]]; let bad = [];
    for (const [kind, nm, fn] of files) {
      toast('ERP-yə göndərilir: ' + nm + ' PDF…');
      try { const blob = await fn(), fd = new FormData(); fd.append('id', String(p.erp.id)); fd.append('kind', kind); fd.append('file', blob, nm + ' ' + (p.erp.code || p.erp.id) + '.pdf'); await erpFetch('?a=file', { method: 'POST', body: fd }); }
      catch (e) { bad.push(nm + ': ' + e.message); }
    }
    try { await erpAsmPages(p, (i, t) => toast('ERP-yə göndərilir: yığım səhifəsi ' + i + ' / ' + t)); }
    catch (e) { bad.push('Yığım səhifələri: ' + e.message); }
    p.erp.rev = r.rev || p.erp.rev; p.erp.sent = new Date().toLocaleString('az-AZ').slice(0, 17); touchP(p); renderAll();
    if (!$('#shCust').hidden) renderCust();
    if (bad.length) alert('Layihə ERP-yə yazıldı, amma bəzi PDF-lər getmədi:\n' + bad.join('\n')); else toast('ERP-yə göndərildi: ' + (p.erp.code || p.erp.id));
  } catch (e) { alert('ERP-yə göndərilmədi: ' + e.message); }
  finally { if (btn) btn.disabled = false; }
}
async function makePdf(kind, btn) {
  if (pdfBusy) return;
  pdfBusy = true;
  if (btn) btn.disabled = true;
  toast('PDF hazırlanır…');
  try {
    try { await document.fonts.load(`700 24px "Archivo"`); } catch (e) { /* şrift olmadan da işləyir */ }
    const blob = kind === 'shop' ? await buildShopPdf() : kind === 'asm' ? await buildAsmPdf() : await buildCustomerPdf();
    await saveFile((kind === 'shop' ? 'Kesim hesabati ' : kind === 'asm' ? 'Yigim telimati ' : 'Teklif ') + fileBase() + '.pdf', blob);
  } catch (e) { console.error(e); toast('PDF yaradılmadı'); }
  finally { pdfBusy = false; if (btn) btn.disabled = false; }
}

/* kəsim xəritəsi PDF: ekranda görünən lövhələr (əl ilə düzəlişlər də) + detal siyahısı; WhatsApp ilə ustaya */
function svgImg(svg) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej;
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" font-family="Arial, Helvetica, sans-serif" ')); });
}
// PDF: kromka işarələrinin izahı (detalın kənarındakı xətt)
function pEdgeLegend(doc) {
  needH(doc, 50); const x = doc.ctx, y = doc.y + 22; let cx = PG.m;
  x.font = `700 23px ${FONT}`; x.fillStyle = '#1b1c1e'; x.textAlign = 'left'; x.fillText('Kromka:', cx, y + 8); cx += x.measureText('Kromka:').width + 22;
  [[XEDGE[0], '2 mm (qalın)'], [XEDGE[1], '1 mm'], [XEDGE[2], '0,4–0,8 mm (nazik)'], [null, 'xətt yoxdur — kromka yoxdur']].forEach(([q, l]) => {
    if (q) { x.save(); x.strokeStyle = q[1]; x.lineWidth = q[2] * 1.5; x.setLineDash(q[3] ? q[3].split(' ').map(v => v * 1.6) : []); x.beginPath(); x.moveTo(cx, y); x.lineTo(cx + 54, y); x.stroke(); x.restore(); cx += 66; }
    x.font = `500 22px ${FONT}`; x.fillStyle = q ? '#1b1c1e' : '#66686d'; x.fillText(l, cx, y + 8); cx += x.measureText(l).width + 30; });
  doc.y += 50;
}
async function buildMapPages() {
  if (!mapLay) reNest();
  const doc = pdfDoc('Kəsim xəritəsi'), W = PG.w - 2 * PG.m, o = mapOpts();
  for (let gi = 0; gi < mapLay.length; gi++) {
    const L = mapLay[gi], M = L.mat, sz = xColors(L), c = xCfg(M);
    if (!L.boards.length) continue;
    addPage(doc);
    const used = L.boards.reduce((a, b) => a + b.pieces.reduce((q, x) => q + x.w * x.h, 0), 0);
    pH2(doc, M.name, L.boards.length + ' list · ' + fmt(M.L) + ' × ' + fmt(M.W) + ' · istifadə ' + Math.round(used / (M.L * M.W * L.boards.length) * 100) + '%');
    pText(doc, 'Mişar ' + fmt(o.kerf) + ' mm, kənardan təmizləmə ' + fmt(o.trim) + ' mm. Hər detalın ölçüsü öz tərəfinin üstündə yazılıb: yuxarıda — üfüqi tərəf, solda — şaquli tərəf. Qırmızı qırıq xətt — ilk (tam) kəsiklər.', { size: 21, color: '#66686d' });
    pEdgeLegend(doc);
    for (let bi = 0; bi < L.boards.length; bi++) {
      const b = L.boards[bi], bw = Math.min(W, Math.round(880 * c.bw / c.bh)), h = Math.round(bw * c.bh / c.bw);   // səhifəyə 2 lövhə
      needH(doc, h + 60);
      const x = doc.ctx; x.font = `700 25px ${FONT}`; x.fillStyle = '#1b1c1e'; x.textAlign = 'left';
      x.fillText('Lövhə ' + (bi + 1) + ' — ' + b.pieces.length + ' parça, istifadə ' + Math.round(b.pieces.reduce((q, p) => q + p.w * p.h, 0) / (M.L * M.W) * 100) + '%', PG.m, doc.y + 26);
      doc.y += 40;
      const { svg, fr } = xBoardSvg(L, b, gi, bi, 700, sz);   // ekrandakı kimi çəkilir, böyüdülür — yazılar iri çıxır
      try { const im = await svgImg(svg.replace(/ width="700" height="\d+"/, ` width="${bw * 2}" height="${h * 2}"`)); x.drawImage(im, PG.m, doc.y, bw, h); } catch (e) { console.warn(e); }
      doc.y += h + 10;
      if (fr.length) pText(doc, 'Qalıqlar: ' + fr.map(f => fmt(f.w) + '×' + fmt(f.h)).join(' · '), { size: 20, color: '#66686d' });
      doc.y += 20;
    }
    // detal siyahısı: nömrə, ad, ölçü, say
    const by = {}; L.boards.forEach(b => b.pieces.forEach(p => { const k = p.n, q = by[k] || (by[k] = { n: p.n, a: p.r ? p.h : p.w, b: p.r ? p.w : p.h, q: 0 }); q.q++; }));
    const rows = Object.values(by).sort((a, b) => a.n - b.n).map(r => [String(r.n), L.names[r.n] || '', fmt(r.a) + ' × ' + fmt(r.b), r.q + ' əd.']);
    if (rows.length) { pH2(doc, 'Detallar: ' + M.name); pTable(doc, [{ h: '№', w: 0.08 }, { h: 'Ad', w: 0.56 }, { h: 'Ölçü, mm', w: 0.22, a: 'r' }, { h: 'Say', w: 0.14, a: 'r' }], rows); }
  }
  if (!doc.pages.length) { addPage(doc); pText(doc, 'Xəritədə detal yoxdur.'); }
  pdfFooters(doc);
  return doc;
}
async function buildMapPdf() { return pdfBlob(await buildMapPages()); }
async function waShareFile(blob, name, text) {
  const Cap = window.Capacitor;
  if (Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins.Filesystem && Cap.Plugins.Share) {
    try { const { Filesystem, Share } = Cap.Plugins;
      await Filesystem.writeFile({ path: name, data: await blobToB64(blob), directory: 'CACHE' });
      const { uri } = await Filesystem.getUri({ path: name, directory: 'CACHE' });
      await Share.share({ title: name, text, files: [uri], url: uri, dialogTitle: 'WhatsApp-da göndər' }); return;
    } catch (e) { if (!/cancel/i.test(String(e && e.message))) toast('Paylaşılmadı'); return; } }
  if (navigator.canShare && window.File) {   // telefon: paylaşma menyusu — WhatsApp seçilir, PDF fayl kimi gedir
    try { const file = new File([blob], name, { type: 'application/pdf' });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name, text }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; } }
  // kompüter: PDF yüklənir, WhatsApp açılır — faylı söhbətə əlavə etmək qalır
  await saveFile(name, blob);
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  await dialog('<p><b>PDF yükləndi və WhatsApp açıldı.</b></p><p class="info" style="margin:0">Ustanı seçin və yüklənən «' + esc(name) + '» faylını söhbətə əlavə edin (📎 → Sənəd). Telefonda bu düymə faylı birbaşa WhatsApp-a göndərir.</p>', [{ label: 'Aydındır', v: 0, cls: 'pri' }]);
}
async function mapPdfOut(wa, btn) {
  if (pdfBusy) return;
  pdfBusy = true; if (btn) btn.disabled = true;
  toast('Xəritə PDF hazırlanır…');
  try {
    try { await document.fonts.load(`700 24px "Archivo"`); } catch (e) { }
    const blob = await buildMapPdf(), name = 'Kesim xeritesi ' + fileBase() + '.pdf', p = P();
    const nb = mapLay.reduce((a, L) => a + L.boards.length, 0);
    const text = 'Kəsim xəritəsi' + (p.customer.name ? ' — ' + p.customer.name : '') + ': ' + mapLay.filter(L => L.boards.length).map(L => L.mat.name + ' ' + L.boards.length + ' list').join(', ') + ' (cəmi ' + nb + ' list). ' + (S.shop.name || '');
    if (wa) await waShareFile(blob, name, text.trim()); else await saveFile(name, blob);
  } catch (e) { console.error(e); toast('PDF yaradılmadı'); }
  finally { pdfBusy = false; if (btn) btn.disabled = false; }
}

/* ================= Redaktə ================= */
function target(pre) {
  const p = P();
  switch (pre) {
    case 'p': return p;
    case 'pr': return p.price;
    case 'c': return C();
    case 's': return SC();
    case 'set': return S;
    case 'm': return S.materials;
    case 'sf': return shelfOpts();
    case 'n': { const c = C(); if (!c) return null; if (!c.niche) c.niche = { gap: 10 }; return c.niche; }
    case 'pm': { const c = C(); if (!c || !ui.part) return null; if (!c.mods) c.mods = {}; return c.mods[ui.part] || (c.mods[ui.part] = { Wd: 0, L: 0, align: 'left', r: 0, corners: [false, false, false, false], holes: [], note: '' }); }
    case 'ps': { const c = C(), i = partSecIndex(); return c && i >= 0 ? c.sections[i] : null; }
    case 'pi': return partItem();
    case 'fp': { const c = C(); if (!c || !c.panels || !ui.part) return null; return c.panels.find(x => 'fp:' + x.id === ui.part) || null; }
  }
  return null;
}
function getPath(k) { const a = k.split('.'); let o = target(a[0]); for (let i = 1; i < a.length && o != null; i++) o = o[a[i]]; return o; }
function setPath(k, v) { if (k === 'c.W' && !pinOK()) { setTimeout(renderCabArea, 0); return; } const a = k.split('.'); let o = target(a[0]); if (!o) return; for (let i = 1; i < a.length - 1; i++) { if (o[a[i]] == null) o[a[i]] = {}; o = o[a[i]]; } o[a[a.length - 1]] = v; }
function parseVal(t, final) {
  const ty = t.dataset.type || 'text';
  if (ty === 'text') return t.value;
  const s = String(t.value).trim().replace(',', '.');
  if (ty === 'numOrEmpty') { if (s === '') return ''; const n = parseFloat(s); return Number.isFinite(n) ? n : undefined; }
  let n = parseFloat(s);
  const min = parseFloat(t.dataset.min), max = parseFloat(t.dataset.max);
  if (!Number.isFinite(n)) return final ? (Number.isFinite(min) ? Math.max(min, 0) : 0) : undefined;
  if (!final && ((Number.isFinite(min) && n < min) || (Number.isFinite(max) && n > max))) return undefined;
  if (Number.isFinite(min)) n = Math.max(min, n);
  if (Number.isFinite(max)) n = Math.min(max, n);
  return n;
}
function levelOf(k) {
  if (k === 'secs' || /^c\.(corner|doors\.type|antMode|antJoint)/.test(k)) return 'cab';
  if (/^c\.(ltop|abot|antresol)/.test(k)) return 'cons';
  if (/^c\.(doors|drawerType|slide|plinth|top|bottom|backType|backMount|backFit|backIn|back$|trim\.|join|fit|sideOff|obst|worktop)/.test(k)) return 'cons';
  if (/^s\./.test(k)) return 'sec';
  if (k === 'p.status') return 'status';
  return 'light';
}
function afterEdit(k, src) {
  const pre = k.split('.')[0];
  if (/^s\.kombi\.(an|bn)$/.test(k)) { const K0 = SC() && SC().kombi; if (K0) delete K0[k === 's.kombi.bn' ? 'bys' : 'ays']; }   // say dəyişəndə rəflər yenə bərabər düzülür
  if (/^s\.kombi\.(an|bn|H)$/.test(k) && src !== 'input') kombiFit();
  if (k === 'pm.gzs' || k === 'pm.gz') { const m0 = target('pm'); if (m0) delete m0.gzm; }
  if ((k === 'c.gen.gzs' || k === 'c.gen.gz') && C() && C().gen) delete C().gen.gzm;   // güzgünün yeri dəyişəndə boşluq standarta qayıdır (içəridə — petlə kasası)
  if (k === 'pm.col' && src !== 'btn') { const m0 = target('pm'); if (m0) m0.colName = ''; }   // öz rəngi — RAL adı silinir
  if (k === 's.doors' || k === 's.adoors') { const s0 = SC(); if (s0) delete s0.dz; }
  if (k === 's.doors' && ui.secK && SC() && SC().id === ui.secK.id && SC().doors === 0 && !(SC().adoors >= 0) && ui.secK.ant) SC().adoors = ui.secK.k;   // əsas qapı silinəndə antresol qapısı qalır   // köhnə «qapı sayı» seçimi eskizdəki qapı yerlərini əvəz edir
  if (pre === 'sf') { ui.shelfOpen = true; if (src !== 'input') reRoom(); else { const o = $('[data-out=shelfpv]'); if (o) { const b = document.createElement('div'); b.innerHTML = shelfFillHTML(Math.min(ui.pwall | 0, P().plan.walls.length - 1)); const n = b.querySelector('[data-out=shelfpv]'); if (n) o.innerHTML = n.innerHTML; } } return; }
  // rəf sayı / aralıqlar əllə dəyişəndə eskizlə çəkilmiş rəf yerləri buraxılır (yoxsa bu sahələr təsirsiz qalar)
  if (/^c\.gen\.(n|gmode|gaps|y0)\b/.test(k) && C() && C().gen && src !== 'input') delete C().gen.ys;
  if (k.startsWith('c.gen.')) { if (src !== 'input') regenFree(); return; }
  if (pre === 'fp') {
    { const c0 = C(); if (c0 && c0.gen && !/^fp\.(add|dup|del)$/.test(k)) c0.gen.edited = true; }
    const pj = P(); pj.cabinets[ui.cab] = E.normCabinet(pj.cabinets[ui.cab], S); touchP(); mark3D(); render3DTools();
    safeAll([freeDims, drawFront, renderWarn, () => renderMini(true)]);
    if (src !== 'input') { safeAll([renderPart, renderSecEd, renderTop]); } else { const pi = partInfo(); const o = $('#fpOut'); if (o && pi) o.innerHTML = fpOutHTML(pi.p); drawFpSketch(pi && pi.p); }
    return;
  }
  if (k === 'set.join' || k === 'set.edge.sub' || k === 'set.backMount') { touchS(); const sb = $('#shSettings .sbody') || $('#setBody').parentElement, st = sb ? sb.scrollTop : 0; renderSettings(); if (sb) sb.scrollTop = st; return; }
  if (src !== 'input' && (/^s\.items\.\d+\.(at|h|count)$/.test(k) || k === 'pi.at' || k === 'pi.from')) {
    const c = C(), sc = c && c.sections[k[0] === 'p' ? partSecIndex() : ui.sec];
    if (sc && sc.mode === 'manual' && sortItems(E.build(c, S), sc.items)) { afterEdit('s.items', 'btn'); return; }
  }
  if (pre === 'set' || pre === 'm') touchS();
  if (pre === 'set' && src !== 'input' && !$('#shDoors').hidden) { S = E.normSettings(S); const pj = P(); pj.cabinets = pj.cabinets.map(c => E.normCabinet(c, S)); REV++; saveLocal(); mark3D(); safeAll([renderTop, renderCabArea, renderWarn, renderDoors]); return; }
  else {
    if (pre === 'c' || pre === 's' || pre === 'pm' || pre === 'ps' || pre === 'pi') { const p = P(); if (p.cabinets[ui.cab]) p.cabinets[ui.cab] = E.normCabinet(p.cabinets[ui.cab], S); }
    { const c0 = C(); if (src !== 'input' && c0 && c0.kfix && /^c\.(W|H|D|elev)$/.test(k)) { const K = E.KSTD[E.kitchenOf(c0)]; toast('Mətbəx ' + K.name + ': standart hədd ' + (k === 'c.elev' ? K.elev : K[k.slice(2) + 'r']).join('–') + ' mm'); setTimeout(() => { renderCabArea(); renderChips(); }, 0); } }
    touchP();
  }
  const lvl = src === 'btn' || (src === 'change' && k === 'c.antresol') ? levelOf(k) : 'light';
  mark3D(); render3DTools();
  if (!$('#shPart').hidden && (pre === 'pm' || pre === 'ps' || pre === 'pi' || pre === 'c' || pre === 's')) {
    const needRe = src === 'btn' || src === 'step' || k === 'pm.L' || k === 'pm.fw' || k === 'pm.fh' || k === 'ph.y' || k === 'pm.matId' || k === 'pm.handle.id' || k === 'pm.handle.col' || pre === 'c' || pre === 's';
    if (!needRe) { drawFront(); renderMini(); renderWarn(); drawSketch(); } else renderPart();
    if (pre === 'pm' || pre === 'ps' || pre === 'pi') { drawFront(); renderWarn(); renderMini(); updateOuts(); if (src !== 'input') renderSecEd(); return; }
  }
  if (pre === 'set' || pre === 'm') return;
  renderTop();
  if (pre === 'pr') { if (ui.tab === 'hesab') renderHesabOut(); return; }
  if (ui.tab !== 'olcu') { if (pre === 'p' || pre === 'c') renderView(); return; }
  if (k.startsWith('p.plan')) { planMirror(k, getPath(k)); if (src !== 'input') P().plan = E.normPlan(P().plan); }
  if (k.startsWith('p.plan') || /^c\.(pgap|px|pz|prot|elev|H)$/.test(k)) { reRoom(src); mark3D(); }
  if (k.startsWith('p.layout') || k === 'c.W' || k === 'c.D' || k === 'c.corner.W2') { const rb = $('#roomBox'); if (rb && src !== 'input') { const o = rb.open; rb.outerHTML = roomBoxHTML(); $('#roomBox').open = o; drawRoom(); } else drawRoom(); }
  if (k.startsWith('p.room')) { renderRoomSheet(); render3DTools(); mark3D(); }
  if (pre === 'p') { renderCustSummary(); if (lvl === 'status') $$('[data-set="p.status"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === P().status))); return; }
  if (lvl === 'cab') { renderChips(); renderCabArea(); return; }
  drawFront(); renderWarn(); renderMini(); updateOuts();
  if (lvl === 'cons') { renderCons(); renderSecEd(); }
  else if (lvl === 'sec') renderSecEd();
}
function setSecCount(n) {
  const p = P(), c = C();
  n = Math.max(1, Math.min(12, n));
  if (n === c.sections.length) return;
  while (c.sections.length < n) c.sections.push(E.sec({ shelves: 3 }));
  while (c.sections.length > n) c.sections.pop();
  if (c.sections.every(s => s.w > 0)) c.sections[c.sections.length - 1].w = 0;
  p.cabinets[ui.cab] = E.normCabinet(c, S);
  ui.sec = Math.min(ui.sec, n - 1);
  touchP(); mark3D();
  renderChips(); renderCabArea(); renderTop();
}
// kopya: bölmələrin id-ləri yenilənir, bölməyə bağlı dəyişikliklər (qapının güzgüsü, rəngi, petlələri, detalın ölçüsü…) yeni id-lərlə qalır
function cloneCab(c) { const n = E.clone(c), map = []; n.id = E.uid(); (n.sections || []).forEach(s => { const o = s.id, w = E.uid(); s.id = w; if (o) map.push([o, w]); });
  const fix = k => map.reduce((a, [o, w]) => a.split(':' + o + ':').join(':' + w + ':').replace(new RegExp(':' + o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'), ':' + w), k);
  if (n.mods && map.length) n.mods = Object.fromEntries(Object.entries(n.mods).map(([k, v]) => [fix(k), v]));
  return n; }
// modulu kopyala — variant kimi: dərhal yanında, eyni ölçü və dəyişikliklərlə; adına «variant N» əlavə olunur
function cabCopy(i) {
  const p = P(), c0 = p.cabinets[i]; if (!c0) return;
  const c = cloneCab(c0); delete c.pin; c.name = uniqueName(String(c0.name || 'Şkaf').replace(/ — variant( \d+)?$/, '') + ' — variant');
  p.cabinets.splice(i + 1, 0, c); ui.all = false; ui.cab = i + 1; ui.sec = 0; ui.part = null;
  touchP(); ensureCur(); renderOlcu(); mark3D(); render3DTools(); saveLocal(); toast('«' + c0.name + '» kopyalandı — «' + c.name + '» seçildi, dəyişib müqayisə edin');
}
async function cabMenu(i) {
  const p = P(), c = p.cabinets[i]; if (!c) return;
  const v = await dialog(`<p><b>${esc(c.name)}</b> · ${fmt(c.W)}×${fmt(c.H)}×${fmt(c.D)} mm</p><label class="fld"><span>Adı</span><input class="inp" id="cabMenuName" value="${esc(c.name)}" maxlength="60"></label>
    <p class="info" style="margin:0">«Kopyala» — eyni modul yanında variant kimi açılır; birini dəyişib o birisi ilə müqayisə edə bilərsiniz.</p>`,
    [{ label: ICO.copy + ' Kopyala (variant)', v: 'copy', cls: 'pri' }, { label: 'Adı saxla', v: 'name' }, { label: ICO.trash + ' Sil', v: 'del', cls: 'danger' }, { label: 'Bağla', v: 0, cls: 'ghost' }]);
  const nm = (($('#cabMenuName') || {}).value || '').trim().slice(0, 60);
  if (v === 'copy') { if (nm && nm !== c.name) c.name = nm; cabCopy(i); return; }
  if (v === 'name') { if (nm && nm !== c.name) { c.name = nm; touchP(); renderOlcu(); saveLocal(); toast('Ad dəyişdi'); } return; }
  if (v === 'del') act('delCabI', { dataset: { i: String(i) } });
}
function uniqueName(base) {
  const names = new Set(P().cabinets.map(c => c.name));
  if (!names.has(base)) return base;
  let i = 2; while (names.has(base + ' ' + i)) i++;
  return base + ' ' + i;
}

async function act(a, t) {
  const p = P();
  if (a.startsWith('dr') && drActs(a, t)) return;
  if (a.startsWith('dc') && dcActs(a, t)) return;
  switch (a) {
    case 'openProjects': ui.q = ''; openSheet('#shProjects'); break;
    case 'openSettings': openSheet('#shSettings'); break;
    case 'closeSheets': closeSheets(); break;
    case 'tab': setTab(t.dataset.t); break;
    case 'cab': if (+t.dataset.i === ui.cab && !ui.all && p.cabinets[ui.cab]) { cabMenu(ui.cab); break; }   // seçilmiş modula yenə toxunanda: kopyala / adını dəyiş / sil
      ui.hl = null; ui.all = false; ui.cab = +t.dataset.i; ui.sec = 0; ensureCur(); renderChips(); renderCabArea(); mark3D(); render3DTools(); saveLocal(); break;
    case 'addCabSheet': openTpl(); break;
    case 'erpOpen': erpOpenSheet(); break;
    case 'shareOpen': shareOpen(); break;
    case 'cHinge': cHinge(t); break;
    case 'doorCol': { const m = target('pm'); if (!m) break; const v = t.dataset.v; if (v) { m.col = v; m.colName = (E.FAC_COLORS.find(q => q[0] === v) || [])[1] || ''; } else { delete m.col; delete m.colName; } afterEdit('pm.col', 'btn'); break; }
    case 'erpLinkPick': erpLinkPick(); break;
    case 'erpNew': erpNew(); break;
    case 'erpCreate': erpCreate(); break;
    case 'erpNewCancel': if (ui.erp) ui.erp.newFor = ''; renderErp(); break;
    case 'erpLinkCancel': if (ui.erp) ui.erp.linkTo = ''; renderErp(); break;
    case 'erpLoad': { const q = $('#erpQ'); if (q) ui.erp.q = q.value.trim(); erpLoad(); break; }
    case 'erpF': ui.erp.f = t.dataset.v; erpLoad(); break;
    case 'erpOrder': erpOrder(+t.dataset.id); break;
    case 'erpSend': erpSend(t); break;
    case 'varSave': erpVarSave(); break;
    case 'varOpen': erpVarOpen(+t.dataset.v); break;
    case 'varSend': erpVarSend(+t.dataset.v); break;
    case 'varDel': erpVarDel(+t.dataset.v); break;
    case 'erpHes': hesOpen(); break;
    case 'erpAsm': erpAsmSend(t); break;
    case 'erpHesGo': erpHes(t); break;
    case 'hesQ': { const cb = P().cabinets[+t.dataset.i]; if (!cb) break; const inp = $('#hesQ' + t.dataset.i); const v = Math.max(1, Math.min(999, (+(inp && inp.value) || cb.qty || 1) + +t.dataset.d)); hesSetQ(+t.dataset.i, v); break; }
    case 'dealOpen': dealOpen(); break;
    case 'ptStart': ptStart(); break;
    case 'ptSave': ptFinish(true); break;
    case 'ptCancel': ptFinish(false); break;
    case 'dealPrep': dealPrep(t); break;
    case 'dealStep': ui.deal.step = t.dataset.v; renderDeal(); break;
    case 'dealSign': dealSign(t); break;
    case 'dealPadClear': dealPadClear(); break;
    case 'dealMethod': P().price.method = t.dataset.v; touchP(); renderDeal(); break;
    case 'dealWa': dealWa(); break;
    case 'dealCopy': try { await navigator.clipboard.writeText((ui.deal.info || {}).track || ''); toast('İzləmə linki kopyalandı'); } catch (e) { toast('Kopyalanmadı'); } break;
    case 'skToggle': ui.sketch = !ui.sketch; skPopClose(); renderCabArea(); if (ui.sketch) toast('Eskiz: barmaqla çəkin — şaquli xətt arakəsmə, üfüqi xətt rəf'); break;
    case 'skDoor': { const c = C(); if (!c) break; skPush(); c.doors = { type: t.dataset.v, count: 0 }; c.sections.forEach(q => { delete q.dz; }); P().cabinets[ui.cab] = E.normCabinet(c, S); skDone('Qapı: ' + ({ none: 'yoxdur', hinged: 'petləli', sliding: 'kupe' })[t.dataset.v]); break; }
    case 'skUndo': { const u = (ui.skUndo || []).pop(); if (!u) break; const pp = P(); if (pp.id !== u.p || !pp.cabinets[u.i]) break; pp.cabinets[u.i] = E.normCabinet(JSON.parse(u.cab), S); ui.cab = u.i; skDone('Geri qaytarıldı'); break; }
    case 'skNew': skNew(); break;
    case 'kitOpen': openKit(); break;
    case 'kq': kqSet(t.dataset.k, t.dataset.v); break;
    case 'kqGrow': kqGrow(t.dataset.v); break;
    case 'colFix': colFix(+t.dataset.k, t.dataset.v); if (!$('#shDoors').hidden) renderDoors(); break;
    case 'skMetal': {
      // ölçü sahələrindəki yazılanları saxla, işarəni çevir
      const keep = ['skW', 'skH', 'skD'].map(id => [id, $('#' + id) && $('#' + id).value]);
      ui.skMetal = !ui.skMetal; saveLocal(); openTpl();
      keep.forEach(([id, v]) => { if (v && $('#' + id)) $('#' + id).value = v; });
      break;
    }
    case 'skMode': ui.skMode = t.dataset.v === 'door' ? 'door' : 'body'; ui.skSel = []; skPopClose(); renderCabArea(); if (ui.skMode === 'door' && C() && C().doors.type === 'none') toast('Şkafda hələ qapı yoxdur — boş yerə toxunub qapı qoyun'); break;
    case 'skMerge': skCommit(E.sketchDoorMerge(C(), S, ui.skSel || [])); break;
    case 'skDRemove': skCommit(E.sketchDoorRemove(C(), S, ui.skSel || [])); break;
    case 'skSelClear': ui.skSel = []; renderCabArea(); break;
    case 'skCell': if (ui.skAt && ui.skAt.si !== undefined) skCommit(E.sketchCell(C(), S, ui.skAt.si, ui.skAt.y, t.dataset.v, +t.dataset.n || 1, ui.skAt.x)); break;
    case 'skPart': if (ui.skAt && ui.skAt.key) { const inp = $('#skVal'); skCommit(E.sketchPart(C(), S, ui.skAt.key, t.dataset.v, inp ? +inp.value : 0)); } break;
    case 'skMore': skMore(); break;
    case 'lsAuto': { const at = ui.skAt; if (at && at.cell) skCommit(E.loftSketchAuto(C(), S, at.cell.x, at.cell.y, t.dataset.v)); break; }
    case 'lsSet': case 'lsDel': { const at = ui.skAt; if (at && at.loft) { const inp = $('#lsVal'); skCommit(E.loftSketchEdit(C(), S, at.loft, at.i, a === 'lsDel' ? 'del' : 'set', inp ? +inp.value : 0)); } break; }
    case 'skClose': skPopClose(); break;
    case 'erpUnlink': if (confirm('Layihənin ERP sifarişi ilə bağlantısı silinsin? (ERP-dəki məlumata toxunulmur)')) { P().erp = null; touchP(); renderAll(); renderCust(); } break;
    case 'erpPing': erpFetch('?a=ping').then(() => { toast('ERP bağlantısı işləyir'); erpLoad(); }).catch(e => { ui.erp.err = e.message; renderErp(); }); break;
    case 'tplGrp': ui.tplGrp = t.dataset.v; openTpl(); { const sb = $('#tplGrid').closest('.sh-b'); if (sb) sb.scrollTop = 0; } break;
    case 'addCab': {
      const kind = t.dataset.kind, pr = E.PRESETS[kind];
      // şablonun hazır dekoru materiallar siyahısında yoxdursa — əlavə et
      const L0 = tplLook(kind), dec0 = L0 ? [L0.facade, L0.body].filter(id => id && E.ensureDecor(S, id)).length : 0;
      if (dec0) touchS();
      const c0 = newTplCab(kind, S, uniqueName(pr.label));
      const dec = [c0.facade, c0.body].concat(E.tplDecors(kind, c0), c0.gen && (c0.gen.v === 'media' || c0.gen.t === 'slat' || c0.gen.t === 'hall') ? [c0.gen.wmat, c0.gen.vmat, c0.gen.bmat, c0.gen.smat] : []).filter(id => E.ensureDecor(S, id)).length; if (dec) touchS();
      const c = dec ? E.normCabinet(Object.assign(c0, { panels: c0.gen ? E.genPanels(c0.gen) : c0.panels }), S) : c0;
      if (E.isCornerKind(kind)) { p.layout = Object.assign({}, p.layout || {}, { type: 'L' }); c.corner.side = (p.layout.side === 'right') ? 'right' : 'left'; p.cabinets.unshift(c); ui.cab = 0; ui.sec = 0; touchP(); mark3D(); closeSheets(); setTab('olcu'); toast(pr.label + ' küncə qoyuldu'); break; }
      if (p.plan && p.plan.on) { c.pw = Math.min(ui.pwall | 0, p.plan.walls.length - 1); if (c.elev > 0 && E.kitchenOf(c) === 'wall') c.elev = p.plan.upY; }
      p.cabinets.push(c); ui.all = false; ui.cab = p.cabinets.length - 1; ui.sec = 0;
      touchP(); mark3D(); closeSheets(); setTab('olcu'); toast(pr.label + ' əlavə edildi' + (p.plan && p.plan.on ? ' — ' + E.PLAN_NAMES[c.pw] + ' divarına' : ''));
      break;
    }
    case 'dupCab': cabCopy(ui.cab); break;
    case 'cabCopyI': cabCopy(+t.dataset.i); break;
    case 'delCabI': {
      const i = +t.dataset.i, cb = p.cabinets[i]; if (!cb) break;
      const ok = await dialog(`<p><b>${esc(cb.name)}</b> (${fmt(cb.W)}×${fmt(cb.H)}×${fmt(cb.D)}) silinsin?</p><p class="info" style="margin:0">Bu şkafın bütün detalları kəsim siyahısından çıxacaq.</p>${cb.pin ? `<p class="warn" style="margin:8px 0 0">Diqqət: bu modul sabitlənib — ${esc(pinWhere(i))}.</p>` : ''}`, [{ label: 'Ləğv et', v: false }, { label: 'OK', v: true, cls: 'pri' }]);
      if (!ok) break;
      p.cabinets.splice(i, 1);
      if (ui.cab > i || ui.cab >= p.cabinets.length) ui.cab = Math.max(0, ui.cab - 1);
      ui.sec = 0; ui.part = null; closeSheets();
      touchP(); ensureCur(); renderOlcu(); mark3D(); renderTop(); placeViewer(); toast('«' + cb.name + '» silindi');
      break;
    }
    case 'custOpen': renderCust(); openSheet('#shCust'); setTimeout(() => { const f = $('#f-cname'); if (f && !f.value) f.focus(); }, 60); break;
    case 'delCab': {
      const ok = await dialog(`<p><b>${esc(C().name)}</b> silinsin?</p>`, [{ label: 'Ləğv et', v: false }, { label: 'Sil', v: true, cls: 'pri' }]);
      if (!ok) break;
      p.cabinets.splice(ui.cab, 1); ui.cab = Math.max(0, ui.cab - 1); ui.sec = 0;
      touchP(); ensureCur(); renderOlcu(); mark3D(); renderTop(); placeViewer();
      break;
    }
    case 'applyNiche': {
      const c = C(), r = nicheCalc(c);
      if (!r) break;
      c.W = Math.round(r.W); c.H = Math.round(r.H); c.D = Math.round(r.D);
      p.cabinets[ui.cab] = E.normCabinet(c, S);
      touchP(); renderChips(); renderCabArea(); mark3D(); renderTop(); toast('Ölçülər tətbiq olundu');
      break;
    }
    case 'secPrev': if (ui.sec > 0) { ui.sec--; drawFront(); renderSecEd(); } break;
    case 'secNext': if (ui.sec < C().sections.length - 1) { ui.sec++; drawFront(); renderSecEd(); } break;
    case 'secAuto': SC().w = 0; afterEdit('s.w', 'btn'); break;
    case 'secPreset': {
      const c = C(), b = E.build(c, S), P = E.secPreset(t.dataset.v, b.mainTop - b.innerBot, b.t, S.drawerH, E.drawerZone(c, S, ui.sec)); if (!P) break;
      Object.assign(SC(), P); afterEdit('s.mode', 'btn'); renderSecEd(); toast((E.SEC_PRESETS.find(x => x.id === t.dataset.v) || {}).name + ' — bölmə ' + (ui.sec + 1)); break;
    }
    case 'cabCombo': { const c = C(), b = E.build(c, S), cb = E.cabCombos(c.sections.length)[+t.dataset.v]; if (!cb) break; const Hin = b.mainTop - b.innerBot;
      const Zs = c.sections.map((x, i) => E.drawerZone(c, S, i)); cb.forEach((id, i) => Object.assign(c.sections[i], E.secPreset(id, Hin, b.t, S.drawerH, Zs[i]))); ui.ccOpen = true; afterEdit('s.mode', 'btn'); renderSecEd(); toast('Variant tətbiq olundu'); break; }
    case 'secSwap': { const c = C(), j = ui.sec + (+t.dataset.v); if (j < 0 || j >= c.sections.length) break; const a = c.sections[ui.sec]; c.sections[ui.sec] = c.sections[j]; c.sections[j] = a; ui.sec = j; afterEdit('s.mode', 'btn'); renderSecEd(); break; }
    case 'secMirror': { const c = C(); c.sections.reverse(); ui.sec = c.sections.length - 1 - ui.sec; afterEdit('s.mode', 'btn'); renderSecEd(); toast('Bölmələrin sırası tərsinə çevrildi'); break; }
    case 'secMode': {
      const s = SC(), v = t.dataset.v;
      if (s.mode === v) break;
      if (v === 'manual') convertToManual(ui.sec);
      else { const sh = s.items.filter(i => i.type === 'shelf').length, dr = s.items.filter(i => i.type === 'drawer').reduce((a, i) => a + i.count, 0); s.shelves = sh; s.drawers = dr; s.rod = s.items.some(i => i.type === 'rod'); }
      s.mode = v; afterEdit('s.mode', 'btn');
      break;
    }
    case 'addItem': addItem(t.dataset.v, t.dataset.k); afterEdit('s.items', 'btn'); break;
    case 'pmCorner': { const m = target('pm'); const i = +t.dataset.i; m.corners = [0, 1, 2, 3].map(j => !!(m.corners && m.corners[j])); m.corners[i] = !m.corners[i]; if (m.corners[i] && !(m.r > 0)) m.r = 50; afterEdit('pm.corners', 'btn'); break; }
    case 'pmHoleAdd': { const info = partInfo(); if (!info) break; const m = target('pm'); m.holes = m.holes || []; const shelfLike = /Rəf/.test(info.p.name); m.holes.push({ id: E.uid(), d: 60, u: Math.round(info.p.L / 2), v: Math.round(shelfLike ? Math.max(30, info.p.Wd - 60) : info.p.Wd / 2) }); afterEdit('pm.holes', 'btn'); break; }
    case 'pmHoleDel': { const m = target('pm'); m.holes.splice(+t.dataset.i, 1); afterEdit('pm.holes', 'btn'); break; }
    case 'backPick': { openPart(t.dataset.v); if (!ui.part) toast('Arxalıq tapılmadı'); break; }
    case 'shelfT': {
      const info = partInfo(); if (!info) break; const v = +t.dataset.v, m = target('pm'), body = info.b.mats[info.p.mat] || info.b.mats.body;
      if (Math.abs(body.t - v) < 0.01) { delete m.matId; afterEdit('pm.matId', 'btn'); break; }
      const cur = info.p.matId ? E.matById(S, info.p.matId) : body;
      const base = cur.name.replace(/\s*\d+([.,]\d+)?\s*mm\s*$/i, '').trim();
      let mt = S.materials.find(x => Math.abs(x.t - v) < 0.01 && x.name.replace(/\s*\d+([.,]\d+)?\s*mm\s*$/i, '').trim() === base)
        || S.materials.find(x => Math.abs(x.t - v) < 0.01 && x.color.toLowerCase() === cur.color.toLowerCase());
      if (!mt) { mt = Object.assign({}, cur, { id: 'm' + E.uid(), name: base + ' ' + v + ' mm', t: v }); S.materials.push(mt); touchS(); toast('«' + mt.name + '» materialı əlavə olundu — qiymətini Ayarlarda yoxlayın'); }
      m.matId = mt.id; afterEdit('pm.matId', 'btn'); break;
    }
    case 'extOpen': ui.extOpen = { k: t.dataset.k, sign: +t.dataset.sign }; renderPart(); setTimeout(() => { const i = $('#extVal'); if (i) { i.focus(); i.select(); } }, 30); break;
    case 'xpDel': { const r = E.sketchPart(C(), S, ui.part, 'del'); if (r.ok) { P().cabinets[ui.cab] = r.cab; closeSheets(); skDone(r.msg); } else toast(r.msg); break; }
    case 'extCancel': ui.extOpen = null; renderPart(); break;
    case 'extStep': ui.extStep = +t.dataset.v || 50; renderPart(); break;
    case 'extApply': case 'extReset': {
      const c = C(), k = a === 'extApply' ? (ui.extOpen || {}).k : t.dataset.k; if (!c || !ui.part || !/^[xyz][01]$/.test(k || '')) break;
      const v = a === 'extApply' ? Math.round(Math.abs(+($('#extVal') || {}).value || 0) * 2) / 2 * ui.extOpen.sign : 0;
      if (a === 'extApply' && !v) { toast('Rəqəm yazın (mm)'); break; }
      c.mods = c.mods || {}; const m = c.mods[ui.part] = c.mods[ui.part] || {}, e = m.ext = Object.assign({}, m.ext || {});
      e[k] = a === 'extApply' ? (e[k] || 0) + v : 0; if (!e[k]) delete e[k]; if (!Object.keys(e).length) delete m.ext;
      ui.extOpen = null; afterEdit('pm.ext', 'btn');
      const pi = partInfo(); toast(pi && pi.p.ext && pi.p.ext[k] ? EXT_NM[k] + ' tərəf: ' + (pi.p.ext[k] > 0 ? '+' : '') + fmt(pi.p.ext[k]) + ' mm · ölçü ' + fmt(pi.p.L) + ' × ' + fmt(pi.p.Wd) : a === 'extReset' ? EXT_NM[k] + ' tərəf əvvəlki ölçüyə qaytarıldı' : 'Dəyişiklik alınmadı — detal çox kiçilir');
      break;
    }
    case 'pmReset': { const c = C(); if (c.mods) delete c.mods[ui.part]; afterEdit('pm.reset', 'btn'); break; }
    case 'partManual': { const info = partInfo(); if (info) { convertToManual(info.p.sec); afterEdit('ps.mode', 'btn'); } break; }
    case 'partDel': partDelete(); break;
    case 'pick': ui.pick = t.dataset.v; $$('[data-act=pick]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === ui.pick))); saveLocal(); drawFront(); if (ui.pick === 'door') toast('Qapıya toxunun'); break;
    case 'hType': {
      const c = C(), m = target('pm'); if (!c || !m) break; const v = t.dataset.v;
      if (v === 'none') { m.handle = { none: true }; afterEdit('pm.handle', 'btn'); break; }
      const cur = curHandle(m, c), cm = cur.none ? null : E.HANDLE_BY[cur.id], ref = cm && cm.size ? cm.size : 128;
      const list = E.HANDLES.filter(x => x.t === v); if (!list.length) break;
      const DEF = { knob: 'knob-30', knobSq: 'knobSq-32', edge: 'edge-200', shell: 'shell-96', leather: 'leather-128' };
      const same = cm && (cm.one === list[0].one) && (cm.edge === list[0].edge);
      const best = !same && DEF[v] ? E.HANDLE_BY[DEF[v]] : list.reduce((a, x) => Math.abs(x.size - ref) < Math.abs(a.size - ref) ? x : a, list[0]);
      const base = cur.none ? E.normHandle({}, c.handle) : cur; delete base.none;
      if (best.edge && base.pos !== 'bottom') base.pos = 'top';
      if (!best.edge && (base.pos === 'top' && cm && cm.edge)) base.pos = 'auto';
      m.handle = Object.assign({}, base, { id: best.id }); afterEdit('pm.handle', 'btn'); break;
    }
    case 'hApplyAll': { const c = C(), m = target('pm'); if (!c || !m) break; c.handle = curHandle(m, c); Object.keys(c.mods || {}).forEach(k => { if (c.mods[k]) delete c.mods[k].handle; }); afterEdit('pm.handle', 'btn'); toast('Tutacaq şkafın bütün fasadlarına tətbiq olundu'); break; }
    case 'hReset': { const m = target('pm'); if (m) delete m.handle; afterEdit('pm.handle', 'btn'); break; }
    case 'layout': {
      const v = t.dataset.v;
      if (v === 'plan') { p.plan = E.normPlan(Object.assign({}, p.plan, { on: true })); ui.scope = 'all'; ui.pwall = ui.pwall || 0; touchP(); mark3D(); reRoom(); render3DTools(); break; }
      if (p.plan) p.plan.on = false;
      p.layout = Object.assign({}, p.layout || {}, { type: v === 'line' ? 'line' : 'L', side: v === 'Lr' ? 'right' : 'left' });
      p.cabinets.forEach((c, i) => { if (E.isCornerKind(c.kind)) { c.corner.side = p.layout.side; p.cabinets[i] = E.normCabinet(c, S); } });
      ui.openRoom = true; touchP(); mark3D(); renderCabArea(); break;
    }
    case 'cornerSide': {
      const v = t.dataset.v; p.layout = Object.assign({}, p.layout || {}, { type: 'L', side: v });
      p.cabinets.forEach((c, i) => { if (E.isCornerKind(c.kind)) { c.corner.side = v; p.cabinets[i] = E.normCabinet(c, S); } });
      touchP(); mark3D(); renderCabArea(); renderMini(); break;
    }
    case 'planStart': { p.plan = E.normPlan(Object.assign({}, p.plan, { on: true })); ui.scope = 'all'; ui.pwall = 0; touchP(); renderCabArea(); mark3D(); break; }
    case 'planDraw': { const G = E.planGeom(p.plan), w = Math.max(8000, G.box.x1 - G.box.x0 + 3000), h = Math.max(6000, G.box.z1 - G.box.z0 + 3000);
      ui.pdraw = { pts: [], snap: 90, cur: null, vb: { x0: -1000, x1: -1000 + w, z0: -1000, z1: -1000 + h } }; ui.pobj = null;
      // telefonda çəkmə tam ekranda açılır — düymələr və plan bir ekrana sığsın
      if (window.innerWidth < 700 && !ui.pfs) { ui.pfs = true; ui.pfsAuto = true; } reRoom(); break; }
    case 'planDir': { const i = $('#pdLen'), L = parseFloat(String(i && i.value || '').replace(',', '.')); if (!Number.isFinite(L)) { toast('Əvvəlcə uzunluğu yazın'); if (i) i.focus(); break; } planPlaceLen(L, +t.dataset.v); setTimeout(() => { const j = $('#pdLen'); if (j) j.focus(); }, 30); break; }
    case 'planFS': ui.pfs = !ui.pfs; ui.pfsAuto = false; if (ui.pdraw) ui.pdraw.mH = 0; reRoom(); { const w = $('#planWrap'); if (w && !ui.pfs) w.scrollIntoView({ block: 'nearest' }); } break;
    case 'planNudge': { const D = ui.pdraw; if (!D || D.pts.length < 2) break; const P2 = D.pts, a = P2[P2.length - 2], b = P2[P2.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) break;
      const nL = Math.max(100, Math.round(L + +t.dataset.v)); P2[P2.length - 1] = [Math.round(a[0] + (b[0] - a[0]) / L * nL), Math.round(a[1] + (b[1] - a[1]) / L * nL)]; reRoom(); break; }
    case 'planFit': planFitVB(); reRoom(); break;
    case 'planSnap': if (ui.pdraw) { ui.pdraw.snap = +t.dataset.v; reRoom(); } break;
    case 'planUndo': if (ui.pdraw) { ui.pdraw.pts.pop(); reRoom(); } break;
    case 'planDrawEnd': planSketchDone(false); break;
    case 'planDrawClose': planSketchDone(true); break;
    case 'planDrawX': ui.pdraw = null; if (ui.pfsAuto) { ui.pfs = false; ui.pfsAuto = false; } reRoom(); break;
    case 'planRect': p.plan.rect = !p.plan.rect; touchP(); reRoom(); break;
    case 'planWall': ui.pwall = +t.dataset.v; ui.pobj = null; reRoom(); break;
    case 'kombiTog': { const c = C(), s = SC(); if (s.kombi) s.kombi = null; else { c.sections.forEach(x => { x.kombi = null; }); s.kombi = Object.assign({ on: true }, E.KOMBI_DEF); s.mode = 'auto'; s.shelves = 0; s.drawers = 0; s.rod = false; s.items = []; } afterEdit('s.kombi', 'btn'); break; }
    case 'kShelfMv': { const ref = kombiRef(ui.part); if (ref) kombiShelfDo(ref, 'move', +t.dataset.v); break; }
    case 'kShelf': { const c = C(), s = SC(); if (!s || !s.kombi) break; const ref = { si: c.sections.indexOf(s), side: t.dataset.side, j: +t.dataset.j };
      if (t.dataset.op === 'del') kombiShelfDo(ref, 'del'); else kombiShelfDo(ref, 'move', +t.dataset.op); break; }
    case 'kombiPos': { const c = C(), s = SC(); if (!s.kombi) break; const R = E.kombiRange(c, S, c.sections.indexOf(s)); if (R) { s.kombi.y = R[t.dataset.v]; afterEdit('s.kombi', 'btn'); } break; }
    case 'kombiSet': { const s = SC(); if (!s.kombi) break;
      if (t.dataset.f === 'above' && t.dataset.v === 'drawers' && s.kombi.flue === 'top') { toast('Tüstü borusu yuxarı gedir — siyirmə borunun yolunu bağlayır. Siyirmə üçün «Tüstü borusu: divara» seçin; indi rəf qoyuldu (borunun yerində deşik)'); s.kombi.above = 'shelves'; }
      else { s.kombi[t.dataset.f] = t.dataset.v; if (t.dataset.f === 'flue' && t.dataset.v === 'top' && s.kombi.above === 'drawers') s.kombi.above = 'shelves'; }
      if (t.dataset.f === 'below') delete s.kombi.bys; if (t.dataset.f === 'above') delete s.kombi.ays;
      kombiFit(); afterEdit('s.kombi', 'btn'); break; }
    case 'shelfKind': shelfOpts().kind = t.dataset.v; ui.shelfOpen = true; reRoom(); break;
    case 'shelfRep': shelfOpts().replace = t.dataset.v === '1'; ui.shelfOpen = true; reRoom(); break;
    case 'shelfEq': shelfOpts().equal = t.dataset.v === '1'; ui.shelfOpen = true; reRoom(); break;
    case 'shelfFill': { const wi = Math.min(ui.pwall | 0, p.plan.walls.length - 1), r = E.planShelfFill(p, S, wi, shelfOpts());
      if (!r.added.length) { toast('Bu divara rəf sığmır'); break; }
      ui.shelfUndo = JSON.stringify(p.cabinets); p.cabinets = r.project.cabinets.map(c => E.normCabinet(c, S));
      ui.cab = Math.max(0, p.cabinets.findIndex(c => c.id === r.added[0])); ui.shelfOpen = true;
      touchP(); mark3D(); renderChips(); reRoom(); toast(r.added.length + ' rəf ' + E.PLAN_NAMES[wi] + ' divarına düzüldü'); break; }
    case 'shelfUndo': if (ui.shelfUndo) { p.cabinets = JSON.parse(ui.shelfUndo); ui.shelfUndo = null; ui.cab = Math.min(ui.cab, Math.max(0, p.cabinets.length - 1)); touchP(); mark3D(); renderChips(); reRoom(); toast('Geri qaytarıldı'); } break;
    case 'planWallAdd': { const pl = p.plan; if (pl.walls.length >= 16) break; pl.walls.push({ L: 2000, ang: 90, s: 'L' }); p.plan = E.normPlan(pl); ui.pwall = p.plan.walls.length - 1; touchP(); reRoom(); mark3D(); break; }
    case 'planWallDel': { const pl = p.plan, i = +t.dataset.v; if (pl.walls.length <= 3) break;
      pl.walls.splice(i, 1); pl.objs = pl.objs.filter(o => o.w !== i).map(o => (o.w > i ? Object.assign(o, { w: o.w - 1 }) : o));
      p.cabinets.forEach(c => { if (c.pw === i) c.pw = 0; else if (c.pw > i) c.pw--; });
      p.plan = E.normPlan(pl); ui.pwall = Math.min(ui.pwall | 0, p.plan.walls.length - 1); touchP(); reRoom(); mark3D(); break; }
    case 'planClose': { p.plan = E.normPlan(E.planClose(p.plan)); touchP(); reRoom(); mark3D(); toast('Son divar və künclər hesablandı'); break; }
    case 'planWallS': { const w = p.plan.walls[ui.pwall | 0]; if (w) { w.s = t.dataset.v === 'R' ? 'R' : 'L'; touchP(); reRoom(); mark3D(); } break; }
    case 'planAdd': { const ty = t.dataset.v, pl = p.plan, wi = Math.min(ui.pwall | 0, pl.walls.length - 1); const o = { id: 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t: ty, w: wi };
      pl.objs.push(o); p.plan = E.normPlan(pl); ui.pobj = o.id; touchP(); reRoom(); mark3D(); break; }
    case 'planObj': ui.pobj = t.dataset.v; { const o = p.plan.objs.find(x => x.id === ui.pobj); if (o && o.w >= 0) ui.pwall = o.w; } reRoom(); break;
    case 'planObjDel': { p.plan.objs = p.plan.objs.filter(o => o.id !== ui.pobj); ui.pobj = null; touchP(); reRoom(); mark3D(); break; }
    case 'planObjSet': { const o = p.plan.objs.find(x => x.id === ui.pobj); if (!o) break; const f = t.dataset.f, v = t.dataset.v; o[f] = f === 'w' ? +v : v; if (f === 'w' && +v >= 0) ui.pwall = +v; p.plan = E.normPlan(p.plan); touchP(); reRoom(); mark3D(); break; }
    case 'planUpY': { let n = 0; p.cabinets.forEach((c, i) => { if (c.elev > 0) { c.elev = p.plan.upY; p.cabinets[i] = E.normCabinet(c, S); n++; } }); touchP(); reRoom(); mark3D(); toast(n ? n + ' asma şkaf yerdən ' + fmt(p.plan.upY) + ' mm-ə qoyuldu' : 'Asma şkaf yoxdur'); break; }
    case 'cabPw': { const c = C(); c.pw = +t.dataset.v; if (c.pw >= 0) ui.pwall = c.pw; touchP(); reRoom(); mark3D(); break; }
    case 'cabRot': { const c = C(); c.prot = (+t.dataset.v + 360) % 360; touchP(); reRoom(); mark3D(); break; }
    case 'cabWall': { const c = C(); c.wall = t.dataset.v; touchP(); mark3D(); ui.openRoom = true; renderCabArea(); break; }
    case 'cabMove': {
      const d = +t.dataset.v, j = ui.cab + d; if (j < 0 || j >= p.cabinets.length) break;
      const a = p.cabinets[ui.cab]; p.cabinets[ui.cab] = p.cabinets[j]; p.cabinets[j] = a; ui.cab = j;
      touchP(); mark3D(); ui.openRoom = true; renderChips(); renderCabArea(); break;
    }
    case 'pdims': ui.pdims = ui.pdims === false; t.setAttribute('aria-checked', String(ui.pdims)); saveLocal(); drawFront(); break;
    case 'roomOpen': renderRoomSheet(); openSheet('#shRoom'); break;
    case 'roomQuick': { p.room.on = !p.room.on; touchP(); mark3D(); render3DTools(); break; }
    case 'doRender': doRender(); break;
    case 'galDl': { const it = V.gallery.items[+t.dataset.i]; saveFile(safeName('render ' + (p.customer.name || 'layihe') + ' ' + it.name) + '.jpg', await (await fetch(it.url)).blob()); break; }
    case 'galDlAi': { const it = V.gallery.items[+t.dataset.i]; saveFile(safeName('AI render ' + (p.customer.name || 'layihe') + ' ' + it.name) + '.jpg', await (await fetch(it.ai)).blob()); break; }
    case 'galAll': { for (const it of V.gallery.items) { await saveFile(safeName('render ' + (p.customer.name || 'layihe') + ' ' + it.name) + '.jpg', await (await fetch(it.url)).blob()); if (it.ai && it.ai !== 'busy') await saveFile(safeName('AI render ' + (p.customer.name || 'layihe') + ' ' + it.name) + '.jpg', await (await fetch(it.ai)).blob()); } break; }
    case 'galAi': aiRender(+t.dataset.i); break;
    case 'aiSrc': { const a = aiCfg(); a.src = t.dataset.v === 'erp' ? 'erp' : 'device'; LS.set(AIK, a); if (a.src === 'erp') aiInfoLoad(true); renderGallery(); const d = $('#galBody details:not(.aiprm)'); if (d) d.open = true; break; }
    case 'aiCl': { const a = aiCfg(); a.claude = t.dataset.v === '1'; LS.set(AIK, a); renderGallery(); const d = $('#galBody details:not(.aiprm)'); if (d) d.open = true; break; }
    case 'aiProv': { const a = aiCfg(); a.prov = t.dataset.v; LS.set(AIK, a); renderGallery(); const d = $('#galBody details:not(.aiprm)'); if (d) d.open = true; break; }
    case 'galOpen': if (V.gallery) { renderGallery(); openSheet('#shGal'); } break;
    case 'roomView': { const v = t.dataset.v, a = p.room.views.slice(), i = a.indexOf(v); if (i >= 0) { if (a.length > 1) a.splice(i, 1); } else a.push(v); p.room.views = a; touchP(); renderRoomSheet(); break; }
    case 'sizeAuto': { const m = target('pm'); if (m) { delete m.fw; delete m.fh; } afterEdit('pm.fw', 'btn'); break; }
    case 'pane': ui.pane = t.dataset.v; saveLocal(); showPane(true); break;
    case 'ptab': { const box = t.closest('.tabbed'); if (!box) break; ui[box.dataset.tkey || 'ptab'] = t.dataset.v; $$('.ptabs [data-act=ptab]', box).forEach(b => b.setAttribute('aria-selected', String(b === t))); $$('.ptab', box).forEach(g => { g.hidden = g.dataset.ptab !== t.dataset.v; }); t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); break; }
    case 'errCopy': { const txt = JSON.stringify(LS.get(ERRK) || [], null, 1); try { await navigator.clipboard.writeText(txt); toast('Kopyalandı'); } catch (e) { toast('Kopyalamaq olmadı'); } break; }
    case 'viewRetry': renderAll(); break;
    case 'viewSafe': ui.pane = 'sec'; ui.pdims = false; ui.pick = 'part'; ui.part = null; closeSheets(); renderAll(); break;
    case 'errClear': LS.set(ERRK, []); renderSettings(); break;
    case 'itemFrom': {
      const c = C(), s = SC(); if (!c || !s) break;
      const i = +t.dataset.i, v = t.dataset.v, it = s.items[i]; if (!it || it.from === v) break;
      const b = E.build(c, S), sp = itemSpans(b, s.items), [y0, y1] = sp[i], zb = b.innerBot, zt = b.mainTop;
      let at;
      if (v === 'bottom') at = y0 - zb;
      else if (v === 'top') at = zt - y1;
      else if (v === 'below') at = i < s.items.length - 1 ? y0 - sp[i + 1][1] : y0 - zb;
      else at = i > 0 ? sp[i - 1][0] - y1 : zt - y1;
      it.from = v; it.at = Math.max(0, Math.round(at * 2) / 2);
      afterEdit('s.items.' + i + '.from', 'btn'); renderSecEd(); break;
    }
    case 'stdSet': stdPut(t.dataset.f, t.dataset.v); renderSettings(); break;
    case 'stdReset': { const kind = ui.stdKind || '*'; if (S.std) delete S.std[kind]; touchS(); renderSettings(); toast('Standartlar silindi'); break; }
    case 'stdFromCab': {
      const c = C(); if (!c) break; const kind = t.dataset.v === '*' ? '*' : c.kind;
      const src = { fit: c.fit, join: c.join, backMount: c.backMount, backFit: c.backFit, top: c.top, bottom: c.bottom, backType: c.backType, drawerType: c.drawerType, antMode: c.antMode, antJoint: c.antJoint, ltop: c.ltop, abot: c.abot, body: c.body, facade: c.facade, back: c.back,
        plinth: { type: c.plinth.type, h: c.plinth.h, front: c.plinth.front, sides: c.plinth.sides, setback: c.plinth.setback }, handle: c.handle };
      if (c.antresol > 0 || kind !== '*') src.antresol = c.antresol;
      S.std = S.std || {}; S.std[kind] = Object.assign({}, S.std[kind] || {}, E.pickStd(src));
      S = E.normSettings(S); touchS();
      toast(kind === '*' ? 'Yadda saxlandı — bütün yeni şkaflar belə yaradılacaq' : 'Yadda saxlandı — yeni «' + (E.PRESETS[kind] || {}).label + '» belə yaradılacaq');
      break;
    }
    case 'pEdge': case 'pEdgeAll': {
      const info = partInfo(); if (!info) break;
      const mm = target('pm'), cur = (Array.isArray(mm.edges) ? mm.edges : info.p.edges).slice();
      if (a === 'pEdge') cur[+t.dataset.i] = +t.dataset.v; else cur.fill(+t.dataset.v);
      mm.edges = cur; afterEdit('pm.edges', 'btn'); break;
    }
    case 'pEdgeReset': { const mm = target('pm'); if (mm) delete mm.edges; afterEdit('pm.edges', 'btn'); break; }
    case 'fitT': setFit(t.dataset.v); break;
    case 'fitSet': setFit(t.dataset.f, t.dataset.v); break;
    case 'fitAll': setFit('*', t.dataset.v); break;
    case 'fpOpen': case 'fpAdd': case 'fpDup': case 'fpDel': case 'fpShape': case 'fpSet': case 'fpRot': case 'fpCnc': case 'fpDoor': fpCmd(a, t); break;
    case 'legStyle': { const c = C(); c.plinth.leg = Object.assign({}, c.plinth.leg || {}, { style: t.dataset.v, fin: (E.LEG_BY[t.dataset.v] || {}).fin, d: 0 }); const L0 = E.LEG_BY[t.dataset.v]; if (L0 && (c.plinth.h < L0.h[0] || c.plinth.h > L0.h[1])) c.plinth.h = Math.max(L0.h[0], Math.min(L0.h[1], c.plinth.h)); afterEdit('c.plinth.leg', 'btn'); break; }
    case 'loftCbAdd': { const c = C(); if (c && c.gen) { ui.cbPick = { cab: c.id, A: null }; renderCabArea(); if (!window.matchMedia('(min-width: 1000px)').matches) setTab('3d'); placeViewer(); pickBar(); mark3D(); } break; }
    case 'loftFr': { const c = C(); if (c && c.gen) { const f = E.loftFrame(c.gen), k = t.dataset.v; if (k === 'none') c.gen.fr = { f: false, b: false, m: false, s: false }; else { f[k] = !f[k]; c.gen.fr = f; } delete c.gen.fmode; regenFree(); } break; }
    case 'matImgDel': { const m = S.materials[+t.dataset.i]; if (m) { delete m.img; touchS(); renderSettings(); matCache.clear(); mark3D(); } break; }
    case 'loftCbCancel': ui.cbPick = null; pickBar(); mark3D(); renderCabArea(); break;
    case 'loftCbList': { const c = C(); if (c && c.gen) { c.gen.cb = (c.gen.cb || []).concat([{ f: 'left', a: 0, b: Math.min(2, c.gen.n || 2), p: 'half', ua: 0, ub: 1 }]); regenFree(); } break; }
    case 'loftCbDel': { const c = C(); if (c && c.gen) { c.gen.cb.splice(+t.dataset.v, 1); regenFree(); } break; }
    case 'loftCbFlip': { const c = C(); if (c && c.gen) { const q = c.gen.cb[+t.dataset.v]; if (q.u1 !== undefined) { const u = q.u1; q.u1 = q.u2; q.u2 = u; } else { q.ua = 1 - q.ua; q.ub = 1 - q.ub; } regenFree(); } break; }
    case 'loftDecor': { const c = C(); if (c) { if (E.ensureDecor(S, t.dataset.v)) touchS(); c.facade = t.dataset.v; const pj = P(); pj.cabinets[ui.cab] = E.normCabinet(c, S); touchP(); mark3D(); renderCabArea(); renderTop(); } break; }
    case 'loftGapMode': { const c = C(); if (c && c.gen) { const g = c.gen;
        if (t.dataset.v === 'custom') { const pr = E.METAL_BY[g.prof] || {}, fb = (E.METAL_BY[g.fprof] || pr).b || 25, st = g.tk && g.tk !== 'none' ? 36 : 18, L = E.loftLevels(Object.assign({}, g, t.dataset.reset ? { gmode: 'eq' } : {}), st, fb);
          g.gmode = 'custom'; g.gaps = L.gaps.slice(0, -1).map(x => Math.round(x)); if (g.v === 'cabinet') g.ch = g.gaps[0] || 0; }
        else g.gmode = 'eq'; regenFree(); } break; }
    case 'genDmat': { const c = C(); if (c && c.gen) { const id = t.dataset.v; if (id && E.ensureDecor(S, id)) touchS(); c.gen.dmat = id; regenFree(); } break; }
    case 'vwPick': { const no = +t.dataset.v; if (VIEW_Q && no >= 0 && no !== VW.no && !VW.busy) viewLoad(no); break; }
    case 'liveOpen': case 'liveClose': case 'liveSetup': case 'liveSetupX': case 'liveSave': case 'liveStart': case 'liveEnd': case 'liveMute': case 'liveCopy': case 'liveWa': case 'liveShare': case 'liveHPlay': case 'lgJoin': case 'lgJoinMute': case 'lgMic': case 'lgFollow': case 'lgPlay': liveAct(a); break;
    case 'deskBody': { const c = C(); if (c) { if (E.ensureDecor(S, t.dataset.v)) touchS(); c.body = t.dataset.v; const pj = P(); pj.cabinets[ui.cab] = E.normCabinet(c, S); touchP(); mark3D(); renderCabArea(); renderTop(); } break; }
    case 'genV': { const c = C(); if (c && c.gen) { const G = E.GEN[c.gen.t], was = c.gen.v; c.gen.v = t.dataset.v; if (c.gen.t === 'tv' && (was === 'media' || was === 'sym') && c.gen.v !== 'media' && c.gen.v !== 'sym') Object.assign(c.gen, G.def); Object.assign(c.gen, E.clone((G.vdef || {})[t.dataset.v] || {}));
      if (c.gen.t === 'van' || c.gen.t === 'tru' || c.gen.t === 'lau' || c.gen.t === 'bed' || c.gen.t === 'wic' || c.gen.t === 'shop') { const T = c.gen.t === 'bed' ? E.BED_TPL[c.gen.v] || E.BED_TPL.classic : c.gen.t === 'shop' ? E.SHOP_TPL[c.gen.v] || E.SHOP_TPL.clothes : c.gen.t === 'wic' ? E.WIC_TPL[c.gen.v] || E.WIC_TPL.uClassic : c.gen.t === 'lau' ? E.LAU_TPL[c.gen.v] || E.LAU_TPL.sideL : c.gen.t === 'tru' ? E.TRU_TPL[c.gen.v] || E.TRU_TPL.classic : E.VAN_TPL[c.gen.v] || E.VAN_TPL.float; ['facade', 'body'].forEach((k, i) => { if (E.ensureDecor(S, T[i])) touchS(); c[k] = T[i]; }); c.handle = E.clone(T[2]); }
      if (c.gen.t === 'hall') { const T = E.HALL_TPL[c.gen.v] || {}; ['facade', 'body'].forEach(k => { if (T[k]) { E.ensureDecor(S, T[k]); c[k] = T[k]; } }); if (T.handle) c.handle = E.clone(T.handle); delete c.gen.cw; }
      if (c.gen.v === 'media' || c.gen.t === 'hall') { let ch = false; [c.gen.wmat, c.gen.vmat, c.gen.bmat, c.gen.smat].forEach(id => { if (id && E.ensureDecor(S, id)) ch = true; }); if (ch) touchS(); } regenFree(); } break; }
    case 'hallFab': { const c = C(); if (c && c.gen && (t.dataset.f === 'ft' || t.dataset.f === 'fc')) { c.gen[t.dataset.f] = t.dataset.v; regenFree(); } break; }
    case 'wicAdd': case 'wicDel': case 'wicMv': { const c = C(), wk = t.dataset.w; if (!c || !c.gen || (c.gen.t !== 'wic' && c.gen.t !== 'shop') || !['bk', 'lf', 'rt'].includes(wk)) break;
      const sh = c.gen.t === 'shop', n = sh ? E.shopNorm(c.gen, S, c.gen.v) : E.wicNorm(c.gen, S, c.gen.v), L = E.clone(n[wk]), i = +t.dataset.i;
      if (a === 'wicAdd') { if (L.length >= (sh ? 12 : 10)) break; L.push({ k: sh ? 'sh' : 'shelf', w: 0 }); }
      else if (a === 'wicDel') { if (L.length < 2) break; L.splice(i, 1); }
      else { const j = i + +t.dataset.v; if (j < 0 || j >= L.length) break; [L[i], L[j]] = [L[j], L[i]]; }
      c.gen[wk] = L; regenFree(); break; }
    case 'hallAdd': { const c = C(); if (c && c.gen && c.gen.cols && c.gen.cols.length < 8) { c.gen.cols.push(Object.assign({ k: t.dataset.v }, E.HALL_COL[t.dataset.v])); regenFree(); } break; }
    case 'hallDel': { const c = C(); if (c && c.gen && c.gen.cols && c.gen.cols.length > 1) { const i = +t.dataset.i; c.gen.cols.splice(i, 1); c.gen.dr = hallDrMap(c.gen.dr, k => k === i ? -1 : k > i ? k - 1 : k); regenFree(); } break; }
    case 'hallMv': { const c = C(), i = +t.dataset.i, j = i + +t.dataset.v; if (c && c.gen && c.gen.cols && j >= 0 && j < c.gen.cols.length) { const a = c.gen.cols; [a[i], a[j]] = [a[j], a[i]]; c.gen.dr = hallDrMap(c.gen.dr, k => k === i ? j : k === j ? i : k); regenFree(); } break; }
    case 'tvmMat': { const c = C(); if (c && c.gen && ['wmat', 'vmat', 'bmat', 'smat'].includes(t.dataset.k)) { if (E.ensureDecor(S, t.dataset.v)) touchS(); c.gen[t.dataset.k] = t.dataset.v; regenFree(); } break; }
    case 'obstAdd': { const c = C(), ty = t.dataset.v; c.obst = (c.obst || []).concat([ty === 'beam' ? { id: E.uid(), type: 'beam', x: 0, w: c.W, d: 250, y: Math.max(0, c.H - 250) } : { id: E.uid(), type: ty, x: Math.round(c.W / 2), w: ty === 'pipe' ? 50 : 400, d: ty === 'pipe' ? 40 : 300 }]); afterEdit('c.obst', 'btn'); break; }
    case 'obstDel': { const c = C(); c.obst.splice(+t.dataset.i, 1); afterEdit('c.obst', 'btn'); break; }
    case 'secSplit': { const c = C(), b = E.build(c, S), sc = b.secs[ui.sec]; if (sc) splitSection(ui.sec, sc.x0 + sc.w / 2); break; }
    case 'upGrip': { const c = C(), v = t.dataset.v; if (!c) break; delete c.fdrop; delete c.golaU; if (v === 'drop') c.fdrop = 20; else if (v === 'gola') c.golaU = 30; afterEdit('c.fdrop', 'btn'); renderCabArea(); break; }
    case 'kstd': { const c = C(), f = t.dataset.f; c[f] = +t.dataset.v; afterEdit('c.' + f, 'btn'); renderCabArea(); break; }
    case 'cncMdf': { if (E.ensureDecor(S, 'mdf-membran')) touchS(); const mdf = E.matById(S, 'mdf-membran'); if (mdf) { target('pm').matId = mdf.id; afterEdit('pm.matId', 'btn'); } break; }
    case 'hingeReset': { const m = target('pm'); delete m.hingePos; delete m.hingeN; afterEdit('pm.hingePos', 'btn'); break; }
    case 'doorRowDel': {   // bölmədə əsas və ya antresol qapısını ayrıca silir — o biri yerində qalır
      const info = partInfo(); if (!info) break;
      const c = C(), sid = ui.part.split(':')[1], si = c.sections.findIndex(x => x.id === sid), s0 = c.sections[si]; if (!s0) break;
      const kAuto = (info.b.secs[si] || {}).w <= 600 ? 1 : 2, kMain = s0.doors >= 0 ? s0.doors : kAuto;
      if (info.p.name === 'Antresol qapısı') s0.adoors = 0;
      else { if (!(s0.adoors >= 0)) s0.adoors = kMain; s0.doors = 0; }
      delete s0.dz; ui.sec = si; closeSheets(); afterEdit('s.adoors', 'btn');
      toast(info.p.name === 'Antresol qapısı' ? 'Antresol qapısı silindi — bölmədə «Antresol qapısı» seçimindən geri qaytarın' : 'Əsas qapı silindi — bölmədə «Əsas qapı» seçimindən geri qaytarın');
      break;
    }
    case 'doorApplyAll': {
      const info = partInfo(); if (!info) break;
      const c = C(), src = (c.mods || {})[ui.part] || {};
      const keys = info.p.kupe ? info.b.kupe.map(k => k.key) : info.b.doorsInfo.map(d => d.key);
      c.mods = c.mods || {};
      keys.forEach(k => { if (k === ui.part) return; const m = c.mods[k] || (c.mods[k] = {}); ['style', 'matId', 'grain', 'glass', 'frame', 'fill', 'cnc', 'fill2', 'ins', 'glass2', 'mt', 'mt2', 'matId2', 'gz', 'gzs', 'gzm', 'gzt', 'gzf', 'gzg', 'gzn'].forEach(f => { if (src[f] !== undefined) m[f] = src[f]; else delete m[f]; }); });
      afterEdit('pm.all', 'btn'); toast(keys.length + ' qapıya tətbiq edildi');
      break;
    }
    case 'delItem': SC().items.splice(+t.dataset.i, 1); afterEdit('s.items', 'btn'); break;
    case 'secFix': { const b = E.build(C(), S); SC().w = b.secs[ui.sec].w; afterEdit('s.w', 'btn'); break; }
    case 'inc': case 'dec': {
      const st = t.closest('.step'), k = st.dataset.k, step = +st.dataset.step, min = +st.dataset.min, max = +st.dataset.max;
      if (k === 'secs') { setSecCount(C().sections.length + (a === 'inc' ? 1 : -1)); break; }
      let cur = +getPath(k) || (k === 'c.qty' ? 1 : 0);
      if (k === 'pm.hingeN') { const inf = partInfo(); if (inf && inf.p.hinges) cur = inf.p.hinges.n; const mm = target('pm'); delete mm.hingePos; }
      const v = Math.min(max, Math.max(min, cur + (a === 'inc' ? step : -step)));
      if (v === cur) break;
      setPath(k, v);
      const inp = st.querySelector('input'); if (inp) inp.value = fin(v);
      afterEdit(k, k.startsWith('s.') ? 'btn' : 'step');
      break;
    }
    case 'byCab': ui.cutView = t.dataset.v === '1' ? 'cab' : 'all'; saveLocal(); renderKesim(); break;
    case 'cutView': ui.cutView = ['mod', 'cab', 'all'].includes(t.dataset.v) ? t.dataset.v : 'mod'; saveLocal(); renderKesim(); break;
    case 'xRepack': {
      if (mapLay && mapLay.some(L => L.manual) && !confirm('Əl ilə edilən düzəlişlər silinsin və avtomatik yerləşdirilsin?')) break;
      reNest(true); renderXerite(); toast('Avtomatik yerləşdirildi');
      break;
    }
    case 'copyCut': copyText(cutText()); break;
    case 'copyQuote': copyText(quoteText()); break;
    case 'dxf': { saveFile((t.dataset.v === 'sheets' ? 'CNC list ' : 'CNC detallar ') + fileBase() + '.dxf', E.dxfExport(P(), S, t.dataset.v)); toast('DXF hazırdır — laylar: CUT, DRILL, HINGE, HANDLE, GROOVE, CNC'); break; }
    case 'csv': saveFile('Kesim ' + fileBase() + '.csv', csvText()); break;
    case 'pdfShop': makePdf('shop', t); break;
    case 'pdfAsm': makePdf('asm', t); break;
    case 'xWa': mapPdfOut(true, t); break;
    case 'xPdf': mapPdfOut(false, t); break;
    case 'pdfCustomer': makePdf('customer', t); break;
    case 'newProject': newProject(); break;
    case 'openProject': ui.cur = t.dataset.id; ui.cab = 0; ui.sec = 0; ensureCur(); closeSheets(); V.fitKey = ''; setTab('olcu'); renderTop(); mark3D(); break;
    case 'pfilter': ui.filter = t.dataset.v; renderProjects(); break;
    case 'projMenu': {
      const pr = projects.get(t.dataset.id);
      if (!pr) break;
      const v = await dialog(`<p><b>${esc(pr.customer.name || 'Adsız layihə')}</b></p>`, [{ label: 'Ləğv et', v: 0 }, { label: '📤 Müştəriyə göndər', v: 3 }, { label: 'Kopyala', v: 1 }, { label: 'Sil', v: 2, cls: 'danger' }]);
      if (v === 3) { ui.cur = pr.id; ui.cab = 0; ui.sec = 0; ensureCur(); closeSheets(); V.fitKey = ''; setTab('olcu'); renderTop(); mark3D(); setTimeout(shareOpen, 120); }
      else if (v === 1) {
        const n = E.normProject(E.clone(pr), S);
        n.id = E.uid(); n.created = Date.now(); n.status = 'measure'; n.sample = false; n.customer.name = (pr.customer.name || 'Layihə') + ' (kopya)';
        n.cabinets = n.cabinets.map(cloneCab); n.price.paid = 0;
        projects.set(n.id, n); touchP(n); renderProjects(); toast('Layihə kopyalandı');
      } else if (v === 2) {
        const ok = await dialog(`<p>«${esc(pr.customer.name || 'Adsız layihə')}» silinsin? Bu əməliyyatı geri qaytarmaq olmur.</p>`, [{ label: 'Ləğv et', v: false }, { label: 'Sil', v: true, cls: 'pri' }]);
        if (!ok) break;
        const tomb = E.normProject({ id: pr.id, deleted: true, updated: Date.now() }, S);
        projects.set(pr.id, tomb); Cloud.dirty.add(pr.id); REV++; saveLocal(); scheduleFlush();
        ensureCur(); renderProjects(); renderAll();
      }
      break;
    }
    case 'undo': histGo(-1); break;
    case 'redo': histGo(1); break;
    case 'decOpen': decOpenModal(t); break;
    case 'matSet': { const c = C(), f = (t.dataset.k || '').replace(/^c\./, ''); if (!c || (f !== 'body' && f !== 'facade')) break; if (E.ensureDecor(S, t.dataset.v)) touchS(); c[f] = t.dataset.v; const pj = P(); pj.cabinets[ui.cab] = E.normCabinet(c, S); touchP(); mark3D(); renderCabArea(); renderTop(); break; }
    case 'dcolGrp': DCG.g = t.dataset.v || 'all'; safeAll([renderCabArea]); if ($('#doorsBody') && $('#doorsBody').offsetParent) renderDoors(); break;
    case 'kitDec': { const v = t.dataset.v || '', k = t.dataset.k || ''; if (!/^o\.col\.(fac|facU|facT|body)$/.test(k) || !v) break; if (E.ensureDecor(S, v)) touchS(); kitSet(k, v); break; }
    case 'dcolDeco': DCG.deco = !DCG.deco; safeAll([renderCabArea]); if ($('#doorsBody') && $('#doorsBody').offsetParent) renderDoors(); break;
    case 'dcolSet': { const v = t.dataset.v || ''; if (!v) break; doorColSet(t.dataset.k || DCG.g, v); break; }
    case 'allMat': { const k = t.dataset.k, v = t.dataset.v || ''; if (!/^(body|facade)$/.test(k) || !v) break; if (E.ensureDecor(S, v)) touchS(); allSet(k, v); break; }
    case 'kSet': { const k = t.dataset.k, v = t.dataset.v || ''; if (!/^(fp\.mat|pm\.matId2?)$/.test(k)) break; if (v && !['body', 'facade', 'back'].includes(v) && E.ensureDecor(S, v)) touchS();
      if (k === 'pm.matId' || k === 'pm.matId2') { const m0 = target('pm'), f = k.slice(3); if (!m0) break; if (v) m0[f] = v; else delete m0[f]; } else setPath(k, v || 'body');
      afterEdit(k, 'btn'); break; }
    case 'decMine': DP.tab = 'mine'; break;
    case 'decClose': decClose(); break;
    case 'cutEd': cutEdOpen(t.dataset.v); break;
    case 'cutEdClose': cutEdClose(); break;
    case 'cutEdSave': cutEdSave(); break;
    case 'cutEdReset': { const m = $('#cutEd'); if (m) { cutEdApply(m.dataset.key, null); toast('Layihədəki ölçüyə qaytarıldı'); } break; }
    case 'decGrp': DP.grp = t.dataset.v; break;
    case 'decCat': { S.decCat = t.dataset.v; touchS(); const keep = sel => { const e = $(sel); return e ? [e, e.scrollTop] : null; }, ks = [keep('#setBody'), keep('#shKit .sh-b'), keep('#shSettings .sbody')]; const sc = window.scrollY;
      if (!$('#shSettings').hidden) renderSettings(); else if (!$('#shKit').hidden) renderKit(); else renderAll(); ks.forEach(k => { if (k) k[0].scrollTop = k[1]; }); window.scrollTo(0, sc); break; }
    case 'catAdd': { const id = t.dataset.v, d = E.decorById(id); if (!d) break; if (E.ensureDecor(S, id)) { touchS(); toast(d.name + ' materiallara əlavə edildi'); } else toast(d.name + ' artıq materiallardadır'); renderSettings(); break; }
    case 'addMat': S.materials.push({ id: 'm' + E.uid(), name: 'Yeni material', t: 18, L: 2800, W: 2070, price: 0, m2: 0, color: '#d9cbb3', grain: false }); touchS(); renderSettings(); break;
    case 'delMat': {
      const i = +t.dataset.i, m = S.materials[i];
      if (!m || S.materials.length < 2) break;
      const ok = await dialog(`<p>«${esc(m.name)}» silinsin? Bu materialdan istifadə edən şkaflar standart materiala keçəcək.</p>`, [{ label: 'Ləğv et', v: false }, { label: 'Sil', v: true, cls: 'pri' }]);
      if (!ok) break;
      S.materials.splice(i, 1); S = E.normSettings(S); touchS(); renderSettings();
      break;
    }
    case 'exportJson': saveFile('Skaf Cizim yedek ' + dateAz(today()) + '.json', JSON.stringify({ app: 'skafcizim', v: 1, exported: Date.now(), settings: S, projects: live() }, null, 1)); break;
    case 'importJson': $('#fileIn').click(); break;
    case 'newSample': { const sp = E.sampleProject(S); sp.sample = false; sp.customer.name = 'Nümunə: ' + sp.customer.name; projects.set(sp.id, sp); ui.cur = sp.id; ui.cab = 0; ui.sec = 1; touchP(sp); closeSheets(); setTab('olcu'); break; }
    case 'dlg': closeDialog(JSON.parse($('#dlg').dataset.vals || '[]')[+t.dataset.i]); break;
    case 'view-front': if (LIVE_Q && !VIEW_Q) { LV.follow = false; liveBar(); } if (V.ok) fitCam('front'); break;
    case 'view-iso': if (LIVE_Q && !VIEW_Q) { LV.follow = false; liveBar(); } if (V.ok) fitCam('iso'); break;
    case 'warnPop': warnPop(+t.dataset.w); break;
    case 'warnClose': { const wp = $('#warnPop'); if (wp) wp.remove(); break; }
    case 'warnFix': warnFix(+t.dataset.w, +t.dataset.j, +t.dataset.f); break;
    case 'warnGo': warnGo(+t.dataset.w, +t.dataset.j); break;
    case 'warn3d': ui.warn3d = ui.warn3d === false; saveLocal(); if (ui.warn3d === false) toast('Xəbərdarlıq işarələri gizlədildi'); mark3D(); render3DTools(); break;
    case 'measure': measToggle(); break;
    case 'measOff': measToggle(false); break;
    case 'measFree': ui.measFree = !ui.measFree; V.measH = null; measBar(); measDraw(); toast(ui.measFree ? 'Sərbəst nöqtə: toxunduğunuz yer olduğu kimi götürülür' : 'Künc rejimi: nöqtə künc və kənarlara yapışır'); break;
    case 'measUndo': if (V.measA) V.measA = null; else if (V.meas && V.meas.length) V.meas = V.meas.slice(0, -1); V.measLast = null; measBar(); measDraw(); break;
    case 'measClear': V.meas = []; V.measA = null; V.measLast = null; measBar(); measDraw(); break;
    case 'pan3d': ui.pan3d = !ui.pan3d; applyNav3D(); toast(ui.pan3d ? 'Sürüşdürmə: bir barmaqla mebeli istədiyiniz tərəfə çəkin. Fırlatmaq üçün düyməni yenidən basın' : 'Fırlatma rejimi'); break;
    case 'nav3d': { if (!V.ok) break; const v = t.dataset.v, el = V.r.domElement; if (v === 'in') zoomAt3D(0.8); else if (v === 'out') zoomAt3D(1.25); else pan3D((v === 'L' ? -1 : 1) * el.clientWidth * 0.15, 0); break; }
    case 'toggle-dims': ui.dims = !ui.dims; saveLocal(); render3DTools(); if (V.ok) rebuild3D(true); break;
  }
}

function bind() {
  const hlFrom = e => { const m = e.target.closest && e.target.closest('#secEd .mitem'); if (m && (!ui.hl || ui.hl.item !== m.dataset.item)) setHl(m.dataset.item); };
  document.addEventListener('focusin', hlFrom);
  document.addEventListener('pointerdown', hlFrom);
  document.addEventListener('pointerdown', e => {
    const r = e.target.closest && e.target.closest('#front:not(.sk) .pt.drag');
    if (r && (e.button === 0 || e.pointerType !== 'mouse')) dragStart(e, r.getAttribute('data-part'));
  });
  // çertyojda iki dəfə toxunmaq — bölməni həmin yerdən böl (birinci toxunuşun yeri götürülür)
  let tapA = null;
  document.addEventListener('pointerdown', e => {
    const now = Date.now();
    if (tapA && now - tapA.t < 420 && Math.hypot(e.clientX - tapA.x, e.clientY - tapA.y) < 30) {
      const a = tapA; tapA = null; e.preventDefault();
      setTimeout(() => { if (ui.part) closeSheets(); splitSection(a.si, a.xmm); }, 0);
      return;
    }
    tapA = null;
    if (!(e.target.closest && e.target.closest('#front:not(.sk)')) || (e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('.exth')) return;
    const c = C(); if (!c || E.isFreeKind(c.kind) || E.isCornerKind(c.kind)) return;
    const svg = $('#front svg'); if (!svg) return; const rc = svg.getBoundingClientRect();
    const xmm = (e.clientX - rc.left - frontOX) / frontK + frontX0, b = E.build(c, S);
    const si = b.secs.findIndex(sc => xmm >= sc.x0 && xmm <= sc.x1); if (si < 0) return;
    tapA = { t: now, x: e.clientX, y: e.clientY, xmm, si };
  }, true);
  skBind(); extBind(); chipDragBind(); kitModBind();
  document.addEventListener('change', e => { const q = e.target && e.target.dataset && e.target.dataset.hesq; if (q !== undefined) hesSetQ(+q, e.target.value); });
  document.addEventListener('input', e => { const k = e.target && e.target.dataset && e.target.dataset.deal; if (!k) return; dealInput(k, e.target.value); });
  document.addEventListener('pointermove', e => { if (fDrag) (fDrag.side ? sideDragMove(e) : fDrag.fpMove ? fpDragMove(e) : dragMove(e)); }, { passive: false });
  document.addEventListener('pointerup', dragEnd);
  document.addEventListener('pointercancel', dragEnd);
  document.addEventListener('click', e => {
    if (Date.now() - frontDragged < 350 && e.target.closest && e.target.closest('#front')) return;
    if (e.target.closest && (e.target.closest('#front.sk') || e.target.closest('#front .exth'))) return;   // eskiz / + tutacağı: öz işi var
    if (Date.now() - planDragged < 400 && e.target.closest && e.target.closest('#planSvg')) return;
    const ptEl = e.target.closest && e.target.closest('#front [data-part]');
    if (ptEl) { openPart(ptEl.getAttribute('data-part')); return; }
    const sec = e.target.closest && e.target.closest('#front [data-sec]');
    if (sec) { ui.sec = +sec.getAttribute('data-sec'); if (ui.pane !== 'sec') { ui.pane = 'sec'; showPane(); } drawFront(); renderSecEd(); saveLocal(); return; }
    const t = e.target.closest('[data-act],[data-set],[data-toggle],[data-tab],[data-door],[data-scope]');
    if (!t || t.disabled) return;
    if (t.dataset.tab && TABS.includes(t.dataset.tab)) { setTab(t.dataset.tab); return; }
    if (t.dataset.door) { ui.door = t.dataset.door; render3DTools(); applyMode(false); saveLocal(); return; }
    if (t.dataset.scope) { ui.scope = t.dataset.scope; render3DTools(); V.fitKey = ''; if (V.ok) rebuild3D(true); saveLocal(); return; }
    if (t.dataset.set) {
      const k = t.dataset.set; let v = t.dataset.v;
      if (t.dataset.vt === 'int') v = parseInt(v, 10); else if (t.dataset.vt === 'num') v = parseFloat(v);
      setPath(k, v);
      $$(`[data-set="${k}"]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(t.dataset.v))));
      afterEdit(k, 'btn');
      return;
    }
    if (t.dataset.toggle) {
      const k = t.dataset.toggle, v = !getPath(k);
      setPath(k, v); t.setAttribute('aria-checked', String(v));
      afterEdit(k, 'btn');
      return;
    }
    { const inDM = !!t.closest('#decModal'), pick = t.classList.contains('decor') || t.classList.contains('dpsw'), a0 = t.dataset.act;
      if (pick && (inDM || t.classList.contains('dpsw'))) decRemember(t.dataset.v);
      const r = act(a0, t);
      if (inDM && a0 === 'decCat') DP.tab = '';
      if (inDM) { if (a0 === 'decCat' || a0 === 'decGrp' || a0 === 'decMine') Promise.resolve(r).then(decModalRender); else if (pick) decClose(); } }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'pSearch') { ui.q = t.value; renderPList(); return; }
    if (t.id === 'decQ') { DP.q = t.value; decModalRender(); return; }
    if (t.id === 'aiTxt') { ui.aiTxt = t.value; return; }
    if (t.id === 'erpQ') { if (ui.erp) ui.erp.q = t.value; return; }
    const k = t.dataset && t.dataset.k;
    if (!k || k === 'secs' || k.startsWith('ph.') || k.startsWith('hp.')) return;
    const v = parseVal(t, false);
    if (v === undefined || getPath(k) === v) return;
    setPath(k, v);
    afterEdit(k, 'input');
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'fileIn') { importFile(t.files && t.files[0]); t.value = ''; return; }
    if (t.dataset && t.dataset.erp) { const c = erpCfg(); c[t.dataset.erp] = t.dataset.erp === 'url' ? erpBase(t.value) : t.value.trim(); LS.set(ERPK, c); if (c.url && c.key && !LIVE_Q && !(window.claude && typeof window.claude.use === 'function')) { clearTimeout(ERPC.ti); ERPC.ti = setTimeout(initErpCloud, 600); } return; }
    if (t.id === 'std-kind') { ui.stdKind = t.value; renderSettings(); return; }
    if (t.dataset && t.dataset.std) {
      const f = t.dataset.std, raw = String(t.value).trim();
      let v = raw;
      if (/^(W|H|D|antresol|plinth\.h)$/.test(f)) { v = raw === '' ? '' : parseFloat(raw.replace(',', '.')); if (raw !== '' && !(v >= 0)) v = ''; }
      stdPut(f, v); renderSettings(); return;
    }
    if (t.dataset && t.dataset.matimg !== undefined) { loadDecorImg(+t.dataset.matimg, t.files && t.files[0]); t.value = ''; return; }
    if (t.dataset && t.dataset.ai) { const a = aiCfg(); a[t.dataset.ai] = t.dataset.ai === 'strength' ? (parseFloat(String(t.value).replace(',', '.')) || 0.7) : t.value.trim(); LS.set(AIK, a); return; }
    const k = t.dataset && t.dataset.k;
    if (!k) return;
    if (k === 'secs') { const n = parseInt(t.value, 10); if (Number.isFinite(n)) setSecCount(n); else t.value = C().sections.length; return; }
    if (k === 'ph.y') { const v = parseVal(t, true); if (v !== undefined) setShelfHeight(v); return; }
    if (k.startsWith('hp.')) { const v = parseVal(t, true), info = partInfo(); if (v === undefined || !info || !info.p.hinges) return; const m = target('pm'); m.hingeN = info.p.hinges.n; m.hingePos = info.p.hinges.pos.slice(); m.hingePos[+k.slice(3)] = v; afterEdit('pm.hingePos', 'btn'); return; }
    const v = parseVal(t, true);
    if (v === undefined) return;
    if ((t.dataset.type || 'text') === 'num') t.value = fin(v);
    if (k.startsWith('p.plan')) { if (getPath(k) !== v) { setPath(k, v); planMirror(k, v); P().plan = E.normPlan(P().plan); touchP(); } reRoom(); mark3D(); return; }
    if (k.startsWith('p.layout')) { if (getPath(k) !== v) { setPath(k, v); touchP(); } const rb = $('#roomBox'); if (rb) { const o = rb.open; rb.outerHTML = roomBoxHTML(); $('#roomBox').open = o; drawRoom(); } mark3D(); return; }
    if (/^s\.items\.\d+\.acc$/.test(k) && E.ACC[v]) { const it = getPath(k.replace(/\.acc$/, '')); if (it && t.dataset.prev !== v) { t.dataset.prev = v; it.acc = v; it.h = E.ACC[v].h; it.count = 1; afterEdit(k, 'change'); renderSecEd(); } return; }
    if (getPath(k) !== v) { setPath(k, v); afterEdit(k, 'change'); }
    else if (/^s\.items\.\d+\.(at|h|count)$/.test(k) || k === 'pi.at' || k === 'c.antresol' || k.startsWith('c.gen.') || k.startsWith('fp.')) afterEdit(k, 'change');
    if (k === 'c.name') renderChips();
    if (/^c\.(trim|wall|plinth)\./.test(k) && ui.tab === 'olcu') renderCons();
    if (/^m\.\d+\.(name|t)$/.test(k) && ui.tab === 'olcu') renderCons();
  });
  document.addEventListener('toggle', e => {
    const id = e.target && e.target.id;
    if (id === 'consBox') ui.openCons = e.target.open;
    else if (id === 'nicheBox') ui.openNiche = e.target.open;
    else if (id === 'roomBox') { ui.openRoom = e.target.open; if (ui.openRoom) drawRoom(); }
    else return;
    saveLocal();
  }, true);
  document.addEventListener('keydown', e => {
    if (ui.pdraw && e.key === 'Enter' && e.target && e.target.id === 'pdLen') { const L = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(L)) { e.preventDefault(); planPlaceLen(L, null); setTimeout(() => { const j = $('#pdLen'); if (j) j.focus(); }, 30); } return; }
    if (ui.pdraw && !(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) && planKey(e)) { e.preventDefault(); return; }
    if (e.key !== 'Escape') return;
    if (ui.pfs && !(document.activeElement && document.activeElement.classList.contains('pinl'))) { ui.pfs = false; reRoom(); return; }
    if (!$('#dlg').hidden) closeDialog(undefined);
    else if (!$('#scrim').hidden) closeSheets();
  });
  window.matchMedia('(min-width: 1000px)').addEventListener('change', () => placeViewer());
  const themeUpd = () => { applyTheme3D(); };
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themeUpd);
  new MutationObserver(themeUpd).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
async function importFile(f) {
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || data.app !== 'skafcizim' || !Array.isArray(data.projects)) throw new Error('format');
    let n = 0;
    if (data.settings) { S = E.normSettings(data.settings); touchS(); }
    data.projects.forEach(raw => {
      const np = E.normProject(raw, S); np.sample = false;
      const lp = projects.get(np.id);
      if (!lp || (np.updated || 0) > (lp.updated || 0)) { projects.set(np.id, np); Cloud.dirty.add(np.id); n++; }
    });
    REV++; saveLocal(); scheduleFlush(); closeSheets(); renderAll();
    toast(n + ' layihə bərpa olundu');
  } catch (e) { toast('Fayl oxunmadı — Şkaf Cızım yedək faylı seçin'); }
}

/* ================= Canlı göstər (usta → müştəri) ================= */
// usta: çizim (layihə JSON), kamera və görünüş rejimi Firebase-ə; səs WebRTC ilə birbaşa. Müştəri: yalnız baxır.
const LV = { h: null, g: null, rev: -1, lastP: '', lastV: '', tP: 0, timer: 0, st: null, open: false, link: '', follow: true, pose: null, hooked: false, name: '', muted: false, err: '' };
const LIVE_ICO = '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.2"/><path d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.4 5.4a9.3 9.3 0 0 0 0 13.2M18.6 5.4a9.3 9.3 0 0 1 0 13.2"/></svg>';
const MIC_ERR = { NotAllowedError: 'Mikrofona icazə verilmədi — brauzerin ünvan sətrindən icazə verin', NotFoundError: 'Mikrofon tapılmadı', NotSupportedError: 'Səs üçün səhifə https:// ilə açılmalıdır', NotReadableError: 'Mikrofon başqa proqramda məşğuldur' };
const AUDIO_TXT = { none: 'Səs: müştəri hələ qoşulmayıb', connecting: 'Səs qoşulur…', connected: 'Səs var — danışa bilərsiniz', failed: 'Səs qoşulmadı (operator şəbəkəsi buna icazə vermir) — çizim görünür, telefonla danışın' };
function liveCfg() { const L = S.live || {}; return L.cfg && L.cfg.apiKey ? L.cfg : null; }
function liveBase(cfg) { const u = (S.live && S.live.url) || ''; if (/^https:\/\//.test(u)) return u.replace(/[?#].*$/, ''); if (location.protocol === 'https:' && !/^(localhost|127\.|10\.|192\.168\.)/.test(location.hostname)) return location.origin + location.pathname; return 'https://' + cfg.projectId + '.web.app/'; }
function liveSanP(p) { const o = JSON.parse(JSON.stringify(p)); delete o.price; delete o.summary; o.customer = { name: (p.customer && p.customer.name) || '' }; return o; }
function liveSanS() { const o = JSON.parse(JSON.stringify(S)); (o.materials || []).forEach(m => { m.price = 0; m.m2 = 0; }); ['hw', 'legPrices', 'metalPrices', 'handlePrices', 'laborPct', 'delivery', 'live'].forEach(k => delete o[k]); if (o.edge) delete o.edge.prices; o.shop = { name: (S.shop && S.shop.name) || '' }; return o; }
function liveCam() { if (!V.ok || !V.cam || !V.ctl) return null; const p = V.cam.position, t = V.ctl.target, r = x => Math.round(x); return [r(p.x), r(p.y), r(p.z), r(t.x), r(t.y), r(t.z)]; }
function liveHostInit() {
  const top = $('.top'); if (!top || $('#liveBtn')) return;
  const b = document.createElement('button'); b.className = 'iconbtn'; b.id = 'liveBtn'; b.type = 'button'; b.dataset.act = 'liveOpen'; b.setAttribute('aria-label', 'Canlı göstər — müştəriyə link'); b.title = 'Canlı göstər — müştəriyə link';
  b.innerHTML = LIVE_ICO; top.insertBefore(b, $('#sync'));
}
function livePump() {
  const h = LV.h; if (!h) return;
  { const lv = $('#liveLvl'); if (lv) lv.style.width = Math.round(h.micLevel() * 100) + '%'; }
  const p = P(), now = Date.now();
  if (p && (REV !== LV.rev) && now - LV.tP > 350) { LV.rev = REV; LV.tP = now; const ps = JSON.stringify(liveSanP(p)); if (ps !== LV.lastP) { LV.lastP = ps; h.sendState(ps, JSON.stringify(liveSanS())).catch(() => {}); } }
  const v = { c: liveCam(), a: V.ok && V.cam ? Math.round(V.cam.aspect * 100) / 100 : 0, cab: ui.cab, door: ui.door, scope: ui.scope, dims: !!ui.dims }, vs = JSON.stringify(v);
  if (vs !== LV.lastV) { LV.lastV = vs; h.sendView(v).catch(() => {}); }
}
function livePanel() {
  let el = $('#livePanel');
  if (!LV.open) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement('div'); el.id = 'livePanel'; el.className = 'livep'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Canlı göstər'); document.body.appendChild(el); }
  el.hidden = false;
  const cfg = liveCfg(), st = LV.st || {};
  let h = `<div class="lph"><b>${LIVE_ICO} Canlı göstər</b><button type="button" class="iconbtn" data-act="liveClose" aria-label="Bağla">✕</button></div>`;
  if (LV.h) {
    h += `<p class="info" style="margin:0">Bu linki müştəriyə göndərin. O, çizimi canlı görəcək — siz dəyişdikcə onda da dəyişir; bir-birinizi eşidəcəksiniz.</p>
      <input class="inp" id="liveLink" readonly value="${esc(LV.link)}" aria-label="Link">
      <div class="row" style="flex-wrap:wrap;gap:6px"><button type="button" class="btn pri" data-act="liveCopy">Kopyala</button><button type="button" class="btn" data-act="liveWa">WhatsApp</button>${navigator.share ? '<button type="button" class="btn" data-act="liveShare">Paylaş</button>' : ''}</div>
      <p class="lpst"><span class="dot ${st.audio === 'connected' ? 'ok' : st.audio === 'failed' ? 'bad' : ''}"></span>${st.guests ? 'Müştəri baxır' + (st.guests > 1 ? ' (' + st.guests + ' nəfər)' : '') : 'Müştəri hələ linki açmayıb'} · ${esc(AUDIO_TXT[st.audio || 'none'])}</p>
      ${(st.who || []).length ? `<p class="info" style="margin:0">Qoşulanlar: ${st.who.map(w => esc(w.d) + ' — ' + (w.st === 'connected' ? 'səs var' : w.st === 'failed' ? 'səs yoxdur' : 'qoşulur')).join('; ')}${st.who.some(w => /kompüter/.test(w.d)) ? '. <b>Linki bu kompüterdə də açmısınızsa, o pəncərəni bağlayın</b> — səsiniz orada səslənir.' : ''}</p>` : ''}
      ${LV.hplay ? '<button type="button" class="btn pri" data-act="liveHPlay" style="width:100%">Müştərinin səsini aç</button>' : ''}
      ${LV.h.mic ? `<div class="line"><span>Mikrofonum <span class="lvl" title="Danışanda zolaq tərpənməlidir"><i id="liveLvl"></i></span></span><button type="button" class="btn${LV.muted ? ' pri' : ''}" data-act="liveMute">${LV.muted ? 'Səsi aç' : 'Səsi bağla'}</button></div>
      ${(LV.devs || []).length > 1 ? `<label class="fld"><span>Hansı mikrofon<br><span class="info">danışanda yuxarıdakı zolaq tərpənmirsə, başqasını seçin</span></span><select class="inp" id="liveMicSel">${LV.devs.map(d => `<option value="${esc(d.id)}"${d.id === LV.h.micId() ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>` : ''}` : `<p class="info" style="margin:0;color:var(--warn,#b45309)">${esc(MIC_ERR[LV.h.micErr] || 'Mikrofon işləmir')} — müştəri sizi eşitməyəcək, siz onu eşidəcəksiniz.</p>`}
      <button type="button" class="btn" data-act="liveEnd" style="width:100%">Canlı göstərməni bitir</button>`;
  } else if (cfg && !LV.setup) {
    h += `<p class="info" style="margin:0">Müştəriyə link göndərin: çizimi canlı görəcək, səsli danışacaqsınız. Qiymətlər və hesab müştəriyə getmir.</p>
      ${LV.err ? `<p class="info" style="margin:0;color:var(--warn,#b45309)">${esc(LV.err)}</p>` : ''}
      <button type="button" class="btn pri" data-act="liveStart" style="width:100%"${LV.busy ? ' disabled' : ''}>${LV.busy ? 'Qoşulur…' : 'Başla'}</button>
      <button type="button" class="btn ghost" data-act="liveSetup">Firebase ayarlarını dəyiş</button>`;
  } else {
    const L = S.live || {};
    h += `<p class="info" style="margin:0">Bir dəfəlik quraşdırma (pulsuz): <b>console.firebase.google.com</b> → yeni layihə → <b>Realtime Database</b> yaradın → <b>Authentication → Anonymous</b> aktiv edin → layihə ayarlarında <b>Web app</b> əlavə edin və «firebaseConfig»-i bura yapışdırın. Ətraflı: README, «Canlı göstər» bölməsi.</p>
      <textarea class="inp" id="liveCfgIn" rows="6" placeholder="const firebaseConfig = { apiKey: &quot;…&quot;, projectId: &quot;…&quot;, databaseURL: &quot;…&quot; }">${esc(LV.draft ? LV.draft.cfg : L.cfg ? JSON.stringify(L.cfg, null, 1) : '')}</textarea>
      <label class="fld"><span>Müştərinin açacağı ünvan<br><span class="info">boş — https://LAYİHƏ.web.app (Firebase Hosting)</span></span><input class="inp" id="liveUrlIn" value="${esc(LV.draft ? LV.draft.url : L.url || '')}" placeholder="https://…"></label>
      ${LV.err ? `<p class="info" style="margin:0;color:var(--warn,#b45309)">${esc(LV.err)}</p>` : ''}
      <div class="row" style="gap:6px"><button type="button" class="btn pri" data-act="liveSave">Yadda saxla</button>${cfg ? '<button type="button" class="btn ghost" data-act="liveSetupX">Ləğv et</button>' : ''}</div>`;
  }
  el.innerHTML = h;
  const sel = $('#liveMicSel'); if (sel) sel.onchange = () => { const hh = LV.h; if (hh) hh.setMic(sel.value).then(() => toast('Mikrofon dəyişdi'), () => toast('Bu mikrofon açılmadı')); };
  const btn = $('#liveBtn'); if (btn) btn.classList.toggle('live', !!LV.h);
}
async function liveStart() {
  const cfg = liveCfg(); if (!cfg || LV.h || LV.busy) return;
  if (!window.SkafLive) { LV.err = 'Canlı göstər faylı yüklənməyib — səhifəni yeniləyin'; livePanel(); return; }
  // səs konteksti düymə basılan anda (brauzerlər sonradan səsi bloklayır)
  try { if (!LV.actx) LV.actx = new (window.AudioContext || window.webkitAudioContext)(); LV.actx.resume().catch(() => {}); } catch (e) { LV.actx = null; }
  LV.busy = true; LV.err = ''; livePanel();
  try {
    const h = await window.SkafLive.host(cfg, { actx: LV.actx, name: (S.shop && S.shop.name) || '', onStatus: st => { LV.st = st; livePanel(); }, onAutoplay: fn => { LV.hplay = fn; livePanel(); } });
    LV.h = h; LV.rev = -1; LV.lastP = ''; LV.lastV = ''; LV.muted = false;
    LV.link = liveBase(cfg) + '?live=' + h.room + '#' + window.SkafLive.encCfg(cfg);
    clearInterval(LV.timer); LV.timer = setInterval(livePump, 150); livePump();
    h.devices().then(d => { LV.devs = d; livePanel(); });
  } catch (e) { LV.err = 'Qoşulmaq olmadı: ' + (e && e.code === 'auth/operation-not-allowed' ? 'Firebase-də Anonymous girişi aktiv deyil' : e && /PERMISSION_DENIED|permission/i.test(e.message || e.code || '') ? 'bazanın qaydaları icazə vermir (README-dəki qaydaları yazın)' : (e && (e.message || e.code)) || 'internet'); }
  LV.busy = false; livePanel();
}
// proqram Firebase Hosting-dən açılıbsa (LAYİHƏ.web.app), ayar oradan özü götürülür — hər cihazda yapışdırmağa ehtiyac yoxdur
async function liveAutoCfg() {
  if (!/^https?:$/.test(location.protocol) || LV.autoTried || !window.SkafLive) return;
  LV.autoTried = true;
  try { const r = await fetch('/__/firebase/init.json', { cache: 'no-store' }); if (!r.ok) return;
    const cfg = window.SkafLive.parseCfg(JSON.stringify(await r.json())); if (!cfg || liveCfg()) return;
    S.live = Object.assign({}, S.live || {}, { cfg }); touchS(); LV.setup = false; livePanel(); toast('Canlı göstər ayarı avtomatik götürüldü'); } catch (e) { /* bu ünvanda yoxdur */ }
}
async function liveEnd() { clearInterval(LV.timer); const h = LV.h; LV.h = null; LV.st = null; livePanel(); if (h) await h.end(); toast('Canlı göstərmə bitdi'); }
function liveAct(a) {
  if (a === 'liveOpen') { LV.open = !LV.open; LV.setup = false; LV.err = ''; livePanel(); if (LV.open && !liveCfg()) liveAutoCfg(); return; }
  if (a === 'liveClose') { LV.open = false; livePanel(); return; }
  if (a === 'liveSetup') { LV.setup = true; livePanel(); return; }
  if (a === 'liveSetupX') { LV.setup = false; LV.err = ''; LV.draft = null; livePanel(); return; }
  if (a === 'liveSave') { const cfg = window.SkafLive && window.SkafLive.parseCfg($('#liveCfgIn').value), url = $('#liveUrlIn').value.trim(); LV.draft = { cfg: $('#liveCfgIn').value, url };
    if (!cfg) { LV.err = 'Ayar tanınmadı — Firebase-dəki «firebaseConfig» hissəsini tam yapışdırın (apiKey, projectId, databaseURL olmalıdır)'; livePanel(); return; }
    if (url && !/^https:\/\//.test(url)) { LV.err = 'Ünvan https:// ilə başlamalıdır'; livePanel(); return; }
    S.live = { cfg, url }; touchS(); LV.draft = null; LV.setup = false; LV.err = ''; livePanel(); toast('Canlı göstər hazırdır'); return; }
  if (a === 'liveStart') { liveStart(); return; }
  if (a === 'liveHPlay') { if (LV.hplay) LV.hplay(); LV.hplay = null; livePanel(); return; }
  if (a === 'liveEnd') { liveEnd(); return; }
  if (a === 'liveMute') { LV.muted = !LV.muted; if (LV.h) LV.h.setMute(LV.muted); livePanel(); return; }
  if (a === 'liveCopy') { const i = $('#liveLink'); (navigator.clipboard ? navigator.clipboard.writeText(LV.link) : Promise.reject()).then(() => toast('Link kopyalandı'), () => { i.select(); document.execCommand('copy'); toast('Link kopyalandı'); }); return; }
  if (a === 'liveWa') { window.open('https://wa.me/?text=' + encodeURIComponent('Mebelinizin çizimini canlı göstərirəm, bu linki açın: ' + LV.link), '_blank'); return; }
  if (a === 'liveShare') { navigator.share({ title: 'Canlı çizim', text: 'Mebelinizin çizimini canlı göstərirəm', url: LV.link }).catch(() => {}); return; }
  /* müştəri */
  if (a === 'lgJoin' || a === 'lgJoinMute') { liveGuestJoin(a === 'lgJoin'); return; }
  if (a === 'lgMic') { LV.muted = !LV.muted; if (LV.g) LV.g.setMute(LV.muted); liveBar(); return; }
  if (a === 'lgFollow') { LV.follow = true; liveBar(); kick(); return; }
  if (a === 'lgPlay') { if (LV.play) LV.play(); LV.play = null; liveBar(); return; }
}
// müştəri: ustanın kamerasına yumşaq keçid (hər kadrda yolun 22%-i)
function liveLerp() {
  if (!LIVE_Q || VIEW_Q || !V.ok || !V.ctl) return false;
  if (!LV.hooked) { LV.hooked = true; V.ctl.addEventListener('start', () => { if (LV.follow) { LV.follow = false; liveBar(); } }); }
  if (!LV.follow || !LV.pose) return false;
  const c = LV.pose.slice(), ga = V.cam.aspect || 1, sc = LV.ha > 0 && ga < LV.ha ? Math.min(3, LV.ha / ga) : 1;
  if (sc > 1) for (let i = 0; i < 3; i++) c[i] = c[i + 3] + (c[i] - c[i + 3]) * sc;
  const p = V.cam.position, t = V.ctl.target, d = Math.hypot(c[0] - p.x, c[1] - p.y, c[2] - p.z) + Math.hypot(c[3] - t.x, c[4] - t.y, c[5] - t.z);
  if (d < 0.5) return false;
  const k = d > 60000 ? 1 : 0.22;
  p.set(p.x + (c[0] - p.x) * k, p.y + (c[1] - p.y) * k, p.z + (c[2] - p.z) * k); t.set(t.x + (c[3] - t.x) * k, t.y + (c[4] - t.y) * k, t.z + (c[5] - t.z) * k);
  const dist = Math.max(1, p.distanceTo(t)); V.cam.near = Math.max(5, dist / 40); V.cam.far = dist * 30; V.cam.updateProjectionMatrix();
  return true;
}
function liveBar() {
  let el = $('#liveBar'); if (!el) { el = document.createElement('div'); el.id = 'liveBar'; el.className = 'livebar'; document.body.appendChild(el);
    if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--lbh', (el.offsetHeight + 16) + 'px')).observe(el); }
  const st = LV.st || {}, joined = !!LV.joined;
  el.innerHTML = `<span class="lbt"><span class="dot ${LV.ended ? 'bad' : 'ok'}"></span><b>${LV.ended ? 'Bitdi' : 'Canlı'}</b>${LV.name ? ' · ' + esc(LV.name) : ''}</span>
    <span class="lbs">${LV.ended ? 'Usta canlı göstərməni bitirdi — son çizim ekranda qalır' : joined ? esc(st.micErr ? (MIC_ERR[st.micErr] || 'Mikrofon işləmir') + ' · ' : '') + esc((AUDIO_TXT[st.audio || 'connecting'] || '').replace('müştəri hələ qoşulmayıb', 'qoşulmayıb').replace(' — çizim görünür, telefonla danışın', '')) : ''}</span>
    ${joined && !LV.ended ? '<span class="lbl">Usta <span class="lvl"><i id="lgLvl"></i></span></span>' : ''}
    ${LV.play ? '<button type="button" class="btn pri" data-act="lgPlay">Səsi aç</button>' : ''}
    ${joined && st.mic && !LV.ended ? `<button type="button" class="btn${LV.muted ? ' pri' : ''}" data-act="lgMic">${LV.muted ? 'Mikrofonu aç' : 'Mikrofonu bağla'}</button>` : ''}
    ${!LV.follow && !LV.ended ? '<button type="button" class="btn pri" data-act="lgFollow">Ustanın görünüşü</button>' : ''}`;
  document.documentElement.style.setProperty('--lbh', (el.offsetHeight + 16) + 'px');
}
function liveGate(msg, buttons) {
  let el = $('#liveGate'); if (!el) { el = document.createElement('div'); el.id = 'liveGate'; el.className = 'livegate'; document.body.appendChild(el); }
  if (msg === null) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<div class="lgc"><div class="lgi">${LIVE_ICO}</div><b>${LV.name ? esc(LV.name) + ' — ' : ''}mebelinizin çizimi</b><p>${msg}</p>${buttons ? `<button type="button" class="btn pri" data-act="lgJoin">Səsli qoşul</button><button type="button" class="btn" data-act="lgJoinMute">Mikrofonsuz qoşul</button><p class="info">Mikrofonsuz qoşulsanız ustanı eşidəcəksiniz, o sizi eşitməyəcək.</p>` : ''}</div>`;
}
let liveG = null;
function liveGuestStart() {
  document.body.classList.add('liveguest');
  liveGate('Usta çizimi sizə canlı göstərir: o dəyişdikcə ekranınızda da dəyişəcək. Səsli danışmaq üçün qoşulun.', true);
  const cfg = window.SkafLive && window.SkafLive.decCfg(LIVE_Q.cfg || '');
  if (!cfg) { liveGate('Link natamamdır — ustadan linki yenidən göndərməsini xahiş edin.', false); return; }
  liveG = window.SkafLive.guest(cfg, LIVE_Q.room, {
    onHost: v => { LV.name = v.name || ''; liveBar(); },
    onState: (ps, ss) => { try {
      if (ss) { S = E.normSettings(JSON.parse(ss)); matCache.clear(); }
      const np = E.normProject(JSON.parse(ps), S); projects.clear(); projects.set(np.id, np); ui.cur = np.id; LV.got = true;
      REV++; ensureCur(); render3DTools(); if (V.ok) rebuild3D(true); else mark3D(); liveBar(); } catch (e) { logErr(e, 'live'); } },
    onView: v => { let re = false;
      if (Number.isInteger(v.cab) && v.cab !== ui.cab) { ui.cab = v.cab; ensureCur(); re = true; }
      if ((v.scope === 'one' || v.scope === 'all') && v.scope !== ui.scope) { ui.scope = v.scope; re = true; }
      if (typeof v.dims === 'boolean' && v.dims !== ui.dims) { ui.dims = v.dims; re = true; }
      if (['closed', 'open', 'hidden'].includes(v.door) && v.door !== ui.door) { ui.door = v.door; if (V.ok) applyMode(false); }
      // müştərinin ekranı ustanınkından darsa (telefon), eyni eni görmək üçün kamera geri çəkilir
      if (Array.isArray(v.c) && v.c.length === 6 && v.c.every(Number.isFinite)) { LV.pose = v.c.slice(); LV.ha = +v.a || 0; }
      render3DTools(); if (re && LV.got) { if (V.ok) rebuild3D(true); else mark3D(); } kick(); },
    onStatus: st => { LV.st = st; liveBar(); },
    onAutoplay: fn => { LV.play = fn; liveBar(); },
    onEnd: () => { LV.ended = true; liveBar(); liveGate(null); },
    onMissing: () => { LV.ended = true; liveGate('Bu canlı göstərmə artıq bitib. Ustadan yeni link istəyin.', false); },
  });
  liveG.then(g => { if (g) LV.g = g; }, () => {});
  liveG.catch(e => { logErr(e, 'live'); liveGate('Qoşulmaq olmadı — internet bağlantısını yoxlayıb səhifəni yeniləyin.', false); });
  liveBar();
}
function liveGuestJoin(withMic) {
  // düymə basılan anda: səs konteksti və səs elementi «açılır» (telefonlar sonradan gələn səsi bloklamasın)
  let actx = null; try { actx = new (window.AudioContext || window.webkitAudioContext)(); actx.resume().catch(() => {}); } catch (e) { actx = null; }
  liveGate(null); LV.joined = true; liveBar();
  clearInterval(LV.gt); LV.gt = setInterval(() => { const i = $('#lgLvl'); if (i && LV.g) i.style.width = Math.round(LV.g.inLevel() * 100) + '%'; }, 150);
  const go = g => { LV.g = g; return g.join(withMic, actx); };
  (LV.g ? go(LV.g) : liveG.then(g => g && go(g))).catch(e => logErr(e, 'live'));
}
/* ===== Eskiz baxışı (müştəri): ERP-dəki variantlar, yalnız baxış ===== */
const VW = { list: [], no: 0, busy: false, name: '' };
async function viewFetch(no) {
  const u = VIEW_Q.erp + '/cizim_bax.php?i=' + VIEW_Q.id + '&k=' + encodeURIComponent(VIEW_Q.k) + (no ? '&v=' + no : '');
  let r, j; try { r = await fetch(u, { cache: 'no-store' }); } catch (e) { throw new Error('İnternet bağlantısını yoxlayıb səhifəni yeniləyin.'); }
  j = await r.json().catch(() => null);
  if (!j || !j.ok) { const e = new Error((j && j.msg) || 'Eskiz açılmadı.'); e.list = j && j.variants; throw e; }
  return j;
}
function viewBar() {
  let el = $('#liveBar'); if (!el) { el = document.createElement('div'); el.id = 'liveBar'; el.className = 'livebar'; document.body.appendChild(el);
    if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--lbh', (el.offsetHeight + 16) + 'px')).observe(el); }
  const cur = VW.list.find(v => v.no === VW.no);
  el.innerHTML = `<span class="lbt"><b>📐 ${VW.name ? esc(VW.name) + ' — ' : ''}eskiz</b></span>
    <span class="lbs">${VW.busy ? 'Yüklənir…' : cur ? esc(cur.ad) + (cur.at ? ' · ' + esc(String(cur.at).slice(0, 10).split('-').reverse().join('.')) : '') + ' · fırladın, yaxınlaşdırın' : ''}</span>
    ${VW.list.length > 1 ? `<span class="seg" role="group" aria-label="Variantlar">${VW.list.map(v => `<button type="button" data-act="vwPick" data-v="${v.no}" aria-pressed="${v.no === VW.no}">${esc(v.ad)}</button>`).join('')}</span>` : ''}`;
  document.documentElement.style.setProperty('--lbh', (el.offsetHeight + 16) + 'px');
}
async function viewLoad(no) {
  VW.busy = true; viewBar();
  try {
    const j = await viewFetch(no);
    VW.list = j.variants || []; VW.name = j.musteri || '';
    if (!j.project) { VW.busy = false; if (!VW.list.length) { liveGate('Eskiz hələ hazır deyil. Usta eskizi saxlayanda bu link onu göstərəcək.', false); viewBar(); return; } return viewLoad(VW.list[VW.list.length - 1].no); }
    if (j.settings) { S = E.normSettings(j.settings); matCache.clear(); }
    const np = E.normProject(j.project, S); np.id = 'view-' + j.no; projects.clear(); projects.set(np.id, np);
    ui.cur = np.id; ui.cab = 0; ui.sec = 0; ui.all = true; VW.no = j.no;
    try { history.replaceState(null, '', location.pathname + '?bax=' + VIEW_Q.id + '&k=' + encodeURIComponent(VIEW_Q.k) + '&v=' + j.no + location.hash); } catch (e) { /* yox */ }
    REV++; ensureCur(); render3DTools(); if (V.ok) { rebuild3D(true); fitCam('iso'); } else mark3D(); liveGate(null);
  } catch (e) { logErr(e, 'view'); if (e.list && e.list.length && no) { VW.busy = false; return viewLoad(e.list[e.list.length - 1].no); } liveGate(esc(e.message || 'Eskiz açılmadı.'), false); }
  VW.busy = false; viewBar();
}
function viewGuestStart() {
  document.body.classList.add('liveguest', 'viewguest');
  liveGate('Eskiz yüklənir…', false); viewBar(); viewLoad(VIEW_Q.v);
}
function start(hot) {
  if (hot && hot.ui && typeof hot.ui === 'object') Object.assign(ui, hot.ui);
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)) {
    // yeni versiya quraşdırılanda səhifə bir dəfə özü yenilənsin (köhnə keşdə ilişib qalmasın)
    const had = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded && !LIVE_Q) { reloaded = true; saveNow(); location.reload(); } });
    navigator.serviceWorker.register('sw.js').then(r => r.update && r.update()).catch(() => {});
  }
  ensureCur();
  bind();
  installGuards();
  const restorePart = ui.part, restoreScroll = ui.scroll || 0; ui.part = null;
  try { setTab(ui.tab || 'olcu'); } catch (e) { logErr(e); ui.tab = 'olcu'; ui.pane = 'sec'; setTab('olcu'); }
  renderTop();
  // son yerə qayıt: açıq detal paneli və ekranın sürüşmə yeri
  requestAnimationFrame(() => {
    const m = $('#main'); if (m && restoreScroll) m.scrollTop = restoreScroll;
    if (restorePart && ui.tab === 'olcu') { try { openPart(restorePart); } catch (e) { /* detal artıq yoxdur */ } }
  });
  initCloud();
  if (VIEW_Q) viewGuestStart(); else if (LIVE_Q) liveGuestStart(); else liveHostInit();
  // ERP-dən «Tətbiqdə aç» linki: .../#erp=123
  const erpHash = () => { const m = /(?:^|[#&])erp=(\d{1,9})/.exec(location.hash || ''); if (!m || LIVE_Q) return; history.replaceState(null, '', location.pathname + location.search); setTimeout(() => { const c = erpCfg(); if (c.url && c.key) erpOrder(+m[1]); else { erpOpenSheet(); toast('Əvvəl ERP bağlantısını qurun'); } }, 300); };
  erpHash(); window.addEventListener('hashchange', erpHash);
  getDL();
  setTimeout(() => { loadThree().catch(() => {}); }, 1500);
}
try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ ui: { tab: ui.tab, cur: ui.cur, cab: ui.cab, sec: ui.sec } })); } catch (e) { /* yox */ }
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
}

// Kompüterdə yana sürüşən sıralar (şkaf düymələri, bölmələr, şablon qrupları …): siçan təkəri və siçanla tutub çəkmək
(() => {
  const SKIP = '#front, #view3d, canvas, input, textarea, select, .psk, .kitplan';
  const hx = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.matches && e.matches(SKIP)) return null; const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 2 && e.scrollHeight <= e.clientHeight + 2) return e; } return null; };
  document.addEventListener('wheel', e => { if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; const el = hx(e.target); if (!el) return;
    const max = el.scrollWidth - el.clientWidth, x = el.scrollLeft; if ((e.deltaY < 0 && x <= 0) || (e.deltaY > 0 && x >= max - 1)) return;
    el.scrollLeft = x + e.deltaY; e.preventDefault(); }, { passive: false });
  let D = null;
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; const el = hx(e.target); if (el) D = { el, x: e.clientX, s: el.scrollLeft, moved: false }; });
  document.addEventListener('pointermove', e => { if (!D) return; const dx = e.clientX - D.x; if (!D.moved && Math.abs(dx) < 6) return; D.moved = true; D.el.classList.add('hdrag'); D.el.scrollLeft = D.s - dx; });
  const end = () => { if (!D) return; const d = D; D = null; d.el.classList.remove('hdrag');
    if (d.moved) { const kill = ev => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', kill, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', kill, { capture: true }), 60); } };   // sürüşdürəndən sonrakı klik düyməni basmasın
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
})();
