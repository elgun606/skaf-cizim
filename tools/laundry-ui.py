# Çamaşırxana: 22 şablon; paltaryuyan / quruducu 3D-də; detallar və maşınlar toqquşmur; hesabda səbət, çanaq, ütü taxtası, dəst; panel ayarları işləyir
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ çamaşırxana:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'warning' and 'lau' in m.text.lower() else None)
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    kinds = pg.evaluate("[...document.querySelectorAll('.tpl[data-kind^=\"lau\"]')].map(b=>b.dataset.kind)")
    ok(len(kinds) >= 20, 'şablon kartı: %d' % len(kinds))
    ovl = "(()=>{const P=Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.box&&!p.hidden&&!p.soft&&!p.leg);let n=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].box,q=P[j].box;if(Math.min(a.x+a.sx,q.x+q.sx)-Math.max(a.x,q.x)>1&&Math.min(a.y+a.sy,q.y+q.sy)-Math.max(a.y,q.y)>1&&Math.min(a.z+a.sz,q.z+q.sz)-Math.max(a.z,q.z)>1)n.push(P[i].name+' × '+P[j].name)}return n})()"
    apx = "(()=>{const b=Engine.build(__skaf.C(),__skaf.S()),n=[];Engine.lauDeco(__skaf.C().gen).filter(d=>d.t==='appl').forEach(d=>b.parts.filter(p=>p.box&&!p.hidden).forEach(p=>{const a=p.box,x0=d.x-d.w/2,x1=d.x+d.w/2,z0=d.z-d.d,z1=d.z;if(Math.min(a.x+a.sx,x1)-Math.max(a.x,x0)>1&&Math.min(a.y+a.sy,d.y+d.h)-Math.max(a.y,d.y)>1&&Math.min(a.z+a.sz,z1)-Math.max(a.z,z0)>1)n.push(d.k+' × '+p.name)}));return n})()"
    scan = "(()=>{let n=0;__skaf.V().root.traverse(o=>{if(o.isMesh&&o.userData.deco&&o.geometry.type==='TorusGeometry')n++});return n})()"
    shots = ['lauSideSink', 'lauStackL', 'lauRaised', 'lauLux', 'lauStackHidden', 'lauSideRack']
    for i, k in enumerate(kinds):
        if i:
            pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
        pg.evaluate("k=>document.querySelector('.tpl[data-kind=\"'+k+'\"]').click()", k); pg.wait_for_timeout(700)
        c = pg.evaluate("(()=>{const c=__skaf.C();return c&&c.gen?[c.gen.t,c.gen.v]:null})()")
        ok(c and c[0] == 'lau', '%s: şablon açılmadı %s' % (k, c))
        o = pg.evaluate(ovl); ok(not o, '%s: toqquşma %s' % (k, o[:3]))
        o = pg.evaluate(apx); ok(not o, '%s: maşın detala dəyir %s' % (k, o[:3]))
        na = pg.evaluate("Engine.lauDeco(__skaf.C().gen).filter(d=>d.t==='appl').length")
        ok(pg.evaluate(scan) == na and na >= 1, '%s: maşınlar 3D-də yoxdur (%d)' % (k, na))
        look = pg.evaluate("k=>{const c=__skaf.C(),T=Engine.LAU_TPL[Engine.LAU_KIND[k]];return [c.facade,T[0]]}", k)
        ok(look[0] == look[1], '%s: şablon rəngi tətbiq olunmadı %s' % (k, look))
        if k in shots:
            pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
            pg.screenshot(path=SHOT + '/lau-' + k[3:].lower() + '.png')
    # hesab
    pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
    pg.evaluate("document.querySelector('.tpl[data-kind=\"lauLux\"]').click()"); pg.wait_for_timeout(800)
    hw = pg.evaluate("(()=>{const A=calc();return JSON.stringify(A.cost||A)})()")
    for w in ['çamaşır səbəti', 'Çamaşırxana çanağı', 'ütü taxtası', 'asılqan barı', 'vibrasiya']:
        ok(w in hw, 'hesabda yoxdur: %s' % w)
    ok('Paltaryuyan' not in pg.evaluate("(()=>{const cut=Engine.cutList({cabinets:[__skaf.C()]},__skaf.S());return [].concat(...cut.groups.map(g=>g.rows.map(r=>r.name))).join('|')})()"), 'maşın kəsim siyahısında')
    # panel
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
    for k, v in [('lay', 'stack'), ('pos', 'R'), ('bk', 'drw'), ('up', 'open'), ('dry', 'rack'), ('tall', 'L'), ('tk', 'broom'), ('lay', 'raised')]:
        b = pg.locator('[data-set="c.gen.%s"][data-v="%s"]' % (k, v))
        ok(b.count() == 1, 'panel düyməsi yoxdur: %s=%s' % (k, v))
        if b.count():
            b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(800)
            ok(pg.evaluate("__skaf.C().gen.%s" % k) == v, '%s seçilmədi' % k)
            o = pg.evaluate(ovl); ok(not o, '%s=%s: toqquşma %s' % (k, v, o[:3]))
            o = pg.evaluate(apx); ok(not o, '%s=%s: maşın detala dəyir %s' % (k, v, o[:3]))
    ok(pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.some(p=>/Podium/.test(p.name))"), 'podium yoxdur')
    pg.screenshot(path=SHOT + '/lau-panel.png')
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('Çamaşırxana testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
