// Siyirmə silinəndə sual: boşalan yer nə olsun (yalnız lokal, brauzer)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), APP = path.resolve(__dirname, '../www/js/app.js');
const OUT = process.env.OUT || '', bad = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■', m); } };
const MAN = "{ mode: 'manual', items: [{ type: 'shelf', from: 'bottom', at: 1750 }, { type: 'rod', from: 'bottom', at: 1690 }, { type: 'shelf', from: 'bottom', at: 400 }, { type: 'drawer', from: 'bottom', at: 0, count: 2, h: 200 }] }";
const AUTO = '{ shelves: 1, drawers: 2, rod: true, gap: 350 }';
(async () => {
  const br = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  await Promise.all([['desk', { width: 1366, height: 900 }], ['tel', { width: 390, height: 844 }]].map(async ([nm, vp]) => {
    const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: OUT ? 2 : 1 }), pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
    pg.on('pageerror', e => bad.push(nm + ' JS: ' + e.message)); pg.on('dialog', d => d.accept());
    await pg.route('**/js/app.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(APP, 'utf8').replace('const E = window.Engine;', 'const E = window.Engine; window.__ev = s => eval(s);') }));
    await pg.route('**/fonts.g*/**', r => r.abort());
    await pg.goto('file://' + path.resolve(__dirname, '../www/index.html')); await pg.waitForTimeout(1000);
    const ev = s => pg.evaluate(x => __ev(x), s), wait = t => pg.waitForTimeout(t);
    const click = async q => { await pg.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('yoxdur: ' + s); e.click(); }, q); await wait(500); };
    const pic = async n => { if (OUT) await pg.screenshot({ path: OUT + '/sil-' + n + '-' + nm + '.png' }); };
    const mk = async def => {
      await ev(`(() => { closeSheets(); const c = E.newCabinet('hinged', S); Object.assign(c, { W: 1500, H: 2200, antresol: 0 });
        c.sections = [Object.assign({ id: 'sA', doors: 1, w: 450 }, ${def || MAN}), { id: 'sB', doors: 2, shelves: 0, rod: true }];
        const p = E.normProject({ id: 'm1', cabinets: [c] }, S); projects.clear(); projects.set('m1', p);
        ui.cur = 'm1'; ui.all = false; ui.cab = 0; ui.sec = 0; ui.edC = {}; renderAll(); setTab('olcu'); })()`);
      await wait(500);
    };
    const st = () => ev(`(() => { const b = E.build(C(), S), q = b.secs[0]; return { d: q.drawers.length, h: q.drawers.map(x => Math.round(x.hd)), sh: q.shelves.map(y => Math.round(y - b.innerBot)), m: C().sections[0].mode }; })()`);
    const J = () => ev('JSON.stringify(C())');
    const view3 = async n => { if (!OUT) return; await ev(`closeSheets(); setTab('3d')`); await wait(800); await pg.getByText('Açıq', { exact: true }).first().click().catch(() => 0); await wait(1800); await pic(n); await ev(`setTab('olcu')`); await wait(300); };
    const ask = async () => { await ev(`openPart('dr:sA:1')`); await wait(300); await click('#partBody [data-act=partDel]'); const L = await pg.locator('#dlgIn .btn').allInnerTexts(); ok(L.length >= 4 && /standart/.test(L[0]), nm + ' sual: ' + L); return L; };
    const del = async (v, n) => { const L = await ask(); if (n) await pic(n); await click(`#dlgIn [data-i="${L.findIndex(x => v.test(x))}"]`); };
    await mk(); const j0 = await J(); await del(/Ləğv/); ok(await J() === j0, nm + ' ləğv dəyişdi');
    await del(/aşağı düşsün/, 'sual'); let q = await st(); ok(q.d === 1 && q.sh[0] === 200 && q.sh[1] === 1750, nm + ' düşür ' + JSON.stringify(q)); await view3('duz');
    await click('[data-act=undo]'); ok((await st()).d === 2, nm + ' geri');
    await mk(); await del(/hündürləşsin/); q = await st(); ok(q.d === 1 && q.h[0] === 400, nm + ' hündür ' + JSON.stringify(q));
    await mk(); await del(/Açıq göz/); q = await st(); ok(q.sh.join() === '200,400,1750', nm + ' göz ' + JSON.stringify(q));
    // boş qalan yer sonradan siyirmənin panelindən bağlanır
    await mk(); await del(/Boş qalsın/); q = await st(); ok(q.sh[0] === 400 && q.d === 1, nm + ' boş'); await view3('bos');
    await ev(`openPart('dr:sA:0')`); await wait(300); ok(/200 mm açıq yer/.test(await pg.locator('.drgap').innerText()), nm + ' boşluq yazısı'); await pic('bagla');
    await click('.drgap [data-v=down]'); q = await st(); ok(q.sh[0] === 200, nm + ' bağlandı ' + JSON.stringify(q));
    await mk(AUTO); await del(/aşağı düşsün/); q = await st(); ok(q.d === 1 && q.m !== 'manual', nm + ' avto ' + JSON.stringify(q));
    // siyahıdan silinəndə də soruşur
    await mk(); await ev(`act('delItem', { dataset: { i: '3' } })`); await wait(400); ok(await pg.locator('#dlgIn .btn').count() >= 3, nm + ' siyahı sualı');
    await click('#dlgIn [data-i="0"]'); q = await st(); ok(q.d === 0 && q.sh.join() === '1750', nm + ' siyahı ' + JSON.stringify(q));
    ok(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, nm + ' üfüqi sürüşmə'); await ctx.close();
  }));
  await br.close(); console.log(bad.length ? bad.length + ' XƏTA\n' + bad.join('\n') : '✓ siyirmə silmə (brauzer) OK'); process.exit(bad.length ? 1 : 0);
})();
