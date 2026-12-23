// «Bütün şkaflar»: tutacaq və açılış qrup üzrə, üst modul altının üzlənməsi, qurucunun canlı ayarları, bir qapının açılışı, üst-üstə düşmənin düzəlişi — brauzerdə
const { chromium } = require('playwright'), path = require('path'), OUT = process.env.OUT;
const bad = [], errs = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■ redaktə:', m); } };
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  await Promise.all([[1300, 950, false], [400, 860, true]].map(async ([vw, vh, touch]) => {
    const tag = '[' + vw + 'px] ', pg = await (await br.newContext({ viewport: { width: vw, height: vh }, hasTouch: touch, deviceScaleFactor: OUT ? 2 : 1 })).newPage(), W = ms => pg.waitForTimeout(ms);
    const shot = async (n, sel) => { if (!OUT) return; if (sel) await pg.locator(sel).first().evaluate(e => e.scrollIntoView({ block: 'start' })); await W(250); await pg.screenshot({ path: OUT + '/rd' + vw + '-' + n + '.png' }); };
    const st = g => pg.evaluate(x => { const q = Engine.kitGrpState(__skaf.P(), __skaf.S(), x); return { mode: q.mode, id: q.id, fin: q.fin, pos: q.pos, open: q.open, doors: q.doors, cabs: q.cabs, fronts: q.fronts, y: q.y }; }, g);
    const cl = async (sel, w) => { const l = pg.locator(sel).first(); try { await l.scrollIntoViewIfNeeded({ timeout: 9000 }); await l.click({ timeout: 9000 }); } catch (e) { ok(0, tag + 'toxunmaq olmadı: ' + sel); if (OUT) await pg.screenshot({ path: OUT + '/rd' + vw + '-xeta.png' }); } await W(w || 500); };
    pg.on('pageerror', e => errs.push(tag + e)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(tag + m.text()); }); pg.on('dialog', d => d.accept()); await pg.route('**/fonts.g*/**', r => r.abort());
    await pg.goto('file://' + path.join(__dirname, '../www/index.html')); await W(1200); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await W(1200);
    await pg.evaluate(() => { const p = __skaf.P(); p.plan = Engine.kitchenRoom(4600, 3300, 2700); p.cabinets = []; __skaf.renderAll(); openKit(); const k = __skaf.ui().kit; k.o.shape = 'L'; k.o.ant = { on: true, H: 0 }; k.o.penal = { n: 1 }; renderKit(); document.querySelectorAll('#kitBody details').forEach(d => { d.open = true; }); }); await W(500);
    ok(await pg.locator('#kitBody [data-kit="o.upper.clad"][data-v=none][aria-pressed=true]').count() === 1, tag + 'qurucuda üzləmə standartı');
    await cl('#kitBody [data-kit="o.upper.clad"][data-v=clad]'); await cl('#kitBody [data-kact=apply]', 2200);
    ok(await pg.evaluate(() => __skaf.P().cabinets.filter(c => c.botClad === 'clad').length) > 2, tag + 'qurucudan üzləmə keçmədi');
    await pg.click('[data-tab=olcu]'); await W(300); await pg.evaluate(() => allOn()); await W(600);
    // tutacaqlar həmişə ən altda
    ok(await pg.evaluate(() => { const a = [...document.querySelectorAll('#cabArea > *')]; return a[a.length - 1].id === 'grpHandles' && a[a.length - 2].id === 'grpOpen'; }), tag + 'tutacaqlar ən altda deyil');
    ok(await pg.locator('#grpHandles > details').count() === 5, tag + 'tutacaq qrupları 5 deyil');
    await shot('qruplar', '#grpOpen');
    const H = g => `#grpHandles [data-gbox=${g}]`;
    await cl(H('ant') + ' > summary', 200); await cl(H('ant') + ' [data-f=mode][data-v=push]'); ok((await st('ant')).mode === 'push' && (await st('wall')).mode === 'h', tag + 'antresol bas-aç ' + JSON.stringify(await st('ant')));
    await cl(H('wall') + ' > summary', 200); await cl(H('wall') + ' [data-f=type][data-v=knob]'); await cl(H('wall') + ' [data-f=fin][data-v=gold]'); await cl(H('wall') + ' [data-f=pos][data-v=mm]');
    await pg.fill(H('wall') + ' [data-ghi=y]', '90'); await pg.locator(H('wall') + ' [data-ghi=y]').press('Tab'); await W(500); { const q = await st('wall'); ok(/^knob/.test(q.id) && q.fin === 'gold' && q.pos === 'mm' && q.y === 90, tag + 'üst tutacaq ' + JSON.stringify(q)); }
    await shot('tutacaq', H('wall'));
    await cl(H('base') + ' > summary', 200); await pg.locator(H('base') + ' select[data-ghi=id]').selectOption('bar-192'); await W(500); ok((await st('base')).id === 'bar-192' && /^knob/.test((await st('wall')).id), tag + 'alt modul ölçüsü ' + JSON.stringify(await st('base')));
    await cl(H('tall') + ' > summary', 200); await cl(H('tall') + ' [data-f=mode][data-v=none]'); ok((await st('tall')).mode === 'none', tag + 'penal tutacaqsız');
    // açılış: qrup üzrə
    await cl('#grpOpen [data-g=wall][data-v=up]'); ok((await st('wall')).open === 'up' && (await st('ant')).open === 'side', tag + 'üst modul üstə ' + JSON.stringify([await st('wall'), await st('ant')]));
    await cl('#grpOpen [data-g=ant][data-v=down]'); ok((await st('ant')).open === 'down', tag + 'antresol aşağı ' + JSON.stringify(await st('ant'))); await shot('acilis', '#grpOpen');
    if (OUT) { await pg.click('[data-tab="3d"]'); await W(500); await pg.evaluate(() => { __skaf.ui().door = 'open'; __skaf.renderAll(); }); await W(2500); await shot('3d-aciq'); if (!touch) console.log(await pg.evaluate(() => __skaf.V().warnG.map(g => g.items.map(x => x.msg).join(' | ')).join('\n'))); await pg.evaluate(() => { __skaf.ui().door = 'closed'; __skaf.renderAll(); }); await pg.click('[data-tab=olcu]'); await W(400); await pg.evaluate(() => allOn()); await W(400); }
    // qurucunun ayarları edit yerində
    const mark = await pg.evaluate(() => { const c = __skaf.P().cabinets.find(q => Engine.kitRoleOf(q) === 'base'); c.name = 'Mənim modulum'; return c.id; });
    await cl('#klBox > summary', 700); ok(await pg.locator('#kitLive .kstep').count() >= 7, tag + 'qurucu bölmələri ' + await pg.locator('#kitLive .kstep').count()); ok(await pg.locator('#kitLive .kitbar').count() === 0, tag + '«Mətbəxi qur» canlı yerdə'); await shot('qurucu', '#klBox');
    await pg.evaluate(() => { document.querySelectorAll('#kitLive details').forEach(d => { d.open = true; }); }); await W(900);
    const wt = pg.locator('#kitLive [data-kit="o.wt"]'); await wt.scrollIntoViewIfNeeded(); await wt.fill('880'); await wt.press('Tab'); await W(1200);
    ok(await pg.evaluate(id => { const p = __skaf.P(), c = p.cabinets.find(q => q.id === id); return p.kit.wt === 880 && c && c.name === 'Mənim modulum'; }, mark), tag + 'səth 880 / əl ilə ad itdi');
    ok((await st('wall')).open === 'up' && (await st('ant')).open === 'down' && (await st('ant')).mode === 'push' && (await st('base')).id === 'bar-192', tag + 'qurucu ayarından sonra qrup seçimləri itdi');
    ok(await pg.locator('#kitLive').count() === 1 && await pg.locator('#klBox[open]').count() === 1, tag + 'canlı bölmə bağlandı');
    await cl('#kitLive [data-kit="o.dw"][data-v="450"]', 1200); ok(await pg.evaluate(() => __skaf.P().kit.dw === 450 && !Engine.kitClashes(__skaf.P(), __skaf.S()).length), tag + 'qabyuyan 450');
    await cl('#kitLive [data-kit="o.ant.on"][data-v=false]', 1200); ok((await st('ant')).cabs === 0, tag + 'antresol sönmədi'); await cl('#kitLive [data-kit="o.ant.on"][data-v=true]', 1200); { const q = await st('ant'); ok(q.cabs > 0 && q.mode === 'push' && q.open === 'down', tag + 'antresol qayıtmadı ' + JSON.stringify(q)); }
    await cl('#kitLive [data-kit="o.acc.lift"][data-v=none]', 1200); ok((await st('wall')).open === 'side', tag + 'qurucuda petlə seçiləndə qalxan qaldı ' + JSON.stringify(await st('wall')));
    // əvvəlki qurucu səhifəsi də işləyir
    await cl('#klBox [data-act=kitOpen]', 700); ok(await pg.locator('#kitBody [data-kact=apply]').count() === 1, tag + 'qurucu açılmadı'); await pg.evaluate(() => closeSheets()); await W(400);
    // bir qapı: 3 açılış
    const dk = await pg.evaluate(() => { const p = __skaf.P(), i = p.cabinets.findIndex(q => Engine.kitRoleOf(q) === 'wall'), b = Engine.build(p.cabinets[i], __skaf.S()); __skaf.ui().all = false; __skaf.ui().cab = i; const k = b.parts.find(q => q.group === 'door').key; __skaf.renderAll(); openPart(k); return [i, k]; }); await W(700);
    await cl('#partBody button:text-is("Açılış")', 300);
    for (const v of ['up', 'down', 'side']) { await cl(`#partBody [data-set="pm.op"][data-v=${v}]`); const q = await pg.evaluate(([i, k]) => { const d = Engine.build(__skaf.P().cabinets[i], __skaf.S()).parts.find(x => x.key === k); return d.lift ? 'up' : d.flap ? 'down' : 'side'; }, dk); ok(q === v, tag + 'bir qapı ' + v + ' → ' + q); if (v === 'down') await shot('bir-qapi', '#partBody [data-set="pm.op"]'); }
    await pg.evaluate(() => closeSheets()); await W(300);
    ok(await pg.locator('#kqBox [data-act=gOpen][data-v=up]').count() >= 1, tag + 'modulda açılış yoxdur'); await cl('#kqBox [data-act=gOpen][data-v=up]'); ok(await pg.evaluate(i => !!__skaf.P().cabinets[i].klift, dk[0]), tag + 'modul üstə açılmadı'); await cl('#kqBox [data-act=gClad][data-v=none]'); ok(await pg.evaluate(i => !__skaf.P().cabinets[i].botClad, dk[0]), tag + 'modulun üzlənməsi silinmədi'); await shot('modul', '#kqBox');
    // köhnə layihə: soyuducu qutusu qonşulara girir → Düzəlt
    await pg.evaluate(() => { const p = __skaf.P(), L = Engine.computePlanLayout(p, __skaf.S()), it = L.items.find(q => q.wi === 0 && Engine.kitRoleOf(p.cabinets[q.i]) === 'hob'); p.cabinets[it.i].pin = { wi: it.wi, c: it.s + it.W / 2 - 120 }; touchP(); allOn(); }); await W(700);
    const n0 = await pg.evaluate(() => Engine.kitClashes(__skaf.P(), __skaf.S()).length); ok(n0 > 0 && await pg.locator('#clashBox').count() === 1, tag + 'üst-üstə düşmə göstərilmir ' + n0); if (n0) await shot('girir', '#clashBox');
    if (n0) { await cl('#clashBox [data-act=unclash]', 900); ok(await pg.evaluate(() => Engine.kitClashes(__skaf.P(), __skaf.S()).length) === 0 && await pg.locator('#clashBox').count() === 0, tag + 'düzəlmədi'); }
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), tag + 'səhifə yana sürüşür');
  }));
  await br.close(); errs.forEach(e => console.log('✗', e));
  console.log(bad.length || errs.length ? 'redaktə: ' + (bad.length + errs.length) + ' problem' : 'redaktə: problem yoxdur'); process.exit(bad.length || errs.length ? 1 : 0);
})().catch(e => { console.log('✗', e.message.slice(0, 900)); process.exit(1); });
