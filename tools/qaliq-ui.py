# Qalıq anbarı: kəsim xəritəsində qalıqlar yaşıl, anbara yazılır (Q-nömrə + QR etiket), anbar siyahısı, istifadə / qaytar, əl ilə qalıq, QR oxudanda qalıq kartı
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def jc(loc): loc.first.evaluate('e=>e.click()')
def ok(c, m):
    if not c: bad.append(m); print('■ Qalıq anbarı:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}, accept_downloads=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400); pg.click('.tpl[data-kind="tvWall"]'); pg.wait_for_timeout(800)
    pg.click('[data-tab="xerite"]'); pg.wait_for_timeout(1200)
    g = pg.locator('#xeriteWrap .xqg').count(); ok(g > 0, 'xəritədə yaşıl qalıq yoxdur')
    pg.locator('[data-act=qReg]').first.click(); pg.wait_for_timeout(400)
    st = pg.evaluate("__skaf.qr.stock().items.map(i=>({id:i.id,L:i.L,W:i.W,used:!!i.used}))")
    ok(len(st) == g, 'anbara yazılan qalıq sayı xəritədəkindən fərqlidir: %d / %d' % (len(st), g))
    ok(st and st[0]['id'] == 'Q-0001', 'nömrə Q-0001-dən başlamır')
    ok(all(min(i['L'], i['W']) >= 100 and max(i['L'], i['W']) >= 300 for i in st), 'kiçik qalıq anbara düşüb')
    with pg.expect_download(timeout=8000) as dl:
        pg.locator('#dlgIn .btn.pri').click()
    ok(dl.value.suggested_filename.endswith('.pdf'), 'qalıq etiketləri yüklənmədi')
    pg.wait_for_timeout(600)
    ok('Q-0001' in pg.locator('#xeriteWrap').inner_text(), 'xəritədə Q-nömrə görünmür')
    # təkrar yazanda nömrələr ikiqat olmur
    pg.locator('[data-act=qReg]').first.click(); pg.wait_for_timeout(300); pg.locator('#dlgIn .btn.pri').click(); pg.wait_for_timeout(400)
    if pg.locator('#dlg').is_visible(): pg.locator('#dlgIn .btn').first.click(); pg.wait_for_timeout(200)
    ok(len(pg.evaluate("__skaf.qr.stock().items.filter(i=>!i.used)")) == g, 'yenidən yazanda qalıqlar ikiqat oldu')
    # anbar pəncərəsi
    pg.locator('[data-act=qOpen]').first.click(); pg.wait_for_timeout(400)
    ok(pg.locator('#qList .qchip').count() >= 1, 'anbarda material üzrə say yoxdur')
    first = pg.evaluate("__skaf.qr.stock().items.filter(i=>!i.used)[0].id")
    jc(pg.locator('#qList .qtab [data-act=qUse][data-v="%s"]' % first)); pg.wait_for_timeout(300)
    ok(pg.evaluate("!!__skaf.qr.stock().items.find(i=>i.id==='%s').used" % first), 'istifadə olundu işləmədi')
    pg.fill('#qFlt', first); pg.wait_for_timeout(200)
    ok(pg.locator('#qList .qtab .qrow').count() == 0, 'istifadə olunan qalıq siyahıda qaldı')
    jc(pg.locator('#dlgIn [data-act=qUsedT]')); pg.wait_for_timeout(200)
    ok(pg.locator('#qList .qtab .qrow').count() == 1, 'axtarış / istifadə olunanlar işləmir')
    pg.fill('#qFlt', ''); pg.wait_for_timeout(100)
    # əl ilə qalıq
    jc(pg.locator('#dlgIn summary', has_text='Əl ilə')); pg.fill('#qL', '900'); pg.fill('#qW', '350'); pg.fill('#qSrc', 'köhnə sifariş')
    n0 = pg.evaluate("__skaf.qr.stock().items.length")
    with pg.expect_download(timeout=8000) as dl2:
        jc(pg.locator('#dlgIn [data-act=qAdd]'))
    ok(pg.evaluate("__skaf.qr.stock().items.length") == n0 + 1, 'əl ilə qalıq əlavə olunmadı')
    jc(pg.locator('#dlgIn .btn.pri', has_text='Bağla')); pg.wait_for_timeout(200)
    # QR oxudanda: qalıq kartı, anbara qaytar
    pg.evaluate("__skaf.qr.show({q:'%s'})" % first); pg.wait_for_timeout(300)
    ok('İstifadə olunub' in pg.locator('#qrCard').inner_text(), 'kartda qalığın vəziyyəti yoxdur')
    pg.locator('#qrCard [data-act=qBack]').click(); pg.wait_for_timeout(300)
    ok(not pg.evaluate("__skaf.qr.stock().items.find(i=>i.id==='%s').used" % first) and 'Anbardadır' in pg.locator('#qrCard').inner_text(), 'QR kartından anbara qaytarmaq işləmədi')
    # uyğun qalıqlar: yeni kiçik şkafın detalları anbardakı qalıqlardan kəsilə bilər
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400); pg.click('.tpl[data-kind="vanFloat"]'); pg.wait_for_timeout(800)
    pg.evaluate("(()=>{__skaf.qr.stock().first=false})()")   # «əvvəl qalıqlardan kəs» bağlı olanda — təklif siyahısı
    m = pg.evaluate("__skaf.qr.matches().map(x=>[x.q.id,x.L,x.W,x.q.L,x.q.W])")
    ok(all(max(a[1], a[2]) <= a[3] and min(a[1], a[2]) <= a[4] for a in m), 'uyğun qalıq detaldan kiçikdir')
    ok(len(set(a[0] for a in m)) == len(m), 'bir qalıq iki detala verilib')
    ok(len(m) > 0, 'başqa sifarişin qalıqları yeni sifarişə təklif olunmadı')
    pg.evaluate("__skaf.renderAll()"); pg.click('[data-tab="olcu"]'); pg.wait_for_timeout(200)
    own = pg.evaluate("(()=>{const p=__skaf.P();return __skaf.qr.matches().filter(x=>x.q.pid===p.id).length})()")
    ok(own == 0, 'sifarişə öz qalığı təklif olunur')
    pg.evaluate("(()=>{delete __skaf.qr.stock().first})()")
    pg.screenshot(path=os.environ.get('SHOT_DIR', '/tmp') + '/qaliq.png')
    ok(not errs, 'JS səhvi: ' + '; '.join(errs[:3]))
    br.close()
print('Qalıq anbarı (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
