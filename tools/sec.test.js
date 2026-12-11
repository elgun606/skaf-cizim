// Bölmənin hazır düzülüşləri: hər forma bölməyə sığır, asılqanın altında yer qalır, rəf/siyirmə üst-üstə düşmür
const E = require('../www/js/engine.js');
const S = E.normSettings({});
let bad = 0, seed = 11, n = 0;
const ok = (c, m, x) => { if (!c) { bad++; if (bad < 25) console.log('■ düzülüş:', m, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const want = { long: { rods: 1, dr: 0 }, double: { rods: 2, dr: 0 }, hangShelf: { rods: 1, dr: 0 }, hangDrw: { rods: 1, dr: 1 }, shelves: { rods: 0, dr: 0 }, drwShelf: { rods: 0, dr: 2 } };
const kinds = Object.keys(E.PRESETS).filter(k => { try { const c = E.newCabinet(k, S); return !E.isFreeKind(c.kind) && !E.isCornerKind(c.kind) && c.sections && c.sections.length; } catch (e) { return false; } });
for (let t = 0; t < 600; t++) {
  const k = kinds[Math.floor(rnd() * kinds.length)], c0 = E.newCabinet(k, S);
  c0.H = Math.round(700 + rnd() * 2000); if (rnd() < 0.3) c0.antresol = 0;
  const c = E.normCabinet(c0, S), b = E.build(c, S), Hin = b.mainTop - b.innerBot, si = Math.floor(rnd() * c.sections.length);
  E.SEC_PRESETS.forEach(P => {
    if (Hin < P.min) return;
    const c2 = JSON.parse(JSON.stringify(c)); Object.assign(c2.sections[si], E.secPreset(P.id, Hin, b.t, S.drawerH));
    const n2 = E.normCabinet(c2, S), b2 = E.build(n2, S), sc = b2.secs[si], cfg = { k, H: c.H, Hin, sec: si, preset: P.id };
    n++;
    const ws = b2.warn.filter(w => w.startsWith('Bölmə ' + (si + 1) + ':') && !/dərinlik azdır|kupe qapılarının birləşmə/.test(w));   // bunlar şkafın özünə aiddir (dayaz şkaf, kupe), düzülüşə yox
    ok(!ws.length, 'düzülüş xəbərdarlıq verir', Object.assign({ ws }, cfg));
    const rods = b2.hw.rods - E.build(Object.assign(JSON.parse(JSON.stringify(n2)), { sections: n2.sections.map((s, i) => (i === si ? Object.assign({}, s, { mode: 'auto', rod: false, items: [] }) : s)) }), S).hw.rods;
    ok(rods === want[P.id].rods, 'asılqan sayı səhv', Object.assign({ rods }, cfg));
    ok(sc.drawers.length >= want[P.id].dr && (want[P.id].dr || sc.drawers.length === 0), 'siyirmə sayı səhv', Object.assign({ d: sc.drawers.length }, cfg));
    if (want[P.id].rods && Hin >= 1700) ok(sc.shelves.some(y => Math.abs((b2.mainTop - y - b2.t) - 300) < 1), 'papaq rəfi yuxarıdan 300 mm-də deyil', cfg);
    if (P.id === 'shelves') ok(sc.shelves.length >= 1 && n2.sections[si].mode === 'auto', 'rəflər düzülüşü səhv', cfg);
  });
}
ok(n > 1500, 'az yoxlama oldu', n);
console.log(bad ? 'bölmə düzülüşləri: ' + bad + ' problem (' + n + ' yoxlama)' : 'bölmə düzülüşləri: problem yoxdur (' + n + ' yoxlama)');
process.exitCode = bad ? 1 : 0;
