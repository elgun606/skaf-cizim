# Mətbəx: alt modulların üstü — 2 planka (standart) və ya bütöv list; qurucuda və «Bütün şkaflar»da; moyka/plitə plankalı qalır
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ alt modulun üstü:', m)
Q = "JSON.stringify(__skaf.P().cabinets.filter(c=>Engine.kitchenOf(c)==='base').map(c=>[Engine.kitRoleOf(c),c.top]))"
import json
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1300, 950, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("(()=>{const p=__skaf.P();p.plan=Engine.kitchenRoom(3600,3000,2700);p.cabinets=[];__skaf.renderAll();openKit();__skaf.ui().kitOpen = { room: 1, app: 1, pts: 1, size: 1, look: 1, vars: 1 };__skaf.ui().kit.o.shape='L';renderKit()})()"); pg.wait_for_timeout(600)
        b = '#kitBody [data-kit="o.extra.btop"]'
        ok(pg.locator(b).count() == 2, tag + 'qurucuda seçim yoxdur')
        ok(pg.locator(b + '[data-v=rails][aria-pressed=true]').count() == 1, tag + 'standart 2 planka seçilməyib')
        pg.locator(b + '[data-v=full]').click(); pg.wait_for_timeout(400)
        ok(pg.locator(b + '[data-v=full][aria-pressed=true]').count() == 1, tag + 'bütöv list seçilmədi')
        pg.locator('#kitBody [data-kact=apply]').first.click(); pg.wait_for_timeout(1500)
        r = json.loads(pg.evaluate(Q))
        ok(len(r) > 4, tag + 'mətbəx qurulmadı: %s' % r)
        ok(all((t == 'rails') == (role in ('sink', 'hob', 'dw', 'wm')) for role, t in r), tag + 'bütöv list tətbiq olunmadı: %s' % r)
        cut = pg.evaluate("Engine.cutList(__skaf.P(),__skaf.S(),false).groups.flatMap(g=>g.rows).filter(r=>r.name==='Üst planka').reduce((a,r)=>a+r.qty,0)")
        # «Bütün şkaflar»dan geri: 2 planka
        pg.evaluate("closeSheets()"); pg.click("[data-tab=olcu]"); pg.wait_for_timeout(300); pg.evaluate("allOn()"); pg.wait_for_timeout(500)
        ok(pg.locator('.allbox [data-all=btop][data-v=full][aria-pressed=true]').count() == 1, tag + '«Bütün şkaflar»da bütöv list görünmür')
        pg.locator('.allbox [data-all=btop][data-v=rails]').click(); pg.wait_for_timeout(600)
        r = json.loads(pg.evaluate(Q)); ok(all(t == 'rails' for _, t in r), tag + 'planka qayıtmadı: %s' % r)
        cut2 = pg.evaluate("Engine.cutList(__skaf.P(),__skaf.S(),false).groups.flatMap(g=>g.rows).filter(r=>r.name==='Üst planka').reduce((a,r)=>a+r.qty,0)")
        ok(cut2 > cut, tag + 'kəsimdə planka sayı artmadı: %s → %s' % (cut, cut2))
        ok(pg.evaluate("__skaf.P().kit.extra.btop") == 'rails', tag + 'mətbəx ayarında yazılmadı')
        pg.close()
    ok(not errs, 'JS səhvləri: %s' % errs[:3])
print('✓ alt modulun üstü (brauzer) OK' if not bad else '✗ %d problem' % len(bad))
exit(1 if bad else 0)
