// LDSP arxalıq: yanların arasında (əvvəlki kimi) və üstə — korpus irəli çəkilir, arxalıq bütün arxanı örtür
const assert = require('assert'); const E = require('../www/js/engine.js'); const S = E.normSettings({});
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };
const mk = (kind, extra) => E.normCabinet(Object.assign(E.newCabinet(kind, S), extra), S);
const sig = b => b.parts.filter(p => !/^Arxa/.test(p.name) && !/^(side:|aside:|(top|bottom|ltop|abot)(:s\d+)?$|lrail:b|arail:b)/.test(p.key || '')).map(p => [p.key, p.name, p.L, p.Wd, p.box && [p.box.x, p.box.y, p.box.z, p.box.sx, p.box.sy, p.box.sz]]);
// 1. əvvəlki şkaflar dəyişmir (backFit yoxdur)
{ const a = mk('hinged', { backType: 'ldsp' }), b = mk('hinged', { backType: 'ldsp', backFit: 'inset' });
  ok(!('backFit' in a) && !('backFit' in b), 'yanların arasında — standart, saxlanmır');
  ok(!('backFit' in mk('hinged', { backType: 'dvp', backFit: 'over' })), 'DVP-də «üstə» yoxdur'); }
for (const kind of Object.keys(E.PRESETS)) {
  const c0 = E.newCabinet(kind, S); if (E.isFreeKind(c0.kind) || E.isCornerKind(c0.kind)) continue;
  for (const ant of [0, 1]) {
    const ex = { backType: 'ldsp' }; if (ant && c0.H >= 2000) Object.assign(ex, { antresol: 450, antMode: 'box', doors: c0.doors.type === 'sliding' ? { type: 'hinged', count: 0 } : c0.doors });
    const ci = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c0)), ex), S), co = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c0)), ex, { backFit: 'over' }), S), bi = E.build(ci, S), bo = E.build(co, S), t = bo.t;
    if (bi.warn.some(w => /sığmır/.test(w))) continue;
    // 2. içindəkilər eyni qalır, yalnız korpus və arxalıq dəyişir
    ok(JSON.stringify(sig(bi)) === JSON.stringify(sig(bo)), kind + ': daxili detallar dəyişdi');
    // 3. korpus arxalığın qalınlığı qədər qısa və irəlidə
    ['side:L', 'side:R', 'top', 'bottom', 'aside:L', 'ltop', 'abot'].forEach(k => { const pi = bi.parts.find(p => p.key === k), po = bo.parts.find(p => p.key === k); if (!pi || !po) return;
      if (pi.box.z > 0.5) { ok(po.Wd === pi.Wd && po.box.z === pi.box.z, kind + ': arxaya çatmayan ' + k + ' dəyişməməlidir'); return; }
      ok(Math.abs(po.Wd - (pi.Wd - t)) < 0.6 && Math.abs(po.box.z - t) < 0.01 && Math.abs(po.box.z + po.box.sz - (pi.box.z + pi.box.sz)) < 0.01, kind + ': ' + k + ' irəli çəkilmədi'); });
    // 4. arxalıq bütün eni və hündürlüyü örtür, heç bir detal onun içinə girmir
    const backs = bo.parts.filter(p => /^Arxa divar/.test(p.name));
    const xs = Math.min(...backs.map(p => p.box.x)), xe = Math.max(...backs.map(p => p.box.x + p.box.sx)), ys = Math.min(...backs.map(p => p.box.y)), ye = Math.max(...backs.map(p => p.box.y + p.box.sy));
    const carc = bo.parts.filter(p => /^(side:|aside:|(top|bottom)(:s\d+)?$)/.test(p.key || ''));
    const cx0 = Math.min(...carc.map(p => p.box.x)), cx1 = Math.max(...carc.map(p => p.box.x + p.box.sx)), cy0 = Math.min(...carc.map(p => p.box.y)), cy1 = Math.max(...carc.map(p => p.box.y + p.box.sy));
    if (!co.sections.some(q => q.kombi)) ok(Math.abs(xs - cx0) < 0.6 && Math.abs(xe - cx1) < 0.6 && ys <= cy0 + 0.6 && Math.abs(ye - cy1) < 0.6, kind + ': arxalıq korpusu örtmür ' + [xs, xe, ys, ye] + ' vs ' + [cx0, cx1, cy0, cy1]);
    ok(backs.every(p => p.box.z === 0 && p.box.sz === t && /üstə/.test(p.name)), kind + ': arxalığın yeri/adı');
    const intr = bo.parts.filter(p => p.box && !/^Arxa/.test(p.name) && p.group !== 'door' && p.box.z < t - 0.5 && p.box.sz > 0 && p.box.y + p.box.sy > ys + 1 && p.box.y < ye - 1 && p.box.x + p.box.sx > xs + 1 && p.box.x < xe - 1 && !/Sokol|ayaq|Ayaq|Plintus|plintus|Səth|səth/i.test(p.name));
    ok(!intr.length, kind + ': arxalığın içinə girən detal: ' + intr.map(p => p.name).join(', '));
    // 5. ümumi dərinlik eyni, kromka çöl kənarlarda
    ok(Math.abs(Math.max(...bo.parts.filter(p => p.box && /^(side:)/.test(p.key)).map(p => p.box.z + p.box.sz)) - Math.max(...bi.parts.filter(p => p.box && /^(side:)/.test(p.key)).map(p => p.box.z + p.box.sz))) < 0.01, kind + ': dərinlik dəyişdi');
    if (!co.sections.some(q => q.kombi)) ok(backs.some(p => p.edges && p.edges[0] > 0) && backs.some(p => p.edges && p.edges[1] > 0), kind + ': çöl kənarlarda kromka yoxdur');
    n++;
  }
}
// 6. kəsim siyahısı və kənar dəyişikliyi (ext) üstə rejimdə də işləyir
{ const c = mk('hinged', { backType: 'ldsp', backFit: 'over' }); c.mods = { 'side:L': { ext: { y1: 30 } } };
  const cn = E.normCabinet(c, S), b = E.build(cn, S), sd = b.parts.find(p => p.key === 'side:L');
  ok(sd.box.z === b.t && sd.L === E.build(E.normCabinet(Object.assign(JSON.parse(JSON.stringify(cn)), { mods: {} }), S), S).parts.find(p => p.key === 'side:L').L + 30, 'kənar dəyişikliyi');
  const cut = E.cutList(E.normProject({ cabinets: [cn] }, S), S, false);
  ok(cut.groups.some(g => g.rows.some(r => /üstə/.test(r.name))), 'kəsim siyahısında «Arxa divar (LDSP, üstə)»'); }
console.log('arxalıq: problem yoxdur (' + n + ' yoxlama)');
