# Modulu kopyala (variant): seçilmiş modulun çipində kopyala düyməsi, yenə toxunanda menyu (kopyala / adı / sil); qapı dəyişiklikləri kopyada qalır
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ kopyala (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1400, 1000, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("""(()=>{const S=__skaf.S();const c=Engine.newCabinet('hinged',S);const k=Engine.build(c,S).parts.find(p=>p.group==='door').key;c.mods={[k]:{gz:'mir',col:'#2f4a63'}};
          __skaf.P().cabinets=[Engine.normCabinet(c,S)];__skaf.ui().cab=0;__skaf.ui().all=false;__skaf.renderAll()})()"""); pg.wait_for_timeout(600)
        n = lambda: pg.evaluate("__skaf.P().cabinets.length")
        b = pg.locator('#cabChips .chipc'); ok(b.count() == 1, tag + 'seçilmiş modulda kopyala düyməsi yoxdur')
        if b.count(): b.click(); pg.wait_for_timeout(600)
        ok(n() == 2 and pg.evaluate("__skaf.ui().cab") == 1, tag + 'kopyala düyməsi modulu kopyalamadı')
        ok(pg.evaluate("__skaf.P().cabinets[1].name").endswith('— variant'), tag + 'kopyanın adı: ' + pg.evaluate("__skaf.P().cabinets[1].name"))
        g = json.loads(pg.evaluate("JSON.stringify(Engine.doorCheck(__skaf.P(),__skaf.S()).map(d=>[d.ci,!!d.glaze,d.col]))"))
        ok(any(d[0] == 1 and d[1] and d[2] == '#2f4a63' for d in g), tag + 'qapının güzgüsü / rəngi kopyada itdi')
        ok(pg.evaluate("__skaf.P().cabinets[0].id!==__skaf.P().cabinets[1].id&&__skaf.P().cabinets[0].sections[0].id!==__skaf.P().cabinets[1].sections[0].id"), tag + 'kopya eyni id-lə')
        # seçilmiş çipə yenə toxun → menyu
        pg.locator('#cabChips .chip[data-i="1"]').click(); pg.wait_for_timeout(500)
        ok(pg.locator('#dlg:not([hidden]) #cabMenuName').count() == 1, tag + 'seçilmiş modula toxunanda menyu açılmadı')
        pg.fill('#cabMenuName', 'Variant B'); pg.locator('#dlgIn .btn.pri').click(); pg.wait_for_timeout(600)
        ok(n() == 3 and pg.evaluate("__skaf.P().cabinets[1].name") == 'Variant B' and pg.evaluate("__skaf.P().cabinets[2].name") == 'Variant B — variant', tag + 'menyudan kopyala / ad: ' + str(pg.evaluate("__skaf.P().cabinets.map(c=>c.name)")))
        pg.locator('#cabChips .chip[data-i="2"]').click(); pg.wait_for_timeout(500)
        pg.fill('#cabMenuName', 'Ucuz variant'); pg.locator('#dlgIn [data-act=dlg][data-i="1"]').click(); pg.wait_for_timeout(500)
        ok(pg.evaluate("__skaf.P().cabinets[2].name") == 'Ucuz variant' and n() == 3, tag + 'adı saxla işləmədi')
        # başqa modula toxunmaq menyu açmır, sadəcə seçir
        pg.locator('#cabChips .chip[data-i="0"]').click(); pg.wait_for_timeout(400)
        ok(pg.evaluate("__skaf.ui().cab") == 0 and pg.locator('#dlg:not([hidden])').count() == 0, tag + 'başqa modula keçəndə menyu açıldı')
        if vw > 1000: pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'cabcopy.png'))
        pg.close()
    br.close()
ok(not errs, 'JS xətaları: ' + str(errs[:3]))
print('kopyala (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
