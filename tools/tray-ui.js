// Qaşıq qabı ekranda (yalnız lokal)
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
    await ev(`(() => { const r = E.kitchenApply(E.normProject({ cabinets: [], plan: E.kitchenRoom(4600, 3300, 2700) }, S), S, { shape: 'line', walls: [0], hidDr: 'one' }); const p = E.normProject(Object.assign({}, r.project, { id: 'q1' }), S); projects.set(p.id, p); ui.cur = p.id; ui.cab = p.cabinets.findIndex(c => c.krole === 'drawers'); ui.sec = 0; ui.all = true; closeSheets(); setTab('olcu'); renderAll(); })()`); await wait(500);
    const wide = async (m, q) => ok(!(await pg.$$eval(q + ',' + q + ' *', L => L.filter(e => e.scrollWidth > e.clientWidth + 3 && getComputedStyle(e).overflowX !== 'visible').length)), nm + ' sığmır ' + m);
    ok(await pg.locator('#trayBox').count() === 1, nm + ' ümumi qutu yoxdur'); await pg.locator('#trayBox').evaluate(e => e.scrollIntoView({ block: 'start' })); await shot('hamisi'); await wide('hamısı', '#trayBox');
    const st = k => ev(`E.trayList(P(), S).map(q => q.${k}).filter(Boolean).join()`); await eq('E.trayList(P(), S).filter(q => q.top && q.hid).length', 1, 'qurucu ikisini də qoydu');
    await click('#trayBox [data-act=trayM][data-k=hid][data-v=wd]'); await wait(300); ok(await st('hid') === 'wd', nm + ' gizli ağac'); await click('#trayBox [data-act=trayM][data-k=top][data-v=pw]'); await wait(300); ok(/^pw/.test(await st('top')), nm + ' üst ağ'); await click('#trayBox .modch [data-act=tray_hid]'); await wait(300); ok(await st('hid') === '', nm + ' hərflə söndürmə'); await click('#trayBox .modch [data-act=tray_hid]'); await wait(300); await click('#trayBox [data-act=trayM][data-k=top][data-v=pg]'); await wait(300); await click('#trayBox [data-act=trayM][data-k=hid][data-v=pg]'); await wait(300);
    await ev(`(ui.all = false, renderAll())`); await wait(300); ok(await pg.locator('#trayBox1').count() === 1, nm + ' şkaf qutusu'); await ev(`(ui.part = 'dr:' + C().sections[0].id + ':2', renderPart(), openSheet('#shPart'))`).catch(() => {}); await wait(300); ok(await pg.locator('#partBody [data-act=trayP]').count() === 10, nm + ' siyirmə paneli ' + await pg.locator('#partBody [data-act=trayP]').count());
    await pg.locator('#partBody [data-act=trayP][data-i="0-2h"][data-v=wd]').first().evaluate(e => e.click()); await wait(300); ok(await st('hid') === 'wd', nm + ' paneldən'); await ev(`(closeSheets(), delete C().trays.d, touchP(), ui.part = null, ui.scope = 'one', mark3D(), setTab('3d'))`); await wait(2500);
    ok(await ev(`(() => { let n = 0; V.scene.traverse(o => { if (o.geometry && o.geometry.type === 'ExtrudeGeometry' && o.material && o.material.color) n++; }); return n; })()`) > 0, nm + ' 3D qab yoxdur');
    await ev(`(V.dyn.forEach(d => { if (d.k === 'drawer' && /^0-2/.test(d.dr)) { d.tg = drwOut(d); } }), 0)`); await wait(1500); await shot('3d'); await ev(`(() => { const c = V.cam || V.camera; if (V.ctl && V.ctl.target) { c.position.set(V.ctl.target.x + 200, V.ctl.target.y + 1500, V.ctl.target.z + 900); V.ctl.update && V.ctl.update(); } })()`).catch(() => {}); await wait(800); await shot('3d-ust');
    await ev(`(setTab('hesab'))`); await wait(500); ok(/Qaşıq-çəngəl qabı/.test(await pg.locator('body').innerText()), nm + ' hesabda yoxdur');
  }));
  await br.close(); console.log(bad.length ? 'tray-ui: ' + bad.length + ' problem' : 'tray-ui: problem yoxdur'); bad.forEach(b => console.log(' -', b)); process.exit(bad.length ? 1 : 0);
})();
