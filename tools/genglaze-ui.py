# Moydadır və trümo: «Qapılara güzgü / şüşə» seçimi — güzgü (çöldə / içəridə), pəncərə; hesabda və 3D-də görünür
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ moydadır/trümo güzgü:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    for kind in ['vanReed', 'vanMini', 'truCabinets', 'truCorner', 'truClassic']:
        pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
        if not pg.locator('.tpl[data-kind="%s"]' % kind).count(): ok(False, kind + ': şablon yoxdur'); continue
        pg.evaluate("k=>document.querySelector('.tpl[data-kind=\"'+k+'\"]').click()", kind); pg.wait_for_timeout(700)
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
        pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
        nd = pg.evaluate("(__skaf.C().panels||[]).filter(p=>p.hw==='door'&&!p.dst).length")
        box = pg.locator('.genglaze')
        if not nd: ok(box.count() == 0, kind + ': qapısız modulda bölmə görünür'); continue
        ok(box.count() == 1, kind + ': «Qapılara güzgü / şüşə» bölməsi yoxdur')
        def click(f, v):
            b = pg.locator('.genglaze [data-set="c.gen.%s"][data-v="%s"]' % (f, v))
            ok(b.count() == 1, kind + ': düymə yoxdur %s=%s' % (f, v))
            if b.count(): b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(700)
        st = lambda: pg.evaluate("(()=>{const b=Engine.build(__skaf.C(),__skaf.S());return {m:b.parts.filter(p=>p.mirror).map(p=>p.mirror.side),w:b.parts.filter(p=>p.wins).length}})()")
        click('gz', 'mir'); s = st(); ok(len(s['m']) == nd and all(x == 'out' for x in s['m']), kind + ': güzgü çöldə deyil %s' % s)
        click('gzs', 'in'); s = st(); ok(len(s['m']) == nd and all(x == 'in' for x in s['m']), kind + ': güzgü içəridə deyil %s' % s)
        hw = pg.evaluate("(()=>{const pr={cabinets:[__skaf.C()]},S=__skaf.S(),cut=Engine.cutList(pr,S);return Engine.costing(pr,S,cut,Engine.nestAll(cut,S)).hwl.map(h=>h.name).join('|')})()")
        ok('qapıya yapışdırılır' in hw, kind + ': hesabda qapı güzgüsü yoxdur')
        click('gz', 'win'); s = st(); ok(s['w'] == nd and not s['m'], kind + ': pəncərə yoxdur %s' % s)
        click('gzg', 'fluted'); ok(pg.evaluate("__skaf.C().gen.gzg") == 'fluted', kind + ': şüşə növü seçilmədi')
        m3 = pg.evaluate("(()=>{let n=0;__skaf.V().root.traverse(o=>{if(o.isMesh&&o.userData&&o.userData.glazeWin)n++});return n})()")
        click('gz', ''); s = st(); ok(not s['m'] and not s['w'], kind + ': «Yoxdur» işləmədi %s' % s)
        if kind == 'truCabinets':
            click('gz', 'win'); pg.wait_for_timeout(300)
            pg.locator('.genglaze').screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'genglaze.png'))
            pg.evaluate("closeSheets()"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'genglaze3d.png'))
    br.close()
ok(not errs, 'JS xətaları: ' + str(errs[:3]))
print('moydadır/trümo güzgü/şüşə (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
