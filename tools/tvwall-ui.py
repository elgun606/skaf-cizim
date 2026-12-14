# TV divarı şablonu: əlavə olunur; reyka / tumba / vitrin / penal ölçüləri, aç-bağla, tərəf, rəng dəyişir; LED hesaba düşür
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ TV divarı (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(500)
    ok(pg.locator('.tpl[data-kind="tvWall"]').count() == 1, 'şablonlarda TV divarı yoxdur')
    pg.click('.tpl[data-kind="tvWall"]'); pg.wait_for_timeout(800)
    st = "(()=>{const c=__skaf.C(),b=Engine.build(c,__skaf.S());const n=r=>c.panels.filter(p=>r.test(p.name));return {v:c.gen.v,W:b.W,H:b.H,np:c.panels.length,reyka:n(/^Reyka \\d/).length,vit:n(/^Vitrin/).length,pen:n(/^Penal/).length,qapi:n(/^Tumba qapısı/).length,body:n(/./).filter(p=>p.mat==='body'&&/Reyka/.test(p.name)).length,penX:(n(/^Penal sol yan/)[0]||{}).x,reyX:(n(/^Reyka arxalığı/)[0]||{}).x,wmat:c.gen.wmat}})()"
    s = pg.evaluate(st)
    ok(s['v'] == 'media' and s['W'] == 3800 and s['H'] == 2700, 'şablon ölçüsü: %s' % s)
    ok(s['reyka'] == 10 and s['vit'] > 5 and s['pen'] > 5 and s['qapi'] == 3, 'hissələr: %s' % s)
    ok(s['body'] == 0, 'reykalar taxta rəngində deyil (material tapılmadı): %s' % s)
    ok(pg.locator('.tvmbar').count() == 1, 'zonalar zolağı görünmür')
    pg.screenshot(path=SHOT + '/tvwall-1.png')
    def setv(k, v):
        pg.fill('#in-c-gen-' + k, str(v)); pg.dispatch_event('#in-c-gen-' + k, 'change'); pg.wait_for_timeout(400)
    setv('sw', 900); s = pg.evaluate(st); ok(s['reyka'] == 15, 'reyka zonası 900 → reyka sayı %s' % s['reyka'])
    setv('nd', 4); s = pg.evaluate(st); ok(s['qapi'] == 4, 'tumba qapı sayı 4 olmadı: %s' % s['qapi'])
    pg.click('[data-toggle="c.gen.vit"]'); pg.wait_for_timeout(400); s = pg.evaluate(st)
    ok(s['vit'] == 0 and s['W'] == 3800, 'vitrin söndürüləndə: %s' % s)
    pg.click('[data-toggle="c.gen.vit"]'); pg.wait_for_timeout(400)
    pg.click('[data-set="c.gen.side"][data-v="L"]'); pg.wait_for_timeout(400); s = pg.evaluate(st)
    ok(s['penX'] < 600 and s['reyX'] > 3000, 'sol tərəf: penal solda, reyka sağda olmalıdır: %s' % s)
    pg.click('[data-act="tvmMat"][data-k="wmat"][data-v="ldsp-walnut"]'); pg.wait_for_timeout(400); s = pg.evaluate(st)
    ok(s['wmat'] == 'ldsp-walnut', 'taxta rəngi dəyişmədi: %s' % s['wmat'])
    hw = pg.evaluate("(()=>{const p=__skaf.P(),S=__skaf.S(),cut=Engine.cutList(p,S),co=Engine.costing(p,S,cut,Engine.nestAll(cut,S));return co.hwl.map(l=>l.name+'|'+l.q)})()")
    ok(any(x.startswith('LED') for x in hw), 'LED hesabda yoxdur: %s' % hw)
    pg.click('[data-toggle="c.gen.led"]'); pg.wait_for_timeout(400)
    hw = pg.evaluate("(()=>{const p=__skaf.P(),S=__skaf.S(),cut=Engine.cutList(p,S),co=Engine.costing(p,S,cut,Engine.nestAll(cut,S));return co.hwl.map(l=>l.name+'|'+l.q)})()")
    ok(not any(x.startswith('LED') for x in hw), 'LED söndürüləndə hesabda qaldı: %s' % hw)
    # başqa nümunəyə keçəndə adi TV stend ölçüsü qayıdır
    pg.click('[data-act="genV"][data-v="flat"]'); pg.wait_for_timeout(500); s = pg.evaluate(st)
    ok(s['H'] < 1000, 'adi TV stendə keçəndə hündürlük qayıtmadı: %s' % s)
    pg.click('[data-act="genV"][data-v="media"]'); pg.wait_for_timeout(500)
    pg.screenshot(path=SHOT + '/tvwall-2.png')
    br.close()
ok(not errs, 'JS xətaları: ' + str(errs[:3]))
print('TV divarı (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
