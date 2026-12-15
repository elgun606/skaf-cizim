# 3D «Metr»: künclər üstün (şkafın ümumi küncü), arxada qalan künc seçilmir, kənar, sərbəst rejim, geri / sil / bağla
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ metr (3D):', m)
# şkafın ümumi qutusu (root koordinatı) və ekranda künclər
BOX = """(()=>{const V=__skaf.V(),T=THREE,el=V.r.domElement,rc=el.getBoundingClientRect();V.root.updateMatrixWorld(true);let g=null;V.root.traverse(o=>{if(!g&&o.userData&&o.userData.cabId!==undefined)g=o});
 const inv=new T.Matrix4().copy(g.matrixWorld).invert(),bb=new T.Box3();g.traverse(o=>{if(o.isMesh&&o.userData.pkey){o.geometry.computeBoundingBox();bb.union(o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)))}});
 const P=[];for(let i=0;i<8;i++){const w=new T.Vector3(i&1?bb.max.x:bb.min.x,i&2?bb.max.y:bb.min.y,i&4?bb.max.z:bb.min.z).applyMatrix4(g.matrixWorld);const l=V.root.worldToLocal(w.clone());const p=w.clone().project(V.cam);P.push({s:[(p.x*.5+.5)*rc.width+rc.left,(-p.y*.5+.5)*rc.height+rc.top],l:[l.x,l.y,l.z]})}
 const c=bb.getCenter(new T.Vector3()).applyMatrix4(g.matrixWorld).project(V.cam);
 return JSON.stringify({P,c:[(c.x*.5+.5)*rc.width+rc.left,(-c.y*.5+.5)*rc.height+rc.top],W:bb.max.x-bb.min.x,H:bb.max.y-bb.min.y,D:bb.max.z-bb.min.z})})()"""
MEAS = "JSON.stringify((__skaf.V().meas||[]).map(m=>({L:Math.hypot(m.b[0]-m.a[0],m.b[1]-m.a[1],m.b[2]-m.a[2]),a:m.a,b:m.b,ka:m.ka,kb:m.kb})))"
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
        pg.click('[data-door=closed]'); pg.wait_for_timeout(800)
        ok(pg.locator('#measBtn').is_visible(), tag + '«Metr» düyməsi görünmür')
        pg.click('#measBtn'); pg.wait_for_timeout(400)
        ok(pg.locator('.measbar').count() == 1 and '1-ci nöqtə' in pg.inner_text('.measbar'), tag + 'metr paneli açılmadı')
        bx = json.loads(pg.evaluate(BOX))
        def tap(p, off=None):
            # küncdən barmaq qədər içəri (mərkəzə doğru) — dəqiq küncə toxunmaq lazım deyil
            k = off if off is not None else (14 if touch else 9)
            dx, dy = bx['c'][0] - p[0], bx['c'][1] - p[1]; n = max(1e-6, (dx * dx + dy * dy) ** 0.5)
            x, y = p[0] + dx / n * k, p[1] + dy / n * k
            if touch: pg.touchscreen.tap(x, y)
            else: pg.mouse.click(x, y)
            pg.wait_for_timeout(350)
        P = bx['P']   # indeks: bit0 x(max), bit1 y(max), bit2 z(max — ön)
        # ön-sol-alt → ön-sol-üst: hündürlük
        tap(P[4]['s']); ok('2-ci nöqtə' in pg.inner_text('.measbar'), tag + '1-ci nöqtə qəbul olunmadı')
        tap(P[6]['s'])
        M = json.loads(pg.evaluate(MEAS))
        ok(len(M) == 1 and abs(M[0]['L'] - bx['H']) <= 0.6 and M[0]['ka'] == 'cab' and M[0]['kb'] == 'cab', tag + 'hündürlük şkafın küncündən ölçülmədi: %s ≠ %.1f' % (M, bx['H']))
        ok('şkafın küncü' in pg.inner_text('.measbar'), tag + 'paneldə nöqtənin növü yazılmadı')
        # ön-sol-üst → ön-sağ-üst: en
        tap(P[6]['s']); tap(P[7]['s'])
        M = json.loads(pg.evaluate(MEAS))
        ok(len(M) == 2 and abs(M[1]['L'] - bx['W']) <= 0.6, tag + 'en səhv ölçüldü: %s ≠ %.1f' % (M[-1:], bx['W']))
        ok(pg.locator('#vlabels .vmeas:visible').count() == 2, tag + 'iki ölçünün etiketi görünmür')
        # arxada qalan künc (arxa-sağ-alt) seçilməməlidir
        pg.click('.measbar [data-act=measClear]'); pg.wait_for_timeout(200)
        hid = P[1]
        tap(hid['s'], 0)
        a = json.loads(pg.evaluate("JSON.stringify(__skaf.V().measA&&__skaf.V().measA.p)"))
        ok(a is None or max(abs(a[i] - hid['l'][i]) for i in range(3)) > 1, tag + 'arxada qalan (görünməyən) künc seçildi: %s' % a)
        pg.click('.measbar [data-act=measUndo]'); pg.wait_for_timeout(200)
        ok(pg.evaluate("__skaf.V().measA") is None, tag + '«Geri» 1-ci nöqtəni silmədi')
        # sərbəst rejim: küncə yaxın toxunanda belə küncə yapışmır
        pg.click('.measbar [data-act=measFree]'); pg.wait_for_timeout(300)
        tap(P[6]['s'])
        a = json.loads(pg.evaluate("JSON.stringify(__skaf.V().measA)"))
        ok(a and a['kind'] == 'free' and max(abs(a['p'][i] - P[6]['l'][i]) for i in range(3)) > 1, tag + 'sərbəst rejimdə nöqtə yenə küncə yapışdı: %s' % a)
        pg.click('.measbar [data-act=measFree]'); pg.wait_for_timeout(300)
        pg.click('.measbar [data-act=measUndo]'); pg.wait_for_timeout(200)
        # kənar: üst kənarın ortasına yaxın → kənar nöqtəsi, ikinci nöqtə künc
        mid = [(P[6]['s'][0] + P[7]['s'][0]) / 2, (P[6]['s'][1] + P[7]['s'][1]) / 2]
        mid2 = [(P[4]['s'][0] + P[5]['s'][0]) / 2 + 30, (P[4]['s'][1] + P[5]['s'][1]) / 2]
        tap(mid, 5); tap(mid2, 5)
        M = json.loads(pg.evaluate(MEAS))
        ok(len(M) == 1 and M[0]['ka'] == 'edge' and abs(M[0]['L'] - bx['H']) <= 1 and M[0]['a'][0] == M[0]['b'][0] and M[0]['a'][2] == M[0]['b'][2], tag + 'kənardan kənara ölçü şaquli və düz deyil: %s' % M)
        if touch: pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'measure.png'))
        ok(pg.evaluate("!document.querySelector('#shPart') || document.querySelector('#shPart').hidden"), tag + 'metr rejimində detal paneli açılmamalıdır')
        pg.click('.measbar [data-act=measClear]'); pg.wait_for_timeout(300)
        ok(pg.evaluate("(__skaf.V().meas||[]).length") == 0 and pg.locator('#vlabels .vmeas').count() == 0, tag + '«Sil» ölçüləri silmədi')
        pg.click('.measbar [data-act=measOff]'); pg.wait_for_timeout(300)
        ok(pg.locator('.measbar').count() == 0 and pg.get_attribute('#measBtn', 'aria-pressed') == 'false', tag + '«Bağla» işləmədi')
        pg.close()
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('OK' if not bad else 'XƏTA: %d' % len(bad))
raise SystemExit(1 if bad else 0)
