# Gola mətbəx: üst modulların açılışı — qapı aşağı düşür / korpus qısa / altında gola / bas-aç; tək asma modulda da seçim
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ üst modul açılışı:', m)
UPS = "JSON.stringify(__skaf.P().cabinets.filter(c=>c.krole&&/^(wall|cornerUp|hood)$/.test(c.krole)).map(c=>{const b=Engine.build(c,__skaf.S());const d=b.parts.filter(q=>q.group==='door');return {r:c.krole,e:c.elev,H:c.H,y0:Math.min(...d.map(q=>c.elev+q.box.y)),hd:d.filter(q=>q.handle&&!q.handle.off).length,gu:c.golaU||0,fd:c.fdrop||0}}))"
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1280, 'height': 1000}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("(()=>{const p=__skaf.P();p.cabinets=[];p.plan=null;__skaf.renderAll()})()"); pg.wait_for_timeout(300)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
    pg.click('#tplGrid [data-act=kitOpen]'); pg.wait_for_timeout(500)
    pg.evaluate("__skaf.ui().kitOpen = { room: 1, app: 1, pts: 1, size: 1, look: 1, vars: 1 }; renderKit()"); pg.wait_for_timeout(300)
    pg.fill('#kitBody [data-kit="room.A"]', '3600'); pg.locator('#kitBody [data-kit="room.A"]').dispatch_event('change'); pg.wait_for_timeout(300)
    pg.click('#kitBody [data-kit="o.shape"][data-v=L]'); pg.wait_for_timeout(300)
    pg.locator('#kitBody [data-kit="o.gola.on"][data-v=true]').click(); pg.wait_for_timeout(300)
    for v in ('drop', 'short', 'gola', 'push'):
        ok(pg.locator('#kitBody [data-kit="o.gola.up"][data-v=%s]' % v).count() == 1, 'seçim yoxdur: %s' % v)
    res = {}
    for v in ('push', 'drop', 'short', 'gola'):
        pg.evaluate("openTpl()"); pg.wait_for_timeout(200)
        if pg.locator('#shKit:not([hidden])').count() == 0:
            pg.click('#tplGrid [data-act=kitOpen]'); pg.wait_for_timeout(400)
            pg.evaluate("__skaf.ui().kitOpen = { room: 1, app: 1, pts: 1, size: 1, look: 1, vars: 1 }; renderKit()"); pg.wait_for_timeout(300)
        pg.locator('#kitBody [data-kit="o.gola.up"][data-v=%s]' % v).click(); pg.wait_for_timeout(300)
        if v in ('drop', 'short'):
            b = pg.locator('#kitBody [data-kit="o.gola.ud"][data-v="25"]'); ok(b.count() == 1, '%s: aşağı düşmə ölçüsü seçimi yoxdur' % v)
            if b.count(): b.click(); pg.wait_for_timeout(300)
        else: ok(pg.locator('#kitBody [data-kit="o.gola.ud"]').count() == 0, '%s: lazımsız ölçü seçimi' % v)
        pg.click('#kitBody [data-kact=apply]'); pg.wait_for_timeout(900)
        u = json.loads(pg.evaluate(UPS)); res[v] = u
        ok(len(u) >= 3, '%s: üst modul yoxdur' % v)
        ok(all(x['hd'] == 0 for x in u), '%s: üst modulda tutacaq qalıb' % v)
        wn = pg.evaluate("(()=>{const p=__skaf.P();return [].concat(...p.cabinets.map((c,i)=>warnCollect([{i,c,b:Engine.build(c,__skaf.S())}]).flatMap(g=>g.items))).filter(x=>x.lvl==='err').map(x=>x.msg)})()")
        if v == 'push': base_wn = set(wn)
        new = [w for w in wn if w not in base_wn]
        ok(not new, '%s: yeni səhv xəbərdarlıq: %s' % (v, new[:3]))
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(500)
        pg.screenshot(path=SHOT + '/upgrip-' + v + '.png')
    base = {x['r'] + str(i): x for i, x in enumerate(res['push'])}
    for i, x in enumerate(res['drop']):
        b0 = res['push'][i]; ok(x['e'] == b0['e'] and x['H'] == b0['H'] and abs(x['y0'] - (b0['y0'] - 25)) < 0.6 and x['fd'] == 25, 'drop: %s ≠ %s' % (x, b0))
    for i, x in enumerate(res['short']):
        b0 = res['push'][i]; ok(x['e'] == b0['e'] + 25 and x['H'] == b0['H'] - 25 and abs(x['y0'] - b0['y0']) < 0.6, 'short: %s ≠ %s' % (x, b0))
    for i, x in enumerate(res['gola']):
        b0 = res['push'][i]; ok(x['gu'] == 30 and abs(x['y0'] - (b0['y0'] + 30)) < 0.6, 'gola: %s ≠ %s' % (x, b0))
    # gola: hesabda üst profil metrlə
    pg.evaluate("openTpl()"); pg.wait_for_timeout(200); pg.click('#tplGrid [data-act=kitOpen]'); pg.wait_for_timeout(400)
    pg.evaluate("__skaf.ui().kitOpen = { room: 1, app: 1, pts: 1, size: 1, look: 1, vars: 1 }; renderKit()"); pg.wait_for_timeout(300)
    pg.locator('#kitBody [data-kit="o.gola.up"][data-v=gola]').click(); pg.wait_for_timeout(300); pg.click('#kitBody [data-kact=apply]'); pg.wait_for_timeout(900)
    gu = pg.evaluate("Engine.cutList(__skaf.P(),__skaf.S()).hw.golaU||0"); ok(gu > 2, 'üst gola profili hesabda yoxdur: %s' % gu)
    # tək asma modul (mətbəxsiz): öz ayarında seçim
    pg.evaluate("(()=>{const p=__skaf.P();p.cabinets=[];p.plan=null;__skaf.renderAll()})()"); pg.wait_for_timeout(300)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(200); pg.evaluate("document.querySelector('.tplnav [data-v=kitchen]')&&document.querySelector('.tplnav [data-v=kitchen]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('.tpl[data-kind=wall]').click()"); pg.wait_for_timeout(500); pg.evaluate("closeSheets()")
    pg.evaluate("document.querySelectorAll('[data-pane]').forEach(x=>x.hidden=false);document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
    b = pg.locator('#consForm [data-act=upGrip][data-v=drop]'); ok(b.count() == 1, 'asma modulun öz ayarında seçim yoxdur')
    if b.count():
        y0 = pg.evaluate("Math.min(...Engine.build(__skaf.C(),__skaf.S()).parts.filter(q=>q.group==='door').map(q=>q.box.y))")
        b.click(); pg.wait_for_timeout(400)
        y1 = pg.evaluate("Math.min(...Engine.build(__skaf.C(),__skaf.S()).parts.filter(q=>q.group==='door').map(q=>q.box.y))")
        ok(abs(y1 - (y0 - 20)) < 0.6, 'tək modulda qapı aşağı düşmədi: %s → %s' % (y0, y1))
    ok(not errs, 'JS xətaları: %s' % errs[:3])
    br.close()
print('Üst modul açılışı: ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
