// Sex qaydaları — bütün sərbəst şablonlarda (trümo, yazı masası, qarderob, mağaza, çamaşırxana, moydadır…):
//  1) siyirmə qutusunun yanı ilə yanındakı şaquli panel arasında 12–14 mm (rels yeri)
//  2) altdan mismarlanan DVP dib qutunun çöl ölçüsündən ən çox 4 mm kiçikdir (içəri ölçüdə — tutulmur)
//  3) yanların arasındakı (vkladnoy) siyirmə fasadı yanlardan önə çıxmır — yanlar fasadla bərabərdir
//  4) penalın ümumi hündürlüyü (sokol daxil) — yazılan hündürlük
//  5) siyirmə qutusunun hissələrində kromka yalnız üst kənardadır
//  6) kromkalı detalın kromkası cədvəldə, PDF-də və ERP-də görünür; gizli kənara (döşəmə, birləşmə) kromka vurulmur
//  7) 3D: siyirmə fasadı açılanda qutusu da çıxır (qutunun hissələri fasada bağlıdır)
//  8) güzgü, parça, pufik, gizli kronşteyn sex hesabatına düşür; ERP ölçüsü ölçüdən böyük yuvarlanmır
//  9) istifadəçinin yazı masası (trümo + penal): sexin dediyi ölçülər
// 10) köhnə versiyada saxlanmış layihə: köhnə qaydanın ölçüsü (penal 2560) əl düzəlişi sanılıb qalmır
const E = require('../www/js/engine.js');
const S = E.normSettings({});
const BOX = /qutu (yan|arx|ön|dib)|Siyirmə (yan|ön\/arx|arx|dib)/i;
// kromkasız qalan panel: dörd kənarının hər biri başqa panelin üzünə və ya döşəməyə dayanmalıdır (fasad örtmür)
const BOX_HIDE = (p, parts) => { const B = p.box, A = ['x', 'y', 'z'], SZ = { x: 'sx', y: 'sy', z: 'sz' }, k = A.reduce((m, a) => B[SZ[a]] < B[SZ[m]] ? a : m, 'x');
  return A.filter(a => a !== k).every(a => [0, 1].every(hi => { const c = hi ? B[a] + B[SZ[a]] : B[a]; if (a === 'y' && !hi && B.y < 0.6) return true;
    return parts.some(q => q !== p && q.box && !q.hidden && !q.soft && !q.noCut && q.mat !== 'facade' && !q.fhw && Math.abs((hi ? q.box[a] : q.box[a] + q.box[SZ[a]]) - c) <= 1.6
      && Math.min(B[k] + B[SZ[k]], q.box[k] + q.box[SZ[k]]) - Math.max(B[k], q.box[k]) > 0.5 * B[SZ[k]]); })); };
let checks = 0; const fails = [];
const ok = (c, m) => { checks++; if (!c) fails.push(m); };
const ov = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
const builds = [];
for (const k of Object.keys(E.PRESETS)) {
  if (!E.isFreeKind(k)) continue;
  let c; try { c = E.normCabinet(E.newCabinet(k, S), S); } catch (e) { continue; }
  builds.push([k, c]);
}
// trümo + yazı masası: müxtəlif ölçülər
for (const [W, tw, dw, th2, D] of [[800, 400, 800, 2500, 500], [1100, 420, 1300, 2400, 500], [900, 450, 1000, 2200, 450], [700, 350, 900, 2600, 550]]) {
  const c = E.newCabinet('truDesk', S); Object.assign(c.gen, { W, tw, dw, th2, D }); E.genSync(c); builds.push(['truDesk ' + [W, tw, dw, th2, D].join('/'), E.normCabinet(c, S)]);
}
let nTpl = 0, nGap = 0, nBot = 0, nFlush = 0, nEdge = 0, nOwn = 0;
for (const [k, c] of builds) {
  const b = E.build(c, S), t = b.t, P = b.parts.filter(p => !p.hidden && p.box && !p.soft);
  nTpl++;
  const vert = P.filter(p => Math.abs(p.box.sx - t) < 0.6 && !BOX.test(p.name) && !p.fhw && p.mat !== 'facade' && !p.noCut);
  // 1) siyirmə yanı — yandakı panel: 12–14 mm
  P.filter(p => /qutu yan|Siyirmə yan/i.test(p.name) && Math.abs(p.box.sx - t) < 0.6).forEach(q => { const Q = q.box;
    let best = Infinity;
    vert.filter(v => ov(v.box.y, v.box.y + v.box.sy, Q.y, Q.y + Q.sy) > 0 && ov(v.box.z, v.box.z + v.box.sz, Q.z, Q.z + Q.sz) > 0)
      .forEach(v => [Q.x - (v.box.x + v.box.sx), v.box.x - (Q.x + Q.sx)].forEach(d => { if (d >= -0.5 && d < best) best = d; }));
    if (best < 60) { nGap++; ok(best >= 11.5 && best <= 14.5, k + ': ' + q.name + ' — yandakı panelə ' + best.toFixed(1) + ' mm (12–14 olmalıdır)'); } });
  // 2) altdan mismarlanan dib: qutunun çöl ölçüsü − (0…4)
  const sides = P.filter(p => /qutu yan|Siyirmə yan/i.test(p.name));
  P.filter(p => /qutu dib|Siyirmə dibi$/i.test(p.name) && p.mat === 'back').forEach(q => { const Q = q.box;
    const sd = sides.filter(s => ov(s.box.x, s.box.x + s.box.sx, Q.x - 25, Q.x + Q.sx + 25) > 0 && ov(s.box.z, s.box.z + s.box.sz, Q.z, Q.z + Q.sz) > 0 && Math.abs(s.box.y - (Q.y + Q.sy)) < 3);
    if (sd.length < 2) return;
    const x0 = Math.min(...sd.map(s => s.box.x)), x1 = Math.max(...sd.map(s => s.box.x + s.box.sx)), z0 = Math.min(...sd.map(s => s.box.z)), z1 = Math.max(...sd.map(s => s.box.z + s.box.sz));
    nBot++;
    ok(Q.sx >= x1 - x0 - 4.5 && Q.sx <= x1 - x0 + 0.5, k + ': ' + q.name + ' eni ' + Q.sx + ', qutunun çöl eni ' + (x1 - x0));
    ok(Q.sz >= z1 - z0 - 4.5 && Q.sz <= z1 - z0 + 0.5, k + ': ' + q.name + ' uzunu ' + Q.sz + ', qutunun uzunu ' + (z1 - z0));
    ok(Q.y + Q.sy <= Math.min(...sd.map(s => s.box.y)) + 0.5, k + ': ' + q.name + ' yanların altında deyil'); });
  // 3) vkladnoy siyirmə fasadı yanlardan önə çıxmır
  P.filter(p => p.fhw === 'drawer' && p.free && p.free.plane === 'xy' && !p.free.rot).forEach(f => { const F = f.box;
    const L = vert.find(v => Math.abs(v.box.x + v.box.sx - F.x) < 3 && ov(v.box.y, v.box.y + v.box.sy, F.y, F.y + F.sy) > F.sy * 0.8 && v.box.z < F.z + F.sz && v.box.z + v.box.sz > F.z - 5);
    const R = vert.find(v => Math.abs(v.box.x - (F.x + F.sx)) < 3 && ov(v.box.y, v.box.y + v.box.sy, F.y, F.y + F.sy) > F.sy * 0.8 && v.box.z < F.z + F.sz && v.box.z + v.box.sz > F.z - 5);
    if (!L || !R) return;
    // qonşu yanın önü öz fasadı ilə örtülüdürsə (nakladnoy tumba, alt dolab) — fasadlar bir müstəvidədir, bu qayda aid deyil
    const covered = v => P.some(o => o !== f && (o.fhw || o.mat === 'facade') && Math.abs(o.box.z - (v.box.z + v.box.sz)) < 3 && ov(o.box.x, o.box.x + o.box.sx, v.box.x, v.box.x + v.box.sx) > v.box.sx * 0.5 && ov(o.box.y, o.box.y + o.box.sy, F.y, F.y + F.sy) > 0);
    if (covered(L) || covered(R)) return; nFlush++;
    [L, R].forEach(v => ok(v.box.z + v.box.sz >= F.z + F.sz - 1, k + ': ' + f.name + ' yanlardan ' + (F.z + F.sz - v.box.z - v.box.sz).toFixed(1) + ' mm önə çıxır (' + v.name + ')')); });
  // 5) siyirmə qutusu: kromka yalnız üst kənarda
  const cut = E.cutList({ cabinets: [c] }, S, false);
  cut.groups.forEach(g => g.rows.forEach(r => {
    if (BOX.test(r.name) && !/dib/i.test(r.name)) { const e = E.rowEdges(r); ok(!r.contour && e.filter(Boolean).length <= 1 && !e[2] && !e[3], k + ': ' + r.name + ' kromkası ' + E.edgeCode(e) + ' (yalnız üst kənar olmalıdır)'); }
  }));
  // 6) kromka görünür; döşəməyə dayanan və birləşmədə gizli kənar kromkasız
  const byKey = {}; b.parts.forEach(p => { byKey[p.key] = p; });
  b.parts.filter(p => p.free && !p.noCut && !p.hidden && p.fp).forEach(p => {
    const fp = (c.panels || []).find(q => q.id === p.fp); if (!fp) return;
    const eth = fp.edge === -1 ? S.edge.front : fp.edge;
    if (!(eth > 0)) return; nEdge++;
    if (p.contour) ok(E.rowEdges(p).every(Boolean), k + ': ' + p.name + ' — kontur kromka cədvəldə görünmür');
    else if (!p.edges.some(Boolean)) ok(BOX_HIDE(p, b.parts), k + ': ' + p.name + ' — kromka yoxdur, amma kənarı açıqdadır');
    if (p.edges.some(Boolean)) ok(!p.contour, k + ': ' + p.name + ' — həm tərəf, həm kontur kromka');
    if (fp.shape === 'rect' && fp.orient === 'side' && p.box.y < 0.6 && !p.fhw && p.mat !== 'facade' && p.edges.some(Boolean)) {   // döşəmədəki yan: alt kənar kromkasız
      const i = p.box.sy >= p.box.sz ? 2 : 0; ok(!p.edges[i], k + ': ' + p.name + ' — döşəməyə dayanan kənara kromka');
    }
    if (/sokol/i.test(p.name) && !p.fhw) ok(!p.contour, k + ': ' + p.name + ' — sokola hər tərəfdən kromka');
  });
  // ERP: kromkalı sətrin bayrağı
  const erp = E.erpHesabat({ cabinets: [c] }, S);
  [...erp.items.laminant, ...erp.items.mdf].forEach(it => { ok(Number.isInteger(it.en) && Number.isInteger(it.uz), k + ': ERP ölçüsü tam deyil'); if (/kromka/.test(it.q)) ok(it.b.u1 || it.b.u2 || it.b.q1 || it.b.q2, k + ': ERP ' + it.q.slice(0, 40) + ' — kromka bayrağı yoxdur'); });
  // 7) 3D: siyirmə qutusu fasadla açılır
  const own = E.drawerBoxOwner(b.parts), cnt = {}; Object.values(own).forEach(f => { cnt[f] = (cnt[f] || 0) + 1; });
  P.filter(p => p.fhw === 'drawer' && p.free && p.free.plane === 'xy' && !p.free.rot).forEach(f => {
    const near = P.filter(q => BOX.test(q.name) && !q.fhw && ov(q.box.x, q.box.x + q.box.sx, f.box.x, f.box.x + f.box.sx) > 0 && q.box.y >= f.box.y - 40 && q.box.y + q.box.sy <= f.box.y + f.box.sy + 10 && q.box.z + q.box.sz <= f.box.z + 1 && q.box.z > f.box.z - (f.fsl || 600) - 80);
    if (!near.length) return; nOwn++;
    ok(near.every(q => own[q.key] === f.key), k + ': ' + f.name + ' — 3D-də qutunun ' + near.filter(q => own[q.key] !== f.key).length + ' hissəsi fasadla açılmır'); });
}
// 4) penal: ümumi hündürlük = yazılan
for (const k of Object.keys(E.TRU_KIND || {})) {
  const c = E.normCabinet(E.newCabinet(k, S), S); if (!c.gen || c.gen.tc === 'none') continue;
  const b = E.build(c, S), pp = b.parts.filter(p => /^(Penal|Hündür rəf)/.test(p.name) && !p.hidden);
  if (!pp.length) continue;
  ok(Math.abs(Math.max(...pp.map(p => p.box.y + p.box.sy)) - c.gen.th2) < 0.6, k + ': penalın hündürlüyü ' + Math.max(...pp.map(p => p.box.y + p.box.sy)) + ', yazılan ' + c.gen.th2);
}
for (const k of Object.keys(E.VAN_KIND || {})) {
  const c0 = E.newCabinet(k, S); if (!c0.gen || !/^tall/.test(c0.gen.sd)) continue;
  c0.gen.mt = 'plinth'; E.genSync(c0); const c = E.normCabinet(c0, S), b = E.build(c, S), pp = b.parts.filter(p => /^(Penal|Hündür rəf)/.test(p.name) && !p.hidden);
  if (pp.length) ok(Math.abs(Math.max(...pp.map(p => p.box.y + p.box.sy)) - c.gen.th2) < 0.6, k + ' (sokollu): penalın hündürlüyü ' + Math.max(...pp.map(p => p.box.y + p.box.sy)) + ', yazılan ' + c.gen.th2);
}
// 8–9) istifadəçinin yazı masası: 800 trümo + 400 penal (2500) + 800 masa, dərinlik 500
{
  const c0 = E.newCabinet('truDesk', S); Object.assign(c0.gen, { W: 800, tw: 400, dw: 800, th2: 2500 }); E.genSync(c0); const c = E.normCabinet(c0, S);
  const b = E.build(c, S), cut = E.cutList({ cabinets: [c] }, S, false), rows = []; cut.groups.forEach(g => g.rows.forEach(r => rows.push(r)));
  const R = n => rows.find(r => r.name === n), sz = n => R(n) ? R(n).L + '×' + R(n).W : '—';
  ok(sz('Mərkəzi siyirmə: qutu önü') === '720×70', 'trümo siyirmə qutusunun önü ' + sz('Mərkəzi siyirmə: qutu önü') + ' (720×70 olmalıdır: penal tərəfdə yan dayaq yoxdur — penal paneli ortaqdır)');
  ok(sz('Masa: Mərkəzi siyirmə: qutu önü') === '720×70', 'masa siyirmə qutusunun önü ' + sz('Masa: Mərkəzi siyirmə: qutu önü') + ' (720×70 olmalıdır)');
  ok(sz('Mərkəzi siyirmə: qutu dibi') === '754×398', 'trümo siyirmə dibi ' + sz('Mərkəzi siyirmə: qutu dibi') + ' (754×398 olmalıdır)');
  ok(sz('Masa: Mərkəzi siyirmə: qutu dibi') === '754×398', 'masa siyirmə dibi ' + sz('Masa: Mərkəzi siyirmə: qutu dibi') + ' (754×398 olmalıdır)');
  ok(sz('Yan dayaq (sol)') === '732×480' && sz('Masa: Yan dayaq (sağ)') === '732×480', 'yan dayaq ' + sz('Yan dayaq (sol)') + ' (732×480 olmalıdır: fasadla bərabər, üstlük 20 mm önə çıxır)');
  ok(sz('Penal sol yan') === '2500×478.5', 'penal yanı ' + sz('Penal sol yan') + ' (2500×478.5 olmalıdır: dərinlik 500 çöldən çölə — 18 qapı və 3.5 HDF daxil)');
  ok(R('Arxa panel (diz yeri)') && E.rowEdges(R('Arxa panel (diz yeri)')).some(Boolean), 'diz yerinin arxa panelinin alt kənarına kromka yoxdur');
  ok(R('Penal sokolu') && !E.rowEdges(R('Penal sokolu')).some(Boolean), 'penal sokoluna kromka vurulub (kənarları gizlidir)');
  ok(cut.orders.some(o => o.glass === 'mirror' && o.loose), 'güzgü sifarişi yoxdur');
  const ex = E.shopExtraRows(cut.hw).map(r => r[0]).join(' | ');
  ok(/Parça: Velur/.test(ex) && /Pufik/.test(ex), 'parça / pufik sex hesabatında yoxdur: ' + ex);
  ok(/Gizli rəf kronşteyni/.test(ex), 'gizli kronşteyn sex hesabatında yoxdur: ' + ex);
  const erp = E.erpHesabat({ cabinets: [c] }, S);
  ok(erp.items.laminant.every(it => it.uz <= Math.max(...rows.map(r => Math.ceil(r.cL))) ), 'ERP');
  rows.forEach(r => { const it = erp.items.laminant.find(i => i.q === r.name || i.q.startsWith(r.name + ' · ')); if (it) ok(it.uz <= r.cL + 0.01 + 0.49 && it.uz >= r.cL - 0.5 && (r.cL % 1 !== 0.5 || it.uz < r.cL), 'ERP: ' + r.name + ' ' + r.cL + ' → ' + it.uz + ' (.5 aşağı yuvarlanmalıdır)'); });
}
// 10) köhnə versiyada saxlanmış layihə: genBase-də versiya yoxdur, panellər köhnə qaydayla (penal yanı +60) qurulub
let nStale = 0;
{ const SIDE = /Penal (sol|sağ) yan/, mk = () => { const c = E.newCabinet('truDesk', S); Object.assign(c.gen, { W: 800, tw: 400, dw: 800, th2: 2500 }); E.genSync(c); return JSON.parse(JSON.stringify(E.normCabinet(c, S))); };
  const old = () => { const c = mk(); delete c.genBase._gv; c.panels.forEach(p => { if (SIDE.test(p.name)) { if (p.h > p.w) p.h += 60; else p.w += 60; } }); return c; };
  const hs = L => L.filter(p => SIDE.test(p.name)).map(p => Math.max(p.w, p.h));
  let c = E.normCabinet(old(), S); ok(hs(c.panels).length === 2 && hs(c.panels).every(h => h === 2500), 'köhnə layihə açılanda penal yanı 2500 olmalıdır: ' + hs(c.panels)); ok(!E.genStale(c.genBase), 'açılandan sonra versiya yazılmalıdır');
  let o = old(); const r = E.regenKeep(o.panels, o.genBase, Object.assign({}, o.gen, { th2: 2500 }), S); ok(r.stale && r.edits === 0 && hs(r.panels).every(h => h === 2500), 'köhnə layihədə penal yenidən 2500 seçiləndə 2500 olmalıdır: ' + hs(r.panels));
  o = old(); o.gen.edited = true; c = E.normCabinet(o, S); ok(hs(c.panels).every(h => h === 2560), 'əl ilə düzəldilmiş köhnə layihə özbaşına dəyişməməlidir');
  const r2 = E.regenKeep(c.panels, c.genBase, c.gen, S); ok(r2.stale, 'əl düzəlişli köhnə layihədə xəbərdarlıq olmalıdır');
  nStale += 4; }
// yeni qurulan bütün şablonlar: versiya yazılır, dəyişiklik olmadan yenidən quranda heç nə «düzəliş» sayılmır
for (const [k, c] of builds) { if (!c.gen || !c.genBase) continue; ok(!E.genStale(c.genBase), k + ': genBase versiyasız'); const r = E.regenKeep(c.panels, c.genBase, c.gen, S); ok(r && r.edits === 0 && !r.stale, k + ': dəyişiklik olmadan ' + (r && r.edits) + ' düzəliş'); nStale++; }
if (fails.length) { console.log('■ sex qaydaları: ' + fails.length + ' problem'); [...new Set(fails)].slice(0, 40).forEach(f => console.log('  ' + f)); process.exit(1); }
console.log('sex qaydaları: problem yoxdur (' + checks + ' yoxlama; ' + nTpl + ' şablon, ' + nGap + ' siyirmə yanı, ' + nBot + ' dib, ' + nFlush + ' vkladnoy fasad, ' + nEdge + ' kromkalı panel, ' + nOwn + ' 3D siyirmə, ' + nStale + ' köhnə/yeni layihə)');
