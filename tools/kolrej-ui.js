// Kolon və riger rejimi ekranda (yalnız lokal)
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
    const open1 = (id, cabs, objs) => ev(`(() => { const pl = E.kitchenRoom(4200, 3300, 2700); pl.objs = ${JSON.stringify(objs)}; const p = E.normProject({ id: '${id}', cabinets: ${cabs}, plan: E.normPlan(pl) }, S); projects.set(p.id, p); ui.cur = p.id; ui.cab = 0; ui.sec = 0; ui.openCust = false; ui.all = false; closeSheets(); setTab('olcu'); renderAll(); })()`);
    await open1('k1', `[E.normCabinet(Object.assign(E.newCabinet('wardrobe', S), { W: 1800, H: 2500, D: 600, pw: 0, pgap: 700 }), S)]`, [{ id: 'c1', t: 'column', w: 0, x: 1100, W: 400, D: 250, y: 0, H: 0 }, { id: 'b1', t: 'beam', w: 0, x: 0, W: 4200, D: 300, y: 2300, H: 400 }]); await wait(500);
    ok(await pg.locator('.obbox').count() === 1, nm + ' qutu yoxdur'); await ev(`(ui.scope = 'all', mark3D(), setTab('3d'))`); await wait(3000); ok((await ev('V.warnG.reduce((n, w) => n + w.items.filter(x => /şkafa düşür/.test(x.msg)).length, 0)')) === 2, nm + ' 3D işarəsi'); await shot('3d-evvel');
    await ev('openObst()'); await wait(300); await eq('obstList().length', 2, 'maneə sayı'); await shot('rejim-evvel');
    const wide = async m => ok(!(await pg.$$eval('#obstBody, #obstBody .obcard, #obstBody .btn, #obstBody .seg', L => L.filter(e => e.scrollWidth > e.clientWidth + 3).length)), nm + ' enə sığmır ' + m); await wide('əvvəl');
    await click('[data-act=obAuto]'); await wait(500); await eq('obstList().filter(q => !q.how).length', 0, 'hamısı'); await click('#obstBody [data-act=obClad]'); await wait(300); ok(await ev('E.build(C(), S).parts.some(p => /Kolon üzləməsi/.test(p.name))'), nm + ' üzləmə');
    await click('#obstBody [data-act=obCl][data-v="10"]'); await wait(300); await eq('obstList()[0].cl', 10, 'boşluq'); await pg.evaluate(() => { const d = document.querySelector('.obt'); if (d) d.open = true; }); await wide('sonra'); await shot('rejim-sonra'); if (OUT) { await pg.evaluate(() => document.querySelector('.obt').scrollIntoView({ block: 'center' })); await shot('cedvel'); await pg.evaluate(() => document.querySelectorAll('.obgrp')[1].scrollIntoView()); await shot('riger'); } ok(await pg.locator('.obt tr').count() > 2, nm + ' cədvəl');
    const x0 = await ev(`C().obst.find(q => q.type === 'column').x`); await setv('[data-ob=c1][data-obk=x]', 1200); await wait(400); await eq(`C().obst.find(q => q.type === 'column').x`, x0 + 100, 'kolon yerdəyişmə'); await eq('obstList().filter(q => !q.how).length', 0, 'kəsik saxlanır');
    await ev(`(closeSheets(), mark3D(), setTab('3d'))`); await wait(2500); await shot('3d-sonra'); ok(!(await ev('V.warnG.some(w => w.items.some(x => /keçən yerdə|şkafa düşür/.test(x.msg)))')), nm + ' həll olunan xəbərdarlıq qalıb');
    await ev(`(setTab('olcu'), openObst())`); for (const v of ['gap']) { await ev(`(() => { const q = obstList().find(z => z.type === 'column'); obstActs('obSet', { i: q.id, k: q.key, v: '${v}' }); })()`); await wait(400); await eq('P().cabinets.length', 2, 'ara: 2 şkaf'); }
    await click('[data-act=obDel][data-k=b1]'); await wait(300); await eq(`P().cabinets.some(c => (c.obst || []).some(q => q.type === 'beam'))`, false, 'riger silindi');
    for (const v of ['column', 'beam', 'pipe']) { await click(`[data-act=obAdd][data-v=${v}]`); await wait(250); } await eq('P().plan.objs.length', 4, 'əlavə'); await wide('çox');
    // plansız
    await ev(`(() => { P().plan.on = false; P().cabinets.forEach(c => delete c.obst); renderAll(); openObst(); })()`); await click('[data-act=obAdd][data-v=column]'); await wait(300); await eq('obstList().length', 1, 'plansız əlavə'); await click('#obstBody [data-act=obSet][data-v=shallow]'); await wait(200); await eq('obstList()[0].how', 'shallow', 'plansız üsul'); await click('#obstBody [data-act=obSet][data-v=""]'); await wait(200); await eq('obstList().length', 0, 'plansız sil');
    // mətbəx
    await ev(`(() => { const pl = E.kitchenRoom(4200, 3300, 2700); pl.objs = [{ id: 'c1', t: 'column', w: 0, x: 1900, W: 350, D: 200, y: 0, H: 0 }]; const r = E.kitchenApply(E.normProject({ cabinets: [], plan: E.normPlan(pl) }, S), S, { shape: 'line', walls: [0] }); const p = E.normProject(Object.assign({}, r.project, { id: 'k2' }), S); projects.set(p.id, p); ui.cur = p.id; ui.cab = 0; closeSheets(); renderAll(); openObst(); })()`); await wait(500);
    const km = await ev('obstList().length'); ok(km > 0, nm + ' mətbəx'); await wide('mətbəx'); await shot('metbex'); if (km > 1) { await click('[data-act=obAll][data-v=shallow]'); await wait(500); ok(await ev(`obstList().some(q => q.how === 'shallow')`), nm + ' hamısına dayaz'); }
    await ev(`setTab('kesim')`); await wait(500);
  }));
  await br.close(); console.log(bad.length ? 'kolrej-ui: ' + bad.length + ' problem' : 'kolrej-ui: problem yoxdur'); bad.forEach(b => console.log(' -', b)); process.exit(bad.length ? 1 : 0);
})();
