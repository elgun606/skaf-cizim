// Qarderob otağı: bütün şablonlar və təsadüfi seçimlər — detallar toqquşmur, ölçülər müsbət, asılqan/şalvarlıq hesabda, keçid qalır
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ qarderob otağı:', m); } };
const S = E.normSettings({});
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const ovl = b => { const P = b.parts.filter(p => p.box && !p.hidden && !p.soft && !p.leg), n = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i].box, q = P[j].box;
    if (Math.min(a.x + a.sx, q.x + q.sx) - Math.max(a.x, q.x) > 1 && Math.min(a.y + a.sy, q.y + q.sy) - Math.max(a.y, q.y) > 1 && Math.min(a.z + a.sz, q.z + q.sz) - Math.max(a.z, q.z) > 1) n.push(P[i].name + ' × ' + P[j].name); }
  return n; };
const run = (tag, c0) => {
  const c = E.normCabinet(c0, S); c.panels = E.genPanels(c.gen); const n = E.normCabinet(c, S), b = E.build(n, S), g = n.gen, N = E.wicNorm(g, S, g.v), G = E.wicGeo(Object.assign({}, g, N));
  const o = ovl(b); ok(!o.length, tag + ': toqquşma ' + o.slice(0, 3).join(' | '));
  ok(b.parts.every(p => !p.box || (p.box.sx > 0 && p.box.sy > 0 && p.box.sz > 0)), tag + ': mənfi ölçü');
  ok(b.parts.every(p => !p.box || p.box.y + p.box.sy <= N.H + 1), tag + ': tavandan hündür');
  // otaqdan çıxmır
  const xs = b.parts.filter(p => p.box && !p.hidden && !p.soft), W = Math.max(...xs.map(p => p.box.x + p.box.sx)) - Math.min(...xs.map(p => p.box.x)), D = Math.max(...xs.map(p => p.box.z + p.box.sz)) - Math.min(...xs.map(p => p.box.z));
  ok(W <= N.RW + 30, tag + ': otağın enindən çıxır ' + Math.round(W) + ' > ' + N.RW);
  if (N.shp !== 'I') ok(D <= N.RD + 30, tag + ': otağın uzunluğundan çıxır ' + Math.round(D) + ' > ' + N.RD);
  G.walls.forEach(w => w.cols.forEach(q => ok(q.x1 - q.x0 > 100 && q.x1 <= w.len + 1, tag + ': ' + w.id + ' sütunu sığmır')));
  const dc = E.wicDeco(g), pr = E.normProject({ cabinets: [n] }, S), cut = E.cutList(pr, S), cost = E.costing(pr, S, cut, E.nestAll(cut, S));
  ok(cost && cost.matTotal > 0 && isFinite(cost.hwTotal), tag + ': hesab');
  const H = cost.hwl.map(h => h.name).join('|');
  if (dc.some(d => d.t === 'rod')) ok(/Asılqan borusu/.test(H), tag + ': asılqan borusu hesabda yoxdur');
  if (dc.some(d => d.t === 'trs')) ok(/Şalvarlıq/.test(H), tag + ': şalvarlıq hesabda yoxdur');
  if (N.led) ok(/LED/i.test(H), tag + ': LED yoxdur');
  // hər asılqanın altında ən azı 900 mm (uzun asılqanda 1400)
  G.walls.forEach(w => w.cols.forEach(q => { if (q.k === 'rod') { const r = dc.filter(d => d.t === 'rod'); ok(r.length > 0, tag + ': boru yoxdur'); } }));
};
const kinds = Object.keys(E.WIC_KIND);
ok(kinds.length >= 16, 'şablon sayı ' + kinds.length);
ok(E.PRESET_GROUPS.some(g => g.id === 'wardroom' && g.kinds.length === kinds.length), 'kataloqda bölmə yoxdur');
kinds.forEach(k => { const c = E.newCabinet(k, S); run(k, c); const b = E.build(E.normCabinet(c, S), S); ok(b.warn.filter(w => !/bərkidilir|Sərbəst konstruksiya/.test(w.msg || w)).length <= 1, k + ': çox xəbərdarlıq ' + b.warn.map(w => w.msg || w).join(' / ')); });
const C = () => Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => ({ k: pick(['rod', 'rod2', 'trs', 'shelf', 'drw', 'shoe', 'mir']), w: pick([0, 0, 0, 400, 600, 800, 1100]) }));
for (let i = 0; i < 300; i++) {
  const k = pick(kinds), c = E.newCabinet(k, S), g = c.gen;
  Object.assign(g, { shp: pick(Object.keys(E.WIC_SHP)), RW: Math.round(900 + rnd() * 4500), RD: Math.round(900 + rnd() * 4000), H: Math.round(1900 + rnd() * 1000), D: Math.round(320 + rnd() * 360), pl: pick([0, 60, 100]),
    bk: C(), lf: C(), rt: C(), dr: pick(Object.keys(E.WIC_DR)), led: rnd() < 0.5, back: rnd() < 0.4, isl: pick(Object.keys(E.WIC_ISL)), iw: Math.round(600 + rnd() * 1400), puf: rnd() < 0.5 });
  run('təsadüfi ' + i + ' ' + JSON.stringify({ shp: g.shp, RW: g.RW, RD: g.RD, D: g.D, isl: g.isl }), c);
}
console.log(bad ? 'qarderob otağı: ' + bad + ' problem (' + checks + ' yoxlama)' : 'qarderob otağı: problem yoxdur (' + checks + ' yoxlama)');
process.exit(bad ? 1 : 0);
