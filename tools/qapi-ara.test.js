// Alt modulun qapısı: səthin altından 4, korpusun altından 2 mm (standart); mətbəxdə və modulda dəyişir; köhnə layihə dəyişmir
const E = require('../www/js/engine.js'), S = E.normSettings({}), bad = []; let n = 0; const ok = (c, m) => { n++; if (!c) bad.push(m); }, J = x => JSON.parse(JSON.stringify(x)), near = (a, b) => Math.abs(a - b) < 0.26;
const mk = (x, S1) => E.kitchenApply({ cabinets: [], plan: E.normPlan(E.kitchenRoom(4200, 3400, 2700)) }, S1 || S, E.normKitchen(Object.assign(J(E.KIT_DEF), { shape: 'L', walls: [0, 1], wtDep: 600, baseD: 520, dw: 600 }, x)));
const fr = (c, S1) => E.build(c, S1 || S).parts.filter(q => q.box && /^Qapı|^Siyirmə fasadı/.test(q.name)), base = p => p.cabinets.filter(c => E.kitchenOf(c) === 'base');
const chk = (p, t, b, T, S1) => base(p).forEach(c => { const F = fr(c, S1); if (!F.length) return; const y0 = Math.min(...F.map(q => q.box.y)), y1 = Math.max(...F.map(q => q.box.y + q.box.sy)); ok(near(y0 - 100, b), T + ' ' + c.name + ': alt ' + (y0 - 100)); if (!/duxovka/.test(c.name)) ok(near(c.H - (c.gola || 0) - y1, t), T + ' ' + c.name + ': üst ' + (c.H - (c.gola || 0) - y1));
  F.forEach(a => F.forEach(q => { const g = q.box.y - a.box.y - a.box.sy; if (a !== q && g > -1 && Math.abs(a.box.x - q.box.x) < 2 && g < 50) ok(g >= 2.9 + (c.gola || 0) - 0.3, T + ' ' + c.name + ': fasadlar arası ' + g); })); });
const r = mk({}); ok(r.ok, 'qurulmur'); chk(r.project, 4, 2, 'standart'); ok(base(r.project).some(c => fr(c).some(q => q.box.sy === 764)), '764 yoxdur');
[[1.5, 1.5], [3, 2], [5, 3], [0, 0]].forEach(([t, b]) => chk(mk({ dgap: { t, b } }).project, t, b, t + '/' + b)); chk(mk({ gola: { on: true, G: 35 } }).project, 1.5, 2, 'qola');
{ const S1 = E.normSettings({ doorGap: 4 }); chk(mk({}, S1).project, 4, 2, 'zazor 4', S1); }
// üst modul, antresol və penal toxunulmur
r.project.cabinets.filter(c => E.kitchenOf(c) !== 'base').forEach(c => ok(c.dgt === undefined && c.dgb === undefined, c.name + ': ara yazılıb'));
// köhnə layihə: ölçü eyni qalır, digər ayar dəyişəndə də; ara dəyişəndə keçir
{ const o = J(r.project); delete o.kit.dgap; o.cabinets.forEach(c => { delete c.dgt; delete c.dgb; }); const p = E.normProject(o, S); ok(p.kit.dgap.t === 1.5 && p.kit.dgap.old, 'köhnə işarəsi'); chk(p, 1.5, 1.5, 'köhnə'); const p2 = E.normProject(J(p), S); ok(p2.kit.dgap.old === true, 'işarə itir');
  const rt = (q, x) => E.kitchenRetune(q, S, E.normKitchen(Object.assign(J(q.kit), x)), { kit: q.kit, plan: q.plan }); let q = rt(p, { wt: 880 }); ok(q.ok, 'retune'); chk(q.project, 1.5, 1.5, 'köhnə + 880'); q = rt(p, { dgap: { t: 4, b: 2 } }); chk(q.project, 4, 2, 'köhnə → 4/2'); ok(!q.project.kit.dgap.old, 'işarə qalır');
  // bir modulda ayrıca seçim: başqa ayar dəyişəndə qalır
  const s = J(r.project), i = s.cabinets.findIndex(c => /^Alt modul/.test(c.name)), id = s.cabinets[i].id; s.cabinets[i] = E.normCabinet(Object.assign(s.cabinets[i], { dgt: 5 }), S); const z = rt(s, { wt: 890 }).project.cabinets.find(c => c.id === id); ok(z && z.dgt === 5, 'modulun öz arası itir'); }
// tək alt modul (qurucusuz) və sonradan əlavə edilən modul
{ Object.keys(E.PRESETS).forEach(k => { const c = E.newCabinet(k, S); if (E.wtOf(c)) ok(c.dgt === 4 && c.dgb === 2, k + ': yeni modul'); else ok(c.dgt === undefined, k + ': səthsiz mebeldə ara'); }); const c = E.kitMk(r.project, S, 'base', 450); ok(c && c.dgt === 4 && c.dgb === 2, 'əlavə edilən modul'); }
{ const c = base(r.project).find(c => /^Alt modul/.test(c.name)), q = E.topParts(c, S); ok(q.leg + q.gb + q.front + q.gt + q.wt === 900, 'bölgü cəmi ' + JSON.stringify(q)); const cu = E.cutList(r.project, S, false); ok(JSON.stringify(cu).includes('762'), 'kəsim: 764 − 2 × 1 PVC'); }
console.log(bad.length ? '✗ ' + bad.length + '\n' + bad.slice(0, 20).join('\n') : '✓ qapı ilə səthin arası: ' + n + ' yoxlama'); process.exit(bad.length ? 1 : 0);
