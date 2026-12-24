// Açıq yanda birləşmə xətti ekranda: məsləhət qutusu, 3D işarəsi, birləşdirmə, kəsim, montaj, qurucu (yalnız lokal)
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
    const setv = (sel, v) => pg.evaluate(([q, x]) => { const e = document.querySelector(q); if (!e) throw new Error('yoxdur: ' + q); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]);
    const shot = async (n, sel) => { if (!OUT) return; await wait(500); const f = { path: OUT + '/' + nm + '-' + n + '.png' }; if (sel) await pg.locator(sel).first().screenshot(f); else await pg.screenshot(f); };
    const eq = async (s, v, m) => { const x = await ev(s); ok(String(x) === String(v), nm + ' ' + m + ': ' + x + ' ≠ ' + v); };
    await ev(`(() => { const p0 = E.normProject({ cabinets: [], plan: E.kitchenRoom(4200, 3300, 2700) }, S), r = E.kitchenApply(p0, S, { shape: 'line', walls: [0], runs: [3000], ant: { on: true } });
      const p = E.normProject(Object.assign({}, r.project, { id: 'y1' }), S); p.cabinets.forEach(c => { c.facade = (S.materials.find(m => /bej|krem|kaşmir/i.test(m.name)) || {}).id || c.facade; }); p.cabinets = p.cabinets.map(c => E.normCabinet(c, S)); projects.set(p.id, p); ui.cur = p.id; ui.cab = 0; ui.sec = 0; ui.openCust = false; ui.all = true; closeSheets(); setTab('olcu'); renderAll(); })()`); await wait(500);
    const n = await ev('seamList().filter(q => q.st === "sep" && q.rec).length'); ok(n > 0, nm + ' xətt tapılmadı'); ok(await pg.locator('.seambox[open]').count() === 1, nm + ' qutu açıq deyil'); await shot('evvel', '.seambox');
    ok(!(await pg.$$eval('.seambox, .seambox .btn, .seambox .stdbox', L => L.filter(e => e.scrollWidth > e.clientWidth + 3).length)), nm + ' enə sığmır');
    await ev(`(ui.scope = 'all', mark3D(), setTab('3d'))`); await wait(3000); await shot('3d-evvel');
    ok((await ev('V.warnG.filter(w => w.items.some(x => /birləşmə xətti/.test(x.msg))).length')) === n, nm + ' 3D işarəsi'); 
    // 3D işarəsindən birləşdir
    await ev(`(() => { const k = V.warnG.findIndex(w => w.items.some(x => /birləşmə xətti/.test(x.msg))), j = V.warnG[k].items.findIndex(x => /birləşmə xətti/.test(x.msg)); warnFix(k, j, 0); })()`); await wait(2500);
    await eq('seamList().filter(q => q.st === "sep" && q.rec).length', n - 1, '3D-dən birləşmə'); await shot('3d-sonra');
    await ev(`setTab('olcu')`); await wait(400); await shot('sonra', '.seambox'); const L0 = await ev('seamList()[0].L');
    // ayrı / bir parça / ortaq — hər düymə
    for (const v of ['sep', 'join', 'panel']) { const b = await pg.$(`.seambox [data-v="${v}"]`); if (!b) { console.log(nm, 'yoxdur', v); continue; } await b.evaluate(e => e.click()); await wait(400); await eq('seamList()[0].st', v, 'düymə ' + v); ok(await pg.locator(`.seambox [data-v="${v}"][aria-pressed=true]`).count() >= 1, nm + ' basılı deyil ' + v); }
    await eq('P().kit.extra.seam', n > 1 ? 'ask' : 'panel', 'qurucuda qaldı');
    await ev(`setTab('kesim')`); await wait(700); ok(/bir parça: üstündəki/.test(await pg.evaluate(() => document.body.innerText)), nm + ' kəsimdə yoxdur');
    ok(/Bir parça dekor panel/.test(await ev('mountHTML()')), nm + ' montajda yoxdur');
    // bir modul və dekor pəncərəsi
    await ev(`(ui.all = false, ui.cab = seamList()[0].is[0], setTab('olcu'), renderAll())`); await wait(300); ok(await pg.locator('.seambox').count() === 1, nm + ' modulda qutu'); await ev('openDecor()'); await wait(300); ok(await pg.locator('#shDecor .seambox').count() === 1, nm + ' dekorda qutu'); await ev('closeSheets()');
    // hündürlük dəyişəndə panel özü uzanır
    await ev(`(() => { P().cabinets[seamList()[0].is[1]].H -= 60; touchP(); })()`); await eq('E.build(P().cabinets[seamList()[0].is[0]], S).parts.find(x => /Dekor yan/.test(x.name)).L', L0 - 60, 'uyğunlaşma');
  }));
  await br.close(); console.log(bad.length ? 'yanxett-ui: ' + bad.length + ' problem' : 'yanxett-ui: problem yoxdur'); bad.forEach(b => console.log(' -', b)); process.exit(bad.length ? 1 : 0);
})();
