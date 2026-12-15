# Trümo: 28 şablon kartı; tumba, diz yeri, güzgü / lampalar / LED 3D-də; hesabda güzgü, lampa, pufik; detallar toqquşmur; panel ayarları işləyir
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ trümo:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'warning' and ('van' in m.text.lower() or 'tru' in m.text.lower()) else None)
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    kinds = pg.evaluate("[...document.querySelectorAll('.tpl[data-kind^=\"tru\"]')].map(b=>b.dataset.kind)")
    ok(len(kinds) >= 25, 'şablon kartı: %d' % len(kinds))
    ovl = "(()=>{const P=Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.box&&!p.hidden&&!p.soft&&!p.leg);let n=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].box,q=P[j].box;if(Math.min(a.x+a.sx,q.x+q.sx)-Math.max(a.x,q.x)>1&&Math.min(a.y+a.sy,q.y+q.sy)-Math.max(a.y,q.y)>1&&Math.min(a.z+a.sz,q.z+q.sz)-Math.max(a.z,q.z)>1&&!(P[i].basin||P[j].basin))n.push(P[i].name+' × '+P[j].name)}return n})()"
    scan = "(()=>{const n={mirror:0,bulb:0};__skaf.V().root.traverse(o=>{if(!o.isMesh||!o.userData.deco)return;if(o.geometry.type==='ExtrudeGeometry')n.mirror++;if(o.geometry.type==='SphereGeometry')n.bulb++;});return n})()"
    shots = ['truClassic', 'truHollywood', 'truTrilyaj', 'truBridge', 'truTallMirror', 'truConsole', 'truPillLed', 'truLux', 'truArchGreen', 'truCorner']
    for i, k in enumerate(kinds):
        if i:
            pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
        pg.evaluate("k=>document.querySelector('.tpl[data-kind=\"'+k+'\"]').click()", k); pg.wait_for_timeout(700)
        c = pg.evaluate("(()=>{const c=__skaf.C();return c&&c.gen?[c.gen.t,c.gen.v]:null})()")
        ok(c and c[0] == 'tru', '%s: şablon açılmadı %s' % (k, c))
        o = pg.evaluate(ovl); ok(not o, '%s: toqquşma %s' % (k, o[:3]))
        g = pg.evaluate("(()=>{const c=__skaf.C(),g=Object.assign({},c.gen,Engine.truNorm(c.gen,__skaf.S(),c.gen.v)),G=Engine.truGeo(g);return {kw:G.kneeW,kh:G.kneeH,mir:g.mir,bulb:g.bulb,warn:Engine.build(c,__skaf.S()).warn}})()")
        ok(g['kw'] >= 500 and g['kh'] >= 580, '%s: diz yeri dar %s×%s' % (k, g['kw'], g['kh']))
        ok(not [w for w in g['warn'] if 'CNC' in w or 'Diz' in w], '%s: xəbərdarlıq %s' % (k, g['warn']))
        n = pg.evaluate(scan)
        ok(g['mir'] == 'none' or n['mirror'] >= 1, '%s: güzgü 3D-də yoxdur %s' % (k, n))
        ok(not g['bulb'] or n['bulb'] >= 6, '%s: lampalar 3D-də yoxdur %s' % (k, n))
        look = pg.evaluate("k=>{const c=__skaf.C(),T=Engine.TRU_TPL[Engine.TRU_KIND[k]];return [c.facade,T[0]]}", k)
        ok(look[0] == look[1], '%s: şablon fasad rəngi tətbiq olunmadı %s' % (k, look))
        if k in shots:
            pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
            pg.screenshot(path=SHOT + '/tru-' + k[3:].lower() + '.png')
    # hesab: güzgü sifarişi, lampa, pufik, parça
    pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
    pg.evaluate("document.querySelector('.tpl[data-kind=\"truLux\"]').click()"); pg.wait_for_timeout(800)
    hw = pg.evaluate("(()=>{const A=calc();return JSON.stringify(A.cost||A)})()")
    for w in ['Hollywood lampa', 'Pufik', 'Parça', 'Güzgü']:
        ok(w in hw, 'hesabda yoxdur: %s' % w)
    cut = pg.evaluate("(()=>{const cut=Engine.cutList({cabinets:[__skaf.C()]},__skaf.S());return [].concat(...cut.groups.map(g=>g.rows.map(r=>r.name))).filter(n=>/güzgü \\(|pufik/i.test(n))})()")
    ok(not cut, 'güzgü/pufik kəsim siyahısına düşdü: %s' % cut)
    # panel: güzgü, tumba, penal, lampalar
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
    for k, v in [('mir', 'tri'), ('ped', 'L'), ('pk', 'mix'), ('tc', 'R'), ('sup', 'cab'), ('mt', 'legs')]:
        b = pg.locator('[data-set="c.gen.%s"][data-v="%s"]' % (k, v))
        ok(b.count() == 1, 'panel düyməsi yoxdur: %s=%s' % (k, v))
        if b.count():
            b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(800)
            ok(pg.evaluate("__skaf.C().gen.%s" % k) == v, '%s seçilmədi' % k)
    o = pg.evaluate(ovl); ok(not o, 'dəyişəndən sonra toqquşma %s' % o[:3])
    n = pg.evaluate("Engine.truDeco(__skaf.C().gen).filter(d=>d.t==='mirror').length")
    ok(n == 3, 'trilyaj: 3 güzgü qanadı olmalıdır, %d' % n)
    t = pg.locator('[data-toggle="c.gen.pouf"]')
    ok(t.count() == 1, 'pufik açarı yoxdur')
    if t.count():
        t.first.scroll_into_view_if_needed(); t.first.click(); pg.wait_for_timeout(600)
        ok(not pg.evaluate("__skaf.C().gen.pouf"), 'pufik söndürülmədi')
    pg.screenshot(path=SHOT + '/tru-panel.png')
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('Trümo testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
