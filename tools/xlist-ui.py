# Xəritə: materialın list ölçüsünü dəyişmək (yazmaqla və tez seçimlə) — xəritə yenidən qurulur, ayarlarda saxlanır
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ List ölçüsü (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(500)
    pg.click('.tpl[data-kind="tvWall"]'); pg.wait_for_timeout(800)
    pg.click('[data-tab="xerite"]'); pg.wait_for_timeout(800)
    ok(pg.locator('.xlist').count() >= 2, 'hər material üçün list ölçüsü sətri olmalıdır')
    mid = pg.get_attribute('.xlist >> nth=0', 'data-mid')
    st = "id=>{const m=__skaf.S().materials.find(x=>x.id===id);const n=document.querySelectorAll('.xfig[data-g=\"0\"]').length;return {L:m.L,W:m.W,n,cap:document.querySelector('#xeriteWrap .mhead h2 span').textContent}}"
    a = pg.evaluate(st, mid)
    pg.click('.xlist >> nth=0 >> .xlL'); pg.keyboard.press('Control+A'); pg.keyboard.type('1500'); pg.keyboard.press('Tab')
    pg.wait_for_timeout(300); ok(pg.evaluate("document.activeElement.classList.contains('xlW')"), 'uzunluqdan enə keçəndə fokus itdi')
    pg.keyboard.press('Control+A'); pg.keyboard.type('1000'); pg.keyboard.press('Enter'); pg.wait_for_timeout(700)
    b = pg.evaluate(st, mid)
    ok(b['L'] == 1500 and b['W'] == 1000 and '1500' in b['cap'].replace(' ', ''), 'list 1500×1000 olmadı: %s' % b)
    ok(b['n'] > a['n'], 'kiçik listdə lövhə sayı artmalıdır: %s → %s' % (a['n'], b['n']))
    pg.screenshot(path=SHOT + '/xlist-1.png')
    pg.click('.xlist >> nth=0 >> .xlp[data-l="2800"]'); pg.wait_for_timeout(700)
    c = pg.evaluate(st, mid); ok(c['L'] == 2800 and c['W'] == 2070, 'tez seçim işləmir: %s' % c)
    ok(pg.locator('.xlist >> nth=0 >> .xlp[aria-pressed="true"]').count() == 1, 'seçilmiş ölçü işarələnmir')
    pg.reload(); pg.wait_for_timeout(1500)
    d = pg.evaluate("id=>{const m=__skaf.S().materials.find(x=>x.id===id);return [m.L,m.W]}", mid); ok(d == [2800, 2070], 'ayarlarda saxlanmadı: %s' % d)
    ok(not errs, 'JS xətaları: %s' % errs)
    br.close()
print('List ölçüsü (xəritə): ' + ('OK' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
