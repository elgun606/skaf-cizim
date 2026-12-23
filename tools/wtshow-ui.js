// Mətbəx: dəzgah görünsün / görünməsin — qurucu, 3D paneli, «Bütün şkaflar», dekor; hesab və kəsim dəyişmir
const { chromium } = require('playwright'), path = require('path'), OUT = process.env.OUT;
const bad = [], errs = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■ dəzgah görünüşü:', m); } };
// 3D-də səth lövhələri: hündürlüyü səthin qalınlığı, üstü iş səthi hündürlüyündə
const slabs = () => { const V = __skaf.V(), p = __skaf.P(), t = p.kit.wtT, wt = p.kit.wt; let n = 0; V.root.updateMatrixWorld(true);
  V.root.traverse(o => { const q = o.isMesh && o.geometry && o.geometry.parameters; if (!q || q.height !== t || !(q.width > 140) || !(q.depth > 400)) return; const v = new THREE.Vector3(); o.getWorldPosition(v); if (Math.abs(v.y - (wt - t / 2)) < 2) n++; }); return n; };
const cost = () => { const a = __skaf.calc(), p = __skaf.P(), S = __skaf.S(); return JSON.stringify([a.cost.final, Engine.cutList(p, S, false).groups.flatMap(g => g.rows).reduce((x, r) => x + r.qty, 0)]); };
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  await Promise.all([[1300, 950, false], [400, 860, true]].map(async ([vw, vh, touch]) => {
    const tag = '[' + vw + 'px] ', pg = await (await br.newContext({ viewport: { width: vw, height: vh }, hasTouch: touch })).newPage(), W = ms => pg.waitForTimeout(ms), on = s => pg.locator(s + '[aria-pressed=true]').count(), shot = n => OUT ? pg.screenshot({ path: OUT + '/wt' + vw + '-' + n + '.png' }) : 0;
    pg.on('pageerror', e => errs.push(String(e))); pg.on('dialog', d => d.accept()); await pg.route('**/fonts.g*/**', r => r.abort());
    await pg.goto('file://' + path.join(__dirname, '../www/index.html')); await W(1500); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await W(1500);
    const open = () => pg.evaluate(() => { openKit(); __skaf.ui().kitOpen = { room: 1, app: 1, pts: 1, size: 1, look: 1, vars: 1 }; renderKit(); });
    await pg.evaluate(() => { const p = __skaf.P(); p.plan = Engine.kitchenRoom(3600, 3000, 2700); p.cabinets = []; __skaf.renderAll(); openKit(); __skaf.ui().kit.o.shape = 'L'; }); await open(); await W(600);
    const K = '#kitBody [data-act=wtShow]', A = '.allbox [data-act=wtShow]', D = '#decorBody [data-act=wtShow]';
    ok(await on(K + '[data-v="1"]') === 1, tag + 'qurucuda standart «Görünsün» deyil');
    await pg.locator(K + '[data-v="0"]').click(); await W(400); ok(await on(K + '[data-v="0"]') === 1, tag + 'qurucuda gizlətmək seçilmədi'); await shot('k');
    await pg.locator('#kitBody [data-kact=apply]').first().click(); await W(3000);
    ok(await pg.evaluate(slabs) === 0, tag + 'gizlədildi, amma 3D-də dəzgah var'); const c0 = await pg.evaluate(cost); await shot(0);
    ok(await pg.locator('#wtBtn').isVisible(), tag + '3D panelində düymə yoxdur');
    await pg.locator('#wtBtn').click(); await W(2000); const n1 = await pg.evaluate(slabs);
    ok(n1 > 2, tag + '3D düyməsi ilə dəzgah görünmədi: ' + n1); ok(await on('#wtBtn') === 1, tag + '3D düyməsi yanmadı'); ok(await pg.evaluate(cost) === c0, tag + 'görünüş hesabı dəyişdi'); await shot(1);
    await pg.click('[data-tab=olcu]'); await W(300); await pg.evaluate(() => allOn()); await W(500);
    await pg.locator(A + '[data-v="0"]').click(); await W(600); ok(await on(A + '[data-v="0"]') === 1 && await pg.evaluate(() => __skaf.P().wtHide === true), tag + '«Bütün şkaflar»da işləmədi'); await pg.locator(A).first().scrollIntoViewIfNeeded(); await shot(2);
    await W(1500); await pg.reload(); await W(2000); ok(await pg.evaluate(() => __skaf.P().wtHide === true), tag + 'yenidən açılanda itdi');
    await open(); await W(500); ok(await on(K + '[data-v="0"]') === 1, tag + 'qurucu layihənin seçimini göstərmir');
    await pg.evaluate(() => { closeSheets(); openDecor(); }); await W(600); await pg.locator(D + '[data-v="1"]').click(); await W(500);
    ok(await on(D + '[data-v="1"]') === 1 && await pg.evaluate(() => !__skaf.P().wtHide), tag + 'dekor bölməsindən görünmədi');
    ok(await pg.evaluate(() => { closeSheets(); __skaf.P().cabinets.forEach(c => { if (c.worktop) c.worktop.on = false; }); __skaf.renderAll(); render3DTools(); return document.querySelector('#wtBtn').hidden; }), tag + 'dəzgah olmayanda düymə görünür');
  }));
  await br.close(); ok(!errs.length, 'JS səhvləri: ' + errs.slice(0, 3));
  console.log(bad.length ? '✗ ' + bad.length + ' problem' : '✓ dəzgah görünüşü (brauzer) OK'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
