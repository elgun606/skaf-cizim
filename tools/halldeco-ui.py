# Dəhliz dolabı: asılqan borusu, qarmaqlar və nişdə güzgü 3D-də görünür; güzgü hesaba (m²) düşür, kəsim siyahısına düşmür
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ dəhliz bəzəyi:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('.tpl[data-kind=\"hallHooks\"]').click()"); pg.wait_for_timeout(1200)
    deco = lambda: pg.evaluate("(()=>{let n={};__skaf.V().root.traverse(o=>{if(o.userData&&o.userData.deco){const k=o.geometry.type;n[k]=(n[k]||0)+1}});return n})()")
    d0 = deco(); ok(d0.get('CylinderGeometry', 0) >= 2 * 3 + 4 and d0.get('BoxGeometry', 0) == 4, '3D-də boru/qarmaq yoxdur: %s' % d0)
    # 3D-də borunun yeri: papaq rəfinin altında, dolabın içində
    r = pg.evaluate("(()=>{const T=THREE;let m=null;__skaf.V().root.traverse(o=>{if(o.userData&&o.userData.deco&&o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.height>500)m=o});if(!m)return null;const b=new T.Box3().setFromObject(m),c=new T.Box3();__skaf.V().root.traverse(o=>{if(o.isMesh&&o.userData.pkey&&!o.userData.deco)c.expandByObject(o)});return [b.min.y-c.min.y,b.max.x<=c.max.x+1,b.min.x>=c.min.x-1]})()")
    ok(r and 1650 < r[0] < 1800 and r[1] and r[2], 'borunun yeri: %s' % r)
    # güzgü: nişin ayarında açılır
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
    tg = pg.locator('[data-toggle="c.gen.cols.2.mir"]')
    if tg.count() == 0: pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
    ok(tg.count() == 1, 'güzgü düyməsi yoxdur')
    if tg.count():
        tg.first.scroll_into_view_if_needed(); tg.first.click(); pg.wait_for_timeout(900)
        ok(pg.evaluate("__skaf.C().gen.cols[2].mir") is True, 'güzgü seçilmədi')
        d1 = deco(); ok(d1.get('BoxGeometry', 0) == 5, 'güzgü 3D-də yoxdur: %s' % d1)
        res = pg.evaluate("(()=>{const p=__skaf.P(),S=__skaf.S(),cut=Engine.cutList({cabinets:[__skaf.C()]},S);const rows=[].concat(...cut.groups.map(g=>g.rows.map(r=>r.name)));return [cut.orders.map(o=>o.glass+' '+o.gw+'x'+o.gh), rows.filter(n=>/güzgü/i.test(n))]})()")
        ok(any(o.startswith('mirror ') for o in res[0]) and not res[1], 'güzgü sifarişi / kəsim: %s' % res)
        hw = pg.evaluate("(()=>{const A=calc();return JSON.stringify(A.cost||A).match(/Güzgü [0-9]+×[0-9]+/g)})()")
        ok(hw, 'hesabda güzgü yoxdur')
        pg.evaluate("__skaf.ui().door='hidden'; applyMode(true)"); pg.wait_for_timeout(300)
        pg.evaluate("document.querySelectorAll('button').forEach(b=>{if(b.textContent.trim()==='Ön')b.click()})"); pg.wait_for_timeout(1800)
        pg.screenshot(path=SHOT + '/hall-deco.png')
    # ortaq yan: yeni dolabda açıq; söndürəndə qoşa yan, yandıranda bir yan, detallar toqquşmur
    sides = lambda: pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>/ yan( \\(ortaq\\))?$/.test(p.name)).length")
    ovl = lambda: pg.evaluate("(()=>{const P=Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.box&&!p.hidden&&!p.soft);let n=0;for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].box,q=P[j].box;if(Math.min(a.x+a.sx,q.x+q.sx)-Math.max(a.x,q.x)>1&&Math.min(a.y+a.sy,q.y+q.sy)-Math.max(a.y,q.y)>1&&Math.min(a.z+a.sz,q.z+q.sz)-Math.max(a.z,q.z)>1)n++}return n})()")
    ok(pg.evaluate("__skaf.C().gen.share") is True, 'ortaq yan yeni dolabda açıq deyil')
    s1, o1 = sides(), ovl()
    st = pg.locator('[data-toggle="c.gen.share"]'); ok(st.count() == 1, 'ortaq yan düyməsi yoxdur')
    if st.count():
        st.scroll_into_view_if_needed(); st.click(); pg.wait_for_timeout(900)
        s0, o0 = sides(), ovl()
        ok(pg.evaluate("__skaf.C().gen.share") is False and s0 == s1 + 4, 'ortaq yan söndü: yan sayı %s → %s' % (s1, s0))
        ok(o1 == 0 and o0 == 0, 'detallar toqquşur: %s / %s' % (o1, o0))
        W = pg.evaluate("Math.round(Engine.build(__skaf.C(),__skaf.S()).W)"); st.click(); pg.wait_for_timeout(900)
        ok(pg.evaluate("Math.round(Engine.build(__skaf.C(),__skaf.S()).W)") == W, 'ortaq yan ümumi eni dəyişdi')
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('Dəhliz bəzəyi testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
