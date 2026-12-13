# Yığım təlimatı səhifə-səhifə: tətbiq → ERP (?a=page), ERP-də yığım ekranında vərəqləmə (siçan, toxunuş, klaviatura/pult)
import os, sys, json, glob, uuid, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from erp_env import Env, ERP
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ ERP yığım səhifələri:', m)
env = Env()
def rows(q): return [l.split('\t') for l in env.sql('USE axt; ' + q).strip().split('\n')[1:] if l]
JPEG = bytes([0xFF, 0xD8, 0xFF, 0xE0]) + b'\0' * 200
def page(oid, dest, no, cem, data=JPEG):
    bd = uuid.uuid4().hex; body = b''
    for k, v in (('id', oid), ('dest', dest), ('no', no), ('cem', cem)):
        body += ('--%s\r\nContent-Disposition: form-data; name="%s"\r\n\r\n%s\r\n' % (bd, k, v)).encode()
    body += ('--%s\r\nContent-Disposition: form-data; name="file"; filename="p.jpg"\r\nContent-Type: image/jpeg\r\n\r\n' % bd).encode() + data + ('\r\n--%s--\r\n' % bd).encode()
    rq = urllib.request.Request(env.B + '?a=page', data=body, headers={'X-Skaf-Key': env.KEY, 'Content-Type': 'multipart/form-data; boundary=' + bd})
    try:
        with urllib.request.urlopen(rq, timeout=20) as r: return json.loads(r.read())
    except urllib.error.HTTPError as e: return json.loads(e.read())
def pages(oid): return env.php("echo json_encode(array_map(fn($p)=>[(int)$p['no'],(int)$p['cem']], sk_pages($conn, %d)));" % oid).strip()
def files(dest): return len(glob.glob(os.path.join(ERP, 'uploads', 'skaf', '*_p_%s_*.jpg' % dest)))
try:
    A = int(rows("SELECT id FROM sifarisler WHERE sifaris_id='1234'")[0][0]); B = int(rows("SELECT id FROM sifarisler WHERE sifaris_id='5678'")[0][0])
    env.php("require_once 'inc/skaf_lib.php'; sk_ensure($conn); echo 1;")
    # --- API: yarımçıq dəst görünmür, tam dəst görünür, yenisi köhnəni əvəz edir
    d1 = 'aaaa1111bbbb2222'
    ok(page(A, d1, 1, 3)['ok'] and page(A, d1, 2, 3)['ok'], 'səhifə qəbul olunmadı')
    ok(pages(A) == '[]', 'yarımçıq dəst göstərilir: ' + pages(A))
    r = page(A, d1, 3, 3); ok(r['ok'] and r.get('full') is True, 'son səhifədən sonra dəst tam deyil: %s' % r)
    ok(pages(A) == '[[1,3],[2,3],[3,3]]', 'tam dəst: ' + pages(A))
    ok(page(A, d1, 2, 3)['ok'] and pages(A) == '[[1,3],[2,3],[3,3]]', 'eyni səhifəni təkrar göndərmək dəsti pozdu: ' + pages(A))
    for args, why in (((A, d1, 1, 3, b'%PDF-1.4 xx'), 'JPEG olmayan'), ((A, d1, 4, 3), 'no > cəmi'), ((A, d1, 0, 3), 'no = 0'), ((A, 'x!', 1, 1), 'səhv dest'), ((A, d1, 1, 5), 'fərqli cəmi'), ((A, 'cccc', 1, 400), 'həddən çox səhifə'), ((999999, d1, 1, 1), 'olmayan sifariş')):
        r = page(*args); ok(not r.get('ok'), why + ' qəbul olundu: %s' % r)
    d2 = 'dddd3333eeee4444'
    page(A, d2, 1, 2); ok(pages(A) == '[[1,3],[2,3],[3,3]]' and files(d1) == 3, 'yarımçıq yeni dəst köhnəni sildi: ' + pages(A))
    page(A, d2, 2, 2); ok(pages(A) == '[[1,2],[2,2]]', 'yeni tam dəst köhnəni əvəz etmədi: ' + pages(A))
    ok(files(d1) == 0 and files(d2) == 2, 'köhnə dəstin faylları silinmədi: %d %d' % (files(d1), files(d2)))
    page(B, 'ffff5555aaaa6666', 1, 1); ok(pages(A) == '[[1,2],[2,2]]' and pages(B) == '[[1,1]]', 'başqa sifarişin dəsti qarışdı')
    pidB = int(rows("SELECT id FROM skaf_sehifeler WHERE sifaris_id=%d" % B)[0][0])
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
        # --- tətbiq: «Yığım ustasına göndər» — bütün səhifələr ERP-yə
        ctx = br.new_context(viewport={'width': 1300, 'height': 1000})
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); msgs = []; pg.on('dialog', lambda d: (msgs.append(d.message), d.accept()))
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.add_init_script("localStorage.setItem('skaf.erp', JSON.stringify({url: %s, key: %s}))" % (json.dumps(env.base), json.dumps(env.KEY)))
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("location.hash='erp=%d'" % A); pg.wait_for_timeout(3000)
        ok(pg.evaluate("__skaf.P().erp && __skaf.P().erp.id") == A, 'layihə ERP sifarişinə bağlanmadı')
        pg.evaluate("closeSheets()")
        pg.evaluate("(()=>{const p=__skaf.P();p.cabinets.push(Engine.newCabinet('hinged',__skaf.S()));p.cabinets.push(Engine.newCabinet('drawers',__skaf.S()));__skaf.renderAll();setTab('kesim')})()"); pg.wait_for_timeout(800)
        N = pg.evaluate("(async()=>(await __skaf.asmPages()).length)()")
        ok(N >= 2, 'yığım təlimatında səhifə azdır: %s' % N)
        ok(pg.locator('#kesimWrap [data-act=erpAsm], [data-act=erpAsm]').count() >= 1, '«Yığım ustasına göndər» düyməsi yoxdur')
        pg.locator('[data-act=erpAsm]').first.click()
        for _ in range(60):
            pg.wait_for_timeout(500)
            if json.loads(pages(A) or '[]') and len(json.loads(pages(A))) == N: break
        ok(len(json.loads(pages(A))) == N, 'ERP-yə %s səhifədən %s getdi; %s' % (N, pages(A), msgs))
        ok(not msgs, 'göndərmədə xəta: %s' % msgs)
        ok(rows("SELECT COUNT(*) FROM skaf_fayllar WHERE sifaris_id=%d AND novu='asm'" % A)[0][0] != '0', 'yığım PDF-i də getməli idi')
        ok(files(d2) == 0, 'yeni göndəriş köhnə dəsti silmədi')
        # «ERP-yə göndər» də səhifələri göndərir (yeni dəst)
        before = rows("SELECT MIN(id) FROM skaf_sehifeler WHERE sifaris_id=%d" % A)[0][0]
        pg.evaluate("__skaf.erpSend()")
        for _ in range(80):
            pg.wait_for_timeout(500)
            if rows("SELECT MIN(id) FROM skaf_sehifeler WHERE sifaris_id=%d" % A)[0][0] != before and len(json.loads(pages(A))) == N: break
        ok(rows("SELECT MIN(id) FROM skaf_sehifeler WHERE sifaris_id=%d" % A)[0][0] != before and len(json.loads(pages(A))) == N, '«ERP-yə göndər» səhifələri yeniləmədi')
        ok(not msgs, '«ERP-yə göndər» xətası: %s' % msgs)
        ctx.close()
        # --- ERP yığım ekranı: səhifə-səhifə baxış
        env.php("tk_ensure($conn); echo 1;")
        env.sql("USE axt; INSERT INTO sifaris_tapshiriq (sifaris_id, kateqoriya_id, sablon_id, ad, nov, usta_ids, rollar, sira, son, stansiya_id, status) VALUES (%d,1,0,'Laminant yığım','laminant_yigim','','',5,0,0,'aktiv')" % A)
        T = int(rows("SELECT id FROM sifaris_tapshiriq WHERE sifaris_id=%d AND nov='laminant_yigim'" % A)[0][0])
        for vw, vh, touch in ((1400, 900, False), (420, 860, True)):
            tag = '[%dpx] ' % vw
            c2 = br.new_context(viewport={'width': vw, 'height': vh}, has_touch=touch)
            c2.add_cookies([{'name': 'PHPSESSID', 'value': env.login(), 'url': env.base}])
            y = c2.new_page(); y.on('pageerror', lambda e: errs.append('yigim: ' + str(e)))
            y.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
            y.goto(env.base + '/yigim.php?t=%d' % T); y.wait_for_timeout(800)
            ok(y.locator('#asmCard').count() == 1 and ('%d səhifə' % N) in y.inner_text('#asmCard'), tag + 'yığım ekranında təlimat kartı yoxdur: ' + y.inner_text('body')[:300])
            ok(y.evaluate("document.getElementById('asmThumb').naturalWidth") > 100, tag + 'ilk səhifənin şəkli yüklənmədi')
            y.click('#pvOpen'); y.wait_for_timeout(500)
            cur = lambda: y.evaluate("ygPages.cur()")
            ok(y.locator('#pv.on').count() == 1 and cur() == 0, tag + 'görüntüləyici açılmadı')
            ok(y.evaluate("document.getElementById('pvImg').complete && document.getElementById('pvImg').naturalWidth") > 100, tag + 'səhifə şəkli göstərilmədi')
            # pult / klaviatura
            y.keyboard.press('PageDown'); y.wait_for_timeout(150); ok(cur() == 1, tag + 'PageDown (pult «irəli») işləmədi')
            y.keyboard.press('PageUp'); y.wait_for_timeout(150); ok(cur() == 0, tag + 'PageUp (pult «geri») işləmədi')
            y.keyboard.press('ArrowRight'); y.keyboard.press('Space'); y.wait_for_timeout(150); ok(cur() == min(2, N - 1), tag + 'ox/boşluq işləmədi: %s' % cur())
            y.keyboard.press('ArrowLeft'); y.wait_for_timeout(150); ok(cur() == min(2, N - 1) - 1, tag + 'sola ox işləmədi')
            y.keyboard.press('End'); y.wait_for_timeout(150); ok(cur() == N - 1 and y.is_disabled('#pvNext') and 'son' in y.inner_text('#pvHint'), tag + 'End / son səhifə')
            y.keyboard.press('PageDown'); y.wait_for_timeout(150); ok(cur() == N - 1, tag + 'son səhifədən o yana keçdi')
            y.keyboard.press('Home'); y.wait_for_timeout(150); ok(cur() == 0 and y.is_disabled('#pvPrev'), tag + 'Home')
            # düymələr
            y.click('#pvNext'); y.wait_for_timeout(150); ok(cur() == 1, tag + '«Növbəti» düyməsi')
            y.click('#pvPrev'); y.wait_for_timeout(150); ok(cur() == 0, tag + '«Əvvəlki» düyməsi')
            # ekrana toxunuş / klik: sağ tərəf irəli, sol tərəf geri
            bx = y.locator('#pvSt').bounding_box()
            y.mouse.click(bx['x'] + bx['width'] * 0.85, bx['y'] + bx['height'] / 2); y.wait_for_timeout(500); ok(cur() == 1, tag + 'sağa klik irəli aparmadı')
            y.mouse.click(bx['x'] + bx['width'] * 0.1, bx['y'] + bx['height'] / 2); y.wait_for_timeout(500); ok(cur() == 0, tag + 'sola klik geri aparmadı')
            # sürüşdürmə (barmaqla sola çək — irəli)
            y.evaluate("([x,y,w])=>{const s=document.getElementById('pvSt');const f=(k,X)=>s.dispatchEvent(new PointerEvent(k,{pointerId:7,pointerType:'touch',clientX:X,clientY:y,bubbles:true,isPrimary:true}));f('pointerdown',x);for(let i=1;i<=6;i++)f('pointermove',x-w*i/6);f('pointerup',x-w)}", [bx['x'] + bx['width'] * 0.7, bx['y'] + bx['height'] / 2, 160]); y.wait_for_timeout(500)
            ok(cur() == 1, tag + 'sürüşdürmə irəli aparmadı')
            # siçan çarxı
            y.mouse.move(bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 2); y.mouse.wheel(0, 120); y.wait_for_timeout(450); ok(cur() == 2 or N == 2, tag + 'çarx irəli aparmadı: %s' % cur())
            y.keyboard.press('Home'); y.wait_for_timeout(150)
            # iki klik — böyüt; böyüdülmüşkən klik səhifəni dəyişmir; Esc — kiçilt, yenə Esc — bağla
            y.mouse.dblclick(bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 3); y.wait_for_timeout(500)
            ok(y.evaluate("ygPages.zoomed()") and cur() == 0, tag + 'iki kliklə böyümədi (və ya səhifə dəyişdi)')
            ok(y.evaluate("document.getElementById('pvImg').getBoundingClientRect().width") > bx['width'] * 0.9 or y.evaluate("document.getElementById('pvImg').getBoundingClientRect().height") > bx['height'] * 1.5, tag + 'şəkil böyümədi')
            y.mouse.click(bx['x'] + bx['width'] * 0.85, bx['y'] + bx['height'] / 2); y.wait_for_timeout(500); ok(cur() == 0, tag + 'böyüdülmüşkən klik səhifəni dəyişdi')
            y.keyboard.press('Escape'); y.wait_for_timeout(150); ok(not y.evaluate("ygPages.zoomed()") and y.locator('#pv.on').count() == 1, tag + 'Esc kiçiltmədi')
            y.keyboard.press('ArrowRight'); y.wait_for_timeout(150)
            y.keyboard.press('Escape'); y.wait_for_timeout(150); ok(y.locator('#pv.on').count() == 0, tag + 'Esc bağlamadı')
            # yaddaş: yenidən açanda qaldığı səhifə
            y.reload(); y.wait_for_timeout(800); y.click('#pvOpen'); y.wait_for_timeout(300); ok(cur() == 1, tag + 'qaldığı səhifə yadda qalmadı: %s' % cur())
            # başqa sifarişin səhifəsi bu tapşırıqla verilmir
            st = y.evaluate("fetch('yigim.php?t=%d&img=%d').then(r=>r.status)" % (T, pidB)); ok(st == 404, tag + 'başqa sifarişin səhifəsi verildi: %s' % st)
            c2.close()
        # giriş etməmiş — şəkil verilmir
        c3 = br.new_context(); z = c3.new_page()
        pidA = int(rows("SELECT MIN(id) FROM skaf_sehifeler WHERE sifaris_id=%d" % A)[0][0])
        resp = z.goto(env.base + '/yigim.php?t=%d&img=%d' % (T, pidA))
        ok(not (resp and resp.headers.get('content-type', '').startswith('image/')), 'giriş etməmiş istifadəçiyə səhifə verildi')
        c3.close(); br.close()
finally:
    for f in glob.glob(os.path.join(ERP, 'uploads', 'skaf', '*_p_*.jpg')) + glob.glob(os.path.join(ERP, 'uploads', 'skaf', '*_asm_*.pdf')) + glob.glob(os.path.join(ERP, 'uploads', 'skaf', '*_shop_*.pdf')) + glob.glob(os.path.join(ERP, 'uploads', 'skaf', '*_offer_*.pdf')):
        try: os.remove(f)
        except OSError: pass
    env.close()
for e in errs: bad.append('JS xətası: ' + e); print('■ JS xətası:', e)
if bad: raise SystemExit(1)
print('ERP yığım səhifələri: problem yoxdur')
