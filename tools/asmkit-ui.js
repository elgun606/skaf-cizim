// «Bütün şkaflar» → Yığılma: mətbəxdə üst modul / antresol / qalanlar ayrı; antresolun altı 2 planka; qurucuda eyni seçim
const { chromium } = require('playwright'), path = require('path'), OUT = process.env.OUT;
const bad = [], errs = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■ yığılma (mətbəx):', m); } };
const st = () => { const o = {}; __skaf.P().cabinets.filter(c => !Engine.isCornerKind(c.kind)).forEach(c => { const k = Engine.kitchenOf(c); (o[k] = o[k] || []).push(c.top + '/' + c.bottom); }); Object.keys(o).forEach(k => { o[k] = [...new Set(o[k])].join(); }); return o; };
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  await Promise.all([[1300, 950, false], [400, 860, true]].map(async ([vw, vh, touch]) => {
    const tag = '[' + vw + 'px] ', pg = await (await br.newContext({ viewport: { width: vw, height: vh }, hasTouch: touch })).newPage(), W = ms => pg.waitForTimeout(ms);
    pg.on('pageerror', e => errs.push(String(e))); pg.on('dialog', d => d.accept()); await pg.route('**/fonts.g*/**', r => r.abort());
    await pg.goto('file://' + path.join(__dirname, '../www/index.html')); await W(1500); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await W(1500);
    await pg.evaluate(() => { const p = __skaf.P(); p.plan = Engine.kitchenRoom(3600, 3000, 2700); p.cabinets = []; __skaf.renderAll(); openKit(); __skaf.ui().kit.o.shape = 'L'; __skaf.ui().kit.o.ant = { on: true, H: 350 }; __skaf.ui().kitOpen = { size: 1 }; renderKit(); }); await W(500);
    const K = '#kitBody [data-kit="o.ant.bot"]'; ok(await pg.locator(K).count() === 3 && await pg.locator(K + '[data-v=between][aria-pressed=true]').count() === 1, tag + 'qurucuda antresol altı seçimi / standart səhvdir');
    if (OUT) { await pg.locator(K).first().scrollIntoViewIfNeeded(); await pg.screenshot({ path: OUT + '/ak' + vw + '-k.png' }); }
    await pg.locator('#kitBody [data-kact=apply]').first().click(); await W(2500);
    await pg.click('[data-tab=olcu]'); await W(300); await pg.evaluate(() => allOn()); await W(500);
    const txt = await pg.locator('.allbox').first().innerText(); ['Üst modul üst panel', 'Üst modul alt panel', 'Antresol üst panel', 'Antresol alt panel'].forEach(t => ok(txt.includes(t), tag + 'yazı yoxdur: ' + t));
    const s0 = await pg.evaluate(st), set = async (k, v) => { const b = pg.locator('.allbox [data-all="' + k + '"][data-v=' + v + ']'); await b.click(); await W(700); ok(await pg.locator('.allbox [data-all="' + k + '"][data-v=' + v + '][aria-pressed=true]').count() === 1, tag + k + '=' + v + ' yanmadı'); return pg.evaluate(st); };
    let s = await set('asmTop.up', 'over'); ok(s.wall === 'over/between' && s.ant === s0.ant && s.base === s0.base, tag + 'üst modul: ' + JSON.stringify(s));
    s = await set('asmBot.up', 'under'); ok(s.wall === 'over/under' && s.ant === s0.ant, tag + 'üst modul altı: ' + JSON.stringify(s));
    s = await set('asmTop.ant', 'over'); ok(/^over\/between$/.test(s.ant), tag + 'antresol üstü: ' + JSON.stringify(s));
    await pg.locator('.allbox [data-all="asmBot.ant"][data-v=rails]').click(); await W(400); if (OUT) { await pg.locator('.allbox [data-all="asmTop.up"]').first().scrollIntoViewIfNeeded(); await pg.screenshot({ path: OUT + '/ak' + vw + '-t.png' }); } await W(400);
    s = await pg.evaluate(st); ok(/over\/rails/.test(s.ant), tag + 'antresol altı planka: ' + JSON.stringify(s)); console.log(tag, JSON.stringify(s), await pg.evaluate(() => document.querySelector('#toast,.toast') && document.querySelector('#toast,.toast').textContent));
    ok(await pg.evaluate(() => Engine.cutList(__skaf.P(), __skaf.S(), false).groups.flatMap(g => g.rows).filter(r => /^Alt planka/.test(r.name)).reduce((a, r) => a + r.qty, 0)) >= 4, tag + 'kəsimdə alt planka yoxdur');
    await pg.locator('.allbox [data-all="ant.H"][data-v="300"]').click(); await W(700); s = await pg.evaluate(st); ok(/over\/rails/.test(s.ant), tag + 'hündürlük dəyişəndə seçim itdi: ' + JSON.stringify(s));
    await pg.evaluate(() => { const p = __skaf.P(), i = p.cabinets.findIndex(c => c.bottom === 'rails'); __skaf.ui().cab = i; __skaf.ui().all = false; __skaf.ui().scope = 'one'; __skaf.renderAll(); setTab('3d'); }); await W(1500); if (OUT) await pg.screenshot({ path: OUT + '/ak' + vw + '-m.png' });
  }));
  await br.close(); ok(!errs.length, 'JS səhvləri: ' + errs.slice(0, 3)); console.log(bad.length ? '✗ ' + bad.length + ' problem' : '✓ yığılma, mətbəx (brauzer) OK'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
