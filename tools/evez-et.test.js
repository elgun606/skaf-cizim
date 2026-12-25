// Modul silinəndə / əvəz olunanda: yer qonşuya verilir, yeni modul, planka və ya boş; qalan modullar yerində, üst-üstə düşmə yoxdur
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0; const bad = [], H = {}, F = {}; const ok = (c, m) => { n++; if (!c && bad.length < 30) bad.push(m); };
const sum = L => L.reduce((t, g) => t + g.mm, 0), role = c => E.kitRoleOf(c);
const V = []; for (const A of [3600, 5000, 6200]) for (const win of [0, 1]) for (const ant of ['', 'sep', 'side']) for (const f of ['none', 'built', 'free']) V.push({ A, win, ant, f, shape: 'line' });
V.push({ A: 4200, ant: 'sep', f: 'built', shape: 'L' }, { A: 4200, win: 1, ant: '', f: 'free', shape: 'L' }, { A: 4000, ant: 'side', f: 'none', shape: 'U' }, { A: 5000, ant: '', f: 'none', shape: 'line', gola: 1 }, { A: 5000, ant: 'sep', f: 'none', shape: 'line', gola: 1 });
const { fork } = require('child_process'), K = 4, part = process.argv[2];
if (part === undefined) { let left = K, code = 0; for (let k = 0; k < K; k++) fork(__filename, [String(k)]).on('exit', c => { code = code || c; if (!--left) process.exit(code); }); }
else run(V.filter((_, i) => i % K === +part));
function run(V) {
for (const v of V) {
  const plan = E.kitchenRoom(v.A, 3300, 2700); if (v.win) plan.objs.push({ id: 'w', t: 'window', w: 0, x: v.A - 1900, W: 900, H: 1200, y: 1000, D: 0 });
  const r = E.kitchenApply(E.normProject({ cabinets: [], plan }, S), S, { shape: v.shape, walls: v.shape === 'U' ? [0, 1, 2] : v.shape === 'L' ? [0, 1] : [0], fridge: { type: v.f }, penal: { n: 1 }, dw: 450, gola: { on: !!v.gola }, ant: { on: !!v.ant, H: 300, join: v.ant || 'sep' } }); if (!r.ok) continue;
  const p = r.project, nm = JSON.stringify(v), L0 = E.computePlanLayout(p, S), c0 = E.kitClashes(p, S).length, J0 = JSON.stringify(p), p1 = E.normProject(E.clone(p), S);
  p.cabinets.forEach((c, i) => { const R = E.kitRepInfo(p, S, c.id), it = L0.items.find(q => q.i === i); if (E.isCornerKind(c.kind)) { ok(!R, nm + ' künc'); return; } if (!R) { ok(!c.kis || it.wi < 0, nm + ' sual yoxdur: ' + c.name); return; }
    const sg = E.kitRepSuggest(p, S, c.id, R), Q = [['std', sg], ['empty', { how: 'empty' }]]; if (R.plank) Q.push(['plank', { how: 'plank' }]);
    R.rep.forEach(q => { for (let k = 1; k <= Math.min(2, q.max); k++) Q.push(['new:' + q.r, { how: 'new', role: q.r, n: k }]); });
    ['L', 'R'].forEach(s => { const pick = {}; R.rows.forEach(k => { const z = R.give[k].find(q => q.side === s); if (z) pick[z.id] = 1; }); if (Object.keys(pick).length) Q.push(['give' + s, { how: 'give', pick }]); }); { const pick = {}; R.rows.forEach(k => R.give[k].forEach(z => { pick[z.id] = 1; })); if (Object.keys(pick).length > 1) Q.push(['giveAll', { how: 'give', pick }]); }
    Q.forEach(([t, q]) => { const x = E.kitRep(p, S, c.id, q), m = nm + ' ' + c.name + ' [' + c.W + '] ' + t; H[t] = (H[t] || 0) + 1; if (!x.ok) { F[t + ': ' + x.msg] = (F[t + ': ' + x.msg] || 0) + 1; ok(t !== 'std' && t !== 'empty', m + ' → ' + x.msg); return; }
      const P = x.project, L1 = E.computePlanLayout(P, S), P2 = E.normProject(E.clone(P), S); ok(!P.cabinets.some(z => z.id === c.id), m + ' silinmədi'); ok(E.kitClashes(P, S).length <= c0, m + ' üst-üstə'); ok(P.cabinets.every(z => z.W <= 1200.5 || p.cabinets.some(y => y.id === z.id && y.W === z.W)), m + ' çox enli'); ok(P2.cabinets.length === P.cabinets.length, m + ' norm'); ok(L1.warn.length <= L0.warn.length + 1, m + ' xəbərdarlıq ' + L1.warn.join('|'));
      ok(P.cabinets.every(z => { try { return E.build(z, S).parts.length > 0 || z.appl; } catch (e) { return false; } }), m + ' qurulmur');
      const gk = k => E.kitGapList(P, S, R.wi, L1).filter(g => g.k === k && Math.min(g.b, it.s + it.W) - Math.max(g.a, it.s) > 1), full = !Object.keys(x.left).some(k => x.left[k] > 0.4);
      if (full && t !== 'empty') R.rows.filter(k => k !== 'ant').forEach(k => { const g0 = E.kitGapList(p, S, R.wi, L0).filter(g => g.k === k); ok(sum(E.kitGapList(P, S, R.wi, L1).filter(g => g.k === k)) <= sum(g0) + (t.startsWith('new:dw') || t.startsWith('new:wm') || t.startsWith('new:hood') ? 150 : 2.5), m + ' boşluq qaldı ' + k + JSON.stringify(gk(k).map(g => g.mm))); });
      // sətrin uzunluğu dəyişmir (boş qalmayanda)
      if (full && t !== 'empty') R.rows.forEach(k => { const e = (L, Pr) => { const I = L.items.filter(z => z.wi === R.wi && (z.keys || [z.lv]).includes(k)); return I.length ? [Math.min(...I.map(z => z.s)), Math.max(...I.map(z => z.s + z.W))] : [0, 0]; }, a = e(L0), b = e(L1); if (!/dw|wm|hood/.test(t)) ok(Math.abs(a[0] - b[0]) < 1.5 && Math.abs(a[1] - b[1]) < 1.5, m + ' ucu dəyişdi ' + k + a + ' / ' + b); });
      // antresol altındakı modulla eyni kənardadır
      if (v.ant === 'sep' && R.rows.includes('up') && full && t !== 'empty') L1.items.filter(z => z.lv === 'ant' && z.wi === R.wi).forEach(z => ok(L1.items.some(y => y.wi === z.wi && (y.keys || [y.lv]).includes('up') && Math.min(y.s + y.W, z.s + z.W) - Math.max(y.s, z.s) > 50), m + ' antresol havada'));
      if (t.startsWith('new:')) { ok(P.cabinets.some(z => !p.cabinets.some(y => y.id === z.id)), m + ' yeni modul yoxdur'); if (v.gola) P.cabinets.filter(z => !p.cabinets.some(y => y.id === z.id) && role(z) === 'base' && !z.kopen).forEach(z => ok(z.gola > 0, m + ' gola yoxdur')); }
    }); });
  ok(JSON.stringify(p) === J0, nm + ' orijinal dəyişdi');
  // eni azaldanda açılan yerə yeni modul / planka
  p.cabinets.filter(c => ['base', 'wall', 'drawers'].includes(role(c)) && c.W >= 500 && !c.kantJ).slice(0, 3).forEach(c => [['new', 250], ['plank', 60]].forEach(([how, d]) => ['L', 'R'].forEach(s => { const x = E.kitWRest(p, S, c.id, c.W - d, s, { how }); ok(x.ok, nm + ' ' + c.name + ' ' + how + s + ' ' + x.msg); if (x.ok) ok(E.kitClashes(x.project, S).length <= c0 && sum(E.kitGapList(x.project, S)) <= sum(E.kitGapList(p, S)) + 2, nm + ' ' + c.name + ' azaltma ' + how + s); })));
}
console.log(JSON.stringify(H), JSON.stringify(F)); console.log(bad.length ? 'XƏTA\n' + bad.join('\n') : '✓ sil / əvəz et (' + n + ' yoxlama)'); process.exit(bad.length ? 1 : 0);
}
