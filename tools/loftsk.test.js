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
const H = y => ({ o: 'h', y, x0: 0, x1: 1000 }), V = x => ({ o: 'v', x, y0: 0, y1: 9999 });   // şaquli — yerdən yuxarıya qədər (ara dirək)
let r = E.loftSketchApply(c, S, H(909)); ok(r.ok && r.cab.gen.ys.includes(900), 'üfüqi xətt rəf qoymadı: ' + r.msg + ' ' + JSON.stringify(r.ok && r.cab.gen.ys)); c = r.cab; check(c, '1 rəf');
r = E.loftSketchApply(c, S, V(900)); ok(r.ok && JSON.stringify(r.cab.gen.cols) === '[900]', 'şaquli xətt dirək qoymadı: ' + r.msg); c = r.cab; check(c, '1 dirək');
[[H(960), 'yaxın rəf'], [H(40), 'yerə yaxın'], [H(1790), 'üstə yaxın'], [V(1000), 'yaxın dirək'], [V(120), 'kənara yaxın'], [V(1700), 'sağ kənara yaxın'], [{ o: 'd', x1: 1300, y1: 1300, x2: 1330, y2: 1340 }, 'çox qısa çəp'], [null, 'boş xətt']].forEach(([ln, why]) => {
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
// --- əlavə metal: ara metal (iki rəf arasında), metal xətt (çəp), dairə / oval (əl ilə və avtomatik)
{ let q = E.loftSketchApply(E.loftSketchBlank(S, 1800, 1800, 400), S, H(909)).cab;
  let r = E.loftSketchApply(q, S, { o: 'v', x: 900, y0: 980, y1: 1700 }); ok(r.ok && r.cab.gen.segs.length === 1 && r.cab.gen.segs[0].t === 'v' && (r.cab.gen.cols || []).length === 0, 'rəflər arasındakı şaquli xətt ara metal olmadı: ' + r.msg); q = r.cab;
  let b = E.build(q, S), am = b.parts.filter(p => /^Ara metal/.test(p.name));
  ok(am.length === 2 && am.every(p => Math.abs(p.box.y - 918) < 1 && Math.abs(p.box.y + p.box.sy - 1757) < 1), 'ara metal rəfdən rəfə deyil: ' + am.map(p => [p.box.y, p.box.sy]));
  r = E.loftSketchApply(q, S, { o: 'd', x1: 950, y1: 200, x2: 1700, y2: 850 }); ok(r.ok, 'çəp xətt qəbul olunmadı: ' + r.msg); q = r.cab;
  const d = q.gen.segs[1]; ok(d && d.t === 'd' && d.y0 === 118 && d.y1 === 875, 'metal xəttin ucları rəfə yapışmadı: ' + JSON.stringify(d));
  r = E.loftSketchApply(q, S, { o: 'o', x0: 200, y0: 250, x1: 700, y1: 760 }); ok(r.ok && q.gen.segs.length === 2 && r.cab.gen.segs[2].rx === r.cab.gen.segs[2].ry, 'əl ilə dairə (dairəyə yaxın) düz dairə olmadı: ' + r.msg); q = r.cab;
  r = E.loftSketchApply(q, S, { o: 'o', x0: 0, y0: 1000, x1: 1800, y1: 1800 }); ok(r.ok, 'böyük dairə xanaya sığdırılmadı: ' + r.msg);
  const big = r.ok && r.cab.gen.segs[3], cell = E.loftCellAt(q, 900, 1300);
  ok(big && big.cx - big.rx >= cell.x0 - 0.5 && big.cx + big.rx <= cell.x1 + 0.5 && big.cy - big.ry >= cell.y0 - 0.5 && big.cy + big.ry <= cell.y1 + 0.5, 'dairə xanadan çıxır: ' + JSON.stringify(big) + ' ' + JSON.stringify(cell));
  r = E.loftSketchAuto(q, S, 1350, 1300, 'oval'); const ov = r.ok && r.cab.gen.segs[r.cab.gen.segs.length - 1], c2 = E.loftCellAt(q, 1350, 1300);
  ok(ov && ov.t === 'o' && Math.abs(ov.rx - ((c2.x1 - c2.x0) / 2 - 10)) <= 5 && Math.abs(ov.ry - ((c2.y1 - c2.y0) / 2 - 10)) <= 5, 'avtomatik oval xananı doldurmadı: ' + JSON.stringify(ov) + ' ' + JSON.stringify(c2));
  r = E.loftSketchAuto(q, S, 1350, 1300, 'circle'); const ci = r.ok && r.cab.gen.segs[r.cab.gen.segs.length - 1]; ok(ci && ci.rx === ci.ry, 'avtomatik dairə dairə deyil');
  ok(!E.loftSketchAuto(q, S, 5000, 300, 'circle').ok, 'stelajdan kənarda dairə qəbul olundu');
  ok(!E.loftSketchApply(q, S, { o: 'o', x0: 400, y0: 400, x1: 450, y1: 440 }).ok, 'çox kiçik dairə qəbul olundu');
  ok(!E.loftSketchApply(q, S, { o: 'v', x: 20, y0: 980, y1: 1700 }).ok, 'dirəyin üstünə ara metal qoyuldu');
  // ara metal xananı bölür: dairə onun yanındakı yarıma sığır
  const half = E.loftCellAt(q, 1300, 1300); ok(half && half.x0 >= 900 + 12 - 0.5, 'ara metal xananı bölmədi: ' + JSON.stringify(half));
  // kəsim: halqa bir parça, qaynaq 1; metal xətt profildən
  b = E.build(q, S); const ring = b.parts.find(p => /^Metal dairə/.test(p.name)), ln2 = b.parts.find(p => /^Metal xətt/.test(p.name));
  ok(ring && ring.metal.qty === 1 && ring.metal.segs.length === 1 && Math.abs(ring.metal.len - 2 * Math.PI * q.gen.segs[2].rx) < 0.02 * 2 * Math.PI * q.gen.segs[2].rx, 'dairə kəsimdə tək parça deyil / uzunluq səhv: ' + (ring && JSON.stringify(ring.metal)));
  ok(ln2 && ln2.metal.prof === q.gen.fprof, 'metal xətt çərçivə profilindən deyil');
  const cut = E.cutList({ cabinets: [q] }, S); ok(cut.metal.some(m => m.names.includes('Metal dairə')) && cut.metal.some(m => m.names.includes('Ara metal')), 'əlavə metal kəsim siyahısında yoxdur');
  // toxunuş və silmək
  const h1 = E.loftSketchHit(q, 902, 1300, 10); ok(h1 && h1.kind === 'seg' && h1.t === 'v', 'ara metala toxunuş tanınmadı: ' + JSON.stringify(h1));
  const ri = q.gen.segs[2], h2 = E.loftSketchHit(q, ri.cx + ri.rx, ri.cy, 10); ok(h2 && h2.kind === 'seg' && h2.t === 'o', 'dairəyə toxunuş tanınmadı: ' + JSON.stringify(h2));
  r = E.loftSketchEdit(q, S, 'seg', 0, 'del'); ok(r.ok && r.cab.gen.segs.length === q.gen.segs.length - 1 && !r.cab.gen.segs.some(x => x.t === 'v'), 'ara metal silinmədi');
  const q2 = E.normCabinet(JSON.parse(JSON.stringify(q)), S); ok(JSON.stringify(q2.gen.segs) === JSON.stringify(q.gen.segs), 'saxlananda əlavə metal itdi');
  ok(q.panels.length === E.genPanels(q.gen).length, 'panellər yenidən qurulmayıb'); }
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
