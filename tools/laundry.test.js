// Çamaşırxana: bütün şablonlar və təsadüfi seçimlər — detallar toqquşmur, maşın detala dəyməz, ölçülər müsbət, hesab işləyir
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ çamaşırxana:', m); } };
const S = E.normSettings({});
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const ovl = b => { const P = b.parts.filter(p => p.box && !p.hidden && !p.soft && !p.leg), n = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i].box, q = P[j].box;
    if (Math.min(a.x + a.sx, q.x + q.sx) - Math.max(a.x, q.x) > 1 && Math.min(a.y + a.sy, q.y + q.sy) - Math.max(a.y, q.y) > 1 && Math.min(a.z + a.sz, q.z + q.sz) - Math.max(a.z, q.z) > 1) n.push(P[i].name + ' × ' + P[j].name); }
  return n; };
// maşınlar konstruksiyanın koordinatında: build sol-arxa küncü 0-a çəkir (b.origin), boş qalan yer solda olanda bu vacibdir
const apx = (b, g) => { const n = [], o = b.origin || { x: 0, y: 0, z: 0 }; E.lauDeco(g).filter(d => d.t === 'appl').forEach(d => b.parts.filter(p => p.box && !p.hidden).forEach(p => { const a = p.box, x0 = d.x - o.x - d.w / 2, x1 = d.x - o.x + d.w / 2, z0 = d.z - o.z - d.d, z1 = d.z - o.z, y0 = d.y - o.y;
  if (Math.min(a.x + a.sx, x1) - Math.max(a.x, x0) > 1 && Math.min(a.y + a.sy, y0 + d.h) - Math.max(a.y, y0) > 1 && Math.min(a.z + a.sz, z1) - Math.max(a.z, z0) > 1) n.push(d.k + ' × ' + p.name); })); return n; };
const run = (tag, c0) => {
  const c = E.normCabinet(c0, S); c.panels = E.genPanels(c.gen); const n = E.normCabinet(c, S), b = E.build(n, S), g = n.gen, N = E.lauNorm(E.genIn(g), S, g.v), G = E.lauGeo(Object.assign({}, E.genIn(g), N));
  const o = ovl(b); ok(!o.length, tag + ': toqquşma ' + o.slice(0, 3).join(' | '));
  const a = apx(b, g); ok(!a.length, tag + ': maşın detala dəyir ' + a.slice(0, 3).join(' | '));
  ok(b.parts.every(p => !p.box || (p.box.sx > 0 && p.box.sy > 0 && p.box.sz > 0)), tag + ': mənfi ölçü');
  const ap = E.lauDeco(g).filter(d => d.t === 'appl'); ok(ap.length === (N.lay === 'one' ? 1 : 2), tag + ': maşın sayı ' + ap.length);
  ap.forEach(d => { ok(d.x - d.w / 2 >= -1 && d.x + d.w / 2 <= N.W + 1, tag + ': maşın enə sığmır'); ok(d.y + d.h <= N.H + 1, tag + ': maşın hündürlüyə sığmır'); });
  if (N.lay !== 'stack') ok(ap.every(d => d.y + d.h <= G.TH - G.tt - 15), tag + ': maşın üstlüyə dəyir');
  ok(G.niches.every(q => q.x1 - q.x0 >= N.aw + 15), tag + ': maşın yeri dar');
  const pr = E.normProject({ cabinets: [n] }, S), cut = E.cutList(pr, S), cost = E.costing(pr, S, cut, E.nestAll(cut, S));
  ok(cost && cost.matTotal > 0 && isFinite(cost.hwTotal), tag + ': hesab');
  const H = cost.hwl.map(h => h.name).join('|');
  if (G.sinkI >= 0) ok(/Çamaşırxana çanağı/.test(H), tag + ': çanaq hesabda yoxdur');
  if (N.bk === 'bsk' && G.bases.length > (G.sinkI >= 0 ? 1 : 0)) ok(/çamaşır səbəti/.test(H), tag + ': səbət hesabda yoxdur');
  if (G.tall && N.tk === 'iron') ok(/ütü taxtası/.test(H), tag + ': ütü taxtası yoxdur');
  if (G.stack && !N.pdr) ok(/qoyma dəsti/.test(H), tag + ': dəst yoxdur');
  if (G.stack && N.pdr) ok(!/qoyma dəsti/.test(H) && /rels/i.test(H), tag + ': siyirmədə dəst olmamalı, rels olmalı');
  ok(!/Paltaryuyan|Quruducu \(/.test(cut.groups ? JSON.stringify(cut.groups.map(x => x.rows.map(r => r.name))) : ''), tag + ': maşın kəsimdə');
  if (N.cov && G.stack) ok(b.parts.filter(p => /maşınlar\)/.test(p.name)).length === 2, tag + ': gizli qapılar');
};
const kinds = Object.keys(E.LAU_KIND);
ok(kinds.length >= 20, 'şablon sayı ' + kinds.length);
ok(E.PRESET_GROUPS.some(g => g.id === 'laundry' && g.kinds.length === kinds.length), 'kataloqda bölmə yoxdur');
kinds.forEach(k => run(k, E.newCabinet(k, S)));
for (let i = 0; i < 400; i++) {
  const k = pick(kinds), c = E.newCabinet(k, S), g = c.gen;
  Object.assign(g, { lay: pick(Object.keys(E.LAU_LAY)), pos: pick(['L', 'R']), bk: pick(Object.keys(E.LAU_BK)), sink: rnd() < 0.5, up: pick(Object.keys(E.LAU_UP)), dry: pick(Object.keys(E.LAU_DRY)),
    tall: pick(Object.keys(E.LAU_TALL)), tk: pick(Object.keys(E.LAU_TK)), cov: rnd() < 0.3, ps: rnd() < 0.5, pdr: rnd() < 0.3, pdh: Math.round(80 + rnd() * 260), thk: rnd() < 0.7, led: rnd() < 0.3,
    W: Math.round(650 + rnd() * 4000), H: Math.round(1900 + rnd() * 900), D: Math.round(500 + rnd() * 220), TH: Math.round(860 + rnd() * 300), ph: Math.round(rnd() * 550), aw: Math.round(560 + rnd() * 120), ah: Math.round(650 + rnd() * 300) });
  run('təsadüfi ' + i + ' ' + JSON.stringify({ lay: g.lay, W: g.W, H: g.H, D: g.D, ph: g.ph, ah: g.ah }), c);
}
// L-forma: hər tərəf dəyişilir — maşın yerinin eni, sütunun üst dolabı, penal solda / sağda / küncdə, qalan yer dolab və ya boş
for (let i = 0; i < 300; i++) {
  const k = pick(kinds), c = E.newCabinet(k, S), g = c.gen;
  Object.assign(g, { lay: pick(Object.keys(E.LAU_LAY)), pos: pick(['L', 'R']), sw: pick(Object.keys(E.LAU_SW)), tall: pick(Object.keys(E.LAU_TALL)), rk: pick(['cab', 'empty']), co: pick(['door', 'open']),
    nwx: rnd() < 0.5 ? 0 : Math.round(560 + rnd() * 700), ch: rnd() < 0.5 ? 0 : Math.round(rnd() * 1600), tw: Math.round(350 + rnd() * 450), sd: Math.round(200 + rnd() * 250), sg: Math.round(rnd() * 600), sl: Math.round(400 + rnd() * 2600), sy: Math.round(300 + rnd() * 1500),
    W: Math.round(650 + rnd() * 4000), H: Math.round(1900 + rnd() * 900), D: Math.round(500 + rnd() * 220), ph: Math.round(rnd() * 550), cov: rnd() < 0.2, sink: rnd() < 0.3, pdr: rnd() < 0.3 });
  run('L təsadüfi ' + i + ' ' + JSON.stringify({ lay: g.lay, pos: g.pos, sw: g.sw, tall: g.tall, rk: g.rk, nwx: g.nwx, ch: g.ch, W: g.W }), c);
}
{ const L = over => { const c0 = E.newCabinet('lauLshape', S); Object.assign(c0.gen, over); const c = E.normCabinet(c0, S); c.panels = E.genPanels(c.gen); const n = E.normCabinet(c, S), g = n.gen, N = E.lauNorm(g, S, g.v);
    return { b: E.build(n, S), N, G: E.lauGeo(Object.assign({}, g, N)) }; };
  const w = q => Math.round(q.x1 - q.x0);
  let r = L({}); ok(w(r.G.niches[0]) > r.N.aw + 60, 'L-forma: əvvəlki kimi avtomatik en (' + w(r.G.niches[0]) + ')');
  r = L({ nwx: 640 }); ok(w(r.G.niches[0]) === 640, 'L-forma: maşın yerinin eni əl ilə dəyişmir (' + w(r.G.niches[0]) + ')');
  r = L({ nwx: 5000 }); ok(r.G.bx1 - r.G.bx0 <= r.G.xb - r.G.xa + 0.5, 'L-forma: böyük en sığmır, daralmalı');
  r = L({ ch: 500 }); ok(Math.round(r.N.H - r.G.cs) === 500 && r.b.parts.some(p => /quruducunun üstü/.test(p.name)), 'L-forma: sütunun üst dolabı 500 mm deyil (' + Math.round(r.N.H - r.G.cs) + ')');
  r = L({ ch: 1500 }); ok(r.G.cs === r.G.csMin, 'L-forma: üst dolab quruducuya girməməli');
  ['L', 'R', 'K'].forEach(tl => { const q = L({ tall: tl }); ok(q.G.tall && q.b.parts.some(p => /^(Künc penalı|Penal) sol yan/.test(p.name)), 'L-forma: penal ' + tl + ' tərəfdə yoxdur'); });
  r = L({ tall: 'K' }); ok(r.G.corner && r.G.tall.x0 === 0 && r.G.side.z0 >= r.G.dc + r.N.tw && r.G.side.z1 === Math.max(r.N.sl, r.G.side.z0 + 300), 'L-forma: künc penalı divardan başlamalı, rəflər onun qapısının önündən çəkilməli');
  r = L({ tall: 'K', sl: 2400 }); ok(r.G.side.z1 === 2400 && r.b.parts.some(p => /divar rəfi: dikmə/.test(p.name)), 'L-forma: künc penalında rəflərin divar boyu uzunluğu dəyişməməli');
  r = L({ tall: 'K', sw: 'none' }); ok(r.N.tall === 'L', 'L-forma: yan rəf yoxdursa künc penalı sola keçməli');
  r = L({ tall: 'none', rk: 'empty' }); ok(r.G.rest >= 300 && !r.G.bases.length && !r.b.parts.some(p => /^Alt dolab/.test(p.name)), 'L-forma: «boş qalır» seçiləndə alt dolab olmamalı');
  r = L({ tall: 'none', rk: 'cab' }); ok(r.G.bases.length > 0, 'L-forma: «alt dolablar» seçiləndə dolab olmalı');
  r = L({ tall: 'R', W: 1100 }); ok(r.G.tallMiss, 'L-forma: penal sığmayanda xəbər verilməli'); }
// sütunda maşınların arasında siyirmə: quruducu altlığın üstündə, siyirmə paltaryuyanın üstündə, eni maşın yerinə uyğun
{ const T = (k, over) => { const c0 = E.newCabinet(k, S); Object.assign(c0.gen, over); const c = E.normCabinet(c0, S); c.panels = E.genPanels(c.gen); const n = E.normCabinet(c, S), g = E.genIn(n.gen), N = E.lauNorm(g, S, g.v);
    return { b: E.build(n, S), N, G: E.lauGeo(Object.assign({}, g, N)), d: E.lauDeco(g).filter(x => x.t === 'appl') }; };
  const fr = r => r.b.parts.find(p => p.name === 'Sütun: siyirmə (maşınların arası)'), pl = r => r.b.parts.find(p => p.name === 'Sütun: quruducunun altlığı');
  let r = T('lauStackL', {}); ok(!fr(r) && !pl(r), 'siyirmə: seçilməyəndə olmamalı');
  const dry0 = r.G.dry0;
  r = T('lauStackL', { pdr: true }); ok(fr(r) && pl(r) && !r.N.ps && !r.b.parts.some(p => /çəkilən rəf/.test(p.name)), 'siyirmə: siyirmə, altlıq var, çəkilən rəf yoxdur');
  ok(r.G.dry0 === r.N.ph + r.N.ah + r.N.pdh + 33, 'siyirmə: quruducu siyirmənin üstündə deyil (' + r.G.dry0 + ')');
  ok(Math.abs(pl(r).box.y + pl(r).box.sy - r.G.dry0) < 1, 'siyirmə: quruducu altlığın üstündə durmalı');
  ok(fr(r).box.y >= r.N.ph + r.N.ah && fr(r).box.y + fr(r).box.sy <= pl(r).box.y + 0.5, 'siyirmə: üz paltaryuyanla altlığın arasında olmalı');
  ok(r.b.parts.filter(p => /^Sütun: siyirmə \(maşınların arası\): qutu/.test(p.name)).every(p => p.box.y >= r.N.ph + r.N.ah + 10), 'siyirmə: qutu paltaryuyana dəyir');
  const w0 = fr(r).box.sx; r = T('lauStackL', { pdr: true, aw: 560 }); ok(fr(r).box.sx < w0 - 30, 'siyirmə: eni maşın yeri ilə daralmalı');
  r = T('lauStackL', { pdr: true, nwx: 760 }); ok(Math.abs(fr(r).box.sx - (r.G.niches[0].x1 - r.G.niches[0].x0 - 3)) < 1, 'siyirmə: eni maşın yerinin eninə bərabər olmalı');
  r = T('lauStackL', { pdr: true, pdh: 300, H: 1800 }); ok(r.N.H >= r.G.dry0 + r.N.ah + 30, 'siyirmə: hündür siyirmədə sütun uzanmalı');
  r = T('lauStackHidden', { pdr: true }); ok(r.N.cov && fr(r) && fr(r).box.z + fr(r).box.sz + ((r.b.origin || {}).z || 0) <= r.G.dc + 0.5, 'siyirmə: gizli qapıların arxasında olmalı');
  r = T('lauSideL', { pdr: true }); ok(!fr(r), 'siyirmə: yan-yana düzülüşdə olmamalı');
  { const c0 = E.newCabinet('lauStackL', S); c0.gen.pdr = true; const c = E.normCabinet(c0, S); c.panels = E.genPanels(c.gen); const pr = E.normProject({ cabinets: [E.normCabinet(c, S)] }, S), cut = E.cutList(pr, S), cost = E.costing(pr, S, cut, E.nestAll(cut, S));
    ok(JSON.stringify(cut.groups.map(x => x.rows.map(q => q.name))).includes('quruducunun altlığı') && Object.keys(cost.hwl).length > 0, 'siyirmə: kəsimdə altlıq yoxdur'); } }
// 300 mm-dən dar qalan yer boş görünməsin: dar açıq rəf ilə dolur ("Boş qalır" seçilməyibsə)
{ const L = over => { const c0 = E.newCabinet('lauLshape', S); Object.assign(c0.gen, over); const c = E.normCabinet(c0, S); c.panels = E.genPanels(c.gen); const n = E.normCabinet(c, S), g = n.gen, N = E.lauNorm(g, S, g.v);
    run('dar yer ' + JSON.stringify(over), c0); return { b: E.build(n, S), N, G: E.lauGeo(Object.assign({}, g, N)) }; };
  // x boyunca döşəmədən 1500 mm hündürlükdə heç bir detal olmayan yer (yan rəflər və maşın sütununun içi istisna)
  const holes = (b, G, y) => { const o = b.origin || { x: 0 }, segs = b.parts.filter(p => p.box && !p.hidden && p.box.y <= y && p.box.y + p.box.sy >= y).map(p => [p.box.x + o.x, p.box.x + o.x + p.box.sx]);
    if (G.side) segs.push([G.side.x0, G.side.x1 + (G.side.L ? 0 : 0)]); G.niches.forEach(q => segs.push([q.x0, q.x1])); segs.sort((a, c) => a[0] - c[0]);
    const out = []; let x = G.side && G.side.L ? G.side.x1 : 0; const end = G.side && !G.side.L ? G.side.x0 : G.W;
    segs.forEach(([a, c]) => { if (a > x + 2 && a < end) out.push(Math.round(x) + '–' + Math.round(a)); x = Math.max(x, c); }); if (end > x + 2) out.push(Math.round(x) + '–' + Math.round(end)); return out; };
  const user = { sw: 'L', sl: 1680, sd: 300, sy: 1100, sg: 0 };
  let r = L(user); ok(r.G.rest > 0 && r.G.rest < 300 && r.G.fill, 'dar yer: istifadəçinin ölçüsündə dar rəf yoxdur (qalan ' + r.G.rest + ')');
  ok(r.G.fill && Math.abs(r.G.fill.x0 - r.G.tall.x1) < 0.5 && Math.abs(r.G.fill.x1 - r.G.niches[0].x0 + 18) < 0.5, 'dar yer: rəf penalla sütun arasını tam doldurmur');
  let h = holes(r.b, r.G, 1500); ok(!h.length, 'dar yer: penalla sütun arasında boşluq qalıb ' + h.join(', '));
  ok(r.b.parts.filter(p => /^Dar açıq rəf rəfi/.test(p.name)).length >= 3, 'dar yer: hündür dar rəfdə rəf azdır');
  ok(!r.b.parts.some(p => p.name === 'Dar açıq rəf yan paneli'), 'dar yer: penalın yanında artıq yan panel');
  r = L(Object.assign({}, user, { rk: 'empty' })); ok(!r.G.fill && !r.b.parts.some(p => /^Dar açıq rəf/.test(p.name)), 'dar yer: "Boş qalır" seçiləndə rəf qoyulub');
  r = L(Object.assign({}, user, { sg: 100 })); ok(!r.G.fill && r.G.rest === 0, 'dar yer: şablonun öz ölçüsü dəyişib (qalan ' + r.G.rest + ')');
  // yan-yana düzülüş, divar tərəfində penal yoxdur: öz yan paneli, üstlüyün altında
  r = L({ sw: 'L', sg: 0, lay: 'side', pos: 'R', W: 1850, tall: 'none' }); ok(r.G.fill && r.G.fill.px != null, 'dar yer: yan-yana divar tərəfində yan panel yoxdur (qalan ' + r.G.rest + ')');
  ok(r.b.parts.filter(p => /^Dar açıq rəf/.test(p.name) && p.box).every(p => p.box.y + p.box.sy <= r.G.TH - r.G.tt + 1), 'dar yer: yan-yana rəf üstlükdən yuxarı çıxır');
  h = holes(r.b, r.G, 500); ok(!h.length, 'dar yer: yan-yana boşluq qalıb ' + h.join(', '));
  // çox dar (80 mm-dən az) yer boş qalır
  r = L({ sw: 'L', sg: 0, lay: 'side', pos: 'R', W: 1700, tall: 'none', nwx: 0 }); ok(!r.G.fill || r.G.fill.x1 - r.G.fill.x0 >= 80, 'dar yer: 80 mm-dən dar rəf');
}
console.log(bad ? 'çamaşırxana: ' + bad + ' problem (' + checks + ' yoxlama)' : 'çamaşırxana: problem yoxdur (' + checks + ' yoxlama)');
process.exit(bad ? 1 : 0);
