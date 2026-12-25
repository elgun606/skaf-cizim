// Qapı sayı ilə bölmə sayı: masanın üst dolabı və asma TV tumbası (yalnız lokal, brauzer)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), APP = path.resolve(__dirname, '../www/js/app.js');
const OUT = process.env.OUT || '', bad = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■', m); } };
(async () => {
  const br = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  await Promise.all([['desk', { width: 1366, height: 900 }], ['tel', { width: 390, height: 844 }]].map(async ([nm, vp]) => {
    const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: OUT ? 2 : 1 }), pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
    pg.on('pageerror', e => bad.push(nm + ' JS: ' + e.message)); pg.on('dialog', d => d.accept());
    await pg.route('**/js/app.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(APP, 'utf8').replace('const E = window.Engine;', 'const E = window.Engine; window.__ev = s => eval(s);') })); await pg.route('**/fonts.g*/**', r => r.abort());
    await pg.goto('file://' + path.resolve(__dirname, '../www/index.html')); await pg.waitForTimeout(1000);
    const ev = s => pg.evaluate(x => __ev(x), s), wait = t => pg.waitForTimeout(t), click = async q => { await pg.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('yoxdur: ' + s); e.click(); }, q); await wait(500); };
    const setv = async (q, v) => { await pg.evaluate(([s, x]) => { const e = document.querySelector(s); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [q, v]); await wait(500); };
    const mk = async (k, old) => { await ev(`(() => { closeSheets(); const c = E.newCabinet('${k}', S); if (${!!old}) { delete c.gen.dc; c.panels = E.genPanels(c.gen); c.genBase = E.genStamp(c.gen); } const p = E.normProject({ id: 'm1', cabinets: [c] }, S); projects.clear(); projects.set('m1', p); ui.cur = 'm1'; ui.all = false; ui.cab = 0; ui.edC = {}; renderAll(); setTab('olcu'); })()`); await wait(600); };
    const cnt = r => ev(`E.build(C(), S).parts.filter(p => ${r}.test(p.name)).length`), D = '/^(Üst qapı|Tumba qapısı) /', P = '/^(Üst dolabın arakəsməsi|Tumba arakəsməsi)/';
    const is = async (d, p, m) => { const a = await cnt(D), b = await cnt(P); ok(a === d && b === p, nm + ' ' + m + ': ' + a + ' qapı, ' + b + ' arakəsmə (' + d + ', ' + p + ' olmalı)'); };
    await mk('deskLamHut'); await setv('[data-k="c.gen.dn"]', 4); await is(4, 1, '4 qapı avto');
    if (OUT) { await pg.locator('.dcbox').first().screenshot({ path: OUT + '/bolme-' + nm + '.png' }); await ev(`setTab('3d')`); await wait(1800); await pg.screenshot({ path: OUT + '/bolme3d-' + nm + '.png' }); await ev(`setTab('olcu')`); await wait(300); }
    await click('.dcbox [data-v="each"]'); await is(4, 3, 'hər qapıya'); ok(await pg.locator('.dcbox [data-v="each"][aria-pressed="true"]').count() === 1, nm + ' seçim görünmür');
    await click('.dcbox [data-v="3"]'); await is(4, 2, '3 bölmə'); await click('.dcbox [data-v="2"]'); await is(4, 1, '2 bölmə'); ok(await pg.locator('.dcbox [data-v="1"]').count() === 0, nm + ' 1 bölmə təklif olunur (petlə yoxdur)');
    await click('[data-set="c.gen.uop"][data-v="up"]'); await click('.dcbox [data-v="1"]'); await is(4, 0, 'yuxarı açılan, 1 bölmə');
    // qapılar silinib: geri qaytarma və sayla yenidən əlavə
    await mk('deskLamHut'); const del = () => ev(`(() => { const c = C(), r = E.partsDelete(c, S, c.panels.filter(p => /^Üst qapı /.test(p.name)).map(p => 'fp:' + p.id)); P().cabinets[0] = E.normCabinet(r.cab, S); P().cabinets[0].gen.edited = true; renderAll(); })()`);
    await del(); await wait(400); await is(0, 1, 'silindi'); await click('[data-act=dcBack]'); await is(3, 1, 'qaytarıldı'); ok(await pg.locator('[data-act=dcBack]').count() === 0, nm + ' düymə qalır');
    await del(); await wait(400); await setv('[data-k="c.gen.dn"]', 4); await is(4, 1, 'silinib 4 qapı yazıldı');
    // köhnə layihə: özü dəyişmir, qapı sayı yazılanda yeni qayda
    await mk('deskLamHut', true); await is(3, 2, 'köhnə'); await setv('[data-k="c.gen.dn"]', 4); await is(4, 1, 'köhnədə 4 qapı');
    await mk('tvWall'); await is(4, 3, 'TV avto (bölmə 1300 olardı)'); await click('.dcbox [data-v="2"]'); await is(4, 1, 'TV 2 bölmə');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, nm + ' üfüqi sürüşmə'); await ctx.close();
  }));
  await br.close(); console.log(bad.length ? bad.length + ' XƏTA\n' + bad.join('\n') : '✓ qapı və bölmə sayı (brauzer) OK'); process.exit(bad.length ? 1 : 0);
})();
