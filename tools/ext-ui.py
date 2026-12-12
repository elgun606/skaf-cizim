# Çertyojda seçilmiş detalın kənarlarında «+»: toxun — addım (5 sm), çək — istənilən qədər; yan panel, rəf, qapı
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ kənar + (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1400, 'height': 1000}, has_touch=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("(()=>{const p=__skaf.P();p.cabinets.push(Engine.newCabinet('hinged',__skaf.S()));__skaf.ui().cab=p.cabinets.length-1;__skaf.ui().sketch=false;__skaf.renderAll()})()"); pg.wait_for_timeout(600)
    ext = lambda k: ((json.loads(pg.evaluate("JSON.stringify(__skaf.C().mods||{})")).get(k) or {}).get('ext') or {})
    def H(k): return pg.evaluate("(k)=>{const e=document.querySelector('#front .exth[data-ext=\"'+k+'\"]');if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", k)
    def ev(kind, x, y): pg.evaluate("([k,x,y])=>{const el=document.elementFromPoint(x,y)||document.body;el.dispatchEvent(new PointerEvent(k,{pointerType:'touch',pointerId:9,clientX:x,clientY:y,bubbles:true,cancelable:true,isPrimary:true}))}", [kind, x, y])
    def tap(k):
        x, y = H(k); ev('pointerdown', x, y); ev('pointerup', x, y); pg.wait_for_timeout(250)
    def drag(k, dx, dy):
        x, y = H(k); ev('pointerdown', x, y)
        for j in range(1, 7): ev('pointermove', x + dx * j / 6, y + dy * j / 6); pg.wait_for_timeout(40)
        ev('pointerup', x + dx, y + dy); pg.wait_for_timeout(300)
    K = lambda: pg.evaluate("__skaf.front().k")
    # yan panel: yalnız üst/alt (qalınlıq tərəfi yoxdur)
    pg.evaluate("(()=>{__skaf.ui().part='side:L';drawFront()})()"); pg.wait_for_timeout(400)   # çertyojdakı işarələr (vərəqə bağlı — örtülmür)
    sides = pg.evaluate("[...document.querySelectorAll('#front .exth')].map(e=>e.dataset.ext).sort().join(',')")
    ok(sides == 'y0,y1', 'yan panelin «+» işarələri: %s' % sides)
    L0 = pg.evaluate("partInfo().p.L")
    tap('y1'); ok(ext('side:L') == {'y1': 50} and abs(pg.evaluate("partInfo().p.L") - L0 - 50) < 0.6, 'toxunuş +5 sm etmədi: %s' % ext('side:L'))
    tap('y1'); ok(ext('side:L') == {'y1': 100}, 'ikinci toxunuş +10 sm etmədi: %s' % ext('side:L'))
    ok('+100' in pg.inner_text('#front'), 'çertyojda dəyişiklik yazılmadı')
    drag('y0', 0, 40 * K()); e = ext('side:L')
    ok(e.get('y0') == 40 and e.get('y1') == 100, 'aşağı çəkmək 4 sm uzatmadı: %s' % e)
    drag('y0', 0, -60 * K()); ok(ext('side:L').get('y0') == -20, 'yuxarı çəkmək qısaltmadı: %s' % ext('side:L'))
    # iki dəfə tez toxunmaq bölməni bölmür
    n0 = pg.evaluate("__skaf.C().sections.length"); tap('y1'); tap('y1')
    ok(pg.evaluate("__skaf.C().sections.length") == n0, '«+» işarəsinə iki toxunuş bölməni böldü')
    # detalı yox edəcək qədər çəkmək olmur
    drag('y1', 0, 5000); ok(pg.evaluate("partInfo().p.L") > 20 and ext('side:L').get('y1', 0) > -(L0 - 20), 'detal yox oldu və ya səhv dəyər yazıldı: %s' % ext('side:L'))
    inb = pg.evaluate("(()=>{const s=document.querySelector('#front svg'),W=s.viewBox.baseVal.width,H=s.viewBox.baseVal.height;return [...document.querySelectorAll('#front .exth')].every(g=>{const m=/translate\\(([-\\d.]+),([-\\d.]+)\\)/.exec(g.getAttribute('transform'));return m&&+m[1]>=15&&+m[1]<=W-15&&+m[2]>=15&&+m[2]<=H-15})})()")
    ok(inb, '«+» işarəsi çertyojdan kənara çıxdı')
    # addım 10 sm
    pg.evaluate("openPart('side:L')"); pg.wait_for_timeout(400)
    pg.evaluate("(()=>{const b=[...document.querySelectorAll('#partBody [data-act=ptab]')].find(x=>x.dataset.v==='Kənarlar');b&&b.click()})()"); pg.wait_for_timeout(200)
    pg.click('#partBody [data-act=extStep][data-v="100"]'); pg.wait_for_timeout(200)
    pg.evaluate("closeSheets()"); pg.evaluate("(()=>{__skaf.ui().part='side:L';drawFront()})()"); pg.wait_for_timeout(300)
    v0 = ext('side:L').get('y0', 0); tap('y0'); ok(ext('side:L').get('y0') == v0 + 100, 'addım 10 sm işləmədi')
    # rəf: sol/sağ
    sk = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.find(p=>p.name==='Rəf').key")
    pg.evaluate("(k)=>{__skaf.ui().part=k;drawFront()}", sk); pg.wait_for_timeout(400)
    ok(pg.evaluate("[...document.querySelectorAll('#front .exth')].map(e=>e.dataset.ext).sort().join(',')") == 'x0,x1', 'rəfin «+» işarələri səhvdir')
    pg.evaluate("__skaf.ui().extStep=50"); tap('x1'); ok(ext(sk) == {'x1': 50}, 'rəf sağa uzanmadı: %s' % ext(sk))
    drag('x0', -40 * K(), 0); ok(ext(sk).get('x0') == 40, 'rəfi sola çəkmək uzatmadı: %s' % ext(sk))
    Ls = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.find(p=>p.key===__skaf.ui().part).L")
    drag('x1', -3000, 0); e2 = ext(sk)
    ok(pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.find(p=>p.key===__skaf.ui().part).L") >= 20 and e2.get('x1', 0) + e2.get('x0', 0) > -(Ls - 20), 'rəfi yox edən dəyər yazıldı: %s' % e2)
    # qapı: 4 tərəf
    dk = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).doorsInfo[0].key")
    pg.evaluate("(k)=>{__skaf.ui().part=k;drawFront()}", dk); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.querySelectorAll('#front .exth').length") == 4, 'qapıda 4 «+» olmalıdır')
    tap('y1'); ok(ext(dk) == {'y1': 50}, 'qapı yuxarı uzanmadı: %s' % ext(dk))
    # vərəqədəki sxemdə «+»: 4 tərəf (yan panel: uzunluq və en), toxun və çək
    pg.evaluate("openPart('side:R')"); pg.wait_for_timeout(500)
    sk = pg.evaluate("[...document.querySelectorAll('#pSketch .eplus')].map(e=>e.dataset.ext).sort().join(',')")
    ok(sk == 'y0,y1,z0,z1', 'sxemdə «+» işarələri: %s' % sk)
    ok(pg.evaluate("document.querySelector('#pSketch .eplus[data-side=t]').dataset.ext") == 'z1' and 'Ön' in pg.inner_text('#pSketch .eplus[data-side=t]'), 'sxemin yuxarısı (ön tərəf) səhv tərəfə bağlıdır')
    def SB(k): return pg.evaluate("(k)=>{const e=document.querySelector('#pSketch .eplus[data-ext=\"'+k+'\"]');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,+e.dataset.k]}", k)
    x, y, ks = SB('z1'); ev('pointerdown', x, y); ev('pointerup', x, y); pg.wait_for_timeout(300)
    ok(ext('side:R') == {'z1': 50}, 'sxemdə toxunuş: %s' % ext('side:R'))
    x, y, ks = SB('y1'); side = pg.evaluate("document.querySelector('#pSketch .eplus[data-ext=\"y1\"]').dataset.side")
    dxp = {'r': 1, 'l': -1}.get(side, 0) * 150 * ks; dyp = {'t': -1, 'b': 1}.get(side, 0) * 150 * ks
    ev('pointerdown', x, y)
    for j in range(1, 7): ev('pointermove', x + dxp * j / 6, y + dyp * j / 6); pg.wait_for_timeout(40)
    ev('pointerup', x + dxp, y + dyp); pg.wait_for_timeout(300)
    ok(ext('side:R').get('y1') == 150, 'sxemdə çəkmək 15 sm uzatmadı: %s' % ext('side:R'))
    pg.set_viewport_size({'width': 820, 'height': 1180}); pg.wait_for_timeout(500); pg.evaluate("openPart('side:R')"); pg.wait_for_timeout(500)
    vis = pg.evaluate("[...document.querySelectorAll('#pSketch .eplus')].every(e=>{const r=e.getBoundingClientRect();const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return t===e||e.contains(t)})")
    ok(vis, 'planşetdə sxemdəki «+» işarələri görünmür/örtülüb')
    # vərəqə bağlananda işarələr itir
    pg.evaluate("(()=>{__skaf.ui().part=null;drawFront()})()"); pg.wait_for_timeout(300)
    ok(pg.locator('#front .exth').count() == 0, 'seçim bitəndə «+» qaldı')
    br.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('kənar + (brauzer): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
