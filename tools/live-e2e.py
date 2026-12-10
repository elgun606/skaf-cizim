# Canlı göstər — iki brauzer səhifəsi ilə tam yoxlama (usta + müştəri). Firebase əvəzinə tools/fakefb.js işlənir,
# səs real WebRTC ilə (saxta mikrofon) qoşulur. İşə salmaq: python3 tools/live-e2e.py  (playwright + chrome lazımdır)
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 5231
srv = subprocess.Popen(['node', os.path.join(ROOT, 'serve.js')], env=dict(os.environ, PORT=str(PORT)), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
BASE = 'http://localhost:%d/index.html' % PORT
CFG = {"apiKey": "AIzaTEST", "projectId": "skaf-test", "databaseURL": "https://skaf-test-default-rtdb.firebaseio.com", "appId": "1:2:web:3"}
bad = []
def ok(c, m):
    if not c: bad.append(m); print('■ canlı (brauzer):', m)
errs = []
try:
  with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
    ctx = br.new_context(viewport={'width': 1400, 'height': 900}, permissions=['microphone'])
    ctx.add_init_script(path=os.path.join(ROOT, 'tools', 'fakefb.js'))
    ctx.route('**/fonts.g*/**', lambda r: r.abort())
    def page(tag, w=1400, h=900):
        p = ctx.new_page(); p.set_viewport_size({'width': w, 'height': h}); p.on('pageerror', lambda e: errs.append(tag + ': ' + str(e))); return p
    # Firebase Hosting-dən açılanda ayar /__/firebase/init.json-dan özü götürülür
    ctxA = br.new_context(viewport={'width': 1200, 'height': 800}); ctxA.add_init_script(path=os.path.join(ROOT, 'tools', 'fakefb.js'))
    A = ctxA.new_page(); A.on('pageerror', lambda e: errs.append('avto: ' + str(e))); A.route('**/__/firebase/init.json', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(dict(CFG, projectId='skaf-avto'))))
    A.goto(BASE); A.wait_for_timeout(1200); A.click('#liveBtn'); A.wait_for_timeout(800)
    ok(A.locator('[data-act=liveStart]').count() == 1 and A.evaluate("__skaf.P() && JSON.parse(localStorage.getItem('skafcizim.settings.v1')||'{}').live.cfg.projectId") == 'skaf-avto', 'ayar avtomatik götürülmədi')
    ctxA.close()
    H = page('usta')
    H.goto(BASE); H.wait_for_timeout(1500)
    H.evaluate("()=>{const p=__skaf.P(); p.price.agreed=987654; p.customer.phone='+994 50 111 22 33'; p.customer.note='gizli qeyd';}")
    H.click('#liveBtn'); H.wait_for_timeout(200)
    H.fill('#liveCfgIn', 'salam'); H.click('[data-act=liveSave]'); H.wait_for_timeout(200)
    ok('tanınmadı' in H.inner_text('#livePanel'), 'səhv ayarda xəbərdarlıq yoxdur')
    H.fill('#liveCfgIn', 'const firebaseConfig = ' + json.dumps(CFG)); H.click('[data-act=liveSave]'); H.wait_for_timeout(200)
    H.click('[data-act=liveStart]'); H.wait_for_timeout(1200)
    link = H.input_value('#liveLink'); ok(link.startswith('https://skaf-test.web.app/?live='), 'link ünvanı: ' + link[:60])
    q = link[link.index('?'):]
    G = page('müştəri', 420, 860)
    G.add_init_script("window.__lsw=0; const o=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ if(/^skafcizim/.test(k)) window.__lsw++; return o.call(this,k,v); }")
    G.goto(BASE + q); G.wait_for_timeout(2000)
    ok(G.locator('[data-act=lgJoin]').count() == 1, 'müştəridə qoşul düyməsi yoxdur')
    G.click('[data-act=lgJoin]'); G.wait_for_timeout(3500)
    ok('Səs var' in H.inner_text('#livePanel'), 'ustada səs qoşulmadı: ' + H.inner_text('#livePanel')[-120:])
    ok('Səs var' in G.inner_text('#liveBar'), 'müştəridə səs qoşulmadı')
    # səs həqiqətən iki tərəfə axır (baytlar) və səviyyə göstəriciləri tərpənir
    ST = "async()=>{let i=0,o=0;for(const pc of (window.__livePcs||[])){(await pc.getStats()).forEach(x=>{if(x.kind==='audio'&&x.type==='inbound-rtp')i+=x.bytesReceived||0;if(x.kind==='audio'&&x.type==='outbound-rtp')o+=x.bytesSent||0;});}return [i,o];}"
    hi, ho = H.evaluate(ST); gi, go = G.evaluate(ST)
    ok(hi > 2000 and ho > 2000 and gi > 2000 and go > 2000, 'səs bir tərəfə axmır: usta %s/%s, müştəri %s/%s' % (hi, ho, gi, go))
    lv = max(float(H.evaluate("parseFloat(document.getElementById('liveLvl').style.width)||0")) for _ in range(8) if not H.wait_for_timeout(150))
    ok(lv > 0, 'ustanın mikrofon zolağı tərpənmir')
    gl = max(float(G.evaluate("parseFloat((document.getElementById('lgLvl')||{style:{}}).style.width)||0")) for _ in range(8) if not G.wait_for_timeout(150))
    ok(gl > 0, 'müştəridə ustanın səs zolağı tərpənmir')
    # çizim və görünüş eynidir
    same = lambda: G.evaluate("JSON.stringify(__skaf.P().cabinets.map(c=>[c.W,c.H,c.D]))") == H.evaluate("JSON.stringify(__skaf.P().cabinets.map(c=>[c.W,c.H,c.D]))")
    ok(same(), 'müştəridə çizim fərqlidir')
    H.click('[data-tab=olcu]'); H.wait_for_timeout(300)
    i = H.locator('input[data-k="c.W"], input[data-k="c.gen.W"]').first; i.fill('1234'); i.press('Enter'); H.wait_for_timeout(1500)
    ok(same(), 'ölçü dəyişəndə müştəridə dəyişmədi')
    H.click('[data-door=open]'); H.wait_for_timeout(700); ok(G.evaluate("__skaf.ui().door") == 'open', 'qapı rejimi getmədi')
    # məxfilik: qiymət, telefon, qeyd müştəriyə getmir
    gp = G.evaluate("JSON.stringify(__skaf.P())"); ok('987654' not in gp and '111 22 33' not in gp and 'gizli qeyd' not in gp, 'müştəriyə qiymət/telefon/qeyd getdi')
    tree = json.dumps(G.evaluate("__fbTree()")); ok('987654' not in tree and '111 22 33' not in tree, 'bazada qiymət/telefon var')
    ok(G.evaluate("window.__lsw") == 0, 'müştərinin cihazına layihə yazıldı')
    # müştəri öz baxışına keçir, sonra ustanınkına qayıdır
    G.click('[data-act=view-front]'); G.wait_for_timeout(300); ok(G.locator('[data-act=lgFollow]').count() == 1, 'ustanın görünüşü düyməsi çıxmadı')
    H.click('[data-tab="3d"]'); H.wait_for_timeout(1500)
    H.mouse.move(900, 450); H.mouse.down(); H.mouse.move(700, 400, steps=8); H.mouse.up(); H.wait_for_timeout(800)
    G.click('[data-act=lgFollow]'); G.wait_for_timeout(1500)
    hc = H.evaluate("(()=>{const t=__skaf.V().ctl.target;return [t.x,t.y,t.z]})()"); gc = G.evaluate("(()=>{const t=__skaf.V().ctl.target;return [t.x,t.y,t.z]})()")
    ok(max(abs(a - b) for a, b in zip(hc, gc)) < 5, 'müştərinin kamerası ustanınkına qayıtmadı %s %s' % (hc, gc))
    # ikinci müştəri mikrofonsuz; birinci səhifəni yeniləyir
    G2 = page('müştəri2', 800, 600); G2.goto(BASE + q); G2.wait_for_timeout(1500); G2.click('[data-act=lgJoinMute]'); G2.wait_for_timeout(3000)
    ok('2 nəfər' in H.inner_text('#livePanel'), 'iki müştəri görünmür')
    ok('Qoşulanlar:' in H.inner_text('#livePanel') and 'kompüter' in H.inner_text('#livePanel'), 'ustada qoşulan cihazlar görünmür')
    ok(G2.locator('[data-act=lgMic]').count() == 0, 'mikrofonsuz müştəridə mikrofon düyməsi var')
    G.reload(); G.wait_for_timeout(1500); G.click('[data-act=lgJoin]'); G.wait_for_timeout(3500)
    ok('Səs var' in G.inner_text('#liveBar'), 'yenilənmiş müştəri səsə qoşulmadı')
    H.click('[data-act=liveMute]'); H.wait_for_timeout(200); ok('Səsi aç' in H.inner_text('#livePanel'), 'səsi bağla işləmir')
    H.click('[data-act=liveEnd]'); H.wait_for_timeout(1200)
    ok('Bitdi' in G.inner_text('#liveBar'), 'bitəndə müştəriyə xəbər getmədi')
    ok(not H.evaluate("JSON.stringify(__fbTree().rooms||{})").count('host'), 'otaq bazadan silinmədi')
    G3 = page('köhnə link', 420, 860); G3.goto(BASE + q); G3.wait_for_timeout(1500)
    ok('artıq bitib' in G3.inner_text('#liveGate'), 'köhnə linkdə xəbərdarlıq yoxdur')
    G4 = page('korlanmış link', 420, 860); G4.goto(BASE + '?live=abcdefghij#xxx'); G4.wait_for_timeout(1200)
    ok('natamamdır' in G4.inner_text('#liveGate'), 'korlanmış linkdə xəbərdarlıq yoxdur')
    br.close()
finally:
  srv.terminate()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('canlı göstər (brauzer): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
sys.exit(1 if bad else 0)
