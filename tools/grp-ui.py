# Sərbəst modulun hissəsini (Tumba, Penal …) ayrıca böyüt/kiçilt: qalan hissələr yerində qalır; bütün sərbəst şablonlarda hissələr tapılır
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ hissə ölçüsü:', m)
GRP = "(()=>Engine.freeGroups(__skaf.C(),__skaf.S()).map(g=>({k:g.key,W:g.W,H:g.H,D:g.D,x0:Math.round(g.box.x0),x1:Math.round(g.box.x1)})))()"
OVL = "(()=>{const P=Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.box&&!p.hidden);let n=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].box,q=P[j].box;if(Math.min(a.x+a.sx,q.x+q.sx)-Math.max(a.x,q.x)>1&&Math.min(a.y+a.sy,q.y+q.sy)-Math.max(a.y,q.y)>1&&Math.min(a.z+a.sz,q.z+q.sz)-Math.max(a.z,q.z)>1)n.push(P[i].name+' × '+P[j].name)}return n})()"
def grp(pg): return {g['k']: g for g in pg.evaluate(GRP)}
def setf(pg, sel, v):
    pg.fill(sel, str(v)); pg.press(sel, 'Enter'); pg.wait_for_timeout(500)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('.tpl[data-kind=\"tvWall\"]').click()"); pg.wait_for_timeout(900)
    g0 = grp(pg); ov0 = pg.evaluate(OVL)
    ok(all(k in g0 for k in ['Tumba', 'Penal', 'Vitrin', 'Reyka']), 'TV divarında hissələr yoxdur: %s' % list(g0))
    ok(pg.locator('#grpList button[data-act=grpPick]').count() >= 4, 'hissə düymələri yoxdur')
    # 1) tumba: yalnız tumba kiçilir, ümumi en və penal yerində (nümunə parametri ilə)
    pg.click('#grpList button[data-act=grpPick][data-v=Tumba]'); pg.wait_for_timeout(300)
    setf(pg, '#grpList input[data-grp=Tumba][data-f=W]', 1800)
    g1 = grp(pg); c = pg.evaluate("(()=>{const c=__skaf.C();return [c.W,c.gen.tl,!!c.gen.edited]})()")
    ok(g1['Tumba']['W'] == 1800, 'tumba eni 1800 olmadı: %s' % g1['Tumba'])
    ok(g1['Penal']['x0'] == g0['Penal']['x0'] and g1['Penal']['W'] == g0['Penal']['W'], 'penal yerindən oynadı')
    ok(g1['Tumba']['x1'] == g0['Tumba']['x1'], 'tumbanın vitrin tərəfi oynadı')
    ok(c[1] == 1800 and not c[2], 'nümunə parametri yazılmadı: %s' % c)
    pg.screenshot(path=SHOT + '/grp-tumba.png')
    # 2) penal: eni 500 — ümumi en 150 artır, qalanlar yerində
    W0 = pg.evaluate("__skaf.C().W")
    pg.click('#grpList button[data-act=grpPick][data-v=Penal]'); pg.wait_for_timeout(300)
    setf(pg, '#grpList input[data-grp=Penal][data-f=W]', 500)
    g2 = grp(pg)
    ok(g2['Penal']['W'] == 500 and g2['Vitrin']['x0'] == g1['Vitrin']['x0'], 'penal: %s' % g2['Penal'])
    ok(abs(pg.evaluate("__skaf.C().W") - W0 - 150) <= 1, 'ümumi en penal qədər dəyişmədi')
    # 3) tumba hündürlüyü: əl ilə dəyişiklik yolu (sol ucu yerində) — qapılar bərabər qalır
    pg.click('#grpList button[data-act=grpPick][data-v=Tumba]'); pg.wait_for_timeout(300)
    pg.click('#grpList button[data-act=grpAx][data-g=Tumba][data-v=L]'); pg.wait_for_timeout(300)
    setf(pg, '#grpList input[data-grp=Tumba][data-f=W]', 1500)
    g3 = grp(pg)
    ok(g3['Tumba']['W'] == 1500 and g3['Tumba']['x0'] == g2['Tumba']['x0'], 'sol uc yerində qalmadı: %s' % g3['Tumba'])
    dw = pg.evaluate("(()=>__skaf.C().panels.filter(p=>/^Tumba qapısı/.test(p.name)).map(p=>p.w))()")
    ok(len(set(round(x) for x in dw)) == 1, 'tumba qapıları bərabər deyil: %s' % dw)
    ok(pg.evaluate("!!__skaf.C().gen.edited"), 'əl ilə dəyişiklik qeyd olunmadı')
    setf(pg, '#grpList input[data-grp=Tumba][data-f=H]', 500)
    ok(grp(pg)['Tumba']['H'] == 500, 'tumba hündürlüyü 500 olmadı')
    ok(grp(pg)['Penal']['H'] == g0['Penal']['H'], 'penal hündürlüyü dəyişdi')
    # detalın vərəqində hissə qutusu
    fid = pg.evaluate("__skaf.C().panels.find(p=>/^Penal qapısı/.test(p.name)).id")
    pg.evaluate("id=>openPart('fp:'+id)", fid); pg.wait_for_timeout(500)
    ok(pg.locator('#shPart details.grpd').count() == 1, 'detal vərəqində hissə qutusu yoxdur')
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
    # toqquşma yoxdur
    ovl = [x for x in pg.evaluate(OVL) if x not in ov0]   # arxa panel kanalda — nümunədə də belədir
    ok(not ovl, 'toqquşma: %s' % ovl[:4])
    pg.screenshot(path=SHOT + '/grp-after.png')
    # bütün sərbəst şablonlar: hissələr hesablanır, hər hissəni 10% kiçiltmək xətasızdır
    kinds = pg.evaluate("Object.keys(Engine.PRESETS||{}).length?[]:[]")
    pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
    kinds = pg.evaluate("[...document.querySelectorAll('.tpl[data-kind]')].map(b=>b.dataset.kind)")
    pg.evaluate("closeSheets()")
    n = 0
    for k in kinds:
        r = pg.evaluate("""k=>{const S=__skaf.S();let c=Engine.newCabinet(k,S);if(!Engine.isFreeKind(c.kind)||!c.panels)return null;c=Engine.normCabinet(c,S);const G=Engine.freeGroups(c,S);
          for(const g of G){const c2=Engine.clone(c);const r=Engine.freeGroupResize(c2,g.key,{W:Math.round(g.W*0.9),H:Math.round(g.H*0.9)},null,S);if(!r.ok)return 'xəta '+g.key;const c3=Engine.normCabinet(c2,S);Engine.build(c3,S);
            const h=Engine.freeGroups(c3,S).find(q=>q.key===g.key);if(g.W>100&&Math.abs(h.W-Math.round(g.W*0.9))>2)return g.key+' en '+h.W+'≠'+Math.round(g.W*0.9)}return G.length}""", k)
        if r is None: continue
        n += 1
        ok(isinstance(r, int), '%s: %s' % (k, r))
    ok(n >= 10, 'sərbəst şablon az yoxlandı: %d' % n)
    br.close()
ok(not errs, 'JS xətası: %s' % errs[:3])
print('Hissə ölçüsü testi:', 'OK (%d sərbəst şablon)' % n if not bad else '%d problem' % len(bad))
