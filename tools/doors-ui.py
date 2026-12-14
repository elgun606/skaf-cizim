# Qapılar rejimi (brauzer): Ümumi / Şkaflar / Mətbəx, toplu dəyişmə, yoxlama və «Hamısını düzəlt», 3D-də qapıya iki dəfə toxunanda açılır
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ qapılar (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1400, 1000, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("""(()=>{const S=__skaf.S();let p=Engine.normProject({cabinets:[],plan:Engine.kitchenRoom(3600,3000,2700)},S);p=Engine.kitchenApply(p,S,{shape:'L',walls:[0,1]}).project;
          p.cabinets.push(Engine.newCabinet('hinged',S));const P=__skaf.P();P.cabinets=p.cabinets;P.plan=p.plan;P.kit=p.kit;__skaf.ui().cab=P.cabinets.length-1;__skaf.ui().all=false;__skaf.renderAll()})()"""); pg.wait_for_timeout(1200)
        ok(pg.locator('.drentry').count() == 1, tag + 'şkafın «Qapı» bölməsində Qapılar rejimi düyməsi yoxdur')
        pg.evaluate("document.querySelector('.drentry').click()"); pg.wait_for_timeout(700)
        ok(pg.locator('#shDoors:not([hidden])').count() == 1, tag + 'Qapılar pəncərəsi açılmadı')
        ok(pg.locator('[data-act=drTab][data-v=cab][aria-pressed=true]').count() == 1, tag + 'şkafdan açılanda Şkaflar bölməsi seçilmədi')
        nCab = pg.evaluate("Engine.doorCheck(__skaf.P(),__skaf.S()).filter(d=>d.grp==='cab').length")
        ok(('%d qapı' % nCab) in pg.inner_text('.drsum'), tag + 'Şkaflar sayı səhv: ' + pg.inner_text('.drsum'))
        pg.click('[data-act=drTab][data-v=kitchen]'); pg.wait_for_timeout(400)
        zones = pg.eval_on_selector_all('.drzone', 'els=>els.map(e=>e.textContent)')
        ok(any('Alt modullar' in z for z in zones) and any('Üst modullar' in z for z in zones), tag + 'mətbəx alt / üst ayrılmadı: ' + str(zones))
        # bir qrupu seç → xonça + rəng + zamok yalnız ona
        ids = pg.get_attribute('.drpic >> nth=0', 'data-ids').split(',')
        pg.locator('.drpic').first.click(); pg.wait_for_timeout(300)
        for v in ('style:cnc', 'cnc:gothic', 'col:#2f4a63', 'lock:cam', 'edge:2'):
            pg.click('[data-act=drB][data-v="%s"]' % v); pg.wait_for_timeout(350)
        L = json.loads(pg.evaluate("JSON.stringify(Engine.doorCheck(__skaf.P(),__skaf.S()))"))
        sel = [d for d in L if '%d|%s' % (d['ci'], d['key']) in ids]; oth = [d for d in L if d['grp'] == 'kitchen' and '%d|%s' % (d['ci'], d['key']) not in ids]
        ok(sel and all(d['cnc'] == 'gothic' and d['col'] == '#2f4a63' and d['lock'] == 'cam' and all(e == 2 for e in d['edges']) for d in sel), tag + 'toplu dəyişmə seçilmişlərə düşmədi')
        ok(all(d['cnc'] != 'gothic' for d in oth), tag + 'toplu dəyişmə seçilməyənlərə də düşdü')
        # səhv yarat → bildiriş → hamısını düzəlt
        pg.evaluate("""(()=>{const P=__skaf.P(),S=__skaf.S();const d=Engine.doorCheck(P,S).find(d=>d.grp==='kitchen'&&d.h>1500&&d.key);const c=P.cabinets[d.ci];c.mods[d.key]=Object.assign(c.mods[d.key]||{},{hingeN:2});P.cabinets[d.ci]=Engine.normCabinet(c,S);renderDoors()})()"""); pg.wait_for_timeout(300)
        ok('səhv' in pg.inner_text('.drsum') and pg.locator('.drissue.lv-err').count() >= 1, tag + 'səhv bildirişi çıxmadı')
        pg.click('[data-act=drFixAll]'); pg.wait_for_timeout(600)
        ok(pg.evaluate("Engine.doorCheck(__skaf.P(),__skaf.S()).filter(d=>d.grp==='kitchen'&&d.lvl==='err').length") == 0, tag + '«Hamısını düzəlt» səhvləri düzəltmədi')
        # petlə tərəfini çevir
        h0 = pg.evaluate("Engine.doorCheck(__skaf.P(),__skaf.S()).find(d=>d.key&&!d.lift&&d.grp==='kitchen').hinge")
        pg.locator('[data-act=drHinge]').first.click(); pg.wait_for_timeout(400)
        ok(pg.evaluate("Engine.doorCheck(__skaf.P(),__skaf.S()).find(d=>d.key&&!d.lift&&d.grp==='kitchen').hinge") != h0, tag + 'petlə tərəfi dəyişmədi')
        # redaktə: qapının redaktoru açılır
        pg.locator('.drrow [data-act=drEdit]').first.click(); pg.wait_for_timeout(800)
        ok(pg.locator('#shPart:not([hidden])').count() == 1 and pg.locator('#shDoors[hidden]').count() == 1, tag + '✎ qapının redaktorunu açmadı')
        if vw > 1000:
            pg.evaluate("openDoors('all')"); pg.wait_for_timeout(500); pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'doors_mode.png'))
        pg.evaluate("closeSheets()")
        # 3D: iki dəfə toxun → qapı açılır, yenə iki dəfə → bağlanır; redaktor açılmır
        pg.evaluate("(()=>{const S=__skaf.S();__skaf.P().cabinets=[Engine.newCabinet('base',S)];__skaf.ui().cab=0;__skaf.renderAll()})()"); pg.wait_for_timeout(600)
        pg.evaluate("setTab('3d')"); pg.wait_for_timeout(2500)
        pos = json.loads(pg.evaluate("""(()=>{const V=__skaf.V(),T=THREE;V.scene.updateMatrixWorld(true);const d=V.dyn.find(q=>q.k==='door');let m=null;d.o.traverse(o=>{if(!m&&o.isMesh&&o.userData.pkey)m=o});
          const c=new T.Box3().setFromObject(m).getCenter(new T.Vector3());c.project(V.cam);const r=V.r.domElement.getBoundingClientRect();return JSON.stringify({x:r.left+(c.x+1)/2*r.width,y:r.top+(1-c.y)/2*r.height})})()"""))
        tg = lambda: pg.evaluate("__skaf.V().dyn.find(q=>q.k==='door').tg")
        def dbl():
            if touch: pg.touchscreen.tap(pos['x'], pos['y']); pg.wait_for_timeout(120); pg.touchscreen.tap(pos['x'], pos['y'])
            else: pg.mouse.dblclick(pos['x'], pos['y'])
            pg.wait_for_timeout(800)
        dbl(); ok(tg() > 1, tag + 'iki dəfə toxunanda qapı açılmadı'); ok(pg.evaluate("document.getElementById('shPart').hidden"), tag + 'iki dəfə toxunanda redaktor açıldı')
        dbl(); ok(tg() == 0, tag + 'yenə iki dəfə toxunanda qapı bağlanmadı')
        if touch: pg.touchscreen.tap(pos['x'], pos['y'])
        else: pg.mouse.click(pos['x'], pos['y'])
        pg.wait_for_timeout(900); ok(not pg.evaluate("document.getElementById('shPart').hidden"), tag + 'bir toxunuşda qapının redaktoru açılmadı')
        pg.close()
    br.close()
ok(not errs, 'JS xətaları: ' + str(errs[:3]))
print('qapılar (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
