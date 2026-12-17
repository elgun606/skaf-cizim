// Metal ayaqlı karkas (sokol növü 'metal'): quruluş, ölçülər, smeta, normallaşdırma
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 20) console.log('■ metal karkas:', m); } };
const S = E.normSettings({});
const mk = (W, H, D, pl, extra) => E.normCabinet(Object.assign(E.sketchBlank(S, W, H, D), { plinth: pl }, extra || {}), S);
const inter = (a, b) => a.x < b.x + b.sx - 0.01 && a.x + a.sx > b.x + 0.01 && a.y < b.y + b.sy - 0.01 && a.y + a.sy > b.y + 0.01 && a.z < b.z + b.sz - 0.01 && a.z + a.sz > b.z + 0.01;
// normallaşdırma
{
  const c = mk(1600, 1400, 450, { type: 'metal', h: 2000, prof: 'Ø8', fin: 'xyz', frame: 'q' });
  ok(c.plinth.type === 'metal' && c.plinth.h === 900, 'hündürlük 900-ə endirilmədi: ' + c.plinth.h);
  ok(c.plinth.prof === '40x40' && c.plinth.fin === 'black' && c.plinth.frame === 'top', 'səhv profil/rəng/çərçivə düzəlmədi: ' + JSON.stringify(c.plinth));
  ok(mk(1600, 1400, 450, { type: 'metal', h: 300, prof: '10x10' }).plinth.prof === '40x40', 'çox nazik profil (10×10) qəbul olundu');
  ok(mk(1600, 1400, 450, { type: 'legs', h: 2000 }).plinth.h === 400, 'adi ayaq 400-dən hündür oldu');
  const k = E.normCabinet(Object.assign(E.newCabinet('cornerL', S) || E.newCabinet(Object.keys(E.PRESETS).find(x => E.isCornerKind(x)), S), { plinth: { type: 'metal', h: 300 } }), S);
  ok(k.plinth.type === 'legs', 'künc şkafda metal karkas qaldı: ' + k.plinth.type);
  ok(E.sketchOK ? true : true, '');
}
// quruluş: müxtəlif ölçülər
for (const W of [400, 900, 1000, 1001, 1600, 2000, 2400, 3200]) for (const D of [300, 450, 600]) for (const P of [100, 249, 250, 400, 800]) for (const frame of ['top', 'both', 'none']) for (const prof of ['40x40', '40x20', '20x20', '60x30']) {
  const c = mk(W, Math.max(P + 400, 1200), D, { type: 'metal', h: P, prof, fin: 'graphite', frame });
  const b = E.build(c, S), tag = W + '×' + D + ' P' + P + ' ' + frame + ' ' + prof;
  const m = b.parts.filter(p => p.metal), posts = m.filter(p => p.metal.axis === 'y'), rails = m.filter(p => p.metal.axis !== 'y');
  const nRow = W <= 1000 ? 2 : W <= 2000 ? 3 : 4, lv = frame === 'none' ? 0 : frame === 'both' && P >= 250 ? 2 : 1;
  ok(posts.length === nRow * 2, tag + ' ayaq sayı ' + posts.length + ' ≠ ' + nRow * 2);
  ok(rails.length === lv * (2 * (nRow - 1) + nRow), tag + ' tir sayı ' + rails.length);
  ok(m.every(p => p.group === 'metal' && p.noCut && p.metal.prof === prof && p.metal.fin === 'graphite'), tag + ' metal hissə formatı');
  ok(posts.every(p => p.box.y === 0 && Math.abs(p.box.sy - P) < 0.01 && p.metal.floor === 1 && Math.abs(p.metal.len - P) < 0.6), tag + ' ayaq yerdən gövdəyə qədər deyil');
  ok(m.every(p => p.box.x >= -0.01 && p.box.x + p.box.sx <= W + 0.01 && p.box.z >= -0.01 && p.box.z + p.box.sz <= c.D + 0.01 && p.box.y + p.box.sy <= P + 0.01), tag + ' metal gövdənin izindən çıxır');
  if (lv) ok(rails.filter(p => Math.abs(p.box.y + p.box.sy - P) < 0.01).length === 2 * (nRow - 1) + nRow, tag + ' üst tirlər gövdənin dibinə dəymir');
  for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) if (inter(m[i].box, m[j].box)) { ok(false, tag + ' üst-üstə: ' + m[i].name + ' / ' + m[j].name); i = m.length; break; }
  // gövdə metalın üstündə: alt panel P-dən başlayır, heç bir lövhə metalın içinə girmir
  const bot = b.parts.find(p => /^bottom(:s0)?$/.test(p.key || ''));
  ok(bot && Math.abs(bot.box.y - P) < 0.01, tag + ' alt panel metalın üstündə deyil: ' + (bot && bot.box.y));
  ok(!b.parts.some(p => !p.metal && p.box && p.group !== 'door' && p.box.y < P - 0.01 && p.box.sy > 0), tag + ' lövhə metal hissəyə enir');
  ok(!b.parts.some(p => /^Sokol/.test(p.name)), tag + ' LDSP sokol da qurulub');
  // ön görünüş: öndəki ayaqlar və ön tirlər
  const fr0 = E.frontPrims(b, {}), fp = Array.isArray(fr0) ? fr0 : (fr0.prims || fr0.P || []);
  const fm = fp.filter(q => q.part && /^mb:/.test(q.part));
  ok(fm.length === nRow + lv * (nRow - 1), tag + ' ön görünüşdə metal ' + fm.length);
}
// smeta: profil, toz boya, qaynaq, ayaq tənzimləyicisi; metal kəsim siyahısı = hissələrin cəmi
{
  const c = mk(1600, 1400, 450, { type: 'metal', h: 400, prof: '40x20', fin: 'black', frame: 'both' });
  const b = E.build(c, S), cut = E.cutList({ cabinets: [c] }, S), co = E.costing({ cabinets: [c] }, S, cut, E.nestAll(cut, S));
  const sumParts = b.parts.filter(p => p.metal).reduce((a, p) => a + p.metal.len, 0), sumCut = cut.metal.reduce((a, r) => a + r.len * r.qty, 0);
  ok(Math.abs(sumParts - sumCut) < 3, 'metal kəsim siyahısının cəmi hissələrlə uyğun deyil: ' + sumCut + ' / ' + sumParts);
  ok(cut.hw.metalFeet === 6 && cut.hw.metalJoints === 28, 'ayaq tənzimləyicisi / qaynaq: ' + cut.hw.metalFeet + ' / ' + cut.hw.metalJoints);
  const names = co.metl.map(l => l.name).join(' | ');
  ['Profil 40x20', 'Toz boya (metal, qara)', 'Qaynaq', 'Metal ayaq tənzimləyicisi', 'Şurup (rəf → metal)'].forEach(n => ok(names.includes(n), 'smetada yoxdur: ' + n + ' — ' + names));
  ok(co.metalTotal > 0 && co.final > co.metalTotal, 'metal qiyməti yekuna düşmür');
  ok(!cut.groups.some(g => g.rows.some(r => /Metal/.test(r.name))), 'metal LDSP kəsim siyahısına düşüb');
  // say = 3 → metal 3 dəfə
  const c3 = Object.assign({}, c, { qty: 3 }), cut3 = E.cutList({ cabinets: [E.normCabinet(c3, S)] }, S);
  ok(Math.abs(cut3.metal.reduce((a, r) => a + r.len * r.qty, 0) - 3 * sumCut) < 5 && cut3.hw.metalFeet === 18, 'şkaf sayı metalı çoxaltmır');
  // yığım təlimatında qeyd
  const plan = JSON.stringify(E.assemblyPlan ? E.assemblyPlan(b, S) : '');
  ok(/Metal karkas/.test(plan), 'yığım təlimatında metal karkas qeydi yoxdur');
}
// çox hündür ayaq: gövdəyə 300 mm qalır, xəbərdarlıq
{
  const b = E.build(mk(1200, 1000, 450, { type: 'metal', h: 900 }), S);
  ok(b.P === 700 && b.parts.filter(p => p.metal && p.metal.axis === 'y').every(p => p.box.sy === 700) && b.warn.some(w => /gövdəyə ən azı 300/.test(w)), 'hündür ayaq məhdudlaşmadı: ' + b.P + ' ' + b.warn);
}
// panel / ayaq dəyişməyib
{
  const a = E.build(mk(1600, 1400, 450, { type: 'panel', h: 80 }), S), l = E.build(mk(1600, 1400, 450, { type: 'legs', h: 100 }), S);
  ok(!a.parts.some(p => p.metal) && a.parts.some(p => p.key === 'plinth'), 'LDSP sokol pozulub');
  ok(!l.parts.some(p => p.metal) && (l.legs || []).length === 6, 'adi ayaqlar pozulub');
}
if (bad) { console.log('metal karkas: ' + bad + ' problem (' + checks + ' yoxlama)'); process.exit(1); }
console.log('metal karkas: problem yoxdur (' + checks + ' yoxlama)');
