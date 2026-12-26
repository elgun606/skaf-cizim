// Siyirmə önləri eyni hündürlükdə (cab.dreq / kit.drEq): fasadlar eyni, kənar xətlər və aralar yerində, qutular sığır, standart dəyişmir
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 25) console.log('✗', m); } };
const FR = b => b.parts.filter(p => p.name === 'Siyirmə fasadı').map(p => [p.sec, p.dj, p.box.y, p.box.sy]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
function check(c, nm, man) {
  const N = E.normCabinet(Object.assign(E.clone(c), { dreq: undefined }), S), Q = E.normCabinet(Object.assign(E.clone(c), { dreq: 'front' }), S), b0 = E.build(N, S), b1 = E.build(Q, S), a = FR(b0), z = FR(b1);
  ok(a.length === z.length && a.length > 1, nm + ' say ' + a.length + '/' + z.length); if (a.length !== z.length) return;
  [...new Set(a.map(q => q[0]))].forEach(sec => { const x = a.filter(q => q[0] === sec), y = z.filter(q => q[0] === sec), h = y.map(q => q[3]), k = y.length - 1;
    ok(Math.max(...h) - Math.min(...h) < 0.02, nm + ' fərqli: ' + h.map(v => v.toFixed(1)).join('/'));
    ok(Math.abs(x[0][2] - y[0][2]) < 0.02 && Math.abs(x[k][2] + x[k][3] - y[k][2] - y[k][3]) < 0.02, nm + ' kənar xətt sürüşdü');
    for (let i = 1; i <= k; i++) ok(Math.abs((x[i][2] - x[i - 1][2] - x[i - 1][3]) - (y[i][2] - y[i - 1][2] - y[i - 1][3])) < 0.05, nm + ' ara dəyişdi'); });
  // qutu detalları öz fasadının arxasında: başqa fasadın qutusuna girmir, korpusdan çıxmır
  const B = b1.parts.filter(p => p.group === 'drawer' && p.name !== 'Siyirmə fasadı' && p.box && p.dr), G = {}; B.forEach(p => { const g = G[p.dr] = G[p.dr] || [1e9, -1e9]; g[0] = Math.min(g[0], p.box.y); g[1] = Math.max(g[1], p.box.y + p.box.sy); });
  const L = Object.entries(G).filter(([k]) => !/h$/.test(k)); L.forEach(([k, g], i) => { const s = k.split('-')[0]; L.forEach(([k2, g2], j) => { if (j > i && k2.split('-')[0] === s) ok(g[1] <= g2[0] + 0.1 || g2[1] <= g[0] + 0.1, nm + ' qutular üst-üstə ' + k + ' ' + k2); }); const e0 = Math.max(0, ...b0.parts.filter(p => p.dr === k && p.group === 'drawer' && p.name !== 'Siyirmə fasadı' && p.box).map(p => Math.max(b0.innerBot - p.box.y, p.box.y + p.box.sy - b0.mainTop))); ok(Math.max(b1.innerBot - g[0], g[1] - b1.mainTop) <= e0 + 0.5, nm + ' qutu kənara çıxır ' + g + ' / ' + [b1.innerBot, b1.mainTop, e0]); });
  ok(b0.warnings === undefined || JSON.stringify(b0.warnings) === JSON.stringify(b1.warnings), nm + ' yeni xəbərdarlıq');
  const Q2 = E.normCabinet(JSON.parse(JSON.stringify(Q)), S); ok(Q2.dreq === 'front' && Q2._dq === undefined && Q._dq === undefined && JSON.stringify(FR(E.build(Q2, S))) === JSON.stringify(z), nm + ' saxlanıb açılanda dəyişir');
}
let v = 0; const pick = a => a[v++ % a.length];
for (const k of ['baseDrawers', 'drawers', 'kpWide4']) for (const H of [500, 720, 870, 1100]) for (const dn of [2, 3, 4, 5]) for (const f of ['over', 'in']) for (const g of [0, 30]) {
  const c = E.newCabinet(k, S); c.H = H; c.W = pick([400, 600, 900]); c.doors = { type: 'none', count: 0 }; c.drawerType = 'facade'; c.fit = { l: f, r: f, t: f, b: f, m: f }; if (g) c.gola = g; else delete c.gola; c.top = pick(['between', 'over', 'rails']); c.bottom = pick(['between', 'under']); c.slide = pick(['side', 'under']);
  c.sections = [Object.assign(E.clone(c.sections[0]), { shelves: 0, drawers: dn, fill: v % 3 > 0, dh: 0, rod: false, mode: 'auto', items: [] })]; { const D = E.build(E.normCabinet(c, S), S).secs[0].drawers; if (D.length < 2 || D[0].hd < 105) continue; } check(c, [k, H, dn, f, g].join(' ')); }
// əl ilə düzülmüş bölmə
{ const c = E.newCabinet('baseDrawers', S); c.sections[0] = Object.assign(c.sections[0], { mode: 'manual', drawers: 0, items: [{ id: 'q1', type: 'drawer', from: 'bottom', at: 0, count: 3, h: 230 }] }); check(c, 'əl ilə'); }
// mətbəx: qurucudan, modul yenidən qurulanda və qrupa tətbiq edəndə
for (const sh of ['I', 'L', 'U']) for (const drN of [2, 3, 4]) for (const wtDep of [0, 600]) {
  const mk = drEq => E.kitchenApply(E.normProject({ cabinets: [], plan: E.kitchenRoom(4400, 3200, 2700) }, S), S, { shape: sh, walls: sh === 'I' ? [0] : sh === 'L' ? [0, 1] : [0, 1, 2], drN, wtDep, drEq }).project, p = mk('front'), q = mk(), D = x => x.cabinets.filter(c => c.krole === 'drawers'), nm = ['mətbəx', sh, drN, wtDep].join(' ');
  ok(D(p).length > 0 && D(p).every(c => c.dreq === 'front'), nm + ' qurucu'); ok(q.cabinets.every(c => !c.dreq) && q.kit.drEq === 'box', nm + ' standart dəyişib');
  ok(JSON.stringify(p.cabinets.map(c => [c.W, c.H, c.D])) === JSON.stringify(q.cabinets.map(c => [c.W, c.H, c.D])), nm + ' modullar dəyişib'); D(p).forEach(c => check(c, nm));
  const i = p.cabinets.findIndex(c => c.krole === 'drawers'), r = E.kitchenModRebuild(p, S, i, E.clone(p.kit), {}); ok(r.ok && r.project.cabinets[i].dreq === 'front', nm + ' yenidən quranda itdi');
  const m = E.kitMany(q, S, ['base'], 'drEq', 'front'); ok(m.ok && D(m.project).every(c => c.dreq === 'front'), nm + ' hamısına'); const u = E.kitMany(m.project, S, ['base'], 'drEq', 'box'); ok(u.ok && u.project.cabinets.every(c => !c.dreq), nm + ' geri');
}
console.log(bad ? `✗ ${bad} problem / ${n}` : `✓ siyirmə önləri (${n} yoxlama)`); process.exit(bad ? 1 : 0);
