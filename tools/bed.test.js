// Yataq tumbaları: bütün şablonlar və təsadüfi seçimlər — detallar toqquşmur, yataq detala dəymir, ölçülər müsbət, qapı/siyirmə xətasız, hesab işləyir
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ yataq tumbaları:', m); } };
const S = E.normSettings({});
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const hit = (a, q) => Math.min(a.x + a.sx, q.x + q.sx) - Math.max(a.x, q.x) > 1 && Math.min(a.y + a.sy, q.y + q.sy) - Math.max(a.y, q.y) > 1 && Math.min(a.z + a.sz, q.z + q.sz) - Math.max(a.z, q.z) > 1;
const ovl = b => { const P = b.parts.filter(p => p.box && !p.hidden && !p.leg), n = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (hit(P[i].box, P[j].box)) n.push(P[i].name + ' × ' + P[j].name);
  return n; };
const run = (tag, c0) => {
  const c = E.normCabinet(c0, S); c.panels = E.genPanels(c.gen); const n = E.normCabinet(c, S), b = E.build(n, S), g = n.gen, N = E.bedNorm(g, S, g.v), G = E.bedGeo(Object.assign({}, g, N));
  const o = ovl(b); ok(!o.length, tag + ': toqquşma ' + o.slice(0, 3).join(' | ') + (o.length ? ' ' + JSON.stringify(b.parts.filter(p => o[0].split(' × ').includes(p.name)).map(p => p.box)) + ' pl=' + N.pl : ''));
  ok(b.parts.every(p => !p.box || (p.box.sx > 0 && p.box.sy > 0 && p.box.sz > 0)), tag + ': mənfi ölçü');
  const sides = new Set(b.parts.filter(p => /^Tumba \(/.test(p.name)).map(p => /sol\)/.test(p.name) ? 'L' : 'R'));
  ok(sides.size === (N.side === 'LR' ? 2 : 1) && (N.side === 'LR' || sides.has(N.side)), tag + ': tumba tərəfləri ' + [...sides].join(''));
  const bed = E.bedDeco(g).find(d => d.t === 'bed');
  if (N.bed) { ok(!!bed, tag + ': yataq yoxdur'); if (bed) { const O = b.origin || { x: 0, y: 0, z: 0 }, bb = { x: bed.x - bed.w / 2 - O.x, y: -O.y, z: bed.z - bed.l / 2 - O.z, sx: bed.w, sy: bed.h, sz: bed.l };
    const n2 = b.parts.filter(p => p.box && !p.hidden && hit(p.box, bb)).map(p => p.name); ok(!n2.length, tag + ': yataq detala dəyir ' + n2.slice(0, 3).join(' | ')); } }
  ok(b.parts.filter(p => p.box && /Tumba/.test(p.name)).every(p => p.box.x >= -1 && p.box.x + p.box.sx <= G.W + 1), tag + ': tumba enə sığmır');
  const fr = b.parts.filter(p => /^Tumba/.test(p.name) && (p.hw === 'door' || p.hw === 'drawer' || (p.free && /siyirmə$|siyirmə \d$|qapısı$/.test(p.name))));
  if (N.ty !== 'open') ok(b.parts.some(p => /^Tumba.*(siyirmə|qapısı)/.test(p.name)), tag + ': fasad yoxdur');
  const err = (b.warn || []).filter(w => { const m = typeof w === 'string' ? w : w.msg || ''; return /xəta|olmaz|sığmır/i.test(m) && !/CNC/.test(m); });
  ok(!err.length, tag + ': xəbərdarlıq ' + err.slice(0, 2).map(w => typeof w === 'string' ? w : w.msg).join(' | '));
  if (N.ty === 'door') { const dr = b.parts.filter(p => /qapısı$/.test(p.name) && /^Tumba/.test(p.name)); ok(dr.length === sides.size, tag + ': qapı sayı');
    const dc = E.doorCheck ? E.doorCheck(n, S, b) : null; if (Array.isArray(dc)) ok(!dc.some(x => x.lvl === 'err' || x.level === 'err'), tag + ': qapı xətası ' + JSON.stringify(dc.filter(x => x.lvl === 'err' || x.level === 'err').slice(0, 1))); }
  if (N.hb === 'soft') ok(b.parts.some(p => p.soft && /başlıq/.test(p.name)), tag + ': yumşaq başlıq yoxdur');
  if (N.hb === 'panel') ok(b.parts.some(p => /başlığı paneli/.test(p.name)), tag + ': başlıq paneli yoxdur');
  const pr = E.normProject({ cabinets: [n] }, S), cut = E.cutList(pr, S), cost = E.costing(pr, S, cut, E.nestAll(cut, S));
  ok(cost && cost.matTotal > 0 && isFinite(cost.hwTotal) && isFinite(cost.total || 0), tag + ': hesab');
  const H = cost.hwl.map(h => h.name).join('|');
  if (N.ty === 'drw' || N.ty === 'niche') ok(/[Rr]els|[Ss]iyirmə|[Yy]ön/.test(H), tag + ': rels hesabda yoxdur');
  if (N.mt === 'legs') ok(/[Aa]yaq/.test(H), tag + ': ayaq hesabda yoxdur');
  ok(!JSON.stringify(cut).includes('Çarpayı'), tag + ': yataq kəsimdə');
};
const kinds = Object.keys(E.BED_KIND);
ok(kinds.length >= 20, 'şablon sayı ' + kinds.length);
ok(E.PRESET_GROUPS.some(g => g.id === 'bedroom' && g.kinds.length === kinds.length), 'kataloqda bölmə yoxdur');
kinds.forEach(k => { ok(!!E.tplLook(k), k + ': görünüş yoxdur'); run(k, E.newCabinet(k, S)); });
for (let i = 0; i < 400; i++) {
  const k = pick(kinds), c = E.newCabinet(k, S), g = c.gen;
  Object.assign(g, { side: pick(Object.keys(E.BED_SIDE)), ty: pick(Object.keys(E.BED_TY)), mt: pick(Object.keys(E.BED_MT)), hb: pick(Object.keys(E.BED_HB)), hbW: pick(Object.keys(E.BED_HBW)),
    nn: 1 + Math.floor(rnd() * 4), sh: rnd() < 0.4, led: rnd() < 0.4, bed: rnd() < 0.85, bw: Math.round(800 + rnd() * 1400), bl: Math.round(1800 + rnd() * 400), mh: Math.round(300 + rnd() * 450),
    gap: Math.round(rnd() * 200), nw: Math.round(300 + rnd() * 500), nh: Math.round(300 + rnd() * 600), nd: Math.round(250 + rnd() * 300), pl: Math.round(rnd() * 150), lh: Math.round(80 + rnd() * 300),
    bh: Math.round(150 + rnd() * 450), hbH: Math.round(700 + rnd() * 1800), shy: Math.round(900 + rnd() * 1500), shd: Math.round(120 + rnd() * 230) });
  run('təsadüfi ' + i + ' ' + JSON.stringify({ side: g.side, ty: g.ty, mt: g.mt, hb: g.hb, hbW: g.hbW, nh: g.nh, nw: g.nw, bh: g.bh, mh: g.mh }), c);
}
console.log(bad ? 'yataq tumbaları: ' + bad + ' problem (' + checks + ' yoxlama)' : 'yataq tumbaları: problem yoxdur (' + checks + ' yoxlama)');
process.exit(bad ? 1 : 0);
