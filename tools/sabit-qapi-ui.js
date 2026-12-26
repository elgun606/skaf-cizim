// Sabit qapı: 3D düyməsi, qapı pəncərəsi, xəbərdarlıqda düymə, pəncərəyə qədər modul (yalnız lokal)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), APP = path.resolve(__dirname, '../www/js/app.js');
const OUT = process.env.OUT || '', bad = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■', m); } };
(async () => {
  const br = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  await Promise.all([['desk', { width: 1366, height: 900 }], ['tel', { width: 390, height: 844 }]].map(async ([nm, vp]) => {
    const pg = await (await br.newContext({ viewport: vp, deviceScaleFactor: OUT ? 2 : 1 })).newPage(); pg.setDefaultTimeout(8000);
    pg.on('pageerror', e => bad.push(nm + ' JS: ' + e.message)); pg.on('dialog', d => d.accept());
    await pg.route('**/js/app.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(APP, 'utf8').replace('const E = window.Engine;', 'const E = window.Engine; window.__ev = s => eval(s);') })); await pg.route('**/fonts.g*/**', r => r.abort());
    await pg.goto('file://' + path.resolve(__dirname, '../www/index.html')); await pg.waitForTimeout(1000);
    const ev = s => pg.evaluate(x => __ev(x), s), wait = t => pg.waitForTimeout(t), cnt = q => pg.evaluate(x => document.querySelectorAll(x).length, q), click = q => pg.evaluate(x => { const e = document.querySelector(x); if (!e) throw new Error('yoxdur: ' + x); e.click(); }, q);
    const cam = () => ev(`(() => { const L = E.computePlanLayout(P(), S), g = L.geom.walls[1], b = V.root.position, cx = g.p0[0] + g.d[0] * 500 + b.x, cz = g.p0[1] + g.d[1] * 500 + b.z, dx = g.n[0], dz = g.n[1]; V.ctl.target.set(cx, 1700, cz); V.cam.position.set(cx + dx * 2700 + g.d[0] * 900, 2100, cz + dz * 2700 + g.d[1] * 900); V.ctl.update(); })()`);
    const shot = async (n, prep) => { if (!OUT) return; await ev(`$('#toast') && ($('#toast').style.visibility = 'hidden')`); if (prep) { await prep(); await wait(900); } await pg.screenshot({ path: path.join(OUT, nm + '-' + n + '.png') }); };
    const kol = () => ev('E.kitCollide(P(), S).filter(x => x.i === ui.cab).length'), door = () => ev(`(C().mods[window.__dk] || {}).op || ''`);
    await ev(`(() => { const pl = E.kitchenRoom(3600, 2800, 2700); pl.objs = (pl.objs || []).concat([{ t: 'window', w: 0, x: 1500, y: 1000, W: 1100, H: 1200 }]);
      const q = E.kitchenApply(E.normProject({ cabinets: [], plan: pl }, S), S, { shape: 'L', walls: [0, 1], cornerT: 'str', cornerUp: 'str', cornerE: ['next'], fridge: { type: 'none' }, ant: { on: false } }).project, p = P(); Object.assign(p, { cabinets: q.cabinets, plan: q.plan, kit: q.kit });
      let L = E.computePlanLayout(p, S); const rm = L.items.filter(z => z.lv === 'up' && z.wi === 0 && z.s > 2500).map(z => p.cabinets[z.i].id); p.cabinets = p.cabinets.filter(c => !rm.includes(c.id)); L = E.computePlanLayout(p, S);
      const k = L.items.find(z => z.lv === 'up' && z.wi === 1 && z.s < 60), c = p.cabinets[k.i]; delete c.kblind; c.sections[0].doors = 2; c.mods = {}; c.W = 850; p.cabinets[k.i] = E.normCabinet(c, S); window.__kid = c.id; ui.all = false; ui.cab = k.i; ui.scope = 'all'; ui.dims = false; touchP(); ensureCur(); renderAll();
      window.__dk = E.build(C(), S).parts.filter(d => d.group === 'door').sort((a, b) => a.box.x - b.box.x)[0].key; setTab('olcu'); })()`); await wait(500);
    // 1) xəbərdarlıqda «Bu qapını sabit et»
    ok(await kol() > 0, nm + ' xəbərdarlıq yoxdur'); ok(await cnt('[data-act=colFix][data-v=fix]') > 0, nm + ' xəbərdarlıqda düymə yoxdur'); await click('[data-act=colFix][data-v=fix]'); await wait(400); ok(await door() === 'fix' && await kol() === 0, nm + ' sabit olmadı');
    // 2) 3D: qapı seçilir → düymə açılan / sabit
    await ev(`setTab('3d'); mark3D()`); await wait(1500); await ev(`openPart(window.__dk)`); await wait(300);
    ok(await cnt('#partMod [data-act=m3Fix]') === 1, nm + ' panel düyməsi yoxdur'); await click('#partMod [data-act=m3Fix]'); await wait(500); ok(await door() !== 'fix' && await kol() > 0, nm + ' açılan olmadı'); await shot('1-qapi', cam);
    ok(await ev('!!ui.part'), nm + ' seçim itdi'); await click('#partMod [data-act=m3Fix]'); await wait(500); ok(await door() === 'fix', nm + ' yenidən sabit olmadı');
    ok(await cnt('#partBody [data-set="pm.op"][data-v=fix][aria-pressed=true]') === 1, nm + ' pəncərədə seçim yoxdur'); ok(await cnt('#partBody [data-set="pm.hside"]') === 0, nm + ' sabitdə petlə ayarı qalıb'); await click('#partBody [data-set="pm.op"][data-v=side]'); await wait(300); ok(await door() !== 'fix' && await cnt('#partBody [data-set="pm.hside"]') > 0, nm + ' pəncərədən açılmadı'); await click('#partBody [data-set="pm.op"][data-v=fix]'); await wait(300); ok(await door() === 'fix', nm + ' pəncərədən sabit olmadı');
    // açıq qapılarda sabit olan tərpənmir
    await ev(`closeSheets(); ui.door = 'open'; mark3D()`); await wait(1800); ok(await ev(`V.dyn.some(d => d.fix && Math.abs(d.o.rotation.y) < 0.01) && V.dyn.some(d => d.k === 'door' && !d.fix && d.cur > 1)`), nm + ' sabit qapı 3D-də açılır'); await shot('2-aciq', cam); await ev(`ui.door = 'closed'; mark3D()`);
    // 3) K seçilidir: pəncərə ilə künc arasına modul
    await ev(`(ui.cab = P().cabinets.findIndex(c => c.id === window.__kid), setTab('olcu'), renderOlcu())`); await wait(400); const B = '#cabArea .gfbox [data-act=gfGo][data-h="put:wall"][data-z^=o]'; ok(await cnt(B) === 1, nm + ' pəncərə–künc boş yeri yoxdur'); const n0 = await ev('P().cabinets.length');
    if (OUT) { await pg.evaluate(() => document.querySelector('.gfbox').scrollIntoView({ block: 'center' })); await wait(200); await shot('3-bos'); } await click(B); await wait(600); ok(await ev('P().cabinets.length') === n0 + 1 && await ev(`P().cabinets.find(c => c.id === window.__kid).W`) === 850 && await ev('E.kitClashes(P(), S).length + E.kitCollide(P(), S).length') === 0, nm + ' modul düz qoyulmadı');
    await ev(`setTab('3d'); mark3D()`); await wait(1500); await shot('4-son', cam);
    ok(await pg.evaluate(() => [...document.querySelectorAll('.modbar .m3b .btn')].every(b => b.scrollWidth <= b.clientWidth + 1)), nm + ' panel düymələri sıxılır');
    // 4) modulun qurulması, Qapılar rejimi, sərbəst panel
    await ev(`(ui.cab = P().cabinets.findIndex(c => c.id === window.__kid), ui.kqSc = { id: window.__kid, v: 'door', d: window.__dk }, setTab('olcu'), renderOlcu())`); await wait(300); ok(await cnt('#kqBox [data-act=kqD][data-k=op][data-v=fix][aria-pressed=true]') === 1, nm + ' qurulmada seçim yoxdur');
    await ev(`openDoors('all')`); await wait(300); ok(await cnt('[data-act=drB][data-v="fix:1"]') === 1, nm + ' toplu seçim yoxdur'); await ev('closeSheets()');
    await ev(`(() => { const c = E.newCabinet('corner', S); P().cabinets.push(c); ui.cab = P().cabinets.length - 1; touchP(); setTab('olcu'); renderOlcu(); })()`); await wait(400); ok(await cnt('[data-set="c.corner.fix"][data-v=A]') === 1, nm + ' künc qanadı seçimi yoxdur'); if (await cnt('[data-set="c.corner.fix"][data-v=A]')) { await click('[data-set="c.corner.fix"][data-v=A]'); await wait(300); ok(await ev(`E.build(C(), S).parts.filter(p => p.fixed).length`) > 0, nm + ' künc qanadı sabit olmadı'); }
    await ev(`(() => { const k = Object.keys(E.PRESETS).find(k => { const c = E.newCabinet(k, S); return (c.panels || []).some(p => p.hw === 'door' && p.orient === 'front'); }), c = E.newCabinet(k, S); P().cabinets.push(c); ui.cab = P().cabinets.length - 1; touchP(); setTab('3d'); openPart('fp:' + c.panels.find(p => p.hw === 'door' && p.orient === 'front').id); })()`); await wait(500);
    ok(await cnt('#partMod [data-act=m3Fix]') === 1, nm + ' sərbəst qapıda düymə yoxdur'); await click('#partMod [data-act=m3Fix]'); await wait(400); ok(await ev(`(C().panels.find(p => 'fp:' + p.id === ui.part) || {}).op`) === 'fix', nm + ' sərbəst qapı sabit olmadı');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, nm + ' yana daşır');
  }));
  await br.close(); console.log(bad.length ? 'SƏHV ' + bad.length + '\n' + bad.join('\n') : 'Sabit qapı UI OK'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('XƏTA', e.message.slice(0, 500)); process.exit(1); });
