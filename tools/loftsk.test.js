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
// forma: tağ (yuxarısı qövs), kapsul (yanları yumru) + barmaqlıq, sokl; eskizdə dekor çərçivə
{ const mk = (W, H, D, shape, ex) => { let c = E.loftSketchBlank(S, W, H, D); Object.assign(c.gen, { shape, ys: [300, 700, 1100] }, ex || {}); c.panels = E.genPanels(c.gen); return E.normCabinet(c, S); };
  for (const [W, H, D] of [[1800, 2000, 400], [900, 1800, 300], [2400, 2400, 500], [1200, 1500, 350]]) for (const cols of [[], [W / 2], [W / 3, 2 * W / 3]]) {
    const tag = W + '×' + H + '×' + D + ' ara ' + cols.length, nb = cols.length + 1, xs = [12.5].concat(cols, [W - 12.5]);
    // tağ
    { const c = mk(W, H, D, 'arch', { cols }), g = c.gen, b = E.build(c, S), SH = E.loftShape(g), arcs = b.parts.filter(p => /^Tağ /.test(p.name)), posts = b.parts.filter(p => /^Dirək \d+$/.test(p.name)), sh = b.parts.filter(p => /^(Rəf|Üst səth)$/.test(p.name));
      ok(g.shape === 'arch' && SH.ah >= 50 && SH.ah <= H * 0.45, tag + ' tağ hündürlüyü ' + SH.ah);
      ok(arcs.length === 2 * nb && arcs.every(p => p.metal && p.metal.bent && p.metal.qty === 1 && p.metal.pat === 'arch'), tag + ' tağ sayı / əyilmiş parça: ' + arcs.length);
      ok(arcs.every(p => Math.abs(p.box.y + p.box.sy - H) < 30 && p.box.y >= H - SH.ah - 30), tag + ' tağ stelajın yuxarısında deyil');
      ok(posts.length === 2 * (nb + 1) && posts.every(p => Math.abs(p.box.y + p.box.sy - (H - SH.ah)) < 1), tag + ' dirəklər tağın altına qədər deyil');
      ok(sh.every(p => p.box.y + p.box.sy <= H - SH.ah + 0.5), tag + ' rəf tağın içinə düşür');
      arcs.forEach(p => { const w = p.box.sx, el = Math.PI * Math.sqrt((w * w / 4 + SH.ah * SH.ah) / 2); ok(Math.abs(p.metal.len - el) < el * 0.03, tag + ' tağın uzunluğu ' + p.metal.len + ' ≈ ' + Math.round(el)); });
      const fp = E.frontPrims(b, {}).prims; ok(fp.filter(q => q.t === 'poly' && q.stroke === 'none').length >= arcs.length * 16, tag + ' tağ öndən qalın çəkilmir'); }
    // kapsul + barmaqlıq
    for (const grill of ['none', 'mid', 'ends', 'all']) {
      const c = mk(W, H, D, 'cap', { cols, grill, gn: 4 }), g = c.gen, b = E.build(c, S), SH = E.loftShape(g), caps = b.parts.filter(p => /^Kapsul çərçivə/.test(p.name)), gr = b.parts.filter(p => /^Barmaqlıq/.test(p.name));
      const lv = E.loftLevels(g, 18, 25).lv, sh = b.parts.filter(p => /^(Rəf|Üst səth)$/.test(p.name));
      ok(!b.parts.some(p => /^Dirək/.test(p.name)) && caps.length === nb + 1, tag + ' kapsul: dirək qalıb və ya çərçivə sayı ' + caps.length);
      ok(caps.every(p => p.metal.bent && p.metal.qty === 1 && Math.abs(p.box.y) < 15 && Math.abs(p.box.y + p.box.sy - H) < 15), tag + ' kapsul tam hündürlükdə deyil');
      caps.forEach(p => { const R = (D - 25) / 2, L = 2 * (H - 2 * R) + 2 * Math.PI * R; ok(Math.abs(p.metal.len - L) < L * 0.01, tag + ' kapsul uzunluğu ' + p.metal.len + ' ≈ ' + Math.round(L)); });
      ok(lv[0] - 25 >= SH.R - 0.5 && lv[lv.length - 1] <= H - SH.R + 0.5, tag + ' rəflər kapsulun yumru hissəsinə düşür: ' + lv.map(Math.round));
      ok(sh.length === lv.length * nb, tag + ' kapsulda rəf sayı ' + sh.length);
      const want = grill === 'none' ? 0 : grill === 'all' ? nb + 1 : grill === 'ends' ? 2 : nb - 1;
      ok(gr.length === want && gr.every(p => p.metal.qty === 4 && p.metal.prof === g.bmat), tag + ' barmaqlıq (' + grill + ') sayı ' + gr.length + ' ≠ ' + want);
      gr.forEach(p => (p.free.bars || []).forEach(q => { const R = (D - 25) / 2, H2 = H / 2, du = Math.abs(q[0]); ok(Math.abs(Math.abs(q[1]) - (H2 - (R - Math.sqrt(Math.max(0, R * R - du * du))))) < 1, tag + ' barmaqlıq çubuğu kapsulun içində deyil'); }));
      ok(!b.parts.some(p => /^Sokl/.test(p.name)), tag + ' kapsulda sokl olmamalıdır'); }
    // düz + sokl
    { const c = mk(W, H, D, 'rect', { cols, base: 'front' }), b = E.build(c, S), so = b.parts.filter(p => /^Sokl/.test(p.name)), lv = E.loftLevels(c.gen, 18, 25).lv;
      check(c, tag + ' düz+sokl');
      ok(so.length === nb && so.every(p => Math.abs(p.box.sy - (lv[0] - 25)) < 1 && p.box.y < 1 && p.box.z + p.box.sz <= D + 0.5), tag + ' sokl: ' + so.length);
      ok(Math.abs(so.reduce((q, p) => q + p.box.sx, 0) - (W - 25 * (cols.length + 2))) < 2, tag + ' sokl bütün eni tutmur');
      const posts = b.parts.filter(p => /^Dirək \d+$/.test(p.name)); so.forEach(s => posts.forEach(p => { if (inter(s.box, p.box)) ok(false, tag + ' sokl dirəyə dəyir'); })); }
  }
  // rəf sayı ilə (eskizsiz) kapsulda da alt rəf yumru hissədən yuxarıda
  for (const n of [2, 4, 7]) { const c = mk(1500, 1900, 450, 'cap', { n }); delete c.gen.ys; c.panels = E.genPanels(c.gen); const lv = E.loftLevels(c.gen, 18, 25).lv, R = E.loftShape(c.gen).R;
    ok(lv[0] - 25 >= R - 0.5 && lv[lv.length - 1] <= 1900 - R + 0.5 && lv.length === n, 'kapsul n=' + n + ' səviyyələr: ' + lv.map(Math.round)); }
  // normallaşdırma: yalnız sadə stelajda; saxlananda qalır
  { const c = mk(1800, 2000, 400, 'cap', { grill: 'mid', gn: 7, base: 'front' }), c2 = E.normCabinet(JSON.parse(JSON.stringify(c)), S); ok(c2.gen.shape === 'cap' && c2.gen.grill === 'mid' && c2.gen.gn === 7 && c2.gen.base === 'front', 'forma saxlananda itdi');
    const k = JSON.parse(JSON.stringify(c)); k.gen.v = 'book'; ok(E.normCabinet(k, S).gen.shape === 'rect', 'kitab rəfində kapsul qaldı');
    const k2 = JSON.parse(JSON.stringify(c)); k2.gen.shape = 'xyz'; k2.gen.grill = 'bad'; ok(E.normCabinet(k2, S).gen.shape === 'rect' && E.normCabinet(k2, S).gen.grill === 'none', 'naməlum forma qəbul olundu');
    const k3 = mk(1800, 2000, 400, 'arch', { ah: 300 }); ok(E.loftShape(k3.gen).ah === 300 && E.build(k3, S).parts.filter(p => /^Tağ/.test(p.name)).every(p => Math.abs(p.box.sy - 300) < 5), 'tağın hündürlüyü əl ilə işləmir'); }
  // eskiz: kapsulda yumru hissəyə rəf qoyulmur; üst səth = forma ilə
  { const c = mk(1800, 2000, 400, 'cap'), R = E.loftShape(c.gen).R;
    let r = E.loftSketchApply(c, S, { o: 'h', x1: 100, x2: 1700, y: R - 40 }); ok(!r.ok && /Kapsul/.test(r.msg), 'kapsulun yumru hissəsinə rəf qoyuldu');
    r = E.loftSketchApply(c, S, { o: 'h', x1: 100, x2: 1700, y: 1500 }); ok(r.ok, 'kapsulda rəf qoyulmadı: ' + (r.msg || ''));
    r = E.loftSketchApply(c, S, { o: 'h', x1: 100, x2: 1700, y: 2000 - R - 30 }); ok(!r.ok, 'kapsulda üst səthə çox yaxın rəf qoyuldu');
    const a = mk(1800, 2000, 400, 'arch'), Hb = 2000 - E.loftShape(a.gen).ah; r = E.loftSketchApply(a, S, { o: 'h', x1: 100, x2: 1700, y: Hb - 40 }); ok(!r.ok, 'tağın altındakı üst səthə yapışıq rəf qoyuldu'); }
  // dekor çərçivə: əl ilə (düzbucaqlı) və avtomatik, xanaya sığır; toxunuş və silmək; hesab — profil
  { const c = mk(1800, 2000, 400, 'rect', { ys: [300, 700, 1100, 1500] }), cell = E.loftCellAt(c, 400, 1700);
    let r = E.loftSketchApply(c, S, { o: 'r', x0: cell.x0 - 200, x1: cell.x1 + 200, y0: cell.y0 + 40, y1: cell.y1 + 300 }); ok(r.ok, 'əl ilə çərçivə qoyulmadı: ' + (r.msg || ''));
    const q = r.ok && r.cab.gen.segs[0]; ok(q && q.t === 'r' && q.x0 >= cell.x0 + 9 && q.x1 <= cell.x1 - 9 && q.y1 <= cell.y1 - 9 && q.y0 >= cell.y0 + 39, 'çərçivə xanaya sığmadı: ' + JSON.stringify(q));
    const b = E.build(r.cab, S), fr = b.parts.find(p => /^Metal çərçivə/.test(p.name)); ok(fr && fr.metal.qty === 4 && fr.metal.prof === r.cab.gen.fprof && !fr.metal.bent, 'çərçivə metalı (4 profil) yoxdur');
    const h = E.loftSketchHit(r.cab, q.x0, (q.y0 + q.y1) / 2, 10); ok(h && h.kind === 'seg' && h.t === 'r', 'çərçivəyə toxunuş tanınmadı: ' + JSON.stringify(h));
    ok(E.loftSketchEdit(r.cab, S, 'seg', 0, 'del').cab.gen.segs.length === 0, 'çərçivə silinmədi');
    r = E.loftSketchAuto(c, S, 400, 1700, 'frame'); ok(r.ok && r.cab.gen.segs[0].t === 'r' && r.cab.gen.segs[0].x0 > cell.x0 + 25 && r.cab.gen.segs[0].y1 < cell.y1 - 25, 'avtomatik çərçivə: ' + (r.msg || JSON.stringify(r.cab && r.cab.gen.segs)));
    ok(!E.loftSketchApply(c, S, { o: 'r', x0: 1000, x1: 1040, y0: 1600, y1: 1630 }).ok, 'çox kiçik çərçivə qəbul olundu');
    ok(!E.loftSketchApply(c, S, { o: 'r', x0: -500, x1: -300, y0: 1600, y1: 1800 }).ok, 'stelajdan kənar çərçivə qəbul olundu'); }
}
// adi loft şablonları: ys/cols yoxdur, rəf sayı n ilə
for (const v of ['rack', 'rackX', 'book', 'cabinet', 'hanger']) {
  const k = E.normCabinet(Object.assign(E.newCabinet('loft', S), {}), S); k.gen.v = v; k.gen.n = 4; delete k.gen.ys; k.panels = E.genPanels(k.gen);
  const n = E.normCabinet(k, S), sh = E.build(n, S).parts.filter(p => /^(Rəf|Üst səth)$/.test(p.name)).length;
  ok(n.gen.ys === undefined && n.gen.cols === undefined, v + ': ys/cols yarandı');
  if (v === 'rack' || v === 'rackX') ok(sh === 4, v + ': n=4 rəf əvəzinə ' + sh);
}
{ const k = E.loftSketchBlank(S, 1000, 1500, 300); k.gen.v = 'book'; const n = E.normCabinet(k, S); ok(n.gen.ys === undefined && n.gen.cols === undefined, 'kitab rəfinə keçəndə ys/cols qaldı'); }
// xanada tağ: boş xanaya avtomatik, ∩ çəkəndə; hər ölçüdə xananın içində, rəfin altında; rəf tağdan keçmir; hündürlüyü dəyişir
[[1200, 1500, 350], [1800, 2000, 400], [3000, 2400, 500], [600, 900, 300]].forEach(([W, H, D]) => [0, 1].forEach(withCol => {
  const tag = 'tağ ' + W + '×' + H + (withCol ? ' ara dirək' : '');
  let c = E.loftSketchBlank(S, W, H, D); c = E.loftSketchApply(c, S, { o: 'h', y: Math.round(H * 0.5) }).cab;
  if (withCol) c = E.loftSketchApply(c, S, { o: 'v', x: Math.round(W / 2), y0: 50, y1: H - 50 }).cab;
  const K = E.loftLevels(c.gen, 18, 25).lv, cells = [];
  for (let x = 60; x < W; x += Math.max(60, W / 7)) for (let k = 0; k + 1 < K.length; k++) { const cl = E.loftCellAt(c, x, (K[k] + K[k + 1]) / 2 + 9); if (cl && !cells.some(q => q.x0 === cl.x0 && q.y0 === cl.y0)) cells.push(cl); }
  ok(cells.length >= 2, tag + ': xana yoxdur');
  cells.forEach(cl => {
    const r = E.loftSketchAuto(c, S, (cl.x0 + cl.x1) / 2, (cl.y0 + cl.y1) / 2, 'arch');
    if (cl.x1 - cl.x0 < 150) { ok(!r.ok, tag + ': dar xanada tağ qoyuldu'); return; }
    ok(r.ok, tag + ': tağ qoyulmadı ' + r.msg); if (!r.ok) return;
    const q = r.cab.gen.segs[r.cab.gen.segs.length - 1];
    ok(q.t === 'a' && q.x0 >= cl.x0 - 3 && q.x1 <= cl.x1 + 3 && q.y >= cl.y0 && Math.abs(q.y + q.h - cl.y1) <= 5, tag + ': tağ xanadan çıxır', q);
    const b = E.build(r.cab, S), ap = b.parts.filter(p => /^Metal tağ/.test(p.name));
    ok(ap.length === 1 && ap[0].metal && ap[0].metal.bent && ap[0].metal.len > q.x1 - q.x0, tag + ': tağ metal hissəsi səhv');
    const cu = E.cutList({ cabinets: [r.cab] }, S, false); ok(JSON.stringify(cu).includes('Metal tağ'), tag + ': kəsimdə tağ yoxdur');
    const n = E.normCabinet(JSON.parse(JSON.stringify(r.cab)), S); ok(JSON.stringify(n.gen.segs) === JSON.stringify(r.cab.gen.segs), tag + ': saxlayanda tağ dəyişdi');
    // rəf tağın içindən keçmir
    const r2 = E.loftSketchApply(r.cab, S, { o: 'h', y: q.y + q.h / 2 }); ok(!r2.ok, tag + ': rəf tağdan keçdi');
    // toxunuş və hündürlük
    const h = E.loftSketchHit(r.cab, (q.x0 + q.x1) / 2, q.y + q.h, 20); ok(h && h.kind === 'seg' && h.t === 'a', tag + ': tağa toxunuş tanınmadı');
    if (q.h > 120) { const r3 = E.loftSketchEdit(r.cab, S, 'seg', r.cab.gen.segs.length - 1, 'set', 100), q3 = r3.cab && r3.cab.gen.segs[r3.cab.gen.segs.length - 1]; ok(r3.ok && q3.h === 100 && q3.y + 100 === q.y + q.h, tag + ': tağın hündürlüyü dəyişmədi'); }
    const r4 = E.loftSketchEdit(r.cab, S, 'seg', r.cab.gen.segs.length - 1, 'set', 5000); ok(!r4.ok, tag + ': xanadan hündür tağ qəbul olundu');
  });
  // ∩ çəkmək: uclar dirəyə, zirvə rəfin altına yapışır
  const cl = cells.find(q => q.x1 - q.x0 >= 400 && q.y1 - q.y0 >= 300);
  if (cl) { const r = E.loftSketchApply(c, S, { o: 'a', x0: cl.x0 + 60, x1: cl.x1 - 60, y0: cl.y0 + 100, y1: cl.y1 - 60 }), q = r.ok && r.cab.gen.segs.slice(-1)[0];
    ok(q && q.x0 === Math.round(cl.x0 / 5) * 5 && q.x1 === Math.round(cl.x1 / 5) * 5 && Math.abs(q.y + q.h - cl.y1) <= 5, tag + ': çəkilən tağ yapışmadı', q); }
}));
if (bad) { console.log('metal stelaj eskizi: ' + bad + ' problem (' + checks + ' yoxlama)'); process.exit(1); }
console.log('metal stelaj eskizi: problem yoxdur (' + checks + ' yoxlama)');
