// Canlı göstər: Firebase ayarının tanınması, linkdəki qısa formanın geri açılması, otaq kodları və bazanın qaydaları
global.window = globalThis;
require('../www/js/live.js');
const L = window.SkafLive, fs = require('fs'), path = require('path');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('■ canlı:', m); } };
const js = `const firebaseConfig = {
  apiKey: "AIzaSyD-xxxxxxxx_yyy",
  authDomain: "skaf-sex.firebaseapp.com",
  databaseURL: "https://skaf-sex-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "skaf-sex",
  storageBucket: "skaf-sex.appspot.com",
  appId: "1:123:web:abc"
};`;
const c = L.parseCfg(js);
ok(c && c.apiKey === 'AIzaSyD-xxxxxxxx_yyy' && c.projectId === 'skaf-sex' && c.databaseURL.endsWith('firebasedatabase.app') && c.appId === '1:123:web:abc', 'JS formasında ayar tanınmadı');
ok(L.parseCfg(JSON.stringify({ apiKey: 'k', projectId: 'p' })).databaseURL === 'https://p-default-rtdb.firebaseio.com', 'databaseURL olmayanda standart ünvan');
ok(L.parseCfg('salam') === null && L.parseCfg('{ "apiKey": "k" }') === null, 'natamam ayar qəbul olundu');
ok(L.parseCfg('{"apiKey":"k","projectId":"p","databaseURL":"javascript:alert(1)"}') === null, 'yanlış databaseURL qəbul olundu');
const d = L.decCfg(L.encCfg(c));
ok(d && ['apiKey', 'projectId', 'databaseURL', 'appId', 'authDomain'].every(k => d[k] === c[k]), 'linkdəki forma geri açılmır');
ok(L.decCfg('!!!') === null && L.decCfg('') === null, 'korlanmış link qəbul olundu');
ok(/^[A-Za-z0-9_-]+$/.test(L.encCfg(c)), 'linkdə URL-ə yararsız simvol');
const ids = new Set(); for (let i = 0; i < 2000; i++) { const r = L.rid(12); ok(/^[a-z0-9]{12}$/.test(r), 'otaq kodu formatı ' + r); ids.add(r); }
ok(ids.size === 2000, 'otaq kodu təkrarlandı');
// app.js-dəki link yoxlaması ilə eyni format: ?live=… 10–20 simvol
ok(/^[a-z0-9]{10,20}$/.test(L.rid(12)) && /^[a-z0-9]{8,20}$/.test(L.rid(10)), 'otaq/qonaq kodu yoxlamaya uymur');
const R = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'database.rules.json'), 'utf8')).rules.rooms.$room;
ok(/auth != null/.test(R['.read']) && /host\/uid/.test(R['.write']) && R.g && R.sg, 'bazanın qaydaları natamamdır');
const app = fs.readFileSync(path.join(__dirname, '..', 'www', 'js', 'app.js'), 'utf8');
ok(/delete o\.price/.test(app) && /function liveSanS\(\) \{ return E\.liveSafeSettings\(S\); \}/.test(app), 'müştəriyə gedən məlumatdan qiymətlər silinmir');
{ const E = require('../www/js/engine.js'), S = E.normSettings({ laborPct: 37 }); S.materials[0].price = 98765; S.qaliq = { items: [{ id: 'Q-0001', src: 'Müştəri' }] };
  const o = E.liveSafeSettings(S); ok(!('laborPct' in o) && !('qaliq' in o) && o.materials[0].price === 0, 'liveSafeSettings qiyməti / anbarı saxlayır'); }
ok(fs.readFileSync(path.join(__dirname, '..', 'www', 'sw.js'), 'utf8').includes("'js/live.js'"), 'live.js keşdə yoxdur');
// keş: proqramın faylları əvvəlcə internetdən (yoxsa web.app-də köhnə versiya ilişib qalır)
{ const sw = fs.readFileSync(path.join(__dirname, '..', 'www', 'sw.js'), 'utf8');
  ok(/network-first/.test(sw) && /fetch\(e\.request, \{ cache: 'no-store' \}\)\.then\(put\)\.catch/.test(sw), 'sw.js proqram fayllarını keşdən verir (yeniləmə gəlməz)');
  ok(/controllerchange/.test(app), 'yeni versiya gələndə səhifə yenilənmir'); }
console.log(bad ? 'canlı göstər: ' + bad + ' problem' : 'canlı göstər: problem yoxdur');
process.exitCode = bad ? 1 : 0;
