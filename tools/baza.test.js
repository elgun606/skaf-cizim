// Sokol / baza: bütün şablonlarda hündürlük dəyişir, ümumi hündürlük qalır, sokol / ayaq yerində, detallar bir-birinə girmir
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) bad.push(m); };
const near = (a, b) => Math.abs(a - b) < 0.6;
const mk = (k, gen) => { const c = E.newCabinet(k, S); Object.assign(c.gen, gen); const r = E.normCabinet(c, S); r.panels = E.genPanels(r.gen, S).map((p, i) => Object.assign({ id: 'p' + i }, p)); return E.normCabinet(r, S); };
const parts = c => E.build(c, S).parts.filter(p => p.box), top = P => Math.max(...P.map(p => p.box.y + p.box.sy));
const sok = P => P.filter(p => /sokol/i.test(p.name)), legs = c => c.panels.filter(p => p.shape === 'leg');
// döndərilməmiş düz lövhələrin kəsişməsi (3 mm-dən dərin)
const hits = c => { const Q = c.panels.filter(p => p.shape === 'rect' && !p.rot && !p.r), B = Q.map(p => { const t = p.mat === 'back' ? 3 : 18, o = p.orient; return o === 'side' ? [p.x - t / 2, p.x + t / 2, p.y, p.y + p.h, p.z - p.w / 2, p.z + p.w / 2] : o === 'front' ? [p.x - p.w / 2, p.x + p.w / 2, p.y, p.y + p.h, p.z - t / 2, p.z + t / 2] : [p.x - p.w / 2, p.x + p.w / 2, p.y, p.y + t, p.z - p.h / 2, p.z + p.h / 2]; }), out = new Set();
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 3 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 3 && Math.min(a[5], b[5]) - Math.max(a[4], b[4]) > 3) out.add([Q[i].name, Q[j].name].map(x => x.replace(/\d+/g, '')).sort().join(' × ')); } return out; };
const good = (c, id) => { ok(c.panels.every(p => [p.x, p.y, p.z].every(Number.isFinite) && (p.shape === 'leg' ? p.h > 0 : p.w >= 15 && p.h >= 15)), id + ': pis ölçü ' + (c.panels.filter(p => !(p.w >= 15 && p.h >= 15)).map(p => p.name + ' ' + p.w + '×' + p.h)[0] || '')); ok(c.panels.every(p => p.y >= -5), id + ': döşəmədən aşağı'); };
const PLS = [0, 30, 60, 100, 150, 200];
let used = 0;
for (const k in E.PRESETS) { const c0 = E.newCabinet(k, S); if (!c0 || !c0.gen || c0.gen.pl === undefined) continue; const P0 = parts(c0), H0 = top(P0), had = sok(P0).filter(p => p.box.y < 5).length, h0 = hits(c0); if (had) used++;
  for (const pl of PLS) { const c = mk(k, { pl }), id = k + ' ' + pl, P = parts(c); good(c, id); ok(c0.gen.t === 'van' || near(top(P), H0), id + ': ümumi hündürlük ' + top(P) + ' ≠ ' + H0);
    if (had && !(c.gen.leg && c0.gen.t === 'hall')) { ok(c.gen.pl === pl || c0.gen.t === 'van', id + ': yadda qalmadı ' + c.gen.pl); const q = sok(P); ok(pl ? q.length >= 1 && q.some(p => near(p.box.sy, c.gen.pl)) : !q.length, id + ': sokol ' + q.map(p => p.box.sy)); }
    hits(c).forEach(x => ok(h0.has(x), id + ': kəsişir ' + x)); } }
ok(used > 60, 'sokollu şablon ' + used);
// masa: tumba və qüllə — sokol, ayaq, köhnə layihə
const D = ['deskLamPed', 'deskLamPed2', 'deskLamHut', 'deskLamTower', 'deskMetPed', 'deskMetHyb', 'deskMetHyb2'];
for (const k of D) for (const H of [450, 750, 1000]) for (const nd of [1, 3, 5]) for (const pl of PLS) for (const leg of ['', ...Object.keys(E.HALL_LEGS).filter(Boolean)]) { const c = mk(k, { pl, leg, H, nd }), id = [k, H, nd, pl, leg].join(' '), want = leg ? Math.max(60, pl) : pl; good(c, id);
  const lo = c.panels.filter(p => /^(Tumba|Qüllə) altı$/.test(p.name)), sd = c.panels.filter(p => /^(Tumba|Qüllə) yanı$/.test(p.name)); ok(lo.length && lo.every(p => near(p.y, want)), id + ' alt ' + lo.map(p => p.y)); ok(sd.length && sd.every(p => near(p.y, leg ? want : 0)), id + ' yan');
  ok(leg ? legs(c).length === 4 * lo.length && legs(c).every(p => near(p.h, want)) && !sok(c.panels).length : !legs(c).length && sok(c.panels).length === (want ? lo.length : 0), id + ' baza'); ok(hits(c).size === 0 || [...hits(c)].every(x => hits(mk(k, { H, nd })).has(x)), id + ' kəsişir ' + [...hits(c)]); }
for (const k of D) { const g = E.clone(E.newCabinet(k, S).gen); delete g.pl; delete g.leg; const a = E.genPanels(g, S), b = E.newCabinet(k, S).panels; ok(a.length === b.length && a.every((p, i) => near(p.y, b[i].y) && near(p.h, b[i].h)), k + ': köhnə layihə dəyişdi'); }
// sadə TV tumbaları
for (const v in E.TVB_PL) for (const H of [300, 550, 900]) for (const leg of ['', 'round', 'taper']) for (const pl of [undefined, ...PLS]) { const c = mk('tvstand', { v, H, leg, pl }), id = ['tv', v, H, leg, pl].join(' '); good(c, id); const alt = c.panels.find(p => p.name === 'Alt' || p.name === 'Alt panel'); ok(alt && near(alt.y, c.gen.pl), id + ' alt ' + (alt && alt.y) + ' ' + c.gen.pl);
  if (v !== 'wall') { ok(!!c.gen.leg === (legs(c).length > 0), id + ' ayaq'); ok(c.gen.leg || !(c.gen.pl > 0) || sok(c.panels).length > 0, id + ' sokol'); ok(c.gen.leg || !legs(c).length, id); } else ok(!legs(c).length && !sok(c.panels).length, id + ' asma'); }
// divar boyu TV: vitrin və penal
for (const share of [false, true]) for (const cbot of ['in', 'under', 'shIn', 'shUnder']) for (const ctop of ['in', 'shOver']) for (const pdn of [0, 2]) for (const [vit, col] of [[true, true], [true, false], [false, true]]) { const b0 = mk('tvWall', { share, cbot, ctop, pdn, vit, col, pl: 0 }), h0 = hits(b0);
  for (const pl of [0, 60, 100, 200]) { const c = mk('tvWall', { share, cbot, ctop, pdn, vit, col, pl }), id = ['media', share, cbot, ctop, pdn, vit, col, pl].join(' '); good(c, id); const A = c.panels.filter(p => /^(Vitrin|Penal|Vitrin və penal ortaq) altı$/.test(p.name)); ok(A.length && A.every(p => near(p.y, pl)), id + ' alt'); ok(!!pl === sok(c.panels).length > 0, id + ' sokol');
    c.panels.filter(p => /^(Vitrin|Penal) (qapısı|arxası)/.test(p.name)).forEach(p => ok(p.y >= pl, id + ' ' + p.name + ' ' + p.y)); hits(c).forEach(x => ok(h0.has(x), id + ' kəsişir ' + x)); } }
console.log(bad.length ? bad.slice(0, 40).join('\n') + '\n' + bad.length + ' XƏTA (' + n + ')' : 'sokol / baza: problem yoxdur (' + n + ' yoxlama)'); process.exit(bad.length ? 1 : 0);
