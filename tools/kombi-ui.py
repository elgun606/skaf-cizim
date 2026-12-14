# Kombi şkafı: kombinin yeri (aşağı / orta / yuxarı, mm) və altında / üstündə rəf, siyirmə (brauzer)
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ kombi (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1300, 950, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("""(()=>{const S=__skaf.S(),P=__skaf.P();P.cabinets=[Engine.normCabinet(Engine.newCabinet('kombi2',S),S)];P.plan=null;__skaf.ui().cab=0;__skaf.ui().all=false;__skaf.ui().sec=0;__skaf.renderAll()})()"""); pg.wait_for_timeout(600)
        pg.evaluate("document.querySelector('[data-tab=olcu]').click()"); pg.wait_for_timeout(300)
        pg.evaluate("document.querySelector('[data-act=pane][data-v=sec]').click()"); pg.wait_for_timeout(400)
        ok(pg.locator('#secEd .kombibox').count() == 1, tag + 'kombi redaktoru görünmür')
        K = lambda: json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets[0].sections[0].kombi)"))
        ok(pg.locator('#secEd .kmap .kzk').count() == 1, tag + 'kombinin sxemi yoxdur')
        R = json.loads(pg.evaluate("JSON.stringify(Engine.kombiRange(__skaf.P().cabinets[0],__skaf.S(),0))"))
        for v in ('low', 'high', 'mid'):
            pg.click('#secEd [data-act=kombiPos][data-v=%s]' % v); pg.wait_for_timeout(350)
            ok(K()['y'] == R[v], tag + 'yer «%s» tətbiq olunmadı: %s ≠ %s' % (v, K()['y'], R[v]))
            ok(pg.locator('#secEd [data-act=kombiPos][data-v=%s][aria-pressed=true]' % v).count() == 1, tag + 'seçilən yer işarələnmədi: ' + v)
        pg.fill('#in-s-kombi-y', '1250'); pg.dispatch_event('#in-s-kombi-y', 'change'); pg.wait_for_timeout(400)
        ok(K()['y'] == 1250, tag + 'mm ilə hündürlük yazılmadı')
        # tüstü borusu yuxarı: üstdə siyirmə seçimi yoxdur, rəf var
        pg.click('#secEd [data-act=kombiSet][data-f=above][data-v=drawers]'); pg.wait_for_timeout(350)
        ok(K()['above'] == 'shelves' and 'divara' in pg.inner_text('#toast'), tag + 'boru yuxarıdırsa üst siyirmə əvəzinə rəf və izah olmalıdır')
        pg.click('#secEd [data-act=kombiSet][data-f=above][data-v=shelves]'); pg.wait_for_timeout(350)
        ok(K()['above'] == 'shelves' and pg.locator('#in-s-kombi-an').count() == 1, tag + 'üst rəf seçilmədi')
        # kombi ən yuxarıda + üst rəf sayı artır: kombi avtomatik aşağı köçür, rəflər qoyulur
        pg.click('#secEd [data-act=kombiPos][data-v=high]'); pg.wait_for_timeout(350); y0 = K()['y']
        pg.click('#secEd .step[data-k="s.kombi.an"] [data-act=inc]'); pg.wait_for_timeout(400)
        n2 = pg.evaluate("Engine.build(__skaf.P().cabinets[0],__skaf.S()).parts.filter(p=>p.name==='Rəf'&&p.sec===0&&p.box.y>__skaf.P().cabinets[0].sections[0].kombi.y).length")
        ok(K()['an'] == 2 and K()['y'] < y0 and n2 == 2, tag + 'say artanda kombi aşağı köçmədi: y %s → %s, rəf %s' % (y0, K()['y'], n2))
        pg.click('#secEd .step[data-k="s.kombi.an"] [data-act=dec]'); pg.wait_for_timeout(300)
        pg.fill('#in-s-kombi-y', '1250'); pg.dispatch_event('#in-s-kombi-y', 'change'); pg.wait_for_timeout(400)
        b = json.loads(pg.evaluate("JSON.stringify((()=>{const b=Engine.build(__skaf.P().cabinets[0],__skaf.S());return b.parts.filter(p=>p.name==='Rəf'&&p.sec===0).map(p=>[p.box.y,(p.ops&&p.ops.holes||[]).length])})())"))
        ok(len(b) == 1 and b[0][0] > 1250 + K()['H'] and b[0][1] >= 1, tag + 'üst rəf yoxdur və ya boru deşiyi yoxdur: ' + str(b))
        # boru divara: üstdə siyirmə
        pg.click('#secEd [data-act=kombiSet][data-f=flue][data-v=back]'); pg.wait_for_timeout(350)
        pg.click('#secEd [data-act=kombiSet][data-f=above][data-v=drawers]'); pg.wait_for_timeout(350)
        pg.click('#secEd [data-act=kombiSet][data-f=below][data-v=drawers]'); pg.wait_for_timeout(350)
        pg.click('#secEd [data-act=kombiPos][data-v=mid]'); pg.wait_for_timeout(350)
        d = json.loads(pg.evaluate("JSON.stringify(Engine.build(__skaf.P().cabinets[0],__skaf.S()).secs[0].drawers.map(d=>d.kz))"))
        ok(d.count('a') == 1 and d.count('b') == 2, tag + 'altında 2, üstündə 1 siyirmə olmalıdır: ' + str(d))
        ok('1 siyirmə' in pg.inner_text('#secEd .kmap') and '2 siyirmə' in pg.inner_text('#secEd .kmap'), tag + 'sxemdə siyirmələr yoxdur')
        w = json.loads(pg.evaluate("JSON.stringify(Engine.build(__skaf.P().cabinets[0],__skaf.S()).warn.filter(w=>/kombi/i.test(w)&&!/dərinlik azdır/.test(w)))"))
        ok(not w, tag + 'xəbərdarlıq: ' + str(w))
        bx = pg.eval_on_selector('#secEd .kombibox', 'e=>{const r=e.getBoundingClientRect();return [r.left,r.right]}')
        ok(bx[1] <= vw + 1, tag + 'kombi paneli ekrandan çıxır')
        pg.evaluate("document.querySelector('#secEd .kombibox').scrollIntoView()"); pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'kombi_%d.png' % vw))
        pg.close()
    br.close()
ok(not errs, 'JS xətaları: ' + str(errs[:3]))
print('kombi (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
