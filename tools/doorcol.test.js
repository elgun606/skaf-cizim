// Qapıların rəngi birdən: bütün mebel növlərində (mətbəx, şkaf, generatorlar), penallar / üst / alt ayrıca
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ qapı rəngi:', m); } };
const S = E.normSettings({});
const ids = S.materials.map(m => m.id), X = ids.find(i => /white|ag|beyaz/i.test(i)) || ids[1], Y = ids.find(i => i !== X && i !== ids[0]) || ids[2], Z = ids.find(i => ![X, Y].includes(i));
const mk = k => { const c = E.normCabinet(E.newCabinet(k, S), S); if (c.gen) { c.panels = E.genPanels(c.gen); return E.normCabinet(c, S); } return c; };
let p = E.normProject({ cabinets: [], plan: E.kitchenRoom(4200, 3200, 2700) }, S);
const r = E.kitchenApply(p, S, { shape: 'L', walls: [0, 1], penal: { n: 1, W: 600, at: 'next' }, ant: { on: true } });
ok(r.project && r.project.cabinets.length, 'mətbəx qurulmadı'); p = r.project;
const free = Object.keys(E.PRESETS).filter(k => E.PRESETS[k].free);
const pickF = ['wic', 'shop', 'hall', 'van', 'tru', 'lau', 'bed'].map(pre => free.find(k => k.toLowerCase().startsWith(pre))).filter(Boolean);
['hinged', 'kupe'].concat(pickF).forEach(k => { try { if (E.PRESETS[k]) p.cabinets.push(mk(k)); } catch (e) { ok(false, k + ': ' + e.message); } });
p = E.normProject(p, S);
const groups = new Set(p.cabinets.map(E.facGroupOf));
ok(groups.has('base') && groups.has('wall') && groups.has('tall') && groups.has('cab'), 'qruplar: ' + [...groups].join(','));
// qapılara ayrıca rəng ver (əl ilə): mods.matId, boya rəngi, sərbəst paneldə öz materialı
p.cabinets.forEach(c => { const b = E.build(c, S); const d = b.parts.find(q => q.group === 'door' && q.key);
  if (d) { c.mods = c.mods || {}; c.mods[d.key] = Object.assign({}, c.mods[d.key], { matId: Z, col: '#7a2e2e' }); }
  (c.panels || []).forEach(fp => { if (fp.hw === 'door' || fp.fac) fp.mat = Z; }); });
p = E.normProject(p, S);
const doors = () => E.doorCheck(p, S);
ok(doors().some(d => d.matId === Z), 'əl ilə verilən rəng işləmədi');
// 1) hamısı (standart)
let res = E.setDoorColor(p, S, 'all', X); p = E.normProject(p, S);
ok(res.n === p.cabinets.length, 'hamısı: ' + res.n + '/' + p.cabinets.length);
let L = doors(); ok(L.length > 20, 'qapı az: ' + L.length);
L.forEach(d => ok(d.matId === X && !d.col, 'hamısı: ' + d.cab + ' · ' + d.name + ' → ' + d.matId + (d.col ? ' boya ' + d.col : '')));
p.cabinets.forEach(c => E.build(c, S).parts.filter(q => q.name === 'Siyirmə fasadı' || q.group === 'drawer' && q.mat === 'facade').forEach(q => ok((q.matId || c.facade) === X, c.name + ': siyirmə fasadı dəyişmədi')));
// 2) penallar ayrıca
res = E.setDoorColor(p, S, 'tall', Y); p = E.normProject(p, S); L = doors();
ok(res.n > 0, 'penal tapılmadı');
L.forEach(d => { const c = p.cabinets[d.ci], g = E.facGroupOf(c); ok(d.matId === (g === 'tall' ? Y : X), 'penal ayrıca: ' + d.cab + ' (' + g + ') → ' + d.matId); });
ok(p.kit.col.fac === X && p.kit.col.facT === Y, 'mətbəx rəngləri: ' + JSON.stringify(p.kit.col));
// 3) üst modullar ayrıca, alt dəyişəndə penal və üst qalır
E.setDoorColor(p, S, 'wall', Z); E.setDoorColor(p, S, 'base', Y); p = E.normProject(p, S); L = doors();
L.forEach(d => { const g = E.facGroupOf(p.cabinets[d.ci]), want = { tall: Y, wall: Z, base: Y, ant: X, cab: X }[g]; ok(d.matId === want, 'qrup ' + g + ': ' + d.cab + ' → ' + d.matId + ' (gözlənən ' + want + ')'); });
ok(p.kit.col.facU === Z && p.kit.col.facT === Y && p.kit.col.fac === Y, 'mətbəx rəngləri 2: ' + JSON.stringify(p.kit.col));
// 4) mətbəx yenidən qurulanda penalların ayrıca rəngi qalır
{ let q = E.normProject({ cabinets: [], plan: E.kitchenRoom(4200, 3200, 2700) }, S);
  const r2 = E.kitchenApply(q, S, { shape: 'L', walls: [0, 1], penal: { n: 1, W: 600, at: 'next' }, col: { fac: X, facU: Z, facT: Y } });
  const cs = r2.project.cabinets; ok(cs.some(c => E.facGroupOf(c) === 'tall'), 'yenidən: penal yoxdur');
  cs.forEach(c => { const g = E.facGroupOf(c), want = g === 'tall' ? Y : g === 'wall' || g === 'ant' ? Z : X; ok(c.facade === want, 'yenidən qurulanda ' + c.name + ' (' + g + ') → ' + c.facade); }); }
// 5) olmayan material — heç nə dəyişmir
{ const f0 = p.cabinets.map(c => c.facade).join(); E.setDoorColor(p, S, 'all', 'yoxdur-xx'); ok(p.cabinets.map(c => c.facade).join() === f0, 'səhv material tətbiq olundu'); }
// 6) yan panellər («bakavin») qapı ilə dəyişmir (standart); «dekor da» seçiləndə dəyişir
{ const c = E.newCabinet('hinged', S); c.facade = X; c.sidePanel = 'both'; c.trim = { l: 50, r: 0, top: 60, mat: 'facade', back: true };
  const lf = mk('loftCab') || null; let q = E.normProject({ cabinets: [E.normCabinet(c, S)].concat(lf ? [lf] : []) }, S);
  const loft = 'loftHall'; if (loft) { const L0 = mk(loft); L0.facade = X; q.cabinets.push(E.normCabinet(L0, S)); }
  const sideM = q2 => q2.cabinets.map(cc => E.build(cc, S).parts.filter(p => /Dekor yan panel|Yan planka|Üst tac planka|Dolab yanı/.test(p.name)).map(p => p.matId || (p.mat === 'facade' ? cc.facade : p.mat))).flat();
  const s0 = sideM(q); ok(s0.length >= 6 && s0.every(m => m === X), 'yan panellər başlanğıcda: ' + s0);
  E.setDoorColor(q, S, 'all', Y); q = E.normProject(q, S);
  ok(sideM(q).every(m => m === X), 'qapı rəngi yan panelləri dəyişdi: ' + sideM(q));
  ok(E.doorCheck(q, S).every(d => d.matId === Y), 'qapılar dəyişmədi');
  E.setDoorColor(q, S, 'all', Z, { deco: true }); q = E.normProject(q, S);
  ok(sideM(q).every(m => m === Z), '«dekor da» seçiləndə yan panellər dəyişmədi: ' + sideM(q)); }
console.log((bad ? '✗' : '✓') + ' qapı rəngi: ' + checks + ' yoxlama, ' + bad + ' problem (' + p.cabinets.length + ' mebel, ' + pickF.join(',') + ')');
process.exit(bad ? 1 : 0);
