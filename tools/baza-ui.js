// Sokol / baza bloku: masa, TV, dəhliz, vanna, trümo, yataq, mağaza və s. — hazır ölçü, rəqəm, ayaq (yalnız lokal)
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
    const mk = k => ev(`(() => { closeSheets(); const c = E.newCabinet('${k}', S), p = E.normProject({ id: 'm1', cabinets: [c] }, S); projects.clear(); projects.set('m1', p); ui.cur = 'm1'; ui.all = false; ui.cab = 0; ui.edC = {}; renderAll(); setTab('olcu'); return c.kind; })()`);
    const see = async t => { if (!OUT) return; await ev(`setTab('3d')`); await wait(1500); await shot(t); await ev(`setTab('olcu')`); await wait(300); };
    const y = q => ev(`(C().panels.find(p => ${q}) || {}).y`), cnt = q => ev(`C().panels.filter(p => ${q}).length`), chip = async v => { await click(`.baza [data-set="c.gen.pl"][data-v="${v}"]`); await wait(450); };
    // yazı masası: tumba
    for (const [k, a] of [['deskLamPed', 'Tumba altı'], ['deskLamHut', 'Tumba altı'], ['deskLamTower', 'Qüllə altı'], ['deskMetHyb', 'Tumba altı']]) { await mk(k); await wait(500); ok(await pg.locator('.baza').count() === 1, nm + ' ' + k + ' blok yoxdur');
      ok(await pg.locator('.baza .plchips [aria-pressed=true]').innerText() === '60 (standart)', nm + ' ' + k + ' standart'); await chip(100); ok(await y(`p.name === '${a}'`) === 100, nm + ' ' + k + ' 100 ' + await y(`p.name === '${a}'`));
      await chip(0); ok(await y(`p.name === '${a}'`) === 0 && await cnt(`/sokol/.test(p.name)`) === 0, nm + ' ' + k + ' yoxdur'); await setv('.baza input[data-k="c.gen.pl"]', 130); await wait(450); ok(await y(`p.name === '${a}'`) === 130, nm + ' ' + k + ' rəqəm');
      await click('.baza [data-set="c.gen.leg"][data-v="round"]'); await wait(450); ok(await cnt(`p.shape === 'leg'`) === 4 && await cnt(`/sokol/.test(p.name)`) === 0, nm + ' ' + k + ' ayaq'); if (k === 'deskLamHut') { await shot('blok', '.baza'); await see('ayaq'); }
      await click('.baza [data-set="c.gen.leg"][data-v=""]'); await wait(450); ok(await cnt(`p.shape === 'leg'`) === 0 && await cnt(`/sokol/.test(p.name)`) === 1, nm + ' ' + k + ' geri sokol'); if (k === 'deskLamHut') { await chip(150); await see('sokol'); } }
    // başqa şablonlar
    for (const k of ['tvstand', 'tvWall', 'tvSym', 'hallClassic', 'vanPlinth', 'truClassic', 'bedClassic', 'wicUClassic', 'shopClothes', 'lauSideL', 'bookWall']) { if (!await ev(`!!E.PRESETS['${k}']`)) { console.log('yoxdur', k); continue; } await mk(k); await wait(700); if (!await pg.locator('.baza').count()) { bad.push(nm + ' ' + k + ' blok yoxdur'); continue; }
      await chip(120); const h = await ev(`Math.max(0, ...C().panels.filter(p => /sokol/i.test(p.name)).map(p => p.h))`); ok(h === 120, nm + ' ' + k + ' 120 → ' + h); if (k === 'tvWall') await see('tv'); }
    await mk('tvstand'); await wait(400); for (const [v, d] of [['wall', 350], ['legs', 180], ['flat', 60], ['tower', 0], ['oval', 50]]) { await click(`[data-act=genV][data-v=${v}]`); await wait(500); ok(await ev('C().gen.pl') === d, nm + ' tv ' + v + ' ' + await ev('C().gen.pl')); }
    // adi şkaf və mətbəx modulu
    for (const [k, h] of [['hinged', 100], ['base', 120], ['drawers', 80]]) { await mk(k); await wait(400); const q = `.plchips [data-set="c.plinth.h"][data-v="${h}"]`; if (!await pg.locator(q).count()) { bad.push(nm + ' ' + k + ' hazır ölçü yoxdur'); continue; } await click(q); await wait(400); ok(await ev('C().plinth.h') === h, nm + ' ' + k + ' sokol'); if (k === 'hinged') await shot('skaf'); }
    ok(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, nm + ' üfüqi sürüşmə');
    await ctx.close();
  }));
  await br.close(); console.log(bad.length ? bad.length + ' XƏTA\n' + bad.join('\n') : 'Sokol / baza UI: hamısı düzgün'); process.exit(bad.length ? 1 : 0);
})();
