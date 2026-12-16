# Qapıların rəngi birdən (brauzer): «Bütün şkaflar» və «Qapılar» rejimində — hamısı (standart) və penallar ayrıca
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ qapı rəngi (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1400, 1000, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("""(()=>{const S=__skaf.S();let p=Engine.normProject({cabinets:[],plan:Engine.kitchenRoom(4200,3200,2700)},S);p=Engine.kitchenApply(p,S,{shape:'L',walls:[0,1],penal:{n:1,W:600,at:'next'}}).project;
          const h=Engine.newCabinet('hinged',S);h.mods={};p.cabinets.push(h);const P=__skaf.P();P.cabinets=p.cabinets;P.plan=p.plan;P.kit=p.kit;
          const c=P.cabinets[0],d=Engine.build(c,S).parts.find(q=>q.group==='door'&&q.key);if(d){c.mods=c.mods||{};c.mods[d.key]={matId:S.materials[3].id}}
          __skaf.renderAll()})()"""); pg.wait_for_timeout(1000)
        pg.evaluate("closeSheets()"); pg.click("[data-tab=olcu]"); pg.wait_for_timeout(300); pg.evaluate("allOn()"); pg.wait_for_timeout(500)
        ok(pg.locator('.allbox .dcol').count() == 1, tag + '«Qapıların rəngi» yoxdur')
        segs = pg.eval_on_selector_all('.allbox .dcol [data-act=dcolGrp]', 'els=>els.map(e=>e.textContent)')
        ok(any('Hamısı' in s and 'standart' in s for s in segs) and any('Penallar' in s for s in segs) and any('Üst modullar' in s for s in segs), tag + 'qruplar: %s' % segs)
        ok(pg.locator('.allbox .dcol [data-act=dcolGrp][data-v=all][aria-pressed=true]').count() == 1, tag + 'standart «Hamısı» seçilməyib')
        # hamısı
        pg.locator('.allbox .dcol [data-act=decOpen]').click(); pg.wait_for_timeout(400)
        d = pg.locator('#decModal .decor').nth(4); a = d.get_attribute('data-v'); d.click(); pg.wait_for_timeout(700)
        L = json.loads(pg.evaluate("JSON.stringify(Engine.doorCheck(__skaf.P(),__skaf.S()).map(d=>d.matId))"))
        ok(len(L) > 10 and all(x == a for x in L), tag + 'hamısına tətbiq olunmadı: %s' % [x for x in L if x != a][:5])
        # penallar ayrıca
        pg.locator('.allbox .dcol [data-act=dcolGrp][data-v=tall]').click(); pg.wait_for_timeout(400)
        ok(pg.locator('.allbox .dcol [data-act=dcolGrp][data-v=tall][aria-pressed=true]').count() == 1, tag + 'Penallar seçilmədi')
        pg.locator('.allbox .dcol [data-act=decOpen]').click(); pg.wait_for_timeout(400)
        d = pg.locator('#decModal .decor').nth(9); b = d.get_attribute('data-v'); d.click(); pg.wait_for_timeout(700)
        R = json.loads(pg.evaluate("JSON.stringify(Engine.doorCheck(__skaf.P(),__skaf.S()).map(d=>[Engine.facGroupOf(__skaf.P().cabinets[d.ci]),d.matId]))"))
        ok(any(g == 'tall' for g, m in R), tag + 'penal qapısı yoxdur')
        ok(all(m == (b if g == 'tall' else a) for g, m in R), tag + 'penal ayrıca alınmadı: %s' % [x for x in R if x[1] != (b if x[0] == 'tall' else a)][:5])
        # Qapılar rejimində də var
        pg.evaluate("__skaf.ui().all=false;__skaf.ui().cab=__skaf.P().cabinets.length-1;__skaf.renderAll()"); pg.wait_for_timeout(500)
        pg.evaluate("document.querySelector('.drentry').click()"); pg.wait_for_timeout(700)
        ok(pg.locator('#doorsBody .drcol .dcol').count() == 1, tag + 'Qapılar rejimində rəng bloku yoxdur')
        pg.locator('#doorsBody .dcol [data-act=dcolGrp][data-v=all]').click(); pg.wait_for_timeout(400)
        pg.evaluate("document.querySelector('#doorsBody .dcol details').open=true"); pg.select_option('#doorsBody .dcol select[data-all=facade]', index=2); pg.wait_for_timeout(700)
        c = pg.evaluate("document.querySelector('#doorsBody .dcol select').value")
        L = json.loads(pg.evaluate("JSON.stringify(Engine.doorCheck(__skaf.P(),__skaf.S()).map(d=>d.matId))"))
        ok(all(x == c for x in L), tag + 'Qapılar rejimindən hamısına tətbiq olunmadı')
        # geri al
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(300); pg.keyboard.press('Control+z'); pg.wait_for_timeout(600)
        pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'doorcol-%d.png' % vw))
        pg.close()
    ok(not errs, 'JS səhvləri: %s' % errs[:3])
print('✓ qapı rəngi (brauzer) OK' if not bad else '✗ %d problem' % len(bad))
exit(1 if bad else 0)
