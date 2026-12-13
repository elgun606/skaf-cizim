// Metal stelaj eskizi: boş stelaj, üfüqi xətt — rəf, şaquli xətt — ara dirək, toxunuşla dəqiq yer / silmək
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 20) console.log('■ metal stelaj eskizi:', m); } };
const S = E.normSettings({});
const inter = (a, b) => a.x < b.x + b.sx - 0.6 && a.x + a.sx > b.x + 0.6 && a.y < b.y + b.sy - 0.6 && a.y + a.sy > b.y + 0.6 && a.z < b.z + b.sz - 0.6 && a.z + a.sz > b.z + 0.6;
function check(c, tag) {
  const g = c.gen, b = E.build(c, S), ys = g.ys || [], cols = g.cols || [];
  const posts = b.parts.filter(p => /^Dirək \d+$/.test(p.name)), shelves = b.parts.filter(p => /^(Rəf|Üst səth)$/.test(p.name)), tops = b.parts.filter(p => p.name === 'Üst səth');
  ok(posts.length === 2 * (cols.length + 2), tag + ' dirək sayı ' + posts.length + ' (ara ' + cols.length + ')');
  ok(shelves.length === (ys.length + 1) * (cols.length + 1), tag + ' rəf lövhəsi ' + shelves.length + ' ≠ ' + (ys.length + 1) * (cols.length + 1));
  ok(tops.length === cols.length + 1 && tops.every(p => Math.abs(p.box.y + p.box.sy - g.H) < 1), tag + ' üst səth yuxarıda deyil');
  ok(Math.abs(c.W - g.W) < 1 && Math.abs(c.H - g.H) < 1, tag + ' ümumi ölçü dəyişdi: ' + c.W + '×' + c.H);
  // rəflər dirəklərə və bir-birinə dəymir; hamısı stelajın içində
  shelves.forEach(s => { posts.forEach(p => { if (inter(s.box, p.box)) ok(false, tag + ' rəf dirəyə dəyir: ' + s.name + ' y' + s.box.y + ' x' + s.box.x); });
    ok(s.box.x >= -0.5 && s.box.x + s.box.sx <= g.W + 0.5 && s.box.z >= -0.5 && s.box.z + s.box.sz <= g.D + 0.5, tag + ' rəf stelajdan çıxır'); });
  for (let i = 0; i < shelves.length; i++) for (let j = i + 1; j < shelves.length; j++) if (inter(shelves[i].box, shelves[j].box)) ok(false, tag + ' rəflər üst-üstə');
  // hər səviyyədə aralıqlar bütün eni tutur (dirəklər çıxılmaqla)
  const a = (E.METAL_BY[g.prof] || E.METAL_BY['25x25']).a, lv = [...new Set(shelves.map(s => Math.round(s.box.y)))];
  lv.forEach(y => { const w = shelves.filter(s => Math.round(s.box.y) === y).reduce((q, s) => q + s.box.sx, 0); ok(Math.abs(w - (g.W - a * (cols.length + 2))) < 2, tag + ' səviyyə ' + y + ' rəf eni ' + w); });
  // aralar
  const ly = ys.slice().sort((p, q) => p - q); for (let i = 1; i < ly.length; i++) ok(ly[i] - ly[i - 1] >= 18 + 25 + 60 - 0.5, tag + ' rəflər çox yaxın');
  const px = [a / 2].concat(cols, [g.W - a / 2]); for (let i = 1; i < px.length; i++) ok(px[i] - px[i - 1] >= 200 - 0.5, tag + ' dirəklər çox yaxın');
  // metal smetada, rəflər LDSP kəsimində
  const cut = E.cutList({ cabinets: [c] }, S);
  ok(cut.metal.length > 0 && cut.groups.some(gr => gr.rows.some(r => /Rəf|Üst səth/.test(r.name))), tag + ' metal və ya rəf kəsim siyahısında yoxdur');
  // öndən görünüş: rəf çertyojda freeFrontOff qədər yuxarıda
  const fr = E.frontPrims(b, {}), off = E.freeFrontOff(b), sh = shelves[0], pr = fr.prims.find(q => q.t === 'rect' && q.part === sh.key);
  ok(pr && Math.abs(pr.y - (sh.box.y + off)) < 0.5, tag + ' öndən görünüş sürüşməsi uyğun deyil');
  // saxlanıb açılanda qalır
  const c2 = E.normCabinet(JSON.parse(JSON.stringify(c)), S);
  ok(JSON.stringify(c2.gen.ys) === JSON.stringify(g.ys) && JSON.stringify(c2.gen.cols) === JSON.stringify(g.cols) && c2.panels.length === c.panels.length, tag + ' saxlananda rəf/dirək itdi');
}
// boş stelaj
let c = E.loftSketchBlank(S, 1800, 1800, 400);
ok(c.kind === 'loft' && c.gen.v === 'rack' && JSON.stringify(c.gen.ys) === '[100]' && c.gen.cols.length === 0 && E.loftSketchOK(c), 'boş stelaj səhvdir');
ok(c.W === 1800 && c.H === 1800 && c.D === 400, 'boş stelajın ölçüsü ' + c.W + '×' + c.H + '×' + c.D);
check(c, 'boş');
ok(!E.loftSketchOK(E.sketchBlank(S, 1000, 1000, 400)) && !E.loftSketchOK(E.newCabinet('loftTower', S)), 'loftSketchOK başqa şkafı qəbul etdi');
// xətlər
const H = y => ({ o: 'h', y, x0: 0, x1: 1000 }), V = x => ({ o: 'v', x, y0: 0, y1: 1000 });
let r = E.loftSketchApply(c, S, H(909)); ok(r.ok && r.cab.gen.ys.includes(900), 'üfüqi xətt rəf qoymadı: ' + r.msg + ' ' + JSON.stringify(r.ok && r.cab.gen.ys)); c = r.cab; check(c, '1 rəf');
r = E.loftSketchApply(c, S, V(900)); ok(r.ok && JSON.stringify(r.cab.gen.cols) === '[900]', 'şaquli xətt dirək qoymadı: ' + r.msg); c = r.cab; check(c, '1 dirək');
[[H(960), 'yaxın rəf'], [H(40), 'yerə yaxın'], [H(1790), 'üstə yaxın'], [V(1000), 'yaxın dirək'], [V(120), 'kənara yaxın'], [V(1700), 'sağ kənara yaxın'], [{ o: 'd', x0: 0, y0: 0, x1: 500, y1: 500 }, 'çəp'], [null, 'boş xətt']].forEach(([ln, why]) => {
  const q = E.loftSketchApply(c, S, ln); ok(!q.ok && q.msg, why + ' qəbul olundu');
});
ok(!E.loftSketchApply(E.sketchBlank(S, 1000, 1000, 400), S, H(500)).ok, 'adi şkafa metal rəf qoyuldu');
// toxunuş
let h = E.loftSketchHit(c, 400, 900 + 9, 10); ok(h && h.kind === 'shelf' && h.y === 900 && !h.top, 'rəfə toxunuş tanınmadı: ' + JSON.stringify(h));
h = E.loftSketchHit(c, 905, 500, 10); ok(h && h.kind === 'post' && h.x === 900, 'dirəyə toxunuş tanınmadı: ' + JSON.stringify(h));
h = E.loftSketchHit(c, 400, 1790, 10); ok(h && h.kind === 'shelf' && h.top, 'üst səthə toxunuş: ' + JSON.stringify(h));
ok(E.loftSketchHit(c, 400, 500, 10) === null, 'boş yerə toxunuş nəsə tapdı');
// redaktə
r = E.loftSketchEdit(c, S, 'shelf', 1, 'set', 1200); ok(r.ok && r.cab.gen.ys.includes(1200) && !r.cab.gen.ys.includes(900), 'rəfin yeri yazılmadı: ' + r.msg); c = r.cab; check(c, 'rəf 1200');
ok(!E.loftSketchEdit(c, S, 'shelf', 1, 'set', 130).ok, 'başqa rəfin yanına köçürüldü');
ok(!E.loftSketchEdit(c, S, 'shelf', c.gen.ys.length, 'del').ok, 'üst səth silindi');
r = E.loftSketchEdit(c, S, 'post', 0, 'set', 600); ok(r.ok && r.cab.gen.cols[0] === 600, 'dirəyin yeri yazılmadı'); c = r.cab; check(c, 'dirək 600');
ok(!E.loftSketchEdit(c, S, 'post', 0, 'set', 50).ok, 'dirək kənara köçürüldü');
r = E.loftSketchEdit(c, S, 'post', 0, 'del'); ok(r.ok && r.cab.gen.cols.length === 0, 'dirək silinmədi'); c = r.cab; check(c, 'dirək silindi');
r = E.loftSketchEdit(c, S, 'shelf', 0, 'del'); ok(r.ok && !r.cab.gen.ys.includes(100), 'alt rəf silinmədi'); c = r.cab; check(c, 'alt rəf silindi');
// təsadüfi ardıcıllıq
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (let k = 0; k < 60; k++) {
  const W = 400 + Math.round(rnd() * 3200 / 10) * 10, Ht = 600 + Math.round(rnd() * 2000 / 10) * 10, D = 250 + Math.round(rnd() * 400 / 10) * 10;
  let q = E.loftSketchBlank(S, W, Ht, D);
  for (let s = 0; s < 14; s++) {
    const x = rnd(), rr = x < 0.45 ? E.loftSketchApply(q, S, H(Math.round(rnd() * Ht))) : x < 0.75 ? E.loftSketchApply(q, S, V(Math.round(rnd() * W)))
      : x < 0.87 ? E.loftSketchEdit(q, S, 'shelf', Math.floor(rnd() * (q.gen.ys.length + 1)), rnd() < 0.5 ? 'del' : 'set', Math.round(rnd() * Ht)) : E.loftSketchEdit(q, S, 'post', Math.floor(rnd() * (q.gen.cols.length + 1)), rnd() < 0.5 ? 'del' : 'set', Math.round(rnd() * W));
    if (rr.ok) { q = rr.cab; } else ok(typeof rr.msg === 'string' && rr.msg.length > 5, 'rədd mesajı yoxdur');
  }
  check(q, '#' + k + ' ' + W + '×' + Ht + '×' + D);
}
// hündürlük kiçiləndə üst səthə dəyən rəflər buraxılır, en kiçiləndə kənardakı dirəklər
{ let q = E.loftSketchApply(E.loftSketchApply(E.loftSketchBlank(S, 2000, 2000, 400), S, H(1700)).cab, S, V(1700)).cab;
  q.gen.H = 1200; q.gen.W = 1500; q.panels = E.genPanels(q.gen); q = E.normCabinet(q, S);
  const b = E.build(q, S); ok(b.parts.filter(p => /^(Rəf|Üst səth)$/.test(p.name)).every(p => p.box.y + p.box.sy <= 1200.5) && b.parts.filter(p => /^Dirək/.test(p.name)).length === 4, 'ölçü kiçiləndə rəf/dirək çölə çıxdı'); }
// adi loft şablonları: ys/cols yoxdur, rəf sayı n ilə
for (const v of ['rack', 'rackX', 'book', 'cabinet', 'hanger']) {
  const k = E.normCabinet(Object.assign(E.newCabinet('loft', S), {}), S); k.gen.v = v; k.gen.n = 4; delete k.gen.ys; k.panels = E.genPanels(k.gen);
  const n = E.normCabinet(k, S), sh = E.build(n, S).parts.filter(p => /^(Rəf|Üst səth)$/.test(p.name)).length;
  ok(n.gen.ys === undefined && n.gen.cols === undefined, v + ': ys/cols yarandı');
  if (v === 'rack' || v === 'rackX') ok(sh === 4, v + ': n=4 rəf əvəzinə ' + sh);
}
{ const k = E.loftSketchBlank(S, 1000, 1500, 300); k.gen.v = 'book'; const n = E.normCabinet(k, S); ok(n.gen.ys === undefined && n.gen.cols === undefined, 'kitab rəfinə keçəndə ys/cols qaldı'); }
if (bad) { console.log('metal stelaj eskizi: ' + bad + ' problem (' + checks + ' yoxlama)'); process.exit(1); }
console.log('metal stelaj eskizi: problem yoxdur (' + checks + ' yoxlama)');
