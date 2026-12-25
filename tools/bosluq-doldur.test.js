// Boş qalan yer: siyahı, izah (nə dəyişdi) və doldurmaq — qonşuya vermək, ikisinə bölmək, yeni modul
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0, fills = 0, no = 0; const bad = [], H = {}, why = {}; const ok = (c, m) => { n++; if (!c && bad.length < 25) bad.push(m); };
const role = c => E.kitRoleOf(c), sum = L => L.reduce((t, g) => t + g.mm, 0);
for (const A of [3400, 4400, 5200, 6000]) for (const win of [0, 1]) for (const ant of ['', 'sep', 'side']) for (const side of ['start', 'end']) {
  const plan = E.kitchenRoom(A, 3300, 2700); if (win) plan.objs.push({ id: 'w', t: 'window', w: 0, x: A - 1900, W: 900, H: 1200, y: 1000, D: 0 });
  const r = E.kitchenApply(E.normProject({ cabinets: [], plan }, S), S, { shape: 'line', walls: [0], fridge: { type: 'none' }, penal: { n: 1 }, tallAt: side, ant: { on: !!ant, H: 300, join: ant || 'sep' } }); if (!r.ok) continue; const p = r.project, nm = [A, win, ant, side].join('/');
  const g0 = E.kitGapList(p, S, 0); if (win) g0.filter(g => g.k === 'up' && g.mm > 300).forEach(g => ok(g.obj === 'pəncərə' && !g.fill.new, nm + ' pəncərə boş yer sayılır ' + JSON.stringify(g)));
  // bir modulu çıxart → boşluq yaranır → hər üsulla dolur
  const L = E.computePlanLayout(p, S), Z = L.items.filter(q => ['low', 'up'].includes(q.lv) && !p.cabinets[q.i].appl);
  Z.forEach(q => { const c = p.cabinets[q.i], x = E.clone(p), want = new Map(L.items.map(z => [p.cabinets[z.i].id, z.s])), del = new Set([c.id]);
    if (q.lv === 'up') L.items.filter(z => E.kitchenOf(p.cabinets[z.i]) === 'ant' && Math.abs(z.s - q.s) < 2 && Math.abs(z.W - q.W) < 2).forEach(z => del.add(p.cabinets[z.i].id));
    const nx = L.items.filter(z => z.wi === 0).map(z => ({ z, id: p.cabinets[z.i].id })); x.cabinets = x.cabinets.filter(y => !del.has(y.id));
    // qalanlar öz yerində: növbəti modulun boşluğu artır
    del.forEach(() => 0); const k = q.lv, R1 = E.computePlanLayout(x, S), next = L.items.filter(z => (z.keys || [z.lv]).includes(k) && z.s > q.s + 1).sort((a, b) => a.s - b.s)[0]; if (!next) return; E.kitRelayTo(x, S, 0, new Map([...want].filter(([id]) => !del.has(id))));
    const L2 = E.computePlanLayout(x, S); if (!L2.items.every(z => Math.abs(z.s - want.get(x.cabinets[z.i].id)) < 1.5)) return;
    const W = E.kitWhat(p, x, S, 0), d = W.ch.find(y => y.id === c.id); ok(d && d.del && d.W0 === c.W, nm + ' çıxan modul yazılmır'); const G = W.gaps.filter(g => g.k === k && g.a <= q.s + 1 && g.b >= q.s + q.W - 1)[0]; if (!G) { ok(q.s < 60 || !L.items.some(z => (z.keys || [z.lv]).includes(k) && z.s < q.s - 1), nm + ' boşluq tapılmadı ' + c.name); return; } ok(!G.old, nm + ' yeni boşluq köhnə sayılır');
    Object.keys(G.fill).forEach(h => { const f = E.kitGapFill(x, S, G, h), t = nm + ' ' + c.name + ' ' + h; if (!f.ok) { no++; why[f.msg] = (why[f.msg] || 0) + 1; return; } fills++; H[h] = (H[h] || 0) + 1; const g1 = E.kitGapList(f.project, S, 0); ok(sum(g1) < sum(W.gaps) - 4, t + ' dolmadı ' + sum(W.gaps) + ' → ' + sum(g1)); ok(E.kitClashes(f.project, S).length <= E.kitClashes(x, S).length, t + ' toqquşma');
      if (h === 'new') { ok(f.project.cabinets.length > x.cabinets.length, t + ' modul yoxdur'); const u = E.kitWhat(x, f.project, S, 0); ok(u.ch.some(y => y.add), t + ' yeni modul yazılmır'); if (ant === 'sep' && k === 'up') ok(f.project.cabinets.filter(y => E.kitchenOf(y) === 'ant').length > x.cabinets.filter(y => E.kitchenOf(y) === 'ant').length, t + ' antresolsuz'); }
      ok(f.project.cabinets.every(y => y.W <= 1200.5), t + ' çox enli'); E.normProject(f.project, S); }); });
  // penalı 160 mm enlət: izahda eni dəyişənlər və boşluğun köhnə olduğu yazılır
  const pn = p.cabinets.find(c => role(c) === 'penal'), g = pn && E.kitWSuggest(p, S, pn.id, pn.W + 160); if (g) { const q = E.kitWSet(p, S, pn.id, pn.W + 160, g.side, g.pick, g.free); if (q.ok) { const W = E.kitWhat(p, q.project, S, 0); ok(W.ch.some(y => y.id === pn.id && y.W1 === y.W0 + 160), nm + ' penal izahda yoxdur'); ok(W.gaps.every(z => z.old || z.mm < 160 || z.more), nm + ' yeni boşluq ' + JSON.stringify(W.gaps)); } }
}
ok(fills > 60 && ['L', 'R', 'LR', 'new'].every(h => H[h] > 3), 'dolma az: ' + fills + JSON.stringify(H));
console.log(JSON.stringify(H), 'alınmadı', no, JSON.stringify(why)); console.log(bad.length ? 'XƏTA\n' + bad.join('\n') : '✓ boşluğu doldur (' + n + ' yoxlama)'); process.exit(bad.length ? 1 : 0);
