# Yataq tumbaları: 24 şablon; yataq 3D-də; detallar toqquşmur; panel ayarları işləyir; qapı rəngi dəyişir
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ yataq tumbaları:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'warning' and 'bed' in m.text.lower() else None)
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    kinds = pg.evaluate("[...document.querySelectorAll('.tpl[data-kind^=\"bed\"]')].map(b=>b.dataset.kind)")
    ok(len(kinds) >= 20, 'şablon kartı: %d' % len(kinds))
    ovl = "(()=>{const P=Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.box&&!p.hidden&&!p.leg);let n=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].box,q=P[j].box;if(Math.min(a.x+a.sx,q.x+q.sx)-Math.max(a.x,q.x)>1&&Math.min(a.y+a.sy,q.y+q.sy)-Math.max(a.y,q.y)>1&&Math.min(a.z+a.sz,q.z+q.sz)-Math.max(a.z,q.z)>1)n.push(P[i].name+' × '+P[j].name)}return n})()"
    beds = "(()=>{let n=0;__skaf.V().root.traverse(o=>{if(o.isMesh&&o.userData.deco)n++});return n})()"
    shots = ['bedClassic', 'bedHbPanel', 'bedHbSoft', 'bedHbSlat', 'bedLegsGold', 'bedHbShelf']
    for i, k in enumerate(kinds):
        if i:
            pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
        pg.evaluate("k=>document.querySelector('.tpl[data-kind=\"'+k+'\"]').click()", k); pg.wait_for_timeout(700)
        c = pg.evaluate("(()=>{const c=__skaf.C();return c&&c.gen?[c.gen.t,c.gen.v]:null})()")
        ok(c and c[0] == 'bed', '%s: şablon açılmadı %s' % (k, c))
        o = pg.evaluate(ovl); ok(not o, '%s: toqquşma %s' % (k, o[:3]))
        ok(pg.evaluate(beds) >= 6, '%s: yataq 3D-də yoxdur' % k)
        look = pg.evaluate("k=>{const c=__skaf.C(),T=Engine.BED_TPL[Engine.BED_KIND[k]];return [c.facade,T[0]]}", k)
        ok(look[0] == look[1], '%s: şablon rəngi tətbiq olunmadı %s' % (k, look))
        if k in shots:
            pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
            pg.screenshot(path=SHOT + '/bed-' + k[3:].lower() + '.png')
    # hesab: rels, ayaq, yumşaq panel; yataq kəsimdə yoxdur
    pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
    pg.evaluate("document.querySelector('.tpl[data-kind=\"bedHbSoft\"]').click()"); pg.wait_for_timeout(800)
    hw = pg.evaluate("(()=>{const A=calc();return JSON.stringify(A.cost||A)})()")
    ok('Yumşaq' in hw or 'parça' in hw.lower(), 'hesabda yumşaq panel yoxdur')
    names = pg.evaluate("(()=>{const cut=Engine.cutList({cabinets:[__skaf.C()]},__skaf.S());return [].concat(...cut.groups.map(g=>g.rows.map(r=>r.name))).join('|')})()")
    ok('Tumba (sol)' in names and 'Tumba (sağ)' in names, 'kəsimdə hər iki tumba yoxdur')
    # panel
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
    for k, v in [('side', 'L'), ('side', 'LR'), ('ty', 'door'), ('mt', 'legs'), ('ty', 'niche'), ('mt', 'wall'), ('hb', 'panel'), ('hbW', 'full'), ('ty', 'drw'), ('nn', '3'), ('hb', 'slat'), ('mt', 'floor')]:
        b = pg.locator('[data-set="c.gen.%s"][data-v="%s"]' % (k, v))
        ok(b.count() == 1, 'panel düyməsi yoxdur: %s=%s' % (k, v))
        if b.count():
            b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(800)
            ok(str(pg.evaluate("__skaf.C().gen.%s" % k)) == v, '%s seçilmədi' % k)
            o = pg.evaluate(ovl); ok(not o, '%s=%s: toqquşma %s' % (k, v, o[:3]))
    ok(pg.evaluate("__skaf.C().panels.filter(p=>/^Tumba \\(sol\\): siyirmə/.test(p.name)&&p.hw==='drawer').length") == 3, '3 siyirmə yoxdur')
    ok(pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>/Başlıq reykası/.test(p.name)).length") > 20, 'reyka başlıq yoxdur')
    # qapı: sol tumba petləsi solda, sağ tumba sağda
    b = pg.locator('[data-set="c.gen.ty"][data-v="door"]'); b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(800)
    hg = pg.evaluate("__skaf.C().panels.filter(p=>p.hw==='door').map(p=>p.name[7]+p.hinge).join(',')")
    ok(hg in ('sL,sR', 'sR,sL') and 'sL' in hg, 'petlə tərəfi: %s' % hg)
    pg.screenshot(path=SHOT + '/bed-panel.png')
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('Yataq tumbaları testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
