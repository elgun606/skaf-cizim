// Mətbəxin real ölçüləri: qapıların bir xətdə olması, zazorlar, tutacaq yeri, səthin çıxıntısı və kəsikləri, səviyyələr, aspirator məsafəsi
const E = require('../www/js/engine.js'), S = E.normSettings({}), bad = []; let n = 0, K = 0; const ok = (c, m) => { n++; if (!c) bad.push(m); };
const seg = (a, b, c, d) => Math.min(b, d) - Math.max(a, c), near = (a, b, t) => Math.abs(a - b) <= (t || 0.6);
for (const shape of ['line', 'L', 'U']) for (const [A, B] of [[3600, 3000], [4210, 3370], [3050, 4400]]) for (const dep of [0, 600]) for (const G of [0, 35]) for (const fr of ['built', 'free']) for (const gas of [true, false]) {
  const T = [shape, A + '×' + B, 'dəzgah ' + dep, 'qola ' + G, fr, gas ? 'qaz' : 'elektrik'].join(' '), o = E.normKitchen(Object.assign(JSON.parse(JSON.stringify(E.KIT_DEF)), { shape, walls: shape === 'U' ? [0, 1, 2] : shape === 'L' ? [0, 1] : [0], wtDep: dep, baseD: dep ? 520 : 550, dw: 600, gola: { on: G > 0, G: G || 30 } }));
  o.fridge.type = fr; o.hob.gas = gas; o.ant.on = G > 0; if (!gas) { o.hood.clr = 600; }
  const r = E.kitchenApply({ cabinets: [], plan: E.normPlan(E.kitchenRoom(A, B, 2700)) }, S, E.normKitchen(o)); if (!r.ok) continue; K++;
  const p = r.project, L = E.computePlanLayout(p, S), GW = L.geom.walls, F = [];
  L.items.forEach(it => { const c = p.cabinets[it.i], b = E.build(c, S), g = GW[it.wi]; if (!g) return; const cs = Math.cos(it.rot), sn = Math.sin(it.rot), W = (x, z) => { const X = it.x + cs * x + sn * z - g.p0[0], Z = it.z - sn * x + cs * z - g.p0[1]; return [X * g.d[0] + Z * g.d[1], X * g.n[0] + Z * g.n[1]]; };
    b.parts.forEach(q => { if (!q.box) return; if (/^Arxa divar/.test(q.name) && E.wtOf(c) && !E.isCornerKind(c.kind)) ok(W(q.box.x, q.box.z)[1] > -0.6, T + ' ' + c.name + ': arxalıq divara girir');
      if (E.isCornerKind(c.kind) || !/^Qapı$|^Siyirmə fasadı/.test(q.name)) return; const a = W(q.box.x, q.box.z), d = W(q.box.x + q.box.sx, q.box.z + q.box.sz), f = { c, q, wi: it.wi, s0: Math.min(a[0], d[0]), s1: Math.max(a[0], d[0]), n: Math.max(a[1], d[1]), y0: it.y0 + q.box.y, y1: it.y0 + q.box.y + q.box.sy, low: E.wtOf(c) > 0, alu: q.box.sz !== 18 }; F.push(f);
      const h = q.handle; if (h && h.m && !h.m.none && !h.m.edge && !h.m.full) { const e = h.orient === 'v' ? [h.u, q.box.sx - h.u] : [h.v, q.box.sy - h.v], l = h.orient === 'v' ? [h.v - h.len / 2, q.box.sy - h.v - h.len / 2] : [h.u - h.len / 2, q.box.sx - h.u - h.len / 2]; ok(Math.min(...e) >= 30 && Math.min(...l) >= 10, T + ' ' + c.name + ': tutacaq kənara çox yaxındır'); if (q.hinge === 'L' || q.hinge === 'R') if (h.orient === 'v') ok((q.hinge === 'L') === (h.u > q.box.sx / 2), T + ' ' + c.name + ': tutacaq petlə tərəfdədir'); } }); 
    if (c.elev > 0 && E.kitRoleOf(c) === 'wall') ok(near(c.elev, p.kit.wt + p.kit.upper.gap, 1) && near(c.elev + c.H - (c.kantJ ? c.antresol : 0), p.kit.wt + p.kit.upper.gap + p.kit.upper.H, 30), T + ' ' + c.name + ': üst modulun səviyyəsi ' + c.elev); });
  const low = F.filter(f => f.low), WP = E.worktopPlan(p, S);
  GW.forEach((g, wi) => { const q = low.filter(f => f.wi === wi), ns = q.map(f => f.n); if (q.length) ok(Math.max(...ns) - Math.min(...ns) < 0.6, T + ' ' + wi + '-ci divarda alt qapılar bir xətdə deyil: ' + Math.min(...ns) + '–' + Math.max(...ns));
    const w = WP.runs.find(x => x.wi === wi); if (w && q.length) ok(near(w.D - Math.max(...ns), 20), T + ' səthin çıxıntısı ' + (w.D - Math.max(...ns))); });
  WP.runs.forEach(w => w.cuts.forEach(c => { ok(c.front >= 50, T + ' ' + c.t + ' kəsiyinin önü ' + c.front); ok(w.D - c.front - c.d >= 30, T + ' ' + c.t + ' kəsiyinin arxası ' + (w.D - c.front - c.d)); }));
  F.forEach(f => { const v = F.filter(g => g.c === f.c && g !== f && seg(g.s0, g.s1, f.s0, f.s1) > 5 && g.y0 > f.y1 - 1).sort((a, b) => a.y0 - b.y0)[0];
    if (f.low && !v) ok(near(E.cabTop(f.c) - E.wtOf(f.c) - (f.c.gola || 0) - f.y1, f.c.gola ? 1.5 : 4) || (f.c.kapp || []).some(k => k.t === 'oven'), T + ' ' + f.c.name + ': səthin altındakı ara');
    const r2 = F.filter(g => g.wi === f.wi && g !== f && g.low === f.low && seg(g.y0, g.y1, f.y0, f.y1) > 20 && g.s0 > f.s1 - 1).sort((a, b) => a.s0 - b.s0)[0];
    F.forEach(g => { if (g !== f && g.wi === f.wi) ok(!(seg(g.s0, g.s1, f.s0, f.s1) > 0.6 && seg(g.y0, g.y1, f.y0, f.y1) > 0.6 && Math.abs(g.n - f.n) < 18), T + ' fasadlar üst-üstə: ' + f.c.name + ' / ' + g.c.name); });
    if (r2 && r2.c === f.c) ok(near(r2.s0 - f.s1, 3), T + ' ' + f.c.name + ': iki qapının arası ' + (r2.s0 - f.s1)); });
}
// aspiratorun real altı (modulun altından 40 mm) qazda 650, elektrikdə 550 mm-dən alçaqdırsa — xəbərdarlıq var
[[true, 'clr', 700, 600, false], [true, 'clr', 650, 600, true], [true, 'line', 650, 600, true], [true, 'line', 700, 700, false], [false, 'clr', 600, 600, false], [false, 'line', 600, 550, true]].forEach(([gas, align, clr, gap, want]) => { const o = JSON.parse(JSON.stringify(E.KIT_DEF)); Object.assign(o, { shape: 'line', walls: [0] }); o.hob.gas = gas; o.hood = Object.assign(o.hood, { align, clr }); o.upper.gap = gap;
  const r = E.kitchenApply({ cabinets: [], plan: E.normPlan(E.kitchenRoom(4200, 3000, 2700)) }, S, E.normKitchen(o)), w = r.plan.warn.concat(r.plan.info).some(m => /[Aa]spirator.*plitədən/.test(m)); ok(w === want, 'aspirator xəbərdarlığı ' + [gas ? 'qaz' : 'elektrik', align, clr, gap, w].join(' ')); });
ok(K > 40, 'az mətbəx quruldu: ' + K);
if (bad.length) { console.log('✗ ' + bad.length + ' / ' + n); bad.slice(0, 20).forEach(m => console.log(m)); process.exit(1); } console.log('✓ mətbəx ölçüləri: ' + K + ' mətbəx, ' + n + ' yoxlama');
