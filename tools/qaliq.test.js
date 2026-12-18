// Qalıq anbarı (app.js): rezerv, eninə teksturalı qalığın əl xəritəsində qalması, Q nömrə toqquşması, ERP açarı yalnız https ilə.
// Həmçinin: DXF mətnində Azərbaycan hərfləri (engine.js) və serve.js səhv % simvolunda dayanmır.
// app.js brauzer kodudur — lazım olan funksiyalar mənbədən kəsilib vm-də kiçik əvəzlərlə işlədilir.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), http = require('http'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), SRC = fs.readFileSync(process.env.APP_JS || path.join(ROOT, 'www/js/app.js'), 'utf8').split('\n');
function grab(name) {
  const re = new RegExp('^(async )?(function ' + name + '\\(|const ' + name + ' =)'), i = SRC.findIndex(l => re.test(l));
  if (i < 0) throw new Error('app.js-də tapılmadı: ' + name);
  if (/^const /.test(SRC[i]) && /;\s*(\/\/.*)?$/.test(SRC[i])) return SRC[i];
  const bal = l => (l.match(/\{/g) || []).length - (l.match(/\}/g) || []).length;
  let j = i, b = bal(SRC[i]); while (b > 0) b += bal(SRC[++j]); return SRC.slice(i, j + 1).join('\n');
}
const opt = name => { try { return grab(name); } catch (e) { return ''; } };
const NAMES = ['qStock', 'qNorm', 'qFirstOn', 'qPool', 'QRES_DAYS', 'qResOld', 'qResOther', 'qReserve', 'xCfg', 'xOrs', 'xCollides', 'xFindSpot', 'xSync', 'QS', 'QDK', 'qDirty', 'qSync', 'qPush', 'erpSafe'];
const code = NAMES.map(n => ['QRES_DAYS', 'qResOld', 'qResOther', 'qReserve', 'qPush', 'erpSafe'].includes(n) ? opt(n) : grab(n)).join('\n')
  + '\n;({ qPool, xSync, qSync, qStock, QS, ' + ['qReserve', 'qPush', 'erpSafe'].map(n => `${n}: typeof ${n} === 'function' ? ${n} : null`).join(', ') + ' })';
function sandbox(over) {
  const store = {}, toasts = [];
  const ctx = Object.assign({
    S: { materials: [], qaliq: { seq: 0, items: [] } }, projects: new Map(), mapLay: null, mapNests: null, REV: 0, LIVE_Q: false, VIEW_Q: false,
    Cloud: { sDirty: false }, LS: { get: k => store[k] ? JSON.parse(store[k]) : null, set: (k, v) => { store[k] = JSON.stringify(v); } },
    today: () => '2026-12-18', toast: m => toasts.push(m), saveLocal() {}, scheduleFlush() {}, qRefresh() {}, touchS() {},
    mapOpts: () => ({ kerf: 4, trim: 10, rot: true, tex: false, texdir: 'h', yon: 'auto', mode: 'auto' }),
    erpCfg: () => ({ url: '', key: '' }), erpFetch: async () => ({ items: [] }), setTimeout: () => 0, clearTimeout() {}, console, Date, Math, JSON, String, Object, Array, Set, Map, Number, Promise, URL, RegExp,
  }, over || {});
  ctx.P = () => ctx.cur; ctx.toasts = toasts; ctx.store = store;
  vm.createContext(ctx); ctx.api = vm.runInContext(code, ctx); return ctx;
}
const MAT = { id: 'm1', name: 'LDSP Ağ', t: 18, L: 2800, W: 2070, grain: false };
const item = (id, o) => Object.assign({ id, mat: 'm1', matName: 'LDSP Ağ', t: 18, L: 1200, W: 800, date: '2026-12-01' }, o || {});
let ok = 0; const t = (name, fn) => Promise.resolve().then(fn).then(() => { ok++; }, e => { console.error('✗ ' + name + '\n  ' + e.message); process.exitCode = 1; });

(async () => {
  // 1. rezerv: başqa sifarişə ayrılmış qalıq bu sifarişin hovuzuna düşmür
  await t('rezerv qPool', () => {
    const c = sandbox(); c.cur = { id: 'pB', customer: { name: 'B' }, cabinets: [] };
    c.S.qaliq.items = [item('Q-0001', { res: 'pA', resAt: '2026-12-17' }), item('Q-0002', { res: 'pA', resAt: '2026-10-01' }), item('Q-0003', { res: 'pB', resAt: '2026-12-17' }), item('Q-0004')];
    const ids = c.api.qPool(MAT).map(i => i.id).sort().join(',');
    assert.strictEqual(ids, 'Q-0002,Q-0003,Q-0004', 'başqa sifarişə təzə ayrılan qalıq (Q-0001) götürülməməli, köhnə rezerv (Q-0002) bitməli: ' + ids);
  });
  await t('rezerv qReserve', () => {
    const c = sandbox(); assert.ok(c.api.qReserve, 'qReserve yoxdur — qalıq xəritəyə düşəndə sifarişə ayrılmır');
    c.cur = { id: 'pA', customer: { name: 'Əli' }, cabinets: [] };
    c.S.qaliq.items = [item('Q-0001'), item('Q-0002', { res: 'pA', resAt: '2026-12-10' }), item('Q-0003', { used: '2026-12-01' })];
    c.mapLay = [{ boards: [{ q: { id: 'Q-0001' }, pieces: [] }, { pieces: [] }] }];
    c.api.qReserve();
    const [a, b] = c.S.qaliq.items;
    assert.strictEqual(a.res, 'pA'); assert.strictEqual(a.resAt, '2026-12-18'); assert.strictEqual(a.resName, 'Əli');
    assert.ok(!b.res, 'xəritədən çıxan qalığın rezervi açılmalı');
    assert.deepStrictEqual(Object.keys(c.LS.get('skaf.qdirty')).sort(), ['Q-0001', 'Q-0002'], 'dəyişən qalıqlar ERP-yə göndərilməli');
    const before = JSON.stringify(c.S.qaliq.items); c.store['skaf.qdirty'] = '{}'; c.api.qReserve();
    assert.strictEqual(JSON.stringify(c.S.qaliq.items), before); assert.strictEqual(c.store['skaf.qdirty'], '{}', 'ikinci dəfə heç nə dəyişməməli (sonsuz sinxron olmasın)');
  });
  // 2. eninə teksturalı (g:'W') qalıq əl ilə düzəldilmiş xəritədə qalır
  await t('xSync eninə tekstura', () => {
    const c = sandbox(), M = Object.assign({}, MAT, { grain: true });
    c.cur = { id: 'pA', customer: { name: 'A' }, cabinets: [] }; c.S.qaliq.items = [item('Q-0009', { L: 1000, W: 700, g: 'W' })];
    const L = { mat: M, over: [] }, g = { rows: [{ no: 1, qty: 1, cL: 600, cW: 400 }] };
    const saved = [{ q: { id: 'Q-0009', L: 1000, W: 700, g: 'W' }, pieces: [{ n: 1, k: 0, x: 0, y: 0, w: 400, h: 600, r: 1 }] }];
    const out = c.api.xSync(L, saved, g);
    assert.strictEqual(out.length, 1, 'bir lövhə qalmalı, ' + out.length + ' oldu');
    assert.ok(out[0].q && out[0].q.id === 'Q-0009', 'qalıq lövhəsi xəritədən düşdü');
    assert.deepStrictEqual([out[0].pieces[0].x, out[0].pieces[0].y, out[0].pieces[0].w, out[0].pieces[0].h], [0, 0, 400, 600], 'parça əl ilə qoyulduğu yerdə qalmalı');
  });
  // 3. Q nömrəsi: başqa cihaz eyni nömrəni ERP-yə yazıbsa, yeni qalıq növbəti nömrəni alır
  await t('Q nömrə toqquşması', async () => {
    const posted = []; const srv = [item('Q-0005', { pid: 'pX', src: 'başqa cihaz' }), item('Q-0004')];
    const c = sandbox({ erpCfg: () => ({ url: 'https://erp.example', key: 'k' }), erpFetch: async (q, o) => { if (o && o.body) posted.push(...JSON.parse(o.body).items); return { items: srv.concat(posted.map(x => Object.assign({}, x))) }; } });
    c.cur = { id: 'pA', customer: { name: 'A' }, cabinets: [] };
    c.S.qaliq = { seq: 5, erp: 1, items: [item('Q-0004'), item('Q-0005', { nw: 1, pid: 'pA', src: 'bu cihaz' })] };
    c.store['skaf.qdirty'] = JSON.stringify({ 'Q-0005': 111 });
    await c.api.qSync(true);
    assert.deepStrictEqual(posted.map(x => x.id), ['Q-0006'], 'yeni qalıq Q-0005 kimi göndərildi, başqa cihazın qalığını əzəcək: ' + posted.map(x => x.id));
    assert.ok(!('nw' in posted[0]), 'daxili nw işarəsi ERP-yə getməməli');
    const ids = c.S.qaliq.items.map(i => i.id + ':' + (i.src || '')).sort();
    assert.ok(ids.includes('Q-0005:başqa cihaz') && ids.includes('Q-0006:bu cihaz'), 'hər iki qalıq anbarda olmalı: ' + ids);
    assert.ok(c.S.qaliq.items.every(i => !i.nw)); assert.strictEqual(c.S.qaliq.seq, 6);
    assert.ok(c.toasts.some(m => /Q-0005 → Q-0006/.test(m)), 'istifadəçiyə nömrə dəyişikliyi deyilməli');
  });
  await t('Q nömrə: öz göndərişi təkrar sayılmır', async () => {
    const posted = []; const mine = item('Q-0007', { pid: 'pA', pos: 'm1:0:1:1:1:1', src: 'A' });
    const c = sandbox({ erpCfg: () => ({ url: 'https://erp.example', key: 'k' }), erpFetch: async (q, o) => { if (o && o.body) posted.push(...JSON.parse(o.body).items); return { items: [Object.assign({}, mine)] }; } });
    c.cur = { id: 'pA', customer: { name: 'A' }, cabinets: [] };
    c.S.qaliq = { seq: 7, erp: 1, items: [Object.assign({ nw: 1 }, mine)] }; c.store['skaf.qdirty'] = JSON.stringify({ 'Q-0007': 5 });
    await c.api.qSync(true);
    assert.deepStrictEqual(posted.map(x => x.id), ['Q-0007']);
  });
  await t('rezerv ERP sinxronundan sonra qalır', async () => {
    const c = sandbox({ erpCfg: () => ({ url: 'https://erp.example', key: 'k' }), erpFetch: async () => ({ items: [item('Q-0001')] }) });
    c.cur = { id: 'pA', customer: { name: 'A' }, cabinets: [] };
    c.S.qaliq = { seq: 1, erp: 1, items: [item('Q-0001', { res: 'pB', resAt: '2026-12-18', resName: 'B' })] };
    await c.api.qSync(true);
    assert.strictEqual(c.S.qaliq.items[0].res, 'pB', 'köhnə ERP rezerv sahəsini qaytarmayanda yerli rezerv itməməli');
  });
  // ERP açarı açıq http ilə getmir
  await t('erpSafe', () => {
    const f = sandbox().api.erpSafe; assert.ok(f, 'erpSafe yoxdur — açar http ilə gedir');
    ['https://erp.example.az', 'http://localhost:8080', 'http://192.168.1.20', 'http://10.0.0.5', 'http://172.20.1.1', 'http://ofis.local'].forEach(u => assert.ok(f(u), u));
    ['http://erp.example.az', 'http://8.8.8.8', 'http://172.32.0.1', 'ftp://x', 'nonsense'].forEach(u => assert.ok(!f(u), u));
  });
  // DXF: Azərbaycan hərfləri pozulmur, fayl tam ASCII
  await t('DXF mətni', () => {
    const E = require(path.join(ROOT, 'www/js/engine.js'));
    const S = E.normSettings(null), pr = E.normProject({ name: 'T', cabinets: [] }, S);
    pr.cabinets.push(E.newCabinet && E.newCabinet('wardrobe', S) || pr.cabinets[0]);
    const pj = E.normProject(pr, S); if (pj.cabinets[0]) pj.cabinets[0].name = 'Şkaf ərzaq';
    const dx = E.dxfExport(pj, S, 'parts');
    assert.ok(/\$DWGCODEPAGE\r\n3\r\nANSI_1252/.test(dx), 'kod səhifəsi başlıqda yoxdur');
    assert.ok(/^[\x00-\x7F]*$/.test(dx), 'DXF-də ASCII olmayan simvol qalıb');
    assert.ok(dx.includes('2. \\U+00DCst panel') && dx.includes('A\\U+011F'), 'ü ğ hərfləri \\U+XXXX kimi yazılmayıb');
  });
  // serve.js: səhv % simvolu serveri dayandırmır
  await t('serve.js', () => new Promise((res, rej) => {
    const port = 20000 + Math.floor(Math.random() * 20000), ch = cp.spawn(process.execPath, [path.join(ROOT, 'serve.js')], { env: Object.assign({}, process.env, { PORT: port }), stdio: ['ignore', 'pipe', 'pipe'] });
    let err = ''; ch.stderr.on('data', d => { err += d; });
    const get = (u, cb) => http.get({ host: '127.0.0.1', port, path: u }, r => { r.resume(); cb(null, r.statusCode); }).on('error', e => cb(e));
    const done = e => { ch.kill(); e ? rej(e) : res(); };
    ch.stdout.once('data', () => get('/%E0%A4%A', (e, s1) => { if (e) return done(e); setTimeout(() => get('/index.html', (e2, s2) => {
      if (e2) return done(new Error('server dayandı: ' + err.split('\n')[0])); try { assert.strictEqual(s1, 400); assert.strictEqual(s2, 200); done(); } catch (x) { done(x); } }), 150); }));
    setTimeout(() => done(new Error('server başlamadı')), 5000);
  }));
  // electron: xaricə yalnız http(s)/mailto/tel
  await t('electron openExternal', () => {
    const m = fs.readFileSync(path.join(ROOT, 'electron/main.js'), 'utf8');
    assert.ok(/setWindowOpenHandler\(\(\{ url \}\) => \{ if \(\/\^\(https\?:\|mailto:\|tel:\)\/i\.test\(url\)\) shell\.openExternal/.test(m), 'openExternal sxem yoxlamadan çağırılır');
  });
  if (!process.exitCode) console.log('qalıq: hamısı qaydasındadır (' + ok + ')');
})();
