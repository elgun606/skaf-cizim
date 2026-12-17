# Qapı fasadının materialı kataloqdan («Dəyiş») — TV/komod nümunələrində və mətbəx qurucusunda; qapı rəngi yan panelləri dəyişmir
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ kataloq seçimi:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1300, 950, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        # 1) TV divarı: qapı fasadının materialı kataloqdan
        pg.evaluate("""(()=>{const S=__skaf.S(),P=__skaf.P();const tv=Engine.normCabinet(Engine.newCabinet('tvWall',S),S);tv.panels=Engine.genPanels(tv.gen);P.cabinets=[Engine.normCabinet(tv,S)];P.plan=null;__skaf.ui().cab=0;__skaf.ui().all=false;__skaf.renderAll()})()"""); pg.wait_for_timeout(700)
        pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true);document.querySelectorAll('[data-pane]').forEach(x=>x.hidden=false)")
        btn = pg.locator('[data-act=decOpen][data-a=genDmat]')
        ok(btn.count() == 1, tag + 'qapı materialında «Dəyiş» kataloqu yoxdur')
        ok(pg.locator('button.decor[data-act=genDmat]').count() == 0, tag + 'köhnə rəng şəbəkəsi qalıb')
        btn.click(); pg.wait_for_timeout(500)
        ok(pg.locator('#decModal').count() == 1, tag + 'kataloq açılmadı')
        d = pg.locator('#decModal .decor').nth(7); v = d.get_attribute('data-v'); d.click(); pg.wait_for_timeout(700)
        ok(pg.evaluate("__skaf.P().cabinets[0].gen.dmat") == v, tag + 'qapı materialı yazılmadı')
        ok(pg.evaluate("Engine.build(__skaf.P().cabinets[0],__skaf.S()).parts.filter(p=>/^Tumba qapısı/.test(p.name)).every(p=>p.matId===%s)" % json.dumps(v)), tag + 'tumba qapıları dəyişmədi')
        pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true);document.querySelectorAll('[data-pane]').forEach(x=>x.hidden=false)")
        pg.locator('[data-act=genDmat][data-v=""]').first.click(); pg.wait_for_timeout(500)
        ok(pg.evaluate("__skaf.P().cabinets[0].gen.dmat") == '', tag + '«Nümunənin rəngi» qaytarmadı')
        # 2) şkaf + dekor yan panel: qapı rəngi bakavini dəyişmir
        pg.evaluate("""(()=>{const S=__skaf.S(),P=__skaf.P();const c=Engine.newCabinet('hinged',S);c.sidePanel='both';P.cabinets=[Engine.normCabinet(c,S)];__skaf.ui().cab=0;__skaf.renderAll()})()"""); pg.wait_for_timeout(500)
        f0 = pg.evaluate("__skaf.P().cabinets[0].facade")
        pg.evaluate("closeSheets()"); pg.click("[data-tab=olcu]"); pg.wait_for_timeout(300); pg.evaluate("allOn()"); pg.wait_for_timeout(500)
        ok(pg.locator('.allbox [data-act=dcolDeco][aria-checked=false]').count() == 1, tag + '«dekor da» seçimi yoxdur və ya standart deyil')
        pg.locator('.allbox .dcol [data-act=decOpen]').click(); pg.wait_for_timeout(400)
        d = pg.locator('#decModal .decor').nth(5); v2 = d.get_attribute('data-v'); d.click(); pg.wait_for_timeout(700)
        sp = json.loads(pg.evaluate("JSON.stringify((()=>{const c=__skaf.P().cabinets[0];return Engine.build(c,__skaf.S()).parts.filter(p=>/Dekor yan panel|^Qapı/.test(p.name)).map(p=>[p.name.slice(0,5),p.matId||(p.mat==='facade'?c.facade:p.mat)])})())"))
        ok(all(m == (f0 if n == 'Dekor' else v2) for n, m in sp), tag + 'bakavin qapı ilə dəyişdi: %s' % sp)
        # 3) mətbəx qurucusu: fasad kataloqdan
        pg.evaluate("(()=>{const p=__skaf.P();p.plan=Engine.kitchenRoom(3600,3000,2700);p.cabinets=[];__skaf.renderAll();openKit();__skaf.ui().kitOpen = { room: 1, app: 1, pts: 1, size: 1, look: 1, vars: 1 };renderKit()})()"); pg.wait_for_timeout(600)
        kb = pg.locator('#kitBody [data-act=decOpen][data-a=kitDec][data-k="o.col.fac"]')
        ok(kb.count() == 1, tag + 'mətbəx qurucusunda fasad kataloqu yoxdur')
        if kb.count():
            kb.scroll_into_view_if_needed(); kb.click(); pg.wait_for_timeout(500)
            d = pg.locator('#decModal .decor').nth(3); v3 = d.get_attribute('data-v'); d.click(); pg.wait_for_timeout(600)
            ok(pg.evaluate("__skaf.ui().kit.o.col.fac") == v3, tag + 'mətbəx fasadı yazılmadı')
            ok(pg.locator('#decModal').count() == 0, tag + 'kataloq bağlanmadı')
        pg.close()
    ok(not errs, 'JS səhvləri: %s' % errs[:3])
print('✓ kataloq seçimi (brauzer) OK' if not bad else '✗ %d problem' % len(bad))
exit(1 if bad else 0)
