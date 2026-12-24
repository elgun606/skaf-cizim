// Gola profil və tac ekranda: qrup düymələri, ölçü ayarı, kəsim cədvəli, 3D, tək şkaf, PDF — masaüstü və telefon
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), APP = path.resolve(__dirname, '../www/js/app.js');
const OUT = process.env.OUT || '', bad = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■ gola-tac:', m); } };
(async () => {
  const br = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  await Promise.all([['desk', { width: 1366, height: 900 }], ['tel', { width: 390, height: 844 }]].map(async ([nm, vp]) => {
    const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: OUT ? 2 : 1 }), pg = await ctx.newPage(); pg.setDefaultTimeout(6000);
    pg.on('pageerror', e => bad.push('JS: ' + e.message)); pg.on('console', m => { if (/error|warning/.test(m.type()) && !/ERR_|WebGL|GL Driver|GPU stall/.test(m.text())) bad.push(nm + ' konsol: ' + m.text().slice(0, 200)); }); pg.on('dialog', d => d.accept());
    await pg.route('**/js/app.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(APP, 'utf8').replace('const E = window.Engine;', 'const E = window.Engine; window.__ev = s => eval(s);') }));
    await pg.route('**/fonts.g*/**', r => r.abort());
    await pg.goto('file://' + path.resolve(__dirname, '../www/index.html')); await pg.waitForTimeout(1000);
    const ev = (s) => pg.evaluate(x => __ev(x), s), T = s => pg.innerText(s), wait = t => pg.waitForTimeout(t);
    const shot = async (n, sel) => { if (!OUT) return; await wait(700); if (sel) await pg.locator(sel).first().screenshot({ path: OUT + '/' + nm + '-' + n + '.png' }); else await pg.screenshot({ path: OUT + '/' + nm + '-' + n + '.png' }); };
    const click = sel => pg.evaluate(q => { const e = document.querySelector(q); if (!e) throw new Error('yoxdur: ' + q); e.click(); }, sel);
    const fits = async (sel, m) => { const o = await pg.$$eval(sel, L => L.filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 3).length); ok(!o, nm + ': ' + m + ' enə sığmır'); };
    // 1) mətbəx: qruplara gola
    await ev(`(() => { const p0 = E.normProject({ cabinets: [], plan: E.kitchenRoom(3600, 3000, 2700) }, S), r = E.kitchenApply(p0, S, { shape: 'L', walls: [0, 1], drN: 3 }); const p = E.normProject(Object.assign({}, r.project, { id: 'k1' }), S); projects.clear(); projects.set('k1', p); ui.cur = 'k1'; ui.cab = 0; ui.all = true; ui.tab = 'olcu'; touchP(p); __skaf.renderAll(); })()`); await wait(400);
    ok(await pg.locator('#grpHandles').count() === 1, nm + ': tutacaq bölməsi yoxdur');
    await ev(`grpHandleSet('all', 'mode', 'gola')`); await wait(300);
    const st = await ev(`JSON.stringify(grpStates().map(([g, q]) => [g, q.mode, q.golaN, q.cabs]))`); ok(JSON.parse(st).filter(q => q[2]).every(q => q[1] === 'gola'), nm + ': gola qruplara keçmədi ' + st);
    ok(/L — hündürlük/.test(await pg.textContent('#grpHandles')), nm + ': profil ölçüləri yoxdur');
    await pg.evaluate(() => document.querySelectorAll('#grpHandles details').forEach((d, i) => { d.open = i < 2; })); await fits('#grpHandles .golabox, #grpHandles .gsz', 'gola ayarları'); await shot('gola-ayar', '#grpHandles');
    const l0 = await ev(`calc().cut.gola.rows.length`); ok(l0 > 1, nm + ': profil siyahısı');
    // ölçü dəyişəndə kəsik dəyişir
    await click('[data-act="gHnd"][data-f="golaG"][data-v="35"]'); await wait(200); ok(await ev(`P().cabinets.filter(c => c.gola === 35).length`) > 0, nm + ': 35 mm keçmədi');
    await ev(`(() => { const i = document.querySelector('[data-k="set.gola.Lh"]'); i.value = '62'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); })()`); await wait(300);
    ok(await ev(`JSON.stringify(calc().cut.groups.map(g => g.rows.map(r => r.ops))).includes('"du":62')`), nm + ': L ölçüsü kəsikə keçmədi');
    await click('[data-act="golaS"][data-f="cut"][data-v="false"]'); await wait(200); ok(!(await ev(`JSON.stringify(calc().cut.groups.map(g => g.rows.map(r => r.ops))).includes('gola')`)), nm + ': kəsim sönmədi'); await click('[data-act="golaS"][data-f="cut"][data-v="true"]'); await wait(200);
    // 2) tac: bütün növ və yerlər
    await ev(`(P().ktac = E.normKtac({ type: 'flat' }), openDecor())`); await wait(300);
    for (const ty of ['mold', 'karniz', 'ceil', 'flat', 'mold']) { await click(`[data-act="dcSet"][data-k="ktac.type"][data-v="${ty}"]`); await wait(80); ok(await ev(`P().ktac.type`) === ty, nm + ': tac növü ' + ty); }
    for (const pr of ['ogee', 'cove', 'step', 'round', 'bead', 'carved', 'dentil']) { await click(`[data-k="ktac.prof"][data-v="${pr}"]`); await wait(60); ok(await ev(`P().ktac.prof === '${pr}' && P().ktac.h === E.KMOLD_BY['${pr}'].h`), nm + ': bəzək ' + pr); }
    for (const po of ['back', 'fwd', 'door']) { await click(`[data-k="ktac.pos"][data-v="${po}"]`); await wait(60); ok(await ev(`P().ktac.pos`) === po, nm + ': tacın yeri ' + po); }
    for (const sd of ['sl', 'sr', 'bk']) { const b = await ev(`P().ktac.${sd}`); await click(`[data-act="dcTog"][data-k="ktac.${sd}"]`); await wait(60); ok(await ev(`P().ktac.${sd}`) === !b, nm + ': tərəf ' + sd); await click(`[data-act="dcTog"][data-k="ktac.${sd}"]`); }
    ok(await ev(`P().kit.extra.tac && P().kit.extra.tacType === 'mold' && P().kit.extra.tacProf === 'dentil'`), nm + ': qurucu ilə uyğun deyil');
    await fits('#decorBody .cgb', 'tac ayarları'); await pg.evaluate(() => document.querySelectorAll('#decorBody details').forEach((d, i) => { d.open = /Tac/.test(d.querySelector('summary').textContent); })); await shot('tac-ayar', '#shDecor');
    await ev(`closeSheets()`); ok(await ev(`calc().cut.tacp.rows.length`) > 1, nm + ': tac kəsimi');
    // 3) 3D
    await ev(`(ui.scope = 'all', mark3D(), setTab('3d'))`); await wait(2200);
    const C3 = `(() => { let a = 0, b = 0; if (V.root) V.root.traverse(o => { if (o.userData.gola) a++; if (o.userData.kdecor === 'tac') b++; }); return a + '|' + b; })()`; let n3 = ''; for (let i = 0; i < 40; i++) { n3 = await ev(C3); if (+n3.split('|')[1]) break; await wait(300); } ok(+n3.split('|')[0] > 5 && +n3.split('|')[1] > 1, nm + ': 3D-də gola / tac yoxdur ' + n3); await shot('3d');
    // 4) kəsim cədvəli
    const cut = await ev(`golaTableHTML(calc().cut) + tacTableHTML(calc().cut)`); ok(/Gola profil kəsimi/.test(cut) && /Bəzəkli tac kəsimi/.test(cut) && /45°/.test(cut), nm + ': kəsim cədvəli'); ok(/Gola profil/.test(await ev('csvText()')), nm + ': CSV');
    await ev(`setTab('kesim')`); await wait(500); ok(await pg.locator('#golaCut').count() === 1 && await pg.locator('#tacCut').count() === 1, nm + ': cədvəl Kəsim bölməsində yoxdur'); await fits('body', 'Kəsim'); if (OUT) { await pg.locator('#golaCut').scrollIntoViewIfNeeded(); await shot('kesim'); }
    // 5) tək şkaf: şaquli gola və tac
    await ev(`(() => { const p = E.normProject({ id: 'w1', cabinets: [E.normCabinet({ W: 1800, H: 2300, D: 600, doors: { type: 'hinged' }, sections: [{ shelves: 4 }, { shelves: 3 }] }, S)] }, S); projects.set('w1', p); ui.cur = 'w1'; ui.cab = 0; ui.all = false; ui.scope = 'one'; ui.pane = 'cab'; touchP(p); setTab('olcu'); __skaf.renderAll(); })()`); await wait(300);
    await click('[data-act="golaCab"][data-f="on"][data-v="1"]'); await wait(200); ok(await ev(`C().gv`) === 30 && await ev(`calc().cut.gola.rows.length`) > 0, nm + ': şaquli gola'); await click('[data-act="golaCab"][data-f="golaFin"][data-v="black"]'); await wait(100); ok(await ev(`C().handle.fin`) === 'black', nm + ': gola rəngi');
    await click('[data-act="tacSet"][data-k="tac.on"]'); await wait(100); await click('[data-act="tacSet"][data-k="tac.type"][data-v="mold"]'); await wait(100); await click('[data-act="tacSet"][data-k="tac.prof"][data-v="carved"]'); await wait(100);
    for (const s of ['sl', 'sr']) { await click(`[data-act="tacSet"][data-k="tac.${s}"]`); await wait(80); } ok(await ev(`C().trim.tac.sl && C().trim.tac.sr && C().trim.top === 100`), nm + ': tək şkafda tac ' + await ev(`JSON.stringify(C().trim)`));
    await pg.evaluate(() => { for (let e = document.querySelector('#tacCab'); e; e = e.parentElement) if (e.tagName === 'DETAILS') e.open = true; }); await fits('#tacCab, .golabox', 'tək şkaf ayarları'); if (OUT) await pg.evaluate(() => document.querySelector('#tacCab').scrollIntoView({ block: 'center' })); await shot('skaf-ayar'); await ev(`setTab('3d')`); await wait(1200); await shot('skaf-3d');
    await ev(`setTab('olcu')`); await wait(200); await click('[data-act="golaCab"][data-f="on"][data-v="0"]'); await wait(100); ok(!(await ev(`C().gv`)), nm + ': gola ləğvi');
    await ctx.close();
  }));
  await br.close(); console.log('gola-tac ekran: ' + (bad.length ? bad.length + ' problem\n' + [...new Set(bad)].join('\n') : 'problem yoxdur')); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
