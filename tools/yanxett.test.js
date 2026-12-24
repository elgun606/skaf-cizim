// Görünən yanda birləşmə xətti: tapılır, məsləhət verilir, bir parça panel / ortaq yan; yer, kəsim, yığım, yadda saxlama
const E = require('../www/js/engine.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 30) console.log('■ yan xətt:', m); } };
const S = E.normSettings({}), J = x => JSON.stringify(x), area = p => E.cutList(p, S, false).groups.reduce((a, g) => a + g.area, 0);
const body = p => { const L = E.computePlanLayout(p, S), m = {}; L.items.forEach(q => { const b = L.builds[q.i]; m[p.cabinets[q.i].id] = Math.round((q.s + (b.xl || 0)) * 2) / 2; }); return m; };
const kit = (sh, w, o, W, D) => { const p = E.normProject({ cabinets: [], plan: E.kitchenRoom(W || 4200, D || 3600, 2700) }, S), r = E.kitchenApply(p, S, Object.assign({ shape: sh, walls: w, ant: { on: true } }, o)); return r.ok ? r.project : null; };
let found = 0, joined = 0, L = 0;
for (const [sh, w] of [['line', [0]], ['L', [0, 1]], ['U', [0, 1, 2]]]) for (const o of [{}, { extra: { panel: false } }, { penal: { n: 1, W: 450 } }, { ant: { on: true, depth: 'tall' } }, { ant: { on: true, handle: 'push' }, wtDep: 600, baseD: 520 }]) for (const len of [3300, 4200]) {
  const p = kit(sh, w, Object.assign({ runs: w.map((q, k) => (k === w.length - 1 || !k ? len - 900 : 0)) }, o), len, len - 400); if (!p) continue; const t = [sh, J(o), len].join(' '), Q = E.sideSeams(p, S); L++;
  Q.forEach(q => { found++; ok(q.ids.length > 1 && q.L > 0 && (q.rec || q.why), t + ' boş məsləhət ' + J(q)); if (q.st !== 'sep') return;
    const b0 = body(p), P0 = p.cabinets.map(c => E.build(c, S));
    if (q.can.panel) { const r = E.seamSet(p, S, q, 'panel'); ok(r.ok, t + ' panel: ' + r.msg); if (r.ok) { const k = q.side, c = r.project.cabinets.find(x => x.id === q.ids[0]), b = E.build(c, S), pn = b.parts.filter(x => x.key === 'side:' + k);
      ok(pn.length === 1 && Math.abs(pn[0].L - q.L) < 0.6 && Math.abs(pn[0].box.sy - q.L) < 0.6, t + ' panelin boyu ' + (pn[0] || {}).L + ' ≠ ' + q.L); q.ids.slice(1).forEach(id => ok(!E.build(r.project.cabinets.find(x => x.id === id), S).parts.some(x => x.key === 'side:' + k), t + ' üstdə ikinci panel'));
      const b1 = body(r.project); ok(Object.keys(b0).every(id => Math.abs(b0[id] - b1[id]) < 0.6), t + ' korpus yerindən oynadı'); ok(!r.warn.length, t + ' xəbərdarlıq ' + r.warn);
      ok(E.assemblyPlan(b, S).key.some(x => /bir parça/.test(x)) && E.assemblyPlan(b, S).steps.some(x => x.notes.some(y => /BİR PARÇADIR/.test(y))), t + ' yığımda yoxdur');
      ok(E.kitMount(r.project, S).walls.some(x => x.seams.length), t + ' montajda yoxdur');
      const s2 = E.sideSeams(r.project, S).find(x => x.ids[0] === q.ids[0] && x.side === k); ok(s2 && s2.st === 'panel', t + ' vəziyyət');
      const ld = E.normProject(JSON.parse(J(r.project)), S); ok(J(ld.cabinets.map(x => [x.oneSide, x.sideUp, x.sideCov])) === J(r.project.cabinets.map(x => [x.oneSide, x.sideUp, x.sideCov])), t + ' yadda qalmır');
      // hündürlük dəyişir → panel uyğunlaşır; dərinlik pozulur → panellər ayrılır
      const u = ld.cabinets.find(x => x.id === q.ids[q.ids.length - 1]); u.H -= 40; E.seamSync(ld, S); ok(Math.abs(E.build(ld.cabinets.find(x => x.id === q.ids[0]), S).parts.find(x => x.key === 'side:' + k).L - q.L + 40) < 0.6, t + ' hündürlük yenilənmir');
      u.D -= 50; E.seamSync(ld, S); ok(!ld.cabinets.some(x => x.id === q.ids[0] && (x.sideUp || {})[k]) && E.build(u, S).parts.some(x => x.key === 'side:' + k), t + ' dərinlik fərqli — ayrılmır');
      const z = E.seamSet(r.project, S, s2, 'sep'); ok(z.ok && !z.project.cabinets.some(x => q.ids.includes(x.id) && ((x.sideUp || {})[k] || (x.sideCov || {})[k])) && E.sideSeams(z.project, S).find(x => x.ids[0] === q.ids[0] && x.side === k).user, t + ' ayrılmır');
      if (s2.can.join) { const j = E.seamSet(r.project, S, s2, 'join'); ok(j.ok && j.project.cabinets.length === p.cabinets.length - 1 && j.project.cabinets.some(x => x.kantJ), t + ' paneldən ortaq yana ' + j.msg); } } }
    if (q.can.join) { joined++; const r = E.seamSet(p, S, q, 'join'); ok(r.ok, t + ' ortaq: ' + r.msg); if (r.ok) { const s2 = E.sideSeams(r.project, S).find(x => x.ids[0] === q.ids[0] && x.side === q.side); ok(s2 && s2.st === 'join', t + ' ortaq vəziyyət'); if (s2) { const z = E.seamSet(r.project, S, s2, 'sep'); ok(z.ok && z.project.cabinets.length === p.cabinets.length, t + ' ortaq geri'); const y = E.seamSet(r.project, S, s2, 'panel'); ok(y.ok, t + ' ortaqdan panelə ' + y.msg); } } } });
  const all = E.seamAll(p, S); ok(!E.sideSeams(all.project, S).some(x => x.st === 'sep' && x.rec), t + ' hamısı: qalan var');
}
ok(found > 10 && joined > 3, 'az tapıldı ' + found + ' ' + joined);
// qurucu seçimi: bir parça; söndürəndə qayıdır
{ const a = kit('line', [0], { runs: [3300], extra: { seam: 'panel' } }, 4200), q = E.sideSeams(a, S); ok(q.every(x => x.st === 'panel' || !x.can.panel), 'qurucu: ' + J(q.map(x => x.st)));
  const r = E.kitchenRetune(a, S, Object.assign({}, a.kit, { extra: Object.assign({}, a.kit.extra, { seam: 'ask' }) })); ok(r.ok && !r.project.cabinets.some(c => c.sideUp || c.sideCov), 'qurucu geri'); }
// ayrıca qutu antresollu şkaf (qarderob) — plansız layihə
{ const c = E.normCabinet(Object.assign(E.newCabinet('wardrobe', S), { W: 1200, H: 2600, D: 600, antresol: 450, antMode: 'box' }), S), p = E.normProject({ cabinets: [c] }, S), q = E.sideSeams(p, S); ok(q.length === 1 && q[0].box && q[0].rec === 'join', 'qutu antresol ' + J(q)); const r = E.seamSet(p, S, q[0], 'join'); ok(r.ok && !E.sideSeams(r.project, S).length, 'qutu birləşmədi'); ok(E.sideSeams(E.seamSet(p, S, q[0], 'sep').project, S)[0].user, 'qutu ayrı qalsın'); }
// köhnə layihədə heç nə dəyişmir
{ const p = kit('L', [0, 1], { runs: [3000, 2600] }); const a = area(p); E.seamSync(p, S); ok(area(p) === a && !p.cabinets.some(c => c.sideUp), 'öz-özünə dəyişdi'); }
console.log((bad ? 'yan xətt: ' + bad + ' problem' : 'yan xətt: problem yoxdur') + ' (' + n + ' yoxlama, ' + L + ' mətbəx, ' + found + ' xətt)'); process.exit(bad ? 1 : 0);
