# Xəritə: listə sığmayan parçalar ölçü və səbəblə göstərilir; «Listi ... et» / «Kənar təmizləməni 0 et» düymələri problemi aradan qaldırır
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ Sığmayan parçalar (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(500)
    pg.click('.tpl[data-kind="tvWall"]'); pg.wait_for_timeout(800)
    pg.fill('#in-c-gen-H', '2800'); pg.dispatch_event('#in-c-gen-H', 'change'); pg.wait_for_timeout(600)
    pg.click('[data-tab="xerite"]'); pg.wait_for_timeout(800)
    n0 = pg.locator('.xover').count()
    ok(n0 >= 1, 'H=2800-də sığmayan parça xəbərdarlığı olmalıdır')
    ok('2800' in pg.inner_text('.xover >> nth=0') and 'işçi sahə' in pg.inner_text('.xover >> nth=0'), 'xəbərdarlıqda ölçü və işçi sahə yazılmır')
    pg.screenshot(path=SHOT + '/xover-1.png', full_page=False)
    over = "(()=>{const S=__skaf.S(),cut=Engine.cutList(__skaf.P(),S),o=JSON.parse(localStorage.getItem('skafMapOpts')||'null');return Engine.nestAll(cut,S,{kerf:__skaf.ui().mapOpts.kerf,trim:__skaf.ui().mapOpts.trim,noRotate:!__skaf.ui().mapOpts.rot}).reduce((a,n)=>a+n.over.length,0)})()"
    o0 = pg.evaluate(over); ok(o0 > 0, 'sığmayan parça sayı 0: %s' % o0)
    fixes = pg.locator('.xofix').count(); ok(fixes >= 1, '«Listi ... et» düyməsi yoxdur')
    for _ in range(fixes):
        if pg.locator('.xofix').count() == 0: break
        pg.locator('.xofix').first.click(); pg.wait_for_timeout(700)
    o1 = pg.evaluate(over)
    left = pg.locator('.xover').all_inner_texts()
    ok(o1 < o0, 'list böyüdüləndən sonra sığmayanlar azalmadı: %s → %s' % (o0, o1))
    ok(all('damar' in t for t in left), 'qalan xəbərdarlıqlar yalnız damar səbəbli olmalıdır: %s' % left)
    # kənar təmizləmə 0 — başqa layihə ölçüsündə yoxla
    ok(not errs, 'JS xətaları: %s' % errs)
    br.close()
print('Sığmayan parçalar (xəritə): ' + ('OK' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
