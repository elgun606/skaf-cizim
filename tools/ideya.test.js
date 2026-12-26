// Səliqəli variantlar (dar / fərqli qapılar üçün 20-yə qədər ideya): hər variant hər sırada tətbiq olunur, ümumi en, qonşular və divar dəyişmir
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0, bad = 0, few = 0, sets = 0; const seen = {}, ok = (c, m) => { n++; if (!c) { bad++; if (bad < 25) console.log('■ ' + m); } };
const O = [];
for (const [shape, walls] of [['line', [0]], ['L', [0, 1]], ['U', [0, 1, 2]]]) for (const ant of [null, 'sep', 'one']) O.push({ W: 4300 - (ant ? 250 : 0), D: 3300, H: 2700, o: Object.assign({ shape, walls, upper: { H: 700, D: 350 }, hood: { type: 'built' }, replace: true }, ant ? { ant: { on: true, H: 400, join: ant } } : {}) });
const mk = q => E.kitchenApply(E.normProject({ cabinets: [], plan: E.kitchenRoom(q.W, q.D, q.H) }, S), S, q.o).project;
O.forEach((q, qi) => {
  let p; try { p = mk(q); } catch (e) { ok(false, 'qurulmadı ' + qi + ' ' + e.message); return; }
  ok(p.cabinets.some(c => c.kis), 'boş mətbəx ' + qi); const L0 = E.computePlanLayout(p, S), done = new Set();
  p.cabinets.forEach((c, i) => ['run', 'row'].forEach(scope => {
    const chk = scope === 'run' && (i + qi) % 2 === 0, I = E.kitIdeas(p, S, i, { scope, check: chk }); if (!I.ok) return; const key = I.scope + I.now.map(z => z.ids.join()).join('|'); if (done.has(key)) return; done.add(key); sets++; const t = qi + ' ' + key.slice(0, 4) + I.row + Math.round(I.W);
    ok(I.list.length <= 20, t + ' 20-dən çox'); if (I.list.length < 20) few++; if (chk) { ok(I.list[0].best === !I.list[0].hit && !I.list.some((v, k) => k && v.best), t + ' tövsiyə'); ok(!I.list[0].hit, t + ' birinci variant qonşuya dəyir'); ok(!I.list.some((v, k) => k && !v.hit && I.list[k - 1].hit), t + ' sıra'); } if (I.W >= 500) ok(I.list.length >= 8, t + ' az variant: ' + I.list.length);
    ok(new Set(I.list.map(v => JSON.stringify(v.parts.map(z => [z.ws, z.ks])))).size === I.list.length, t + ' təkrar variant');
    // hər variant bütün yerlərdə növbə ilə sınanır; hamısı birdən: TAM=1 node tools/ideya.test.js
    I.list.forEach(v => { if (!process.env.TAM && (v.n + sets) % 4) return; seen[v.g] = (seen[v.g] || 0) + 1; const tt = t + ' #' + v.n + ' ' + v.nm, r = E.kitIdeaPut(p, S, v, {}); ok(r.ok, tt + ': ' + r.msg); if (!r.ok) return; const P = r.project, L = E.computePlanLayout(P, S), mine = new Set([].concat(...v.parts.map(z => z.ids)));
      p.cabinets.forEach((c0, j) => { if (mine.has(c0.id)) return; const a = L0.items.find(z => z.i === j), k = P.cabinets.findIndex(z => z.id === c0.id), b = L.items.find(z => z.i === k); if (k < 0) { ok(E.kitchenOf ? E.kitchenOf(c0) === 'ant' : /ntresol/.test(c0.name), tt + ' qonşu itdi: ' + c0.name); return; } ok(Math.abs(a.s - b.s) < 1.1 && a.wi === b.wi, tt + ' qonşu tərpəndi: ' + c0.name + ' ' + a.s + '→' + b.s); });
      const ks = [].concat(...v.parts.map(z => z.ks)), ws = [].concat(...v.parts.map(z => z.ws)); ok(r.ids.length === ks.length, tt + ' modul sayı');
      r.ids.forEach((id, k) => { const m = P.cabinets.find(z => z.id === id), s = m.sections[0], kd = ks[k].replace('g', ''); ok(Math.abs(m.W - ws[k]) < 0.6, tt + ' en ' + m.W + '≠' + ws[k]); ok(kd === 'open' ? s.doors === 0 : kd === 'lift' ? !!m.klift : kd === 'drw' ? s.drawers > 0 : s.doors === +kd && !m.klift, tt + ' növ ' + kd); ok(!!m.kglass === /g$/.test(ks[k]), tt + ' şüşə'); const b = E.build(m, S); ok(b.parts.length > 3 && b.parts.every(z => !z.box || (z.box.sx > 0 && z.box.sy > 0 && z.box.sz > 0)), tt + ' detal'); if (kd === '1' || kd === '2') ok(m.W / +kd <= 610, tt + ' enli qapı ' + m.W / +kd); });
      const c1 = E.kitClashes(P, S), c0 = E.kitClashes(p, S); ok((c1 || []).length <= (c0 || []).length, tt + ' toqquşma'); }); }));
  ok(Array.isArray(E.kitIdeaScan(p, S)), 'scan');
});
ok(['eq', 'open', 'lift', 'glass', 'drw', 'line', 'sym'].every(g => seen[g]), 'bütün qruplar: ' + JSON.stringify(seen));
console.log(`ideya.test: ${n} yoxlama, ${bad} səhv; ${sets} yer, ${few} yerdə 20-dən az; ${JSON.stringify(seen)}`); process.exit(bad ? 1 : 0);
