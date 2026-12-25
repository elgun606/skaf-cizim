// Kəsim siyahısı → 3D: hər sətir öz detallarını tanıyır (say, ölçü); yazı masasında nişin və üst dolabın arxası ayrı-ayrı seçilir
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) bad.push(m); };
const near = (a, b) => Math.abs(a - b) < 0.6;
const chk = (p, nm) => ['mod', true, false].forEach(m => { const cut = E.cutList(p, S, m);
  cut.groups.forEach(g => g.rows.forEach(r => { const id = nm + ' ' + m + ' №' + r.no + ' ' + r.name, A = r.at || [], two = /2 qat/.test(r.name) ? 2 : 1;
    ok(A.length > 0, id + ': 3D-də yeri yoxdur'); let q = 0;
    A.forEach(a => { ok(p.cabinets[a.ci], id + ': modul'); ok(!!(a.p ? a.p.box || (a.p.stripOf && cut.builds[a.ci].parts.some(z => z.key === 'fp:' + a.p.stripOf && z.box)) : a.w), id + ': qutu yoxdur'); if (a.p && two === 1) ok(a.p.name === r.name && near(a.p.L, r.L) && near(a.p.Wd, r.W), id + ': başqa detal ' + a.p.name); q += Math.max(1, p.cabinets[a.ci].qty || 1) * two; });
    ok(q === r.qty, id + ': say ' + r.qty + ', 3D-də ' + q); if (m === true) ok(A.every(a => a.ci === r.ci), id + ': başqa modul'); }));
  (cut.metal || []).forEach(r => ok(r.at && r.at.length, nm + ' metal №' + r.no)); ((cut.tacp || {}).rows || []).forEach(r => ok(r.at && r.at.length, nm + ' tac №' + r.no)); ((cut.gola || {}).rows || []).forEach(r => ok(r.at && r.at.length, nm + ' gola №' + r.no)); });
Object.keys(E.PRESETS).forEach(k => { const c = E.newCabinet(k, S); if (c) chk(E.normProject({ id: 'x', cabinets: [c] }, S), k); });
{ const c = E.newCabinet('deskLamHut', S), d = E.newCabinet('deskLam', S); c.qty = 2; chk(E.normProject({ id: 'x', cabinets: [c, d, E.clone(c)] }, S), 'üç masa'); }
// bütöv mətbəx: modullar, ümumi sokol, gola
for (const gola of [0, 1]) for (const shape of ['line', 'L']) { const plan = E.kitchenRoom(4200, 3300, 2700), r = E.kitchenApply(E.normProject({ cabinets: [], plan }, S), S, { shape, walls: shape === 'L' ? [0, 1] : [0], fridge: { type: 'built' }, dw: 450, gola: { on: !!gola }, ant: { on: true, H: 300, join: 'sep' } });
  ok(r.ok, 'mətbəx qurulmadı'); if (r.ok) { r.project.ktac = r.project.ktac || { on: true }; chk(E.normProject(r.project, S), 'mətbəx ' + shape + gola); } }
// arxalar
const mk = (k, gen) => { const c = E.newCabinet(k, S); Object.assign(c.gen, gen); if (gen.cbk === undefined) delete c.gen.cbk; const r = E.normCabinet(c, S); r.panels = E.genPanels(r.gen, S).map((p, i) => Object.assign({ id: 'p' + i }, p)); return E.normCabinet(r, S); };
const part = (c, nm) => E.build(c, S).parts.filter(p => p.name === nm), want = { ldsp: [1, 'body', 18], hdf: [1, 'back', 3], none: [0] };
const see = (c, nm, v, id) => { const L = part(c, nm), w = want[v]; ok(L.length === w[0], id + ' ' + nm + ' say ' + L.length); if (w[0] && L[0]) ok(L[0].mat === w[1] && L[0].box.sz <= w[2] + 1, id + ' ' + nm + ' ' + L[0].mat + ' ' + L[0].box.sz); };
const Z = { ldsp: 18, hdf: 3, none: 0 }, V = ['ldsp', 'hdf', 'none'];
for (const nb of V) for (const cbk of V) { const c = mk('deskLamHut', { nb, cbk }), id = nb + '/' + cbk; see(c, 'Nişin arxası', nb, id); see(c, 'Üst dolabın arxası', cbk, id);
  const R = part(c, 'Üst dolabın rəfi'); ok(R.length === E.hutCnt(c.gen).length && R.length === 2, id + ' rəf ' + R.length); const z0 = Math.min(...E.build(c, S).parts.map(p => p.box.z)); R.forEach(p => ok(near(p.box.z - z0, Z[cbk]), id + ' rəf arxaya girir / aralıdır: ' + p.box.z)); chk(E.normProject({ id: 'x', cabinets: [c] }, S), id); }
for (const nb of V) ok(mk('deskLamHut', { nb }).gen.cbk === nb, 'köhnə layihə: ' + nb);
for (const [k, nm, rf] of [['deskLamTop', 'Üst hissənin arxası', 'Üst hissə rəfi'], ['deskLamTower', 'Qüllənin arxası', 'Qüllə rəfi']]) { see(E.newCabinet(k, S), nm, 'none', k);
  for (const v of V) { const c = mk(k, { cbk: v }); see(c, nm, v, k + ' ' + v); part(c, rf).forEach(p => ok(near(p.box.z, Z[v]), k + ' ' + v + ' rəf z ' + p.box.z)); } }
console.log(bad.length ? bad.slice(0, 40).join('\n') + '\n' + bad.length + ' XƏTA (' + n + ')' : 'kəsim → 3D: problem yoxdur (' + n + ' yoxlama)'); process.exit(bad.length ? 1 : 0);
