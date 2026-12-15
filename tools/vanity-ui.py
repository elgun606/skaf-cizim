# Moydadır: 30 şablon kartı; daş üstlük, çanaq, kran, güzgü 3D-də; hesabda daş və çanaq; detallar toqquşmur; panel ayarları işləyir
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ moydadır:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'warning' and 'van' in m.text.lower() else None)
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    kinds = pg.evaluate("[...document.querySelectorAll('.tpl[data-kind^=\"van\"]')].map(b=>b.dataset.kind)")
    ok(len(kinds) == 30, 'şablon kartı: %d' % len(kinds))
    ovl = "(()=>{const P=Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.box&&!p.hidden&&!p.soft&&!p.leg);let n=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].box,q=P[j].box;if(Math.min(a.x+a.sx,q.x+q.sx)-Math.max(a.x,q.x)>1&&Math.min(a.y+a.sy,q.y+q.sy)-Math.max(a.y,q.y)>1&&Math.min(a.z+a.sz,q.z+q.sz)-Math.max(a.z,q.z)>1&&!(P[i].basin||P[j].basin))n.push(P[i].name+' × '+P[j].name)}return n})()"
    scan = "(()=>{const n={stone:0,basin:0,faucet:0,mirror:0};__skaf.V().root.traverse(o=>{if(!o.isMesh)return;const k=o.userData.pkey||'';if(o.material&&o.material.map&&/stone/.test(o.material.map.name||'')||o.userData.stone)n.stone++;if(o.geometry.type==='LatheGeometry'||o.geometry.type==='ExtrudeGeometry'&&o.parent&&o.parent.isGroup&&o.parent.children.some(c=>c.geometry&&c.geometry.type==='CylinderGeometry'&&c.geometry.parameters.radiusTop===19))n.basin++;if(o.userData.deco&&o.geometry.type==='CylinderGeometry')n.faucet++;if(o.userData.deco&&o.material&&o.material.userData.vanMirror&&o.geometry.type==='ExtrudeGeometry')n.mirror++});return n})()"
    shots = ['vanFloat', 'vanKgrApron', 'vanLux', 'vanConsole', 'vanPill', 'vanTallL', 'vanClassic', 'vanReed']
    for i, k in enumerate(kinds):
        if i:
            pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
        pg.evaluate("k=>document.querySelector('.tpl[data-kind=\"'+k+'\"]').click()", k); pg.wait_for_timeout(700)
        c = pg.evaluate("(()=>{const c=__skaf.C();return c&&c.gen?[c.gen.t,c.gen.v]:null})()")
        ok(c and c[0] == 'van', '%s: şablon açılmadı %s' % (k, c))
        o = pg.evaluate(ovl); ok(not o, '%s: toqquşma %s' % (k, o[:3]))
        b = pg.evaluate("(()=>{const b=Engine.build(__skaf.C(),__skaf.S());return [b.parts.filter(p=>p.stone).length,b.parts.filter(p=>p.basin).length]})()")
        ok(b[0] >= 1 and b[1] >= 1, '%s: daş/çanaq detalı yoxdur %s' % (k, b))
        n = pg.evaluate(scan)
        ok(n['basin'] >= 1 and n['faucet'] >= 2, '%s: 3D çanaq/kran yoxdur %s' % (k, n))
        look = pg.evaluate("k=>{const c=__skaf.C(),T=Engine.VAN_TPL[Engine.VAN_KIND[k]];return [c.facade,T[0]]}", k)
        ok(look[0] == look[1], '%s: şablon fasad rəngi tətbiq olunmadı %s' % (k, look))
        mir = pg.evaluate("__skaf.C().gen.mir")
        ok(mir == 'none' or n['mirror'] >= 1, '%s: güzgü 3D-də yoxdur %s' % (k, n))
        if k in shots:
            pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
            pg.screenshot(path=SHOT + '/van-' + k[3:].lower() + '.png')
    # daş teksturası
    st = pg.evaluate("(()=>{let n=0;__skaf.V().root.traverse(o=>{if(o.isMesh&&o.material&&o.material.map&&o.material.roughness<0.35&&o.userData.pkey&&/üstlük|bort/i.test(JSON.stringify(Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.key===o.userData.pkey).map(p=>p.name))))n++});return n})()")
    ok(st >= 1, 'daş teksturası yoxdur')
    # hesab: daş m², çanaq
    pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
    pg.evaluate("document.querySelector('.tpl[data-kind=\"vanLux\"]').click()"); pg.wait_for_timeout(800)
    hw = pg.evaluate("(()=>{const A=calc();return JSON.stringify(A.cost||A)})()")
    ok('Keramoqranit' in hw and 'İnteqrə çanaq' in hw, 'hesabda daş/çanaq yoxdur')
    cut = pg.evaluate("(()=>{const cut=Engine.cutList({cabinets:[__skaf.C()]},__skaf.S());return [].concat(...cut.groups.map(g=>g.rows.map(r=>r.name))).filter(n=>/üstlük|çanaq|güzgü/i.test(n))})()")
    ok(not cut, 'daş/çanaq kəsim siyahısına düşdü: %s' % cut)
    # panel: daşın rəngi və çanaq forması dəyişir
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
    for k, v in [('stc', 'marquina'), ('bs', 'oval'), ('mir', 'arch'), ('sd', 'tallG')]:
        b = pg.locator('[data-set="c.gen.%s"][data-v="%s"]' % (k, v))
        ok(b.count() == 1, 'panel düyməsi yoxdur: %s=%s' % (k, v))
        if b.count():
            b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(800)
            ok(pg.evaluate("__skaf.C().gen.%s" % k) == v, '%s seçilmədi' % k)
    o = pg.evaluate(ovl); ok(not o, 'dəyişəndən sonra toqquşma %s' % o[:3])
    b = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.stone).map(p=>p.stone.c)")
    ok(b and all(x == 'marquina' for x in b), 'daşın rəngi dəyişmədi: %s' % b)
    pg.screenshot(path=SHOT + '/van-panel.png')
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('Moydadır testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
