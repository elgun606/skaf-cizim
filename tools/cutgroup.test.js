// Kəsim siyahısı modullar üzrə: hər modulun korpusu ayrıca, qapı/fasadlar sonda (haranın qapısı), mətbəx sokolu/tacı ayrıca; say dəyişmir
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ kəsim qrupları:', m); } };
const S = E.normSettings({});
const mk = k => { const c = E.normCabinet(E.newCabinet(k, S), S); if (c.gen) { c.panels = E.genPanels(c.gen); return E.normCabinet(c, S); } return c; };
let p = E.normProject({ cabinets: [], plan: E.kitchenRoom(4200, 3200, 2700) }, S);
p = E.kitchenApply(p, S, { shape: 'L', walls: [0, 1], penal: { n: 1, W: 600, at: 'next' }, extra: { tac: true } }).project;
const free = Object.keys(E.PRESETS).filter(k => E.PRESETS[k].free);
['hinged'].concat(['wic', 'hall', 'van', 'tru'].map(x => free.find(k => k.startsWith(x))).filter(Boolean)).forEach(k => p.cabinets.push(mk(k)));
p = E.normProject(p, S);
const tot = c => c.groups.reduce((s, g) => s + g.count, 0), A = E.cutList(p, S, false), B = E.cutList(p, S, true), M = E.cutList(p, S, 'mod');
ok(tot(A) === tot(M) && tot(B) === tot(M), 'detal sayı dəyişdi: ' + tot(A) + ' / ' + tot(B) + ' / ' + tot(M));
let fronts = 0;
M.groups.forEach(g => {
  let lastRk = -1, lastCi = -1;
  g.rows.forEach(r => {
    ok(r.rk >= lastRk, g.mat.name + ': bölmələr qarışıqdır (' + r.name + ')');
    if (r.rk === lastRk && r.rk !== 1) ok(r.ci >= lastCi, g.mat.name + ': modullar sıra ilə deyil');
    lastRk = r.rk; lastCi = r.ci;
    ok(r.ci >= 0 && r.ci < p.cabinets.length, r.name + ': modul yoxdur');
    ok(Object.keys(r.cabs).length === 1, r.name + ': bir sətirdə bir neçə modul');
    const front = /^Qapı|Siyirmə fasadı|qapısı|fasad/i.test(r.name);
    if (r.rk === 2) fronts++;
    if (/^Qapı \(/.test(r.name) || r.name === 'Siyirmə fasadı') ok(r.rk === 2, r.name + ' (Ş' + (r.ci + 1) + '): qapı sonda deyil');
    if (/^(Yan panel|Alt panel|Üst panel|Rəf|Arxa divar)$/.test(r.name)) ok(r.rk === 0, r.name + ': korpus qapılar bölməsinə düşüb');
    if (/\(mətbəx/.test(r.name)) ok(r.rk === 1, r.name + ': mətbəxin ümumi detalı ayrıca deyil');
  });
});
ok(fronts > 20, 'qapı sətirləri az: ' + fronts);
ok(p.cabinets.some(c => E.cabWhere(c) === 'penal') && p.cabinets.some(c => E.cabWhere(c) === 'alt modul'), 'modulun yeri (alt/penal) tapılmadı');
console.log((bad ? '✗' : '✓') + ' kəsim qrupları: ' + checks + ' yoxlama, ' + bad + ' problem');
process.exit(bad ? 1 : 0);
