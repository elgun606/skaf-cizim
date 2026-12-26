// Mətbəx alt modulu: seçilən hündürlük (yerdən səthin üstünə) = ayaq + qapı + aralıq + qola + səth
const E = require('../www/js/engine.js'), cp = o => JSON.parse(JSON.stringify(o)), bad = []; let n = 0; const ok = (c, m) => { n++; if (!c) bad.push(m); };
const plan = () => E.normPlan({ on: true, H: 2700, walls: [3600, 3000, 3600, 3000].map(L => ({ L, ang: 90 })) });
for (const shape of ['line', 'L', 'U']) for (const wt of [850, 900, 950]) for (const wtT of [30, 38]) for (const legH of [0, 100]) for (const G of [0, 30, 35]) {
  const S = E.normSettings({}), T = [shape, wt, wtT, legH, G].join('/'), o = E.normKitchen(Object.assign(cp(E.KIT_DEF), { shape, walls: shape === 'U' ? [0, 1, 2] : shape === 'L' ? [0, 1] : [0], wt, wtT, legH, gola: { on: G > 0, G: G || 30 } }));
  const r = E.kitchenApply({ cabinets: [], plan: plan() }, S, o); if (!r.ok) { ok(false, T + ' qurulmadı'); continue; } const p = r.project, B = p.cabinets.filter(c => c.kis && E.wtOf(c)); ok(B.length > 1, T + ' alt modul yoxdur');
  B.forEach(c => { const q = E.topParts(c, S); ok(E.cabTop(c) === wt, T + ' ' + c.name + ' ' + E.cabTop(c)); ok(Math.abs(q.leg + q.front + q.gap + q.gola + q.wt - wt) < 0.6, T + ' ' + c.name + ' bölgü ' + JSON.stringify(q)); if (!q.dr) ok(Math.abs(q.front - (wt - wtT - legH - (c.gola ? 3.5 : 6) - (c.gola || 0))) < 1.1, T + ' ' + c.name + ' qapı ' + q.front); });
  ok(!E.kitTopOff(p).length, T + ' fərqli modul'); const c = B[0]; c.H -= 35; ok(E.kitTopOff(p).length === 1 && E.kitTopFix(p, S) === 1 && !E.kitTopOff(p).length, T + ' bərabərləşmir');
  if (wt === 850) { const t = E.kitchenRetune(p, S, Object.assign(cp(p.kit), { wt: 900 })); ok(t.ok && t.project.cabinets.filter(c => c.kis && E.wtOf(c)).every(c => E.cabTop(c) === 900), T + ' → 900 olmur'); } }
ok(E.wtOf(E.newCabinet('wdkOframe', E.normSettings({}))) === 0, 'masada səth sayılır');
if (bad.length) { console.log('✗ ' + bad.length + ' / ' + n); bad.slice(0, 15).forEach(m => console.log(m)); process.exit(1); } console.log('✓ alt modul hündürlüyü: ' + n + ' yoxlama');
