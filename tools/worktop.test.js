// Mətbəx səthi: divar boyu bir parça, künc birləşməsi, uzun sıra hissələrə, moyka / plitə kəsikləri, listlər, hesab
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 25) console.log('■ mətbəx səthi:', m); } };
const S = E.normSettings({});
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const maxL = Math.max(...S.worktop.stock);
function check(proj, o, tag, S1) {
  const SS = S1 || S, r = E.kitchenApply(proj, SS, o); if (!r.ok) return null;
  const p = r.project, w = E.worktopPlan(p, SS), R = E.computePlanLayout(p, SS), G = R.geom;
  const wcabs = R.items.filter(it => { const c = p.cabinets[it.i]; return !(c.elev > 0) && c.worktop && c.worktop.on; });
  if (!wcabs.length) { ok(!w, tag + ' səthsiz mətbəxdə plan var'); return null; }
  ok(w && w.runs.length, tag + ' səth planı yoxdur'); if (!w) return null;
  // 1) hər səthli şkaf öz divarındakı sıranın içindədir (küncdə söykənən tərəfin D zolağı çıxmaqla)
  wcabs.forEach(it => { if (it.wi < 0) { ok(w.runs.some(q => q.island), tag + ' ada səthi yoxdur'); return; }
    const g = G.walls[it.wi], ts = it.world.map(P => (P[0] - g.p0[0]) * g.d[0] + (P[1] - g.p0[1]) * g.d[1]), a = Math.max(0, Math.min(...ts)), b = Math.min(g.L, Math.max(...ts));
    const rs = w.runs.filter(q => q.wi === it.wi), cov = rs.reduce((s, q) => s + Math.max(0, Math.min(b, q.a + q.len) - Math.max(a, q.a)), 0), D = Math.max(...rs.map(q => q.D), 0);
    ok(cov >= b - a - D - 1, tag + ' şkaf (' + p.cabinets[it.i].name + ') səthsiz qalıb: ' + Math.round(cov) + ' / ' + Math.round(b - a)); });
  // 2) eyni divarda sıralar üst-üstə düşmür; hissələr sıranı tam tutur; hər hissə listdən qısadır
  w.runs.forEach((q, i) => { w.runs.forEach((q2, j) => { if (j > i && q.wi >= 0 && q2.wi === q.wi) ok(q.a + q.len <= q2.a + 0.5 || q2.a + q2.len <= q.a + 0.5, tag + ' ' + q.wall + ' sıraları üst-üstə'); });
    ok(Math.abs(q.pieces.reduce((s, pc) => s + pc.len, 0) - q.len) <= 1, tag + ' ' + q.wall + ' hissələrin cəmi ≠ sıra');
    q.pieces.forEach(pc => ok(pc.len <= maxL && pc.len >= 150, tag + ' ' + q.wall + ' hissə ' + pc.len));
    ok(q.joints.filter(j => j.t === 'straight').length === q.pieces.length - 1, tag + ' ' + q.wall + ' düz birləşmə sayı');
    // birləşmə kəsiyə 150 mm-dən yaxın deyil; kəsiklər hissənin və səthin içində
    q.joints.filter(j => j.t === 'straight').forEach(j => q.cuts.forEach(c => ok(j.at <= c.at - c.w / 2 - 149 || j.at >= c.at + c.w / 2 + 149, tag + ' ' + q.wall + ' birləşmə kəsiyə yaxın: ' + j.at + ' / ' + c.at)));
    q.pieces.forEach(pc => pc.cuts.forEach(c => ok(c.at - c.w / 2 >= -1 && c.at + c.w / 2 <= pc.len + 1 && c.front >= 0 && c.front + c.d <= pc.D + 1, tag + ' ' + q.wall + ' kəsik hissədən çıxır: ' + JSON.stringify(c) + ' len ' + pc.len)));
    if (q.island) ok(q.endA === 'free' && q.endB === 'free', tag + ' adanın ucları açıq deyil'); });
  // 3) künc: iki divarın sırası küncdə görüşürsə — yalnız biri küncə qədər gedir
  w.runs.forEach(A => { if (A.island) return; const Bq = w.runs.find(q => q.wi === (A.wi + 1) % G.walls.length && !q.island && q.a < 700);
    if (!Bq || A.a + A.len < G.walls[A.wi].L - 700) return;
    const aFull = A.a + A.len >= G.walls[A.wi].L - 1, bFull = Bq.a <= 1;
    // künc kvadratında şkaf yoxdursa (məs. küncdə boru) — səth də yoxdur; varsa — yalnız bir tərəf küncə gedir
    if (!aFull && !bFull) return;
    const D = Math.min(A.D, Bq.D), touch = A.a + A.len >= G.walls[A.wi].L - Bq.D - 1 && Bq.a <= A.D + 1;
    ok(!(aFull && bFull), tag + ' künc ' + A.wall + '/' + Bq.wall + ': ikisi də küncə gedir (üst-üstə)');
    if (touch) ok(A.endB === 'corner' || Bq.endA === 'corner', tag + ' künc birləşməsi yazılmayıb'); });
  // 4) kəsiklər = moyka + plitə sayı
  const nCut = p.cabinets.reduce((s, c) => s + (c.kapp || []).filter(q => q.t === 'sink' || q.t === 'hob').length, 0);
  ok(w.cuts === nCut, tag + ' kəsik sayı ' + w.cuts + ' ≠ ' + nCut);
  // 5) listlər: hər hissə bir listdə; list uzunluğu standartdan; sığır
  const all = w.sheets.flatMap(q => q.pieces); ok(all.length === w.pieces.length && w.pieces.every(pc => all.filter(x => x === pc).length === 1), tag + ' hissə listə düşmədi və ya iki dəfə');
  w.sheets.forEach(q => { const used = q.pieces.reduce((s, pc) => s + pc.len + SS.worktop.kerf, 0) - SS.worktop.kerf; ok(SS.worktop.stock.includes(q.L) && used <= q.L + 0.5 && q.waste === Math.max(0, Math.round(q.L - used)), tag + ' list ' + q.L + ' istifadə ' + used);
    ok(!SS.worktop.stock.some(L => L < q.L && L >= used - 0.5), tag + ' daha qısa list kifayət edirdi: ' + q.L + ' / ' + used); q.pieces.forEach(pc => ok(pc.D <= q.D + 0.5, tag + ' hissə listdən enlidir')); });
  // 6) plintus: divar sıraları + divara / penala söykənən uclar
  const pl = w.runs.filter(q => !q.island).reduce((s, q) => s + q.len + ['endA', 'endB'].filter(e => q[e] === 'wall' || q[e] === 'tall').length * q.D, 0);
  ok(Math.abs(pl - w.plinth) <= 2, tag + ' plintus ' + w.plinth + ' ≠ ' + pl);
  ok(w.caps === w.runs.reduce((s, q) => s + ['endA', 'endB'].filter(e => q[e] === 'free').length, 0), tag + ' uc qapaqları');
  // 7) hesab: listlər, kəsiklər, birləşmələr — köhnə metr sətri yoxdur
  const cut = E.cutList(p, SS, false), co = E.costing(p, SS, cut, E.nestAll(cut, SS)), L = n => co.hwl.filter(l => l.name.startsWith(n));
  if (SS.worktop.bill === 'm') ok(L('Mətbəx səthi ').length && !L('Mətbəx səthi (list)').length, tag + ' metr hesabı');
  else { ok(L('Mətbəx səthi (list)').reduce((s, l) => s + l.q, 0) === w.sheets.length, tag + ' hesabda list sayı'); ok(L('Mətbəx səthi (list)').every(l => Math.abs(l.unit - SS.hw.worktopM * parseInt(l.name.match(/(\d+)×/)[1], 10) / 1000 * (/×(\d+)×/.exec(l.name)[1] > 600 ? /×(\d+)×/.exec(l.name)[1] / 600 : 1)) < 0.02), tag + ' list qiyməti'); }
  ok(!L('Mətbəx səthi (stoleşnitsa) 38 mm').length, tag + ' köhnə metr sətri qalıb');
  ok((L('Səthdə kəsik (moyka')[0] || { q: 0 }).q === w.cuts && (L('Səthdə kəsik (kolon')[0] || { q: 0 }).q === (w.notches || 0) && (L('Səth birləşməsi')[0] || { q: 0 }).q === w.joints, tag + ' kəsik / birləşmə hesabda');
  ok(co.wtp === w || JSON.stringify(co.wtp.runs) === JSON.stringify(w.runs), tag + ' hesabdakı səth planı fərqlidir');
  return { r, w, co };
}
// --- düz mətbəx 6 m: iki hissə, birləşmə şkafların sərhədində
{ const x = check({ cabinets: [], plan: E.kitchenRoom(6000, 3000, 2700) }, { shape: 'line', walls: [0] }, 'düz 6000');
  const q = x.w.runs[0]; ok(q.pieces.length === 2 && q.joints.length === 1, 'düz 6000: 2 hissə olmalıdır');
  const R = E.computePlanLayout(x.r.project, S), edges = R.items.filter(it => it.wi === 0 && !(x.r.project.cabinets[it.i].elev > 0)).flatMap(it => [it.s, it.s + it.W]).map(v => Math.round(v - q.a));
  ok(edges.some(e => Math.abs(e - q.joints[0].at) <= 1), 'düz birləşmə şkafların sərhədində deyil: ' + q.joints[0].at); }
// --- L və U: künc birləşməsi
{ const x = check({ cabinets: [], plan: E.kitchenRoom(3600, 3000, 2700) }, { shape: 'L', walls: [0, 1] }, 'L 3600');
  ok(x.w.runs.filter(q => !q.island).length === 2 && x.w.joints >= 1 && x.w.runs.some(q => q.joints.some(j => j.t === 'corner')), 'L: künc birləşməsi yoxdur'); }
{ const x = check({ cabinets: [], plan: E.kitchenRoom(4200, 4500, 2700) }, { shape: 'U', walls: [0, 1, 2], island: { on: true } }, 'U + ada');
  ok(x.w.runs.filter(q => q.joints.some(j => j.t === 'corner')).length === 2, 'U: iki künc birləşməsi olmalıdır'); ok(x.w.runs.some(q => q.island), 'U: ada səthi yoxdur'); }
// --- doldurucu boşluq (≤ 300 mm) səthi kəsmir; böyük boşluq — iki ayrı səth
for (const [gap, n] of [[0, 1], [120, 1], [290, 1], [500, 2], [900, 2]]) {
  const mk = (pg) => E.normCabinet(Object.assign(E.newCabinet('base', S), { W: 600, pw: 0, pgap: pg }), S);
  const p = E.normProject({ cabinets: [mk(300), mk(gap), mk(0)], plan: E.kitchenRoom(4000, 3000, 2700) }, S), w = E.worktopPlan(p, S);
  ok(w && w.runs.length === n && (n > 1 || w.runs[0].len === 1800 + gap), 'boşluq ' + gap + ': ' + (w && w.runs.map(q => q.len)));
  ok(w && w.runs.every(q => q.endA === 'free' || q.a > 0) && w.caps === 2 * n, 'boşluq ' + gap + ': açıq uclar ' + (w && w.caps)); }
// --- ada bar stolu (səth 900): arxadan çıxıntı, enli list və qiyməti
{ const x = check({ cabinets: [], plan: E.kitchenRoom(4200, 4800, 2700) }, { shape: 'L', walls: [0, 1], island: { on: true, D: 900 } }, 'ada 900');
  const is = x.w.runs.find(q => q.island); ok(is && is.D >= 880 && is.D <= 920, 'ada səthinin eni ' + (is && is.D));
  ok(x.w.sheets.some(q => q.D === S.worktop.wideD), 'ada üçün enli list yoxdur');
  const ic = x.r.project.cabinets.find(c => c.pw < 0 && c.worktop); ok(ic && ic.worktop.back === 320 && E.build(ic, S).worktop.D === E.build(ic, S).D + E.build(ic, S).extF + E.build(ic, S).extB + ic.worktop.over + 320, 'adanın arxa çıxıntısı yoxdur');
  const l = x.co.hwl.find(q => q.name.includes('×' + S.worktop.wideD + '×')); ok(l && Math.abs(l.unit - S.hw.worktopM * parseInt(l.name.match(/(\d+)×/)[1], 10) / 1000 * S.worktop.wideD / 600) < 0.02, 'enli listin qiyməti: ' + (l && l.name + ' ' + l.unit)); }
// --- metr hesabı, fartuk qiyməti, qısa list
{ const S2 = E.normSettings({ worktop: { bill: 'm', apronM2: 50, stock: [2000, 3000] } }); ok(S2.worktop.bill === 'm' && S2.worktop.stock.join() === '2000,3000', 'ayarlar oxunmadı');
  const x = check({ cabinets: [], plan: E.kitchenRoom(4800, 3000, 2700) }, { shape: 'line', walls: [0] }, 'metr + fartuk', S2);
  ok(x.w.pieces.every(pc => pc.len <= 3000) && x.co.hwl.some(l => /^Fartuk/.test(l.name) && l.q > 0), 'qısa list / fartuk hesabı'); }
{ const n = E.normSettings({ worktop: { stock: [50, 99999, 'x'], kerf: -5, cut: 'abc' } }); ok(n.worktop.stock.every(v => v >= 1000 && v <= 6000) && n.worktop.kerf === 0 && n.worktop.cut === 15, 'pis ayarlar qəbul olundu: ' + JSON.stringify(n.worktop)); }
// --- planı yoxdursa: köhnə qayda (metr)
{ const p = E.normProject({ cabinets: [E.newCabinet('base', S), E.newCabinet('sink', S)] }, S), cut = E.cutList(p, S, false), co = E.costing(p, S, cut, E.nestAll(cut, S));
  ok(!co.wtp && co.hwl.some(l => /^Mətbəx səthi \(stoleşnitsa\)/.test(l.name)), 'plansız layihədə səth metrlə hesablanmadı'); }
// --- təsadüfi mətbəxlər
const T = ['column', 'beam', 'pipe', 'window', 'door', 'water'];
for (let k = 0; k < 90; k++) {
  const shape = pick(['line', 'L', 'U']), A = 1800 + Math.round(rnd() * 4800 / 10) * 10, B = 1800 + Math.round(rnd() * 3600 / 10) * 10, m = shape === 'U' ? 3 : shape === 'L' ? 2 : 1;
  const pl = E.kitchenRoom(A, B, 2700), n = Math.floor(rnd() * 4);
  pl.objs = Array.from({ length: n }, () => { const t = pick(T), w = Math.floor(rnd() * m), L = w % 2 ? B : A, T0 = E.PLAN_OBJ[t]; return { t, w, x: Math.round(rnd() * (L - 300)), W: T0.W, D: T0.D, y: t === 'beam' ? 2300 : T0.y, H: t === 'beam' ? 400 : T0.H }; });
  check({ cabinets: [], plan: E.normPlan(pl) }, { shape, walls: Array.from({ length: m }, (_, i) => i), sink: { W: pick([600, 800]) }, hob: { W: pick([450, 600, 900]) }, oven: { place: pick(['hob', 'tall', 'none']) }, fridge: { type: pick(['built', 'free', 'none']), side: pick(['start', 'end']) }, island: { on: rnd() < 0.3 }, dw: pick([0, 450, 600]) }, '#' + k + ' ' + shape + ' ' + A + '×' + B);
}
if (bad) { console.log('mətbəx səthi: ' + bad + ' problem (' + checks + ' yoxlama)'); process.exit(1); }
console.log('mətbəx səthi: problem yoxdur (' + checks + ' yoxlama)');
