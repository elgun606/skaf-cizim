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
const apx = (b, g) => { const n = []; E.lauDeco(g).filter(d => d.t === 'appl').forEach(d => b.parts.filter(p => p.box && !p.hidden).forEach(p => { const a = p.box, x0 = d.x - d.w / 2, x1 = d.x + d.w / 2, z0 = d.z - d.d, z1 = d.z;
  if (Math.min(a.x + a.sx, x1) - Math.max(a.x, x0) > 1 && Math.min(a.y + a.sy, d.y + d.h) - Math.max(a.y, d.y) > 1 && Math.min(a.z + a.sz, z1) - Math.max(a.z, z0) > 1) n.push(d.k + ' × ' + p.name); })); return n; };
const run = (tag, c0) => {
  const c = E.normCabinet(c0, S); c.panels = E.genPanels(c.gen); const n = E.normCabinet(c, S), b = E.build(n, S), g = n.gen, N = E.lauNorm(g, S, g.v), G = E.lauGeo(Object.assign({}, g, N));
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
  if (G.stack) ok(/qoyma dəsti/.test(H), tag + ': dəst yoxdur');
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
    tall: pick(Object.keys(E.LAU_TALL)), tk: pick(Object.keys(E.LAU_TK)), cov: rnd() < 0.3, ps: rnd() < 0.5, thk: rnd() < 0.7, led: rnd() < 0.3,
    W: Math.round(650 + rnd() * 4000), H: Math.round(1900 + rnd() * 900), D: Math.round(500 + rnd() * 220), TH: Math.round(860 + rnd() * 300), ph: Math.round(rnd() * 550), aw: Math.round(560 + rnd() * 120), ah: Math.round(650 + rnd() * 300) });
  run('təsadüfi ' + i + ' ' + JSON.stringify({ lay: g.lay, W: g.W, H: g.H, D: g.D, ph: g.ph, ah: g.ah }), c);
}
console.log(bad ? 'çamaşırxana: ' + bad + ' problem (' + checks + ' yoxlama)' : 'çamaşırxana: problem yoxdur (' + checks + ' yoxlama)');
process.exit(bad ? 1 : 0);
