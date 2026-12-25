// «⇉ Bütün antresollara»: modulun seçimi bir basmaqla qrupa (yalnız lokal)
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
    const B = '#kqBox ', st = g => ev(`JSON.stringify((q => ({ door: q.door, glass: q.glass, sh: q.shelves, drN: q.drN, n: q.n }))(E.kitManyState(P(), S, ['${g}'])))`).then(JSON.parse), op = g => ev(`E.kitGrpState(P(), S, '${g}').open`), clr = () => ev(`E.kitClashes ? E.kitClashes(P(), S).length : 0`);
    const row = lab => pg.locator(B + '.fld.ka', { has: pg.locator(':scope > span', { hasText: lab }) }).first();
    const to = async lab => { const b = row(lab).locator('.kab button'); if (!await b.count()) { ok(false, nm + ' düymə yox: ' + lab); return; } await b.click(); await wait(500); };
    const sel = async (lab, v) => { await row(lab).locator('.kab select').selectOption(v); await wait(500); };
    const cur = f => ev(`(() => { ui.all = false; ui.cab = P().cabinets.findIndex(c => ${f}); ui.edC = {}; ui.kqSc = null; renderAll(); setTab('olcu'); return ui.cab; })()`).then(async i => { await wait(300); ok(i >= 0, nm + ' modul tapılmadı ' + f); await pg.evaluate(() => { const d = document.querySelector('#kqBox'); if (d) d.open = true; }); await wait(150); });
    const quick = s => ev(s).then(() => wait(300));
    const setP = join => ev(`(() => { closeSheets(); const p0 = E.normProject({ cabinets: [], plan: E.kitchenRoom(5700, 3300, 2700) }, S), r = E.kitchenApply(p0, S, { shape: 'line', walls: [0], ant: { on: true, H: 300, join: '${join}' }, penal: { n: 1 }, mods: { split: 'double' } }); projects.clear(); projects.set('k1', E.normProject(Object.assign({}, r.project, { id: 'k1' }), S)); ui.cur = 'k1'; renderAll(); return r.ok; })()`);
    for (const join of ['side', 'sep']) { const t = nm + ' ' + join + ' '; ok(await setP(join), t + 'qurulmadı');
      const isA = join === 'side' ? `c.kis && c.kantJ && c.W >= 750` : `c.kis && E.kitGrpOf(c) === 'ant' && c.W >= 750 && c.sections[0].doors !== 0`, lab = join === 'side' ? 'Antresol qapıları' : 'Qapılar', labO = join === 'side' ? 'Antresol qapısı hara açılır' : 'Qapı hara açılır';
      const w0 = await st('wall'), wo = await op('wall'); await cur(isA); await pg.evaluate(() => 0);
      // üstə açılan → bütün antresollara
      await row(labO).locator('[data-v=up]').click(); await wait(400); ok(await op('ant') !== 'up', t + 'təkcə bir modul dəyişməli idi'); await to(labO); ok(await op('ant') === 'up', t + 'antresollar üstə açılmadı ' + await op('ant')); ok(await op('wall') === wo && JSON.stringify(await st('wall')) === JSON.stringify(w0), t + 'üst modullara toxundu');
      if (join === 'side') { await shot('antresol', '#kqBox'); }
      // 2 qapı → hamısına, sonra 1 qapı + üstə (enli modullarda da)
      await cur(isA); await row(lab).locator('[data-act=kqZ][data-v="2"],[data-act=kq][data-v="2"]').first().click(); await wait(400); await to(lab); const a2 = await st('ant'); ok(await op('ant') === 'side', t + '2 qapı: yana deyil ' + JSON.stringify(a2) + await op('ant')); const two = await ev(`P().cabinets.map(c => E.build(c, S).parts.filter(q => q.group === 'door' && (c.kantJ ? q.name === 'Antresol qapısı' : E.kitGrpOf(c) === 'ant')).length).filter(Boolean)`); ok(two.filter(n => n === 2).length >= two.length - 1, t + '2 qapı ' + two);
      await cur(isA); await row(labO).locator('[data-v=up]').click(); await wait(400); await to(lab); ok(await op('ant') === 'up', t + '1 qapı üstə keçmədi ' + JSON.stringify(await st('ant'))); const one = await ev(`P().cabinets.map(c => E.build(c, S).parts.filter(q => q.group === 'door' && (c.kantJ ? q.name === 'Antresol qapısı' : E.kitGrpOf(c) === 'ant')).length).filter(Boolean)`); ok(one.every(n => n === 1), t + '1 qapı ' + one);
      // geri bir basmaqla
      await ev('histCommit()'); const s1 = await ev('JSON.stringify(P().cabinets)'); await cur(isA); await row(labO).locator('[data-v=down]').click(); await ev('histCommit()'); await wait(200); await to(labO); await ev('histCommit()'); ok(await op('ant') === 'down', t + 'aşağı'); await click('[data-act=undo]'); await wait(300); await click('[data-act=undo]'); await wait(300); ok(await op('ant') === 'up', t + 'geri qayıtmadı ' + await op('ant'));
      // başqa qrupa: seçim siyahısı (üst modullara)
      await cur(isA); await sel(labO, 'wall'); ok(await op('wall') === 'up', t + '▾ üst modullara ' + await op('wall')); await sel(labO, 'all'); }
    // alt modul: şüşə, rəf sayı, siyirmə; üst modul: altı
    await setP('side'); await cur(`c.kis && E.kitRoleOf(c) === 'base'`);
    if (await row('Rəf sayı').count()) { await row('Rəf sayı').locator('[aria-label="Rəf artır"]').click(); await wait(400); const v = await pg.locator(B + '[data-out=kqSh]').innerText(); await to('Rəf sayı'); ok((await st('base')).sh === v, nm + ' rəf ' + v + JSON.stringify(await st('base'))); }
    await row('Fasad').locator('.fkseg [data-v=alu]').click(); await wait(400); await to('Fasad'); ok((await st('base')).glass === 'true' && (await st('wall')).glass !== 'true', nm + ' şüşə'); await shot('alt', '#kqBox');
    await cur(`cladOK(c) && c.kis`); await row('Üst modulun altı').locator('[data-v=clad]').click(); await wait(400); await to('Üst modulun altı'); ok(await ev(`P().cabinets.filter(cladOK).every(c => c.botClad === 'clad') && P().kit.upper.clad === 'clad'`), nm + ' altı');
    // enə sığır, düymələr üst-üstə düşmür
    const over = await pg.evaluate(() => [...document.querySelectorAll('#kqBox .fld.ka')].filter(f => { const k = f.querySelector(':scope>.kab'), g = k && k.nextElementSibling; if (!k) return false; const a = k.getBoundingClientRect(), b = g.getBoundingClientRect(), F = f.getBoundingClientRect(); return a.bottom > b.top + 1 || a.right > F.right + 1 || a.left < F.left; }).length); ok(!over, nm + ' düymə üst-üstə ' + over); ok(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, nm + ' üfüqi sürüşmə');
    // tək qapı rejimi
    await cur(`c.kis && c.kantJ`);    await click('#kqScope [data-v=door]'); await wait(300); ok(await pg.locator(B + '.kab').count() >= 2, nm + ' tək qapıda düymə yox');
    await ctx.close();
  }));
  await br.close(); console.log(bad.length ? bad.length + ' XƏTA\n' + bad.join('\n') : 'Hamısına tətbiq düyməsi UI: hamısı düzgün'); process.exit(bad.length ? 1 : 0);
})();
