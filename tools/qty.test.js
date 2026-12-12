// Eyni şkafdan neçə ədəd (c.qty): kəsim, furnitura, sifariş, hesabat, qiymət o qədər dəfə
const assert = require('assert'); const E = require('../www/js/engine.js'); const S = E.normSettings({});
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };
const mk = (kind, q, extra) => E.normCabinet(Object.assign(E.newCabinet(kind, S), extra || {}, q ? { qty: q } : {}), S);
ok(mk('hinged', 5).qty === 5 && mk('hinged', 1).qty === undefined && mk('hinged', 0).qty === undefined && mk('hinged', 5000).qty === 999 && mk('hinged', 'x').qty === undefined && mk('hinged', 2.6).qty === 2, 'say normallaşır');
for (const [kind, ex] of [['hinged'], ['sliding', { doors: { type: 'sliding', count: 2 } }], ['hinged', { sections: [E.sec({ drawers: 3 })] }]]) {
  const p1 = E.normProject({ cabinets: [mk(kind, 0, ex)] }, S), p5 = E.normProject({ cabinets: [mk(kind, 5, ex)] }, S);
  const c1 = E.cutList(p1, S, false), c5 = E.cutList(p5, S, false);
  ok(c5.total === 5 * c1.total && c1.total > 0, kind + ': detal sayı ×5');
  ok(c5.groups.every((g, i) => g.rows.every((r, j) => r.qty === 5 * c1.groups[i].rows[j].qty)), kind + ': hər sıra ×5');
  ok(Object.keys(c1.edges).every(k => Math.abs(c5.edges[k] - 5 * c1.edges[k]) < 0.01), kind + ': kromka ×5');
  ok(c5.hw.hinges === 5 * c1.hw.hinges && c5.hw.confirmat === 5 * c1.hw.confirmat && c5.hw.supports === 5 * c1.hw.supports && JSON.stringify(Object.values(c5.hw.slides)) === JSON.stringify(Object.values(c1.hw.slides).map(v => v * 5)), kind + ': furnitura ×5');
  ok(c5.orders.length === 5 * c1.orders.length, kind + ': sifarişlər (şüşə və s.) ×5');
  const h1 = E.erpHesabat(p1, S), h5 = E.erpHesabat(p5, S);
  ok(h5.parts.laminant === 5 * h1.parts.laminant && h5.parts.mdf === 5 * h1.parts.mdf && h5.items.laminant.length === h1.items.laminant.length, kind + ': ERP hesabat ×5 (sıra sayı eyni)');
  const k1 = E.costing(p1, S, c1, E.nestAll(c1, S)), k5 = E.costing(p5, S, c5, E.nestAll(c5, S));
  ok(Math.abs(k5.hwTotal - 5 * k1.hwTotal) < 0.01 && k5.matTotal > 3 * k1.matTotal && k5.matTotal <= 5 * k1.matTotal + 0.01, kind + ': qiymət artır');
  ok(c5.builds.length === 1, kind + ': şkaf siyahısı ikiləşmir');
}
// bir neçə şkaf: yalnız sayı olan çoxalır; şkaflar üzrə rejimdə ci düzgün
{ const a = mk('hinged', 3), b = mk('open', 0), p = E.normProject({ cabinets: [a, b] }, S), ca = E.cutList(E.normProject({ cabinets: [mk('hinged', 0)] }, S), S, false), cb = E.cutList(E.normProject({ cabinets: [mk('open', 0)] }, S), S, false);
  const c = E.cutList(p, S, true); ok(c.total === 3 * ca.total + cb.total, 'qarışıq layihə');
  ok(c.groups.every(g => g.rows.every(r => r.ci === 0 || r.ci === 1)) && c.groups.some(g => g.rows.some(r => r.ci === 0 && r.qty % 3 === 0)), 'şkaflar üzrə ci'); }
console.log('say: problem yoxdur (' + n + ' yoxlama)');
