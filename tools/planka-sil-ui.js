// Planka silinəndə «hansı modula verilsin?» paneli: boşluq pəncərəsi, planka sahəsi, planka hissəsi (yalnız lokal)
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
    const setP = () => ev(`(() => { closeSheets(); const r = E.kitchenApply(E.normProject({ cabinets: [], plan: E.kitchenRoom(4400, 3300, 2700) }, S), S, { shape: 'line', walls: [0], fridge: { type: 'none' }, penal: { n: 1 }, ant: { on: true, H: 300, join: 'sep' } }); let p = E.normProject(Object.assign({}, r.project, { id: 'k1' }), S);
      const b = p.cabinets.find(c => E.kitRoleOf(c) === 'base'); p = E.normProject(Object.assign({}, E.kitPlank(p, S, b.id, 'R', { w: 60 }).project, { id: 'k1' }), S); projects.clear(); projects.set('k1', p); ui.cur = 'k1'; ui.kw = ui.pk = ui.gp = null; ui.all = false; ui.cab = p.cabinets.findIndex(c => c.id === b.id); ui.edC = {}; ui.gpOpen = { cab: true, all: true }; renderAll(); setTab('olcu'); return b.id; })()`);
    const W = id => ev(`P().cabinets.find(c => c.id === '${id}').W`), T = id => ev(`P().cabinets.find(c => c.id === '${id}').trim.r`), J = () => ev('JSON.stringify(P().cabinets)'), gaps = () => ev('E.kitGaps(P(), S).reduce((t, g) => t + g.mm, 0)');
    // 1) boşluq pəncərəsi: təklif — modulun özü
    let id = await setP(); await wait(600); const w0 = await W(id), g0 = await gaps(); let j0 = await J(); ok(await T(id) === 60, nm + ' planka qurulmadı'); await ev(`ui.gp = { id: '${id}', side: 'R' }; gapRender()`); await wait(300);
    const B = '[data-gpbox=cab] .pk '; await pg.locator('[data-gpbox=cab] [data-act=gpDel]').click(); await wait(500); ok(await J() === j0, nm + ' soruşmadan silindi'); ok(/60 mm hansı modula verilsin/.test(await pg.locator(B).innerText()), nm + ' sual'); ok(new RegExp(w0 + ' → ' + (w0 + 60)).test(await pg.locator(B).innerText()), nm + ' təklif öz modulu'); await shot('planka', B); await shot('planka-ekran');
    // iki modula bərabər
    const oth = pg.locator(B + '[data-act=pkPick][aria-pressed=false]:not([data-i=""])').first(), o1 = await oth.getAttribute('data-i'), ow = await W(o1); await oth.click(); await wait(200); await pg.locator(B + '[data-act=pkGo]').click(); await wait(600);
    ok(await W(id) === w0 + 30 && await W(o1) === ow + 30, nm + ' bərabər bölünmə ' + await W(id) + ' ' + await W(o1)); ok(await T(id) === 0 && Math.abs(await gaps() - g0) < 1, nm + ' boşluq qaldı'); ok(await ev('E.kitClashes(P(), S).length') === 0, nm + ' toqquşma'); await wait(600); await click('[data-act=undo]'); await wait(500); ok(await W(id) === w0 && await T(id) === 60, nm + ' bir geri');
    // 2) modulun öz «Sağ planka» sahəsi
    id = await setP(); await wait(500); j0 = await J(); await setv('#in-c-tr', 0); await wait(500); ok(await J() === j0, nm + ' sahə soruşmadan sildi'); ok(await pg.locator('[data-pk=trim] .pk').count() === 1, nm + ' sahədə sual yoxdur'); await click('[data-pk=trim] [data-act=pkNo]'); await wait(300); ok(await J() === j0 && await pg.locator('#in-c-tr').inputValue() === '60', nm + ' ləğv');
    await setv('#in-c-tr', 20); await wait(400); ok(/40 mm hansı/.test(await pg.locator('[data-pk=trim]').innerText()), nm + ' daralma'); await click('[data-pk=trim] [data-act=pkGo]'); await wait(500); ok(await W(id) === w0 + 40 && await T(id) === 20, nm + ' daralma tətbiqi ' + await W(id));
    await setv('#in-c-tr', 0); await wait(300); await click('[data-pk=trim] [data-act=pkPick][data-i=""]'); await click('[data-pk=trim] [data-act=pkGo]'); await wait(500); ok(await W(id) === w0 + 40 && await T(id) === 0 && Math.abs(await gaps() - g0 - 20) < 1, nm + ' yeri boş qalsın');
    // 3) 3D-də plankanın özünə toxunanda
    id = await setP(); await wait(500); await ev(`openPart('trim:r')`); await wait(400); ok(await pg.locator('#partBody [data-act=pkDel]').count() === 1, nm + ' hissədə düymə yoxdur'); await click('#partBody [data-act=pkDel]'); await wait(400); ok(await pg.locator('#partBody .pk').count() === 1, nm + ' hissədə sual'); await shot('hisse'); await click('#partBody [data-act=pkGo]'); await wait(600); ok(await W(id) === w0 + 60 && await T(id) === 0, nm + ' hissədən silmə');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, nm + ' üfüqi sürüşmə');
    await ctx.close();
  }));
  await br.close(); console.log(bad.length ? bad.length + ' XƏTA\n' + bad.join('\n') : 'Planka silmə UI: hamısı düzgün'); process.exit(bad.length ? 1 : 0);
})();
