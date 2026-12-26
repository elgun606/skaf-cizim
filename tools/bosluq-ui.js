// Boşluqlar və dekor planka, ortaq yan panel (üst modul + antresol), modul hərfləri kəsimdə, divar kənarı boşluğu — brauzerdə
const { chromium } = require('playwright'), path = require('path'), OUT = process.env.OUT;
const bad = [], errs = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■ boşluq / planka:', m); } };
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  await Promise.all([[1300, 950, false], [400, 860, true]].map(async ([vw, vh, touch]) => {
    const tag = '[' + vw + 'px] ', pg = await (await br.newContext({ viewport: { width: vw, height: vh }, hasTouch: touch, deviceScaleFactor: OUT ? 2 : 1 })).newPage(), W = ms => pg.waitForTimeout(ms);
    const shot = async (n, sel) => { if (!OUT) return; if (sel) await pg.locator(sel).first().evaluate(e => e.scrollIntoView({ block: 'start' })); await W(200); await pg.screenshot({ path: OUT + '/bq' + vw + '-' + n + '.png' }); };
    const gaps = () => pg.evaluate(() => Engine.kitGaps(__skaf.P(), __skaf.S()).map(g => ({ mm: g.mm, side: g.side, near: g.near, id: g.id, wi: g.wi, w: g.plank && g.plank.w, h: g.plank && g.plank.h, t: g.plank && g.plank.t })));
    const hit = () => pg.evaluate(() => Engine.kitCollide(__skaf.P(), __skaf.S()).map(w => w.msg || w).filter(m => /divara dəyir/.test(m)));
    const inp = async (sel, v) => { const l = pg.locator(sel).first(); await l.fill(String(v)); await l.press('Tab'); await W(500); };
    pg.on('pageerror', e => errs.push(tag + e)); pg.on('dialog', d => d.accept()); await pg.route('**/fonts.g*/**', r => r.abort());
    await pg.goto('file://' + path.join(__dirname, '../www/index.html')); await W(1200); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await W(1200);
    // 1) qurucu: köhnə 20 mm yaddaşı → yeni standart 50; sol / sağ ayrıca; ortaq yan seçimi
    await pg.evaluate(() => { const p = __skaf.P(); p.plan = Engine.kitchenRoom(4200, 3300, 2700); p.cabinets = []; __skaf.renderAll(); openKit(); const k = __skaf.ui().kit; delete k.o.wallGapL; delete k.o.wallGapR; k.o.wallGap = 20; k.o.shape = 'L'; k.o.ant = { on: true, H: 0 }; renderKit(); document.querySelectorAll('#kitBody details').forEach(d => { d.open = true; }); }); await W(600);
    for (const k of ['wallGapL', 'wallGapR']) ok(await pg.locator(`#kitBody [data-kit="o.${k}"][data-v="50"][aria-pressed=true]`).count() === 1, tag + k + ' standartı 50 deyil');
    ok(await pg.locator('#kitBody [data-kit="o.ant.join"][data-v=sep][aria-pressed=true]').count() === 1, tag + 'ortaq yan seçiminin standartı');
    ok(await pg.locator('#kitBody .kgap').count() > 0, tag + 'qurucu eskizində boşluq görünmür');
    await shot('qurucu', '#kitBody [data-kit="o.wallGapL"]');
    await pg.locator('#kitBody [data-kit="o.ant.join"][data-v=side]').click(); await W(600); await shot('ortaq', '#kitBody [data-kit="o.ant.join"]');
    ok(await pg.locator('#kitBody [data-kit="o.ant.join"][data-v=side][aria-pressed=true]').count() === 1, tag + 'ortaq yan seçilmədi');
    await pg.locator('#kitBody [data-kact=apply]').first().click(); await W(2200);
    const J = await pg.evaluate(() => __skaf.P().cabinets.filter(c => c.kantJ).length); ok(J > 2, tag + 'birləşik modul yoxdur ' + J); ok(!(await hit()).length, tag + 'divara dəyir ' + (await hit()).join(';'));
    // 2) bütün şkaflar: yan panelləri ayır / birləşdir
    await pg.click('[data-tab=olcu]'); await W(300); await pg.evaluate(() => allOn()); await W(500);
    const aj = v => pg.locator(`#panel-olcu [data-act=antJ][data-v=${v}], .allbox [data-act=antJ][data-v=${v}]`).first();
    await aj('sep').click(); await W(700); ok(await pg.evaluate(() => !__skaf.P().cabinets.some(c => c.kantJ)), tag + 'ayrılmadı');
    await aj('side').click(); await W(700); ok(await pg.evaluate(() => __skaf.P().cabinets.filter(c => c.kantJ).length) === J, tag + 'təzədən birləşmədi');
    // 3) boşluq bölməsi
    const B = '[data-gpbox=all]'; await pg.locator(B + ' > summary').first().click(); await W(300);
    ok(await pg.locator(B + ' .gpsv svg').count() === 2, tag + 'divar eskizi 2 deyil'); await shot('bolme', B);
    let G = await gaps(), P0 = G.filter(g => g.w && g.near === 'wall'); ok(P0.length >= 2 && P0.every(g => g.w === 50), tag + 'divar plankaları 50 deyil ' + JSON.stringify(P0));
    // planka: ölçü dəyiş → sil → boşluq görünür → doldur
    const g0 = P0[0], S1 = `${B} .gpb[data-v="${g0.id}"][data-s="${g0.side}"]`, find = async () => (await gaps()).find(g => g.id === g0.id && g.side === g0.side);
    await pg.locator(S1).click(); await W(300); await shot('forma', '.gpform'); await pg.fill('#gpH', '500'); await pg.fill('#gpY', '20'); await pg.locator('[data-act=gpN][data-v="2"]').click(); await W(200); ok(await pg.inputValue('#gpH') === '500', tag + 'qat dəyişəndə yazı itdi');
    await pg.locator('[data-act=gpSet]').click(); await W(300); if (await pg.locator('.pg [data-act=pgGo]').count()) await pg.locator('.pg [data-act=pgGo]').first().click(); await W(700); let g1 = await find(); ok(g1.w === 50 && g1.h === 500 && g1.t >= 32, tag + 'planka ölçüsü ' + JSON.stringify(g1));
    await pg.locator('[data-act=gpDel]').click(); await W(400); ok(await pg.locator('.pk').count() === 1, tag + 'silinəndə hansı modula — soruşmur'); await pg.locator('.pk [data-act=pkPick][data-i=""]').click(); await pg.locator('.pk [data-act=pkGo]').click(); await W(700); g1 = await find(); ok(g1 && !g1.w && g1.mm === 50, tag + 'silinəndə boşluq ' + JSON.stringify(g1)); ok(await pg.locator(B + ' .egap').count() > 0, tag + 'eskizdə boşluq yoxdur'); await shot('silinib', B);
    await pg.locator('[data-act=gpAll]').click(); await W(700); g1 = await find(); ok(g1.w === 50 && !g1.mm, tag + 'hamısı dolmadı ' + JSON.stringify(g1));
    // iki modul seçib arasına planka
    const pr = await pg.evaluate(() => { const p = __skaf.P(), S = __skaf.S(), L = Engine.computePlanLayout(p, S).items.filter(q => q.wi === 0 && q.y0 < 300 && !Engine.isCornerKind(p.cabinets[q.i].kind)).sort((a, b) => a.s - b.s); for (let k = 1; k + 1 < L.length; k++) { const a = p.cabinets[L[k].i], b = p.cabinets[L[k + 1].i]; if (a.krole === 'base' || a.krole === 'drawers') return [a.id, b.id, a.W]; } });
    if (pr) { for (const id of pr.slice(0, 2)) { await pg.locator(`${B} [data-act=gpMod][data-v="${id}"]`).first().click({ position: { x: 6, y: 20 } }); await W(300); } ok(await pg.locator('.gpform').count() === 1, tag + 'iki modul arası forma açılmadı'); await shot('ara', B); await pg.fill('#gpW', '40'); await pg.locator('[data-act=gpSet]').click(); await W(300); if (await pg.locator('.pg [data-act=pgGo]').count()) await pg.locator('.pg [data-act=pgGo]').first().click(); await W(700);
      const n = await pg.evaluate(id => { const c = __skaf.P().cabinets.find(q => q.id === id); return [c.W, c.trim.r]; }, pr[0]); ok(n[1] === 40 && Math.abs(pr[2] - n[0] - 40) < 1, tag + 'ara planka ' + pr[2] + ' → ' + n); } else ok(0, tag + 'yan-yana modul tapılmadı');
    // divar kənarı 0 → dəyir, 50 → dəymir
    const wl = v => pg.locator(`${B} [data-act=gpWall][data-w="0"][data-s=L][data-v="${v}"]`); await wl(20).click(); await W(700); ok((await hit()).length > 0, tag + '20 mm-də xəbərdarlıq yoxdur'); await wl(50).click(); await W(700); ok(!(await hit()).length, tag + '50 mm-də dəyir ' + (await hit()));
    await inp(`${B} [data-gpw="0"][data-s=L]`, 65); ok((await gaps()).some(g => g.wi === 0 && g.side === 'L' && g.near === 'wall' && g.w === 65), tag + 'öz ölçü 65 qoyulmadı');
    ok(await pg.evaluate(() => !Engine.computePlanLayout(__skaf.P(), __skaf.S()).warn.length), tag + 'plan xəbərdarlığı');
    // 4) kəsim: hərf + nə modulu
    await pg.evaluate(() => { __skaf.ui().all = false; __skaf.renderAll(); }); await pg.click('[data-tab=kesim]'); await W(1500); const tx = await pg.locator('#v-kesim, [data-view=kesim], .view:not([hidden])').first().innerText();
    ok(/moyka/i.test(tx) && /plitə/i.test(tx), tag + 'kəsimdə moyka / plitə yazılmır'); ok(!/Ş\d+ · /.test(tx), tag + 'kəsimdə hələ «Ş n» var'); await shot('kesim');
    // 5) otaq planı və dekor pəncərəsi
    await pg.evaluate(() => { openDecor(); document.querySelectorAll('#decorBody [data-gpbox]').forEach(d => { d.open = true; }); }); await W(500); ok(await pg.locator('#decorBody [data-gpbox] svg').count() >= 2, tag + 'dekor pəncərəsində eskiz'); await shot('dekor', '#decorBody [data-gpbox]');
    const ow = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ow <= 1, tag + 'üfüqi sürüşmə ' + ow);
  }));
  await br.close(); ok(!errs.length, 'JS səhvləri: ' + errs.slice(0, 3)); console.log(bad.length ? '✗ ' + bad.length + ' problem' : '✓ boşluq, planka, ortaq yan (brauzer) OK'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
