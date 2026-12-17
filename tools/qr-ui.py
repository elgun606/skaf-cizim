# QR etiketlər: kəsimdən hər detala etiket, link oxudulanda şkaf açılır, modul / detal rənglənir; əl ilə QR; PDF ölçüləri
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ QR etiketlər:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}, accept_downloads=True); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    ok(pg.evaluate("typeof window.qrcode") == 'function', 'QR kitabxanası yüklənmədi')
    for kind in ['tvWall', 'vanFloat', 'bedClassic']:
        pg.evaluate("openTpl()"); pg.wait_for_timeout(400); pg.click('.tpl[data-kind="%s"]' % kind); pg.wait_for_timeout(800)
    # adi şkaf da olsun (bölmələr)
    n = pg.evaluate("__skaf.P().cabinets.length"); ok(n >= 3, 'şkaflar əlavə olunmadı')
    its = pg.evaluate("__skaf.qr.cutLabels().map(i=>({no:i.no,name:i.name,mod:i.mod,cab:i.cab,url:i.url}))")
    total = pg.evaluate("(()=>{const p=__skaf.P(),cut=Engine.cutList(p,__skaf.S());return cut.groups.reduce((a,g)=>a+g.rows.reduce((b,r)=>b+r.qty,0),0)})()")
    ok(len(its) == total, 'etiket sayı detal sayına bərabər deyil: %d / %d' % (len(its), total))
    ok(all(i['mod'] and i['cab'] for i in its), 'modulu / şkafı olmayan etiket var: ' + str([i['name'] for i in its if not (i['mod'] and i['cab'])][:5]))
    ok(max(len(i['url']) for i in its) < 600, 'QR linki çox uzundur')
    # hər 5-ci etiketi «oxut»: şkaf açılır, detal narıncı, modul mavi
    miss = []; asm_hit = [0, 0]
    for i in its[::5]:
        o = pg.evaluate("u=>__skaf.qr.parse(u)", i['url'])
        pg.evaluate("o=>__skaf.qr.show(o)", o); pg.wait_for_timeout(700)
        av = pg.locator('#asmView')
        if av.count() == 0: miss.append(i['name'] + ' (yığım səhifəsi açılmadı)'); continue
        if 'səhifə' in av.inner_text(): asm_hit[0] += 1
        asm_hit[1] += 1
        if asm_hit[0] == 1 and not os.path.exists(os.environ.get('SHOT_DIR', '/tmp') + '/asmv.png'): pg.screenshot(path=os.environ.get('SHOT_DIR', '/tmp') + '/asmv.png')
        pg.click('#asmView [data-act=av3d]'); pg.wait_for_timeout(250)
        q = pg.evaluate("(()=>{const u=__skaf.ui();return u.qr?{part:u.qr.part,mod:u.qr.mod.size,cab:__skaf.C().name}:null})()")
        if not q or q['mod'] < 1: miss.append(i['name']); continue
        card = pg.locator('#qrCard').inner_text()
        if str(i['no']) not in card: miss.append(i['name'] + ' (kart)')
        fills = pg.evaluate("[...document.querySelectorAll('#front [fill],#front [stroke]')].map(e=>(e.getAttribute('fill')||'')+'|'+(e.getAttribute('stroke')||'')).join(' ').toLowerCase()")
        if '#ff5a1f' not in fills and not q['part'].startswith('back:'): miss.append(i['name'] + ' (eskizdə narıncı yoxdur)')   # arxa DVP öndən görünüşdə çəkilmir (3D-də görünür)
    ok(not miss, 'oxudanda tapılmadı: ' + ', '.join(miss[:6]))
    ok(asm_hit[0] >= asm_hit[1] * 0.7, 'yığım təlimatında detal az tapılır: %d / %d' % tuple(asm_hit)); print('yığım səhifəsində tapıldı: %d / %d' % tuple(asm_hit))
    pg.click('[data-act=qrClose]'); pg.wait_for_timeout(200)
    ok(pg.locator('#qrCard').count() == 0 and pg.evaluate("__skaf.ui().qr") is None, 'kart bağlanmadı')
    # layihə cihazda yoxdursa — yalnız məlumat
    pg.evaluate("__skaf.qr.show({p:'yoxdur',c:'x',k:'y',n:7,t:'Penal rəfi',s:'480×380×18'})"); pg.wait_for_timeout(200)
    ok('bu cihazda yoxdur' in pg.locator('#qrCard').inner_text(), 'başqa cihazın layihəsi üçün izah yoxdur')
    # PDF: termo və A4
    for sz in ['58x40', '50x30', 'a4']:
        b = pg.evaluate("(async s=>{const it=__skaf.qr.cutLabels().slice(0,30);const b=await __skaf.qr.pdf(it,s);return [b.size, (await b.slice(0,400).text())]})('%s')" % sz)
        ok(b[0] > 3000, sz + ': PDF boşdur')
        if sz == '58x40': ok('164.4' in b[1], '58×40 səhifə ölçüsü səhvdir')
    # Kəsim bölməsində düymələr, əl ilə QR dialoqu
    pg.click('[data-tab="kesim"]'); pg.wait_for_timeout(500)
    for a in ['qrLabels', 'qrMake', 'qrScan']: ok(pg.locator('[data-act=%s]' % a).count() > 0, 'düymə yoxdur: ' + a)
    pg.locator('[data-act=qrMake]').first.click(); pg.wait_for_timeout(300)
    pg.fill('#dlgIn [name=t]', 'Qalıq ağ LDSP'); pg.fill('#dlgIn [name=L]', '820'); pg.fill('#dlgIn [name=W]', '300'); pg.fill('#dlgIn [name=q]', '2')
    pg.locator('#dlgIn [data-act=lblSize][data-v="50x30"]').click()
    with pg.expect_download(timeout=8000) as dl:
        pg.locator('#dlgIn .btn.pri').click()
    ok(dl.value.suggested_filename.endswith('.pdf'), 'əl ilə QR PDF-i yüklənmədi')
    ok(pg.evaluate("localStorage.getItem('skaf.lbl')") == '50x30', 'etiket ölçüsü yadda qalmadı')
    ok(json.loads(pg.evaluate("localStorage.getItem('skaf.qrman')"))[0]['t'] == 'Qalıq ağ LDSP', 'son yaradılanlar saxlanmadı')
    # hash ilə açılış (telefon kamerası linki açanda)
    u = its[1]['url']; h = u[u.index('#'):]
    pg.evaluate("h=>{location.hash=h}", h); pg.wait_for_timeout(900)
    ok(pg.locator('#asmView').count() == 1, 'link (#d=) ilə açılanda yığım səhifəsi açılmadı')
    pg.click('#asmView [data-act=avNext]'); pg.wait_for_timeout(200); pg.click('#asmView [data-act=avClose]'); pg.wait_for_timeout(200)
    ok(pg.locator('#asmView').count() == 0 and pg.locator('#qrCard').count() == 0, 'yığım səhifəsi bağlanmadı')
    ok('#d=' not in pg.evaluate("location.hash"), 'link ünvan sətrində qaldı')
    pg.screenshot(path=os.environ.get('SHOT_DIR', '/tmp') + '/qr.png')
    ok(not errs, 'JS səhvi: ' + '; '.join(errs[:3]))
    br.close()
print('QR etiketlər (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
