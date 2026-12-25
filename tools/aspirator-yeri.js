// Aspirator plitə ilə simmetrik: modul enlənəndə, plitə sürüşəndə, seçimlə ortada; kəsik qeydi; dar modulda düzgün xəbərdarlıq
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 20) console.log('■ aspirator:', m); } }, J = q => JSON.parse(JSON.stringify(q));
const hood = p => p.cabinets.find(c => (c.kapp || []).some(q => q.t === 'hood' && (!q.k || q.k === 'built')));
// 3D yerindən müstəqil ölçü: planda şkafın yeri + korpusun başlanğıcı + cihazın ortası
const mid = (p, t) => { const L = E.computePlanLayout(p, S), i = p.cabinets.findIndex(c => (c.kapp || []).some(q => q.t === t)); if (i < 0) return null; const c = p.cabinets[i], q = c.kapp.find(z => z.t === t), z = L.items.find(a => a.i === i); return z.s + E.build(c, S).xl + q.x + q.w / 2; };
let kitc = 0, wide = 0;
for (const shape of ['I', 'L']) for (const w of [2600, 2900, 3150, 3400, 3700, 4200]) for (const fit of ['keep', 'widen']) for (const align of ['clr', 'line']) {
  const r = E.kitchenApply(E.normProject({ cabinets: [], plan: E.kitchenRoom(w, 3000, 2700) }, S), S, { shape, walls: shape === 'I' ? [0] : [0, 1], hood: { fit, align } }); if (!r.ok || !hood(r.project)) continue; const p = J(r.project), t = [shape, w, fit, align].join('/'); kitc++; E.hoodSync(p, S);
  const same = q => { const I = E.hoodInfo(q, S)[0], c = hood(q), d = mid(q, 'hood') - mid(q, 'hob'), lim = I.x <= 1 || I.x >= c.W - I.w - 1; ok(Math.abs(d - I.off) < 0.6, t + ' fərq səhv ' + d + ' ' + I.off); ok(Math.abs(d) <= 1 || lim, t + ' simmetrik deyil ' + d); ok(I.x >= -0.5 && I.x + I.w <= c.W + 0.5, t + ' moduldan çıxır'); return Math.abs(d) <= 1; };
  same(p); ok(E.hoodSync(p, S) === 0, t + ' təkrar dəyişir');
  // modul sağa və ya sola enlənir (qonşudan yer alır) — cihaz plitənin üstündə qalır
  const c = hood(p), L = E.computePlanLayout(p, S), hi = p.cabinets.indexOf(c), hz = L.items.find(z => z.i === hi);
  for (const sd of [1, -1]) { const q = J(p), h = hood(q), nb = L.items.filter(z => z.wi === hz.wi && z.i !== hi && q.cabinets[z.i].krole === 'wall').find(z => Math.abs(sd > 0 ? z.s - hz.s - hz.W : z.s + z.W - hz.s) < 3); if (!nb || q.cabinets[nb.i].W < 380) continue;
    const b = q.cabinets[nb.i]; b.W -= 150; h.W += 150; q.cabinets = q.cabinets.map(z => E.normCabinet(z, S)); E.hoodSync(q, S); const I = E.hoodInfo(q, S)[0]; wide++; const good = same(q);
    const nt = E.build(hood(q), S).parts.find(z => z.key === 'bottom').ops.note || ''; const nm = /soldan ([\d.,]+), sağdan ([\d.,]+) mm, eni ([\d.,]+)/.exec(nt), f = x => parseFloat(x.replace(',', '.')), bt = E.build(hood(q), S).parts.find(z => z.key === 'bottom').box; ok(!!nm, t + ' kəsik qeydi yoxdur'); if (nm) { ok(Math.abs(f(nm[1]) + f(nm[2]) + f(nm[3]) - bt.sx) < 1.5, t + ' kəsik cəmi ' + nt); ok(Math.abs(bt.x + f(nm[1]) + f(nm[3]) / 2 - I.x - I.w / 2) < 1, t + ' kəsik ortası ' + nt); }
    if (good) ok(Math.abs(I.x + I.w / 2 - hood(q).W / 2) > 20 || Math.abs(I.off) < 1, t + ' ortada qalıb');
    q.kit.hood.pos = 'mid'; E.hoodSync(q, S); const M = E.hoodInfo(q, S)[0]; ok(Math.abs(M.x + M.w / 2 - hood(q).W / 2) <= 1, t + ' orta rejimi'); q.kit.hood.pos = 'hob'; E.hoodSync(q, S); ok(E.hoodInfo(q, S)[0].x === I.x, t + ' geri'); }
  const N = E.normProject(J(p), S); ok(JSON.stringify(hood(N).kapp) === JSON.stringify(hood(p).kapp), t + ' saxlananda itir');
}
{ const p = E.normProject({ cabinets: [E.normCabinet({ kapp: [{ t: 'hood', k: 'built', x: 0, y: -40, z: 0, w: 600, h: 40, d: 280 }], W: 900 }, S)] }, S); E.hoodSync(p, S); ok(p.cabinets[0].kapp[0].x === 150, 'plansız — ortada'); ok(E.hoodInfo(p, S)[0].off === null, 'plansız fərq'); ok(E.hoodSync({ cabinets: [] }, S) === 0, 'boş'); }
ok(kitc > 20 && wide > 10, 'az nümunə ' + kitc + ' ' + wide); console.log(bad ? 'SƏHV: ' + bad : 'aspirator yeri: problem yoxdur (' + n + ' yoxlama, ' + kitc + ' mətbəx, ' + wide + ' enli modul)'); process.exit(bad ? 1 : 0);
