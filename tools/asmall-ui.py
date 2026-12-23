# Yığılma birdən (brauzer): «Bütün şkaflar»da üst/alt panel hamısına; TV divarında vitrin + penal üst/alt panel (ortaq, içinə / üstdən)
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ yığılma (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1300, 950, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("""(()=>{const S=__skaf.S(),P=__skaf.P();const tv=Engine.normCabinet(Engine.newCabinet('tvWall',S),S);tv.gen.share=true;tv.panels=Engine.genPanels(tv.gen);
          const h=Engine.newCabinet('hinged',S);h.plinth={type:'legs',h:100};P.cabinets=[h,Engine.newCabinet('wall',S),Engine.normCabinet(tv,S)];P.plan=null;__skaf.ui().cab=2;__skaf.ui().all=false;__skaf.renderAll()})()"""); pg.wait_for_timeout(800)
        # TV divarının öz ayarı: ortaq, içinə
        pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true);document.querySelectorAll('[data-pane]').forEach(x=>x.hidden=false)"); pg.wait_for_timeout(200)
        b = '[data-set="c.gen.ctop"]'
        ok(pg.locator(b).count() == 3, tag + 'TV divarında üst panel seçimi yoxdur (%d)' % pg.locator(b).count())
        pg.locator(b + '[data-v=shIn]').first.click(); pg.wait_for_timeout(600)
        pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true);document.querySelectorAll('[data-pane]').forEach(x=>x.hidden=false)")
        pg.locator('[data-set="c.gen.cbot"][data-v=shUnder]').first.click(); pg.wait_for_timeout(600)
        nm = json.loads(pg.evaluate("JSON.stringify(Engine.build(__skaf.P().cabinets[2],__skaf.S()).parts.map(p=>p.name).filter(n=>/^(Vitrin|Penal).*(üstü|altı)$/.test(n)))"))
        ok(nm == ['Vitrin və penal ortaq üstü', 'Vitrin və penal ortaq altı'] or sorted(nm) == sorted(['Vitrin və penal ortaq üstü', 'Vitrin və penal ortaq altı']), tag + 'ortaq üst/alt alınmadı: %s' % nm)
        # Bütün şkaflar: üstdən + altdan
        pg.evaluate("closeSheets()"); pg.click("[data-tab=olcu]"); pg.wait_for_timeout(300); pg.evaluate("allOn()"); pg.wait_for_timeout(500)
        ok(pg.locator('.allbox [data-all="asmTop.all"]').count() == 2 and pg.locator('.allbox [data-all="asmBot.all"]').count() == 2, tag + '«Bütün şkaflar»da yığılma yoxdur')
        pg.locator('.allbox [data-all="asmTop.all"][data-v=over]').click(); pg.wait_for_timeout(600)
        pg.locator('.allbox [data-all="asmBot.all"][data-v=under]').click(); pg.wait_for_timeout(600)
        r = json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets.map(c=>c.gen?[c.gen.ctop,c.gen.cbot]:[c.top,c.plinth.type==='panel'?'panel':c.bottom]))"))
        ok(r[0] == ['over', 'under'] and r[1][0] == 'over' and r[2] == ['shOver', 'shUnder'], tag + 'hamısına tətbiq olunmadı: %s' % r)
        ok(pg.locator('.allbox [data-all="asmTop.all"][data-v=over][aria-pressed=true]').count() == 1, tag + 'seçim görünmür')
        h = pg.evaluate("(()=>{const b=Engine.build(__skaf.P().cabinets[0],__skaf.S());const t=b.parts.find(p=>p.name==='Üst panel'),s=b.parts.find(p=>p.name==='Yan panel');return [t.box.x,t.box.sx,s.box.y+s.box.sy,t.box.y,b.W]})()")
        ok(abs(h[0]) < 0.6 and abs(h[1] - h[4]) < 0.6 and h[2] <= h[3] + 0.6, tag + 'üst panel yanların üstündə deyil: %s' % h)
        pg.locator('.allbox [data-all="asmTop.all"][data-v=between]').click(); pg.wait_for_timeout(600)
        ok(pg.evaluate("__skaf.P().cabinets[2].gen.ctop") == 'in' and pg.evaluate("__skaf.P().cabinets[0].top") == 'between', tag + 'geri qayıtmadı')
        pg.close()
    ok(not errs, 'JS səhvləri: %s' % errs[:3])
print('✓ yığılma (brauzer) OK' if not bad else '✗ %d problem' % len(bad))
exit(1 if bad else 0)
