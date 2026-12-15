# Laminat kataloqu: kafellər bir faylda (sprite) — kataloq açılanda yüzlərlə kiçik şəkil yüklənmir; sprite xəritəsi bütün dekorları əhatə edir
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []; req = []
def ok(c, m):
    if not c: bad.append(m); print('■ kataloq sprite:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.on('request', lambda r: req.append(r.url) if '/img/' in r.url else None)
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    miss = pg.evaluate("Engine.ALL_DECORS.filter(d=>d.pic&&!(window.DECOR_SPR&&DECOR_SPR.map[d.id])).map(d=>d.id)")
    ok(not miss, 'sprite-da olmayan dekor: %s (python3 tools/decor-sprite.py)' % miss[:5])
    files = pg.evaluate("DECOR_SPR.files.map(f=>f[0])")
    ok(all(os.path.exists(ROOT + '/www/' + f) for f in files), 'sprite faylı yoxdur')
    sw = open(ROOT + '/www/sw.js').read(); ok(all(('"%s"' % f) in sw for f in files), 'sw.js-də sprite siyahısı köhnədir')
    req.clear()
    pg.evaluate("openSheet('#shSettings')"); pg.wait_for_timeout(400)
    for cid in pg.evaluate("Engine.DECOR_CATS.filter(c=>c.site).map(c=>c.id)"):
        pg.evaluate("document.querySelector('#setBody [data-act=\"decCat\"][data-v=\"%s\"]').click()" % cid); pg.wait_for_timeout(700)
    small = [u for u in req if '/t/' in u]; spr = set(u.split('/www/')[-1] for u in req if '/sprite-' in u)
    ok(not small and len(spr) <= len(files), 'kataloq açılanda ayrıca şəkillər yükləndi: %d kiçik, %d sprite' % (len(small), len(spr)))
    # kafel görünüşü: fon sprite-dan, mövqe faizlə
    bg = pg.evaluate("(()=>{const b=[...document.querySelectorAll('#setBody [data-act=\"catAdd\"]')].find(x=>DECOR_SPR.map[x.dataset.v]);return b?getComputedStyle(b.querySelector('i')).backgroundImage:'yoxdur'})()")
    ok('sprite-' in bg, 'kafel fonu sprite deyil: %s' % bg[:80])
    pg.evaluate("document.querySelector('#setBody [data-act=\"decCat\"][data-v=\"egg\"]').click()"); pg.wait_for_timeout(900)
    pg.screenshot(path=SHOT + '/sprite-egger.png')
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('Kataloq sprite testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
