// Kəsim cədvəli və detalın 3D-də yeri (brauzer, yalnız lokal)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), APP = path.resolve(__dirname, '../www/js/app.js');
const OUT = process.env.OUT || '', bad = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■', m); } };
(async () => {
  const br = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  await Promise.all([['desk', { width: 1366, height: 900 }], ['tel', { width: 390, height: 844 }]].map(async ([nm, vp]) => {
    const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: OUT ? 2 : 1 }), pg = await ctx.newPage(); pg.setDefaultTimeout(15000);
    pg.on('pageerror', e => bad.push(nm + ' JS: ' + e.message)); pg.on('console', m => { if (m.type() === 'warning' && /Error|is not/.test(m.text())) bad.push(nm + ' ' + m.text().slice(0, 200)); });
    await pg.route('**/js/app.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(APP, 'utf8').replace('const E = window.Engine;', 'const E = window.Engine; window.__ev = s => eval(s);') })); await pg.route('**/fonts.g*/**', r => r.abort());
    await pg.goto('file://' + path.resolve(__dirname, '../www/index.html')); await pg.waitForTimeout(1000);
    const ev = s => pg.evaluate(x => __ev(x), s), wait = t => pg.waitForTimeout(t), shot = async n => { if (OUT) { await wait(400); await pg.screenshot({ path: OUT + '/' + nm + '-' + n + '.png' }); } };
    const click = sel => pg.evaluate(q => { const e = document.querySelector(q); if (!e) throw new Error('yoxdur: ' + q); e.click(); }, sel);
    const over = async t => ok(await pg.evaluate(() => { const b = [...document.querySelectorAll('.cutbox')].filter(x => x.querySelector('.cutE')); return Math.max(document.documentElement.scrollWidth - innerWidth, ...b.map(x => x.scrollWidth - x.clientWidth)); }) <= 1, nm + ' üfüqi sürüşmə ' + t);
    const lit = () => ev('CV.G && CV.G.hl ? CV.G.hl.length : -1');
    await ev(`(() => { closeSheets(); const c = E.newCabinet('deskLamHut', S), p = E.normProject({ id: 'm1', cabinets: [c] }, S); projects.clear(); projects.set('m1', p); ui.cur = 'm1'; ui.all = false; ui.cab = 0; renderAll(); setTab('kesim'); })()`); await wait(500);
    await over('masa'); await shot('cedvel');
    const row = n => ev(`cvList().find(q => q.name === '${n}').k`), k1 = await row('Nişin arxası'), k2 = await row('Üst dolabın arxası'); ok(k1 && k2 && k1 !== k2, nm + ' arxalar ayrı sətir deyil');
    await pg.click(`tr.cr[data-v="${k1}"] td.nm`); await pg.waitForFunction(() => document.querySelector('#cutV .cv-m') && document.querySelector('#cutV .cv-m').hidden); await wait(400);
    ok(await lit() === 1, nm + ' nişin arxası rənglənmədi'); ok(await pg.locator(`tr.cr.on[data-v="${k1}"]`).count() === 1, nm + ' sətir seçilmədi'); ok(/yerdən/.test(await pg.innerText('#cutV .cv-i')), nm + ' yeri yazılmayıb'); await shot('nis');
    // narıncı həqiqətən görünür
    const orange = () => ev(`(() => { const G = CV.G; G.r.render(G.scene, G.cam); const g = G.r.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, a = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a); let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] > 170 && a[i + 1] < 170 && a[i + 2] < 100 && a[i] - a[i + 2] > 110) n++; return n / (w * h); })()`);
    ok(await orange() > 0.004, nm + ' narıncı görünmür ' + await orange()); await over('panel');
    const vis = await pg.evaluate(() => { const t = document.querySelector('tr.cr.on').getBoundingClientRect(), p = document.querySelector('#cutV').getBoundingClientRect(); return innerWidth > 999 ? t.right <= p.left + 2 : t.top < p.top; }); ok(vis, nm + ' seçilmiş sətir panelin altındadır');
    const all = await ev('cvList().map(q => [q.k, q.at.length, q.modOnly || 0])'); for (const [k, n] of all) { await ev(`cvShow('${k}')`); ok(await lit() === n, nm + ' №' + k + ' rənglənən ' + await lit() + ' / ' + n); }
    await click('#cutV [data-act=cvStep][data-d="1"]'); ok(await ev('CV.k') === all[0][0], nm + ' növbəti dövr etmir'); await click('#cutV [data-act=cvStep][data-d="-1"]'); ok(await ev('CV.k') === all[all.length - 1][0], nm + ' əvvəlki');
    for (const v of ['front', 'side', 'top', 'iso']) await click(`#cutV [data-act=cvView][data-v=${v}]`);
    // ölçü dəyişmək paneldən, panel açıq qalır
    await ev(`cvShow('${k2}')`); await click('#cutV [data-act=cutEd]'); ok(await pg.locator('#cutEd').count() === 1, nm + ' ölçü pəncərəsi'); await pg.fill('#cutEdL', '1300'); await click('[data-act=cutEdSave]'); await wait(300); ok(await pg.locator('#cutV').count() === 1 && /1.?300/.test(await pg.innerText('#cutV .cv-h')) && await lit() === 1, nm + ' ölçüdən sonra panel');
    await click('#cutV [data-act=cvClose]'); ok(await pg.locator('#cutV').count() === 0 && await pg.locator('tr.cr.on').count() === 0 && !await ev('CV.G'), nm + ' bağlanmadı');
    // arxalar: ayrı seçim
    await ev(`cvShow('${k1}')`); await ev(`setTab('olcu')`); await wait(300); ok(await pg.locator('#cutV').count() === 0, nm + ' başqa bölmədə panel qalıb');
    const has = n => ev(`E.build(C(), S).parts.filter(p => p.name === '${n}').map(p => p.mat).join()`);
    await click('[data-set="c.gen.nb"][data-v="none"]'); await wait(400); ok(await has('Nişin arxası') === '' && await has('Üst dolabın arxası') === 'body', nm + ' niş açıq, dolab bağlı deyil'); await click('[data-set="c.gen.cbk"][data-v="hdf"]'); await wait(400); ok(await has('Nişin arxası') === '' && await has('Üst dolabın arxası') === 'back', nm + ' dolab HDF');
    if (OUT) { await pg.locator('[data-set="c.gen.nb"]').first().scrollIntoViewIfNeeded(); await shot('arxa'); }
    // mətbəx
    await ev(`(() => { const plan = E.kitchenRoom(4200, 3300, 2700), r = E.kitchenApply(E.normProject({ id: 'k1', cabinets: [], plan }, S), S, { shape: 'L', walls: [0, 1], fridge: { type: 'built' }, dw: 450, gola: { on: true }, ant: { on: true, H: 300, join: 'sep' } }), p = r.project; p.id = 'k1'; projects.set('k1', p); ui.cur = 'k1'; ui.cab = 0; ui.cutView = 'mod'; renderAll(); setTab('kesim'); })()`); await wait(700);
    await over('mətbəx'); await shot('metbex-cedvel');
    const L = await ev(`cvList().map(q => [q.k, q.name, q.at.length, !!q.modOnly])`), pick = L.filter((q, i) => i % 9 === 0).concat(L.filter(q => /mətbəx|Gola/i.test(q[1])));
    for (const [k, t, n, g] of pick) { await ev(`cvShow('${k}')`); await pg.waitForFunction(() => document.querySelector('#cutV .cv-m').hidden); ok(g ? await lit() === 0 : await lit() === n, nm + ' mətbəx №' + k + ' ' + t + ' ' + await lit() + '/' + n); }
    const q1 = L.find(q => q[1] === 'Yan panel'), dr = L.find(q => /Qapı/.test(q[1])); await pg.click(`tr.cr[data-v="${q1[0]}"] td.nm`); await wait(500); ok(await orange() > 0.0005, nm + ' mətbəxdə narıncı yoxdur ' + await orange()); await shot('metbex');
    await click('#cutV [data-act=cvAll][data-v="0"]'); await wait(300); ok(Object.keys(await ev('CV.G.by')).length === 1 && await orange() > 0.003, nm + ' yalnız modul'); await shot('modul'); await click('#cutV [data-act=cvAll][data-v="1"]');
    await ev(`cvShow('${dr[0]}')`); await wait(200); ok(await lit() === dr[2], nm + ' qapı'); await click('#cutV [data-act=cvGo]'); await wait(500); ok(await ev('ui.tab') === 'olcu', nm + ' modul açılmadı');
    // metal (loft) və birləşdirilmiş görünüş
    await ev(`(() => { const k = Object.keys(E.PRESETS).find(x => { const c = E.newCabinet(x, S); return c && c.gen && c.gen.t === 'loft'; }), p = E.normProject({ id: 'l1', cabinets: [E.newCabinet(k, S), E.newCabinet('deskLam', S)] }, S); projects.set('l1', p); ui.cur = 'l1'; ui.cab = 0; ui.cutView = 'all'; renderAll(); setTab('kesim'); })()`); await wait(400); await over('loft');
    for (const [k, n] of await ev('cvList().map(q => [q.k, q.at.length])')) { await ev(`cvShow('${k}')`); await wait(20); ok(await lit() >= n, nm + ' loft №' + k + ' ' + await lit() + '/' + n); } await shot('loft');
    await ctx.close();
  }));
  await br.close(); console.log(bad.length ? bad.length + ' XƏTA\n' + bad.join('\n') : 'Kəsim cədvəli və 3D: hamısı düzgün'); process.exit(bad.length ? 1 : 0);
})();
