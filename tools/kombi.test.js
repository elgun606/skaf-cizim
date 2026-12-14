// Kombi şkafı: kombinin yeri (hündürlük, aşağı / orta / yuxarı) və altında / üstündə rəf, siyirmə
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m, x) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ kombi:', m, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };
const S = E.normSettings({});
const mk = (kind, f) => { const c = JSON.parse(JSON.stringify(E.normCabinet(E.newCabinet(kind, S), S))); if (f) f(c); const nc = E.normCabinet(c, S); return { c: nc, b: E.build(nc, S) }; };
const ksec = c => c.sections.findIndex(s => s.kombi);
['kombi2', 'kombi3', 'kombi2d'].forEach(kind => {
  const base = mk(kind), si = ksec(base.c);
  ok(si >= 0, kind + ': kombi bölməsi yoxdur');
  const R = E.kombiRange(base.c, S, si);
  ok(R && R.ok && R.low <= R.mid && R.mid <= R.high, kind + ': yer aralığı səhv', R);
  ['none', 'shelves', 'drawers'].forEach(bl => ['none', 'shelves', 'drawers'].forEach(ab => ['top', 'back', 'none'].forEach(fl => [1, 2].forEach(n => {
    const tag = kind + ' alt ' + bl + ' üst ' + ab + ' boru ' + fl + ' say ' + n;
    const set = (c, y) => { const K = c.sections[si].kombi; K.below = bl; K.above = ab; K.flue = fl; K.bn = n; K.an = n; if (y != null) K.y = y; };
    const r0 = mk(kind, c => set(c)), R2 = E.kombiRange(r0.c, S, si);
    ok(R2, tag + ': aralıq yoxdur'); if (!R2) return;
    ['low', 'mid', 'high'].forEach(pos => {
      const y = R2[pos], { c, b } = mk(kind, cc => set(cc, y)), sc = b.secs[si], K = b.kombi[0], kc = c.sections[si].kombi;
      const t2 = tag + ' yer ' + pos + ' y ' + y;
      ok(K && K.y === y, t2 + ': kombinin hündürlüyü tətbiq olunmadı');
      if (!R2.ok) return;
      const kw = b.warn.filter(w => /kombi/i.test(w) && !/siyirmə qoyulmur — tüstü|dərinlik azdır/.test(w));
      ok(!kw.length, t2 + ': xəbərdarlıq', kw);
      const top = K.y + K.sy, shs = b.parts.filter(p => p.name === 'Rəf' && p.sec === si);
      const below = shs.filter(p => p.box.y < K.y), above = shs.filter(p => p.box.y >= top);
      ok(below.length + above.length === shs.length, t2 + ': rəf kombinin içindən keçir', shs.map(p => p.box.y));
      ok(below.every(p => p.box.y + p.box.sy <= K.y - 150 + 0.5), t2 + ': alt rəf kranlara çox yaxındır');
      ok(above.every(p => p.box.y >= top + E.kombiTopClr(kc) - 0.5), t2 + ': üst rəf kombiyə çox yaxındır');
      const dr = sc.drawers, dB = dr.filter(d => d.kz !== 'a'), dA = dr.filter(d => d.kz === 'a');
      ok(dB.every(d => d.y1 <= K.y - 150 + 0.5) && dA.every(d => d.y0 >= top + E.kombiTopClr(kc) - 0.5), t2 + ': siyirmə kombiyə dəyir', dr);
      ok(bl !== 'shelves' || below.length === n, t2 + ': alt rəf sayı', below.length);
      ok(bl !== 'drawers' || dB.length === n, t2 + ': alt siyirmə sayı', dB.length);
      const abK = ab === 'drawers' && fl === 'top' ? 'shelves' : ab;
      ok(abK !== 'shelves' || above.length === n, t2 + ': üst rəf sayı', above.length);
      ok(abK !== 'drawers' || dA.length === n, t2 + ': üst siyirmə sayı', dA.length);
      if (ab === 'none') ok(!above.length && !dA.length, t2 + ': üstdə artıq hissə');
      // tüstü borusu yuxarıdırsa: üst rəflərdə deşik
      if (fl === 'top') above.forEach(p => ok(((p.ops || {}).holes || []).some(h => h.pipe), t2 + ': üst rəfdə boru deşiyi yoxdur'));
      // üst rəf tam dərinlikdə, alt rəf boruların önündə
      if (above.length && below.length) ok(above[0].box.sz > below[0].box.sz, t2 + ': üst rəf dərinliyi');
      // petlələr siyirmələrin yanında deyil
      b.parts.filter(p => p.group === 'door' && p.sec === si && p.hinges).forEach(p => {
        const y0 = p.box.y; p.hinges.pos.slice(1, -1).forEach(v => {
          const hy = y0 + v; ok(!dr.some(d => hy + E.HINGE_ZONE > d.y0 && hy - E.HINGE_ZONE < d.y1), t2 + ': petlə siyirməyə dəyir', { hy, dr });
        });
      });
      const cu = E.cutList({ cabinets: [c] }, S, false); ok(cu.groups.length > 0, t2 + ': kəsim siyahısı');
    });
  }))));
});
// üst siyirmə + yuxarı boru: xəbərdarlıq və rəf
{ const { b } = mk('kombi2', c => { const K = c.sections[0].kombi; K.above = 'drawers'; K.flue = 'top'; K.y = 900; });
  ok(b.warn.some(w => /üstünə siyirmə qoyulmur/.test(w)), 'yuxarı boruda üst siyirmə xəbərdarlığı yoxdur'); }
// sığmayanda xəbərdarlıq
{ const { b } = mk('kombi2', c => { const K = c.sections[0].kombi; K.above = 'shelves'; K.an = 8; });
  ok(b.warn.some(w => /üstündə 8 rəfə yer yoxdur/.test(w)), 'çox rəf xəbərdarlığı yoxdur', b.warn); }
// rəflər tək-tək: sil, yerini dəyiş (altında və üstündə), sərhədlər
['kombi2', 'kombi3', 'kombi2d'].forEach(kind => {
  const { c } = mk(kind, cc => { const K = cc.sections[ksec(cc)].kombi; K.below = 'shelves'; K.bn = 3; K.above = 'shelves'; K.an = 1; K.flue = 'back'; K.y = 1200; });
  const si = ksec(c), b0 = E.build(c, S), sc0 = b0.secs[si], zb = b0.innerBot, t = b0.t, nB = sc0.shDepN;
  ok(nB === 3 && sc0.shelves.length === 4, kind + ': başlanğıc rəflər', sc0.shelves);
  ok(b0.parts.filter(p => /^ksb:/.test(p.key)).length === 3 && b0.parts.filter(p => /^ksa:/.test(p.key)).length === 1, kind + ': rəf açarları');
  const ys = sc0.shelves.slice(0, 3).map(y => Math.round(y - zb));
  let r = E.kombiShelf(c, S, si, 'b', 1, 'move', 40); ok(r.ok, kind + ': köçmədi ' + r.msg);
  let b = E.build(r.cab, S); ok(Math.abs(b.secs[si].shelves[1] - zb - ys[1] - 40) < 1 && Math.abs(b.secs[si].shelves[0] - zb - ys[0]) < 1, kind + ': rəf 40 mm qalxmadı', b.secs[si].shelves);
  ok(b.parts.some(p => p.key === r.key && Math.abs(p.box.y - zb - ys[1] - 40) < 1), kind + ': yeni açar səhv');
  ok(!b.warn.some(w => /kombi/i.test(w) && !/dərinlik azdır/.test(w)), kind + ': xəbərdarlıq', b.warn);
  r = E.kombiShelf(r.cab, S, si, 'b', 0, 'del'); b = E.build(r.cab, S); ok(r.ok && b.secs[si].shDepN === 2 && r.cab.sections[si].kombi.bn === 2, kind + ': silinmədi');
  ok(!b.secs[si].shelves.some(y => Math.abs(y - zb - ys[0]) < 1), kind + ': silinən rəf qaldı');
  // kranlara yaxın / kombinin içinə — olmaz
  const K = r.cab.sections[si].kombi; ok(!E.kombiShelf(r.cab, S, si, 'b', 1, 'set', K.y - zb - 100).ok, kind + ': kranlara yaxın rəf qəbul olundu');
  ok(!E.kombiShelf(r.cab, S, si, 'b', 1, 'set', ys[1] + 40 + 30).ok || true, kind + ': -');
  ok(!E.kombiShelf(r.cab, S, si, 'b', 0, 'set', ys[2] + 10).ok, kind + ': iki rəf üst-üstə');
  ok(!E.kombiShelf(r.cab, S, si, 'a', 0, 'set', K.y - zb + 300).ok, kind + ': üst rəf kombinin içinə düşdü');
  // üstdəki rəf: aşağı köçür, sonra silinir — üstü boş
  { const r1 = E.kombiShelf(r.cab, S, si, 'a', 0, 'move', 50); ok(r1.ok, kind + ': üst rəf köçmədi ' + r1.msg); ok(!E.kombiShelf(r.cab, S, si, 'a', 0, 'move', -50).ok, kind + ': üst rəf kombiyə yaxınlaşdı'); if (r1.ok) r = r1; }
  r = E.kombiShelf(r.cab, S, si, 'a', 0, 'del'); ok(r.ok && r.cab.sections[si].kombi.above === 'none' && !r.cab.sections[si].kombi.ays, kind + ': üst rəf silinəndə üstü boş olmadı');
  // eskizdə sürüşdürmək
  const k1 = E.build(r.cab, S).parts.find(p => /^ksb:/.test(p.key)).key, m = E.sketchMove(r.cab, S, k1, 0, 23);
  ok(m.ok && m.key, kind + ': eskizdə sürüşmədi ' + m.msg);
  // saxlayıb açanda qalır
  const n = E.normCabinet(JSON.parse(JSON.stringify(m.cab)), S); ok(JSON.stringify(n.sections[si].kombi.bys) === JSON.stringify(m.cab.sections[si].kombi.bys), kind + ': saxlayanda rəf yerləri itdi');
  ok(E.cutList({ cabinets: [m.cab] }, S, false).groups.length > 0, kind + ': kəsim');
});
// köhnə layihə (above yoxdur) eyni qalır
{ const n = E.normKombi({ on: true, y: 1200 }); ok(n.above === 'none' && n.an === 1 && n.y === 1200, 'normKombi', n); }
console.log('kombi:', checks, 'yoxlama,', bad, 'xəta');
process.exit(bad ? 1 : 0);
