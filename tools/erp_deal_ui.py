# Yerində razılaşma — brauzerdə: ERP sifarişinə bağlı layihə, qiymət/endirim/avans, müqavilə, barmaqla imza, izləmə linki
import os, sys, json, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from erp_env import Env
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ razılaşma (brauzer):', m)
env = Env()
def rows(q): return [l.split('\t') for l in env.sql('USE axt; ' + q).strip().split('\n')[1:] if l]
try:
    A = int(rows("SELECT id FROM sifarisler WHERE sifaris_id='1234'")[0][0])
    env.php("tk_ensure($conn); echo 1;")
    env.sql("USE axt; INSERT INTO sifaris_tapshiriq (sifaris_id, kateqoriya_id, sablon_id, ad, nov, usta_ids, rollar, sira, son, stansiya_id, status) VALUES (%d,1,0,'Laminant hesabat','laminant_hesabat','','',1,0,0,'gozleyir')" % A)
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
        ctx = br.new_context(viewport={'width': 900, 'height': 1200}, has_touch=True)
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        opened = []; ctx.route('https://wa.me/**', lambda r: (opened.append(r.request.url), r.fulfill(status=200, body='ok')))
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.add_init_script("localStorage.setItem('skaf.erp', JSON.stringify({url: %s, key: %s}))" % (json.dumps(env.base), json.dumps(env.KEY)))
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("location.hash='erp=%d'" % A); pg.wait_for_timeout(3000)
        ok(pg.evaluate("__skaf.P().erp && __skaf.P().erp.id") == A, 'layihə ERP sifarişinə bağlanmadı')
        if not pg.evaluate("__skaf.P().cabinets.length"):
            pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
            pg.evaluate("(()=>{const p=__skaf.P();p.cabinets.push(Engine.newCabinet('kupe', Engine.normSettings(JSON.parse(localStorage.getItem('skaf.settings')||'{}'))));__skaf.renderAll()})()"); pg.wait_for_timeout(500)
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
        pg.evaluate("openSheet('#shCust'); renderCust()"); pg.wait_for_timeout(300); pg.click('#custTabs [data-v=shop]'); pg.click('#custForm [data-act=dealOpen]'); pg.wait_for_timeout(1500)
        ok(pg.locator('#shDeal:not([hidden]) [data-act=dealPrep]').count() == 1, 'razılaşma ekranı açılmadı: ' + pg.inner_text('#dealBody')[:200])
        pg.fill('[data-deal=discount]', '100'); pg.fill('[data-deal=paid]', '300'); pg.fill('[data-deal=due]', '2027-02-01')
        pg.click('[data-act=dealMethod][data-v=Kart]'); pg.wait_for_timeout(200)
        fin = pg.evaluate("dealCost().final")
        ok(fin > 0 and ('%s' % int(fin)) in pg.inner_text('[data-out=dealFinal]').replace(' ', '').replace(' ', ''), 'yekun göstərilmədi')
        pg.click('[data-act=dealPrep]'); pg.wait_for_timeout(3000)
        ok(pg.locator('.dtext').count() == 1 and 'MÜQAVİLƏ' in pg.inner_text('.dtext'), 'müqavilə göstərilmədi: ' + pg.inner_text('#dealBody')[:300])
        ok('Kupe' in pg.inner_text('.dtext') or 'Eskiz' in pg.inner_text('.dtext'), 'müqavilədə eskiz yoxdur')
        q = rows("SELECT qiymet FROM sifarisler WHERE id=%d" % A)[0][0]; pays = rows("SELECT mebleg, method FROM satis_odenisleri WHERE satis_id=%d AND deleted_at IS NULL" % A)
        ok(abs(float(q) - fin) < 0.01 and pays == [['300.00', 'Kart']], 'ERP-yə qiymət/avans yazılmadı: %s %s' % (q, pays))
        pg.click('[data-act=dealStep][data-v=sign]'); pg.wait_for_timeout(300)
        pg.fill('#dealName', 'Leyla Həsənova')
        # imzasız və «tanış oldum»suz olmur
        pg.click('[data-act=dealSign]'); pg.wait_for_timeout(300)
        ok('İmza çəkilməyib' in pg.inner_text('#toast'), 'imzasız qəbul olundu')
        b = pg.locator('#dealCv').bounding_box()
        def ev(k, x, y): pg.evaluate("([k,x,y])=>document.getElementById('dealCv').dispatchEvent(new PointerEvent(k,{pointerType:'touch',pointerId:5,clientX:x,clientY:y,bubbles:true,cancelable:true}))", [k, x, y])
        ev('pointerdown', b['x'] + 30, b['y'] + 120)
        for i in range(1, 40): ev('pointermove', b['x'] + 30 + i * 12, b['y'] + 120 + (30 if i % 4 < 2 else -30))
        ev('pointerup', b['x'] + 500, b['y'] + 100)
        pg.click('[data-act=dealSign]'); pg.wait_for_timeout(300)
        ok('tanış oldum' in pg.inner_text('#toast'), '«tanış oldum» yoxlanmadı')
        pg.check('#dealAgree'); pg.click('[data-act=dealSign]'); pg.wait_for_timeout(3000)
        ok(pg.locator('.ddone').count() == 1 and 'imzalandı' in pg.inner_text('.ddone'), 'imza alınmadı: ' + pg.inner_text('#dealBody')[:300])
        m = rows("SELECT status, imza_ad, LENGTH(imza_sekil) FROM sifaris_muqavile WHERE sifaris_id=%d" % A)[0]
        ok(m[0] == 'imzalandi' and m[1] == 'Leyla Həsənova' and int(m[2]) > 1000, 'ERP-də imza: %s' % m)
        ok(rows("SELECT status FROM sifaris_tapshiriq WHERE sifaris_id=%d" % A)[0][0] == 'aktiv', 'istehsal açılmadı')
        ok(pg.evaluate("__skaf.P().status") == 'agreed', 'layihənin statusu «razılaşdı» olmadı')
        pg.click('[data-act=dealWa]'); pg.wait_for_timeout(800)
        ok(opened and 'wa.me/994' in opened[-1] and 'izle.php?i=%d' % A in urllib.request.unquote(opened[-1]), 'WhatsApp linki açılmadı: %s' % opened)
        # yenidən açanda imzalanmış vəziyyət
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(200); pg.evaluate("openSheet('#shCust'); renderCust()"); pg.wait_for_timeout(300); pg.click('#custTabs [data-v=shop]'); pg.click('#custForm [data-act=dealOpen]'); pg.wait_for_timeout(1500)
        ok(pg.locator('.ddone').count() == 1, 'yenidən açanda imzalanmış görünmür')
        pg.click('[data-act=dealStep][data-v=price]') if pg.locator('[data-act=dealStep][data-v=price]').count() else None
        br.close()
finally:
    env.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('razılaşma (brauzer): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
sys.exit(1 if bad else 0)
