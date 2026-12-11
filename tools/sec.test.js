// Bölmənin hazır düzülüşləri: hər forma bölməyə sığır, asılqanın altında yer qalır, rəf/siyirmə üst-üstə düşmür
const E = require('../www/js/engine.js');
const S = E.normSettings({});
let bad = 0, seed = 11, n = 0;
const ok = (c, m, x) => { if (!c) { bad++; if (bad < 25) console.log('■ düzülüş:', m, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const want = { long: { rods: 1, dr: 0 }, double: { rods: 2, dr: 0 }, hangShelf: { rods: 1, dr: 0 }, hangDrw: { rods: 1, dr: 1 }, shelves: { rods: 0, dr: 0 }, drwShelf: { rods: 0, dr: 2 },
  hangShelfDrw: { rods: 1, dr: 1 }, hangMid: { rods: 1, dr: 0 }, hangLow: { rods: 1, dr: 0 }, drawersMany: { rods: 0, dr: 3 }, shelvesDense: { rods: 0, dr: 0 }, shoes: { rods: 0, dr: 0 }, open: { rods: 0, dr: 0 } };
const kinds = Object.keys(E.PRESETS).filter(k => { try { const c = E.newCabinet(k, S); return !E.isFreeKind(c.kind) && !E.isCornerKind(c.kind) && c.sections && c.sections.length; } catch (e) { return false; } });
for (let t = 0; t < 600; t++) {
  const k = kinds[Math.floor(rnd() * kinds.length)], c0 = E.newCabinet(k, S);
  c0.H = Math.round(700 + rnd() * 2000); if (rnd() < 0.3) c0.antresol = 0;
  const c = E.normCabinet(c0, S), b = E.build(c, S), Hin = b.mainTop - b.innerBot, si = Math.floor(rnd() * c.sections.length);
  E.SEC_PRESETS.forEach(P => {
    if (Hin < P.min) return;
    const c2 = JSON.parse(JSON.stringify(c)); Object.assign(c2.sections[si], E.secPreset(P.id, Hin, b.t, S.drawerH, E.drawerZone(c, S, si)));
    const n2 = E.normCabinet(c2, S), b2 = E.build(n2, S), sc = b2.secs[si], cfg = { k, H: c.H, Hin, sec: si, preset: P.id };
    n++;
    const ws = b2.warn.filter(w => w.startsWith('Bölmə ' + (si + 1) + ':') && !/dərinlik azdır|kupe qapılarının birləşmə/.test(w));   // bunlar şkafın özünə aiddir (dayaz şkaf, kupe), düzülüşə yox
    ok(!ws.length, 'düzülüş xəbərdarlıq verir', Object.assign({ ws }, cfg));
    const rods = b2.hw.rods - E.build(Object.assign(JSON.parse(JSON.stringify(n2)), { sections: n2.sections.map((s, i) => (i === si ? Object.assign({}, s, { mode: 'auto', rod: false, items: [] }) : s)) }), S).hw.rods;
    ok(rods === want[P.id].rods, 'asılqan sayı səhv', Object.assign({ rods }, cfg));
    const Z = E.drawerZone(c, S, si), roomDr = Math.floor((Math.min(Z.cap, Hin) - Z.lift) / S.drawerH);
    ok((sc.drawers.length >= Math.min(want[P.id].dr, roomDr)) && (want[P.id].dr || sc.drawers.length === 0), 'siyirmə sayı səhv', Object.assign({ d: sc.drawers.length, Z }, cfg));
    if (sc.drawers.length && Z.lift > 0) ok(Math.min(...sc.drawers.map(d => d.y0)) - b2.innerBot >= Z.lift - 0.5, 'siyirmə petlənin altında qaldı', Object.assign({ Z }, cfg));
    if (want[P.id].rods && (Hin >= 1950 || (Hin >= 1700 && P.id !== 'double')) && /^(long|double|hangShelf|hangDrw|hangShelfDrw)$/.test(P.id)) ok(sc.shelves.some(y => Math.abs((b2.mainTop - y - b2.t) - 300) < 1), 'papaq rəfi yuxarıdan 300 mm-də deyil', cfg);
    if (P.id === 'open') ok(sc.shelves.length === 0 && !sc.drawers.length, 'boş bölmə boş deyil', cfg);
    if (P.id === 'shoes') ok(sc.shelves.filter(y => y - b2.innerBot < Math.min(Hin * 0.6, 1300)).length >= (Hin >= 1200 ? 3 : 2), 'ayaqqabılıqda sıx rəf yoxdur', cfg);
    if (P.id === 'shelves') ok(sc.shelves.length >= 1 && n2.sections[si].mode === 'auto', 'rəflər düzülüşü səhv', cfg);
  });
}
// bütöv şkaf variantları: hər variant mövcud düzülüşlərdən ibarətdir, bölmə sayına uyğundur
for (let k = 2; k <= 7; k++) { const L = E.cabCombos(k); ok(L.length >= 6, k + ' bölməli şkaf üçün az variant', L.length); L.forEach(cb => ok(cb.length === k && cb.every(id => E.SEC_PRESETS.some(P => P.id === id)), 'variant səhvdir', cb)); }
// variant bütöv şkafa tətbiq olunanda heç bir bölmə xəbərdarlıq vermir
let nc = 0;
for (let t = 0; t < 300; t++) {
  const k = kinds[Math.floor(rnd() * kinds.length)], c0 = E.newCabinet(k, S); c0.H = Math.round(1800 + rnd() * 900);
  const c = E.normCabinet(c0, S); if (c.sections.length < 2) continue; const b = E.build(c, S), Hin = b.mainTop - b.innerBot;
  E.cabCombos(c.sections.length).forEach(cb => {
    if (cb.some(id => Hin < E.SEC_PRESETS.find(P => P.id === id).min)) return;
    const c2 = JSON.parse(JSON.stringify(c)); cb.forEach((id, i) => Object.assign(c2.sections[i], E.secPreset(id, Hin, b.t, S.drawerH, E.drawerZone(c, S, i))));
    const b2 = E.build(E.normCabinet(c2, S), S), ws = b2.warn.filter(w => /^Bölmə \d+:/.test(w) && !/dərinlik azdır|kupe qapılarının birləşmə/.test(w)); nc++;
    ok(!ws.length, 'variant xəbərdarlıq verir', { k, H: c.H, cb, ws });
  });
}
ok(nc > 300, 'variantlar az yoxlandı', nc);
// petləli qapı arxasında ən aşağıdan başlayan siyirmə — xəbərdarlıq; petlədən yuxarı qaldırılanda — yox
{ const c0 = E.newCabinet('hinged', S), c = E.normCabinet(c0, S), si = 0, Z = E.drawerZone(c, S, si);
  ok(Z.lift >= 90 && Z.lift <= 160, 'alt petlənin zonası ağlabatan deyil', Z);
  const c1 = JSON.parse(JSON.stringify(c)); Object.assign(c1.sections[si], { mode: 'manual', items: [{ id: 'd1', type: 'drawer', from: 'bottom', at: 0, count: 2, h: 180 }] });
  ok(E.build(E.normCabinet(c1, S), S).warn.some(w => /petlənin yerinə düşür/.test(w)), 'petləyə dəyən siyirməyə xəbərdarlıq yoxdur');
  c1.sections[si].items[0].at = Z.lift;
  ok(!E.build(E.normCabinet(c1, S), S).warn.some(w => /petlənin yerinə düşür/.test(w)), 'petlədən yuxarıdakı siyirməyə xəbərdarlıq verildi'); }
ok(n > 3000, 'az yoxlama oldu', n);
console.log(bad ? 'bölmə düzülüşləri: ' + bad + ' problem (' + n + ' yoxlama)' : 'bölmə düzülüşləri: problem yoxdur (' + n + ' yoxlama)');
process.exitCode = bad ? 1 : 0;
