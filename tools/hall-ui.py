# Giriş (dəhliz) dolabı şablonları: 9 nümunə, sütunların redaktəsi (en, növ, əlavə / silmə / yer dəyişmə), qapılar, ümumi en
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ giriş dolabı (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    kinds = pg.evaluate("Object.keys(Engine.HALL_KIND).filter(k=>/^hall/.test(k))")
    ok(len(kinds) == 9, 'şablon sayı %d' % len(kinds))
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-act=\"tplGrp\"][data-v=\"hall\"]') && document.querySelector('[data-act=\"tplGrp\"][data-v=\"hall\"]').click()"); pg.wait_for_timeout(400)
    ok(pg.locator('.tpl[data-kind="hallClassic"]').count() == 1, 'şablon siyahıda yoxdur')
    for i, k in enumerate(kinds):
        if i: pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
        pg.evaluate("document.querySelector('.tpl[data-kind=\"%s\"]').click()" % k); pg.wait_for_timeout(900)
        r = pg.evaluate("(()=>{const c=__skaf.C();const b=Engine.build(c,__skaf.S());return [c.kind,c.gen&&c.gen.t,c.panels.length,b.parts.filter(p=>p.fhw).length,c.W]})()")
        ok(r[0] == k and r[1] == 'hall' and r[2] > 20 and r[3] > 0, '%s: qurulmadı %s' % (k, r))
        if k in ('hallClassic', 'hallSlatDark', 'hallSoft', 'hallRound'):
            pg.evaluate("document.querySelectorAll('button').forEach(b=>{if(b.textContent.trim()==='Ön')b.click()})"); pg.wait_for_timeout(1800)
            pg.screenshot(path=SHOT + '/hall-%s.png' % k, clip={'x': 560, 'y': 180, 'width': 730, 'height': 700})
    # sonuncu: reyka + ayaqqabılıq; sütunun eni → ümumi en
    W0 = pg.evaluate("__skaf.C().gen.W")
    pg.evaluate("(()=>{const i=document.querySelector('input[data-k=\"c.gen.cols.0.w\"]');i.value=1000;i.dispatchEvent(new Event('change',{bubbles:true}))})()"); pg.wait_for_timeout(700)
    g = pg.evaluate("(()=>{const g=__skaf.C().gen;return [g.W,g.cols[0].w]})()")
    ok(g[1] == 1000 and g[0] == W0 + 100, 'sütun eni dəyişəndə ümumi en: %s (əvvəl %s)' % (g, W0))
    pg.evaluate("(()=>{const i=document.querySelector('input[data-k=\"c.gen.W\"]');i.value=2000;i.dispatchEvent(new Event('change',{bubbles:true}))})()"); pg.wait_for_timeout(700)
    g = pg.evaluate("(()=>{const g=__skaf.C().gen;return [g.W,g.cols.map(c=>c.w)]})()")
    ok(abs(g[0] - 2000) <= 2 and g[1][0] > 1000, 'ümumi en sütunlara paylanmadı: %s' % g)
    # güzgülü qapı + yer dəyişmə: qapı seçimi sütunla köçür
    pg.select_option('select[data-k="c.gen.dr.c0d0.s"]', 'glass'); pg.wait_for_timeout(500)
    pg.select_option('select[data-k="c.gen.dr.c0d0.gl"]', 'mirror'); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-act=\"hallMv\"][data-i=\"0\"][data-v=\"1\"]').click()"); pg.wait_for_timeout(700)
    r = pg.evaluate("(()=>{const g=__skaf.C().gen;return [g.cols[1].k,(g.dr.c1d0||{}).gl]})()")
    ok(r == ['wd', 'mirror'], 'yer dəyişəndə güzgü qapı itdi: %s' % r)
    # sütun əlavə / sil, növ dəyişmə
    n0 = pg.evaluate("__skaf.C().gen.cols.length")
    pg.evaluate("document.querySelector('[data-act=\"hallAdd\"][data-v=\"drw\"]').click()"); pg.wait_for_timeout(700)
    ok(pg.evaluate("__skaf.C().gen.cols.length") == n0 + 1, 'sütun əlavə olunmadı')
    pg.select_option('select[data-k="c.gen.cols.0.back"]', 'soft'); pg.wait_for_timeout(600)
    ok(pg.evaluate("__skaf.C().panels.some(p=>/^Yumşaq panel/.test(p.name))"), 'yumşaq panellər yaranmadı')
    pg.evaluate("document.querySelector('[data-act=\"hallDel\"][data-i=\"%d\"]').click()" % n0); pg.wait_for_timeout(700)
    ok(pg.evaluate("__skaf.C().gen.cols.length") == n0, 'sütun silinmədi')
    # variant dəyişmə: rəng / tutacaq şablondan
    pg.evaluate("document.querySelector('[data-act=\"genV\"][data-v=\"reed\"]').click()"); pg.wait_for_timeout(900)
    r = pg.evaluate("(()=>{const c=__skaf.C();return [c.gen.v,c.facade,c.handle.id,c.gen.cols.length]})()")
    ok(r[0] == 'reed' and r[1] == 'ldsp-cream' and r[2] == 'bar-896' and r[3] == 2, 'variant dəyişmədi: %s' % r)
    hsum = pg.evaluate("(()=>{const c=__skaf.C(),pj={cabinets:[c]},cu=Engine.cutList(pj,__skaf.S());return Engine.costing(pj,__skaf.S(),cu,Engine.nestAll(cu,__skaf.S())).hwl.map(l=>l.name).join('|')})()")
    ok('LED' in hsum and 'Asılqan borusu' in hsum, 'hesabda LED / asılqan borusu yoxdur: %s' % hsum[:300])
    # parça rejimi: pufik, rəng, hesab, kəsim siyahısı, 3D
    pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('.tpl[data-kind=\"hallSlatDark\"]').click()"); pg.wait_for_timeout(900)
    ok(pg.locator('select[data-k="c.gen.cols.1.bb"] option[value="pouf"]').count() == 1, 'oturacaq seçimində pufik yoxdur')
    ok(pg.evaluate("__skaf.C().panels.some(p=>p.shape==='soft'&&p.sk==='pouf')"), 'reyka şablonunda pufik yoxdur')
    pg.evaluate("document.querySelector('[data-act=\"hallFab\"][data-f=\"fc\"][data-v=\"#c9a43a\"]').click()"); pg.wait_for_timeout(700)
    pg.evaluate("document.querySelector('[data-act=\"hallFab\"][data-f=\"ft\"][data-v=\"bukle\"]').click()"); pg.wait_for_timeout(900)
    r = pg.evaluate("""(()=>{const c=__skaf.C(),S=__skaf.S(),pj={cabinets:[c]},cu=Engine.cutList(pj,S),cs=Engine.costing(pj,S,cu,Engine.nestAll(cu,S)),b=Engine.build(c,S);
      return [c.gen.fc,c.gen.ft,b.parts.filter(p=>p.soft).map(p=>p.soft.c+'/'+p.soft.t),cs.hwl.filter(l=>/^Parça|^Pufik/.test(l.name)).map(l=>l.name),JSON.stringify([cu.groups,cu.orders]).includes('pufiki')]})()""")
    ok(r[0] == '#c9a43a' and r[1] == 'bukle' and r[2] == ['#c9a43a/bukle'], 'parça seçimi tətbiq olunmadı: %s' % r[:3])
    ok(any(x.startswith('Parça: Buklə, Xardal') for x in r[3]) and any(x.startswith('Pufik') for x in r[3]), 'hesabda parça / pufik yoxdur: %s' % r[3])
    ok(not r[4], 'pufik kəsim siyahısına düşüb')
    pg.wait_for_timeout(1500)
    n3 = pg.evaluate("(()=>{const ks=__skaf.C().panels.filter(p=>p.shape==='soft').map(p=>'fp:'+p.id);let n=0;__skaf.V().scene.traverse(o=>{if(o.isMesh&&ks.includes(o.userData.pkey)&&o.material&&o.material.roughness>0.9)n++});return n})()")
    ok(n3 >= 1, '3D-də pufik yoxdur')
    pg.evaluate("document.querySelectorAll('button').forEach(b=>{if(b.textContent.trim()==='Ön')b.click()})"); pg.wait_for_timeout(1800)
    pg.screenshot(path=SHOT + '/hall-pouf.png', clip={'x': 560, 'y': 180, 'width': 730, 'height': 700})
    # sərbəst konstruksiyaya parça detalı əlavə etmək
    pg.evaluate("document.querySelector('[data-act=\"fpAdd\"][data-v=\"soft\"]') && document.querySelector('[data-act=\"fpAdd\"][data-v=\"soft\"]').click()"); pg.wait_for_timeout(800)
    ok(pg.evaluate("__skaf.C().panels.filter(p=>p.shape==='soft').length") >= 2, 'parça detalı əlavə olunmadı')
    ok(not errs, 'JS xətaları: %s' % errs[:3])
    br.close()
print('giriş dolabı UI: ' + ('%d XƏTA' % len(bad) if bad else 'keçdi')); raise SystemExit(1 if bad else 0)
