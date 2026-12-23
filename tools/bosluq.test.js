// Divar boşluğu (sol / sağ), dekor plankalar, üst modul + antresol ortaq yanlarla, modul adları (hərf + nə olduğu)
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('■ boşluq / planka:', m); } };
const mk = (o, A, B) => { const p = E.normProject({ cabinets: [] }, S); p.plan = E.kitchenRoom(A || 4200, B || 3300, 2700); return E.kitchenApply(p, S, E.normKitchen(o)).project; };
const pos = p => new Map(E.computePlanLayout(p, S).items.map(q => [p.cabinets[q.i].id, [q.s, q.s + q.W]])), hits = p => E.kitCollide(p, S).filter(w => /divara dəyir/.test(w.msg)).length, warn = p => E.computePlanLayout(p, S).warn.length;
const same = (a, b, skip, t) => { const A = pos(a); pos(b).forEach((v, id) => { const u = A.get(id); if (u && !skip.includes(id)) ok(Math.abs(u[0] - v[0]) < 1 && Math.abs(u[1] - v[1]) < 1, t + ': modul oynadı ' + u + ' → ' + v); }); ok(!warn(b), t + ': plan xəbərdarlığı'); };
for (const sh of [{ shape: 'line', walls: [0] }, { shape: 'L', walls: [0, 1] }, { shape: 'U', walls: [0, 1, 2] }]) for (const join of ['sep', 'side']) {
  const t = sh.shape + '/' + join, o = Object.assign({ ant: { on: true, H: 0, join } }, sh), p = mk(o); ok(!hits(p), t + ': 50 mm-də qapı divara dəyir');
  ok(E.normKitchen({}).wallGapL === 50 && E.normKitchen({ wallGap: 0 }).wallGapR === 0, 'divar boşluğu standartı');
  // sol / sağ ayrıca
  const q0 = mk(Object.assign({ wallGapL: 20, wallGapR: 80 }, o)), L = E.computePlanLayout(q0, S), lo = L.items.filter(x => x.wi === 0).map(x => q0.cabinets[x.i]).find(c => c.trim && c.trim.l); ok(!lo || lo.trim.l === 20, t + ': sol 20 deyil ' + (lo && lo.trim.l));
  // ortaq yan: bir parça yanlar, ayrı qapılar, qonşu antresollarla bir xətt; ayır / birləşdir
  const J = p.cabinets.filter(c => c.kantJ); ok(join === 'side' ? J.length > 2 : !J.length, t + ': ortaq yan sayı ' + J.length);
  J.forEach(c => { const b = E.build(c, S), sd = b.parts.filter(x => x.name === 'Yan panel'), d = b.parts.filter(x => x.group === 'door'), a = d.filter(x => /^Antresol/.test(x.name)), u = d.filter(x => !/^Antresol/.test(x.name));
    ok(sd.length === 2 && sd.every(x => Math.abs(x.L - c.H) < 1), t + ': yan panel bütöv deyil'); ok(a.length && u.length, t + ': qapılar ayrı deyil');
    if (a.length && u.length) ok(Math.abs((a[0].box.y + u[0].box.y + u[0].box.sy) / 2 + c.elev - 2200) < 1.1, t + ': antresol xətti 2200 deyil ' + ((a[0].box.y + u[0].box.y + u[0].box.sy) / 2 + c.elev)); });
  ok(!E.doorCheck(p, S).some(d => d.issues.some(x => /bir xəttdə deyil/.test(x.msg))), t + ': qapı xətti xəbərdarlığı');
  const s1 = E.kitAntJoin(p, S, [], join === 'sep'), s2 = s1.ok && E.kitAntJoin(s1.project, S, [], join === 'side'); ok(s1.ok && s2.ok, t + ': ayır / birləşdir ' + s1.msg); if (s1.ok) same(p, s1.project, [], t + ' dəyişdi'); if (s2.ok) { same(p, s2.project, [], t + ' geri'); ok(s2.project.cabinets.filter(c => c.kantJ).length === J.length, t + ': geri sayı'); }
  // divar kənarı: qurulmuş mətbəxdə
  for (const g of [0, 20, 80, 50]) { const r = E.kitWallGapSet(p, S, 0, 'L', g); ok(r.ok, t + ': kənar ' + g + ' ' + r.msg); if (r.ok) { ok(!warn(r.project), t + ': kənar ' + g + ' xəbərdarlıq'); ok(E.kitGaps(r.project, S).filter(x => x.wi === 0 && x.side === 'L' && x.near === 'wall').every(x => Math.abs((x.plank ? x.plank.w : 0) + x.mm - g) < 1), t + ': kənar ölçüsü ' + g); } }
  // planka: dəyiş, sil, doldur, iki modul arası
  const G = E.kitGaps(p, S), g = G.find(x => x.plank && x.near === 'wall'); ok(g, t + ': divar plankası yoxdur');
  if (g) { const r = E.kitPlank(p, S, g.id, g.side, { w: 50, h: 400, y: 30, n: 2 }), x = E.kitGaps(r.project, S).find(v => v.id === g.id && v.side === g.side).plank; ok(x.h === 400 && x.n === 2 && x.t === 36, t + ': planka ölçüsü ' + JSON.stringify(x)); ok(E.cutList(r.project, S, false).total === E.cutList(p, S, false).total + 1, t + ': ikinci qat kəsimdə yoxdur');
    const d = E.kitPlank(p, S, g.id, g.side, { w: 0 }), e = E.kitGaps(d.project, S).find(v => v.id === g.id && v.side === g.side); ok(e && !e.plank && e.mm === g.plank.w, t + ': silinəndə boşluq'); same(p, d.project, [g.id], t + ' sil'); const f = E.kitPlankAll(d.project, S, { max: 300 }); ok(f.ok && f.n === 1, t + ': doldur'); if (f.ok) same(p, f.project, [], t + ' doldur'); }
  const R = E.computePlanLayout(p, S).items.filter(q => q.wi === 0 && q.y0 < 300).sort((a, b) => a.s - b.s), i = R.findIndex((q, k) => R[k + 1] && ['base', 'drawers'].includes(p.cabinets[q.i].krole) && Math.abs(q.s + q.W - R[k + 1].s) < 1);
  if (i >= 0) { const a = p.cabinets[R[i].i], b = p.cabinets[R[i + 1].i], r = E.kitBetween(p, S, b.id, a.id); ok(r.ok, t + ': iki modul arası ' + r.msg); if (r.ok) { const k = E.kitPlank(p, S, r.id, r.side, { w: 40 }); ok(k.ok && k.narrowed && (k.project.cabinets.find(c => c.id === r.id).trim[r.side === 'R' ? 'r' : 'l']) === 40, t + ': ara planka'); if (k.ok) same(p, k.project, [a.id, b.id], t + ' ara'); } }
  ok(!E.kitBetween(p, S, p.cabinets[0].id, p.cabinets[0].id).ok, t + ': eyni modul');
  // adlar: hərf təkrarsız, plitə və moyka yazılır; saxlayıb açanda eynidir
  const T = E.cabTags(p, S), l = T.map(x => x.l); ok(l.every(Boolean) && new Set(l).size === l.length, t + ': hərflər'); ['moyka', 'plitə'].forEach(w => ok(T.some(x => x.full.toLowerCase().includes(w)), t + ': ad yoxdur ' + w));
  const p2 = E.normProject(JSON.parse(JSON.stringify(p)), S); ok(JSON.stringify(E.cutList(p2, S, false).total) === JSON.stringify(E.cutList(p, S, false).total) && p2.cabinets.filter(c => c.kantJ).length === J.length, t + ': saxlayıb açanda dəyişdi');
}
console.log(bad.length ? 'boşluq / planka: ' + bad.length + ' problem' : 'boşluq / planka: problem yoxdur (' + n + ' yoxlama)'); process.exit(bad.length ? 1 : 0);
