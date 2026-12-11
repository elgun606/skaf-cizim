// Yığım təlimatı: hər detal bir addımda, mətn həndəsəyə uyğun (üst panel yanların üstündə/arasında və s.)
const E = require('../www/js/engine.js');
const S = E.normSettings({});
let bad = 0, n = 0, seed = 21;
const ok = (c, m, x) => { if (!c) { bad++; if (bad < 20) console.log('■ yığım:', m, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const order = E.ASM_STEPS.map(s => s.id);
for (let it = 0; it < 3000; it++) {
  const k = pick(Object.keys(E.PRESETS)), c0 = E.newCabinet(k, S);
  if (!E.isFreeKind(c0.kind)) Object.assign(c0, { W: Math.round(400 + rnd() * 2600), H: Math.round(700 + rnd() * 2200), antresol: pick([0, 0, 350, 450]), antMode: pick(['shared', 'box']), abot: pick(['between', 'under', 'rails']), ltop: pick(['between', 'rails']), top: pick(['between', 'over', 'rails']), bottom: pick(['between', 'under']), plinth: { type: pick(['panel', 'legs', 'none']), h: 80 } });
  let b, pl; try { b = E.build(E.normCabinet(c0, S), S); pl = E.assemblyPlan(b, S); } catch (e) { ok(false, 'xəta: ' + e.message, k); continue; }
  n++;
  const cfg = { k, top: c0.top, bottom: c0.bottom, ant: c0.antresol, am: c0.antMode };
  // hər detal tam bir dəfə
  const keys = []; pl.steps.forEach(s => s.groups.forEach(g => keys.push(...g.keys)));
  const want = b.parts.filter(p => p.box && !p.leg).map(p => p.key);
  ok(keys.length === want.length && want.every(x => keys.includes(x)), 'detal itdi və ya təkrarlandı', Object.assign({ got: keys.length, want: want.length }, cfg));
  // addımların sırası sabitdir
  const ids = pl.steps.map(s => s.id); ok(ids.every((id, i) => i === 0 || order.indexOf(id) > order.indexOf(ids[i - 1])), 'addım sırası səhv', ids);
  // qruplar: say və ölçü düzdür
  pl.steps.forEach(s => s.groups.forEach(g => ok(g.qty === g.keys.length && g.parts.every(p => Math.abs(p.L - g.L) < 0.6 && Math.abs(p.Wd - g.W) < 0.6), 'qrup ölçüsü/sayı səhv', g.name)));
  // üst panel: mətn həndəsə ilə eyni
  const sides = b.parts.filter(p => p.name === 'Yan panel'), top = b.parts.find(p => p.name === 'Üst panel');
  if (sides.length >= 2 && top && !b.antBox && !b.isCorner) {
    const sTop = Math.max(...sides.map(q => q.box.y + q.box.sy)), on = top.box.y >= sTop - 0.6 && top.box.x <= sides[0].box.x + 0.6;
    const line = pl.key.find(l => /^Üst panel/.test(l)) || '';
    ok(on ? /ÜSTÜNDƏ/.test(line) : /ARASINDA/.test(line), 'üst panel mətni həndəsəyə uyğun deyil', Object.assign({ line, on }, cfg));
    if (c0.top === 'over' && on) ok(/ÜSTÜNDƏ/.test(line), 'over → ÜSTÜNDƏ deyil', cfg);
  }
  const bot = b.parts.find(p => p.name === 'Alt panel');
  if (sides.length >= 2 && bot && !b.isCorner) {
    const sBot = Math.min(...sides.map(q => q.box.y)), under = bot.box.y + bot.box.sy <= sBot + 0.6;
    const line = pl.key.find(l => /^Alt panel/.test(l)) || '';
    ok(under ? /ALTINDA/.test(line) : /ARASINDA/.test(line), 'alt panel mətni həndəsəyə uyğun deyil', Object.assign({ line, under }, cfg));
  }
  if (b.antY !== null && b.antY !== undefined && !E.isFreeKind(c0.kind) && b.parts.some(p => /Antresol/.test(p.name))) ok(pl.key.some(l => (b.antBox ? /ayrıca qutu/ : /ümumi yanlarda/).test(l)), 'antresol növü qeyd olunmayıb', cfg);
  // qapı mətnində petlə yerləri
  pl.steps.filter(s => s.id === 'doors').forEach(s => s.groups.forEach(g => { if (g.parts[0].hinges) ok(g.text.includes('petlə ' + g.parts[0].hinges.n), 'petlə sayı mətndə yoxdur', g.name); }));
  // rəflərin hündürlükləri düzdür
  pl.steps.filter(s => s.id === 'inside').forEach(s => s.groups.filter(g => g.name === 'Rəf' && g.qty > 1).forEach(g => { const ys = g.parts.map(p => Math.round((p.box.y + p.box.sy) * 2) / 2).sort((a, c) => a - c); ok(g.text.includes(ys.join(', ')), 'rəf hündürlükləri mətndə səhv', g.text); }));
  // asılqan və aksesuarlar addıma düşür
  const ins = pl.steps.find(s => s.id === 'inside'), nAcc = b.secs ? b.secs.reduce((a, sc) => a + (sc.accs || []).length, 0) : 0;
  ok((b.rods || []).length + nAcc === (ins ? ins.extra.length : 0), 'asılqan/aksesuar yığım addımında yoxdur', cfg);
}
// konkret hal: 1000×2400, üst panel yanların üstündə, yan 2382
{ const c = E.normCabinet(Object.assign(E.newCabinet('hinged', S), { W: 1000, H: 2400, antresol: 0, top: 'over', bottom: 'between' }), S), pl = E.assemblyPlan(E.build(c, S), S);
  ok(pl.key.includes('Üst panel: yanların ÜSTÜNDƏ') && pl.key.includes('Alt panel: yanların ARASINDA') && pl.key.some(l => /^Yan panel: 2382 mm \(üst panelin qalınlığı/.test(l)), 'nümunə şkafın qeydləri səhv', pl.key);
  const tp = pl.steps.find(s => s.id === 'top').groups[0]; ok(tp.L === 1000 && /ÜSTÜNƏ/.test(tp.text), 'üst panel addımı səhv', tp.text); }
{ const c = E.normCabinet(Object.assign(E.newCabinet('hinged', S), { W: 1000, H: 2400, antresol: 0, top: 'between' }), S), pl = E.assemblyPlan(E.build(c, S), S);
  ok(pl.key.includes('Üst panel: yanların ARASINDA'), 'arası üst panel qeydi səhv', pl.key); }
// adla addım seçimi
[['Arakəsmə', 'parts'], ['Antresol arakəsməsi', 'antresol'], ['Yan panel', 'sides'], ['Üst panel', 'top'], ['Alt panel', 'base'], ['Sokol', 'base'], ['Rəf', 'inside'], ['Arxa divar', 'back'], ['Antresol rəfi', 'antresol'], ['Siyirmə dayaq plankası', 'inside'], ['Üst planka', 'top'], ['Aşağı korpusun üstü', 'antresol']].forEach(([nm, st]) => ok(E.asmStepOf({ name: nm }) === st, 'addım seçimi səhv: ' + nm, E.asmStepOf({ name: nm })));
ok(E.asmStepOf({ name: 'Qapı', group: 'door' }) === 'doors' && E.asmStepOf({ name: 'Siyirmə yanı', group: 'drawer' }) === 'drawers' && E.asmStepOf({ name: 'Dirək 1', group: 'metal' }) === 'metal', 'qrupla addım seçimi səhv');
ok(n > 2500, 'az yoxlama', n);
console.log(bad ? 'yığım təlimatı: ' + bad + ' problem (' + n + ' şkaf)' : 'yığım təlimatı: problem yoxdur (' + n + ' şkaf)');
process.exitCode = bad ? 1 : 0;
