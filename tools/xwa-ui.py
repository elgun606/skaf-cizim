# Kəsim xəritəsi: «WhatsApp-da ustaya göndər» — PDF fayl paylaşma menyusuna gedir, səhifələr və detal siyahısı var; «Xəritə PDF» yüklənir
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ xəritə WhatsApp:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    pg = br.new_page(viewport={'width': 1300, 'height': 1000}, accept_downloads=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("window.__sh=null; navigator.canShare=()=>true; navigator.share=async o=>{const f=o.files[0];window.__sh={n:f.name,t:f.type,s:f.size,text:o.text,head:await f.slice(0,5).text()}}; 1")
    pg.evaluate("setTab('xerite')"); pg.wait_for_timeout(1200)
    b = pg.locator('[data-act="xWa"]'); ok(b.count() == 1, 'WhatsApp düyməsi yoxdur')
    b.click(); pg.wait_for_timeout(6000)
    sh = pg.evaluate("window.__sh")
    ok(sh and sh['t'] == 'application/pdf' and sh['head'] == '%PDF-' and sh['s'] > 50000, 'PDF paylaşılmadı: %s' % sh)
    ok(sh and 'Kəsim xəritəsi' in sh['text'] and 'list' in sh['text'], 'mesaj mətni: %s' % (sh and sh['text']))
    n = pg.evaluate("(async()=>(await __skaf.mapPages()).length)()"); nb = pg.evaluate("__skaf.map().reduce((a,L)=>a+L.boards.length,0)")
    ok(n >= (nb + 1) // 2, 'səhifə sayı %d, lövhə %d' % (n, nb))
    with pg.expect_download() as d: pg.locator('[data-act="xPdf"]').click()
    ok(d.value.suggested_filename.startswith('Kesim xeritesi'), 'PDF yüklənmədi')
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('Xəritə WhatsApp testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
