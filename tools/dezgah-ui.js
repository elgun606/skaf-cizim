// Dəzgah dərinliyi ekranda: qurucuda seçimlər, kəsik şəkli, qurulmuş mətbəxdə dəyişmək, modulda boşluq, plan, 3D (yalnız lokal)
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
    // köhnə mətbəx: qurucu açılmadan dəyişmir
    await ev(`(() => { const p0 = E.normProject({ cabinets: [], plan: E.kitchenRoom(3900, 3000, 2700) }, S), r = E.kitchenApply(p0, S, { shape: 'L', walls: [0, 1], penal: { n: 1, W: 450 } }); const p = E.normProject(Object.assign({}, r.project, { id: 'k1' }), S); projects.clear(); projects.set('k1', p); ui.cur = 'k1'; ui.cab = 0; ui.all = true; ui.kit = undefined; renderAll(); setTab('olcu'); })()`); await wait(400);
    ok(await ev(`P().cabinets.every(c => c.bgap === undefined)`), nm + ' köhnə mətbəx dəyişib');
    // qurulmuş köhnə mətbəx öz ayarında açılır; ona toxunandan sonra da yeni mətbəx: standart 600 / 520 / 60
    ok(await ev(`kitState().o.wtDep`) === 0, nm + ' köhnə öz ayarı');
    ok(await ev(`(() => { kitRemember(P().kit); const c = P().cabinets; P().cabinets = []; try { const o = kitState().o; return [o.wtDep, o.baseD, E.kitDepth(o, S).gap].join(); } finally { P().cabinets = c; } })()`) === '600,520,60', nm + ' standart ' + await ev(`JSON.stringify([kitState().o.wtDep, kitState().o.baseD])`));
    // qurulmuş mətbəxdə canlı
    await pg.evaluate(() => { const d = document.querySelector('#klBox'); d.open = true; }); await wait(500); await pg.evaluate(() => { const d = document.querySelector('#kitLive [data-ks="size"]'); d.open = true; }); await wait(200);
    ok(await pg.locator('#kitLive #kitDep').count() === 1, nm + ' bölmə yoxdur');
    const st = `JSON.stringify([P().kit.wtDep, P().kit.baseD, [...new Set(P().cabinets.filter(c => c.kis && E.kitchenOf(c) === 'base').map(c => c.D + '+' + c.bgap))], [...new Set(E.worktopPlan(P(), S).runs.map(r => r.D))], [...new Set(P().cabinets.filter(c => ['penal', 'fridge'].includes(c.krole)).map(c => c.D))]])`;
    const L = '#kitLive #kitDep ';
    await click(L + '[data-kit="o.wtDep"][data-v="600"]'); await wait(500); ok(await ev(st) === '[600,520,["520+60"],[600],[600]]', nm + ' 600: ' + await ev(st)); await shot('ayar', '#kitLive #kitDep');
    await click(L + '[data-kit="o.wtDep"][data-v="650"]'); await wait(500); ok(await ev(st) === '[650,520,["520+110"],[650],[650]]', nm + ' 650: ' + await ev(st));
    await setv(L + 'input[data-kit="o.depGap"]', 80); await wait(500); ok(await ev(st) === '[650,550,["550+80"],[650],[650]]', nm + ' boşluq 80: ' + await ev(st));
    await click(L + '[data-kit="o.tallF"][data-v="front"]'); await wait(500); ok(await ev(st) === '[650,550,["550+80"],[650],[630]]', nm + ' ön xətt: ' + await ev(st));
    await click(L + '[data-kit="o.tallF"][data-v="wt"]'); await wait(300); await click(L + '[data-kit="o.wtDep"][data-v="600"]'); await wait(300); await click(L + '[data-kit="o.baseD"][data-v="520"]'); await wait(500); ok(await ev(st) === '[600,520,["520+60"],[600],[600]]', nm + ' geri 600: ' + await ev(st));
    ok(!(await pg.$$eval('#kitLive #kitDep, #kitLive #kitDep .seg', E2 => E2.filter(e => e.scrollWidth > e.clientWidth + 3).length)), nm + ' enə sığmır');
    // yadda qalır
    ok(await ev(`S.kitStd.wtDep + '|' + S.kitStd.baseD`) === '600|520', nm + ' yadda qalmır');
    // plan
    await ev(`(ui.scope = 'all', setTab('3d'), ui.topPlan = true, drawTopPlan())`); await wait(700); ok(await pg.locator('.tppipe').count() > 1, nm + ' planda boşluq görünmür'); await wait(3000); await shot('plan', '#topPlan'); await ev(`(ui.topPlan = false, drawTopPlan())`);
    // 3D
    await ev(`(ui.scope = 'all', mark3D(), setTab('3d'))`); await wait(3000); await shot('3d');
    if (OUT) { await ev(`(() => { P().klSide = 0; const n = P().cabinets.findIndex(c => c.krole === 'sink'); })()`); }
    // bir modul
    await ev(`(ui.all = false, ui.cab = P().cabinets.findIndex(c => c.krole === 'sink'), setTab('olcu'), renderAll())`); await wait(400);
    await setv('#in-c-bgap', 90); await wait(300); ok(await ev(`C().D + '|' + C().bgap + '|' + E.build(C(), S).worktop.D`) === '490|90|600', nm + ' modul boşluğu ' + await ev(`C().D + '|' + C().bgap`)); ok(await pg.inputValue('#in-c-D') === '490', nm + ' dərinlik xanası yenilənmir');
    await setv('#in-c-D', 520); await wait(300); ok(await ev(`C().D + '|' + C().bgap`) === '520|60', nm + ' modul dərinliyi ' + await ev(`C().D + '|' + C().bgap`)); await pg.evaluate(() => document.querySelector('#dimsBox').scrollIntoView()); await shot('modul');
    await click('[data-act="kstd"][data-f="D"][data-v="500"]'); await wait(300); ok(await ev(`C().D + '|' + C().bgap + '|' + E.build(C(), S).worktop.D`) === '500|80|600', nm + ' çip 500 ' + await ev(`C().D + '|' + C().bgap`)); ok(/səth 600 mm/.test(await pg.textContent('.kstd')), nm + ' səth yazısı'); await click('[data-act="kstd"][data-f="D"][data-v="520"]'); await wait(200);
    // söndürmək
    await ev(`(ui.all = true, renderAll())`); await wait(500); await click(L + '[data-kit="o.wtDep"][data-v="0"]'); await wait(500); ok(await ev(`P().cabinets.every(c => c.bgap === undefined) && P().kit.baseD === 550`), nm + ' sönmür ' + await ev(st));
    await ctx.close();
  }));
  await br.close(); console.log('dəzgah ekran: ' + (bad.length ? bad.length + ' problem\n' + [...new Set(bad)].join('\n') : 'problem yoxdur')); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
