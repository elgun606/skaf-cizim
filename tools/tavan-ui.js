// Tavan hündürlüyü qurucuda və qurulmuş mətbəxdə (yalnız lokal)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), APP = path.resolve(__dirname, '../www/js/app.js');
const OUT = process.env.OUT || '', bad = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■', m); } };
(async () => {
  const br = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  await Promise.all([['desk', { width: 1366, height: 900 }], ['tel', { width: 390, height: 844 }]].map(async ([nm, vp]) => {
    const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: OUT ? 2 : 1 }), pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
    pg.on('pageerror', e => bad.push(nm + ' JS: ' + e.message)); pg.on('dialog', d => d.accept());
    await pg.route('**/js/app.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(APP, 'utf8').replace('const E = window.Engine;', 'const E = window.Engine; window.__ev = s => eval(s);') })); await pg.route('**/fonts.g*/**', r => r.abort());
    await pg.goto('file://' + path.resolve(__dirname, '../www/index.html')); await pg.waitForTimeout(1000);
    const ev = s => pg.evaluate(x => __ev(x), s), wait = t => pg.waitForTimeout(t), click = sel => pg.evaluate(q => { const e = document.querySelector(q); if (!e) throw new Error('yoxdur: ' + q); e.click(); }, sel);
    const setv = (sel, v) => pg.evaluate(([q, x]) => { const e = document.querySelector(q); if (!e) throw new Error('yoxdur: ' + q); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, String(v)]);
    const shot = async (n, sel) => { if (!OUT) return; await wait(600); const f = { path: OUT + '/' + nm + '-' + n + '.png' }; if (sel) await pg.locator(sel).first().screenshot(f); else await pg.screenshot(f); };
    const F = '[data-kit="plan.H"]', HH = '[data-kit="room.H"]';
    const setP = async (o, H, beam) => { await ev(`(() => { const pl = E.kitchenRoom(3900, 3000, ${H}); if (${beam}) pl.objs.push({ id: 'b1', t: 'beam', w: 0, x: 0, W: 3900, D: 300, H: 300, y: ${H} - 300 }); const p0 = E.normProject({ cabinets: [], plan: pl }, S), r = E.kitchenApply(p0, S, ${JSON.stringify(o)}); const p = E.normProject(Object.assign({}, r.project, { id: 'k1' }), S); projects.clear(); projects.set('k1', p); ui.cur = 'k1'; ui.cab = 0; ui.all = true; ui.kit = undefined; renderAll(); setTab('olcu'); return r.ok; })()`); await wait(500); };
    const st = () => ev(`JSON.stringify({ H: P().plan.H, up: P().kit.upper.H, ant: [...new Set(P().cabinets.filter(c => c.kis && E.kitchenOf(c) === 'ant').map(c => c.H))], n: P().cabinets.length, beam: (P().plan.objs.find(q => q.t === 'beam') || {}).y, top: Math.max(...P().cabinets.map(c => (c.elev || 0) + c.H)) })`).then(JSON.parse);
    const openRoom = () => pg.evaluate(() => { const d = document.querySelector('#klBox'); if (d) d.open = true; const r = document.querySelector('#kitLive [data-ks="room"]'); if (r) r.open = true; });
    // 1) qurulmuş mətbəx, antresol tavana qədər, riger
    await setP({ shape: 'line', walls: [0], ant: { on: true, H: 0 } }, 2600, false); await openRoom(); await wait(300); const Q = '#kitLive ';
    ok(await pg.locator(Q + F).count() === 1, nm + ' tavan sahəsi yoxdur (qurulmuş)'); const a = await st(); await shot('canli', Q + '[data-ks="room"]');
    ok(await pg.locator(Q + F).inputValue() === '2600', nm + ' dəyər ' + await pg.locator(Q + F).inputValue());
    await setv(Q + F, '2700'); await wait(900); const b = await st(); ok(b.H === 2700 && b.n === a.n && b.ant[0] === a.ant[0] + 100, nm + ' antresol uyğunlaşmır ' + JSON.stringify([a, b]));
    ok(/2 ?700/.test(await pg.locator(Q + '[data-ks="room"] summary .tag').innerText()), nm + ' başlıqda tavan yox');
    await setv(Q + F, '1000'); await wait(900); ok((await st()).H === 2000 && (await st()).top <= 2000, nm + ' alt hədd ' + JSON.stringify(await st()));
    // 2) riger tavana yapışıq, «tavana qədər» üst modul
    await setP({ shape: 'line', walls: [0], upper: { on: true, H: 1000 }, ant: { on: false } }, 2500, true); await openRoom(); const c = await st(); await setv(Q + F, '2600'); await wait(900); const d = await st(); ok(d.beam === 2300 && c.beam === 2200, nm + ' riger ' + JSON.stringify([c, d]));
    const cap = await ev(`kitUpCeil(E.normKitchen(P().kit), 2400)`); await setP({ shape: 'line', walls: [0], upper: { on: true, H: cap }, ant: { on: false } }, 2400, false); await openRoom(); await setv(Q + F, '2460'); await wait(900); const e2 = await st(); ok(e2.up === Math.min(1000, cap + 60), nm + ' tavana qədər ' + cap + ' → ' + JSON.stringify(e2));
    // 3) qurucu pəncərəsi: plan var / plan yoxdur
    await ev(`(() => { const p = P(); p.cabinets = []; delete p.kit; ui.cab = 0; touchP(); renderAll(); openKit(); return 1; })()`); await wait(600); const K = '#shKit ';
    ok(await pg.locator(K + F).count() === 1 && await pg.locator(K + F).isVisible(), nm + ' qurucuda yoxdur'); await setv(K + F, '3000'); await wait(500); ok(await ev('P().plan.H') === 3000 && await pg.locator(K + F).inputValue() === '3000', nm + ' qurucu 3000'); await shot('qurucu');
    await ev(`(() => { P().plan.on = false; ui.kit = null; touchP(); renderKit(); return 1; })()`); await wait(300); ok(await pg.locator(K + HH).count() === 1, nm + ' plansız sahə'); await setv(K + HH, '2800'); await wait(300); ok(await ev('kitPlanObj().H') === 2800, nm + ' plansız 2800');
    // 4) eskizdən sonra (plan var) və ilk açılış (plan yoxdur) — «Otaq və forma» eynidir, ölçülər işləyir
    const labs = () => pg.evaluate(() => [...document.querySelectorAll('#shKit [data-ks="room"] .fld > span, #shKit [data-ks="room"] .line > span')].map(e => e.textContent.trim()).join('|'));
    await setv(K + '[data-kit="room.A"]', '4100'); await setv(K + '[data-kit="room.B"]', '2900'); await wait(300); const l0 = await labs(); await shot('ilk');
    await ev(`(() => { P().plan = E.kitchenRoom(4100, 2900, 2800); ui.kit = null; touchP(); renderKit(); return 1; })()`); await wait(300); const l1 = await labs(); ok(l0 === l1 && /A divarı.*B divarı.*Tavanın hündürlüyü/.test(l1), nm + ' fərqlidir: ' + l0 + ' ≠ ' + l1); await shot('eskizden');
    await setv(K + '[data-kit="plan.L.0"]', '4300'); await setv(K + '[data-kit="plan.L.1"]', '3100'); await wait(300); ok(await ev('P().plan.walls.map(w => w.L).join()') === '4300,3100,4300,3100', nm + ' divarlar ' + await ev('P().plan.walls.map(w => w.L).join()'));
    await ev(`(() => { const pl = E.kitchenRoom(4000, 3000, 2700); pl.walls = [[4000, 90], [3000, 90], [2000, 90], [1000, 90], [2000, 90], [2000, 90]].map(([L, ang], i) => ({ L, ang, s: i === 3 ? 'R' : 'L' })); pl.rect = false; P().plan = E.normPlan(pl); renderKit(); return 1; })()`); await wait(300); ok(await pg.locator(K + '[data-kit^="plan.L."]').count() === 6, nm + ' 6 divar');
    // 5) qurulmuş mətbəxdə divar uzananda mətbəx də uzanır
    await ev(`closeSheets()`); await setP({ shape: 'line', walls: [0] }, 2700, true); await openRoom(); await wait(300); const sm = `P().cabinets.filter(c => c.kis && E.kitchenOf(c) === 'base').reduce((a, c) => a + c.W, 0)`, s0 = await ev(sm); await setv(Q + '[data-kit="plan.L.0"]', '4500'); await wait(900); ok(await ev(sm) > s0 + 300 && await ev(`P().plan.objs.find(q => q.t === 'beam').W`) === 4500, nm + ' divar uzandı, mətbəx yox ' + s0 + ' → ' + await ev(sm));
    await ctx.close();
  }));
  await br.close(); console.log(bad.length ? bad.length + ' XƏTA\n' + bad.join('\n') : 'Tavan hündürlüyü UI: hamısı düzgün'); process.exit(bad.length ? 1 : 0);
})();
