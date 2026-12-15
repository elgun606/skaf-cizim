# Kupe qarderob: 31 müasir şablon — kart, səhvsiz açılır, 3D-də qapı hissələri + rəngli profil, şüşə sifarişi hissələrlə, redaktor (bölgü, 2-ci doldurma, profil)
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ kupe:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    ok(pg.locator('.tplnav [data-v=kupeM]').count() == 1, 'bölmə düyməsi yoxdur')
    kinds = pg.evaluate("[...document.querySelectorAll('.tpl[data-kind^=\"kp\"]')].map(b=>b.dataset.kind)")
    ok(len(kinds) >= 30, 'şablon kartı: %d' % len(kinds))
    dyn = "(()=>__skaf.V().dyn.filter(d=>d.k==='kupe').map(d=>{let n=0;d.o.traverse(o=>{if(o.isMesh)n++});return n}))()"
    shots = ['kpMirrorMid', 'kpBronzeGold', 'kpCenter3', 'kpRibsGold', 'kpChecker', 'kpSmoky', 'kpBlackGold', 'kpWide4']
    names = set()
    for i, k in enumerate(kinds):
        if i:
            pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
        pg.evaluate("k=>document.querySelector('.tpl[data-kind=\"'+k+'\"]').click()", k); pg.wait_for_timeout(700)
        c = pg.evaluate("(()=>{const c=__skaf.C();return c?[c.kind,c.name,c.doors.type]:null})()")
        ok(c and c[0] == k and c[2] == 'sliding', '%s: şablon açılmadı %s' % (k, c))
        names.add(c and c[1])
        wn = pg.evaluate("(()=>{const c=__skaf.C(),b=Engine.build(c,__skaf.S());return [].concat(...warnCollect([{i:__skaf.ui().cab,c,b}]).map(g=>g.items)).filter(x=>x.lvl==='err'||x.lvl==='warn').map(x=>x.msg)})()")
        ok(not wn, '%s: şablon xəbərdarlıqla açılır: %s' % (k, wn[:2]))
        # şablonun bütün LDSP hissələrinin rəngi materiallarda var
        miss = pg.evaluate("(()=>{const c=__skaf.C(),S=__skaf.S();return Object.values(c.mods||{}).flatMap(m=>[m.matId,m.matId2]).filter(id=>id&&!S.materials.some(x=>x.id===id))})()")
        ok(not miss, '%s: material əlavə olunmayıb %s' % (k, miss))
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(300)
        segs = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).kupe.map(q=>q.seg.length)")
        d3 = pg.evaluate(dyn)
        ok(len(d3) == len(segs), '%s: 3D-də kupe qapı sayı %s ≠ %s' % (k, len(d3), len(segs)))
        prof = pg.evaluate("!!__skaf.C().kpc")
        for j, n in enumerate(segs):
            if j < len(d3) and (n > 1 or prof):
                ok(d3[j] >= n + 4, '%s: qapı %d 3D-də hissələr/profil yoxdur (%s mesh, %s hissə)' % (k, j + 1, d3[j], n))
        if k in shots:
            pg.screenshot(path=SHOT + '/kp-' + k[2:].lower() + '.png')
    ok(len(names) == len(kinds), 'adlar təkrarlanır')
    # şüşə sifarişi hissələrlə
    pg.evaluate("openTpl()"); pg.wait_for_timeout(250); pg.evaluate("document.querySelector('.tpl[data-kind=\"kpCenter3Smoke\"]').click()"); pg.wait_for_timeout(700)
    o = pg.evaluate("Engine.cutList(Engine.normProject({cabinets:[__skaf.C()]},__skaf.S()),__skaf.S()).orders.filter(x=>x.kind==='kupe').map(x=>[x.glass,x.name])")
    ok(len(o) == 3 and all(x[0] == 'tinted' and 'hissə' in x[1] for x in o), 'şüşə sifarişi: %s' % o)
    # redaktor: bölgü, ikinci doldurma, profil rəngi
    pg.evaluate("openTpl()"); pg.wait_for_timeout(250); pg.evaluate("document.querySelector('.tpl[data-kind=\"kpMirrorMid\"]').click()"); pg.wait_for_timeout(700)
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
    pg.evaluate("__skaf.openPart('kupe:0')"); pg.wait_for_timeout(500)
    b = pg.locator('#partBody [data-set="pm.ins"][data-v="c3"]')
    ok(b.count() == 1, 'bölgü düyməsi yoxdur')
    if b.count():
        b.click(); pg.wait_for_timeout(500)
        ok(pg.evaluate("__skaf.C().mods['kupe:0'].ins") == 'c3', 'bölgü yazılmadı')
        f2 = pg.locator('#partBody [data-set="pm.fill2"][data-v="glass"]'); ok(f2.count() == 1, 'ikinci doldurma düyməsi yoxdur')
        if f2.count():
            f2.click(); pg.wait_for_timeout(400)
            g2 = pg.locator('#partBody [data-set="pm.glass2"][data-v="fluted"]'); ok(g2.count() == 1, 'şüşə növü düyməsi yoxdur')
            if g2.count(): g2.click(); pg.wait_for_timeout(400)
        sg = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).kupe[0].seg.map(q=>q.f+(q.f==='glass'?':'+q.gl:''))")
        ok(sg == ['ldsp', 'glass:fluted', 'ldsp'], 'qapının hissələri: %s' % sg)
        pg.evaluate("document.querySelector('#partBody [data-act=ptab][data-v=Profil]').click()"); pg.wait_for_timeout(300)
        pc = pg.locator('#partBody [data-set="c.kpc"][data-v="black"]'); ok(pc.count() == 1, 'profil rəngi düyməsi yoxdur')
        if pc.count():
            pc.click(); pg.wait_for_timeout(500)
            pw45 = pg.locator('#partBody [data-set="c.kpw"][data-v="45"]'); ok(pw45.count() == 1, 'profil eni düyməsi yoxdur')
            if pw45.count(): pw45.click(); pg.wait_for_timeout(500)
            ok(pg.evaluate("[__skaf.C().kpc,__skaf.C().kpw]") == ['black', 45], 'profil yazılmadı %s' % pg.evaluate("[__skaf.C().kpc,__skaf.C().kpw]"))
        ap = pg.locator('#partBody [data-act="doorApplyAll"]')
        if ap.count():
            ap.click(); pg.wait_for_timeout(500)
            ok(pg.evaluate("Object.values(__skaf.C().mods).filter(m=>m.ins==='c3'&&m.glass2==='fluted').length") == 3, 'bütün qapılara tətbiq olunmadı')
        pg.screenshot(path=SHOT + '/kp-editor.png')
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(300)
        d3 = pg.evaluate(dyn); ok(all(n >= 3 + 4 for n in d3), '3D yenilənmədi: %s' % d3)
        pg.screenshot(path=SHOT + '/kp-edited.png')
    ok(not errs, 'JS xətaları: %s' % errs[:3])
    br.close()
print('Kupe: ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
