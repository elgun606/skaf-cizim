// Tacla yazı masası: şablon, tac seçimləri (sol / sağ), üst dolab, 3D (yalnız lokal)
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
    const keys = () => ev(`E.build(C(), S).parts.filter(p => /^trim/.test(p.key || '')).map(p => p.key).sort().join()`), n = f => ev(`E.build(C(), S).parts.filter(p => ${f}).length`);
    const see = async (t, q) => { if (!OUT) return; await ev(`setTab('3d')`); await wait(1500); await shot(t); await ev(`setTab('olcu')`); await wait(300); };
    await mk('deskLamHut'); await wait(700); ok(await keys() === 'trim:bk,trim:mold:0,trim:mold:1,trim:mold:2', nm + ' tac hissələri ' + await keys()); await see('3d'); await shot('olcu');
    const T = '#tacCab '; ok(await pg.locator(T).count() === 1, nm + ' tac paneli'); await shot('tac', T);
    await click(T + '[data-k="tac.sl"]'); await wait(400); ok(await keys() === 'trim:bk,trim:mold:0,trim:mold:1' && await ev('C().trim.tac.sl') === false && await ev('C().trim.tac.sr') === true, nm + ' sol yan söndürülmür'); await click(T + '[data-k="tac.sr"]'); await wait(300); ok(await keys() === 'trim:bk,trim:mold:0', nm + ' sağ yan'); await click(T + '[data-k="tac.sl"]'); await click(T + '[data-k="tac.sr"]'); await wait(300);
    for (const [k, v, f] of [['type', 'flat', 'trim:top:l'], ['type', 'karniz', 'trim:cap'], ['type', 'mold', 'trim:mold:2'], ['prof', 'dentil', 'trim:mold:2'], ['pos', 'fwd', 'trim:mold:2'], ['pos', 'back', 'trim:mold:2'], ['pos', 'door', 'trim:mold:2']]) { await click(T + `[data-k="tac.${k}"][data-v="${v}"]`); await wait(300); ok((await keys()).includes(f), nm + ' tac ' + k + '=' + v + ': ' + await keys()); }
    await see('dentil'); await click(T + '[data-k="tac.off"]'); await wait(300); ok(await keys() === '', nm + ' tac götürülmədi'); await click('[data-k="tac.on"]'); await wait(300); ok(await pg.locator(T).count() === 1 && (await keys()).includes('trim:top'), nm + ' tac qoy');
    // masanın seçimləri
    await click('[data-set="c.gen.side"][data-v="L"]'); await wait(400); ok(await n(`p.name === 'Tumba altı' && p.box.x < 100`) === 1, nm + ' tumba solda'); await click('[data-set="c.gen.apr"][data-v="drw"]'); await wait(400); ok(await n(`p.fhw === 'drawer'`) === 4, nm + ' ön siyirmə'); await click('[data-set="c.gen.uop"][data-v="up"]'); await wait(300); ok(await n('p.lift') === 3, nm + ' yuxarı açılış'); await click('[data-set="c.gen.led"][data-v="0"]'); await wait(300); ok(await ev('!(E.build(C(), S).hw.acc || {}).led'), nm + ' LED');
    await setv('[data-k="c.gen.dn"]', 4); await wait(400); ok(await n(`p.fhw === 'door'`) === 4, nm + ' 4 qapı ' + await n(`p.fhw === 'door'`)); await see('sol');
    await ev(`openPart('trim:top')`); await wait(300); ok(await pg.locator('#partBody').innerText().then(x => x.length > 5), nm + ' tac hissəsi açılmır'); await ev('closeSheets()');
    // başqa masadan bu növə keçid; alçaq masada tac təklif olunmur; başqa şablonlarda var
    await mk('deskLam'); await wait(400); ok(await pg.locator('[data-k="tac.on"]').count() === 0, nm + ' alçaq masada tac'); await click('[data-act=genV][data-v=lamHut]'); await wait(700); ok((await keys()).includes('trim:mold:2'), nm + ' növ dəyişəndə tac ' + await keys());
    for (const k of ['deskLamTop', 'bookWall', 'hallClassic', 'truTower'].filter(Boolean)) { if (!await ev(`!!E.PRESETS['${k}']`)) continue; await mk(k); await wait(400); if (!await ev('E.build(C(), S).tacOk')) continue; await click('[data-k="tac.on"]'); await wait(300); await click(T + '[data-k="tac.type"][data-v="mold"]'); await wait(300); ok((await keys()).includes('trim:mold:0'), nm + ' ' + k + ' tac'); await see('b-' + k); }
    ok(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, nm + ' üfüqi sürüşmə');
    await ctx.close();
  }));
  await br.close(); console.log(bad.length ? bad.length + ' XƏTA\n' + bad.join('\n') : 'Tacla masa UI: hamısı düzgün'); process.exit(bad.length ? 1 : 0);
})();
