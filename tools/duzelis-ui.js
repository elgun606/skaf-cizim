// Redaktə paneli: işarələr, şəkilli seçimlər, sürətli keçid, − / + xanaları — brauzerdə (kompüter və telefon)
const { chromium } = require('playwright'), path = require('path'), OUT = process.env.OUT; const bad = [], errs = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■', m); } };
(async () => { const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  await Promise.all([[1300, 950, false], [390, 844, true]].map(async ([vw, vh, touch]) => {
    const tag = '[' + vw + '] ', pg = await (await br.newContext({ viewport: { width: vw, height: vh }, hasTouch: touch, colorScheme: touch ? 'light' : 'dark', deviceScaleFactor: OUT ? 2 : 1 })).newPage(), W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a), shot = async n => { if (OUT) await pg.screenshot({ path: OUT + '/dz' + vw + '-' + n + '.png' }); };
    pg.on('pageerror', e => errs.push(tag + e)); await pg.route('**/fonts.g*/**', r => r.abort()); await pg.goto('file://' + path.join(__dirname, '../www/index.html')); await W(1200);
    await ev(() => { const p = __skaf.P(), S = __skaf.S(); p.plan = Engine.kitchenRoom(5200, 3300, 2700); p.cabinets = []; const r = Engine.kitchenApply(p, S, Engine.normKitchen({ shape: 'line', walls: [0], replace: true, ant: { on: true, H: 0 }, fridge: { type: 'free', box: 'side', W: 600, H: 1850, D: 650 }, oven: { place: 'tall' }, mw: { place: 'tall' } })); p.cabinets = r.project.cabinets; p.kit = r.project.kit; __skaf.ui().all = false; __skaf.renderAll(); });
    await pg.click('[data-tab=olcu]');
    const sel = role => ev(r => { const p = __skaf.P(), i = p.cabinets.findIndex(c => Engine.kitRoleOf(c) === r); __skaf.ui().cab = i; __skaf.ui().all = false; __skaf.renderAll(); return i; }, role);
    const n = await ev(() => __skaf.P().cabinets.length), noIc = new Set();
    for (let i = 0; i < n; i++) { await ev(i => { __skaf.ui().cab = i; __skaf.renderAll(); }, i); await W(60);
      const q = await ev(() => ({ no: [...document.querySelectorAll('#cabArea .edw .fld>span:first-child,#cabArea .edw summary')].filter(e => !e.closest('.hlp') && !e.querySelector('svg:not(.chev)')).map(e => e.textContent.slice(0, 40)), nav: document.querySelectorAll('.ednav button').length, dbl: [...document.querySelectorAll('#cabArea *')].filter(e => e.querySelectorAll(':scope>.eic').length > 1 || e.querySelectorAll(':scope>.eop').length > 1).length, cut: [...document.querySelectorAll('.edw .seg.pic button,.edw .step input')].filter(e => e.offsetWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent || e.value), ow: document.documentElement.scrollWidth - innerWidth }));
      q.no.forEach(t => noIc.add(t)); ok(q.nav >= 5, tag + i + ' keçid ' + q.nav); ok(!q.dbl, tag + i + ' iki işarə'); ok(!q.cut.length, tag + i + ' kəsilən: ' + q.cut); ok(q.ow <= 1, tag + 'üfüqi sürüşmə ' + q.ow); }
    if (noIc.size) console.log(tag + 'işarəsiz: ' + [...noIc].join(' | '));
    ok(!noIc.size, tag + 'işarəsiz başlıq');
    await sel('fridge'); await W(300); await shot('soyuducu');
    { const H = () => ev(() => document.querySelector('#cabChips').offsetHeight), h0 = await H(); ok(await pg.locator('#cabChips .chipw').count() === n, tag + 'hərflər'); ok(h0 < vh * .36, tag + 'siyahı hündür: ' + h0); await pg.click('[data-act=chipFull]'); ok(await H() > h0, tag + 'adlar açılmadı'); await pg.click('[data-act=chipFull]'); ok(await H() === h0, tag + 'yığılmadı');
      await pg.locator('#cabChips .chip[data-i="3"]').click(); await W(300); ok(await ev(() => __skaf.ui().cab) === 3, tag + 'hərflə seçim'); await sel('fridge'); await W(200); }
    // + üç dəfə tez-tez: rəqəm dərhal, modul bir dəfə qurulur
    const F = () => ev(() => { const p = __skaf.P(), c = p.cabinets.find(c => Engine.kitRoleOf(c) === 'fridge'), f = Engine.kitModOpts(p, c).fridge; return [f.gL, f.gR, f.gT, f.W, c.W]; }), a = await F(), plus = l => pg.locator(`#kmodBox button[aria-label="${l} artır"]`);
    for (let k = 0; k < 3; k++) await plus('Soldan').click(); ok(+await pg.locator('#kmodBox input[data-kmod="fridge.gL"]').inputValue() === a[0] + 15, tag + 'rəqəm dərhal dəyişmədi'); await W(1300); let b = await F(); ok(b[0] === a[0] + 15 && b[4] === a[4] + 15, tag + 'soldan +15: ' + a + ' → ' + b);
    // iki fərqli xana dalbadal — heç biri itmir
    await plus('Sağdan').click(); await plus('Üstdən').click(); await W(1500); b = await F(); ok(b[1] === a[1] + 5 && b[2] === a[2] + 5, tag + 'dalbadal iki xana: ' + b);
    // artırıb dərhal başqa modula keçəndə də doğru modula yazılır
    await plus('Soldan').click(); await sel('sink'); await W(900); b = await F(); ok(b[0] === a[0] + 20, tag + 'modul dəyişəndə itdi: ' + b); ok(await ev(() => Engine.kitRoleOf(__skaf.P().cabinets[__skaf.ui().cab])) === 'sink', tag + 'seçim qaçdı');
    await sel('fridge'); await pg.fill('#kmodBox input[data-kmod="fridge.gL"]', '42'); await pg.locator('#kmodBox input[data-kmod="fridge.gL"]').press('Enter'); await W(700); ok((await F())[0] === 42, tag + 'əl ilə yazmaq');
    ok(/42/.test(await pg.locator('.frpic').textContent()), tag + 'şəkildə boşluq');
    // keçid: bölmə görünür və açılır
    for (const s of ['.gpbox', '#kqBox', 'p:cons', '#dimsBox']) { await pg.locator(`.ednav [data-edgo="${s}"]`).evaluate(e => e.click()); await W(250); const y = await ev(s => { const e = document.querySelector(s === 'p:cons' ? '#cabArea .pane[data-pane=cons]' : '#cabArea ' + s), m = document.querySelector('#main').getBoundingClientRect(), r = e.getBoundingClientRect(); return [Math.round(r.top - m.top), m.height, e.tagName !== 'DETAILS' || e.open]; }, s); ok(y[0] > 30 && y[0] < y[1] * .6 && y[2], tag + 'keçid ' + s + ' ' + y); if (s === '#kqBox') await shot('qapi'); }
    // bağlanan bölmə başqa modula keçəndə də bağlı qalır
    await pg.locator('#kqBox>summary').click(); await W(200); await sel('sink'); await W(200); ok(!await ev(() => document.querySelector('#kqBox').open), tag + 'bağlı qalmadı'); await pg.locator('#kqBox>summary').click(); await W(200);
    // şəkilli seçim işləyir
    await sel('fridge'); await pg.locator('#kmodBox [data-kmod="fridge.box"][data-v=top] svg').click(); await W(900); ok(await pg.locator('#kmodBox [data-kmod="fridge.box"][data-v=top][aria-pressed=true] svg.eop').count() === 1, tag + 'şəkilli seçim');
    // adi şkaf və hamısı
    await ev(() => { __skaf.ui().all = true; __skaf.renderAll(); }); await W(500); ok(await pg.locator('#cabArea .eic').count() > 15, tag + 'hamısı: işarə yoxdur'); await shot('hamisi');
    await ev(() => { const p = __skaf.P(), S = __skaf.S(); p.kit = null; p.plan = null; p.cabinets = [Engine.normCabinet({ W: 1600, H: 2400, D: 600 }, S)]; __skaf.ui().all = false; __skaf.ui().cab = 0; __skaf.ui().pane = 'cons'; __skaf.renderAll(); }); await W(500); ok(await pg.locator('#cabArea .panes .eic').count() === 5 && await pg.locator('#consForm .eic').count() > 5, tag + 'adi şkaf işarələri'); ok(await ev(() => document.documentElement.scrollWidth - innerWidth) <= 1, tag + 'adi şkaf: üfüqi sürüşmə'); await pg.locator('#consForm').evaluate(e => e.scrollIntoView()); await shot('adi');
  })); await br.close(); ok(!errs.length, 'JS: ' + errs.slice(0, 3)); console.log(bad.length ? '✗ ' + bad.length + ' problem' : '✓ redaktə paneli (brauzer) OK'); process.exit(bad.length ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
