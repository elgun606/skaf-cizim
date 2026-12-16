# Mağaza: 24 şablon açılır, detallar toqquşmur və kəsilmir, 3D-də borular/qarmaqlar/vitrin görünür, hesabda qarmaq, şüşə, LED; sütun əlavə et / sil / yerini dəyiş; forma, kassa, adalar işləyir
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ mağaza:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'warning' and 'GL Driver' not in m.text else None)
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    kinds = pg.evaluate("[...document.querySelectorAll('.tpl[data-kind^=\"shop\"]')].map(b=>b.dataset.kind)")
    ok(len(kinds) >= 20, 'şablon kartı: %d' % len(kinds))
    ovl = "(()=>{const P=Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.box&&!p.hidden&&!p.soft&&!p.leg);let n=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].box,q=P[j].box;if(Math.min(a.x+a.sx,q.x+q.sx)-Math.max(a.x,q.x)>1&&Math.min(a.y+a.sy,q.y+q.sy)-Math.max(a.y,q.y)>1&&Math.min(a.z+a.sz,q.z+q.sz)-Math.max(a.z,q.z)>1)n.push(P[i].name+' × '+P[j].name)}return n})()"
    deco = "(()=>{let n=0;__skaf.V().root.traverse(o=>{if(o.isMesh&&o.userData.deco)n++});return n})()"
    shots = ['shopClothes', 'shopMarket', 'shopPharmacy', 'shopJewelry', 'shopPhone', 'shopShoes', 'shopBakery', 'shopCosmetics']
    for i, k in enumerate(kinds):
        if i:
            pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
        pg.evaluate("k=>document.querySelector('.tpl[data-kind=\"'+k+'\"]').click()", k); pg.wait_for_timeout(900)
        c = pg.evaluate("(()=>{const c=__skaf.C();return c&&c.gen?[c.gen.t,c.gen.v]:null})()")
        ok(c and c[0] == 'shop', '%s: şablon açılmadı %s' % (k, c))
        o = pg.evaluate(ovl); ok(not o, '%s: toqquşma %s' % (k, o[:3]))
        nd = pg.evaluate("Engine.shopDeco(__skaf.C().gen).length")
        ok(pg.evaluate(deco) >= nd, '%s: bəzək 3D-də yoxdur' % k)
        ok(pg.evaluate("__skaf.C().panels.length===Engine.genPanels(__skaf.C().gen).length"), '%s: detallar kəsilib' % k)
        er = pg.evaluate("(__skaf.V().warnG||[]).flatMap(w=>w.items).filter(x=>x.lvl==='err').map(x=>x.msg)")
        ok(not er, '%s: qırmızı xəbərdarlıq %s' % (k, er[:2]))
        look = pg.evaluate("k=>{const c=__skaf.C(),T=Engine.SHOP_TPL[Engine.SHOP_KIND[k]];return [c.facade,T[0]]}", k)
        ok(look[0] == look[1], '%s: şablon rəngi tətbiq olunmadı %s' % (k, look))
        if k in shots:
            pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
            pg.screenshot(path=SHOT + '/shop-' + k[4:].lower() + '.png')
    pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
    pg.evaluate("document.querySelector('.tpl[data-kind=\"shopPhone\"]').click()"); pg.wait_for_timeout(900)
    hw = pg.evaluate("(()=>{const A=calc();return JSON.stringify(A.cost||A)})()")
    for w in ['qarmağı', 'Şüşə', 'LED']:
        ok(w in hw, 'hesabda yoxdur: %s' % w)
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
    n0 = pg.evaluate("__skaf.C().gen.lf.length")
    b = pg.locator('[data-act="wicAdd"][data-w="lf"]'); ok(b.count() == 1, 'sütun əlavə et düyməsi yoxdur')
    if b.count():
        b.scroll_into_view_if_needed(); b.click(); pg.wait_for_timeout(800)
        ok(pg.evaluate("__skaf.C().gen.lf.length") == n0 + 1, 'sütun əlavə olunmadı')
    sel = pg.locator('select[data-k="c.gen.lf.%d.k"]' % n0)
    ok(sel.count() == 1, 'yeni sütunun növ seçimi yoxdur')
    if sel.count():
        sel.select_option('rail'); pg.wait_for_timeout(800)
        ok(pg.evaluate("__skaf.C().gen.lf[%d].k" % n0) == 'rail', 'növ dəyişmədi')
    pg.locator('[data-act="wicMv"][data-w="lf"][data-i="0"][data-v="1"]').click(); pg.wait_for_timeout(800)
    pg.locator('[data-act="wicDel"][data-w="lf"][data-i="0"]').click(); pg.wait_for_timeout(800)
    ok(pg.evaluate("__skaf.C().gen.lf.length") == n0, 'sütun silinmədi')
    for k, v in [('cnt', 'vit'), ('cpos', 'back'), ('isl', 'gon'), ('shp', 'L'), ('isl', 'table'), ('shp', 'II'), ('cnt', 'bar'), ('shp', 'I'), ('shp', 'U'), ('isl', 'vit')]:
        b = pg.locator('[data-set="c.gen.%s"][data-v="%s"]' % (k, v))
        ok(b.count() == 1, 'panel düyməsi yoxdur: %s=%s' % (k, v))
        if b.count():
            b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(900)
            ok(pg.evaluate("__skaf.C().gen.%s" % k) == v, '%s seçilmədi' % k)
            o = pg.evaluate(ovl); ok(not o, '%s=%s: toqquşma %s' % (k, v, o[:3]))
    l0 = pg.evaluate("!!__skaf.C().gen.led")
    pg.locator('[data-toggle="c.gen.led"]').first.click(); pg.wait_for_timeout(800)
    ok(pg.evaluate("!!__skaf.C().gen.led") != l0, 'LED dəyişmədi')
    pg.screenshot(path=SHOT + '/shop-panel.png')
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('Mağaza testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
