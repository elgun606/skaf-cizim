// Basac boşluğu ekranda: qrup, modul, bir qapı, künc, şablon mebel, qurucu, ayarlar, kəsim siyahısı (yalnız lokal)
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
    const eq = async (s, v, m) => { const x = await ev(s); ok(String(x) === String(v), nm + ' ' + m + ': ' + x + ' ≠ ' + v); }, pd = 'E.build(C(), S).pushD';
    // köhnə layihə (işarəsiz) dəyişmir
    await ev(`(() => { const c = E.normCabinet(Object.assign(E.newCabinet('wardrobe', S), { W: 900, H: 2100, D: 600, doors: { type: 'hinged' }, handle: { id: 'push' } }), S), c2 = E.normCabinet(Object.assign(E.clone(c), { id: 'c2', handle: { id: 'bar-128', fin: 'black' } }), S);
      const p = E.normProject({ id: 'b1', cabinets: [c, c2] }, S); projects.set(p.id, p); ui.cur = p.id; ui.cab = 0; ui.sec = 0; ui.openCust = false; closeSheets(); setTab('olcu'); renderAll(); })()`); await wait(400);
    await eq(pd, 0, 'köhnə layihə'); ok(await pg.locator('.pushcard').count() === 1, nm + ' modulda bölmə yoxdur');
    await click('.pushcard [data-v=""]'); await wait(300); await eq(pd, 5, 'standart'); await eq('E.build(C(), S).D', 600 - 3 - 18 - 5, 'korpus'); await eq('E.build(C(), S).Dtot', 600, 'ümumi'); await shot('modul', '.pushcard');
    ok(/basac boşluğu 5/.test(await pg.innerText('[data-out=depthinfo]')), nm + ' dərinlik yazısı'); 
    await setv('#in-c-pd', '6,5'); await wait(300); await eq(pd, 6.5, 'öz ölçüsü'); await click('.pushcard [data-v="3"]'); await wait(300); await eq(pd, 3, '3 mm');
    // qrup
    await ev(`(ui.all = true, setTab('olcu'), renderAll())`); await wait(400); await pg.evaluate(() => { document.querySelector('#grpHandles details').open = true; }); await click('#grpHandles [data-f="mode"][data-v="push"]'); await wait(400); await eq('P().cabinets.map(c => E.build(c, S).pushD).join()', '5,5', 'qrup bas-aç'); await shot('qrup', '#grpHandles');
    await click('#grpHandles [data-f="pd"][data-v="7"]'); await wait(300); await eq('P().cabinets.map(c => E.build(c, S).pushD).join()', '7,7', 'qrup 7'); await setv('#grpHandles [data-ghi="pd"]', 4); await wait(300); await eq('P().cabinets.map(c => E.build(c, S).pushD).join()', '4,4', 'qrup öz ölçüsü');
    ok(!(await pg.$$eval('.pushbox, .pushbox .seg', L => L.filter(e => e.scrollWidth > e.clientWidth + 3).length)), nm + ' enə sığmır');
    // bir qapı
    await ev(`(ui.all = false, setTab('olcu'), renderAll())`); await wait(300); await ev(`openPart(E.build(C(), S).parts.find(p => p.group === 'door').key)`); await wait(300); ok(await pg.locator('#shPart .pushbox').count() === 1, nm + ' qapıda bölmə yoxdur'); await click('#shPart [data-act="hPd"][data-v="10"]'); await wait(300); await eq(pd, 10, 'bir qapı'); await ev('closeSheets()');
    // kəsim siyahısı
    await ev(`setTab('kesim')`); await wait(700); ok(/basac: korpus 10 mm dayaz/.test(await pg.evaluate(() => document.body.innerText)), nm + ' kəsimdə qeyd yoxdur'); await shot('kesim');
    // ayar
    await ev(`(P().cabinets[1] = E.pushSet(P().cabinets[1], S, ''), S.pushD = 8, touchS(), setTab('olcu'), renderAll())`); await eq('E.build(P().cabinets[1], S).pushD', 8, 'ümumi ayar'); await ev('S.pushD = 5, touchS()');
    // künc, şablon mebel
    for (const k of ['cornerBase', 'hallClassic', 'tvSym', 'deskLamPed']) { const has = await ev(`(() => { if (!E.PRESETS['${k}']) return 0; const c = E.newCabinet('${k}', S); c.handle = { id: 'push' }; P().cabinets.push(E.normCabinet(c, S)); ui.cab = P().cabinets.length - 1; ui.sec = 0; touchP(); renderAll(); return E.build(C(), S).pushN || 0; })()`); await wait(300); if (has) { ok(await pg.locator('.pushcard').count() === 1, nm + ' ' + k + ' bölmə yoxdur'); await click('.pushcard [data-v="0"]'); await wait(200); await eq(pd, 0, k + ' 0'); await click('.pushcard [data-v="3"]'); await wait(200); await eq(pd, 3, k + ' 3'); } else console.log('  basac yoxdur:', k); }
    // qurucu: antresol bas-aç, canlı dəyişmə
    await ev(`(() => { const p0 = E.normProject({ cabinets: [], plan: E.kitchenRoom(3900, 3000, 2700) }, S), r = E.kitchenApply(p0, S, { shape: 'L', walls: [0, 1], ant: { on: true, handle: 'push' } }); const p = E.normProject(Object.assign({}, r.project, { id: 'k1' }), S); projects.set(p.id, p); ui.cur = p.id; ui.cab = 0; ui.sec = 0; ui.kl = true; ui.all = true; setTab('olcu'); renderAll(); })()`); await wait(500);
    const A = `[...new Set(P().cabinets.filter(c => E.kitchenOf(c) === 'ant' && !c.appl).map(c => E.build(c, S).pushD))].join()`; await eq(A, 5, 'antresol');
    await pg.evaluate(() => { const d = document.querySelector('#klBox'); d.open = true; }); await wait(500); await click('#kitLive [data-kit="o.pd"][data-v="7"]'); await wait(600); await eq(A, 7, 'antresol 7'); await setv('#kitLive input[data-kit="o.pd"]', 4); await wait(600); await eq(A, 4, 'antresol 4'); await click('#kitLive [data-kit="o.pd"][data-v=""]'); await wait(600); await eq(A, 5, 'antresol standart');
    await ev(`P().kit && JSON.stringify(P().kit.pd)`).then(v => ok(v === '""', nm + ' kit.pd ' + v));
    if (OUT) { await ev(`(ui.scope = 'all', mark3D(), setTab('3d'))`); await wait(3000); await shot('3d'); }
  }));
  await br.close(); console.log(bad.length ? 'basac-ui: ' + bad.length + ' problem' : 'basac-ui: problem yoxdur'); bad.forEach(b => console.log(' -', b)); process.exit(bad.length ? 1 : 0);
})();
