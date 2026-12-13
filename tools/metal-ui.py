# Metal karkas eskizi: başlanğıcda «🔩 Metal» işarəsi, ayaq hündürlüyü, metal üzərində barmaqla çəkmə, Konstruksiyada seçimlər
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ metal eskiz (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1024, 'height': 1300}, has_touch=True, is_mobile=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    cab = lambda: json.loads(pg.evaluate("JSON.stringify(__skaf.C())"))
    def scr(xmm, ymm):
        f = pg.evaluate("(()=>{const r=document.querySelector('#front svg').getBoundingClientRect(),f=__skaf.front();return [r.left,r.top,f.k,f.ox,f.x0,f.oy,f.fh]})()")
        return f[0] + f[3] + (xmm - f[4]) * f[2], f[1] + f[5] + (f[6] - ymm) * f[2]
    def ev(kind, x, y, pid=7):
        pg.evaluate("([k,x,y,p])=>{const el=document.elementFromPoint(x,y)||document.body;el.dispatchEvent(new PointerEvent(k,{pointerType:'touch',pointerId:p,clientX:x,clientY:y,bubbles:true,cancelable:true,isPrimary:true}))}", [kind, x, y, pid])
    def stroke(pts_mm):
        P = [scr(*q) for q in pts_mm]; ev('pointerdown', *P[0])
        for i in range(1, len(P)):
            a, b = P[i - 1], P[i]
            for j in range(1, 7): ev('pointermove', a[0] + (b[0] - a[0]) * j / 6, a[1] + (b[1] - a[1]) * j / 6)
        ev('pointerup', *P[-1]); pg.wait_for_timeout(350)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    ok(pg.locator('#shTpl [data-act=skMetal]').count() == 1, 'başlanğıcda «🔩 Metal» işarəsi yoxdur')
    ok(not pg.is_visible('#skP'), 'metal bağlıykən ayaq hündürlüyü görünür')
    pg.fill('#skW', '1600'); pg.fill('#skH', '1500'); pg.fill('#skD', '450')
    pg.click('[data-act=skMetal]'); pg.wait_for_timeout(300)
    ok(pg.get_attribute('[data-act=skMetal]', 'aria-pressed') == 'true' and pg.is_visible('#skP'), 'metal işarəsi aktiv olmadı / ayaq sahəsi çıxmadı')
    ok(pg.input_value('#skW') == '1600' and pg.input_value('#skH') == '1500' and pg.input_value('#skD') == '450', 'işarəni basanda yazılan ölçülər itdi')
    # yanlış: gövdəyə 300 mm qalmır
    n0 = pg.evaluate("__skaf.P().cabinets.length")
    pg.fill('#skP', '1300'); pg.click('[data-act=skNew]'); pg.wait_for_timeout(400)
    ok(pg.evaluate("__skaf.P().cabinets.length") == n0, 'gövdəyə yer qalmayan metal ayaq qəbul olundu')
    pg.fill('#skP', '450'); pg.click('[data-act=skNew]'); pg.wait_for_timeout(800)
    c = cab()
    ok(pg.evaluate("__skaf.P().cabinets.length") == n0 + 1 and c['plinth']['type'] == 'metal' and c['plinth']['h'] == 450 and c['W'] == 1600 and c['H'] == 1500, 'metal eskiz yaranmadı: %s' % c.get('plinth'))
    ok(pg.locator('#front.sk').count() == 1, 'eskiz rejimi açılmadı')
    ok(pg.locator('#front svg [data-part^="mb:p"]').count() >= 3, 'ön görünüşdə metal ayaqlar yoxdur')
    # metal üzərində barmaqla çəkmə: arakəsmə və rəf gövdədə (450 mm-dən yuxarı)
    stroke([(800, 600), (800, 1400)]); c = cab()
    ok(len(c['sections']) == 2, 'metal şkafda arakəsmə çəkilmədi: %s' % len(c['sections']))
    stroke([(100, 950), (700, 950)]); b = json.loads(pg.evaluate("JSON.stringify(Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.name==='Rəf').map(p=>p.box.y))"))
    ok(len(b) == 1 and 850 < b[0] < 1050, 'metal şkafda rəf çəkilmədi və ya yeri səhvdir: %s' % b)
    ok(cab()['plinth']['type'] == 'metal', 'çəkmədən sonra metal karkas itdi')
    # metal hissə eskizdə lövhə kimi seçilmir
    ok(pg.evaluate("Engine.skBoards(Engine.build(__skaf.C(),__skaf.S())).every(q=>!/^mb:/.test(q.key))"), 'metal hissə eskiz lövhələrinə düşüb')
    # Konstruksiya: metal seçimləri
    pg.evaluate("(()=>{const u=__skaf.ui();u.sketch=false;u.pane='cons';u.consOpen={base:true};__skaf.renderAll()})()"); pg.wait_for_timeout(500)
    ok(pg.locator('#consForm [data-set="c.plinth.type"][data-v=metal][aria-pressed=true], #consForm [data-set="c.plinth.type"][data-v=metal].on').count() + pg.evaluate("[...document.querySelectorAll('#consForm [data-set=\"c.plinth.type\"][data-v=metal]')].filter(e=>e.getAttribute('aria-checked')==='true'||e.getAttribute('aria-pressed')==='true'||e.classList.contains('on')).length") >= 1, 'Konstruksiyada «Metal karkas» seçilmiş görünmür')
    ok(pg.locator('#in-c-mprof').count() == 1 and pg.locator('#in-c-mfin').count() == 1 and pg.locator('#consForm [data-set="c.plinth.frame"]').count() == 3, 'metal seçimləri (profil, rəng, çərçivə) yoxdur')
    ok('Metal karkas' in pg.inner_text('#consForm details.cg[data-cg=base] .cgv'), 'qrup başlığında metal karkas yazılmayıb')
    pg.select_option('#in-c-mprof', '40x20'); pg.wait_for_timeout(400)
    ok(cab()['plinth']['prof'] == '40x20', 'profil dəyişmədi')
    pg.select_option('#in-c-mfin', 'graphite'); pg.wait_for_timeout(400)
    ok(cab()['plinth']['fin'] == 'graphite', 'rəng dəyişmədi')
    n1 = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.metal).length")
    pg.locator('#consForm [data-set="c.plinth.frame"][data-v=both]').click(); pg.wait_for_timeout(400)
    n2 = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.metal).length")
    ok(cab()['plinth']['frame'] == 'both' and n2 > n1, 'alt çərçivə əlavə olunmadı: %s → %s' % (n1, n2))
    # hesab: metal smetada
    pg.evaluate("setTab('hesab')"); pg.wait_for_timeout(600)
    ok('Profil 40x20' in pg.inner_text('body') and 'Toz boya' in pg.inner_text('body'), 'hesabda metal profil / toz boya yoxdur')
    # 3D: xətasız
    pg.evaluate("setTab('3d')"); pg.wait_for_timeout(1800)
    # LDSP sokola qayıt — metal itir
    pg.evaluate("setTab('olcu')"); pg.wait_for_timeout(300)
    pg.evaluate("(()=>{const u=__skaf.ui();u.pane='cons';u.consOpen={base:true};__skaf.renderAll()})()"); pg.wait_for_timeout(400)
    pg.locator('#consForm [data-set="c.plinth.type"][data-v=panel]').click(); pg.wait_for_timeout(400)
    ok(pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.metal).length") == 0, 'LDSP sokola keçəndə metal qaldı')
    # işarə yadda qalır; bağlayanda adi eskiz
    pg.evaluate("saveNow()"); pg.wait_for_timeout(300); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    ok(pg.get_attribute('[data-act=skMetal]', 'aria-pressed') == 'true' and pg.input_value('#skP') == '450', 'metal işarəsi / ayaq hündürlüyü yadda qalmadı')
    pg.click('[data-act=skMetal]'); pg.wait_for_timeout(300); pg.click('[data-act=skNew]'); pg.wait_for_timeout(700)
    ok(cab()['plinth']['type'] != 'metal', 'metal bağlı olanda da metal eskiz yarandı')
    # künc şkafda metal seçimi yoxdur
    k = pg.evaluate("Object.keys(Engine.PRESETS).find(x=>Engine.isCornerKind(x))")
    pg.evaluate("(k)=>{const p=__skaf.P();p.cabinets.push(Engine.newCabinet(k,__skaf.S()));const u=__skaf.ui();u.cab=p.cabinets.length-1;u.sketch=false;u.pane='cons';u.consOpen={base:true};__skaf.renderAll()}", k); pg.wait_for_timeout(500)
    ok(pg.locator('#consForm [data-set="c.plinth.type"][data-v=metal]').count() == 0, 'künc şkafda metal karkas seçimi görünür')
    br.close()
for e in errs: bad.append('JS xətası: ' + e); print('■ JS xətası:', e)
if bad: raise SystemExit(1)
print('metal eskiz (brauzer): problem yoxdur')
