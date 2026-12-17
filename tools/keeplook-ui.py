# Sərbəst (generator) modullarda panelə verilən rəng / tutacaq ölçü dəyişib panellər yenidən qurulanda itməsin
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ Seçimlərin saxlanması:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    for kind, pname, gk, gv in [('tvWall', 0, 'tl', 2400)] + [(k, 0, 'W', None) for k in ['tvSym', 'bedClassic', 'vanFloat', 'truClassic', 'lauSideL', 'deskLamPed', 'wrWhiteGold', 'wicLClassic', 'shopClothes', 'hallClassic', 'loftBook']]:
        pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
        if pg.locator('.tpl[data-kind="%s"]' % kind).count() == 0: continue
        pg.click('.tpl[data-kind="%s"]' % kind); pg.wait_for_timeout(800)
        # ilk fasad / qapı paneli
        pid = pg.evaluate("(()=>{const c=__skaf.C();const p=c.panels.find(q=>q.mat==='facade')||c.panels[0];return p.id})()")
        nm = pg.evaluate("(id=>__skaf.C().panels.find(q=>q.id===id).name)", pid)
        pg.evaluate("k=>__skaf.openPart(k)", 'fp:' + pid); pg.wait_for_timeout(500)
        # paneli korpus rənginə keçir (rəng seçimi düyməsi)
        b = pg.locator('[data-act="kSet"][data-k="fp.mat"][data-v="body"]')
        ok(b.count() > 0, kind + ': panel rəngi düyməsi yoxdur')
        if b.count(): b.first.evaluate('e=>e.click()'); pg.wait_for_timeout(400)
        ok(pg.evaluate("(id=>__skaf.C().panels.find(q=>q.id===id).mat)", pid) == 'body', kind + ': rəng dəyişmədi')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        # ölçünü dəyiş (panellər yenidən qurulur)
        cur = pg.evaluate("k=>__skaf.C().gen[k]", gk)
        pg.evaluate("([k,v])=>{const c=__skaf.C();c.gen[k]=v;}", [gk, gv or cur + 100])
        pg.evaluate("__skaf.regen(true)"); pg.wait_for_timeout(600)
        m = pg.evaluate("(n=>{const p=__skaf.C().panels.find(q=>q.name===n);return p&&p.mat})", nm)
        ok(m == 'body', '%s: «%s» rəngi ölçü dəyişəndə sıfırlandı (%s)' % (kind, nm, m))
    ok(not errs, 'JS səhvi: ' + '; '.join(errs[:3]))
    br.close()
print('Seçimlərin saxlanması (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
