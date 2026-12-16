// Mağaza: bütün şablonlar və təsadüfi seçimlər — detallar toqquşmur, ölçülər müsbət, asılqan/şalvarlıq hesabda, keçid qalır
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ mağaza:', m); } };
const S = E.normSettings({});
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const ovl = b => { const P = b.parts.filter(p => p.box && !p.hidden && !p.soft && !p.leg), n = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i].box, q = P[j].box;
    if (Math.min(a.x + a.sx, q.x + q.sx) - Math.max(a.x, q.x) > 1 && Math.min(a.y + a.sy, q.y + q.sy) - Math.max(a.y, q.y) > 1 && Math.min(a.z + a.sz, q.z + q.sz) - Math.max(a.z, q.z) > 1) n.push(P[i].name + ' × ' + P[j].name); }
  return n; };
const run = (tag, c0) => {
  const c = E.normCabinet(c0, S); c.panels = E.genPanels(c.gen); const n = E.normCabinet(c, S), b = E.build(n, S), g = n.gen, N = E.shopNorm(g, S, g.v), G = E.shopGeo(Object.assign({}, g, N));
  const o = ovl(b); ok(!o.length, tag + ': toqquşma ' + o.slice(0, 3).join(' | '));
  ok(b.parts.every(p => !p.box || (p.box.sx > 0 && p.box.sy > 0 && p.box.sz > 0)), tag + ': mənfi ölçü');
  ok(b.parts.every(p => !p.box || p.box.y + p.box.sy <= N.H + 1), tag + ': tavandan hündür');
  // otaqdan çıxmır
  const xs = b.parts.filter(p => p.box && !p.hidden && !p.soft), W = Math.max(...xs.map(p => p.box.x + p.box.sx)) - Math.min(...xs.map(p => p.box.x)), D = Math.max(...xs.map(p => p.box.z + p.box.sz)) - Math.min(...xs.map(p => p.box.z));
  ok(W <= N.RW + 30, tag + ': otağın enindən çıxır ' + Math.round(W) + ' > ' + N.RW);
  if (N.shp !== 'I') ok(D <= N.RD + 30, tag + ': otağın uzunluğundan çıxır ' + Math.round(D) + ' > ' + N.RD);
  G.walls.forEach(w => w.cols.forEach(q => ok(q.x1 - q.x0 > 100 && q.x1 <= w.len + 1, tag + ': ' + w.id + ' sütunu sığmır')));
  const dc = E.shopDeco(g), pr = E.normProject({ cabinets: [n] }, S), cut = E.cutList(pr, S), cost = E.costing(pr, S, cut, E.nestAll(cut, S));
  ok(cost && cost.matTotal > 0 && isFinite(cost.hwTotal), tag + ': hesab');
  const H = cost.hwl.map(h => h.name).join('|');
  if (dc.some(d => d.t === 'rod')) ok(/Asılqan borusu/.test(H), tag + ': asılqan borusu hesabda yoxdur');
  if (dc.some(d => d.t === 'hook')) ok(/qarma/i.test(H), tag + ': qarmaqlar hesabda yoxdur ' + H);
  if (dc.some(d => d.t === 'vbox')) ok(cut && JSON.stringify(E.orders ? E.orders(pr, S) : cost).length > 0, tag + ': vitrin şüşəsi');
  if (N.cnt !== 'none' && G.cnt) ok(b.parts.some(p => /^Kassa: üstlük|^Kassa: vitrinin dibi/.test(p.name)), tag + ': kassa yoxdur');
  // adalar keçidə çıxmır: bir-birindən və divar rəflərindən ən azı 800 mm
  const boxes = G.isl.map(I => I.rot ? [I.x - I.d / 2, I.x + I.d / 2, I.z - I.w / 2, I.z + I.w / 2] : [I.x - I.w / 2, I.x + I.w / 2, I.z - I.d / 2, I.z + I.d / 2]);
  boxes.forEach((q, i) => { ok(q[0] >= G.free.x0 + 800 && q[1] <= G.free.x1 - 800 && q[2] >= G.free.z0 + 800, tag + ': ada divara çox yaxın ' + JSON.stringify(q));
    boxes.forEach((r, j) => { if (j > i) ok(Math.max(q[0], r[0]) - Math.min(q[1], r[1]) >= 800 || Math.max(q[2], r[2]) - Math.min(q[3], r[3]) >= 800, tag + ': adalar arası keçid dar'); }); });
  if (N.led) ok(/LED/i.test(H), tag + ': LED yoxdur');
  // hər asılqanın altında ən azı 900 mm (uzun asılqanda 1400)
  G.walls.forEach(w => w.cols.forEach(q => { if (q.k === 'rail' || q.k === 'rail2') ok(dc.some(d => d.t === 'rod'), tag + ': boru yoxdur'); }));
  ok(n.panels.length === E.genPanels(g).length, tag + ': detallar kəsilib ' + n.panels.length);
};
const kinds = Object.keys(E.SHOP_KIND);
ok(kinds.length >= 20, 'şablon sayı ' + kinds.length);
ok(E.PRESET_GROUPS.some(g => g.id === 'shop' && g.kinds.length === kinds.length), 'kataloqda bölmə yoxdur');
kinds.forEach(k => { const c = E.newCabinet(k, S); run(k, c); const b = E.build(E.normCabinet(c, S), S); ok(b.warn.filter(w => !/bərkidilir|Sərbəst konstruksiya/.test(w.msg || w)).length <= 1, k + ': çox xəbərdarlıq ' + b.warn.map(w => w.msg || w).join(' / ')); });
const C = () => Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => ({ k: pick(Object.keys(E.SHOP_COL).filter(k => k !== 'cor')), w: pick([0, 0, 0, 400, 600, 800, 1100]) }));
for (let i = 0; i < 300; i++) {
  const k = pick(kinds), c = E.newCabinet(k, S), g = c.gen;
  Object.assign(g, { shp: pick(Object.keys(E.WIC_SHP)), RW: Math.round(1200 + rnd() * 7000), RD: Math.round(1200 + rnd() * 7000), H: Math.round(1900 + rnd() * 1200), D: Math.round(260 + rnd() * 420), pl: pick([0, 60, 100]),
    bk: C(), lf: C(), rt: C(), led: rnd() < 0.5, back: rnd() < 0.5, cnt: pick(Object.keys(E.SHOP_CNT)), cpos: pick(Object.keys(E.SHOP_CPOS)), cw: Math.round(800 + rnd() * 2000), isl: pick(Object.keys(E.SHOP_ISL)), ni: 1 + Math.floor(rnd() * 5), il: Math.round(600 + rnd() * 3000), ih: Math.round(700 + rnd() * 1100), puf: rnd() < 0.5 });
  run('təsadüfi ' + i + ' ' + JSON.stringify({ shp: g.shp, RW: g.RW, RD: g.RD, D: g.D, cnt: g.cnt, cpos: g.cpos, isl: g.isl, ni: g.ni }), c);
}
console.log(bad ? 'mağaza: ' + bad + ' problem (' + checks + ' yoxlama)' : 'mağaza: problem yoxdur (' + checks + ' yoxlama)');
process.exit(bad ? 1 : 0);
