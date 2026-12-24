// «Layihələr» siyahısı (sifarişlər / yeni gələnlər / qaralamalar) və «Müştəri və sifariş» pəncərəsinin 4 bölməsi — uydurma məlumat, saxta ERP
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), APP = path.resolve(__dirname, '../www/js/app.js');
const OUT = process.env.OUT || '', bad = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■ layihələr:', m); } };
const O = (id, code, musteri, telefon, unvan, mehsul, status, slug, x) => Object.assign({ id, code, musteri, telefon, unvan, mehsul, status, slug, olcu_status: 'hazir', rev: 1, muqavile: '' }, x);
const ERP = [O(11, '1234', 'Leyla Həsənova', '+994501112233', 'Yasamal', 'Mətbəx', 'İstehsalda', 'istehsal', { muqavile: 'imzalandi' }), O(15, '1234-01', 'Leyla Həsənova', '050 111 22 33', 'Yasamal', 'Kupe şkaf', 'Yeni iş', 'yeni'),
  O(12, '5678', 'Rauf Əliyev', '+994552223344', 'Sumqayıt', 'Mətbəx', 'Hazırdır', 'hazir'), O(20, '9012', 'Nigar', '+994703334455', 'Xırdalan', 'TV stendi', 'Yeni iş', 'yeni', { olcu_status: 'gozleyir', rev: 0 })];
(async () => {
  const br = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [nm, vp] of [['desk', { width: 1366, height: 900 }], ['tel', { width: 390, height: 844 }]]) {
    const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: OUT ? 2 : 1 }), pg = await ctx.newPage(), saves = []; let old = false; pg.setDefaultTimeout(6000);
    pg.on('pageerror', e => bad.push('JS: ' + e.message)); const asks = []; pg.on('dialog', d => { asks.push(d.message()); d.accept(); });
    await pg.route('**/skaf_api.php**', r => {
      const u = new URL(r.request().url()), a = u.searchParams.get('a'), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h });
      const J = (o, s) => r.fulfill({ status: s || 200, headers: h, contentType: 'application/json', body: JSON.stringify(o) });
      if (a === 'stat') return old ? J({ ok: false, msg: 'naməlum' }, 404) : J({ ok: true, orders: ERP.filter(o => u.searchParams.get('ids').split(',').includes(String(o.id))) });
      if (a === 'orders') return J({ ok: true, orders: u.searchParams.get('f') === 'all' ? ERP : ERP.filter(o => o.olcu_status === 'gozleyir') });
      if (a === 'order') return J({ ok: true, order: ERP.find(o => o.id === +u.searchParams.get('id')) });
      if (a === 'variants') return J({ ok: true, link: 'https://x.test/b?i=1#k', variants: [{ no: 1, ad: 'Variant 1', at: '2026-12-20 10:00:00' }] });
      if (a === 'save') saves.push(JSON.parse(r.request().postData()));
      return J({ ok: true, rev: 2, projects: [], items: [] });
    });
    // tətbiqin daxili funksiyaları yalnız sınaq üçün açılır
    await pg.route('**/js/app.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(APP, 'utf8').replace('const E = window.Engine;', 'const E = window.Engine; window.__ev = s => eval(s);') }));
    await pg.route('**/fonts.g*/**', r => r.abort());
    await pg.addInitScript(() => localStorage.setItem('skaf.erp', JSON.stringify({ url: 'https://erp.test', key: 'k' })));
    await pg.goto('file://' + path.resolve(__dirname, '../www/index.html')); await pg.waitForTimeout(1200);
    await pg.evaluate(() => { for (const k of ['projects', 'ERPS', 'touchP', 'renderProjects', 'renderPList', 'closeSheets', 'goProject', 'newProject', 'erpStat']) window[k] = __ev(k); });
    await pg.evaluate(() => {
      projects.clear(); const S = __skaf.S(), mk = (id, erp, c, kinds, x) => { const p = Engine.normProject(Object.assign({ id, customer: c, erp, cabinets: kinds.map(k => Engine.newCabinet(k, S)) }, x), S); projects.set(id, p); touchP(p); return p; };
      mk('a1', { id: 11, code: '1234' }, { name: 'Leyla Həsənova', phone: '+994501112233', address: 'Yasamal' }, ['kupe', 'kupe'], { dueDate: '2027-01-15' });
      mk('a2', { id: 15, code: '1234-01' }, { name: 'Leyla', phone: '0501112233' }, ['kupe']); mk('b1', { id: 12, code: '5678' }, { name: 'Rauf Əliyev', phone: '+994552223344' }, ['kupe']);
      mk('d1', null, { name: '' }, ['kupe']); mk('e0', null, {}, []); __skaf.ui().cur = 'a1'; __skaf.renderAll();
    });
    const T = s => pg.innerText(s), shot = async n => { if (OUT) { await pg.waitForTimeout(250); await pg.screenshot({ path: OUT + '/' + nm + '-' + n + '.png' }); } };
    const W = async (s, m) => { const o = await pg.$$eval(s, (els) => els.filter(e => e.offsetParent && (e.scrollWidth > e.clientWidth + 2)).length); ok(!o, nm + ': ' + m + ' enə sığmır'); };
    // siyahı
    await pg.click('#btnProjects'); await pg.waitForTimeout(500);
    ok(/Sifarişlər\s*3/.test(await T('#pTabs')) && /Yeni gələnlər\s*1/.test(await T('#pTabs')) && /Qaralamalar\s*1/.test(await T('#pTabs')), nm + ': saylar ' + await T('#pTabs'));
    ok(await pg.locator('.pcu').count() === 2 && await pg.locator('.pcu').first().locator('.por').count() === 2, nm + ': 1234 və 1234-01 bir müştəridə deyil');
    ok((await T('.por.cur')).includes('İstehsalda'), nm + ': ERP statusu görünmür: ' + await T('.por.cur'));
    const seq = () => pg.$$eval('.por .pno', e => e.map(x => x.textContent).join()), s0 = await seq(); await shot('1'); await W('#projBody,#plist,.pcu', 'siyahı');
    await pg.evaluate(() => { touchP(projects.get('b1')); renderProjects(); }); ok(await seq() === s0, nm + ': redaktədən sonra sıra dəyişdi');
    await pg.click('#pChips [data-v=ready]'); ok(await seq() === '5678', nm + ': süzgəc ' + await seq()); await pg.click('#pChips [data-v=all]');
    for (const [q, r] of [['1234-01', '1234-01'], ['rauf', '5678'], ['552223344', '5678'], ['yasamal', '1234']]) { await pg.fill('#pSearch', q); ok((await seq()).split(',').includes(r), nm + ': axtarış «' + q + '» → ' + await seq()); } await pg.fill('#pSearch', '');
    await pg.click('#pTabs [data-v=new]'); ok((await T('#plist')).includes('Nigar') && !(await T('#plist')).includes('Rauf'), nm + ': yeni gələnlər'); await shot('2'); await W('#projBody', 'yeni gələnlər');
    // kopya nömrəni götürmür
    await pg.click('#pTabs [data-v=ord]'); await pg.click('[data-act=projMenu][data-id=a1]'); await pg.waitForTimeout(150); await pg.click('button:text-is("Kopyala"):visible'); await pg.waitForTimeout(250);
    const cp = await pg.evaluate(() => [...projects.values()].filter(p => p.from === '1234').map(p => [p.id, p.erp, p.customer.name])); ok(cp.length === 1 && cp[0][1] === null && cp[0][2] === 'Leyla Həsənova', nm + ': kopya ' + JSON.stringify(cp));
    ok(/1234 sifarişinin kopyası/.test(await T('#plist')), nm + ': kopya qaralamada deyil'); await shot('3'); await W('#projBody', 'qaralamalar');
    // kopyanı eyni nömrəyə bağlamaq: soruşur, köhnə qaralamaya keçir, heç nə silinmir
    await pg.click(`[data-act=draftBind][data-id="${cp[0][0]}"]`); await pg.waitForTimeout(500); await pg.click('#erpBody [data-act=erpF][data-v=all]'); await pg.waitForTimeout(500); asks.length = 0;
    await pg.click('#erpBody [data-act=erpOrder][data-id="11"]'); await pg.waitForTimeout(600);
    const l = await pg.evaluate(() => [...projects.values()].filter(p => !p.deleted && p.erp && p.erp.id === 11).map(p => p.id)); ok(asks.some(t => /artıq/.test(t)) && l.join() === cp[0][0] && await pg.evaluate(() => projects.get('a1').from === '1234' && !projects.get('a1').deleted), nm + ': təkrar bağlama ' + l + ' / ' + asks);
    // pəncərə
    await pg.evaluate(() => { closeSheets(); goProject('b1'); }); await pg.click('.top .ttl'); await pg.waitForTimeout(500);
    ok(/5678/.test(await T('#custHd')) && /Rauf/.test(await T('#custHd')), nm + ': başlıq'); await shot('4');
    await pg.fill('#f-cname', 'Rauf Ə.'); ok(await pg.evaluate(() => projects.get('b1').customer.name) === 'Rauf Ə.', nm + ': ad yazılmır');
    await pg.click('#custTabs [data-v=ord]'); ok(/Hazırdır/.test(await T('#custForm')) && await pg.locator('.osteps .on').count() === 1, nm + ': mərhələ'); await shot('5'); await W('#custForm,.osteps', 'sifariş');
    await pg.click('#custTabs [data-v=show]'); await pg.waitForTimeout(400); ok(/Variant 1/.test(await T('#custForm')), nm + ': variantlar'); await shot('6');
    await pg.click('#custTabs [data-v=shop]'); ok(await pg.locator('.otk').count() === 3, nm + ': sex addımları'); await shot('7'); await W('#custForm,#custTabs', 'sex');
    await pg.evaluate(() => { closeSheets(); goProject('a2'); }); await pg.click('.top .ttl'); await pg.waitForTimeout(300); ok(/1234/.test(await T('#custForm .coth')), nm + ': başqa sifariş'); await shot('8');
    // yeni layihə: boşdursa siyahıda yoxdur
    const n0 = await pg.evaluate(() => projects.size); await pg.evaluate(() => { newProject(); closeSheets(); newProject(); closeSheets(); }); ok(await pg.evaluate(() => projects.size) === n0 + 1, nm + ': hər «Yeni» boş layihə yaradır');
    await pg.click('#btnProjects'); await pg.click('#pTabs [data-v=dr]'); ok(!/Eskiz hələ yoxdur/.test(await T('#plist')), nm + ': boş layihə siyahıdadır');
    // köhnə ERP (stat yoxdur) ilə də işləyir
    old = true; await pg.evaluate(async () => { ERPS.m = {}; ERPS.at = 0; await erpStat(true); }); await pg.click('#pTabs [data-v=ord]'); ok(/Hazırdır/.test(await T('#plist')), nm + ': stat-sız ERP');
    // eyni nömrədə iki layihə: göstərir və ayırır
    await pg.evaluate(() => { const q = Engine.normProject(Engine.clone(projects.get('b1')), __skaf.S()); q.id = 'tw'; projects.set('tw', q); renderPList(); }); ok(await pg.locator('.ptw').count() === 2, nm + ': təkrar göstərilmir'); await shot('9'); await pg.click('[data-act=toDraft][data-id=tw]'); ok(await pg.locator('.ptw').count() === 0, nm + ': qaralamaya keçmir');
    await ctx.close();
  }
  await br.close(); console.log(bad.length ? '■ layihələr: ' + bad.length + ' problem\n' + bad.join('\n') : '✓ layihələr siyahısı və sifariş pəncərəsi'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('■', e.message); process.exit(1); });
