# «Qapılar» rejimi: sərbəst panelli dolabların (dəhliz, TV divarı) qapıları da siyahıda, ✎ paneli açır
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ sərbəst qapılar:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    n0 = pg.evaluate("Engine.doorCheck(__skaf.P(),__skaf.S()).length")
    pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('.tpl[data-kind=\"hallClassic\"]').click()"); pg.wait_for_timeout(1000)
    L = pg.evaluate("Engine.doorCheck(__skaf.P(),__skaf.S()).filter(d=>d.free).map(d=>[d.name,d.hingeN,d.pkey])")
    ok(len(L) >= 6 and all(x[1] >= 2 and x[2] for x in L), 'dəhliz qapıları: %s' % L[:3])
    ci = pg.evaluate("__skaf.ui().cab")
    pg.evaluate("openDoors('cab')"); pg.wait_for_timeout(500)
    ok(pg.locator('#doorsBody .drrow').count() >= n0 + len(L), 'siyahıda sərbəst qapılar yoxdur')
    ids = pg.evaluate("[...document.querySelectorAll('#doorsBody [data-act=drEdit]')].map(b=>b.dataset.id)")
    ok(len(ids) == len(set(ids)), 'qapı id-ləri təkrarlanır')
    fid = [i for i in ids if i.startswith(str(ci) + '|fp:')]
    ok(fid, 'sərbəst qapıda ✎ yoxdur')
    if fid:
        pg.locator('#doorsBody [data-act=drEdit][data-id="%s"]' % fid[0]).first.click(); pg.wait_for_timeout(600)
        ok(pg.evaluate("__skaf.ui().part") == fid[0].split('|')[1] and pg.evaluate("!document.querySelector('#shPart').hidden"), 'panel açılmadı')
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('Sərbəst qapılar testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
