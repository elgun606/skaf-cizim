// Planka silinəndə / daralanda yer hansı modula verilsin: hər planka × hər mümkün modul — cəm en qalır, boşluq qalmır, heç nə toqquşmur
const E = require('../www/js/engine.js');
let n = 0, bad = 0; const seen = new Set(), ok = (c, m) => { n++; if (!c) { bad++; const k = m.replace(/[\d.,-]+/g, '#'); if (!seen.has(k) && seen.size < 25) { seen.add(k); console.log('■ planka:', m); } } };
const S = E.normSettings({}); let given = 0, refused = 0, self = 0, none = 0;
const R0 = { shape: 'line', walls: [0] };
[[3600, R0, {}], [4400, R0, { penal: { n: 1 }, fridge: { type: 'none' } }], [4400, R0, { penal: { n: 1 }, ant: { on: true, H: 300, join: 'sep' } }], [3800, { shape: 'L', walls: [0, 1] }, { ant: { on: true, H: 300, join: 'sep' } }], [4200, { shape: 'U', walls: [0, 1, 2] }, {}]].forEach(([A, sh, o], ki) => {
  const r = E.kitchenApply(E.normProject({ cabinets: [], plan: E.kitchenRoom(A, 3300, 2700) }, S), S, Object.assign({}, sh, o)); if (!r.ok) { ok(false, 'qurulmadı ' + ki); return; }
  let p = E.normProject(r.project, S);
  // modulların arasına da planka: hər 3-cü modulun sağına 40 mm
  p.cabinets.map(c => c.id).forEach((id, i) => { if (i % 3 === 1) { const q = E.kitPlank(p, S, id, i % 2 ? 'R' : 'L', { w: 40 }); if (q.ok) p = q.project; } });
  const c0 = E.kitClashes(p, S).length, tot = q => q.cabinets.reduce((t, c) => t + c.W + c.trim.l + c.trim.r, 0), G = E.kitGaps(p, S).filter(g => g.plank); ok(G.length > 1, 'planka azdır ' + ki);
  G.forEach(g => [0, Math.round(g.plank.w / 2)].forEach(w => { const I = E.kitPlankInfo(p, S, g.id, g.side, { w }), T = [ki, g.id && E.kitRoleOf(p.cabinets[g.i]), g.side, g.lv, w].join(' '), j0 = JSON.stringify(p); if (!I) { none++; return; }
    ok(Math.abs(I.mm - (g.plank.w - w)) < 0.6, T + ': mm ' + I.mm);
    const e = E.kitPlankGive(p, S, g.id, g.side, { w }, []); ok(e.ok && Math.abs(tot(e.project) - tot(p) + I.mm) < 0.6, T + ': boş qalsın');
    const sg = E.kitPlankSuggest(I); if (sg.length) { const q = E.kitPlankGive(p, S, g.id, g.side, { w }, sg); ok(q.ok, T + ': təklif işləmir — ' + q.msg); }
    const L = I.rows.length === 1 ? I.row[I.rows[0]].filter(z => z.cut).map(z => [z.id]).concat([I.row[I.rows[0]].filter(z => z.cut).slice(0, 2).map(z => z.id)]) : [[g.id]].concat(I.row.low.filter(z => z.cut && !z.me).flatMap(a => I.row.up.filter(z => z.cut && !z.me && z.sd === a.sd).map(b => [a.id, b.id])));
    L.filter(x => x.length).forEach(pk => { const q = E.kitPlankGive(p, S, g.id, g.side, { w }, pk); if (!q.ok) { refused++; ok(!!q.msg, T + ': səbəb yoxdur'); return; } given++; if (pk[0] === g.id) self++;
      const N = E.normProject(q.project, S), cb = id => N.cabinets.find(c => c.id === id); ok(Math.abs((cb(g.id).trim[g.side.toLowerCase()] || 0) - w) < 0.1, T + ': planka eni qaldı');
      I.rows.forEach(rw => { const d = I.row[rw].filter(z => pk.includes(z.id)).reduce((t, z) => t + cb(z.id).W - z.W, 0); ok(Math.abs(d - I.mm) < 0.6, T + ': verilən ' + d + ' ≠ ' + I.mm); I.row[rw].filter(z => !pk.includes(z.id)).forEach(z => ok(Math.abs(cb(z.id).W - z.W) < 0.6, T + ': seçilməyən modulun eni dəyişib')); });
      ok(E.kitClashes(N, S).length <= c0, T + ': toqquşma ' + pk.length);
      const gs = x => E.kitGaps(x, S).reduce((t, z) => t + z.mm, 0); ok(gs(N) <= gs(p) + 1.1, T + ': boşluq qaldı ' + gs(p) + ' → ' + gs(N)); });
    ok(JSON.stringify(p) === j0, T + ': layihə korlanıb'); })); });
ok(given > 80 && self > 10, 'az yoxlandı ' + given + '/' + self);
console.log(bad ? bad + ' XƏTA / ' + n : `planka silmə: problem yoxdur (${n} yoxlama, ${given} verilmə, ${refused} imtina, ${none} uyğunsuz)`); process.exit(bad ? 1 : 0);
