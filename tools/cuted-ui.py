# Kəsim siyahısı və xəritədən detalın kəsim ölçüsünü dəyişmək: saxlanır, xəritə yenilənir, geri qaytarılır; 3D ölçüsü dəyişmir
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ Kəsim ölçüsü (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(500)
    pg.click('.tpl[data-kind="tvWall"]'); pg.wait_for_timeout(800)
    W0 = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).W")
    rows = "(()=>{const u=__skaf.ui().cutView,c=Engine.cutList(__skaf.P(),__skaf.S(),u==='all'?false:u==='cab'?true:'mod');return c.groups.flatMap(g=>g.rows.map(r=>({no:r.no,n:r.name,L:r.cL,W:r.cW,q:r.qty,ov:!!r.ovFrom})))})()"
    r0 = pg.evaluate(rows); big = max(r0, key=lambda r: r['L'] * r['W'])
    pg.click('[data-tab="kesim"]'); pg.wait_for_timeout(600)
    ok(pg.locator('.cutE tr.cr').count() == len(r0), 'hər sətir toxunulan olmalıdır')
    pg.click('.cutE tr.cr[data-v="%d"] td.nm' % big['no']); pg.click('#cutV button.szed'); pg.wait_for_timeout(300)
    ok(pg.locator('#cutEd').count() == 1, 'ölçü pəncərəsi açılmadı')
    pg.fill('#cutEdL', '1300'); pg.fill('#cutEdW', '600'); pg.click('[data-act="cutEdSave"]'); pg.wait_for_timeout(500)
    r1 = pg.evaluate(rows); ch = [r for r in r1 if r['n'] == big['n'] and r['ov']]
    ok(ch and ch[0]['L'] == 1300 and ch[0]['W'] == 600 and ch[0]['q'] == big['q'], 'ölçü dəyişmədi: %s' % ch)
    ok(pg.locator('.ovtag').count() >= 1, '«dəyişdirilib» işarəsi yoxdur')
    ok(pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).W") == W0, '3D ölçüsü dəyişməməlidir')
    pg.screenshot(path=SHOT + '/cuted-1.png')
    # yenidən açılanda saxlanmış qalır
    pg.reload(); pg.wait_for_timeout(1500)
    ok(any(r['ov'] and r['L'] == 1300 for r in pg.evaluate(rows)), 'yenidən açılanda dəyişiklik itdi')
    # xəritə: parçaya bir toxunuş — pəncərə açılır
    pg.click('[data-tab="xerite"]'); pg.wait_for_timeout(800)
    no = [r for r in pg.evaluate(rows) if r['ov']][0]['no']
    tgt = pg.evaluate("n=>{const g=[...document.querySelectorAll('g[data-pi]')].find(g=>g.querySelector('title').textContent.startsWith('№'+n+' '));if(!g)return null;g.scrollIntoView({block:'center'});const b=g.querySelector('rect').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]}", no)
    ok(tgt is not None, 'xəritədə dəyişdirilmiş parça yoxdur')
    if tgt:
        sz = pg.evaluate("n=>[...document.querySelectorAll('g[data-pi] title')].find(t=>t.textContent.startsWith('№'+n+' ')).textContent", no)
        ok('1300' in sz and '600' in sz, 'xəritədə yeni ölçü yoxdur: %s' % sz)
        pg.mouse.click(tgt[0], tgt[1]); pg.wait_for_timeout(700)
        ok(pg.locator('#cutEd').count() == 1, 'xəritədə toxunanda ölçü pəncərəsi açılmadı')
        pg.screenshot(path=SHOT + '/cuted-2.png')
        ok(pg.locator('[data-act="cutEdReset"]').count() == 1, 'geri qaytarma düyməsi yoxdur')
        pg.click('[data-act="cutEdReset"]'); pg.wait_for_timeout(600)
        r2 = pg.evaluate(rows); ok(not any(r['ov'] for r in r2) and r2 == r0, 'geri qaytarılmadı')
        ok(pg.evaluate("!__skaf.P().cutOv"), 'cutOv silinmədi')
    # böyük ölçü — xəbərdarlıq
    pg.click('[data-tab="kesim"]'); pg.wait_for_timeout(500)
    pg.click('.cutE tr.cr[data-v="%d"] td.nm' % big['no']); pg.click('#cutV button.szed'); pg.fill('#cutEdL', '5000'); pg.click('[data-act="cutEdSave"]'); pg.wait_for_timeout(300)
    ok('böyükdür' in pg.inner_text('#cutEdMsg'), 'listdən böyük ölçüdə xəbərdarlıq yoxdur')
    pg.click('#cutEd .dm-h [data-act="cutEdClose"]'); ok(pg.locator('#cutEd').count() == 0, 'pəncərə bağlanmadı')
    ok(not errs, 'JS xətaları: %s' % errs)
    br.close()
print('Kəsim ölçüsü dəyişmə: ' + ('OK' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
