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
    n1 = len(cab().get('xp') or []); stroke([(330, 1307), (340, 2000)])
    ok(len(cab().get('xp') or []) == n1 + 1 and [i for i in cab()['sections'][0]['items'] if i['id'] == shid][0]['at'] == 1200, 'seçilmiş rəf çəkməni pozdu')
    pg.click('[data-act=skUndo]'); pg.wait_for_timeout(300); pg.evaluate("__skaf.ui().part=null"); 
    # 9c. basıb saxla → sürüşdür: 1-ci arakəsmə sağa 120 mm; tərpətmədən buraxanda adi menyu
    w0 = cab()['sections'][0]['w']; px0 = 18 + w0 + 9
    x, y = scr(px0, 900); ev('pointerdown', x, y); pg.wait_for_timeout(650)
    ok(pg.evaluate("__skaf.ui().skMv") == 'part:0', 'basıb saxlayanda arakəsmə tutulmadı')
    x2, _ = scr(px0 + 120, 900)
    for j in range(1, 6): ev('pointermove', x + (x2 - x) * j / 5, y); pg.wait_for_timeout(30)
    pg.wait_for_timeout(100); ev('pointerup', x2, y); pg.wait_for_timeout(400)
    ok(abs(cab()['sections'][0]['w'] - (w0 + 120)) <= 3 and pg.evaluate("__skaf.ui().skMv") is None, 'arakəsmə sürüşmədi: %s → %s' % (w0, cab()['sections'][0]['w']))
    ok(pg.locator('#skInk').count() == 0 and pg.locator('#skPop').count() == 0, 'sürüşdürəndə xətt çəkildi və ya menyu açıldı')
    pg.click('[data-act=skUndo]'); pg.wait_for_timeout(300)
    ok(cab()['sections'][0]['w'] == w0, 'sürüşdürməni bir «Geri» qaytarmadı')
    x, y = scr(px0, 900); ev('pointerdown', x, y); pg.wait_for_timeout(650); ev('pointerup', x, y); pg.wait_for_timeout(300)
    ok(pg.locator('#skPop [data-act=skPart][data-v=w]').count() == 1 and cab()['sections'][0]['w'] == w0, 'tərpətmədən buraxanda menyu açılmadı')
    pg.evaluate("skPopClose()")
    # boş yerdə basıb saxlamaq heç nə tutmur (adi çəkmə)
    x, y = scr(1200, 1500); ev('pointerdown', x, y); pg.wait_for_timeout(650)
    ok(pg.evaluate("__skaf.ui().skMv") is None, 'boş yerdə nəsə tutuldu')
    ev('pointerup', x, y); pg.wait_for_timeout(300); pg.evaluate("skPopClose()")
    # 10. cızma-qara tanınmır; çəp xətt — çəp panel
    before = json.dumps(cab())
    stroke([(1000, 300), (1500, 500), (1000, 700), (1500, 900)])
    ok(json.dumps(cab()) == before and 'tanınmadı' in pg.inner_text('#toast'), 'cızma-qara nəsə dəyişdi')
    stroke([(1700, 300), (2000, 520), (2300, 760)])
    xp = cab().get('xp') or []
    ok(len(xp) == 1 and xp[0]['y1'] != xp[0]['y2'] and pg.locator('#front polyline.pt[data-part^="xp:"]').count() == 1, 'çəp panel çəkilmədi: %s' % xp)
    if xp:
        tap((xp[0]['x1'] + xp[0]['x2']) / 2 + 4, (xp[0]['y1'] + xp[0]['y2']) / 2 + 4)
        ok(pg.locator('#skPop').count() == 1 and 'Çəp panel' in pg.inner_text('#skPop'), 'çəp panelə toxunanda menyusu açılmadı')
        pg.evaluate("skPopClose()")
        xa, xb = sorted([xp[0]['x1'], xp[0]['x2']]); ya, yb = sorted([xp[0]['y1'], xp[0]['y2']])
        lo_left = (xp[0]['y1'] if xp[0]['x1'] < xp[0]['x2'] else xp[0]['y2']) < (xp[0]['y2'] if xp[0]['x1'] < xp[0]['x2'] else xp[0]['y1'])
        tap(xa + 60, yb - 60) if lo_left else tap(xa + 60, ya + 60)
        ok(pg.locator('#skPop').count() == 1 and 'Çəp panel' not in pg.inner_text('#skPop'), 'çəp panelin uzağına toxunanda panel seçildi')
        pg.evaluate("skPopClose()")
    # 10b. yarımçıq arakəsmə: 1-ci bölmədə rəfdən (1200) yuxarı, antresola qədər
    stroke([(350, 1420), (355, 2000)])
    c = cab(); xpv = [q for q in (c.get('xp') or []) if q['x1'] == q['x2']]
    ok(len(c['sections']) == 3 and len(xpv) == 1, 'yarımçıq arakəsmə olmadı: %s %s' % (len(c['sections']), c.get('xp')))
    # 10c. yarımçıq hissəyə toxun — siyirmə yox, rəf/arakəsmə var
    tap(200, 1700)
    ok(pg.locator('#skPop [data-act=skCell][data-v=drawers]').count() == 0 and pg.locator('#skPop [data-act=skCell][data-v=shelves]').count() == 3, 'yarımçıq hissənin menyusu səhvdir')
    pg.click('#skPop [data-act=skCell][data-v=shelves][data-n="1"]'); pg.wait_for_timeout(400)
    hs = [q for q in cab()['xp'] if q['y1'] == q['y2']]
    ok(len(hs) == 1 and max(hs[0]['x1'], hs[0]['x2']) <= 353, 'yarımçıq hissəyə (solda) rəf qoyulmadı: %s' % hs)
    # 10d. antresola toxun → arakəsmə
    tap(1200, 2350)
    ok(pg.locator('#skPop [data-act=skCell][data-v=parts]').count() == 3 and pg.locator('#skPop [data-act=skCell][data-v=drawers]').count() == 0, 'antresol menyusu açılmadı: ' + (pg.inner_text('#skPop') if pg.locator('#skPop').count() else '-'))
    pg.click('#skPop [data-act=skCell][data-v=parts][data-n="1"]'); pg.wait_for_timeout(400)
    ok(len([q for q in cab()['xp'] if q['x1'] == q['x2']]) == 2, 'antresola arakəsmə qoyulmadı')
    # 10e. əlavə panelə toxun → sil
    nx = len(cab()['xp']); xs = [q for q in cab()['xp'] if q['x1'] == q['x2']][0]
    tap(xs['x1'], (xs['y1'] + xs['y2']) / 2)
    ok(pg.locator('#skPop [data-act=skPart][data-v=del]').count() == 1, 'əlavə panel menyusu açılmadı')
    pg.click('#skPop [data-act=skPart][data-v=del]'); pg.wait_for_timeout(400)
    ok(len(cab().get('xp') or []) == nx - 1, 'əlavə panel silinmədi')
    pg.click('[data-act=skUndo]'); pg.wait_for_timeout(300)
    # 10f0. seçilən yerə qapı (qapısız şkafda): 2-ci bölmənin siyirmədən yuxarı hissəsi
    nd = lambda: pg.evaluate("(()=>{let n=0;calc().cut.groups.forEach(g=>g.rows.forEach(r=>{if(/^Qapı/.test(r.name))n+=r.qty}));return n})()")
    nd0 = nd()
    tap(1200, 1500)
    ok(pg.locator('#skPop [data-act=skCell][data-v=door]').count() == 2, 'boşluq menyusunda qapı yoxdur')
    pg.click('#skPop [data-act=skCell][data-v=door][data-n="1"]'); pg.wait_for_timeout(400)
    c = cab()
    ok(c['doors']['type'] == 'hinged' and len(c['sections'][1].get('dz') or []) == 1 and all(s.get('dz') == [] for i, s in enumerate(c['sections']) if i != 1), 'qapı yalnız seçilən yerə qoyulmadı: %s' % [s.get('dz') for s in c['sections']])
    ok(nd() == nd0 + 1, 'kəsimdə bir qapı artmalıdır: %s → %s' % (nd0, nd()))
    tap(1200, 1500)
    ok(pg.locator('#skPop [data-act=skCell][data-v=nodoor]').count() == 1, 'qapı olan yerdə «Götür» yoxdur')
    pg.click('#skPop [data-act=skCell][data-v=nodoor]'); pg.wait_for_timeout(400)
    ok(cab()['sections'][1].get('dz') == [] and nd() == nd0, 'qapı götürülmədi')
    pg.click('[data-act=skDoor][data-v=hinged]'); pg.wait_for_timeout(400)
    ok(not any('dz' in s for s in cab()['sections']) and nd() > nd0 + 2, '«Petləli» düyməsi qapı yerlərini sıfırlamadı')
    for _ in range(3): pg.click('[data-act=skUndo]'); pg.wait_for_timeout(300)
    ok(cab()['doors']['type'] == 'none' and not any(s.get('dz') for s in cab()['sections']), 'qapını geri al işləmədi')
    # 10g. Qapılar rejimi: kəs, seç, birləşdir, götür
    pg.click('[data-act=skDoor][data-v=hinged]'); pg.wait_for_timeout(400)
    pg.click('[data-act=skMode][data-v=door]'); pg.wait_for_timeout(300)
    ok(pg.locator('[data-act=skMode][data-v=door][aria-pressed=true]').count() == 1, 'qapı rejimi açılmadı')
    nd1 = nd()
    stroke([(1700, 1300), (2300, 1305)])   # 3-cü bölmənin qapısını üfüqi kəs
    ok(nd() == nd1 + 2, 'xətt (iki qapılı bölmədə) qapıları kəsmədi: %s → %s' % (nd1, nd()))
    stroke([(900, 500), (905, 1800)])      # 2-ci bölmənin qapısını şaquli kəs (qapının yarısından çoxunu keçməlidir)
    ok(nd() == nd1 + 3, 'şaquli xətt qapını kəsmədi')
    # 3-cü bölmədə kəsilmiş iki qapını seç → birləşdir
    tap(1800, 900); tap(1800, 1700)
    ok('2 qapı seçildi' in pg.inner_text('.skbar'), 'qapılar seçilmədi: ' + pg.inner_text('.skbar')[:200])
    pg.click('[data-act=skMerge]'); pg.wait_for_timeout(400)
    ok(nd() == nd1 + 2 and 'bir oldu' in pg.inner_text('#toast'), 'birləşdirmə işləmədi: %s' % pg.inner_text('#toast'))
    # birini seç → götür (açıq qalsın)
    tap(1800, 1200); pg.click('[data-act=skDRemove]'); pg.wait_for_timeout(400)
    ok(nd() == nd1 + 1, 'götür işləmədi')
    # açıq yerə toxun → qapı qoy
    tap(1800, 1200)
    ok(pg.locator('#skPop [data-act=skCell][data-v=door]').count() == 2, 'açıq yerdə «Qapı qoy» yoxdur')
    pg.click('#skPop [data-act=skCell][data-v=door][data-n="1"]'); pg.wait_for_timeout(400)
    ok(nd() == nd1 + 2, 'açıq yerə qapı qoyulmadı: %s' % (nd() - nd1))
    # seçimi sil
    tap(1800, 1200); ok('1 qapı seçildi' in pg.inner_text('.skbar') and pg.locator('[data-act=skMerge][disabled]').count() == 1, 'bir qapı ilə «Birləşdir» bağlı olmalıdır')
    tap(1800, 1200); ok(pg.locator('.sksel').count() == 0, 'ikinci toxunuş seçimi götürmədi')
    tap(1800, 1200); pg.click('[data-act=skSelClear]'); pg.wait_for_timeout(200)
    ok(pg.locator('.sksel').count() == 0, 'seçim silinmədi')
    pg.click('[data-act=skMode][data-v=body]'); pg.wait_for_timeout(200)
    # 10f. qapını yuxarıdan +30 mm
    pg.click('[data-act=skDoor][data-v=hinged]'); pg.wait_for_timeout(400)
    dk = pg.evaluate("[...document.querySelectorAll('#front [data-part^=\"door:\"]')].map(e=>e.getAttribute('data-part'))[0] || ''")
    if not dk: dk = pg.evaluate("(()=>{const c=__skaf.C();return 'door:'+c.sections[1].id+':0:0'})()")
    pg.evaluate("(k)=>openPart(k)", dk); pg.wait_for_timeout(400)
    ok(pg.locator('#shPart:not([hidden])').count() == 1, 'qapı vərəqəsi açılmadı: ' + dk)
    pg.evaluate("(()=>{const b=[...document.querySelectorAll('#partBody [data-act=ptab]')].find(x=>x.dataset.v==='Kənarlar');b&&b.click()})()"); pg.wait_for_timeout(200)
    ok(pg.locator('#partBody [data-act=extOpen][data-k=y1][data-sign="1"]').count() == 1, 'qapıda «Kənarlar» bloku yoxdur')
    pg.click('#partBody [data-act=extOpen][data-k=y1][data-sign="1"]'); pg.wait_for_timeout(200)
    pg.fill('#extVal', '30'); pg.click('#partBody [data-act=extApply]'); pg.wait_for_timeout(400)
    m = (cab().get('mods') or {}).get(dk) or {}
    ok(m.get('ext') == {'y1': 30}, 'qapı yuxarıdan böyümədi: %s' % m)
    ok('+30' in pg.inner_text('#partBody') and 'Üst tərəf: +30' in pg.inner_text('#toast'), 'nəticə göstərilmədi')
    pg.click('#partBody [data-act=extOpen][data-k=y1][data-sign="-1"]'); pg.fill('#extVal', '10'); pg.click('#partBody [data-act=extApply]'); pg.wait_for_timeout(300)
    ok(((cab().get('mods') or {}).get(dk) or {}).get('ext') == {'y1': 20}, 'kiçiltmə toplanmadı')
    pg.click('#partBody [data-act=extReset][data-k=y1]'); pg.wait_for_timeout(300)
    ok('ext' not in ((cab().get('mods') or {}).get(dk) or {}), 'sıfırlama işləmədi')
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(300)
    pg.click('[data-act=skDoor][data-v=none]'); pg.wait_for_timeout(300)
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
