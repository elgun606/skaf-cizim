# Eskiz rejimi — planşetdə barmaqla: boş çərçivə, arakəsmə, antresol, rəf, boşluq menyusu (siyirmə/asılqan), xətt menyusu, geri al, köhnə redaktor
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ eskiz (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1024, 'height': 1300}, has_touch=True, is_mobile=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    cab = lambda: json.loads(pg.evaluate("JSON.stringify(__skaf.C())"))
    def scr(xmm, ymm):
        f = pg.evaluate("(()=>{const r=document.querySelector('#front svg').getBoundingClientRect(),f=__skaf.front();return [r.left,r.top,f.k,f.ox,f.x0,f.oy,f.fh]})()")
        return f[0] + f[3] + (xmm - f[4]) * f[2], f[1] + f[5] + (f[6] - ymm) * f[2]
    def ev(kind, x, y, pid=7):
        pg.evaluate("([k,x,y,p])=>{const el=document.elementFromPoint(x,y)||document.body;el.dispatchEvent(new PointerEvent(k,{pointerType:'touch',pointerId:p,clientX:x,clientY:y,bubbles:true,cancelable:true,isPrimary:true}))}", [kind, x, y, pid])
    def stroke(pts_mm, wobble=0):
        P = [scr(*q) for q in pts_mm]; ev('pointerdown', *P[0])
        for i in range(1, len(P)):
            a, b = P[i - 1], P[i]
            for j in range(1, 7): ev('pointermove', a[0] + (b[0] - a[0]) * j / 6 + (wobble if j % 2 else -wobble), a[1] + (b[1] - a[1]) * j / 6 + (wobble if j % 3 else 0))
        ev('pointerup', *P[-1]); pg.wait_for_timeout(350)
    def tap(xmm, ymm):
        x, y = scr(xmm, ymm); ev('pointerdown', x, y); ev('pointerup', x, y); pg.wait_for_timeout(300)
    # 1. boş eskiz
    pg.evaluate("document.querySelector('[data-act=addCabSheet]') ? document.querySelector('[data-act=addCabSheet]').click() : null"); pg.wait_for_timeout(400)
    if pg.locator('#shTpl:not([hidden])').count() == 0: pg.evaluate("(()=>{const b=[...document.querySelectorAll('[data-act=addCabSheet]')][0];b&&b.click()})()"); pg.wait_for_timeout(400)
    ok(pg.locator('#shTpl:not([hidden]) [data-act=skNew]').count() == 1, 'şablon vərəqəsində «Boş eskiz» yoxdur')
    n0 = pg.evaluate("__skaf.P().cabinets.length")
    pg.fill('#skW', '2400'); pg.fill('#skH', '2600'); pg.fill('#skD', '600'); pg.click('[data-act=skNew]'); pg.wait_for_timeout(700)
    c = cab()
    ok(pg.evaluate("__skaf.P().cabinets.length") == n0 + 1 and c['W'] == 2400 and c['H'] == 2600 and len(c['sections']) == 1 and c['sections'][0]['items'] == [], 'boş eskiz şkafı yaranmadı: %s' % (c.get('W'), ))
    ok(pg.locator('#front.sk').count() == 1 and pg.locator('.skbar.on').count() == 1, 'eskiz rejimi açılmadı')
    # 2. əyri şaquli xətlər → iki arakəsmə
    stroke([(800, 200), (815, 1300), (790, 2300)], wobble=3)
    stroke([(1600, 300), (1600, 2400)])
    c = cab(); ok(len(c['sections']) == 3 and abs(c['sections'][0]['w'] - 773) < 25, 'arakəsmələr düzgün qoyulmadı: %s' % [s['w'] for s in c['sections']])
    ok(pg.locator('#skInk').count() == 0, 'mürəkkəb izi qaldı')
    # 3. yuxarıda bütün eni boyu → antresol
    stroke([(60, 2150), (1200, 2165), (2340, 2140)], wobble=2)
    c = cab(); ok(c['antresol'] == 450, 'antresol qoyulmadı: %s' % c['antresol'])
    # 4. 1-ci bölmədə qısa üfüqi → rəf (y ≈ 1500)
    stroke([(120, 1500), (650, 1510)])
    c = cab(); s0 = c['sections'][0]
    ok(s0['mode'] == 'manual' and [i['type'] for i in s0['items']] == ['shelf'], 'rəf qoyulmadı: %s' % s0['items'])
    b = pg.evaluate("(()=>{const c=__skaf.C();return 0})()")
    # 5. boşluğa toxun → menyu → 3 siyirmə (2-ci bölmənin aşağısı)
    tap(1200, 500)
    ok(pg.locator('#skPop [data-act=skCell][data-v=drawers]').count() == 4, 'boşluq menyusu açılmadı')
    pg.click('#skPop [data-act=skCell][data-v=drawers][data-n="3"]'); pg.wait_for_timeout(400)
    c = cab(); it = c['sections'][1]['items']
    ok(any(i['type'] == 'drawer' and i['count'] == 3 for i in it) and any(i['type'] == 'shelf' for i in it), 'siyirmələr (üstündə rəf) qoyulmadı: %s' % it)
    # 6. 3-cü bölmə → asılqan
    tap(2000, 1200); pg.click('#skPop [data-act=skCell][data-v=rod]'); pg.wait_for_timeout(400)
    c = cab(); ok([i['type'] for i in c['sections'][2]['items']] == ['rod'], 'asılqan qoyulmadı: %s' % c['sections'][2]['items'])
    # 7. rəfə toxun → hündürlüyü yaz
    tap(380, 1500)
    ok(pg.locator('#skPop [data-act=skPart][data-v=at]').count() == 1, 'rəf menyusu açılmadı: ' + (pg.inner_text('#skPop') if pg.locator('#skPop').count() else 'menyu yoxdur'))
    pg.fill('#skVal', '1200'); pg.click('#skPop [data-act=skPart][data-v=at]'); pg.wait_for_timeout(400)
    c = cab(); sh = [i for i in c['sections'][0]['items'] if i['type'] == 'shelf']
    ok(sh and sh[0]['at'] == 1200 and sh[0]['from'] == 'bottom', 'rəfin hündürlüyü dəyişmədi: %s' % sh)
    # 8. arakəsməyə toxun → en
    x1 = pg.evaluate("(()=>{const b=__skaf.C();return 0})()")
    px = pg.evaluate("(()=>{const f=[...document.querySelectorAll('#front [data-part=\"part:0\"]')];return f.length})()")
    secx = 18 + c['sections'][0]['w'] + 9
    tap(secx, 900)
    ok(pg.locator('#skPop [data-act=skPart][data-v=w]').count() == 1, 'arakəsmə menyusu açılmadı')
    if pg.locator('#skVal').count():
        pg.fill('#skVal', '700'); pg.click('#skPop [data-act=skPart][data-v=w]'); pg.wait_for_timeout(400)
        c = cab(); ok(c['sections'][0]['w'] == 700, 'bölmənin eni dəyişmədi: %s' % c['sections'][0]['w'])
    # 9. qapı və geri al
    pg.click('[data-act=skDoor][data-v=hinged]'); pg.wait_for_timeout(400)
    ok(cab()['doors']['type'] == 'hinged', 'qapı seçilmədi')
    pg.click('[data-act=skUndo]'); pg.wait_for_timeout(400)
    ok(cab()['doors']['type'] == 'none', 'geri al işləmədi')
    # 9b. seçilmiş detal (köhnə sürüşdürmə) eskizdə çəkməyə mane olmur
    shid = [i for i in cab()['sections'][0]['items'] if i['type'] == 'shelf'][0]['id']
    pg.evaluate("(id)=>{__skaf.ui().part='sh:'+id;__skaf.renderAll()}", shid); pg.wait_for_timeout(300)
    n1 = len(cab()['sections']); stroke([(330, 1307), (340, 1900)])
    ok(len(cab()['sections']) == n1 + 1 and [i for i in cab()['sections'][0]['items'] if i['id'] == shid][0]['at'] == 1200, 'seçilmiş rəf çəkməni pozdu')
    pg.click('[data-act=skUndo]'); pg.wait_for_timeout(300); pg.evaluate("__skaf.ui().part=null"); 
    # 10. tanınmayan (çəp) xətt — heç nə dəyişmir
    before = json.dumps(cab()['sections'])
    stroke([(200, 300), (1100, 1100)])
    ok(json.dumps(cab()['sections']) == before and 'tanınmadı' in pg.inner_text('#toast'), 'çəp xətt nəsə dəyişdi')
    # 11. eskiz bağlı: köhnə toxunuş (detal vərəqəsi) yenə işləyir; bölmə redaktoru eyni şkafı göstərir
    pg.click('[data-act=skToggle]'); pg.wait_for_timeout(400)
    ok(pg.locator('#front.sk').count() == 0, 'eskiz bağlanmadı')
    x, y = scr(380, 1200 + 80 + 18 + 9)
    pg.mouse.click(x, y); pg.wait_for_timeout(400)
    ok(pg.locator('#shPart:not([hidden])').count() == 1, 'eskizdən sonra köhnə detal vərəqəsi açılmır')
    pg.evaluate("document.querySelector('[data-act=closeSheets]') && [...document.querySelectorAll('#shPart [data-act=closeSheets]')].forEach(b=>b.click())"); pg.wait_for_timeout(300)
    # 12. kəsim siyahısı və 3D eskizdən gələn şkafla işləyir
    w = pg.evaluate("(()=>{const r=calc();return r.cut.total.count||r.cut.groups.reduce((a,g)=>a+g.count,0)})()")
    ok(w > 10, 'kəsim siyahısı boşdur: %s' % w)
    pg.click('.tab[data-tab="3d"]'); pg.wait_for_timeout(1500)
    ok(pg.evaluate("__skaf.V().ok") is not False, '3D açılmadı')
    pg.screenshot(path='/tmp/sketch-3d.png')
    pg.click('.tab[data-tab="olcu"]'); pg.wait_for_timeout(500); pg.click('[data-act=skToggle]'); pg.wait_for_timeout(400)
    pg.screenshot(path='/tmp/sketch.png', full_page=False)
    br.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('eskiz (brauzer): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
