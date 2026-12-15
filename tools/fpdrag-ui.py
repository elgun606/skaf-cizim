# 3D: seçilmiş sərbəst detal təsadüfi sürüşdürmədə yerindən oynamır; barmaq saxlanandan sonra sürüşür
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ Detal sürüşdürmə (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(500)
    pg.click('.tpl[data-kind="tvWall"]'); pg.wait_for_timeout(1000)
    fid = pg.evaluate("__skaf.C().panels.find(p=>p.name==='TV paneli').id")
    pg.evaluate("id=>__skaf.openPart('fp:'+id)", fid); pg.wait_for_timeout(800)
    scr = """id=>{const V=__skaf.V();let m=null;V.root.traverse(o=>{if(o.userData&&o.userData.pkey==='fp:'+id&&o.isMesh&&!m)m=o});if(!m)return null;
      const T=window.THREE,b=new T.Box3().setFromObject(m),c=b.getCenter(new T.Vector3()).project(V.cam),r=V.r.domElement.getBoundingClientRect();
      return [r.x+(c.x+1)/2*r.width,r.y+(1-c.y)/2*r.height]}"""
    pt = pg.evaluate(scr, fid); ok(pt is not None, 'TV paneli 3D-də tapılmadı')
    pos = "id=>{const p=__skaf.C().panels.find(p=>p.id===id);return [p.x,p.z]}"
    p0 = pg.evaluate(pos, fid)
    if pt:
        x, y = pt
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 40, y + 60, steps=6); pg.mouse.up(); pg.wait_for_timeout(500)
        ok(pg.evaluate(pos, fid) == p0, 'tez sürüşdürmədə detal yerindən oynadı: %s → %s' % (p0, pg.evaluate(pos, fid)))
        pt = pg.evaluate(scr, fid); x, y = pt
        pg.mouse.move(x, y); pg.mouse.down(); pg.wait_for_timeout(600); pg.mouse.move(x + 30, y, steps=6); pg.mouse.up(); pg.wait_for_timeout(500)
        p1 = pg.evaluate(pos, fid)
        ok(p1 != p0 and abs(p1[0] - p0[0]) < 3000 and abs(p1[1] - p0[1]) < 1500, 'saxlayıb sürüşdürəndə detal düzgün oynamadı: %s → %s' % (p0, p1))
    ok(not errs, 'JS xətaları: %s' % errs)
    br.close()
print('Detal sürüşdürmə (3D): ' + ('OK' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
