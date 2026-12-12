# Divarın şəkli — brauzerdə: şəkil yüklə, 4 künc, ölçü, şkaf şəklin üstündə; 3D-nin konturu perspektiv hesabının verdiyi yerə düşməlidir
import os, json, tempfile
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ divar şəkli (brauzer):', m)
# sintetik şəkil: perspektivdə divar sahəsi
W0, H0 = 1600, 1200
Q = [(330, 1020), (1240, 960), (1225, 250), (345, 140)]   # sol alt, sağ alt, sağ üst, sol üst
im = Image.new('RGB', (W0, H0), (205, 198, 186)); d = ImageDraw.Draw(im)
d.polygon([(0, 1000), (W0, 940), (W0, H0), (0, H0)], fill=(150, 120, 90)); d.polygon(Q, outline=(60, 60, 60), width=4)
fn = os.path.join(tempfile.mkdtemp(), 'divar.jpg'); im.save(fn, quality=92)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1024, 'height': 1300}, has_touch=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda dd: dd.accept()); pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    # adi şkaf seç (birinci düz şkaf)
    pg.evaluate("(()=>{const p=__skaf.P();const i=p.cabinets.findIndex(c=>!Engine.isFreeKind(c.kind)&&!Engine.isCornerKind(c.kind));__skaf.ui().cab=i;__skaf.renderAll()})()"); pg.wait_for_timeout(500)
    cab = lambda: json.loads(pg.evaluate("JSON.stringify(__skaf.C())"))
    pg.click('[data-act=phOpen]'); pg.wait_for_timeout(500)
    ok(pg.locator('#shPhoto:not([hidden]) [data-act=phPick]').count() == 1, 'şəkil ekranı açılmadı')
    pg.set_input_files('#phFile', fn); pg.wait_for_timeout(1500)
    ok(pg.locator('#phSvg .phh').count() == 4 and cab().get('photo'), '4 künc çıxmadı')
    # künclərə çək (barmaqla)
    def drag(i, x, y):
        r = pg.evaluate("(i)=>{const e=document.querySelectorAll('#phSvg .phh')[i].getBoundingClientRect();const s=document.getElementById('phSvg').getBoundingClientRect();return [e.left+e.width/2,e.top+e.height/2,s.left,s.top,s.width,s.height]}", i)
        tx, ty = r[2] + x / W0 * r[4], r[3] + y / H0 * r[5]
        def ev(k, X, Y): pg.evaluate("([k,x,y])=>{const el=document.elementFromPoint(x,y)||document.body;el.dispatchEvent(new PointerEvent(k,{pointerType:'touch',pointerId:3,clientX:x,clientY:y,bubbles:true,cancelable:true}))}", [k, X, Y])
        ev('pointerdown', r[0], r[1])
        for j in range(1, 6): ev('pointermove', r[0] + (tx - r[0]) * j / 5, r[1] + (ty - r[1]) * j / 5)
        ev('pointerup', tx, ty); pg.wait_for_timeout(100)
    for i, (x, y) in enumerate(Q): drag(i, x, y)
    pts = cab()['photo']['pts']
    ok(all(abs(pts[i][0] * W0 - Q[i][0]) < 6 and abs(pts[i][1] * H0 - Q[i][1]) < 6 for i in range(4)), 'künclər çəkilmədi: %s' % pts)
    cw, chh = cab()['W'], cab()['H']
    WM, HM, OX = cw + 400, chh + 100, 250   # işarələnən yer şkafdan böyükdür, şkaf soldan 250 mm
    pg.fill('#phW', str(WM)); pg.fill('#phH', str(HM)); pg.fill('#phX', str(OX))
    pg.click('[data-act=phShow]'); pg.wait_for_timeout(2500)
    ok(pg.locator('#phCv').count() == 1 and pg.locator('[data-act=phSave]').count() == 1, 'göstər rejiminə keçmədi')
    # 3D-nin konturu: kanvasın şəffaf olmayan pikselləri vs perspektivdən gözlənilən kontur
    res = pg.evaluate("""(()=>{const cv=document.getElementById('phCv');const g=cv.getContext('webgl2')||cv.getContext('webgl');const W=cv.width,H=cv.height;const px=new Uint8Array(W*H*4);g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,px);
      let x0=W,x1=-1,y0=H,y1=-1,n=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=px[(y*W+x)*4+3];if(a>200){n++;const yy=H-1-y;if(x<x0)x0=x;if(x>x1)x1=x;if(yy<y0)y0=yy;if(yy>y1)y1=yy;}}
      return {W,H,x0,x1,y0,y1,n}})()""")
    exp = pg.evaluate("""(([W,H,WM,HM,OX,Q,W0,H0])=>{const c=__skaf.C(),P=Engine.photoPose(Q.map(q=>[q[0]/W0*W,q[1]/H0*H]),WM,HM,W,H);const D=c.D,Wc=c.W,Hc=c.H;let xs=[],ys=[];
      for(const X of [0,Wc])for(const Y of [0,Hc])for(const Z of [0,D]){const q=Engine.photoProject(P,X+OX,Y,Z);xs.push(q[0]);ys.push(q[1]);}return {x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys),f:P.f,est:P.fEst}})""", [res['W'], res['H'], WM, HM, OX, Q, W0, H0])
    tol = res['W'] * 0.02
    exp = {'x0': max(0, exp['x0']), 'x1': min(res['W'] - 1, exp['x1']), 'y0': max(0, exp['y0']), 'y1': min(res['H'] - 1, exp['y1'])}
    ok(res['n'] > 1000, '3D şkaf çəkilmədi: %s' % res)
    ok(abs(res['x0'] - exp['x0']) < tol and abs(res['x1'] - exp['x1']) < tol and abs(res['y0'] - exp['y0']) < tol and abs(res['y1'] - exp['y1']) < tol * 1.5,
       '3D konturu perspektivə uyğun deyil: %s vs %s' % (res, exp))
    pg.screenshot(path='/tmp/photo-view.png')
    # künclərə qayıt, şəkli yadda saxla (yüklə)
    with pg.expect_download() as dl:
        pg.click('[data-act=phSave]')
    ok(dl.value.suggested_filename.endswith('.jpg'), 'şəkil yüklənmədi')
    # bağla və yenidən aç — şəkil və künclər qalır (IndexedDB)
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(300)
    pg.click('[data-act=phOpen]'); pg.wait_for_timeout(1500)
    ok(pg.locator('#phCv').count() == 1 and pg.locator('[data-act=phSave]').count() == 1, 'yenidən açanda şəkil qalmadı')
    pg.click('[data-act=phMark]'); pg.wait_for_timeout(300)
    ok(pg.locator('#phSvg .phh').count() == 4, 'künclər rejiminə qayıtmadı')
    # səhv künclər (çarpaz) — xəbərdarlıq
    drag(0, Q[2][0], Q[2][1]); drag(2, Q[0][0], Q[0][1])
    ok('çarpaz' in pg.inner_text('#phMsg') or 'tərs' in pg.inner_text('#phMsg'), 'səhv künclər bildirilmədi: ' + pg.inner_text('#phMsg'))
    pg.click('[data-act=phShow]'); pg.wait_for_timeout(500)
    ok(pg.locator('#phSvg').count() == 1, 'səhv künclərlə göstər rejiminə keçdi')
    # sil
    pg.click('[data-act=phPick]') if False else None
    drag(0, Q[0][0], Q[0][1]); drag(2, Q[2][0], Q[2][1]); pg.click('[data-act=phShow]'); pg.wait_for_timeout(1500)
    pg.click('[data-act=phDel]'); pg.wait_for_timeout(800)
    ok(pg.locator('#shPhoto [data-act=phPick]').count() == 1 and not cab().get('photo'), 'şəkil silinmədi')
    br.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('divar şəkli (brauzer): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
