# 3D-də səhv işarələri: uzun rəf / asılqan, dayaz asılqan, qapı problemləri — işarə yerində, toxunanda izah və düzəliş
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ 3D xəbərdarlıq:', m)
SETUP = """(()=>{const p=__skaf.P(),S=__skaf.S();const c=Engine.normCabinet(Engine.newCabinet('hinged',S),S);c.W=1300;c.D=480;c.sections=[Object.assign(c.sections[0],{rod:true,shelves:2})];p.cabinets=[Engine.normCabinet(c,S)];__skaf.ui().cab=0;__skaf.ui().all=false;__skaf.renderAll()})()"""
WARN = "JSON.stringify((__skaf.V().warnG||[]).map(g=>({lvl:g.lvl,n:g.items.length,m:g.items.map(x=>x.msg),f:g.items.map(x=>x.fixes.map(f=>f.label))})))"
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1280, 900, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('dialog', lambda d: d.accept()); pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate(SETUP); pg.wait_for_timeout(300)
        pg.click('[data-tab="3d"]'); pg.wait_for_timeout(2500)
        W = json.loads(pg.evaluate(WARN)); allm = ' '.join(' '.join(g['m']) for g in W)
        ok('rəf' in allm and 'uzundur' in allm, tag + 'uzun rəf xəbərdarlığı yoxdur: %s' % W)
        ok('asılqan borusu' in allm, tag + 'uzun asılqan xəbərdarlığı yoxdur')
        ok('dərinlik' in allm and any(g['lvl'] == 'err' for g in W), tag + 'dayaz asılqan (qırmızı) xəbərdarlığı yoxdur')
        ok('Qapı eni' in allm or 'qapı' in allm.lower(), tag + 'qapı xəbərdarlığı yoxdur')
        mk = pg.locator('#vlabels .vwarn:visible')
        ok(mk.count() == len(W) and mk.count() >= 2, tag + '3D-də işarələr görünmür: %d / %d' % (mk.count(), len(W)))
        ok(pg.locator('#vlabels .vwarn.err').count() >= 1, tag + 'qırmızı (ciddi) işarə yoxdur')
        bt = pg.inner_text('#warn3dBtn'); ok(any(ch.isdigit() for ch in bt) and pg.locator('#warn3dBtn.bad .cnt').count() == 1, tag + 'alətlər sırasında say yoxdur: ' + bt)
        if touch: pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'warn3d.png'))
        # işarənin yeri: dərinlik xətası asılqanın üstündə (şkafın içində), işarə ekranda şkafın daxilində
        # dərinlik xətasının işarəsinə toxun → izah + «Dərinliyi 580 mm et»
        k = next(i for i, g in enumerate(W) if any('dərinlik' in m for m in g['m']))
        pg.locator('#vlabels .vwarn[data-w="%d"]' % k).click(); pg.wait_for_timeout(300)
        ok(pg.locator('#warnPop').count() == 1 and 'dərinlik' in pg.inner_text('#warnPop'), tag + 'işarəyə toxunanda izah açılmadı')
        if touch: pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'warn3d-pop.png'))
        b = pg.locator('#warnPop [data-act=warnFix]', has_text='580'); ok(b.count() == 1, tag + '«Dərinliyi 580 mm et» düzəlişi yoxdur')
        if b.count(): b.click(); pg.wait_for_timeout(1500)
        ok(pg.evaluate("__skaf.P().cabinets[0].D") == 580, tag + 'dərinlik düzəlmədi')
        W = json.loads(pg.evaluate(WARN)); allm = ' '.join(' '.join(g['m']) for g in W)
        ok('asılqan üçün dərinlik' not in allm, tag + 'düzəlişdən sonra dərinlik xəbərdarlığı qaldı')
        # uzun rəf → bölməni böl
        k = next((i for i, g in enumerate(W) if any('uzundur' in m for m in g['m'])), None)
        ok(k is not None, tag + 'rəf xəbərdarlığı itdi')
        if k is not None:
            pg.locator('#vlabels .vwarn[data-w="%d"]' % k).click(); pg.wait_for_timeout(300)
            pg.locator('#warnPop [data-act=warnFix]', has_text='ikiyə').first.click(); pg.wait_for_timeout(1500)
            ok(len(pg.evaluate("__skaf.P().cabinets[0].sections")) == 2, tag + 'bölmə bölünmədi')
            W = json.loads(pg.evaluate(WARN)); allm = ' '.join(' '.join(g['m']) for g in W)
            ok('uzundur' not in allm and 'asılqan borusu' not in allm, tag + 'bölmədən sonra rəf/asılqan xəbərdarlığı qaldı: %s' % allm[:200])
        # gizlət / göstər
        pg.click('#warn3dBtn'); pg.wait_for_timeout(1200)
        ok(pg.locator('#vlabels .vwarn').count() == 0, tag + 'işarələr gizlənmədi')
        pg.click('#warn3dBtn'); pg.wait_for_timeout(1200)
        # «Detalı aç»
        n = pg.locator('#vlabels .vwarn').count()
        if n:
            pg.locator('#vlabels .vwarn').first.click(); pg.wait_for_timeout(300)
            pg.locator('#warnPop [data-act=warnGo]').first.click(); pg.wait_for_timeout(600)
            ok(pg.locator('#warnPop').count() == 0, tag + '«aç»dan sonra pəncərə bağlanmadı')
        pg.close()
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('OK' if not bad else 'XƏTA: %d' % len(bad))
raise SystemExit(1 if bad else 0)
