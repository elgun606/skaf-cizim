// Modulun eni dəyişəndə yer haradan götürülür + aspiratorun yanında 160 mm-lik şkaf qalmasın
const E = require('../www/js/engine.js'); const S = E.normSettings({}); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 25) console.log('■', m); } };
const role = c => E.kitRoleOf(c), span = (p, wi) => { const L = E.computePlanLayout(p, S), o = {}; ['low', 'up'].forEach(k => { const Q = L.items.filter(q => q.wi === wi && (q.keys || [q.lv]).includes(k)); o[k] = [Math.min(...Q.map(q => q.s)), Math.max(...Q.map(q => q.s + q.W))].map(v => Math.round(v)); }); return o; };
const mid = (p, r) => { const L = E.computePlanLayout(p, S), q = L.items.find(x => role(p.cabinets[x.i]) === r); return q ? q.s + q.W / 2 : null; };
let slim = 0, tot = 0, tries = 0, sug = 0;
for (const A of [3000, 3400, 3720, 4100, 4680, 5200, 5700]) for (const win of [0, 1]) for (const ant of ['', 'sep', 'side']) for (const side of ['start', 'end']) {
  const plan = E.kitchenRoom(A, 3300, 2700); if (win) plan.objs.push({ id: 'w', t: 'window', w: 0, x: A - 1300, W: 900, H: 1200, y: 1000, D: 0 });
  const r = E.kitchenApply(E.normProject({ cabinets: [], plan }, S), S, { shape: 'line', walls: [0], fridge: { type: 'none' }, penal: { n: 1 }, tallAt: side, ant: { on: !!ant, H: 300, join: ant || 'sep' }, oven: { place: 'hob' } }); if (!r.ok) continue; const p = r.project; tot++;
  if (p.cabinets.some(c => role(c) === 'wall' && c.W < 250 && c.sections.some(s => s.doors > 0))) slim++;
  const nm = [A, win, ant, side].join('/'), C0 = E.kitClashes(p, S).length, B = span(p, 0), d0 = mid(p, 'hob') - mid(p, 'hood');
  p.cabinets.filter(c => c.kis && !['corner'].includes(role(c)) && E.kitchenOf(c) !== 'ant').forEach(c => [160, 50, -100].forEach(d => { const g = E.kitWSuggest(p, S, c.id, c.W + d); tries++; if (!g) return; sug++; const q = E.kitWSet(p, S, c.id, c.W + d, g.side, g.pick, g.free), t = nm + ' ' + c.name + ' ' + d + ' ' + JSON.stringify(g.pick); ok(q.ok || /daralmır|enlənmir|girir/.test(q.msg), t + ': ' + q.msg); if (!q.ok) return;
    const c1 = q.project.cabinets.find(x => x.id === c.id); ok(Math.abs(c1.W - c.W - d) < 0.6, t + ' en ' + c1.W); ok(E.kitClashes(q.project, S).length <= C0, t + ' toqquşma'); const b = span(q.project, 0);
    if (d > 0) ['low', 'up'].forEach(k => { if (!g.free[k] || !d) ok(b[k][1] <= B[k][1] + 1 && b[k][0] >= B[k][0] - 1, t + ' sıra uzandı ' + JSON.stringify([B, b])); });
    // antresol altındakı modulla bir endə
    if (ant === 'sep') { const L = E.computePlanLayout(q.project, S), U = L.items.filter(x => x.wi === 0 && (x.keys || [x.lv]).includes('up')), Z = L.items.filter(x => x.wi === 0 && E.kitchenOf(q.project.cabinets[x.i]) === 'ant'), L0 = E.computePlanLayout(p, S), al = (Z, U) => Z.filter(z => !U.some(u => Math.abs(u.s - z.s) < 1.5) || !U.some(u => Math.abs(u.s + u.W - z.s - z.W) < 1.5)).length; const al0 = al(L0.items.filter(x => x.wi === 0 && E.kitchenOf(p.cabinets[x.i]) === 'ant'), L0.items.filter(x => x.wi === 0 && (x.keys || [x.lv]).includes('up'))); ok(al(Z, U) <= al0, t + ' antresol sürüşdü'); } })); }
console.log('dar qapılı üst modul: ' + slim + ' / ' + tot + ' · təklif ' + sug + ' / ' + tries); ok(!slim, 'dar qapılı üst modul qalır: ' + slim);
console.log(bad ? '✗ ' + bad + ' / ' + n : '✓ en və yer (' + n + ' yoxlama)'); process.exit(bad ? 1 : 0);
