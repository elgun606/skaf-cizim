// İstənilən detalın qalınlığı: çölə doğru qalınlaşır, daxili detallar dəyişmir, kəsim siyahısında öz materialı ilə
const assert = require('assert'); const E = require('../www/js/engine.js'); const S = E.normSettings({});
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };
const body = E.matById(S, S.materials.find(m => /^ldsp/.test(m.id)).id);
const add = (id, src, t) => { const M = Object.assign({}, E.matById(S, src), { id, name: id, t }); S.materials.push(M); return M; };
const c0 = E.newCabinet('hinged', S), bodyId = c0.body; add('t25', bodyId, 25); add('t16', bodyId, 16); add('mdf22', c0.facade, 22); add('ldsp10', bodyId, 10);
const b0 = E.build(c0, S), g = (b, k) => b.parts.find(p => p.key === k), keep = b => b.parts.filter(p => /^(sh:|dsh:|dr:)/.test(p.key || '')).map(p => [p.key, p.L, p.Wd, JSON.stringify(p.box)]);
const run = mods => { const c = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c0)), { mods }), S); return E.build(c, S); };
// yan panellər çölə
let b = run({ 'side:L': { matId: 't25' }, 'side:R': { matId: 't25' } });
ok(g(b, 'side:L').box.x === -7 && g(b, 'side:L').box.sx === 25 && g(b, 'side:R').box.x === g(b0, 'side:R').box.x && g(b, 'side:R').box.sx === 25, 'yan panellər çölə qalınlaşır');
ok(JSON.stringify(keep(b)) === JSON.stringify(keep(b0)), 'rəflər və siyirmələr dəyişmədi');
ok(b.warn.some(w => /eni bu tərəfdən 7 mm artır/.test(w)), 'en artımı xəbərdarlığı');
// üst yuxarı, alt aşağı
b = run({ top: { matId: 't25' }, bottom: { matId: 't25' } });
ok(g(b, 'top').box.y === g(b0, 'top').box.y && g(b, 'top').box.sy === 25 && g(b, 'bottom').box.y === g(b0, 'bottom').box.y - 7, 'üst yuxarı, alt aşağı qalınlaşır');
ok(b.warn.some(w => /hündürlüyü/.test(w)), 'hündürlük xəbərdarlığı');
// nazik: içəri getmir, çöl üzdən nazikləşir; xəbərdarlıq yoxdur (şkaf böyümür)
b = run({ 'side:L': { matId: 't16' } });
ok(g(b, 'side:L').box.x === 2 && g(b, 'side:L').box.x + g(b, 'side:L').box.sx === 18 && !b.warn.some(w => /artır/.test(w)), 'nazik yan panel: daxili üz yerində');
// arakəsmə: simmetrik + xəbərdarlıq
b = run({ 'part:0': { matId: 't25' } });
const p0 = g(b0, 'part:0'), p1 = g(b, 'part:0');
ok(Math.abs((p1.box.x + p1.box.sx / 2) - (p0.box.x + p0.box.sx / 2)) < 0.01 && p1.box.sx === 25 && b.warn.some(w => /3,5 mm qısa/.test(w)), 'arakəsmə ortadan qalınlaşır');
// qapı: öndən çölə
const dk = b0.doorsInfo[0].key; b = run({ [dk]: { matId: 'mdf22' } });
const d0 = g(b0, dk), d1 = g(b, dk);
ok(d1.box.z === d0.box.z && d1.box.sz === 22 && d1.matId === 'mdf22', 'qapı öndən qalınlaşır: ' + JSON.stringify([d0.box.z, d0.box.sz, d1.box.z, d1.box.sz]));
// LDSP arxalıq üstə — arxaya çölə
{ const cb = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c0)), { backType: 'ldsp', backFit: 'over' }), S), bb = E.build(cb, S), bk = bb.parts.find(p => /^Arxa/.test(p.name));
  cb.mods = {}; const key = bk.key; ok(/^back:/.test(key || ''), 'arxalığın açarı var'); { cb.mods[key] = { matId: 'ldsp10' }; const b2 = E.build(E.normCabinet(cb, S), S), bk2 = b2.parts.find(p => p.key === key); ok(bk2.box.z === 8 && bk2.box.sz === 10, 'arxalıq nazikləşdi (daxili üz yerində): ' + JSON.stringify(bk2.box)); } }
// kəsim siyahısı: öz materialı ilə ayrıca qrup
{ const c = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c0)), { mods: { 'side:L': { matId: 't25' }, top: { matId: 't25' } } }), S);
  const cut = E.cutList(E.normProject({ cabinets: [c] }, S), S, false), g25 = cut.groups.find(x => x.mat.id === 't25');
  ok(g25 && g25.rows.reduce((a, r) => a + r.qty, 0) === 2 && !cut.groups.find(x => x.mat.id === bodyId).rows.some(r => r.name === 'Üst panel'), 'kəsim siyahısında 25 mm qrupu'); }
// eyni qalınlıq — heç nə dəyişmir; olmayan material — nəzərə alınmır
b = run({ 'side:L': { matId: bodyId } }); ok(JSON.stringify(g(b, 'side:L').box) === JSON.stringify(g(b0, 'side:L').box) && !b.warn.length, 'eyni qalınlıq');
b = run({ 'side:L': { matId: 'yox' } }); ok(JSON.stringify(g(b, 'side:L').box) === JSON.stringify(g(b0, 'side:L').box), 'olmayan material');
// rəf əvvəlki kimi (yuxarıya, altı yerində)
const sk = b0.parts.find(p => p.name === 'Rəf').key; b = run({ [sk]: { matId: 't25' } });
ok(g(b, sk).box.y === g(b0, sk).box.y && g(b, sk).box.sy === 25, 'rəf əvvəlki kimi');
// daxili üfüqi əlavə rəf: alt üzü yerində, yuxarıya qalınlaşır
{ const c = JSON.parse(JSON.stringify(c0)); c.xp = [{ id: 'q1', x1: 100, y1: 1200, x2: 700, y2: 1200 }];
  const cn = E.normCabinet(c, S), bx = E.build(cn, S).parts.find(p => p.key === 'xp:q1'); ok(bx, 'əlavə rəf yarandı');
  cn.mods = { 'xp:q1': { matId: 't25' } }; const b2 = E.build(E.normCabinet(cn, S), S).parts.find(p => p.key === 'xp:q1');
  ok(b2.box.y === bx.box.y && b2.box.sy === 25, 'əlavə rəf yuxarıya qalınlaşır: ' + JSON.stringify([bx.box, b2.box])); }
// arxalıq: açarı var (DVP də), ölçüsü kənardan böyüyür
for (const bt of ['dvp', 'ldsp']) { const c = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c0)), { backType: bt, backFit: bt === 'ldsp' ? 'over' : undefined }), S), bk = E.build(c, S).parts.find(p => /^Arxa/.test(p.name));
  ok(/^back:\d+:\d+/.test(bk.key || ''), bt + ' arxalığın açarı');
  c.mods = { [bk.key]: { ext: { y1: 50, x0: -20 } } }; const b2 = E.build(E.normCabinet(c, S), S).parts.find(p => p.key === bk.key);
  ok(b2.box.sy === bk.box.sy + 50 && b2.box.x === bk.box.x + 20 && b2.box.sx === bk.box.sx - 20, bt + ' arxalıq ext: ' + JSON.stringify([bk.box, b2.box])); }
console.log('qalınlıq: problem yoxdur (' + n + ' yoxlama)');
