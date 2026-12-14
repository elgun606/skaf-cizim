# Mətbəx: tac · yan dekor · kürsü pəncərəsi (brauzer) və səliqəli 3D alətlər paneli
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ mətbəx dekoru (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1300, 950, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("""(()=>{const S=__skaf.S();let p=Engine.normProject({cabinets:[],plan:Engine.kitchenRoom(4200,3000,2700)},S);p=Engine.kitchenApply(p,S,{shape:'line',walls:[0],runs:[3000]}).project;
          const P=__skaf.P();Object.assign(P,{cabinets:p.cabinets,plan:p.plan,kit:p.kit,kplinth:p.kplinth});delete P.ktac;delete P.klight;__skaf.ui().cab=1;__skaf.ui().all=false;__skaf.renderAll()})()"""); pg.wait_for_timeout(900)
        ok(pg.locator('[data-act=dcOpen]').count() == 1, tag + 'mətbəx modulunda «Tac · yan dekor · kürsü» düyməsi yoxdur')
        pg.evaluate("document.querySelector('[data-act=dcOpen]').click()"); pg.wait_for_timeout(600)
        ok(pg.locator('#shDecor:not([hidden])').count() == 1, tag + 'pəncərə açılmadı')
        P = lambda: json.loads(pg.evaluate("JSON.stringify(__skaf.P())"))
        pg.click('[data-act=dcTog][data-k=ktac]'); pg.wait_for_timeout(400)
        ok(P().get('ktac', {}).get('type') == 'flat', tag + 'tac açılmadı')
        pg.click('[data-act=dcSet][data-k="ktac.type"][data-v=karniz]'); pg.wait_for_timeout(400)
        pg.click('[data-act=dcSet][data-k="ktac.h"][data-v="100"]'); pg.wait_for_timeout(400)
        t = P()['ktac']; ok(t['type'] == 'karniz' and t['h'] == 100, tag + 'tacın növü / hündürlüyü dəyişmədi: ' + str(t))
        ok('səviyyə' in pg.inner_text('#decorBody'), tag + 'tacın xülasəsi yoxdur')
        pg.fill('[data-dk="ktac.over"]', '15'); pg.dispatch_event('[data-dk="ktac.over"]', 'change'); pg.wait_for_timeout(400)
        ok(P()['ktac']['over'] == 15, tag + 'çıxıntı yazılmadı')
        pg.evaluate("document.querySelector('[data-act=dcTog][data-k=klight]').click()"); pg.wait_for_timeout(400)
        ok('klight' in P(), tag + 'işıq plankası açılmadı')
        # kürsü: hündürlük bütün alt modullara
        pg.click('[data-act=dcSet][data-k=legH][data-v="150"]'); pg.wait_for_timeout(500)
        ok(all(c['plinth']['h'] == 150 for c in P()['cabinets'] if c.get('kis') and not c.get('elev') and c['plinth']['type'] == 'legs'), tag + 'ayaq hündürlüyü dəyişmədi')
        # yan panel
        n = pg.locator('[data-act=dcSide]').count(); ok(n >= 1, tag + 'açıq yan tapılmadı')
        if n:
            pg.click('[data-act=dcSideAll][data-v="1"]'); pg.wait_for_timeout(400)
            ok(pg.locator('[data-act=dcSide][aria-checked=false]').count() == 0, tag + '«Hamısına qoy» işləmədi')
            pg.click('[data-act=dcSideAll][data-v="0"]'); pg.wait_for_timeout(400)
            ok(pg.locator('[data-act=dcSide][aria-checked=true]').count() == 0, tag + '«Hamısını götür» işləmədi')
        cl = pg.evaluate("JSON.stringify(Engine.cutList(__skaf.P(),__skaf.S()))")
        ok('Tac (mətbəx)' in cl and 'Tac qapağı' in cl and 'İşıq plankası' in cl, tag + 'tac kəsim siyahısına düşmədi')
        pg.evaluate("closeSheets()"); pg.evaluate("setTab('3d')"); pg.wait_for_timeout(1500); pg.click('[data-scope=all]'); pg.wait_for_timeout(2500)
        ok(pg.evaluate("(()=>{let n=0;__skaf.V().root.traverse(o=>{if(o.userData&&o.userData.kdecor)n++});return n})()") > 0, tag + '3D-də tac görünmür')
        # alətlər paneli: qruplar və etiketlər
        ok(pg.locator('.vtools .vgrp').count() >= 5, tag + '3D alətləri qruplanmayıb')
        bx = pg.eval_on_selector_all('.vtools .vgrp:not([hidden])', 'els=>els.map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})')
        ok(all(b[2] <= vw + 1 for b in bx), tag + 'alətlər ekrandan çıxır')
        ok(not any(a[0] < b[2] - 1 and b[0] < a[2] - 1 and a[1] < b[3] - 1 and b[1] < a[3] - 1 for i, a in enumerate(bx) for b in bx[i + 1:]), tag + 'alətlər üst-üstə düşür')
        if vw > 1000: pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'decor_3d.png'))
        pg.close()
    br.close()
ok(not errs, 'JS xətaları: ' + str(errs[:3]))
print('mətbəx dekoru (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
