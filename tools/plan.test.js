// Ölçülmüş otaq: divarların həndəsəsi, otağın bağlanması, şkafların divara düzülməsi, toqquşma xəbərdarlıqları
const E = require('../www/js/engine.js');
const S = E.normSettings({});
let bad = 0, seed = 7;
const ok = (c, m, x) => { if (!c) { bad++; if (bad < 25) console.log('■ otaq:', m, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = a => a[Math.floor(rnd() * a.length)];
const near = (a, b, e) => Math.abs(a - b) <= (e || 0.5);

// 1) düzbucaqlı otaq bağlanır, divarlar düz bucaq altındadır, normal otağa baxır
{ const G = E.planGeom(E.normPlan({ walls: [{ L: 4200 }, { L: 3100 }, { L: 4200 }, { L: 3100 }] }));
  ok(G.gap < 0.5, 'düzbucaqlı otaq bağlanmır', G.gap);
  ok(near(G.walls[1].p0[0], 4200) && near(G.walls[2].p0[1], 3100), 'künclərin yeri səhv', G.walls.map(w => w.p0));
  G.walls.forEach(w => { const mid = [w.p0[0] + w.d[0] * w.L / 2 + w.n[0] * 100, w.p0[1] + w.d[1] * w.L / 2 + w.n[1] * 100]; ok(mid[0] > 0 && mid[0] < 4200 && mid[1] > 0 && mid[1] < 3100, w.name + ' divarının normalı otağa baxmır', mid); }); }
// 2) «Otağı bağla» istənilən divar dəstində boşluğu bağlayır
for (let t = 0; t < 300; t++) {
  const n = 3 + Math.floor(rnd() * 5), walls = [];
  for (let i = 0; i < n; i++) walls.push({ L: 1500 + Math.round(rnd() * 4000), ang: pick([90, 90, 90, 135, 120, 270]) });
  const pl = E.normPlan({ walls }), c = E.normPlan(E.planClose(pl)), G = E.planGeom(c);
  if (c.walls[n - 1].L === pl.walls[n - 1].L && c.walls[n - 2].ang === pl.walls[n - 2].ang) continue;   // bağlamaq mümkün olmayan forma (dəyişmədi)
  ok(G.gap < 5, 'otağı bağla işləmədi', { walls: c.walls, gap: G.gap });
}
// 3) çoxbucaqlı kəsişməsi
ok(E.polyHit([[0, 0], [10, 0], [10, 10], [0, 10]], [[5, 5], [15, 5], [15, 15], [5, 15]]), 'kəsişən düzbucaqlılar tapılmadı');
ok(!E.polyHit([[0, 0], [10, 0], [10, 10], [0, 10]], [[10, 0], [20, 0], [20, 10], [10, 10]]), 'toxunan düzbucaqlılar kəsişmə sayıldı');
// 4) təsadüfi otaq və şkaflar: hər şkaf öz divarına arxası ilə söykənir, sıra və boşluqlar dəqiqdir
const kinds = ['base', 'baseDrawers', 'sink', 'wall', 'wallHood', 'tall'];
function proj(walls, cabs, objs) {
  const p = E.normProject({ plan: { on: true, walls, objs: objs || [] }, cabinets: [] }, S);
  cabs.forEach(o => { const c = E.newCabinet(o.k, S); Object.assign(c, o.set || {}); p.cabinets.push(E.normCabinet(c, S)); });
  return p;
}
for (let t = 0; t < 400; t++) {
  const nW = 4, walls = [];
  const A = 2500 + Math.round(rnd() * 3500), B = 2000 + Math.round(rnd() * 3000);
  [A, B, A, B].forEach((L, i) => walls.push({ L, ang: 90, s: rnd() < 0.3 ? 'R' : 'L' }));
  const cabs = []; const nC = 1 + Math.floor(rnd() * 8);
  for (let i = 0; i < nC; i++) cabs.push({ k: pick(kinds), set: { pw: rnd() < 0.1 ? -1 : Math.floor(rnd() * nW), pgap: rnd() < 0.3 ? Math.round(rnd() * 600) : 0, px: Math.round(rnd() * 2000), pz: Math.round(rnd() * 2000), prot: pick([0, 90, 180, 270]) } });
  const p = proj(walls, cabs), R = E.computeLayout(p, S), G = R.geom, cfg = { walls: p.plan.walls, cabs: p.cabinets.map(c => [c.kind, c.pw, c.pgap, c.elev]) };
  ok(R.plan && R.items.length === p.cabinets.length, 'hər şkaf üçün yer yoxdur', cfg);
  const last = {};
  R.items.forEach(it => {
    const c = p.cabinets[it.i];
    if (c.pw < 0) { ok(near(it.x, c.px) && near(it.z, c.pz) && near(it.rot, c.prot * Math.PI / 180, 1e-9), 'ortadakı şkaf öz yerində deyil', cfg); return; }
    const g = G.walls[c.pw], back = [it.world[0], it.world[1]], dist = q => (q[0] - g.p0[0]) * g.n[0] + (q[1] - g.p0[1]) * g.n[1], along = q => (q[0] - g.p0[0]) * g.d[0] + (q[1] - g.p0[1]) * g.d[1];
    ok(back.every(q => near(dist(q), 0)), 'şkafın arxası divarda deyil', Object.assign({ i: it.i }, cfg));
    ok(near(dist(it.world[2]), it.D) && near(dist(it.world[3]), it.D), 'şkafın önü otağa baxmır', Object.assign({ i: it.i }, cfg));
    ok(near(Math.abs(along(back[1]) - along(back[0])), it.W), 'şkafın eni divar boyu deyil', cfg);
    const lo = Math.min(along(back[0]), along(back[1]));
    ok(near(lo, it.s), 'şkafın divardakı yeri səhv', cfg);
    // sıra: eyni divarda, eyni səviyyədə əvvəlki şkafdan sonra (boşluq qədər aralı)
    // sıralar: alt və asma ayrıca; penal (asma zonasına çatan) hər ikisində yer tutur
    const runL = last[c.pw + 'l'] || 0, runU = last[c.pw + 'u'] || 0, tallC = !(it.elev > 0) && it.y1 > p.plan.upY;
    const expOff = (tallC ? Math.max(runL, runU) : it.elev > 0 ? runU : runL) + c.pgap;
    ok(near(it.off, expOff), 'sıra/boşluq səhv', { i: it.i, off: it.off, expOff, cfg });
    if (tallC) last[c.pw + 'l'] = last[c.pw + 'u'] = it.off + it.W; else last[c.pw + (it.elev > 0 ? 'u' : 'l')] = it.off + it.W;
    ok(near(it.s, g.s === 'R' ? g.L - it.off - it.W : it.off), (g.s === 'R' ? 'sağdan' : 'soldan') + ' düzülüş səhv', cfg);
  });
  // sığmırsa xəbərdarlıq olmalıdır
  G.walls.forEach((g, wi) => { const u = Math.max(R.runs[wi].low, R.runs[wi].up); ok((u > g.L + 0.5) === R.warn.some(w => w.startsWith(g.name + ' divarına sığmır')), 'sığmama xəbərdarlığı səhv', { wall: g.name, u, L: g.L }); });
}
// 5) künc: A-nın sonundakı və B-nin başındakı alt şkaflar bir-birinə girir
{ const p = proj([{ L: 1800 }, { L: 2000 }, { L: 1800 }, { L: 2000 }], [{ k: 'base', set: { pw: 0, pgap: 1200 } }, { k: 'base', set: { pw: 1 } }]);
  const R = E.computeLayout(p, S); ok(R.warn.some(w => /bir-birinə girir/.test(w)), 'küncdə toqquşma tapılmadı', R.warn);
  p.cabinets[1].pgap = 600; const R2 = E.computeLayout(p, S); ok(!R2.warn.some(w => /bir-birinə girir/.test(w)), 'boşluq veriləndə də toqquşma deyilir', R2.warn); }
// asma şkaf alt şkafın üstündə — hündürlükcə kəsişmir, toqquşma sayılmır
{ const p = proj([{ L: 3000 }, { L: 3000 }, { L: 3000 }, { L: 3000 }], [{ k: 'base', set: { pw: 0 } }, { k: 'wall', set: { pw: 0 } }]);
  ok(!E.computeLayout(p, S).warn.some(w => /bir-birinə girir/.test(w)), 'asma ilə alt şkaf toqquşma sayıldı'); }
// 6) divardakı obyektlər: pəncərə/kalon xəbərdarlıq, rozetka — məlumat
{ const objs = [{ t: 'window', w: 0, x: 900, y: 850, W: 1200, H: 1400 }, { t: 'socket', w: 0, x: 100, y: 300 }, { t: 'column', w: 1, x: 0, W: 400, D: 400 }];
  const p = proj([{ L: 3000 }, { L: 3000 }, { L: 3000 }, { L: 3000 }], [{ k: 'base', set: { pw: 0 } }, { k: 'tall', set: { pw: 0 } }, { k: 'wall', set: { pw: 0, pgap: 0 } }, { k: 'base', set: { pw: 1 } }], objs);
  const R = E.computeLayout(p, S);
  ok(R.warn.some(w => /№2 şkaf .* pəncərə ilə üst-üstə/.test(w)), 'penal pəncərəyə dəydiyi deyilmədi', R.warn);
  ok(!R.warn.some(w => /^№1 şkaf .* pəncərə/.test(w)), 'alt şkaf pəncərənin altında qaldığı halda xəbərdarlıq', R.warn);
  ok(!R.warn.some(w => /bir-birinə girir/.test(w)), 'penaldan sonrakı asma şkaf penalın üstünə düşdü', R.warn);
  ok(R.warn.some(w => /№4 şkaf .* kalon/.test(w)), 'kalon toqquşması tapılmadı', R.warn);
  ok(R.info.some(w => /Rozetka .* №1 şkafın arxasında/.test(w)) && !R.warn.some(w => /Rozetka/.test(w)), 'rozetka məlumatı səhv', [R.info, R.warn]); }
// pəncərənin altındakı alt şkaf (hündürlükcə çatmır) — xəbərdarlıq yoxdur; eyni yerdə penal — var
{ const objs = [{ t: 'window', w: 0, x: 900, y: 900, W: 1200, H: 1400 }];
  const pA = proj([{ L: 3000 }, { L: 3000 }, { L: 3000 }, { L: 3000 }], [{ k: 'base', set: { pw: 0, pgap: 1000 } }], objs), RA = E.computeLayout(pA, S);
  ok(!RA.warn.some(w => /pəncərə/.test(w)), 'pəncərənin altındakı alt şkafa xəbərdarlıq verildi', RA.warn);
  const pB = proj([{ L: 3000 }, { L: 3000 }, { L: 3000 }, { L: 3000 }], [{ k: 'tall', set: { pw: 0, pgap: 1000 } }], objs), RB = E.computeLayout(pB, S);
  ok(RB.warn.some(w => /pəncərə/.test(w)), 'pəncərənin qarşısındakı penala xəbərdarlıq verilmədi', RB.warn); }
// 8) əllə çəkilmiş nöqtələr: otaq eyni formada qurulur, istiqamətdən asılı olmayaraq A — birinci çəkilən divardır
for (let t = 0; t < 300; t++) {
  // təsadüfi ortoqonal və ya çəp çoxbucaqlı (qabarıq): mərkəz ətrafında bucaqlar üzrə
  const n = 3 + Math.floor(rnd() * 6), cx = rnd() * 3000, cz = rnd() * 3000, base = rnd() * Math.PI * 2, pts = [];
  const angs = Array.from({ length: n }, (_, i) => base + (i + 0.2 + rnd() * 0.6) * 2 * Math.PI / n);
  angs.forEach(a => { const r = 1500 + rnd() * 2500; pts.push([Math.round(cx + r * Math.cos(a)), Math.round(cz + r * Math.sin(a))]); });
  if (rnd() < 0.5) pts.reverse();
  const r = E.planFromPoints(pts, true, { on: true, objs: [] });
  ok(r && r.plan.walls.length === n, 'çəkilmiş otağın divar sayı səhv', { n, got: r && r.plan.walls.length });
  if (!r) continue;
  const G = E.planGeom(r.plan), o = r.origin, back = G.poly.map(q => [q[0] + o[0], q[1] + o[1]]);
  ok(G.gap < 3, 'çəkilmiş otaq bağlanmır', G.gap);
  ok(back.every(q => pts.some(p0 => Math.hypot(p0[0] - q[0], p0[1] - q[1]) < 3)), 'çəkilmiş künclər yerində deyil', { pts, back });
  const A = [back[0], back[1 % n]], f = [pts[0], pts[1]], same = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]) < 3;
  ok((same(A[0], f[0]) && same(A[1], f[1])) || (same(A[0], f[1]) && same(A[1], f[0])), 'A divarı birinci çəkilən divar deyil', { A, f });
  // otaq içəridə: A divarının normalı çoxbucaqlının mərkəzinə baxır
  const w = G.walls[0], m = [w.p0[0] + w.d[0] * w.L / 2, w.p0[1] + w.d[1] * w.L / 2], c = [G.poly.reduce((s2, q) => s2 + q[0], 0) / n, G.poly.reduce((s2, q) => s2 + q[1], 0) / n];
  ok((c[0] - m[0]) * w.n[0] + (c[1] - m[1]) * w.n[1] > 0, 'çəkilmiş otaqda divarın içi çöldədir', { pts });
}
{ const r = E.planFromPoints([[0, 0], [3000, 0], [3000, 2000]], false, {}); ok(r && r.plan.walls.length === 2 && !r.plan.closed && r.plan.walls[0].ang === 90, 'açıq divarlar səhv', r && r.plan.walls); }
{ const r = E.planFromPoints([[0, 0], [20, 0], [3000, 0], [3000, 2000], [0, 2000], [0, 30]], true, {}); ok(r && r.plan.walls.length === 4, 'çox yaxın nöqtələr birləşdirilmədi', r && r.plan.walls); }
// 7) normPlan təsadüfi məlumatla dağılmır, obyekt divara sığır
for (let t = 0; t < 500; t++) {
  const junk = { on: rnd() < 0.5, H: pick([null, -5, 'x', 9999, 2500]), walls: pick([null, [], [{}], Array.from({ length: 1 + Math.floor(rnd() * 20) }, () => ({ L: pick([-1, 0, 50, 3000, 'a', 99999]), ang: pick([0, 90, 400, 'q', 135.55]) }))]),
    objs: Array.from({ length: Math.floor(rnd() * 8) }, () => ({ t: pick(Object.keys(E.PLAN_OBJ).concat(['xx'])), w: pick([-3, -1, 0, 1, 5, 40]), x: pick([-100, 0, 50000, 'z']), W: pick([0, 10, 99999]), H: pick([-1, 0, 500]), y: pick([-1, 99999, 400]) })) };
  let pl; try { pl = E.normPlan(junk); } catch (e) { ok(false, 'normPlan xəta verdi', e.message); continue; }
  ok(pl.walls.length >= 1 && pl.walls.every(w => w.L >= 100 && w.ang >= 5 && w.ang <= 355), 'divarlar normallaşmadı', pl.walls);
  pl.objs.forEach(o => { if (o.w >= 0) ok(o.w < pl.walls.length && o.x >= 0 && o.x + o.W <= pl.walls[o.w].L + 0.5, 'obyekt divardan çıxır', { o, L: pl.walls[o.w] && pl.walls[o.w].L }); ok(o.y >= 0 && o.y <= pl.H, 'obyektin hündürlüyü səhv', o); });
  try { E.planGeom(pl); E.computeLayout(E.normProject({ plan: Object.assign(pl, { on: true }), cabinets: [E.newCabinet('base', S)] }, S), S); } catch (e) { ok(false, 'otaq hesablanmadı', e.message); }
}
// Mağaza rəfləri: divar avtomatik doldurulur — yeni rəflər öz yerində, qapı/pəncərə/şkaflara dəyməzlər, köhnə şkaflar yerindən tərpənmir
{ let sd = 77; const R2 = () => (sd = sd * 16807 % 2147483647) / 2147483647, pk = a => a[Math.floor(R2() * a.length)];
  let nf = 0;
  for (let it = 0; it < 250; it++) {
    const A = 2500 + Math.round(R2() * 6000), B = 2000 + Math.round(R2() * 5000);
    let p = E.normProject({ cabinets: [] }, S);
    p.plan = E.normPlan({ on: true, walls: [{ L: A, ang: 90, s: pk(['L', 'R']) }, { L: B, ang: 90, s: pk(['L', 'R']) }, { L: A, ang: 90, s: pk(['L', 'R']) }, { L: B, ang: 90, s: pk(['L', 'R']) }], closed: true, objs: Array.from({ length: Math.floor(R2() * 4) }, () => ({ t: pk(['door', 'window', 'column', 'radiator', 'socket', 'opening']), w: Math.floor(R2() * 4), x: Math.round(R2() * 2000), W: 300 + Math.round(R2() * 900) })) });
    for (let k = 0; k < Math.floor(R2() * 3); k++) { const c = E.normCabinet(E.newCabinet(pk(['hinged', 'base', 'wall', 'open']), S), S); c.pw = Math.floor(R2() * 4); c.pgap = Math.round(R2() * 1500); p.cabinets.push(c); }
    const before = E.computeLayout(p, S), oldPos = new Map(before.items.map(q => [p.cabinets[q.i].id, [q.wi, Math.round(q.s), Math.round(q.y0)]]));
    const o = { kind: pk(['loft', 'open']), modW: pk([600, 800, 1000, 1200]), H: pk([1800, 2000, 2200]), D: pk([300, 400, 500]), n: 5, equal: R2() < 0.6, gapA: pk([0, 0, 100]), gapB: pk([0, 50]) };
    const wi = Math.floor(R2() * 4), pv = E.planShelfPlan(p, S, wi, o), r = E.planShelfFill(p, S, wi, o);
    if (!r.added.length) { ok(!pv.mods.length, 'rəf düzülmədi', { o, pv }); continue; }
    nf++;
    const L2 = E.computeLayout(r.project, S), g = L2.geom.walls[wi];
    // köhnə şkaflar eyni yerdə
    L2.items.forEach(q => { const c = r.project.cabinets[q.i], op = oldPos.get(c.id); if (op) ok(op[0] === q.wi && Math.abs(op[1] - Math.round(q.s)) <= 1, 'köhnə şkaf yerindən tərpəndi', { name: c.name, op, s: q.s }); });
    // yeni rəflər: plandakı yerdə, divara sığır, öz eni
    const news = L2.items.filter(q => r.added.includes(r.project.cabinets[q.i].id)).sort((x, y) => x.s - y.s);
    ok(news.length === pv.mods.length, 'rəf sayı plana uyğun deyil', [news.length, pv.mods.length]);
    news.forEach((q, k) => { const m = pv.mods[k]; ok(m && Math.abs(q.s - m.s) <= 1 && Math.abs(q.W - m.w) <= 1, 'rəf planlaşdırılan yerdə deyil', { s: q.s, W: q.W, m }); ok(q.s >= (o.gapA || 0) - 1 && q.s + q.W <= g.L - (o.gapB || 0) + 1, 'rəf divardan çıxır', { s: q.s, W: q.W, L: g.L }); ok(Math.abs(q.y1 - q.y0 - o.H) <= 1 && Math.abs(q.D - o.D) <= 1, 'rəfin ölçüsü səhv', q); });
    // yeni rəflərə aid xəbərdarlıq olmamalıdır (toqquşma, obyekt, divara sığmama)
    const nums = news.map(q => '№' + (q.i + 1) + ' şkaf');
    const bad2 = L2.warn.filter(w => nums.some(n => w.includes(n + ' ') || w.endsWith(n)) || (w.startsWith(g.name + ' divarına sığmır') && !before.warn.some(x => x.startsWith(g.name + ' divarına sığmır'))));
    ok(!bad2.length, 'rəflər xəbərdarlıq verir', { o, wi, bad2 });
    // bərabər rejimdə modul eni ±25% daxilində
    if (o.equal) news.forEach(q => ok(q.W >= Math.max(200, o.modW * 0.5) - 1 && q.W <= o.modW * 1.42 + 1, 'bərabər bölgüdə en həddən kənar', { W: q.W, mod: o.modW }));
    if (o.equal) news.forEach(q => { const seg = pv.segs.find(sg => q.s >= sg[0] - 1 && q.s < sg[1]), len = seg[1] - seg[0], k = news.filter(z => z.s >= seg[0] - 1 && z.s < seg[1]).length; [k - 1, k + 1].forEach(k2 => { if (k2 >= 1 && len / k2 >= Math.max(200, o.modW * 0.5)) ok(Math.abs(Math.log(len / k / o.modW)) <= Math.abs(Math.log(len / k2 / o.modW)) + 1e-9, 'bölgü modula ən yaxın deyil', { len, k, k2, mod: o.modW }); }); });
    else news.forEach(q => ok(Math.abs(q.W - o.modW) <= 1, 'sabit en dəyişib', q.W));
  }
  ok(nf > 150, 'az doldurma yoxlandı', nf);
  // konkret: 5 m divar, 1 m-lik 5 rəf (mağaza nümunəsi)
  { let p = E.normProject({ cabinets: [] }, S); p.plan = E.normPlan({ on: true, walls: [{ L: 5000, ang: 90 }, { L: 4000, ang: 90 }, { L: 5000, ang: 90 }, { L: 4000, ang: 90 }], closed: true, objs: [] });
    const r = E.planShelfFill(p, S, 0, { kind: 'open', modW: 1000, H: 2000, D: 400, n: 5, equal: false });
    ok(r.added.length === 5 && r.project.cabinets.every(c => c.W === 1000 && c.D === 400 && c.H === 2000), '5 m divara 5 × 1000 rəf düzülmədi', r.plan.mods);
    const d = E.planShelfFill(p, S, 1, { kind: 'open', modW: 1000, H: 2000, D: 400, n: 5, equal: true, gapA: 0 });
    ok(d.plan.mods.length === 4 && d.plan.mods.every(m => m.w === 1000), '4 m divar səhv', d.plan.mods);
    const r2 = E.planShelfFill(r.project, S, 1, { kind: 'open', modW: 1000, H: 2000, D: 400, n: 5, equal: true });
    ok(r2.plan.segs[0][0] >= 399, 'küncdə qonşu divarın rəfi nəzərə alınmadı', r2.plan.segs); }
  // qapı keçilir
  { let p = E.normProject({ cabinets: [] }, S); p.plan = E.normPlan({ on: true, walls: [{ L: 5000, ang: 90 }, { L: 4000, ang: 90 }, { L: 5000, ang: 90 }, { L: 4000, ang: 90 }], closed: true, objs: [{ t: 'door', w: 0, x: 2000, W: 900 }, { t: 'socket', w: 0, x: 100 }] });
    const pv = E.planShelfPlan(p, S, 0, { kind: 'loft', modW: 1000, H: 2000, D: 400, n: 5, equal: true });
    ok(pv.segs.length === 2 && Math.abs(pv.segs[0][1] - 2000) < 1 && Math.abs(pv.segs[1][0] - 2900) < 1 && pv.mods.every(m => m.s + m.w <= 2000 + 0.5 || m.s >= 2900 - 0.5), 'qapı keçilmədi', pv); }
  // hündürdəki pəncərə alçaq rəfə mane olmur, alçaqdakı olur
  { let p = E.normProject({ cabinets: [] }, S); p.plan = E.normPlan({ on: true, walls: [{ L: 5000, ang: 90 }, { L: 4000, ang: 90 }, { L: 5000, ang: 90 }, { L: 4000, ang: 90 }], closed: true, objs: [{ t: 'window', w: 0, x: 1500, W: 1200, y: 1900, H: 600 }] });
    ok(E.planShelfPlan(p, S, 0, { kind: 'open', modW: 1000, H: 1800, D: 400, n: 5, equal: false }).mods.length === 5, 'yuxarıdakı pəncərə rəfə mane oldu');
    ok(E.planShelfPlan(p, S, 0, { kind: 'open', modW: 1000, H: 2200, D: 400, n: 5, equal: false }).mods.length < 5, 'pəncərə hündür rəfə mane olmadı'); }
  // köhnə rəfləri əvəz et: əl ilə qoyulmuş stelaj (1000×1800) silinir, yeniləri bərabər düzülür; başqa şkaf və başqa divar qalır; təkrar doldurma eyni nəticə
  { let p = E.normProject({ cabinets: [] }, S); p.plan = E.normPlan({ on: true, walls: [{ L: 3600, ang: 90 }, { L: 4000, ang: 90 }, { L: 3600, ang: 90 }, { L: 4000, ang: 90 }], closed: true, objs: [] });
    const lf = E.normCabinet(E.newCabinet('loft', S), S); lf.pw = 0; const hg = E.normCabinet(E.newCabinet('hinged', S), S); hg.pw = 2; const lf2 = E.normCabinet(E.newCabinet('loft', S), S); lf2.pw = 1; p.cabinets.push(lf, hg, lf2);
    const o = { kind: 'loft', modW: 1000, H: 2000, D: 400, n: 5, equal: true, replace: true };
    const pv = E.planShelfPlan(p, S, 0, o); ok(pv.removed === 1 && pv.mods.length === 3 && pv.mods.every(m => m.w === 1083) && Math.abs(pv.segs[0][1] - 3250) < 1, 'köhnə rəf əvəz olunmadı', pv);
    const r = E.planShelfFill(p, S, 0, o), ids = r.project.cabinets.map(c => c.id);
    ok(!ids.includes(lf.id) && ids.includes(hg.id) && ids.includes(lf2.id) && r.project.cabinets.filter(c => c.pw === 0).every(c => c.H === 2000 && c.W === 1083), 'əvəz etmə səhv', r.project.cabinets.map(c => [c.kind, c.pw, c.W, c.H]));
    const r2 = E.planShelfFill(r.project, S, 0, o); ok(r2.project.cabinets.length === r.project.cabinets.length && r2.plan.removed === 3, 'təkrar doldurma rəfləri artırdı', [r2.project.cabinets.length, r.project.cabinets.length]);
    const k = E.planShelfFill(p, S, 0, Object.assign({}, o, { replace: false })); ok(k.project.cabinets.map(c => c.id).includes(lf.id) && k.plan.removed === 0, 'saxla rejimi köhnə rəfi sildi'); }
  // shelfFit
  ok(JSON.stringify(E.shelfFit(5000, { modW: 1000, equal: true })) === JSON.stringify([1000, 1000, 1000, 1000, 1000]) && E.shelfFit(5500, { modW: 1000, equal: false }).length === 5 && E.shelfFit(5500, { modW: 1000, equal: true }).length === 6 && E.shelfFit(5500, { modW: 1000, equal: true }).every(w => w === 916) && E.shelfFit(300, { modW: 1000, equal: true }).length === 0, 'shelfFit səhv', E.shelfFit(5500, { modW: 1000, equal: true }));
}
console.log(bad ? 'ölçülmüş otaq: ' + bad + ' problem' : 'ölçülmüş otaq: problem yoxdur');
process.exitCode = bad ? 1 : 0;
