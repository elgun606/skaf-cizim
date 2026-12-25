// Dresuar: bütün şablonlar və təsadüfi seçimlər — toqquşma, ölçü, siyirmə / qapı / rəf sayı, zazor, güzgü, hesab
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0; const bad = [];
const ok = (c, m) => { n++; if (!c && bad.length < 40) bad.push(m); };
let seed = +process.env.SEED || 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => Math.round(a + rnd() * (b - a));
const mk = (k, o) => { const c = E.newCabinet(k, S); Object.assign(c.gen, o || {}); const c1 = E.normCabinet(c, S); c1.panels = E.genPanels(c1.gen); const c2 = E.normCabinet(c1, S); return { c: c2, b: E.build(c2, S), N: E.conNorm(c2.gen, S, c2.gen.v), G: E.conGeo(E.conNorm(c2.gen, S, c2.gen.v)) }; };
const over = b => { const P = b.parts.filter(p => p.box && !p.hidden && !p.soft && !p.leg && !/Bərkitmə|Maili lövhə/.test(p.name) && !(p.metal && p.metal.brace)); for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i].box, q = P[j].box;
  if (['x', 'y', 'z'].every(k => Math.min(a[k] + a['s' + k], q[k] + q['s' + k]) - Math.max(a[k], q[k]) > 0.6)) return P[i].name + ' × ' + P[j].name; } return ''; };
const run = (T, k, o) => { const r = mk(k, o), { c, b, N, G } = r, x = over(b), P = re => b.parts.filter(p => re.test(p.name)), hard = b.parts.filter(p => p.box && !p.soft);
  ok(!x, T + ' toqquşma: ' + x); ok(hard.every(p => ['x', 'y', 'z', 'sx', 'sy', 'sz'].every(q => isFinite(p.box[q])) && p.box.sx > 0 && p.box.sy > 0 && p.box.sz > 0), T + ' ölçü');
  const mn = q => Math.min(...hard.map(p => p.box[q])), mx = q => Math.max(...hard.map(p => p.box[q] + p.box['s' + q]));
  ok(Math.abs(mx('x') - mn('x') - N.W) < 0.2 && Math.abs(mx('y') - Math.min(0, mn('y')) - N.H) < 0.2 && Math.abs(mx('z') - mn('z') - N.D) < 0.2, T + ' xarici ölçü ' + [mx('x') - mn('x'), mx('y'), mx('z') - mn('z')] + ' ≠ ' + [N.W, N.H, N.D]);
  const dr = b.parts.filter(p => p.fhw === 'drawer'), ds = b.parts.filter(p => p.fhw === 'door'); ok(dr.length === G.bn * G.nd * G.bxs.length, T + ' siyirmə ' + dr.length); ok(ds.length === (N.bx === 'door' || N.bx === 'ddr' ? G.bn * G.bxs.length : 0), T + ' qapı ' + ds.length);
  ok(P(/^Rəf \d$/).length === G.ns && P(/^Alt rəf( \d)?$/).length === (G.sb ? (N.mt === 'form' ? N.ln - 1 : 1) : 0), T + ' rəf');
  // fasadların arası 3 mm, laminat yanların arasında kənarlar da 3 mm
  const row = (dr.length ? dr.filter(p => Math.abs(p.box.y - dr[0].box.y) < 1) : ds).map(p => p.box).sort((a, q) => a.x - q.x); for (let i = 0; i + 1 < row.length; i++) if ((i + 1) % G.bn) ok(Math.abs(row[i + 1].x - row[i].x - row[i].sx - 3) < 0.15 && Math.abs(row[i].sx - row[0].sx) < 0.15, T + ' zazor');
  if (row.length && N.mt === 'gable') { const s = P(/^Yan panel/).map(p => p.box).sort((a, q) => a.x - q.x); ok(Math.abs(row[0].x - s[0].x - 18 - 3) < 0.15 && Math.abs(s[1].x - row[row.length - 1].x - row[row.length - 1].sx - 3) < 0.15, T + ' kənar zazor'); }
  // dayaqlar üstlüyün konturundan çıxmır (kapsul, oval, yarımay)
  if (N.tf !== 'rect') { const r0 = Math.min(N.W, N.D) / 2, inn = (x, z) => N.tf === 'oval' ? Math.hypot((x - N.W / 2) / (N.W / 2), (z - N.D / 2) / (N.D / 2)) <= 1.001 : N.tf === 'half' ? z >= -0.5 && Math.hypot((x - N.W / 2) / (N.W / 2), z / N.D) <= 1.001 : Math.hypot(Math.max(0, r0 - x, x - N.W + r0), z - N.D / 2) <= r0 + 0.5;
    hard.filter(p => !/^Üst səth|Silindr|^Altlıq|Maili lövhə/.test(p.name)).forEach(p => { const T0 = P(/^Üst səth$/)[0].box, q = Object.assign({}, p.box, { x: p.box.x - T0.x, z: p.box.z - T0.z }); ok([q.x, q.x + q.sx].every(x => [q.z, q.z + q.sz].every(z => inn(x, z))), T + ' üstlükdən çıxır: ' + p.name + ' ' + JSON.stringify(q)); }); }
  // açıq gözlər bərabər
  if (G.ns) { const lv = [G.y0].concat(G.ys.flatMap(y => [y - G.b, y + 18]), [G.top]), g = []; for (let i = 0; i < lv.length; i += 2) g.push(lv[i + 1] - lv[i]); ok(Math.max(...g) - Math.min(...g) <= 1.01 && Math.min(...g) >= 119, T + ' ara ' + g); }
  const D = E.conDeco(c.gen).filter(d => d.t === 'mirror'); ok(D.length === (N.mir === 'none' ? 0 : 1) && D.every(m => m.y === N.H + N.my && m.w > 0 && m.h > 0), T + ' güzgü');
  const pr = E.normProject({ cabinets: [c] }, S), cut = E.cutList(pr, S), cost = E.costing(pr, S, cut, E.nestAll(cut, S)); ok(cost.matTotal > 0 && isFinite(cost.hwTotal) && isFinite(cost.total === undefined ? 1 : cost.total), T + ' hesab');
  ok(N.mt !== 'metal' || (cut.metal || []).length > 0, T + ' metal kəsimi'); return Object.assign(r, { cut, cost }); };
const K = Object.keys(E.CON_KIND); ok(K.length === 38 && E.PRESET_GROUPS.some(g => g.id === 'console' && g.kinds.length === 38), 'kataloqda yoxdur');
K.forEach(k => run(k, k));
for (let i = 0; i < 1100; i++) { const o = { W: ri(500, 2600), H: ri(500, 1200), D: ri(200, 700), mt: pick(['metal', 'gable', 'legs', 'wall', 'form', 'form', 'form', 'ped', 'ped']), tf: pick(Object.keys(E.CON_TF)), fs: pick(Object.keys(E.CON_FS)), ln: ri(1, 14), ix: pick([0, 0, 100, 400]), pp: pick(Object.keys(E.CON_PP)), po: pick(['u', 'plate']), pw: ri(250, 1200), dv: ri(0, 2), prof: pick(['20x20', '25x25', '30x30', '40x20', '40x40', '60x30']), low: pick(Object.keys(E.CON_LOW)), pl: pick([0, 0, 60, 100, 200, 350]), bpat: pick(['none', 'x', 'half', 'vert']), spat: pick(['none', 'x', 'horz']),
  tk: pick(['none', 'front', 'perim']), rad: rnd() < 0.3, sb: rnd() < 0.5, ns: ri(0, 3), bk: pick(['none', 'full']), bx: pick(Object.keys(E.CON_BX)), bh: ri(110, 700), bn: ri(1, 5), nd: ri(1, 4), mir: pick(Object.keys(E.CON_MIR)), mw: pick([0, 0, 500]), mh: pick([0, 700]), my: ri(0, 600), mx: pick(['L', 'C', 'R']), mled: rnd() < 0.4, mfr: rnd() < 0.5, led: rnd() < 0.4, pf: ri(0, 3) };
  run(i + ' ' + JSON.stringify(o), pick(K), o); }
// şəkildəki dresuar: 4 dirək + üst və alt tam çərçivə (alt döşəmədə), tam ölçülü üstlük, dairəvi güzgü sifarişdə
{ const r = run('şəkil', 'conMetal'), P = re => r.b.parts.filter(p => re.test(p.name)); ok(P(/^Dirək/).length === 4 && P(/^Üst çərçivə/).length === 4 && P(/^Alt çərçivə/).length === 4 && P(/^Alt çərçivə/).every(p => p.box.y === 0), 'karkas');
  ok(P(/^Üst səth$/)[0].box.sx === 1200 && P(/^Üst səth$/)[0].box.sz === 350, 'üstlük'); ok(JSON.stringify(r.cut).includes('Güzgü (dairə)') || JSON.stringify(r.cost).includes('Güzgü'), 'güzgü sifarişi');
  const none = run('güzgüsüz', 'conMetal', { mir: 'none' }); ok(none.cost.hwTotal < r.cost.hwTotal, 'güzgünün qiyməti'); ok(run('low none', 'conMetal', { low: 'none' }).b.parts.filter(p => /^Alt çərçivə/.test(p.name)).length === 0, 'alt çərçivəsiz'); }
// ümumi funksiyalar: fasad materialı, CNC, qapı güzgüsü, siyirmə rəngi
{ let r = mk('conLegs', { gz: 'full' }); ok(r.c.gen.gz === undefined || r.b.parts.length > 0, 'gz'); r = mk('conDrw', { dsty: 'xonca', dpat: 'classic' }); ok(r.c.panels.filter(p => p.cnc).length === 2, 'xonça'); E.ensureDecor(S, 'ldsp-black'); r = mk('conDrw', { drmat: 'ldsp-black' }); ok(r.b.parts.filter(p => p.fhw === 'drawer').every(p => p.matId === 'ldsp-black'), 'siyirmə rəngi'); }
bad.forEach(m => console.log('■', m)); console.log(bad.length ? '✗ ' + bad.length : '✓ dresuar: ' + n + ' yoxlama'); process.exit(bad.length ? 1 : 0);
