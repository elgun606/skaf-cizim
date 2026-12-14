# Kompüterdə: şablon qrupları bir neçə sətrə bölünür; yana sürüşən sıralar siçan təkəri və siçanla çəkməklə sürüşür, çəkəndən sonra düymə basılmır
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ yana sürüşmə (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(500)
    r = pg.evaluate("(()=>{const n=document.querySelector('.tplnav'),b=[...n.querySelectorAll('button')],nr=n.getBoundingClientRect();return {vis:b.every(x=>{const q=x.getBoundingClientRect();return q.right<=nr.right+1&&q.left>=nr.left-1}),rows:new Set(b.map(x=>Math.round(x.getBoundingClientRect().top))).size,n:b.length}})()")
    ok(r['vis'], 'şablon qruplarının hamısı görünmür: %s' % r)
    last = pg.locator('.tplnav button').last; last.click(); pg.wait_for_timeout(400)
    ok(pg.get_attribute('.tplnav button >> nth=-1', 'aria-pressed') == 'true', 'sonuncu qrup seçilmədi')
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(300)
    # süni geniş sıra: .chips — təkər və çəkmə
    pg.evaluate("""(()=>{const d=document.createElement('div');d.className='chips';d.id='hsT';d.style.cssText='position:fixed;left:20px;top:300px;width:300px;z-index:9999;background:#fff';d.innerHTML=Array.from({length:20},(_,i)=>`<button type="button" class="chip" onclick="window.__hc=(window.__hc||0)+1">Düymə ${i}</button>`).join('');document.body.appendChild(d)})()""")
    pg.mouse.move(150, 315); pg.mouse.wheel(0, 300); pg.wait_for_timeout(200)
    s1 = pg.evaluate("document.querySelector('#hsT').scrollLeft"); ok(s1 > 100, 'təkərlə yana sürüşmədi: %s' % s1)
    pg.mouse.move(250, 315); pg.mouse.down(); pg.mouse.move(200, 315, steps=4); pg.mouse.move(100, 315, steps=4); pg.mouse.up(); pg.wait_for_timeout(200)
    s2 = pg.evaluate("document.querySelector('#hsT').scrollLeft"); ok(s2 > s1 + 100, 'siçanla çəkəndə sürüşmədi: %s → %s' % (s1, s2))
    ok(not pg.evaluate("window.__hc||0"), 'çəkəndən sonra düymə basıldı')
    pg.mouse.click(150, 315); pg.wait_for_timeout(150)
    ok(pg.evaluate("window.__hc||0") == 1, 'çəkəndən sonra adi klik işləmir')
    br.close()
ok(not errs, 'JS xətaları: ' + str(errs[:3]))
print('yana sürüşmə (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
