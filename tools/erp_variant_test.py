# Eskiz variantları: usta ERP-də «Variant 1», «Variant 2» saxlayır, sonra açır; müştəri linklə yalnız baxır (qiymətsiz, dəyişmədən)
import os, sys, json, base64, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from erp_env import Env
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ eskiz variantları:', m)
env = Env()
def rows(q): return [l.split('\t') for l in env.sql('USE axt; ' + q).strip().split('\n')[1:] if l]
def api(q, body=None):
    req = urllib.request.Request(env.B + q, data=json.dumps(body).encode() if body is not None else None, headers={'X-Skaf-Key': env.KEY, 'Content-Type': 'application/json'})
    try: return json.loads(urllib.request.urlopen(req, timeout=20).read())
    except urllib.error.HTTPError as e: return json.loads(e.read() or b'{}')
def pub(q):
    try: r = urllib.request.urlopen(env.base + '/cizim_bax.php' + q, timeout=20); return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')
try:
    A = int(rows("SELECT id FROM sifarisler WHERE sifaris_id='1234'")[0][0]); D = int(rows("SELECT id FROM sifarisler WHERE sifaris_id='7777'")[0][0])
    trk = env.php("echo o_track_token(%d, '1234');" % A).strip(); tok = env.php("echo sk_view_token(%d, '1234');" % A).strip()
    ok(len(tok) == 16 and tok != trk, 'eskiz açarı izləmə açarı ilə eynidir')
    # --- API: iki variant, siyahı, açmaq
    proj = {'id': 'p1', 'name': 'Test', 'cabinets': [{'kind': 'kupe', 'W': 2400, 'H': 2600, 'D': 600}], 'price': {'paid': 300, 'discount': 50}, 'summary': {'x': 1},
            'customer': {'name': 'Leyla Həsənova', 'phone': '+994501234567', 'address': 'Bakı'}, 'erp': {'id': A}}
    sett = {'materials': [{'id': 'ldsp-white', 'name': 'Ağ', 'price': 55, 'm2': 9}], 'hw': {'hinge': 3}, 'laborPct': 30, 'edge': {'prices': {'20': 1}, 'pThin': 0.5}, 'shop': {'name': 'Sex', 'phone': '050'}}
    r1 = api('?a=variant', {'id': A, 'project': proj, 'settings': sett, 'ad': ''})
    ok(r1.get('ok') and r1.get('no') == 1, 'birinci variant saxlanmadı: %s' % r1)
    proj2 = dict(proj, cabinets=proj['cabinets'] + [{'kind': 'base', 'W': 600, 'H': 720, 'D': 560}])
    r2 = api('?a=variant', {'id': A, 'project': proj2, 'settings': sett, 'ad': 'Açıq rəngli'})
    ok(r2.get('ok') and r2.get('no') == 2 and [v['ad'] for v in r2.get('variants', [])] == ['Variant 1', 'Açıq rəngli'], 'ikinci variant / adlar: %s' % r2.get('variants'))
    ok('/?bax=%d&k=%s&v=2#e=' % (A, tok) in (r2.get('link') or ''), 'baxış linki səhvdir: %s' % r2.get('link'))
    lv = api('?a=variants&id=%d' % A); ok(lv.get('ok') and len(lv.get('variants', [])) == 2 and lv.get('token') == tok, 'siyahı: %s' % lv)
    g1 = api('?a=variant&id=%d&no=1' % A); ok(g1.get('ok') and len(g1['project']['cabinets']) == 1 and g1['project']['price']['paid'] == 300, 'usta variantı tam ala bilmir: %s' % str(g1)[:200])
    ok(not api('?a=variant&id=%d&no=9' % A).get('ok'), 'olmayan variant açıldı')
    ok(not api('?a=variant', {'id': D, 'project': proj}).get('ok'), 'silinmiş sifarişə variant yazıldı')
    # --- ictimai baxış: qiymətsiz, yalnız müştərinin adı, düzgün açar olmadan heç nə
    st, L = pub('?i=%d&k=%s' % (A, tok)); ok(st == 200 and [v['no'] for v in L.get('variants', [])] == [1, 2] and 'project' not in L, 'ictimai siyahı: %s %s' % (st, L))
    st, V2 = pub('?i=%d&k=%s&v=2' % (A, tok)); pj = V2.get('project') or {}; ss = V2.get('settings') or {}
    ok(st == 200 and len(pj.get('cabinets', [])) == 2, 'ictimai variant 2 açılmadı: %s' % st)
    ok('price' not in pj and 'summary' not in pj and 'erp' not in pj and pj.get('customer') == {'name': 'Leyla Həsənova'}, 'müştəriyə qiymət / telefon / ERP gedir: %s' % {k: pj.get(k) for k in ('price', 'summary', 'erp', 'customer')})
    ok('hw' not in ss and 'laborPct' not in ss and ss['materials'][0]['price'] == 0 and ss['materials'][0]['m2'] == 0 and 'prices' not in ss.get('edge', {}) and ss.get('shop') == {'name': 'Sex'}, 'müştəriyə ayarlarda qiymət gedir: %s' % ss)
    ok(pub('?i=%d&k=%s' % (A, 'deadbeefdeadbeef'))[0] == 404, 'səhv açarla variantlar görünür')
    ok(pub('?i=%d&k=%s' % (A, trk))[0] == 404, 'izləmə açarı ilə eskiz açıldı')
    ok(pub('?i=%d&k=%s' % (D, env.php("echo sk_view_token(%d, '7777');" % D).strip()))[0] == 404, 'silinmiş sifarişin eskizi görünür')
    ok(pub('?i=%d&k=%s&v=9' % (A, tok))[0] == 404, 'olmayan variant ictimai açıldı')
    req = urllib.request.Request(env.base + '/cizim_bax.php?i=%d&k=%s' % (A, tok), data=b'{}', method='POST')
    try: urllib.request.urlopen(req, timeout=10); ok(False, 'ictimai baxışa POST qəbul olundu')
    except urllib.error.HTTPError as e: ok(e.code == 405, 'POST: %s' % e.code)
    # --- izləmə səhifəsi: variant düymələri
    html = urllib.request.urlopen(env.base + '/izle.php?i=%d&k=%s' % (A, trk), timeout=20).read().decode()
    ok('Leyla' not in urllib.request.urlopen(env.base + '/izle.php?i=%d&k=%s' % (A, tok), timeout=20).read().decode(), 'eskiz açarı ilə izləmə səhifəsi açıldı')
    ok('Mebelinizin eskizi' in html and html.count('?bax=%d&amp;k=%s&amp;v=' % (A, tok)) == 2 and 'Açıq rəngli' in html, 'izləmə səhifəsində eskiz düymələri yoxdur')
    # --- silmək
    api('?a=variant', {'id': A, 'do': 'del', 'no': 1}); ok([v['no'] for v in api('?a=variants&id=%d' % A)['variants']] == [2], 'variant silinmədi')
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        # --- usta: ERP sifarişində «Yeni variant kimi saxla», sonra köhnə variantı açmaq
        ctx = br.new_context(viewport={'width': 900, 'height': 1200})
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        opened = []; ctx.route('https://wa.me/**', lambda r: (opened.append(r.request.url), r.fulfill(status=200, body='ok')))
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.add_init_script("localStorage.setItem('skaf.erp', JSON.stringify({url: %s, key: %s}))" % (json.dumps(env.base), json.dumps(env.KEY)))
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("location.hash='erp=%d'" % A); pg.wait_for_timeout(3000)
        ok(pg.evaluate("__skaf.P().erp && __skaf.P().erp.id") == A, 'layihə ERP sifarişinə bağlanmadı')
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
        pg.evaluate("(()=>{const p=__skaf.P();p.cabinets=[Engine.newCabinet('kupe', __skaf.S())];__skaf.renderAll()})()"); pg.wait_for_timeout(400)
        pg.evaluate("openSheet('#shCust'); renderCust()"); pg.click('#custTabs [data-v=show]'); pg.wait_for_timeout(1500)
        ok(pg.locator('#custForm .erpvars').count() == 1 and 'Açıq rəngli' in pg.inner_text('#custForm .erpvars'), 'ustada variantlar bölməsi yoxdur: ' + (pg.inner_text('#custForm .erpvars')[:200] if pg.locator('#custForm .erpvars').count() else ''))
        pg.click('#custForm [data-act=varSave]'); pg.wait_for_timeout(2500)
        vs = api('?a=variants&id=%d' % A)['variants']
        ok([v['no'] for v in vs] == [2, 3] and vs[-1]['ad'] == 'Variant 3', 'tətbiqdən variant saxlanmadı: %s' % vs)
        g3 = api('?a=variant&id=%d&no=3' % A); ok(g3.get('ok') and g3['project']['cabinets'][0]['kind'] == 'kupe', 'saxlanan variantın eskizi səhvdir')
        ok(pg.locator('#custForm .erpvar').count() == 2, 'siyahı yenilənmədi: %d' % pg.locator('#custForm .erpvar').count())
        pg.click('#custForm [data-act=varOpen][data-v="2"]'); pg.wait_for_timeout(2000)
        ok(pg.evaluate("__skaf.P().cabinets.length") == 2 and pg.evaluate("__skaf.P().erp.id") == A, 'variant 2 açılmadı (2 şkaf, ERP bağlantısı qalmalıdır)')
        pg.evaluate("openSheet('#shCust'); renderCust()"); pg.click('#custTabs [data-v=show]'); pg.wait_for_timeout(800)
        pg.click('#custForm [data-act=varSend][data-v="2"]'); pg.wait_for_timeout(1000)
        ok(opened and 'wa.me/994501234567' in opened[-1] and ('bax%3D' + str(A)) in opened[-1] and 'v%3D2' in opened[-1], 'WhatsApp linki: %s' % (opened[-1:] or ''))
        ctx.close()
        # --- müştəri: linklə açır, variantları dəyişir, redaktə yoxdur, öz yaddaşı toxunulmur
        e = base64.urlsafe_b64encode(env.base.encode()).decode().rstrip('=')
        ctx = br.new_context(viewport={'width': 400, 'height': 800}, has_touch=True)
        pg = ctx.new_page(); pg.on('pageerror', lambda e2: errs.append(str(e2)))
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html?bax=%d&k=%s&v=2#e=%s' % (A, tok, e)); pg.wait_for_timeout(5000)
        ok(pg.evaluate("document.body.classList.contains('viewguest')"), 'baxış rejimi açılmadı')
        ok(pg.evaluate("__skaf.P().cabinets.length") == 2, 'müştəridə variant 2 açılmadı')
        ok(pg.locator('#liveBar [data-act=vwPick]').count() == 2, 'variant düymələri yoxdur')
        ok(pg.locator('#liveGate:not([hidden])').count() == 0, 'yükləmə pərdəsi qaldı: ' + (pg.inner_text('#liveGate') if pg.locator('#liveGate').count() else ''))
        ok(pg.evaluate("!!__skaf.V().ok && !!__skaf.V().root"), '3D qurulmadı')
        ok(pg.evaluate("getComputedStyle(document.querySelector('.top')).display") == 'none' and pg.evaluate("getComputedStyle(document.getElementById('tabs')).display") == 'none', 'müştəridə redaktə menyusu görünür')
        ok(pg.evaluate("JSON.stringify(__skaf.P().price||{}).indexOf('300')<0 && !__skaf.P().erp"), 'müştəridə qiymət / ERP məlumatı var')
        pg.click('#liveBar [data-act=vwPick][data-v="3"]'); pg.wait_for_timeout(2500)
        ok(pg.evaluate("__skaf.P().cabinets.length") == 1 and 'v=3' in pg.url, 'variant 3-ə keçmədi')
        ok(pg.evaluate("localStorage.getItem('skafcizim.projects.v1')") is None, 'müştərinin yaddaşına yazıldı')
        # şkafa toxunmaq redaktə açmır
        pg.mouse.click(200, 450); pg.wait_for_timeout(500)
        ok(pg.evaluate("document.querySelector('#shPart') ? document.querySelector('#shPart').hidden : true"), 'müştəridə detal redaktəsi açıldı')
        pg.mouse.move(150, 450); pg.mouse.down(); pg.mouse.move(260, 420, steps=6); pg.mouse.up(); pg.wait_for_timeout(500)
        ok(pg.locator('#liveBar [data-act=vwPick]').count() == 2 and 'Canlı' not in pg.inner_text('#liveBar'), 'fırladandan sonra variant paneli itdi: ' + pg.inner_text('#liveBar'))
        pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'variant_view.png'))
        # silinmiş variant linki — sonuncuya keçir; sifariş silinəndə — xəbər
        pg.goto('file://' + ROOT + '/www/index.html?bax=%d&k=%s&v=1#e=%s' % (A, tok, e)); pg.wait_for_timeout(4000)
        ok(pg.evaluate("__skaf.P() && __skaf.P().cabinets.length") == 1, 'silinmiş variantın linki sonuncu variantı açmadı')
        pg.goto('file://' + ROOT + '/www/index.html?bax=%d&k=%s#e=%s' % (A, 'deadbeefdeadbeef', e)); pg.wait_for_timeout(3000)
        ok('etibarsız' in pg.inner_text('#liveGate'), 'səhv linkdə xəbərdarlıq yoxdur')
        ctx.close(); br.close()
finally:
    env.close()
ok(not [x for x in errs if 'Failed to fetch' not in x], 'səhifə xətaları: %s' % errs[:3])
if bad: print('eskiz variantları: %d problem' % len(bad)); sys.exit(1)
print('eskiz variantları: problem yoxdur')
