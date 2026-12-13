# «🔩 Metal» eskiz: metal basılmayanda — adi şkaf eskizi; basılanda — bu ölçülərdə metal stelaj (dirəklər + rəflər), barmaqla: üfüqi — rəf, şaquli — ara dirək
# + Konstruksiyada laminant şkaf üçün «Metal karkas» sokolu (ayrıca seçim)
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []; toasts = []
def ok(c, m):
    if not c: bad.append(m); print('■ metal eskiz (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 400, 'height': 860}, has_touch=True, is_mobile=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    cab = lambda: json.loads(pg.evaluate("JSON.stringify(__skaf.C())"))
    def scr(xmm, ymm):
        f = pg.evaluate("(()=>{const r=document.querySelector('#front svg').getBoundingClientRect(),f=__skaf.front(),c=__skaf.C(),off=Engine.loftSketchOK(c)?Engine.freeFrontOff(Engine.build(c,__skaf.S())):0;return [r.left,r.top,f.k,f.ox,f.x0,f.oy,f.fh,off]})()")
        return f[0] + f[3] + (xmm - f[4]) * f[2], f[1] + f[5] + (f[6] - (ymm + f[7])) * f[2]
    def ev(kind, x, y, pid=7):
        pg.evaluate("([k,x,y,p])=>{const el=document.elementFromPoint(x,y)||document.body;el.dispatchEvent(new PointerEvent(k,{pointerType:'touch',pointerId:p,clientX:x,clientY:y,bubbles:true,cancelable:true,isPrimary:true}))}", [kind, x, y, pid])
    def view(): pg.evaluate("document.querySelector('#front').scrollIntoView({block:'center'})"); pg.wait_for_timeout(250)
    def stroke(a, b):
        view(); A = scr(*a); B = scr(*b); ev('pointerdown', *A)
        for j in range(1, 9): ev('pointermove', A[0] + (B[0] - A[0]) * j / 8, A[1] + (B[1] - A[1]) * j / 8)
        ev('pointerup', *B); pg.wait_for_timeout(400)
    def tap(xmm, ymm):
        view(); x, y = scr(xmm, ymm); ev('pointerdown', x, y); ev('pointerup', x, y); pg.wait_for_timeout(350)
    # --- başlanğıc
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    ok(pg.locator('#shTpl [data-act=skMetal]').count() == 1, 'başlanğıcda «🔩 Metal» işarəsi yoxdur')
    ok(pg.locator('#skP').count() == 0, 'metal ayaq hündürlüyü sahəsi hələ də var (laminanta metal ayaq)')
    pg.fill('#skW', '1800'); pg.fill('#skH', '1800'); pg.fill('#skD', '400')
    pg.click('[data-act=skMetal]'); pg.wait_for_timeout(300)
    ok(pg.get_attribute('[data-act=skMetal]', 'aria-pressed') == 'true' and 'Metal stelaj' in pg.inner_text('.sknew'), 'metal işarəsi aktiv olmadı / izah yoxdur')
    ok(pg.input_value('#skW') == '1800' and pg.input_value('#skH') == '1800' and pg.input_value('#skD') == '400', 'işarəni basanda yazılan ölçülər itdi')
    n0 = pg.evaluate("__skaf.P().cabinets.length")
    pg.fill('#skH', '2800'); pg.click('[data-act=skNew]'); pg.wait_for_timeout(400)
    ok(pg.evaluate("__skaf.P().cabinets.length") == n0, '2600 mm-dən hündür metal stelaj qəbul olundu')
    pg.fill('#skH', '1800'); pg.click('[data-act=skNew]'); pg.wait_for_timeout(900)
    c = cab()
    ok(pg.evaluate("__skaf.P().cabinets.length") == n0 + 1 and c['kind'] == 'loft' and c['gen']['v'] == 'rack' and c['gen']['W'] == 1800 and c['gen']['H'] == 1800 and c['gen']['D'] == 400, 'metal stelaj yaranmadı: %s %s' % (c.get('kind'), c.get('gen', {}).get('v')))
    ok(c['gen']['ys'] == [100] and c['gen']['cols'] == [], 'boş stelaj: alt rəf + üst səth olmalıdır: %s' % c['gen'].get('ys'))
    ok(pg.locator('#front.sk').count() == 1 and pg.locator('.skbar.on').count() == 1, 'metal stelajda eskiz açılmadı')
    # laminant eskizi kimi: çəkmə sahəsi yuxarıda, ekranda görünür; stelaj ayarları ondan sonra (bağlı bölmədə)
    ok(pg.evaluate("(()=>{const f=document.querySelector('#front').getBoundingClientRect(),b=document.querySelector('.skbar').getBoundingClientRect();return f.top<innerHeight&&f.bottom>0&&b.top<innerHeight})()"), 'eskiz paneli / çəkmə sahəsi ekranda görünmür')
    ok(pg.evaluate("(()=>{const d=document.querySelector('#lsSet'),f=document.querySelector('#front');return !!d&&!d.open&&!!(f.compareDocumentPosition(d)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!d.querySelector('#in-c-gen-n')})()"), 'stelaj ayarları çəkmə sahəsindən sonra bağlı bölmədə deyil')
    ok('plinth' not in c or c.get('plinth', {}).get('type') != 'metal', 'metal stelaj laminant şkaf kimi yarandı')
    # metal dirəklər çertyojda metal rəngdə (taxta yox)
    ok(pg.evaluate("(()=>{const b=Engine.build(__skaf.C(),__skaf.S()),fp=Engine.frontPrims(b,{}).prims;return fp.filter(q=>q.t==='poly'&&q.fill&&q.fill!=='board'&&q.fill!=='front'&&q.fill!=='sel').length})()") >= 4, 'dirəklər çertyojda metal rəngdə deyil')
    # --- barmaqla: üfüqi — rəf, şaquli — dirək
    stroke((150, 900), (1650, 905)); c = cab()
    ok(len(c['gen']['ys']) == 2 and any(abs(y - 895) <= 15 for y in c['gen']['ys']), 'üfüqi xətt rəf qoymadı: %s' % c['gen']['ys'])
    stroke((150, 1350), (1650, 1350)); stroke((900, 200), (905, 1700)); c = cab()
    ok(len(c['gen']['ys']) == 3 and len(c['gen']['cols']) == 1 and abs(c['gen']['cols'][0] - 900) <= 15, 'ikinci rəf / ara dirək qoyulmadı: %s %s' % (c['gen']['ys'], c['gen']['cols']))
    nb = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>/^(Rəf|Üst səth)$/.test(p.name)).length")
    ok(nb == 8, 'ara dirəkdən sonra hər aralığın öz rəfi olmalıdır (8), var: %s' % nb)
    ys0 = c['gen']['ys']
    stroke((300, 300), (900, 800)); ok(cab()['gen']['ys'] == ys0 and (cab()['gen'].get('segs') or [{}])[-1].get('t') == 'd', 'çəp xətt metal xətt olmadı (və ya rəflər dəyişdi)')
    stroke((150, 950), (1650, 950)); ok(cab()['gen']['ys'] == ys0, 'əvvəlki rəfə çox yaxın rəf qoyuldu')
    # --- toxunuş: rəfin dəqiq yeri, dirəyi silmək
    y1 = sorted(ys0)[1]
    tap(450, y1 + 9)
    ok(pg.locator('#skPop #lsVal').count() == 1 and 'Rəf' in pg.inner_text('#skPop'), 'rəfə toxunanda menyu açılmadı')
    pg.fill('#lsVal', '700'); pg.click('#skPop [data-act=lsSet]'); pg.wait_for_timeout(400)
    ok(700 in cab()['gen']['ys'] and y1 not in cab()['gen']['ys'], 'rəfin dəqiq yeri yazılmadı: %s' % cab()['gen']['ys'])
    tap(cab()['gen']['cols'][0], 500)
    ok(pg.locator('#skPop [data-act=lsDel]').count() == 1 and 'dirək' in pg.inner_text('#skPop').lower(), 'dirəyə toxunanda menyu açılmadı')
    pg.click('#skPop [data-act=lsDel]'); pg.wait_for_timeout(400)
    ok(cab()['gen']['cols'] == [], 'dirək silinmədi')
    tap(450, 1791); ok(pg.locator('#skPop #lsVal').count() == 0 and pg.locator('#skPop').count() == 1, 'üst səth silinə / köçürülə bilir')
    pg.evaluate("skPopClose()")
    # --- geri al
    pg.click('[data-act=skUndo]'); pg.wait_for_timeout(400)
    ok(len(cab()['gen']['cols']) == 1, 'geri al dirəyi qaytarmadı')
    # --- rəf sayını əllə dəyişmək eskiz rəflərini buraxır
    pg.evaluate("(()=>{const i=document.querySelector('#in-c-gen-n');i.value='4';i.dispatchEvent(new Event('change',{bubbles:true}))})()"); pg.wait_for_timeout(600)
    c = cab(); ok('ys' not in c['gen'] or c['gen'].get('ys') is None, '«Rəf sayı» dəyişəndə eskiz rəfləri qaldı: %s' % c['gen'].get('ys'))
    ok(pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>/^(Rəf|Üst səth)$/.test(p.name)).length") == 4 * 2, 'rəf sayı 4 tətbiq olunmadı')
    stroke((150, 1500), (1650, 1500)); ok(cab()['gen'].get('ys') and len(cab()['gen']['ys']) == 4, 'rəf sayından sonra eskizlə rəf əlavə olunmadı: %s' % cab()['gen'].get('ys'))
    # --- əlavə metal: rəflər arasında şaquli — ara metal, çəp — metal xətt, dairə əl ilə, boş xana — avtomatik oval, toxunub sil
    import math
    ys = sorted(cab()['gen']['ys']); yA, yB = ys[-2], ys[-1]
    n0 = len(cab()['gen'].get('segs') or [])
    stroke((450, yA + 60), (452, yB - 60)); g = cab()['gen']
    ok(len(g.get('segs') or []) == n0 + 1 and g['segs'][-1]['t'] == 'v', 'rəflər arasında şaquli xətt ara metal olmadı: %s' % g.get('segs'))
    stroke((1000, ys[0] + 60), (1600, yA - 40)); g = cab()['gen']
    ok(g['segs'][-1]['t'] == 'd', 'çəp xətt metal xətt olmadı: %s' % g['segs'][-1])
    def loop(cx, cy, rx, ry):
        view(); P = [scr(cx + rx * math.cos(t / 20 * 2 * math.pi), cy + ry * math.sin(t / 20 * 2 * math.pi)) for t in range(21)]; ev('pointerdown', *P[0])
        for i in range(1, len(P)): ev('pointermove', *P[i])
        ev('pointerup', *P[-1]); pg.wait_for_timeout(400)
    cl = pg.evaluate("([x,y])=>Engine.loftCellAt(__skaf.C(),x,y)", [1250, (yA + yB) / 2]); rr = int(min(cl['x1'] - cl['x0'], cl['y1'] - cl['y0']) * 0.35)
    loop((cl['x0'] + cl['x1']) / 2, (cl['y0'] + cl['y1']) / 2, rr, rr); g = cab()['gen']
    ok(g['segs'][-1]['t'] == 'o' and g['segs'][-1]['rx'] == g['segs'][-1]['ry'], 'əl ilə çəkilən dairə tanınmadı: %s' % g['segs'][-1])
    fp = pg.evaluate("([a,b])=>{const c=__skaf.C(),tol=16/__skaf.front().k;for(let x=100;x<1700;x+=40){const q=Engine.loftCellAt(c,x,(a+b)/2);if(!q)continue;const cx=(q.x0+q.x1)/2,cy=(q.y0+q.y1)/2;if(!Engine.loftSketchHit(c,cx,cy,tol))return [cx,cy];}return null}", [ys[0], ys[1]])
    ok(fp is not None, 'boş xana tapılmadı')
    tap(*(fp or (300, (ys[0] + ys[1]) / 2)))
    ok(pg.locator('#skPop [data-act=lsAuto][data-v=oval]').count() == 1, 'boş xanaya toxunanda dairə / oval menyusu açılmadı')
    if pg.locator('#skPop [data-act=lsAuto][data-v=oval]').count(): pg.click('#skPop [data-act=lsAuto][data-v=oval]'); pg.wait_for_timeout(400)
    g = cab()['gen']; ok(g['segs'][-1]['t'] == 'o', 'avtomatik oval qoyulmadı')
    ok(pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.some(p=>/^Metal (oval|dairə)/.test(p.name))") and pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>/^Ara metal/.test(p.name)).length") >= 2, 'əlavə metal stelajda qurulmadı')
    n1 = len(g['segs']); tap(451, (yA + yB) / 2)
    ok(pg.locator('#skPop [data-act=lsDel]').count() == 1 and 'Ara metal' in pg.inner_text('#skPop'), 'ara metala toxunanda silmək menyusu açılmadı')
    if pg.locator('#skPop [data-act=lsDel]').count(): pg.click('#skPop [data-act=lsDel]'); pg.wait_for_timeout(400)
    ok(len(cab()['gen']['segs']) == n1 - 1, 'ara metal silinmədi')
    # --- hesab
    pg.evaluate("setTab('hesab')"); pg.wait_for_timeout(600)
    ok('Profil' in pg.inner_text('body') and 'Toz boya' in pg.inner_text('body'), 'hesabda metal profil / toz boya yoxdur')
    pg.evaluate("setTab('3d')"); pg.wait_for_timeout(1500)
    # --- işarə yadda qalır; bağlayanda adi şkaf eskizi
    pg.evaluate("setTab('olcu')"); pg.evaluate("saveNow()"); pg.wait_for_timeout(300); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    ok(pg.get_attribute('[data-act=skMetal]', 'aria-pressed') == 'true', 'metal işarəsi yadda qalmadı')
    pg.click('[data-act=skMetal]'); pg.wait_for_timeout(300)
    pg.fill('#skW', '1600'); pg.fill('#skH', '2000'); pg.fill('#skD', '500'); pg.click('[data-act=skNew]'); pg.wait_for_timeout(800)
    c = cab()
    ok(c['kind'] != 'loft' and 'gen' not in c and c['W'] == 1600 and len(c['sections']) == 1 and c['plinth']['type'] != 'metal', 'metal bağlı olanda adi şkaf eskizi açılmadı: %s' % c.get('kind'))
    stroke((800, 400), (800, 1800)); ok(len(cab()['sections']) == 2, 'adi şkaf eskizində arakəsmə çəkilmədi')
    # --- Konstruksiya: laminant şkaf üçün ayrıca «Metal karkas» sokolu
    pg.evaluate("(()=>{const u=__skaf.ui();u.sketch=false;u.pane='cons';u.consOpen={base:true};__skaf.renderAll()})()"); pg.wait_for_timeout(500)
    pg.locator('#consForm [data-set="c.plinth.type"][data-v=metal]').click(); pg.wait_for_timeout(400)
    ok(cab()['plinth']['type'] == 'metal' and pg.locator('#in-c-mprof').count() == 1 and pg.locator('#consForm [data-set="c.plinth.frame"]').count() == 3, 'Konstruksiyada metal karkas seçimləri yoxdur')
    pg.select_option('#in-c-mprof', '40x20'); pg.wait_for_timeout(400); ok(cab()['plinth']['prof'] == '40x20', 'profil dəyişmədi')
    pg.locator('#consForm [data-set="c.plinth.type"][data-v=panel]').click(); pg.wait_for_timeout(400)
    ok(pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.metal).length") == 0, 'LDSP sokola keçəndə metal qaldı')
    k = pg.evaluate("Object.keys(Engine.PRESETS).find(x=>Engine.isCornerKind(x))")
    pg.evaluate("(k)=>{const p=__skaf.P();p.cabinets.push(Engine.newCabinet(k,__skaf.S()));const u=__skaf.ui();u.cab=p.cabinets.length-1;u.sketch=false;u.pane='cons';u.consOpen={base:true};__skaf.renderAll()}", k); pg.wait_for_timeout(500)
    ok(pg.locator('#consForm [data-set="c.plinth.type"][data-v=metal]').count() == 0, 'künc şkafda metal karkas seçimi görünür')
    br.close()
for e in errs: bad.append('JS xətası: ' + e); print('■ JS xətası:', e)
if bad: raise SystemExit(1)
print('metal eskiz (brauzer): problem yoxdur')
