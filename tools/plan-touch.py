# Otaq planı — telefonda barmaqla çəkmə: təsadüfi toxunuş nöqtə qoymur, divar son nöqtədən sürüşdürülür, miqyas tez-tez dəyişmir
import os, sys, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ otaq (telefon):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 390, 'height': 800}, has_touch=True, is_mobile=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.click('[data-act=pane][data-v=room]'); pg.wait_for_timeout(300)
    pg.click('[data-act=layout][data-v=plan]'); pg.wait_for_timeout(400)
    pg.click('[data-act=planDraw]'); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.getElementById('planWrap').classList.contains('pfs')"), 'telefonda çəkmə tam ekranda açılmadı')
    def scr(wx, wz):
        r = pg.evaluate("(()=>{const el=document.getElementById('planSvg'),b=el.getBoundingClientRect(),t=el._tf;return [b.left,b.top,t.ox,t.pad,t.k,t.x0,t.z0]})()")
        return r[0] + r[2] + (wx - r[5]) * r[4], r[1] + r[3] + (wz - r[6]) * r[4]
    def ev(kind, x, y):
        pg.evaluate("([k,x,y])=>{const el=document.elementFromPoint(x,y)||document.getElementById('planSvg');el.dispatchEvent(new PointerEvent(k,{pointerType:'touch',pointerId:7,clientX:x,clientY:y,bubbles:true,cancelable:true,isPrimary:true}))}", [kind, x, y])
    def tap(wx, wz):
        x, y = scr(wx, wz); ev('pointerdown', x, y); ev('pointerup', x, y); pg.wait_for_timeout(200)
    def drag(a, b):
        x, y = scr(*a); x2, y2 = scr(*b); ev('pointerdown', x, y)
        for i in range(1, 9): ev('pointermove', x + (x2 - x) * i / 8, y + (y2 - y) * i / 8)
        ev('pointerup', x2, y2); pg.wait_for_timeout(250)
    pts = lambda: json.loads(pg.evaluate("JSON.stringify(__skaf.ui().pdraw.pts)"))
    vb = lambda: pg.evaluate("JSON.stringify(__skaf.ui().pdraw.vb)")
    tap(0, 0); ok(pts() == [[0, 0]], 'başlanğıc nöqtə qoyulmadı: %s' % pts())
    v0 = vb()
    tap(2500, 2000); tap(1000, 3000); ok(pts() == [[0, 0]], 'təsadüfi toxunuş nöqtə qoydu: %s' % pts())
    drag((2000, 1500), (4000, 1500)); ok(pts() == [[0, 0]], 'son nöqtədən uzaqda başlayan sürüşdürmə nöqtə qoydu: %s' % pts())
    drag((0, 0), (3000, 80)); ok(pts() == [[0, 0], [3000, 0]], 'son nöqtədən çəkmə işləmədi: %s' % pts())
    tap(3000, 0); ok(len(pts()) == 2, 'son nöqtəyə yerində toxunuş nöqtə qoydu')
    # son divarı ±10/±100 ilə dəqiqləşdir
    pg.click('[data-act=planNudge][data-v="100"]'); pg.click('[data-act=planNudge][data-v="-10"]'); pg.wait_for_timeout(200)
    ok(pts() == [[0, 0], [3090, 0]], 'son divarın dəqiqləşdirilməsi səhv: %s' % pts())
    pg.click('[data-act=planNudge][data-v="-100"]'); pg.click('[data-act=planNudge][data-v="10"]'); pg.wait_for_timeout(200)
    # sürüşdürərkən uzunluq yuxarıda görünür
    x, y = scr(3000, 0); x2, y2 = scr(3000, 1500); ev('pointerdown', x, y); ev('pointermove', x2, y2)
    ok(pg.evaluate("!document.getElementById('planLive').hidden") and 'mm' in pg.inner_text('#planLive'), 'sürüşdürərkən uzunluq yazısı görünmür')
    ev('pointercancel', x2, y2); pg.wait_for_timeout(150)
    drag((3000, 0), (3000, 2400)); drag((3000, 2400), (0, 2400))
    ok(vb() == v0, 'otaq sahəyə sığdığı halda miqyas dəyişdi: %s → %s' % (v0, vb()))
    drag((0, 2400), (0, 10))   # başlanğıca qayıt — bağlanır
    ok(pg.evaluate("!__skaf.ui().pdraw") and pg.evaluate("JSON.stringify(__skaf.P().plan.walls.map(w=>[w.L,w.ang]))") == '[[3000,90],[2400,90],[3000,90],[2400,90]]', 'barmaqla çəkilən otaq bağlanmadı/səhv: ' + pg.evaluate("JSON.stringify(__skaf.P().plan.walls.map(w=>[w.L,w.ang]))"))
    ok(not pg.evaluate("document.getElementById('planWrap').classList.contains('pfs')"), 'çəkmə bitəndə tam ekran bağlanmadı')
    # uzun divar kənara çıxanda sahə bir dəfə böyüyür
    pg.click('[data-act=planDraw]'); pg.wait_for_timeout(300); tap(0, 0); v1 = vb()
    drag((0, 0), (8000, 0)); v2 = json.loads(vb()); ok(v2['x1'] > 8000 + 500, 'uzun divarda sahə böyümədi: %s' % v2)
    pg.click('[data-act=planFit]'); pg.wait_for_timeout(200); v3 = json.loads(vb()); ok(v3['x1'] - v3['x0'] < v2['x1'] - v2['x0'] + 1, '«Sığdır» işləmədi')
    br.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('otaq planı (telefon): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
sys.exit(1 if bad else 0)
