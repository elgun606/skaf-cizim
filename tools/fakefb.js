// Test üçün saxta Firebase (compat API-nin kiçik hissəsi): eyni brauzerdəki səhifələr BroadcastChannel ilə bir «baza» bölüşür
(function () {
  const ch = new BroadcastChannel('fakefb');
  let tree = {};
  const subs = [];
  const split = p => p.split('/').filter(Boolean);
  const get = path => { let n = tree; for (const k of split(path)) { if (n == null || typeof n !== 'object') return null; n = n[k]; } return n === undefined ? null : n; };
  const setLocal = (path, val) => {
    const ks = split(path); let n = tree;
    for (let i = 0; i < ks.length - 1; i++) { if (typeof n[ks[i]] !== 'object' || n[ks[i]] === null) n[ks[i]] = {}; n = n[ks[i]]; }
    const k = ks[ks.length - 1];
    if (val === null || val === undefined) delete n[k]; else n[k] = JSON.parse(JSON.stringify(val));
  };
  const snap = v => ({ val: () => (v === undefined ? null : v), key: null });
  function notify() {
    subs.slice().forEach(s => {
      const v = get(s.path);
      if (s.type === 'value') { const j = JSON.stringify(v); if (j !== s.last) { s.last = j; s.cb(snap(v === null ? null : JSON.parse(j))); } }
      else if (s.type === 'child_added' && v && typeof v === 'object') Object.keys(v).sort().forEach(k => { if (!s.seen.has(k)) { s.seen.add(k); s.cb(snap(v[k])); } });
    });
  }
  let pend = false; const later = () => { if (!pend) { pend = true; setTimeout(() => { pend = false; notify(); }, 5); } };
  function apply(op) { if (op.t === 'set') setLocal(op.p, op.v); else if (op.t === 'update') Object.keys(op.v).forEach(k => setLocal(op.p + '/' + k, op.v[k])); later(); }
  function write(op) { window.__fbOps = (window.__fbOps || 0) + 1; apply(op); ch.postMessage({ k: 'op', op }); return Promise.resolve(); }
  ch.onmessage = e => { const m = e.data; if (m.k === 'op') apply(m.op); else if (m.k === 'hello') ch.postMessage({ k: 'tree', tree }); else if (m.k === 'tree' && !Object.keys(tree).length) { tree = m.tree || {}; later(); } };
  ch.postMessage({ k: 'hello' });
  const disc = [];
  window.addEventListener('pagehide', () => disc.forEach(p => { ch.postMessage({ k: 'op', op: { t: 'set', p, v: null } }); }));
  function ref(path) {
    return {
      child: c => ref(path + '/' + c),
      set: v => write({ t: 'set', p: path, v }),
      update: v => write({ t: 'update', p: path, v }),
      remove: () => write({ t: 'set', p: path, v: null }),
      push: () => ref(path + '/k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)),
      on(type, cb) { const s = { path, type, cb, last: undefined, seen: new Set() }; subs.push(s); setTimeout(() => { if (type === 'value') { const v = get(path), j = JSON.stringify(v); s.last = j; cb(snap(v === null ? null : JSON.parse(j))); } else notify(); }, 5); return cb; },
      off() { for (let i = subs.length - 1; i >= 0; i--) if (subs[i].path === path) subs.splice(i, 1); },
      onDisconnect: () => ({ remove() { disc.push(path); return Promise.resolve(); }, cancel() { const i = disc.indexOf(path); if (i >= 0) disc.splice(i, 1); return Promise.resolve(); } }),
    };
  }
  const auth = { currentUser: null, signInAnonymously() { this.currentUser = { uid: 'u' + Math.random().toString(36).slice(2, 8) }; return Promise.resolve(); } };
  window.__fbTree = () => tree;
  window.firebase = { apps: [], initializeApp(cfg, name) { const app = { name, options: cfg, auth: () => auth, database: () => ({ ref }) }; this.apps.push(app); return app; }, database: {} };
})();
