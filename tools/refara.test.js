// 3D: rəflər arasındakı məsafə və ayağın / sokolun hündürlüyü — bütün modul növlərində
const E = require('../www/js/engine.js'), S = E.normSettings({}); const bad = [], ok = (c, m) => { if (!c) bad.push(m); }; let n = 0, g = 0, base = 0;
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ': ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b));
Object.keys(E.PRESETS).forEach(k => { const b = E.build(E.newCabinet(k, S), S); let L, q; try { L = E.shelfGaps(b); q = E.baseInfo(b); } catch (e) { bad.push(k + ' ' + e.message); return; } n++; g += L.length; if (q) base++;
  L.forEach(z => { ok(z.h >= 40 && Math.abs(z.y1 - z.y0 - z.h) <= 1, k + ' ölçü ' + z.h); ok(z.y1 <= b.Htot + 60 || b.isFree, k + ' hündürlükdən çıxır');
    // boşluğun içində lövhə olmamalıdır
    ok(!b.parts.some(p => p.box && !p.hidden && !p.leg && !p.metal && !p.soft && !p.basin && p.box.sy <= 70 && p.box.sx >= 120 && p.box.sz >= 120 && !(p.free && (p.free.rx || p.free.rz)) && !p.dr && p.box.x < z.x - 1 && p.box.x + p.box.sx > z.x + 1 && p.box.z < z.z - 30 && p.box.z + p.box.sz > z.z - 20 && p.box.y > z.y0 + 5 && p.box.y + p.box.sy < z.y1 - 5), k + ' boşluğun içində rəf var ' + z.h); });
  if (q) ok(q.h > 0 && q.h <= 800, k + ' ayaq ' + q.h); if (b.P > 0 && b.pt !== 'none') ok(q && q.h === b.P, k + ' b.P ' + b.P); });
// dəqiq hesab: 600 × 2000, 3 rəf, ayaq 100
const c = E.normCabinet({ name: 'T', kind: 'cabinet', W: 600, H: 2000, D: 500, plinth: { type: 'legs', h: 100 }, doors: { type: 'hinged' }, sections: [{ shelves: 3, doors: 1 }] }, S), b = E.build(c, S), L = E.shelfGaps(b).sort((x, y) => x.y0 - y.y0);
eq(L.length, 4, '4 boşluq'); eq(E.baseInfo(b), { h: 100, legs: true }, 'ayaq'); const sh = b.parts.filter(p => p.name === 'Rəf').length; eq(sh, 3, 'rəf'); ok(Math.abs(L.reduce((a, q) => a + q.y1 - q.y0, 0) + 5 * 18 - 1900) < 1, 'cəm hündürlüyə bərabər deyil ' + L.map(q => q.h)); ok(L.every(q => q.cov.length === 1), 'qapı örtür');
eq(E.shelfGaps(E.build(E.normCabinet(Object.assign(E.clone(c), { doors: { type: 'none' } }), S), S)).every(q => !q.cov.length), true, 'qapısız şkafda həmişə görünür');
eq(E.baseInfo(E.build(E.normCabinet(Object.assign(E.clone(c), { plinth: { type: 'none', h: 0 } }), S), S)), null, 'ayaqsız');
if (bad.length) { console.log('✗ ' + bad.length + ' problem\n' + bad.slice(0, 20).join('\n')); process.exit(1); } console.log(`✓ rəf arası və ayaq hündürlüyü: ${n} modul, ${g} boşluq, ${base} ayaqlı/sokollu`);
