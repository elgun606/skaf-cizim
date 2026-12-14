# Şablon rəngləri: vərəqədəki şəkillər rəngli, əlavə olunan şkaf şablonun rəngini alır, dekor materiallara düşür,
# mətbəx modulu layihədəki mətbəxin rəngini götürür, mətbəx qurucusu (newCabinet) ağ qalır
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ şablon rəngi (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    n0 = pg.evaluate("__skaf.S().materials.length")
    pg.evaluate("openTpl()"); pg.wait_for_timeout(500)
    ok(pg.evaluate("__skaf.S().materials.length") == n0, 'vərəqəni açmaq materialları dəyişdi')
    pg.screenshot(path=SHOT + '/tplcolor.png', full_page=False)
    fills = pg.evaluate("""(()=>{const r={};document.querySelectorAll('.tpl').forEach(b=>{r[b.dataset.kind]=[...new Set([...b.querySelectorAll('rect,path,polygon')].map(e=>(e.getAttribute('fill')||'').toLowerCase()))]});return r})()""")
    for k, col in (('kupe', '#8f6a4a'), ('hinged', '#dccdb4'), ('drawers', '#6b4a32'), ('base', '#4d5157'), ('wall', '#dccdb4'), ('kombi3', '#cfa676')):
        ok(any(col in f for f in fills.get(k, [])), '%s şəkli rəngsizdir %s' % (k, fills.get(k, [])[:6]))
    pg.evaluate("document.querySelector('.tpl[data-kind=\"drawers\"]').click()"); pg.wait_for_timeout(800)
    r = pg.evaluate("(()=>{const c=__skaf.C(),S=__skaf.S();return [c.facade,c.body,c.handle.id,c.handle.fin,S.materials.some(m=>m.id==='ldsp-walnut')]})()")
    ok(r == ['ldsp-walnut', 'ldsp-walnut', 'bar-160', 'gold', True], 'komod rəngi %s' % r)
    # mətbəx: birinci modul iki rəngli palitra, sonrakı modul birincinin rəngini götürür
    pg.evaluate("openTpl()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('.tpl[data-kind=\"base\"]').click()"); pg.wait_for_timeout(700)
    ok(pg.evaluate("__skaf.C().facade") == 'ldsp-anthr', 'alt modul antrasit deyil')
    pg.evaluate("(()=>{const c=__skaf.C();c.facade='ldsp-sonoma';})()")
    pg.evaluate("openTpl()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('.tpl[data-kind=\"wall\"]').click()"); pg.wait_for_timeout(700)
    ok(pg.evaluate("__skaf.C().facade") == 'ldsp-sonoma', 'üst modul mətbəxin rəngini götürmədi')
    ok(pg.evaluate("Engine.newCabinet('base', __skaf.S()).facade") == 'ldsp-white', 'mətbəx qurucusunun modulu rəngləndi')
    ok(not errs, 'JS xətası: %s' % errs[:3])
    br.close()
print('şablon rəngi:', 'problem yoxdur' if not bad else '%d problem' % len(bad))
raise SystemExit(1 if bad else 0)
