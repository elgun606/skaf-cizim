// qapı sayı (1 / 2) soyuducu, penal, antresol, aspirator modullarında; kəsim ölçüsündən 1–2 mm kromka
const E = require('../www/js/engine.js'), S = E.normSettings({}), bad = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■', m); } };
const mk = o => { const p = E.normProject({ cabinets: [] }, S); p.plan = E.kitchenRoom(4600, 3300, 2700); return E.kitchenApply(p, S, E.normKitchen(Object.assign({ replace: true, shape: 'line', walls: [0], penal: { n: 1 } }, o))).project; };
const doors = (c, S2) => E.build(c, S2 || S).parts.filter(q => q.group === 'door').map(q => q.name + q.box.sx + 'x' + q.box.sy + '@' + q.box.y).sort();
let zn = 0;
for (const join of ['sep', 'side']) for (const box of ['full', 'side', 'top', 'frame', 'niche']) { const p = mk({ ant: { on: true, H: 0, join }, fridge: box === 'niche' ? { type: 'built' } : { type: 'free', box } }), T = join + '/' + box + ': ';
  p.cabinets.forEach((c, i) => { const r = E.kitRoleOf(c), I = E.kitQuickInfo(p, S, i, true), Z = E.kitDoorZones(c, S);
    if (['hood', 'ant', 'wall', 'penal'].includes(r)) ok(I.doorEdit, T + r + ' qapı seçimi yoxdur');
    if (r === 'fridge' && doors(c).length) ok(Z.length > 0, T + 'soyuducuda qapı seçimi yoxdur');
    if (c.kantJ && c.antresol > 0) ok(Z.some(z => z.id === 'ant'), T + 'ortaq yanlı antresolun qapı seçimi yoxdur');
    Z.forEach(z => { for (const n of [1, 2]) { zn++; const q = E.kitDoorZoneSet(p, S, i, z.id, n); ok(q.ok, T + z.name); const Y = E.kitDoorZones(q.cab, S), y = Y.find(a => a.id === z.id); ok(y && y.k === n, T + c.name + ' ' + z.name + ' → ' + n);
      ok(Y.filter(a => a.id !== z.id).every(a => a.k === Z.find(b => b.id === a.id).k), T + z.name + ' başqa qapını dəyişdi'); const d = E.normCabinet(E.clone(q.cab), S); ok(doors(d).join() === doors(q.cab).join(), T + 'yaddaşda itir');
      if (r === 'fridge') { const R = E.kitchenModRebuild(q.project, S, i, q.project.kit || p.kit); if (R.ok) { const y2 = E.kitDoorZones(R.cab, S).find(a => a.id === z.id); ok(y2 && y2.k === n, T + z.name + ' yenidən qurulanda seçim itdi (' + n + ')'); } } } });
    if (r === 'hood' || r === 'ant') for (const n of [1, 2]) { const q = E.kitQuick(p, S, i, 'door', n); ok(q.ok && E.kitQuickInfo(q.project, S, i, true).door === n, T + r + ' ' + n + ' qapı olmadı'); const a0 = doors(c).filter(x => /^Antresol qapısı/.test(x) && c.kantJ).join(), a1 = doors(q.project.cabinets[i]).filter(x => /^Antresol qapısı/.test(x) && c.kantJ).join(); ok(a0 === a1, T + r + ' antresolun qapısı da dəyişdi');
      ok((q.project.cabinets[i].kapp || []).length === (c.kapp || []).length, T + 'cihaz itdi'); const R = E.kitchenModRebuild(q.project, S, i, p.kit); if (R.ok) ok(E.kitQuickInfo(R.project, S, R.project.cabinets.findIndex(x => x.id === c.id), true).door === n, T + r + ' yenidən qurulanda ' + n + ' qapı itdi'); } });
  for (const g of ['tall', 'wall', 'ant']) { const r = E.kitMany(p, S, [g], 'door', 2); if (r.ok) { const st = E.kitManyState(r.project, S, [g]); ok(g !== 'tall' || st.door === '2', T + 'penallar qrupu: ' + st.door); } } }
ok(zn > 20, 'az yoxlandı ' + zn);
// kromka: 1 və 2 mm çıxılır, 0,4 / 0,6 / 0,8 yox
const row = (th, W, sub) => { const S2 = E.normSettings({ edge: Object.assign({ v: 3, facade: th }, sub ? { sub } : {}) }), c = E.normCabinet({ name: 't', kind: 'cabinet', W, H: 800, D: 550, doors: { type: 'hinged', count: 1 }, sections: [{ doors: 1 }] }, S2), cut = E.cutList({ cabinets: [c] }, S2), r = cut.groups.flatMap(g => g.rows).find(q => q.name === 'Qapı'); return { r, S2, c, cut }; };
for (const [th, d] of [[1, 2], [2, 4], [0.4, 1], [0.6, 1], [0.8, 1.5]]) { const { r } = row(th, 670); ok(r.W === 667 && r.cW === 667 - d && r.cL === r.L - d, th + ' mm: ' + r.W + ' → ' + r.cW); }
ok(row(1, 670, 'none').r.cW === 667 && row(0.4, 670, 'all').r.cW === 666, 'seçimlər işləmir');
ok(E.normSettings({}).edge.sub === 'thick' && E.normSettings({ edge: { sub: 'none', v: 2 } }).edge.sub === 'thick' && E.normSettings(E.normSettings({ edge: { sub: 'none', v: 3 } })).edge.sub === 'none' && E.normSettings({ edge: { sub: 'all', v: 2 } }).edge.sub === 'all', 'köhnə ayarın keçidi');
{ const { S2, c, cut } = row(1, 670), h = E.erpHesabat({ cabinets: [c] }, S2), all = h.items.laminant.concat(h.items.mdf).find(q => /^Qapı/.test(q.mad + q.q) || /Qapı/.test(q.q)); ok(all && all.en === 665, 'ERP hesabatı ' + JSON.stringify(all)); const N = E.packMaterial(cut.groups.find(g => g.rows.some(r => r.name === 'Qapı')), S2); ok(JSON.stringify(N).includes('665'), 'xəritədə 665 yoxdur'); }
// siyirmə fasadı və mətbəxin bütün fasadları: 1 mm hər tərəfdən
{ const p = mk({ ant: { on: true, H: 0 } }), rows = E.cutList(p, S, 'mod').groups.flatMap(g => g.rows).filter(r => r.rk === 2 && r.edges.every(x => x === 1)); ok(rows.length > 8 && rows.every(r => r.cL === r.L - 2 && r.cW === r.W - 2), 'mətbəx fasadları'); }
console.log(bad.length ? '✗ ' + bad.length + ' problem' : '✓ qapı sayı və kəsim ölçüsü OK (' + zn + ')'); process.exit(bad.length ? 1 : 0);
