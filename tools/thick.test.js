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
ok(g(b, 'side:L').box.x === 0 && g(b, 'side:L').box.sx === 25 && g(b, 'side:R').box.x === g(b0, 'side:R').box.x - 7 && g(b, 'side:R').box.sx === 25, 'yan panellər içəri qalınlaşır (şkafın eni eyni)');
ok(g(b, 'top').L === g(b0, 'top').L - 14 && g(b, 'bottom').L === g(b0, 'bottom').L - 14 && g(b, 'top').box.x === 25, 'üst / alt panel 2×7 mm qısaldı');
{ const s0 = b0.parts.filter(p => p.name === 'Rəf'), s1 = b.parts.filter(p => p.name === 'Rəf'); ok(s0.length === s1.length && s1.some((p, i) => p.L === s0[i].L - 7), 'yan panelə dirənən rəflər qısaldı'); }
ok(!b.warn.some(w => /artır/.test(w)), 'şkaf böyümür');
// üst yuxarı, alt aşağı
b = run({ top: { matId: 't25' }, bottom: { matId: 't25' } });
ok(g(b, 'top').box.y + 25 === c0.H && g(b, 'top').box.sy === 25 && g(b, 'bottom').box.y === g(b0, 'bottom').box.y && g(b, 'bottom').box.sy === 25, 'üst aşağı, alt yuxarı (içəri) qalınlaşır');
ok(g(b, 'part:0').L === g(b0, 'part:0').L - 14 && g(b, 'part:0').box.y === g(b0, 'part:0').box.y + 7, 'arakəsmə hər iki ucdan qısaldı');
// nazik: içəri getmir, çöl üzdən nazikləşir; xəbərdarlıq yoxdur (şkaf böyümür)
b = run({ 'side:L': { matId: 't16' } });
ok(g(b, 'side:L').box.x === 0 && g(b, 'side:L').box.sx === 16 && g(b, 'top').L === g(b0, 'top').L + 2 && g(b, 'top').box.x === 16, 'nazik yan panel: çöl üz yerində, üst panel 2 mm uzandı');
// arakəsmə: simmetrik + xəbərdarlıq
b = run({ 'part:0': { matId: 't25' } });
const p0 = g(b0, 'part:0'), p1 = g(b, 'part:0');
ok(Math.abs((p1.box.x + p1.box.sx / 2) - (p0.box.x + p0.box.sx / 2)) < 0.01 && p1.box.sx === 25, 'arakəsmə ortadan qalınlaşır');
{ const L0 = b0.parts.filter(p => p.name === 'Rəf').map(p => p.L), L1 = b.parts.filter(p => p.name === 'Rəf').map(p => p.L); ok(L1.every((v, i) => v === L0[i] - 3.5), 'arakəsmənin hər iki tərəfindəki rəflər 3,5 mm qısaldı: ' + L0 + ' / ' + L1); }
// qapı: öndən çölə
const dk = b0.doorsInfo[0].key; b = run({ [dk]: { matId: 'mdf22' } });
const d0 = g(b0, dk), d1 = g(b, dk);
ok(d1.box.z === d0.box.z && d1.box.sz === 22 && d1.matId === 'mdf22', 'qapı öndən qalınlaşır: ' + JSON.stringify([d0.box.z, d0.box.sz, d1.box.z, d1.box.sz]));
// LDSP arxalıq üstə — arxaya çölə
{ const cb = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c0)), { backType: 'ldsp', backFit: 'over' }), S), bb = E.build(cb, S), bk = bb.parts.find(p => /^Arxa/.test(p.name));
  cb.mods = {}; const key = bk.key; ok(/^back:/.test(key || ''), 'arxalığın açarı var'); { cb.mods[key] = { matId: 'ldsp10' }; const b2 = E.build(E.normCabinet(cb, S), S), bk2 = b2.parts.find(p => p.key === key); ok(bk2.box.z === 0 && bk2.box.sz === 10 && b2.parts.find(p => p.key === 'side:L').box.z === 10 && b2.parts.find(p => p.key === 'side:L').Wd === bb.parts.find(p => p.key === 'side:L').Wd + 8, 'üstə vurulan arxalıq nazikləşdi, yanlar 8 mm dərinləşdi'); } }
// istifadəçinin halı: H 1000, üst panel yanların üstündə, 32 mm → yan 968
{ const c = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c0)), { H: 1000, top: 'over' }), S); add('t32', bodyId, 32);
  c.mods = { top: { matId: 't32' } }; const bb = E.build(E.normCabinet(c, S), S);
  ok(g(bb, 'side:L').L === 968 && g(bb, 'side:R').L === 968 && g(bb, 'top').box.y === 968 && bb.H === 1000, 'yan 1000 − 32 = 968: ' + g(bb, 'side:L').L); }
// 36 = 2 × 18: kəsimdə əsas lövhədən 2 ədəd
{ add('t36', bodyId, 36); const c = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c0)), { H: 1000, top: 'over', mods: { top: { matId: 't36' } } }), S), bb = E.build(c, S);
  ok(g(bb, 'side:L').L === 964 && g(bb, 'top').box.sy === 36, '36 mm üst panel');
  const cut = E.cutList(E.normProject({ cabinets: [c] }, S), S, false), row = cut.groups.find(x => x.mat.id === bodyId).rows.find(r => /Üst panel \(2 qat/.test(r.name));
  ok(row && row.qty === 2 && !cut.groups.some(x => x.mat.id === 't36'), '2 qat: əsas 18 mm lövhədən 2 ədəd'); }
// siyirmə: dayaq plankası sürüşür (kiçilmir), rels boşluğu 12,5 mm-dən az qalanda xəbərdarlıq
{ const mk = (t, inner) => { const c = JSON.parse(JSON.stringify(c0)); c.sections[0].mode = 'manual'; c.sections[0].items = [{ id: 'd1', type: 'drawer', y: 300, h: 180 }]; if (!inner) c.doorType = 'none'; c.mods = t ? { 'side:L': { matId: t } } : {}; return E.build(E.normCabinet(c, S), S); };
  const a0 = mk(null, true), a1 = mk('t25', true), pl0 = a0.parts.find(p => /dayaq/.test(p.name)), pl1 = a1.parts.find(p => /dayaq/.test(p.name));
  if (pl0) ok(pl1.box.sx === pl0.box.sx && pl1.box.x === pl0.box.x + 7, 'dayaq plankası sürüşdü, qalınlığı qaldı');
  ok(a1.warn.some(w => /rels üçün 12,5 mm/.test(w)) === (pl0 ? true : false) || !pl0, 'plankalı siyirmədə rels xəbərdarlığı');
  ok(!mk('t16', true).warn.some(w => /rels/.test(w)), 'nazik yan: rels xəbərdarlığı yoxdur'); }
// fuzz: təsadüfi şkaf + təsadüfi detalın qalınlığı → şkafın ümumi ölçüsü eyni (fasad / mismarlı DVP xaric), sınıq detal yoxdur
{ let seed = 777; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  [10, 16, 22, 25, 32, 36, 38].forEach(t => add('f' + t, bodyId, t)); let cnt = 0, bad = 0;
  const bbox = (b, ex) => { const o = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; b.parts.forEach(p => { if (!p.box || p.metal || p.leg || ex(p)) return; o.x0 = Math.min(o.x0, p.box.x); o.x1 = Math.max(o.x1, p.box.x + p.box.sx); o.y0 = Math.min(o.y0, p.box.y); o.y1 = Math.max(o.y1, p.box.y + p.box.sy); }); return o; };
  for (let it = 0; it < 900; it++) {
    const c = E.newCabinet(pick(Object.keys(E.PRESETS)), S); c.W = Math.round(400 + rnd() * 2600); c.H = Math.round(500 + rnd() * 2300); c.D = Math.round(300 + rnd() * 400);
    c.top = pick(['between', 'over', 'rails']); c.bottom = pick(['between', 'under']); c.backType = pick(['dvp', 'ldsp']); if (c.backType === 'ldsp' && rnd() < 0.5) c.backFit = 'over'; c.antresol = pick([0, 0, 450]);
    const cn = E.normCabinet(c, S); let b0; try { b0 = E.build(cn, S); } catch (e) { continue; }
    if (b0.isFree || b0.isCorner) continue;
    const cand = b0.parts.filter(p => p.key && p.box && !p.slant && !p.metal && !/Rəf/.test(p.name) && p.mat === 'body'); if (!cand.length) continue;
    const tp = pick(cand), t = pick([10, 16, 22, 25, 32, 36, 38]); cn.mods = Object.assign({}, cn.mods, { [tp.key]: Object.assign({}, (cn.mods || {})[tp.key], { matId: 'f' + t }) });
    const b1 = E.build(E.normCabinet(cn, S), S), ex = p => p.mat === 'facade' || p.group === 'door' || p.mat === 'back' || /Sokol/.test(p.name);
    const o0 = bbox(b0, ex), o1 = bbox(b1, ex), bp = b1.parts.find(p => p.box && !p.metal && (!(p.L > 0) || !(p.Wd > 0) || [p.box.sx, p.box.sy, p.box.sz].some(v => !(v > 0))));
    const same = ['x0', 'x1', 'y0', 'y1'].every(k => Math.abs(o0[k] - o1[k]) < 0.6), q = b1.parts.find(p => p.key === tp.key);
    cnt++; if (!same || bp || !q || Math.abs(Math.min(q.box.sx, q.box.sy, q.box.sz) - Math.min(t, Math.max(q.box.sx, q.box.sy, q.box.sz))) > 0.6) { bad++; if (bad < 4) console.log('FUZZ', tp.key, t, JSON.stringify(o0), JSON.stringify(o1), bp && bp.name, q && JSON.stringify(q.box)); }
  }
  ok(cnt > 60 && !bad, 'qalınlıq fuzz: ' + bad + ' / ' + cnt); }
// toxunmayan detallar dəyişmir: siyirmə qutusu, arakəsmənin üstündəki antresol rəfləri; DVP çölə qalınlaşır
{ const cd = JSON.parse(JSON.stringify(c0)); cd.sections[0].mode = 'manual'; cd.sections[0].items = [{ id: 'd1', type: 'drawer', y: 300, h: 180 }];
  const n0 = E.normCabinet(cd, S), x0 = E.build(n0, S); n0.mods = { 'side:L': { matId: 't25' } }; const x1 = E.build(E.normCabinet(n0, S), S);
  const box = b => JSON.stringify(b.parts.filter(p => /^Siyirmə (yanı|dibi|ön\/arxa)/.test(p.name)).map(p => p.box));
  ok(box(x0) === box(x1) && box(x0).length > 10, 'siyirmə qutusu dəyişmədi');
  const ant = b => JSON.stringify(b.parts.filter(p => p.name === 'Antresol rəfi').map(p => [p.L, p.box.x]));
  const bp = run({ 'part:0': { matId: 't25' } }); { const A0 = b0.parts.filter(p => p.name === 'Antresol rəfi'), A1 = bp.parts.filter(p => p.name === 'Antresol rəfi'); ok(A0.length === 2 && A1.every((p, i) => p.L === A0[i].L - 3.5), 'bütöv arakəsmə: antresol rəfləri də 3,5 mm qısaldı'); }
  ok(JSON.stringify(g(bp, 'side:L').box) === JSON.stringify(g(b0, 'side:L').box) && JSON.stringify(g(bp, 'top').box) === JSON.stringify(g(b0, 'top').box), 'yan / üst dəyişmədi');
  add('dvp6', c0.back, 6); const bk0 = b0.parts.find(p => /^back:/.test(p.key || '')), bd = run({ [bk0.key]: { matId: 'dvp6' } }), bk1 = bd.parts.find(p => p.key === bk0.key);
  ok(bk1.box.z === bk0.box.z - 3 && bk1.box.sz === 6 && g(bd, 'side:L').Wd === g(b0, 'side:L').Wd && g(bd, 'top').Wd === g(b0, 'top').Wd, 'DVP arxadan çölə qalınlaşır, yanlar dəyişmir'); }
// eyni müstəvidə, amma üst-üstə düşməyən detal dəyişmir
{ const c = JSON.parse(JSON.stringify(c0)); c.xp = [{ id: 'h1', x1: 100, y1: 1200, x2: 600, y2: 1200 }, { id: 'v1', x1: 1200, y1: 1209, x2: 1200, y2: 1800 }];
  const cn = E.normCabinet(c, S), v0 = E.build(cn, S).parts.find(p => p.key === 'xp:v1'); cn.mods = { 'xp:h1': { matId: 't25' } };
  const v1 = E.build(E.normCabinet(cn, S), S).parts.find(p => p.key === 'xp:v1'); ok(v0 && v0.box.y === 1209 && JSON.stringify(v0.box) === JSON.stringify(v1.box), 'kənardakı detal dəyişmədi: ' + JSON.stringify([v0 && v0.box, v1 && v1.box])); }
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
