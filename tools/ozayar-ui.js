// Qurulmuş mətbəx öz ayarları ilə, yeni mətbəx son işlənənlə açılır (yalnız lokal)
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
    const mk = (id, o) => ev(`(() => { const p0 = E.normProject({ cabinets: [], plan: E.kitchenRoom(4600, 3300, 2700) }, S), r = E.kitchenApply(p0, S, ${JSON.stringify(o)}); projects.set('${id}', E.normProject(Object.assign({}, r.project, { id: '${id}', name: '${id}' }), S)); return r.ok; })()`);
    const go = id => ev(`(() => { closeSheets(); ui.cur = '${id}'; ui.cab = 0; ui.all = true; renderAll(); setTab('olcu'); openKit(); return 1; })()`).then(() => wait(400));
    const st = () => ev(`(() => { const o = kitState().o; return [o.wt, o.fridge.type, o.penal.n, o.ant.on, o.upper.H, o.runs.join('+')].join(); })()`), src = () => pg.locator('#shKit [data-ksrc]').innerText(), K = '#shKit ';
    await ev(`(() => { projects.clear(); return 1; })()`);
    ok(await mk('a', { shape: 'line', walls: [0], wt: 850, fridge: { type: 'free' }, penal: { n: 1 }, ant: { on: true, H: 300 }, upper: { on: true, H: 750 }, runs: [4400] }), 'a'); ok(await mk('b', { shape: 'L', walls: [0, 1], wt: 920, fridge: { type: 'none' }, penal: { n: 0 }, ant: { on: false }, upper: { on: true, H: 900 } }), 'b');
    await ev(`(() => { const p = E.normProject({ id: 'y', name: 'y', cabinets: [], plan: E.kitchenRoom(4000, 3000, 2700) }, S); delete p.kit; projects.set('y', p); return 1; })()`);
    const A = '850,free,1,true,750,4400', B = '920,none,0,false,900,';
    await go('a'); ok(await st() === A, nm + ' a ' + await st()); ok(/öz ayarları/.test(await src()), nm + ' yazı a'); await go('b'); ok(await st() === B, nm + ' b ' + await st()); await go('a'); ok(await st() === A, nm + ' a təkrar ' + await st());
    // sadəcə baxmaq «son işlənən»i dəyişmir; dəyişmək dəyişir (standart ölçü köhnə qalmır)
    await setv(K + '[data-kit="o.wt"]', '880'); await wait(300); ok((await st()).startsWith('880'), nm + ' qaralama ' + await st()); await ev(`closeSheets()`); await ev(`openKit()`); ok((await st()).startsWith('880'), nm + ' qaralama itdi'); ok(await ev('P().kit.wt') === 850, nm + ' qurulmadan dəyişdi');
    await go('b'); ok(await st() === B, nm + ' b-yə keçdi ' + await st());
    await pg.evaluate(() => { window.confirm = () => true; });
    await ev(`kitApply()`); await wait(700); ok(await ev('P().kit.wt') === 920, nm + ' b qurulmadı');   // b yenidən quruldu, ayar dəyişmədi
    await go('a'); await setv(K + '[data-kit="o.wt"]', '870'); await wait(200); await ev(`kitApply()`); await wait(700); ok(await ev('P().kit.wt') === 870 && await ev('P().kit.fridge.type') === 'free', nm + ' a quruldu ' + await ev('P().kit.wt'));
    await go('y'); ok(/ən son işlənən/.test(await src()), nm + ' yazı y'); ok(await st() === '870,free,1,true,750,', nm + ' yeni a kimi deyil ' + await st()); await shot('yeni');
    await go('b'); ok(await st() === B, nm + ' b qorunmur ' + await st()); await shot('oz');
    // qurulmuş mətbəxdə (canlı) düzəliş də «son işlənən» sayılır
    await ev(`(() => { closeSheets(); ui.kl = true; ui.all = true; renderAll(); renderOlcu(); return 1; })()`); await wait(500); await ev(`kitSet('o.upper.H', '700')`); await wait(900); ok(await ev('P().kit.upper.H') === 700, nm + ' canlı ' + await ev('P().kit.upper.H')); await go('y'); ok(await st() === '920,none,0,false,700,', nm + ' yeni b kimi deyil ' + await st());
    // yeni mətbəx qurulandan sonra öz ayarında qalır
    await ev(`kitApply()`); await wait(700); await go('a'); ok(await st() === A.replace('850', '870'), nm + ' a son ' + await st()); await go('y'); ok(/öz ayarları/.test(await src()) && (await st()).startsWith('920,none'), nm + ' y öz');
    await ctx.close();
  }));
  await br.close(); console.log(bad.length ? bad.length + ' XƏTA\n' + bad.join('\n') : 'Mətbəxin öz ayarları UI: hamısı düzgün'); process.exit(bad.length ? 1 : 0);
})();
