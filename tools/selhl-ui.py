# Mətbəx (bir neçə şkaf birlikdə): siyahıdan seçilən modul 3D-də başqa rənglə və çərçivə ilə görünür
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ 3D seçim:', m)
CNT = """(()=>{const V=__skaf.V();let m=0,l=0,ids=new Set();if(!V.root)return JSON.stringify({m:-1});V.root.traverse(o=>{if(o.isMesh&&V.selMat&&o.material===V.selMat){m++;for(let x=o;x;x=x.parent)if(x.userData&&x.userData.cabId!==undefined){ids.add(x.userData.cabId);break}}if(o.userData&&o.userData.selBox)l++});return JSON.stringify({m,l,ids:[...ids]})})()"""
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1280, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("(()=>{const p=__skaf.P();p.cabinets=[];p.plan=null;__skaf.renderAll()})()"); pg.wait_for_timeout(300)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
    pg.click('#tplGrid [data-act=kitOpen]'); pg.wait_for_timeout(500)
    pg.fill('#kitBody [data-kit="room.A"]', '3600'); pg.locator('#kitBody [data-kit="room.A"]').dispatch_event('change'); pg.wait_for_timeout(300)
    pg.click('#kitBody [data-kact=apply]'); pg.wait_for_timeout(800)
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
    pg.click('[data-tab=olcu]'); pg.wait_for_timeout(300)
    pg.evaluate("allOn()"); pg.wait_for_timeout(300)
    pg.click('[data-tab="3d"]'); pg.wait_for_timeout(2500)
    r = json.loads(pg.evaluate(CNT)); ok(r['m'] == 0 and r['l'] == 0, '«Bütün şkaflar»da heç nə seçilməməlidir: %s' % r)
    pg.click('[data-tab=olcu]'); pg.wait_for_timeout(300)
    chip = pg.locator('#cabChips [data-act=cab]').nth(1); chip.click(); pg.wait_for_timeout(300)
    cid = pg.evaluate("__skaf.C().id"); n = pg.evaluate("__skaf.P().cabinets.length")
    pg.click('[data-tab="3d"]'); pg.wait_for_timeout(2500)
    r = json.loads(pg.evaluate(CNT))
    ok(r['m'] > 3 and r['l'] == 1 and r['ids'] == [cid], 'seçilən modul 3D-də rənglənmədi: %s (cab %s)' % (r, cid))
    ok(json.loads(pg.evaluate("JSON.stringify(__skaf.V().root?1:0)")) == 1, '3D qurulmadı')
    pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'selhl.png'))
    # başqa modul seçiləndə köhnəsi normala qayıdır
    pg.click('[data-tab=olcu]'); pg.wait_for_timeout(300)
    pg.locator('#cabChips [data-act=cab]').nth(4).click(); pg.wait_for_timeout(300); cid2 = pg.evaluate("__skaf.C().id")
    pg.click('[data-tab="3d"]'); pg.wait_for_timeout(2500)
    r = json.loads(pg.evaluate(CNT)); ok(r['ids'] == [cid2] and r['l'] == 1, 'ikinci seçim düz deyil: %s' % r)
    # şəkil çəkilişində seçim rəngi olmamalıdır
    pg.evaluate("__skaf.V().noRoom=true"); pg.locator('[data-act="toggle-dims"]').first.click(); pg.wait_for_timeout(1500)
    u = json.loads(pg.evaluate(CNT))['m']; pg.evaluate("__skaf.V().noRoom=false"); pg.locator('[data-act="toggle-dims"]').first.click(); pg.wait_for_timeout(1500)
    ok(u == 0, 'təqdimat şəklində seçim rəngi qalıb: %s' % u)
    r = json.loads(pg.evaluate(CNT)); ok(r['ids'] == [cid2], 'şəkildən sonra seçim itdi: %s' % r)
    pg.close(); br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('OK' if not bad else 'XƏTA: %d' % len(bad))
raise SystemExit(1 if bad else 0)
