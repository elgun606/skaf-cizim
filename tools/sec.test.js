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
// Aksesuarlar: normallaşma, yer, üst-üstə düşmə, en/dərinlik xəbərdarlıqları, smeta, ön görünüş
{ const base = E.normCabinet(E.newCabinet('hinged', S), S), bb = E.build(base, S), Hin = bb.mainTop - bb.innerBot, ws0 = bb.secs[0].w;
  const mk = (items, w) => { const c = JSON.parse(JSON.stringify(base)); Object.assign(c.sections[0], { mode: 'manual', items }); if (w) c.sections[0].w = w; const nc2 = E.normCabinet(c, S); return { c: nc2, b: E.build(nc2, S) }; };
  const own = (b2, re) => b2.warn.filter(w => /^Bölmə 1:/.test(w) && re.test(w));
  // naməlum növ → qab; hündürlük sərhədləri
  const nz = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(base)), { sections: [{ mode: 'manual', items: [{ type: 'acc', acc: 'xyz', h: 99999 }, { type: 'acc', acc: 'lift' }] }] }), S).sections[0].items;
  ok(nz[0].acc === 'tray' && nz[0].h === 1500 && nz[1].h === E.ACC.lift.h, 'aksesuar normallaşması səhv', nz);
  ok(E.normCabinet(Object.assign(JSON.parse(JSON.stringify(base)), { sections: [{ mode: 'manual', items: [{ type: 'shelf', acc: 'lift' }] }] }), S).sections[0].items[0].acc === undefined, 'rəfə aksesuar sahəsi düşdü');
  Object.keys(E.ACC).forEach(kind => { const A = E.ACC[kind];
    const r = mk([{ id: 'a1', type: 'acc', acc: kind, from: 'bottom', at: 100, count: 2, h: A.h }]); n++;
    const q = r.b.secs[0].accs; ok(q.length === 1 && Math.abs(q[0].y0 - r.b.innerBot - 100) < 0.6 && q[0].n === (A.stack ? 2 : 1), 'aksesuar yeri/sayı səhv', { kind, q });
    ok(Math.abs(q[0].y1 - q[0].y0 - A.h * (A.stack ? 2 : 1)) < 0.6, 'aksesuar hündürlüyü səhv', { kind, q });
    const inW = ws0 >= A.minW && ws0 <= A.maxW; ok(!own(r.b, /dardır|enə yoxdur/).length === inW, 'en xəbərdarlığı səhv', { kind, ws0, w: r.b.warn });
    n++;
    const cut = E.cutList({ cabinets: [r.c] }, S, false); ok(cut.hw.acc && cut.hw.acc[kind] > 0, 'aksesuar smetaya düşmədi', { kind, hw: cut.hw.acc });
    const fp = E.frontPrims(r.b, {}).prims; ok(fp.some(p => p.stroke === 'acc' && ((p.t === 'rect' && Math.abs(p.y - q[0].y0) < 1 && Math.abs(p.h - (q[0].y1 - q[0].y0)) < 1) || (p.t === 'line' && Math.abs(p.y1 - (q[0].y1 - 4)) < 1))), 'ön görünüşdə aksesuar yoxdur', kind);
  });
  // sığmır
  ok(own(mk([{ id: 'a', type: 'acc', acc: 'lift', from: 'top', at: Hin - 500, h: 950 }]).b, /sığmır/).length === 1, 'sığmayan lift xəbərdarlıqsız');
  ok(own(mk([{ id: 'a', type: 'acc', acc: 'lift', from: 'bottom', at: Hin - 500, h: 950 }]).b, /sığmır/).length === 1, 'yuxarıdan çıxan lift xəbərdarlıqsız');
  // rəflə üst-üstə: bloklayan aksesuar — xəbərdarlıq, bloklamayan (kəmərlik) — yox
  ok(own(mk([{ id: 's', type: 'shelf', from: 'bottom', at: 300 }, { id: 'a', type: 'acc', acc: 'trouser', from: 'bottom', at: 0, h: 700 }]).b, /üst-üstə/).length === 1, 'şalvarlıq rəflə üst-üstə — xəbərdarlıq yoxdur');
  ok(!own(mk([{ id: 's', type: 'shelf', from: 'bottom', at: 300 }, { id: 'a', type: 'acc', acc: 'belt', from: 'bottom', at: 0, h: 450 }]).b, /üst-üstə/).length, 'kəmərlik rəflə — yalançı xəbərdarlıq');
  ok(!own(mk([{ id: 's', type: 'shelf', from: 'bottom', at: 720 }, { id: 'a', type: 'acc', acc: 'trouser', from: 'bottom', at: 0, h: 700 }]).b, /üst-üstə/).length, 'yanaşı şalvarlıq/rəf — yalançı xəbərdarlıq');
  // asılqan aksesuarın içinə düşür
  ok(own(mk([{ id: 'r', type: 'rod', from: 'top', at: 200 }, { id: 'a', type: 'acc', acc: 'lift', from: 'top', at: 0, h: 950 }]).b, /borusu rəfə\/siyirməyə dəyir/).length === 1, 'boru lift zonasında — xəbərdarlıq yoxdur');
  // en: dar və geniş bölmə
  ok(own(mk([{ id: 'a', type: 'acc', acc: 'lift', from: 'top', at: 0, h: 950 }], 300).b, /dardır/).length === 1, 'dar bölmədə lift xəbərdarlıqsız');
  ok(own(mk([{ id: 'a', type: 'acc', acc: 'lift', from: 'top', at: 0, h: 950 }], 1400).b, /enə yoxdur/).length === 1, 'geniş bölmədə lift xəbərdarlıqsız');
  // smeta: qiymət parametrdən
  { const r = mk([{ id: 'a', type: 'acc', acc: 'trouser', from: 'bottom', at: 0, h: 700 }]); const S2 = E.normSettings({ hw: { acc: { trouser: 77 } } });
    const cu = E.cutList({ cabinets: [r.c] }, S2, false), cs = E.costing({ cabinets: [r.c] }, S2, cu, E.nestAll(cu, S2)), ln = JSON.stringify(cs); const L = (cs.hwl || []).find(x => /^Şalvarlıq/.test(x.name)); ok(L && L.unit === 77 && L.q === 1, 'şalvarlıq qiyməti smetada yoxdur', ln.slice(0, 300));
    const led = mk([{ id: 'a', type: 'acc', acc: 'led', from: 'top', at: 0, h: 20 }]); ok(Math.abs(E.cutList({ cabinets: [led.c] }, S, false).hw.acc.led - led.b.secs[0].w / 1000) < 1e-6, 'LED metrlə hesablanmadı'); }
  // resolveItems: aksesuarın hündürlüyü nəzərə alınır (aşağıdakından ölçülən rəf)
  { const r = mk([{ id: 's', type: 'shelf', from: 'below', at: 50 }, { id: 'a', type: 'acc', acc: 'basket', from: 'bottom', at: 0, count: 2, h: 200 }]);
    ok(Math.abs(r.b.secs[0].shelves[0] - (r.b.innerBot + 450)) < 0.6, 'aksesuarın üstündəki rəf səhv yerdə', r.b.secs[0].shelves); }
}
// petləli qapıda çəkilən aksesuar (qab, şalvarlıq) petləyə dəyir — xəbərdarlıq; kəmərlik (çəkilməyən) — yox; petlədən yuxarı — yox
{ const c = E.normCabinet(E.newCabinet('hinged', S), S), Z = E.drawerZone(c, S, 0);
  const hw2 = (acc, at, h) => { const c1 = JSON.parse(JSON.stringify(c)); Object.assign(c1.sections[0], { mode: 'manual', items: [{ id: 'a', type: 'acc', acc, from: 'bottom', at, h }] }); return E.build(E.normCabinet(c1, S), S).warn.filter(w => /petlənin yerinə düşür/.test(w)); };
  ok(hw2('tray', 0, 100).length === 1 && /çəkilən aksesuar/.test(hw2('tray', 0, 100)[0]), 'petləyə dəyən qaba xəbərdarlıq yoxdur', hw2('tray', 0, 100));
  ok(hw2('trouser', 300, 700).length === 1, 'orta petləyə dəyən şalvarlığa xəbərdarlıq yoxdur');
  ok(!hw2('belt', 0, 450).length, 'kəmərliyə yalançı petlə xəbərdarlığı');
  ok(!hw2('tray', Z.lift, 100).length, 'petlədən yuxarıdakı qaba xəbərdarlıq verildi', Z);
  ok(hw2('tray', Z.lift - 25, 100).length === 1, 'petləyə çox yaxın qaba xəbərdarlıq yoxdur', Z); }
ok(n > 3000, 'az yoxlama oldu', n);
console.log(bad ? 'bölmə düzülüşləri: ' + bad + ' problem (' + n + ' yoxlama)' : 'bölmə düzülüşləri: problem yoxdur (' + n + ' yoxlama)');
process.exitCode = bad ? 1 : 0;
