// Mətbəx: sabit yerlər (moyka / plitə / soyuducu) və sabitlənmiş şkafın yerində qalması
const E = require('../www/js/engine.js');
const S = E.normSettings({});
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('■ sabit yer:', m); } };
const base = () => { const p = E.normProject({ cabinets: [] }, S); p.plan = E.kitchenRoom(3600, 3000, 2700); return p; };
const items = (p) => { const L = E.computePlanLayout(p, S); return { L, by: role => L.items.find(it => p.cabinets[it.i].krole === role) }; };
// moyka mərkəzi sağdan 1340, plitə mərkəzi soldan 1300, soyuducu soldan 0
let r = E.kitchenApply(base(), S, { sink: { W: 780, pin: { on: true, ref: 'R', v: 1340, to: 'c' } }, hob: { pin: { on: true, ref: 'L', v: 1300, to: 'c' } }, fridge: { pin: { on: true, ref: 'L', v: 0, to: 'e' } } });
ok(r.ok, 'mətbəx qurulmadı');
let { L, by } = items(r.project), sk = by('sink'), hb = by('hob'), fr = by('fridge');
ok(sk && Math.abs(sk.L - sk.s - sk.W / 2 - 1340) < 0.6, 'moyka sağdan 1340-da deyil: ' + (sk && sk.L - sk.s - sk.W / 2));
ok(hb && Math.abs(hb.s + hb.W / 2 - 1300) < 0.6, 'plitə soldan 1300-də deyil');
ok(fr && Math.abs(fr.s) < 0.6, 'soyuducu soldan 0-da deyil');
ok(r.project.cabinets.filter(c => c.pin).length === 3, 'üç modul sabitlənməlidir');
// kənar modul: kənarına qədər sağdan 500
r = E.kitchenApply(base(), S, { sink: { pin: { on: true, ref: 'R', v: 500, to: 'e' } } }); ({ by } = items(r.project)); sk = by('sink');
ok(sk && Math.abs(sk.L - sk.s - sk.W - 500) < 0.6, 'moykanın sağ kənarı sağdan 500-də deyil');
// qonşu böyüyəndə sabitlənmiş yerində qalır, xəbərdarlıq çıxır
r = E.kitchenApply(base(), S, { sink: { pin: { on: true, ref: 'R', v: 1340, to: 'c' } } });
const p2 = E.clone(r.project), L0 = E.computePlanLayout(p2, S), skI = L0.items.find(it => p2.cabinets[it.i].krole === 'sink');
const prev = L0.items.filter(it => !(p2.cabinets[it.i].elev > 0) && it.s < skI.s).sort((a, b) => b.s - a.s)[0];
p2.cabinets[prev.i].W += 120; ({ L, by } = items(p2)); sk = by('sink');
ok(Math.abs(sk.s - skI.s) < 0.6, 'qonşu böyüyəndə sabit moyka yerindən oynadı');
ok(L.warn.some(w => /Sabitlənmiş/.test(w)), 'sabitlənmişə girəndə xəbərdarlıq yoxdur');
// mümkün olmayan yer: xəbərdarlıq + adi qaydada
r = E.kitchenApply(base(), S, { sink: { pin: { on: true, ref: 'R', v: 50, to: 'c' } } });
ok(r.ok && r.plan.warn.some(w => /Sabit yer alınmadı/.test(w)), 'xəttdən çıxan sabit yer üçün xəbərdarlıq yoxdur');
ok(!r.project.cabinets.some(c => c.pin), 'alınmayan sabit yer sabitlənməməlidir');
// normCabinet: zibil pin atılır
ok(!E.normCabinet({ pin: 'x' }, S).pin && E.normCabinet({ pin: { wi: 1, c: 500 } }, S).pin.c === 500, 'pin normallaşdırılmır');
console.log(bad ? 'sabit yer: ' + bad + ' problem' : 'sabit yer: problem yoxdur');
process.exit(bad ? 1 : 0);
