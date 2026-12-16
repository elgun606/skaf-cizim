# Əsas qapı və antresol qapısı ayrıca: bölmə redaktorunda iki seçim, qapı redaktorunda «sil» düyməsi — biri silinəndə o biri qalır
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ antresol qapısı (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1400, 1000, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("""(()=>{const S=__skaf.S();__skaf.P().cabinets=[Engine.normCabinet(Engine.newCabinet('hinged',S),S)];__skaf.ui().cab=0;__skaf.ui().sec=0;__skaf.ui().all=false;__skaf.renderAll()})()"""); pg.wait_for_timeout(600)
        cnt = lambda nm: pg.evaluate("Engine.build(__skaf.P().cabinets[0],__skaf.S()).parts.filter(p=>p.group==='door'&&p.sec===0&&p.name===%r).length" % nm)
        pane = pg.locator('[data-act=pane][data-v=sec]')
        if pane.count(): pg.evaluate("document.querySelector('[data-act=pane][data-v=sec]').click()"); pg.wait_for_timeout(400)
        m0, a0 = cnt('Qapı'), cnt('Antresol qapısı'); ok(m0 > 0 and a0 > 0, tag + 'başlanğıc: %d / %d' % (m0, a0))
        ok(pg.locator('#secEd [data-set="s.adoors"]').count() == 4, tag + 'antresol qapısı seçimi görünmür')
        ok(pg.locator('#secEd [data-set="s.adoors"][data-v="-1"][aria-pressed=true]').count() == 1, tag + 'standart «əsas qapı kimi» seçili deyil')
        # əsas qapını sil → antresol qalır
        pg.click('#secEd [data-set="s.doors"][data-v="0"]'); pg.wait_for_timeout(500)
        ok(cnt('Qapı') == 0 and cnt('Antresol qapısı') == a0, tag + 'əsas qapı silinəndə antresol getdi: %d / %d' % (cnt('Qapı'), cnt('Antresol qapısı')))
        # əsas qapını qaytar
        pg.click('#secEd [data-set="s.doors"][data-v="2"]'); pg.wait_for_timeout(500)
        ok(cnt('Qapı') == 2 and cnt('Antresol qapısı') == a0, tag + 'əsas qapı qaytarılmadı')
        # antresolu sil → əsas qalır
        pg.click('#secEd [data-set="s.adoors"][data-v="0"]'); pg.wait_for_timeout(500)
        ok(cnt('Qapı') == 2 and cnt('Antresol qapısı') == 0, tag + 'antresol silinmədi və ya əsas getdi')
        pg.click('#secEd [data-set="s.adoors"][data-v="1"]'); pg.wait_for_timeout(500)
        ok(cnt('Antresol qapısı') == 1 and cnt('Qapı') == 2, tag + 'antresol 1 qapı olmadı')
        # geri al
        pg.evaluate("__skaf.P().cabinets[0].sections[0].adoors=-1;__skaf.P().cabinets[0].sections[0].doors=-1;__skaf.renderAll()"); pg.wait_for_timeout(400)
        # qapı redaktorundan sil: antresol
        ak = pg.evaluate("Engine.build(__skaf.P().cabinets[0],__skaf.S()).parts.find(p=>p.sec===0&&p.name==='Antresol qapısı').key")
        pg.evaluate("openPart(%r)" % ak); pg.wait_for_timeout(600)
        b = pg.locator('#partBody [data-act=doorRowDel]'); ok(b.count() == 1, tag + 'antresol qapısında «sil» düyməsi yoxdur')
        if b.count(): b.first.click(); pg.wait_for_timeout(600)
        ok(cnt('Antresol qapısı') == 0 and cnt('Qapı') == m0, tag + 'redaktordan antresol silinmədi: %d / %d' % (cnt('Qapı'), cnt('Antresol qapısı')))
        pg.evaluate("__skaf.P().cabinets[0].sections[0].adoors=-1;__skaf.renderAll()"); pg.wait_for_timeout(400)
        mk = pg.evaluate("Engine.build(__skaf.P().cabinets[0],__skaf.S()).parts.find(p=>p.sec===0&&p.name==='Qapı').key")
        pg.evaluate("openPart(%r)" % mk); pg.wait_for_timeout(600)
        b = pg.locator('#partBody [data-act=doorRowDel]')
        if b.count(): b.first.click(); pg.wait_for_timeout(600)
        ok(cnt('Qapı') == 0 and cnt('Antresol qapısı') == a0, tag + 'redaktordan əsas qapı silinəndə antresol getdi: %d / %d' % (cnt('Qapı'), cnt('Antresol qapısı')))
        # geri al (undo)
        pg.keyboard.press('Control+z'); pg.wait_for_timeout(500)
        ok(cnt('Qapı') == m0, tag + 'geri al işləmədi: %d' % cnt('Qapı'))
        if vw > 1000:
            pg.evaluate("document.querySelector('[data-act=pane][data-v=sec]')&&document.querySelector('[data-act=pane][data-v=sec]').click()"); pg.wait_for_timeout(300)
            pg.locator('#secEd').screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'antdoor.png'))
        pg.close()
    br.close()
ok(not errs, 'JS xətaları: ' + str(errs[:3]))
print('antresol qapısı (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
