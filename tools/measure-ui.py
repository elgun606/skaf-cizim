# 3D «Metr»: iki nöqtəyə toxunmaqla məsafə; künclərə yapışma; sil / bağla
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ metr (3D):', m)
# ekranın ortasındakı detalın ön üzünün iki küncü (ekran koordinatı) və gözlənən məsafə
CORN = """(()=>{const V=__skaf.V(),T=THREE,el=V.r.domElement,rc=el.getBoundingClientRect();let L=null,R=null;V.root.traverse(o=>{if(o.isMesh&&o.userData.pkey==='side:L')L=o;if(o.isMesh&&o.userData.pkey==='side:R')R=o});if(!L||!R)return null;
 const s=v=>{const p=v.clone().project(V.cam);return[(p.x*.5+.5)*rc.width+rc.left,(-p.y*.5+.5)*rc.height+rc.top]};
 const cs=(o,fx,fy)=>{o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;return new T.Vector3(fx?b.max.x:b.min.x,fy?b.max.y:b.min.y,b.max.z).applyMatrix4(o.matrixWorld)};
 const ctr=o=>{o.geometry.computeBoundingBox();return s(o.geometry.boundingBox.getCenter(new T.Vector3()).applyMatrix4(o.matrixWorld))};
 const A=cs(L,0,0),B=cs(L,0,1),C=cs(R,1,1);
 return JSON.stringify({mL:ctr(L),mR:ctr(R),a:s(A),b:s(B),c:s(C),ab:A.distanceTo(B),bc:B.distanceTo(C)})})()"""
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1280, 900, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.click('[data-tab="3d"]'); pg.wait_for_timeout(2500)
        pg.click('[data-door=closed]'); pg.wait_for_timeout(800); pg.click('[data-act=view-front]'); pg.wait_for_timeout(1200)
        ok(pg.locator('#measBtn').is_visible(), tag + '«Metr» düyməsi görünmür')
        pg.click('#measBtn'); pg.wait_for_timeout(400)
        ok(pg.locator('.measbar').count() == 1 and '1-ci nöqtə' in pg.inner_text('.measbar'), tag + 'metr paneli açılmadı')
        c = json.loads(pg.evaluate(CORN)); ok(c is not None, tag + 'ortada detal tapılmadı')
        def tap(p, m):
            dx, dy = m[0] - p[0], m[1] - p[1]; n = max(1e-6, (dx * dx + dy * dy) ** 0.5)
            x, y = p[0] + dx / n * 4, p[1] + dy / n * 4
            if touch: pg.touchscreen.tap(x, y)
            else: pg.mouse.click(x, y)
            pg.wait_for_timeout(350)
        tap(c['a'], c['mL'])
        ok('2-ci nöqtə' in pg.inner_text('.measbar'), tag + '1-ci nöqtə qəbul olunmadı')
        tap(c['b'], c['mL']); pg.wait_for_timeout(300)
        L = json.loads(pg.evaluate("JSON.stringify((__skaf.V().meas||[]).map(m=>Math.hypot(m.b[0]-m.a[0],m.b[1]-m.a[1],m.b[2]-m.a[2])))"))
        ok(len(L) == 1 and abs(L[0] - c['ab']) <= 1, tag + 'ölçü detalın hündürlüyünə bərabər deyil: %s ≠ %.1f' % (L, c['ab']))
        txt = pg.inner_text('.measbar')
        ok('mm' in txt, tag + 'nəticə paneldə yazılmadı: ' + txt)
        ok(pg.locator('#vlabels .vmeas:visible').count() == 1, tag + '3D-də ölçü etiketi görünmür')
        # ikinci ölçü — üfüqi
        tap(c['b'], c['mL']); tap(c['c'], c['mR'])
        L = json.loads(pg.evaluate("JSON.stringify((__skaf.V().meas||[]).map(m=>Math.hypot(m.b[0]-m.a[0],m.b[1]-m.a[1],m.b[2]-m.a[2])))"))
        ok(len(L) == 2 and abs(L[1] - c['bc']) <= 1, tag + 'üfüqi ölçü səhvdir: %s ≠ %.1f' % (L, c['bc']))
        ok(pg.evaluate("!document.querySelector('#shPart') || document.querySelector('#shPart').hidden"), tag + 'metr rejimində detal paneli açılmamalıdır')
        ok(pg.locator('#vlabels .vmeas:visible').count() == 2, tag + 'iki ölçünün etiketi görünmür: %d' % pg.locator('#vlabels .vmeas:visible').count())
        if touch: pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'measure.png'))
        pg.click('.measbar [data-act=measClear]'); pg.wait_for_timeout(300)
        ok(pg.evaluate("(__skaf.V().meas||[]).length") == 0 and pg.locator('#vlabels .vmeas').count() == 0, tag + '«Sil» ölçüləri silmədi')
        pg.click('.measbar [data-act=measOff]'); pg.wait_for_timeout(300)
        ok(pg.locator('.measbar').count() == 0 and pg.get_attribute('#measBtn', 'aria-pressed') == 'false', tag + '«Bağla» işləmədi')
        pg.close()
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('OK' if not bad else 'XƏTA: %d' % len(bad))
raise SystemExit(1 if bad else 0)
