// Dəzgah dərinliyi və arxada boru boşluğu: dəzgah = boşluq + alt modul + çıxıntı; penal / soyuducu dəzgah dərinliyində; boşluqdan keçən boru modulu kəsmir
const E = require('../www/js/engine.js'), { kitchenChecks } = require('./kitchen-checks.js');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 25) console.log('■ dəzgah:', m); } };
const S = E.normSettings({});
const mk = (o, objs, W) => { const p = E.normProject({ cabinets: [], plan: E.kitchenRoom((W || [4200])[0], (W || [0, 3200])[1] || 3200, 2700) }, S); (objs || []).forEach(q => p.plan.objs.push(q)); p.plan = E.normPlan(p.plan); return E.kitchenApply(p, S, o); };
const z0 = (R, it) => { const g = R.geom.walls[it.wi]; return (it.x - g.p0[0]) * g.n[0] + (it.z - g.p0[1]) * g.n[1]; };
for (const shape of ['line', 'L', 'U']) for (const wtDep of [600, 650, 700]) for (const baseD of [500, 520, 560]) for (const baseM of ['total', 'body']) for (const tallF of ['wt', 'front']) for (const ft of ['built', 'free']) {
  const o = { shape, walls: shape === 'line' ? [0] : shape === 'L' ? [0, 1] : [0, 1, 2], wtDep, baseD, baseM, tallF, penal: { n: 1, W: 450 }, fridge: { type: ft, box: ['side', 'frame'][baseD % 40 ? 1 : 0] }, ant: { on: baseD === 520, depth: 'tall' } }, tag = [shape, wtDep, baseD, baseM, tallF, ft].join(' ');
  const r = mk(o, [], [4600, 3600]); if (!r.ok) { ok(false, tag + ' ' + r.msg); continue; }
  kitchenChecks(r, o, tag, ok, S);
  const D = E.kitDepth(r.plan.o, S), p = r.project, R = E.computePlanLayout(p, S), want = Math.min(wtDep - 20, baseD + (baseM === 'body' ? 21 : 0));
  ok(D.gap === wtDep - 20 - want, tag + ' boşluq ' + D.gap);
  R.items.forEach(it => { const c = p.cabinets[it.i], b = R.builds[it.i]; if (c.elev > 0 || !c.kis) return; const front = z0(R, it) + b.D + b.extF;   // qapının üzü divardan
    if (E.kitchenOf(c) === 'base') ok(Math.abs(front - (wtDep - 20)) < 1.1, tag + ' qapı xətti ' + c.name + ' ' + front); else ok(Math.abs(front - (tallF === 'wt' ? wtDep : wtDep - 20)) < 1.1 || E.kitFridgeD(r.plan.o, 18) > D.tall, tag + ' penal önü ' + c.name + ' ' + front); });
}
// boru (stoyak) boşluqdadır: modul kəsilmir, xəbərdarlıq yoxdur; divara söykənəndə — kəsilir
const pipe = { id: 'b1', t: 'pipe', w: 0, x: 2300, W: 32, D: 30, H: 0, y: 0 };
{ const o = { shape: 'line', walls: [0], fridge: { type: 'none' }, oven: { place: 'none' }, dw: 0 }, a = mk(Object.assign({ wtDep: 600, baseD: 520 }, o), [pipe]), b = mk(o, [pipe]);
  const low = r => r.project.cabinets.filter(c => !(c.elev > 0) && (c.obst || []).length).length; ok(low(a) === 0 && !a.layoutWarn.length, 'boşluqdakı boru modulu kəsdi ' + low(a) + a.layoutWarn); ok(low(b) === 1, 'divara söykənən modul kəsilməlidir ' + low(b)); }
// rejim yoxdur: alt modul divara söykənir (boşluq 0), dərinlik dəyişmir
{ const a = mk({ shape: 'L', walls: [0, 1] }); ok(a.project.cabinets.every(c => c.elev > 0 ? c.bgap === undefined : c.bgap === 0) && a.project.cabinets.filter(c => E.kitchenOf(c) === 'base').every(c => c.D === 550), 'köhnə rejim dəyişib');
  const kit = Object.assign({}, a.project.kit, { wtDep: 650, baseD: 520 }), q = E.kitchenRetune(a.project, S, E.normKitchen(kit), { kit: a.project.kit, plan: a.project.plan }); ok(q.ok && q.project.cabinets.filter(c => c.kis && E.kitchenOf(c) === 'base').every(c => c.D === 520 && c.bgap === 110), 'qurulmuş mətbəxə tətbiq olunmur ' + q.mode);
  const WP = E.worktopPlan(q.project, S); ok(WP.runs.every(x => x.D === 650), 'dəzgah 650 deyil'); ok(E.computePlanLayout(q.project, S).warn.length === 0, 'toqquşma');
  const j = JSON.parse(JSON.stringify(q.project)), k = E.normProject(j, S); ok(JSON.stringify(k.cabinets.map(c => [c.D, c.bgap])) === JSON.stringify(q.project.cabinets.map(c => [c.D, c.bgap])), 'saxlanıb açılanda itir');
  // bir modul: dərinlik ↔ boşluq
  const c = k.cabinets.find(x => x.krole === 'sink'), W0 = E.build(c, S).worktop.D; E.kitGapDepth(c, { gap: 60 }); ok(c.D === 570 && c.bgap === 60, 'boşluq 60'); E.kitGapDepth(c, { D: 480 }); ok(c.D === 480 && c.bgap === 150 && E.build(E.normCabinet(c, S), S).worktop.D === W0, 'dərinlik 480'); }
console.log(bad ? 'dəzgah dərinliyi: ' + bad + ' problem (' + n + ' yoxlama)' : 'dəzgah dərinliyi: problem yoxdur (' + n + ' yoxlama)'); process.exit(bad ? 1 : 0);
