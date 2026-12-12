# Real render (path tracing) — brauzerdə (proqram GPU-su ilə yavaşdır, ona görə az keçid): yüklə, səhnəni köçür, keçidlər, saxla, ləğv et
import os, json, base64, io, time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageStat
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ real render (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 900, 'height': 700}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    ok(pg.evaluate("typeof window.PT") == 'undefined', 'kitabxana əvvəlcədən yüklənməməlidir (tətbiqi ağırlaşdırır)')
    pg.evaluate("(()=>{const p=__skaf.P();p.room.ptq='fast';Engine.ensureDecor(__skaf.S(),'ldsp-wotan');const c=p.cabinets[0];c.facade='ldsp-wotan';c.body='ldsp-wotan';__skaf.renderAll();})()")
    pg.click('.tab[data-tab="3d"]'); pg.wait_for_timeout(2000)
    # 3D-də kupe qapısı dekorun teksturası ilə
    ok(pg.evaluate("__skaf.V().dyn.filter(d=>d.k==='kupe').every(d=>d.mat.map&&d.mat.map.image)") and pg.evaluate("__skaf.V().dyn.filter(d=>d.k==='kupe').length") > 0, 'kupe qapısında dekor teksturası yoxdur')
    # otaq vərəqəsindən başlat
    pg.evaluate("(()=>{const b=document.createElement('button');b.dataset.act='ptStart';b.id='ptgo';document.body.appendChild(b)})()"); pg.evaluate("document.getElementById('ptgo').click()")
    t0 = time.time(); n = 0
    while time.time() - t0 < 120:
        pg.wait_for_timeout(1500); m = pg.inner_text('#ptMsg')
        if '/ 200 keçid' in m and int(m.split(' / ')[0]) >= 3: n = int(m.split(' / ')[0]); break
    ok(n >= 3, 'keçidlər getmir: ' + pg.inner_text('#ptMsg'))
    ok(pg.evaluate("window.PT && window.PT.version") == '187', 'kitabxana yüklənmədi')
    ok(pg.evaluate("document.getElementById('ptCv').width") == 1280, 'şəklin eni «Sürətli» rejimə uyğun deyil')
    ok(pg.locator('#ptView:not([hidden])').count() == 1, 'render ekranı açılmadı')
    ok(pg.evaluate("(()=>{const P2=__skaf.pts();return !!(P2.dq && P2.dq.material.map && P2.dq.material.map === P2.pt.target.texture)})()"), 'səs-küy təmizləyicisi işləmir')
    pg.click('[data-act=ptSave]'); pg.wait_for_timeout(1500)
    it = json.loads(pg.evaluate("JSON.stringify(__skaf.V().gallery.items[0])"))
    ok(it['view'] == 'pt' and it['url'].startswith('data:image/jpeg') and 'Real render' in it['name'], 'qalereyaya düşmədi: %s' % it.get('name'))
    im = Image.open(io.BytesIO(base64.b64decode(it['url'].split(',')[1]))).convert('RGB')
    st = ImageStat.Stat(im); ok(im.size[0] == 1280 and max(st.stddev) > 12, 'şəkil boşdur: %s %s' % (im.size, st.stddev))
    # şkafın olduğu ortada qəhvəyi (taxta) rəng, kənarda açıq divar/döşəmə
    w, h = im.size; mid = im.crop((int(w * 0.42), int(h * 0.35), int(w * 0.58), int(h * 0.7))); r_, g_, b_ = ImageStat.Stat(mid).mean
    ok(r_ > g_ > b_ and r_ - b_ > 25 and r_ < 210, 'ortada taxta rəngi alınmadı: %s' % [round(r_), round(g_), round(b_)])
    ok(pg.locator('#ptView[hidden]').count() == 1 and pg.locator('#shGal:not([hidden])').count() == 1, 'saxlayandan sonra qalereya açılmadı')
    # rəng olduğu kimi köçür (tətbiq rəngləri xətti saxlayır); gizlədilmiş qapılar səhnəyə düşmür
    col = pg.evaluate("(()=>{const m=new THREE.MeshStandardMaterial({color:new THREE.Color(0.2,0.4,0.6)});const n=ptMaterial(PT.THREE,m,new Map(),new Map());return [n.color.r,n.color.g,n.color.b]})()")
    ok(all(abs(a - b) < 1e-6 for a, b in zip(col, [0.2, 0.4, 0.6])), 'rəng dəyişdi: %s' % col)
    pg.evaluate("closeSheets()")
    n1 = pg.evaluate("ptCapture(PT.THREE).sc.children.length")
    pg.evaluate("(()=>{__skaf.ui().door='hidden';applyMode(true)})()"); pg.wait_for_timeout(1500)
    n2 = pg.evaluate("ptCapture(PT.THREE).sc.children.length")
    pg.evaluate("(()=>{__skaf.ui().door='closed';applyMode(true)})()"); pg.wait_for_timeout(1500)
    ok(n2 < n1, 'gizlədilmiş qapılar render səhnəsinə düşdü: %s → %s' % (n1, n2))
    ok(pg.evaluate("__skaf.V().ok") and pg.locator('#viewer canvas').count() >= 1, 'əsas 3D pozuldu')
    # ikinci dəfə: ləğv et — qalereyaya əlavə olunmur, hər şey təmizlənir
    pg.evaluate("closeSheets()"); k0 = pg.evaluate("__skaf.V().gallery.items.length")
    pg.evaluate("document.getElementById('ptgo').click()"); pg.wait_for_timeout(9000)
    pg.click('[data-act=ptCancel]'); pg.wait_for_timeout(800)
    ok(pg.evaluate("__skaf.V().gallery.items.length") == k0 and pg.locator('#ptView[hidden]').count() == 1, 'ləğv et işləmədi')
    # otaqla
    pg.evaluate("(()=>{__skaf.P().room.on=true;__skaf.renderAll()})()"); pg.wait_for_timeout(800)
    pg.evaluate("document.getElementById('ptgo').click()"); t0 = time.time(); n2 = 0
    while time.time() - t0 < 90:
        pg.wait_for_timeout(1500); m = pg.inner_text('#ptMsg')
        if '/ 200 keçid' in m and int(m.split(' / ')[0]) >= 2: n2 = 2; break
    ok(n2 == 2, 'otaqla render getmir: ' + pg.inner_text('#ptMsg'))
    pg.click('[data-act=ptSave]'); pg.wait_for_timeout(1200)
    ok(pg.evaluate("__skaf.V().gallery.items.length") == k0 + 1, 'otaqlı render saxlanmadı')
    br.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('real render (brauzer): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
