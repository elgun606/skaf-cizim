# Daraq (oval başlı reyka) CNC naxışı və yuxarı açılan qapının tutacaq yeri — brauzerdə
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ daraq / tutacaq (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400); pg.click('.tpl[data-kind="tvSym"]'); pg.wait_for_timeout(800)
    # xonça → daraq
    pg.evaluate("document.querySelector('button[data-set=\"c.gen.dsty\"][data-v=\"xonca\"]').click()"); pg.wait_for_timeout(500)
    n = pg.evaluate("document.querySelectorAll('button[data-set=\"c.gen.dpat\"][data-v=\"reed\"], button[data-set=\"c.gen.dpat\"][data-v=\"reedFull\"]').length")
    ok(n == 2, 'daraq naxış düymələri yoxdur: %s' % n)
    pg.evaluate("document.querySelector('button[data-set=\"c.gen.dpat\"][data-v=\"reed\"]').click()"); pg.wait_for_timeout(500)
    r = pg.evaluate("(()=>{const c=__skaf.C(),b=Engine.build(c,__skaf.S());return b.parts.filter(p=>p.ops&&p.ops.cnc).map(p=>[p.ops.cnc.p,p.ops.cnc.s])})()")
    ok(len(r) > 0 and all(x[0] == 'reed' and x[1] == 30 for x in r), 'qapılarda daraq naxışı yoxdur: %s' % r[:3])
    pg.wait_for_timeout(1500)
    gv = pg.evaluate("""(()=>{const V=__skaf.V(),T=window.THREE;let n=0,badN=0;V.scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.polygonOffsetFactor===-2){n++;const b=new T.Box3().setFromObject(o);if(!isFinite(b.min.x)||!isFinite(b.max.y)||b.max.x-b.min.x<50)badN++}});return [n,badN]})()""")
    ok(gv[0] > 0 and gv[1] == 0, '3D-də CNC yivləri yoxdur və ya yanlış yerdədir: %s' % gv)
    # üst qaldırıcılı qapı: tutacaq aşağıda; «Yuxarıda» seçilir
    hv = "(()=>{const c=__skaf.C(),b=Engine.build(c,__skaf.S());return b.parts.filter(p=>p.lift&&p.handle&&!p.handle.none).map(p=>p.handle.v<p.box.sy/2?'aşağı':'yuxarı')})()"
    a = pg.evaluate(hv); ok(a and all(x == 'aşağı' for x in a), 'yuxarı açılan qapıda tutacaq aşağıda deyil: %s' % a)
    ok(pg.locator('select[data-k="c.gen.dr.u0.hp"]').count() == 1, 'TV qapısında tutacaq yeri seçimi yoxdur')
    pg.select_option('select[data-k="c.gen.dr.u0.hp"]', 'top'); pg.wait_for_timeout(500)
    a = pg.evaluate(hv); ok('yuxarı' in a, 'tutacaq yeri dəyişmədi: %s' % a)
    pg.wait_for_timeout(1200); pg.screenshot(path=SHOT + '/reed-tv.png')
    # sərbəst panel vərəqində «Tutacağın yeri»
    pid = pg.evaluate("__skaf.C().panels.find(p=>p.hw==='door').id")
    pg.evaluate("openPart('fp:%s')" % pid); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('button[data-act=\"fpDoor\"][data-f=\"hp\"][data-x=\"center\"]').click()"); pg.wait_for_timeout(500)
    ok(pg.evaluate("__skaf.C().panels.find(p=>p.id==='%s').hp" % pid) == 'center', 'paneldə tutacaq yeri dəyişmədi')
    ok(not errs, 'JS xətaları: %s' % errs[:3])
    br.close()
print('daraq / tutacaq UI: ' + ('%d XƏTA' % len(bad) if bad else 'keçdi')); raise SystemExit(1 if bad else 0)
