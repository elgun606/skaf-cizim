# Penalda duxovka / mikrodalğalı: standart aşağı (duxovka 500, mikro onun düz üstündə — arada siyirmə / qapı yoxdur), penalın redaktorunda müştəriyə görə aşağı-yuxarı
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ penal cihazları:', m)
APP = "(t=>{const c=__skaf.P().cabinets.find(q=>/Duxovka|Mikrodalğalı penalı/.test(q.name));const a=(c.kapp||[]).find(q=>q.t===t);return a?a.y:null})"
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    for mwp in ['tall', 'sep']:
        tag = '[' + mwp + '] '
        o = "{shape:'line',walls:[0],oven:{place:'%s',W:595,H:595,D:560},mw:{place:'tall',W:595,H:380,D:400}}" % ('tall' if mwp == 'tall' else 'hob')
        pg.evaluate("""(()=>{const S=__skaf.S();let p=Engine.normProject({cabinets:[],plan:Engine.kitchenRoom(4200,3000,2700)},S);p=Engine.kitchenApply(p,S,%s).project;
          const P=__skaf.P();Object.assign(P,{cabinets:p.cabinets,plan:p.plan,kit:p.kit,kplinth:p.kplinth});__skaf.ui().cab=P.cabinets.findIndex(q=>/Duxovka|Mikrodalğalı penalı/.test(q.name));__skaf.ui().all=false;__skaf.renderAll()})()""" % o); pg.wait_for_timeout(900)
        if mwp == 'tall':
            ok(pg.evaluate(APP + "('oven')") == 500, tag + 'standart duxovka 500-də deyil: %s' % pg.evaluate(APP + "('oven')"))
            ok(pg.evaluate(APP + "('mw')") == 500 + 595 + 23, tag + 'mikro duxovkanın üstündə deyil: %s' % pg.evaluate(APP + "('mw')"))
            b = pg.locator('[data-kmod="oven.y"][data-v="800"]'); ok(b.count() == 1, tag + 'duxovka hündürlüyü düyməsi yoxdur')
            if b.count(): b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(900)
            ok(pg.evaluate(APP + "('oven')") == 800, tag + 'duxovka 800-ə qalxmadı: %s' % pg.evaluate(APP + "('oven')"))
            inp = pg.locator('input[data-kmod="oven.y"]'); inp.first.fill('420'); inp.first.dispatch_event('change'); pg.wait_for_timeout(900)
            ok(pg.evaluate(APP + "('oven')") == 420, tag + 'öz ölçü yazılmadı: %s' % pg.evaluate(APP + "('oven')"))
            ok(pg.locator('[data-kmod="mw.y"]').count() == 0 and pg.locator('[data-kmod="mw.stack"][data-v="1"][aria-pressed=true]').count() == 1, tag + 'standart «düz üstündə» seçilməyib')
            ok(pg.evaluate(APP + "('mw')") == 420 + 595 + 23, tag + 'mikro duxovka ilə birlikdə enmədi: %s' % pg.evaluate(APP + "('mw')"))
            dz = pg.evaluate("(()=>{const c=__skaf.C();return (c.sections[0].dz||[]).length})()")
            ok(dz == 1, tag + 'duxovka ilə mikro arasında qapı / rəf qutusu var (%d qapı zonası)' % dz)
            pg.evaluate("(()=>{const p=__skaf.P();p.kit.mw.y=1300;})()")
            b2 = pg.locator('[data-kmod="oven.y"][data-v="600"]'); b2.first.scroll_into_view_if_needed(); b2.first.click(); pg.wait_for_timeout(900)
            ok(pg.evaluate(APP + "('mw')") == 600 + 595 + 23, tag + 'standartda (üst-üstə) köhnə mikro ayarı ara yaradır: %s' % pg.evaluate(APP + "('mw')"))
            # seçim: yuxarıda, arada qapılı rəf — və geri
            b3 = pg.locator('[data-kmod="mw.stack"][data-v="0"]'); ok(b3.count() == 1, tag + '«Yuxarıda» seçimi yoxdur')
            if b3.count(): b3.first.scroll_into_view_if_needed(); b3.first.click(); pg.wait_for_timeout(900)
            b4 = pg.locator('[data-kmod="mw.y"][data-v="1500"]'); ok(b4.count() == 1, tag + 'yuxarıda seçiləndə hündürlük düymələri yoxdur')
            if b4.count(): b4.first.scroll_into_view_if_needed(); b4.first.click(); pg.wait_for_timeout(900)
            ok(pg.evaluate(APP + "('mw')") == 1500 and pg.evaluate(APP + "('oven')") == 600, tag + 'mikro 1500-ə qalxmadı: %s' % pg.evaluate(APP + "('mw')"))
            ok(pg.evaluate("(__skaf.C().sections[0].dz||[]).length") == 2, tag + 'arada qapılı rəf yaranmadı')
            b5 = pg.locator('[data-kmod="mw.stack"][data-v="1"]'); b5.first.scroll_into_view_if_needed(); b5.first.click(); pg.wait_for_timeout(900)
            ok(pg.evaluate(APP + "('mw')") == 600 + 595 + 23 and pg.evaluate("(__skaf.C().sections[0].dz||[]).length") == 1, tag + 'üst-üstə geri qayıtmadı')
            ok(pg.evaluate("__skaf.P().kit.oven.y") == 600, tag + 'ayar mətbəx parametrlərində saxlanmadı')
            pg.screenshot(path=SHOT + '/ovenpos.png')
        else:
            ok(pg.evaluate(APP + "('mw')") == 1000, tag + 'ayrıca mikro standart 1000-də deyil: %s' % pg.evaluate(APP + "('mw')"))
            b = pg.locator('[data-kmod="mw.y"][data-v="800"]'); ok(b.count() == 1, tag + 'mikro düyməsi yoxdur')
            if b.count(): b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(900)
            ok(pg.evaluate(APP + "('mw')") == 800, tag + 'mikro 800-ə düşmədi: %s' % pg.evaluate(APP + "('mw')"))
        ov = pg.evaluate("(()=>{const c=__skaf.C(),b=Engine.build(c,__skaf.S());return [].concat(...warnCollect([{i:__skaf.ui().cab,c,b}]).map(g=>g.items)).filter(x=>x.lvl==='err').map(x=>x.msg)})()")
        ok(not ov, tag + 'səhv: %s' % ov[:2])
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('Penal cihazları:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
