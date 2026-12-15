# «Bütün şkaflar» (mətbəx): korpus/fasad rəng kartı ilə, dəzgahın rəngi hamısına
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ bütün şkaflar (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1280, 1000, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("(()=>{const p=__skaf.P();p.cabinets=[];p.plan=null;__skaf.renderAll()})()"); pg.wait_for_timeout(300)
        pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
        pg.click('#tplGrid [data-act=kitOpen]'); pg.wait_for_timeout(500)
        pg.fill('#kitBody [data-kit="room.A"]', '3600'); pg.locator('#kitBody [data-kit="room.A"]').dispatch_event('change'); pg.wait_for_timeout(300)
        pg.click('#kitBody [data-kact=apply]'); pg.wait_for_timeout(800)
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
        pg.click("[data-tab=olcu]"); pg.wait_for_timeout(300); pg.evaluate("allOn()"); pg.wait_for_timeout(400)
        box = pg.locator('.allbox').first
        ok(box.count() == 1, tag + '«Bütün şkaflar» paneli açılmadı')
        ok(box.locator('select[data-all=body]:visible').count() == 0, tag + 'korpus üçün hələ də açıq siyahı (select) görünür')
        ok(box.locator('.allmat [data-act=decOpen][data-k=body]').count() == 1 and box.locator('.allmat [data-act=decOpen][data-k=facade]').count() == 1, tag + 'korpus/fasad rəng kartı yoxdur')
        wt = box.locator('[data-all=wt]')
        ok(wt.count() >= 8, tag + 'dəzgah rəngləri görünmür: %d' % wt.count())
        # fasadı kataloqdan seç
        box.locator('.allmat [data-act=decOpen][data-k=facade]').scroll_into_view_if_needed(); box.locator('.allmat [data-act=decOpen][data-k=facade]').click(); pg.wait_for_timeout(400)
        ok(pg.locator('#decModal').count() == 1, tag + 'rəng kataloqu açılmadı')
        d = pg.locator('#decModal .decor').nth(3); did = d.get_attribute('data-v'); d.click(); pg.wait_for_timeout(500)
        ok(pg.locator('#decModal').count() == 0, tag + 'seçimdən sonra kataloq bağlanmadı')
        r = json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets.filter(c=>!Engine.isFreeKind(c.kind)).map(c=>c.facade))"))
        ok(len(r) > 3 and all(x == did for x in r), tag + 'fasad bütün şkaflara tətbiq olunmadı: %s / %s' % (did, r[:4]))
        # son seçilən: korpusa bir toxunuşla
        sw = pg.locator('.allbox .allmat [data-act=allMat][data-k=body].dpsw')
        ok(sw.count() >= 1, tag + 'korpus üçün «son» rəng yoxdur')
        if sw.count(): sw.first.click(); pg.wait_for_timeout(400)
        r = json.loads(pg.evaluate("JSON.stringify([...new Set(__skaf.P().cabinets.filter(c=>!Engine.isFreeKind(c.kind)).map(c=>c.body))])"))
        ok(r == [did], tag + 'korpus son rəngdən dəyişmədi: %s' % r)
        # dəzgah
        b = pg.locator('.allbox [data-all=wt][data-v="#1e1e20"]'); b.scroll_into_view_if_needed(); b.click(); pg.wait_for_timeout(500)
        r = json.loads(pg.evaluate("JSON.stringify({c:[...new Set(__skaf.P().cabinets.filter(c=>c.worktop).map(c=>c.worktop.col))],k:(__skaf.P().kit&&__skaf.P().kit.col||{}).wt})"))
        ok(r['c'] == ['#1e1e20'], tag + 'dəzgah rəngi dəyişmədi: %s' % r)
        ok(r['k'] in (None, '#1e1e20'), tag + 'mətbəx ayarında dəzgah rəngi köhnə qaldı: %s' % r)
        ok(pg.locator('.allbox [data-all=wt][data-v="#1e1e20"][aria-pressed=true]').count() == 1, tag + 'seçilən dəzgah rəngi işarələnmədi')
        pg.evaluate("document.querySelector('.allbox').scrollIntoView()")
        if vw < 500: pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'allmat.png'), full_page=False)
        pg.close()
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('OK' if not bad else 'XƏTA: %d' % len(bad))
raise SystemExit(1 if bad else 0)
