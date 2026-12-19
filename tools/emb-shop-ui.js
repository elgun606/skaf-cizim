// Mağaza görünüşü (?emb=shop): axca.az iframe-də açır, layihəni postMessage ilə göndərir.
// İşə salma: node tools/emb-shop-ui.js  (www/ 8090-da, sınaq səhifəsi 8091-də öz-özünə qalxır)
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const WWW = path.join(__dirname, '..', 'www');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/json' };
const serve = (root, port) => http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(port);
const PARENT = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0">
<iframe id="f" src="http://localhost:8090/?emb=shop" style="width:900px;height:600px;border:0"></iframe>
<script src="http://localhost:8090/js/engine.js"></script><script>
window.LOG = []; const E = window.Engine;
addEventListener('message', e => { if (!e.data || e.data.t !== 'skaf') return; LOG.push(e.data.ev);
  if (e.data.ev === 'ready') { const S = E.normSettings({}); const c = E.normCabinet(E.newCabinet('truHollywood', S), S);
    document.getElementById('f').contentWindow.postMessage({ t: 'skaf', settings: S, project: { name: 'x', cabinets: [c] }, door: 'closed', dims: true }, 'http://localhost:8090'); } });
</script></body></html>`;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('■ mağaza görünüşü:', m); } };
(async () => {
  const s1 = serve(WWW, 8090), s2 = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(PARENT); }).listen(8091);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 920, height: 620 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await p.goto('http://localhost:8091/'); await p.waitForFunction(() => LOG.includes('shown'), null, { timeout: 30000 }).catch(() => {});
  ok((await p.evaluate(() => LOG)).join() === 'ready,shown', 'hazır → göstərildi ardıcıllığı: ' + await p.evaluate(() => LOG));
  const fr = p.frames().find(f => /emb=shop/.test(f.url()));
  const st = await fr.evaluate(() => ({ cls: document.body.className, warn: getComputedStyle(document.querySelector('#warn3dBtn') || document.body).display, gate: (document.querySelector('#liveGate') || {}).hidden, info: (document.querySelector('#vinfo') || {}).textContent || '' }));
  ok(/embshop/.test(st.cls) && /viewguest/.test(st.cls), 'rejim sinifləri: ' + st.cls);
  ok(st.warn === 'none', 'ustanın xəbərdarlıq düyməsi müştəriyə görünməməli');
  ok(st.gate === true, '«3D hazırlanır» pərdəsi qalxmalı');
  ok(/1400 × 1840 × 450/.test(st.info), 'ölçülər: ' + st.info);
  await p.evaluate(() => document.getElementById('f').contentWindow.postMessage({ t: 'skaf', door: 'open' }, 'http://localhost:8090'));
  await p.waitForTimeout(800);
  ok(await fr.evaluate(() => document.querySelector('[data-door=open]').getAttribute('aria-pressed')) === 'true', 'qapı «açıq» əmri');
  // başqa saytdan gələn mesaj qəbul olunmur
  const p2 = await b.newPage(); await p2.goto('http://localhost:8090/?emb=shop'); await p2.waitForTimeout(1500);
  ok(!(await p2.evaluate(() => document.body.classList.contains('embshop'))), 'iframe-siz açılanda mağaza rejimi olmamalı');
  ok(!errs.length, 'konsol xətaları: ' + errs.slice(0, 3).join(' | '));
  await b.close(); s1.close(); s2.close();
  console.log(bad ? `mağaza görünüşü: ${bad} problem` : 'mağaza görünüşü: problem yoxdur');
  process.exit(bad ? 1 : 0);
})();
