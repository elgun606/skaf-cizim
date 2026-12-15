# Asistent: eskizlər (yarımçıq / tamam), işçinin 3D baxış linki (cari eskiz də görünür), daimi sual düymələri, çatda 3D
import os, sys, json, base64, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from erp_env import Env, ERP
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ asistent eskizlər:', m)
env = Env()
def rows(q): return [l.split('\t') for l in env.sql('USE axt; ' + q).strip().split('\n')[1:] if l]
def api(q, body=None):
    req = urllib.request.Request(env.B + q, data=json.dumps(body).encode() if body is not None else None, headers={'X-Skaf-Key': env.KEY, 'Content-Type': 'application/json'})
    try: return json.loads(urllib.request.urlopen(req, timeout=20).read())
    except urllib.error.HTTPError as e: return json.loads(e.read() or b'{}')
def pub(q):
    try: r = urllib.request.urlopen(env.base + '/cizim_bax.php' + q, timeout=20); return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')
class NoRed(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None
try:
    A = int(rows("SELECT id FROM sifarisler WHERE sifaris_id='1234'")[0][0]); B = int(rows("SELECT id FROM sifarisler WHERE sifaris_id='5678'")[0][0])
    proj = {'id': 'p1', 'name': 'Test', 'cabinets': [{'kind': 'kupe', 'W': 2400, 'H': 2600, 'D': 600}], 'price': {'paid': 300}, 'customer': {'name': 'Leyla Həsənova', 'phone': '+994501234567'}}
    # A: usta çəkir (yarımçıq), variant yoxdur; B: hazır + variant
    r = api('?a=save', {'id': A, 'project': proj, 'summary': {'cabinets': 1, 'parts': 14, 'list': ['Kupe şkaf 2400×2600×600']}, 'olcu_status': 'olculur', 'by': 'usta'})
    ok(r.get('ok'), 'eskiz saxlanmadı: %s' % r)
    api('?a=save', {'id': B, 'project': dict(proj, id='p2'), 'summary': {'cabinets': 3, 'parts': 40}, 'olcu_status': 'hazir', 'by': 'usta'})
    api('?a=variant', {'id': B, 'project': dict(proj, id='p2'), 'settings': None, 'ad': 'Ağ variant'})
    import subprocess
    def aphp(code):   # asistent kimi: skaf_lib.php yüklənmir (sikayet_lib ilə ad toqquşması)
        f = os.path.join(env.tmp, 'as.php'); open(f, 'w').write("<?php chdir(%r); require %r; require_once %r;\n" % (ERP, ERP + '/db.php', ERP + '/inc/asist_lib.php') + code)
        r = subprocess.run(['php', '-c', env.ini, f], capture_output=True, text=True, cwd=ERP); return r.stdout + r.stderr
    out = aphp("echo as_t_eskizler($conn, []);")
    ok('Yarımçıq' in out and 'Tamam' in out and out.index('1234') < out.index('Tamam') < out.index('5678'), 'qruplar səhvdir: %s' % out)
    ok('[🧊 3D](eskiz_bax.php?id=%d)' % A in out and '[Sifariş](sifaris_bax.php?id=%d)' % B in out and '14 detal' in out and '1 variant' in out, 'sətirlərdə keçid/xülasə yoxdur: %s' % out)
    y = aphp("echo as_t_eskizler($conn, ['filtr'=>'yarimciq']);"); ok('1234' in y and '5678' not in y, 'yarımçıq filtri: %s' % y)
    t = aphp("echo as_t_eskizler($conn, ['filtr'=>'tamam']);"); ok('5678' in t and '1234' not in t, 'tamam filtri: %s' % t)
    s = aphp("echo as_t_eskizler($conn, ['axtar'=>'Rauf']);"); ok('5678' in s and '1234' not in s, 'axtarış: %s' % s)
    d = aphp("echo as_t_eskiz($conn, ['sifaris_kodu'=>'5678']);")
    ok('Ağ variant' in d and 'eskiz_bax.php?id=%d&v=1' % B in d and 'Cari eskiz' in d and 'Tamam' in d, 'eskiz_bax: %s' % d)
    ok('tapılmadı' in aphp("echo as_t_eskiz($conn, ['sifaris_kodu'=>'4444']);"), 'olmayan sifariş')
    ro = aphp("$t=as_tools(); echo count($t),'|',count(array_filter($t, fn($x)=>strncmp($x['description'],'YAZMA',5)!==0));")
    a_, b_ = [int(x) for x in ro.strip().split('|')]; ok(a_ - b_ >= 10, 'yazma alətləri ayrılmır: %s' % ro)
    ok("'sex'" in open(ERP + '/inc/asist_lib.php').read() and 'in_array((string)$u[\'name\'], $allowed' in open(ERP + '/inc/asist_lib.php').read(), 'rejim/qoruma kodu yoxdur')
    tools = aphp("echo json_encode(array_column(as_tools(),'name'));"); ok('"eskizler"' in tools and '"eskiz_bax"' in tools, 'alətlər qeydə alınmayıb: %s' % tools[:200])
    # --- işçi açarı: cari eskiz görünür; müştəri açarı ilə yox
    tokC = env.php("echo sk_view_token(%d, '1234');" % A).strip(); tokS = env.php("echo sk_view_token(%d, '1234', true);" % A).strip()
    ok(tokC != tokS, 'işçi və müştəri açarı eynidir')
    st, L = pub('?i=%d&k=%s' % (A, tokC)); ok(st == 200 and 'project' not in L and L.get('variants') == [], 'müştəri yarımçıq eskizi görür: %s' % L)
    st, L = pub('?i=%d&k=%s' % (A, tokS)); pj = L.get('project') or {}
    ok(st == 200 and L.get('no') == 0 and len(pj.get('cabinets', [])) == 1 and 'price' not in pj and pj.get('customer') == {'name': 'Leyla Həsənova'}, 'işçi cari eskizi ala bilmir: %s %s' % (st, str(L)[:200]))
    tokSB = env.php("echo sk_view_token(%d, '5678', true);" % B).strip()
    st, L = pub('?i=%d&k=%s' % (B, tokSB)); ok([v['no'] for v in L.get('variants', [])] == [1, 0] and L.get('no') == 0, 'B: variant + cari eskiz: %s' % str(L)[:200])
    st, L = pub('?i=%d&k=%s&v=1' % (B, tokSB)); ok(st == 200 and L.get('no') == 1, 'B: işçi açarı ilə variant 1: %s' % st)
    # --- eskiz_bax.php: yalnız girişli işçi; işçi linkinə yönəldir
    sid = env.login()
    op = urllib.request.build_opener(NoRed)
    try: op.open(urllib.request.Request(env.base + '/eskiz_bax.php?id=%d' % A, headers={'Cookie': 'PHPSESSID=' + sid}), timeout=10); loc = ''
    except urllib.error.HTTPError as e: loc = e.headers.get('Location', '')
    ok('?bax=%d&k=%s#e=' % (A, tokS) in loc, 'eskiz_bax yönləndirməsi: %s' % loc)
    try: op.open(env.base + '/eskiz_bax.php?id=%d' % A, timeout=10); loc2 = ''
    except urllib.error.HTTPError as e: loc2 = e.headers.get('Location', '')
    ok(tokS not in loc2, 'girişsiz eskiz_bax açarı verir: %s' % loc2)
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        # --- tətbiq: işçi linki cari eskizi 3D-də açır, variantlar arasında keçir
        ctx = br.new_context(viewport={'width': 900, 'height': 900}); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        e = base64.urlsafe_b64encode(env.base.encode()).decode().rstrip('=')
        pg.goto('file://' + ROOT + '/www/index.html?bax=%d&k=%s#e=%s' % (B, tokSB, e)); pg.wait_for_timeout(5000)
        ok(pg.evaluate("__skaf.P() && __skaf.P().cabinets.length") == 1, 'cari eskiz 3D-də açılmadı')
        ok(pg.locator('#liveBar [data-act=vwPick]').count() == 2 and 'Cari eskiz' in pg.locator('#liveBar').inner_text(), 'variant düymələri: %s' % pg.locator('#liveBar').inner_text())
        pg.click('#liveBar [data-act=vwPick][data-v="1"]'); pg.wait_for_timeout(2500)
        ok('Ağ variant' in pg.locator('#liveBar .lbs').inner_text(), 'variant 1-ə keçmədi')
        pg.click('#liveBar [data-act=vwPick][data-v="0"]'); pg.wait_for_timeout(2500)
        ok('Cari eskiz' in pg.locator('#liveBar .lbs').inner_text(), 'cari eskizə qayıtmadı: %s' % pg.locator('#liveBar .lbs').inner_text())
        ctx.close()
        # --- asistent: daimi düymələr, öz sualını saxlamaq, 3D çatda
        ctx = br.new_context(viewport={'width': 400, 'height': 800}); ctx.add_cookies([{'name': 'PHPSESSID', 'value': sid, 'url': env.base}])
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('asistent: ' + str(e))); pg.on('dialog', lambda d: d.accept('Mənim sualım'))
        pg.route('**/eskiz_bax.php*', lambda r: r.fulfill(body='<html><body>3D</body></html>', content_type='text/html'))
        pg.goto(env.base + '/asistent.php'); pg.wait_for_timeout(800)
        ok(pg.locator('#modes [data-mode]').count() == 7 and pg.locator('#modes [aria-selected=true]').get_attribute('data-mode') == 'umumi', 'rejimlər')
        pg.click('#modes [data-mode=eskiz]'); pg.wait_for_timeout(200)
        chips = pg.locator('#chips button'); ok(chips.count() >= 6 and 'Eskizlər' in chips.first.inner_text(), 'eskiz rejiminin düymələri: %s' % chips.count())
        ok('Eskiz rejimi' in pg.locator('#hello').inner_text() and 'eskizi' in (pg.get_attribute('#t', 'placeholder') or ''), 'rejim nümunəsi/placeholder')
        pg.fill('#t', 'Bu həftə ölçüyə kim gedir?'); pg.click('#chips [data-add]'); pg.wait_for_timeout(200)
        ok(pg.locator('#chips button.my').count() == 1 and 'ölçüyə kim' in pg.locator('#chips button.my').inner_text(), 'öz sualı saxlanmadı')
        pg.reload(); pg.wait_for_timeout(600); ok(pg.locator('#modes [aria-selected=true]').get_attribute('data-mode') == 'eskiz' and pg.locator('#chips button.my').count() == 1, 'rejim / öz sualı yenilənəndə itdi')
        pg.click('#modes [data-mode=maliyye]'); ok(pg.locator('#chips button.my').count() == 0 and 'borc' in pg.locator('#chips').inner_text(), 'öz sualı başqa rejimdə də görünür')
        pg.click('#modes [data-mode=eskiz]')
        pg.click('#chips button.my .x'); ok(pg.locator('#chips button.my').count() == 0, 'öz sualı silinmədi')
        sent = []
        pg.route('**/asistent_api.php', lambda r: (sent.append(r.request.post_data or ''), r.fulfill(body=json.dumps({'ok': True, 'reply': '**Yarımçıq (1)**\n• 1234 Leyla · [Sifariş](sifaris_bax.php?id=%d) · [🧊 3D](eskiz_bax.php?id=%d&v=2)' % (A, A), 'actions': []}), content_type='application/json'))[1] if 'send' in (r.request.post_data or '') else r.continue_())
        pg.check('#ro')
        pg.click('#chips button >> nth=0'); pg.wait_for_timeout(800)
        ok(pg.locator('#chips').is_visible() and pg.locator('#chips button').count() >= 6, 'göndərəndən sonra düymələr gizləndi')
        sj = json.loads(sent[-1]) if sent else {}; ok(sj.get('mode') == 'eskiz' and sj.get('ro') is True, 'rejim/yalnız bax serverə getmədi: %s' % sj)
        ok(pg.locator('.b.u').last.inner_text().startswith('Eskizlər'), 'düymə mətni: %s' % pg.locator('.b.u').last.inner_text())
        a3 = pg.locator('a.v3d'); ok(a3.count() == 1 and a3.get_attribute('href') == 'eskiz_bax.php?id=%d&v=2' % A, '3D keçidi: %s' % (a3.get_attribute('href') if a3.count() else None))
        a3.click(); pg.wait_for_timeout(600)
        ok(pg.locator('.v3dbox iframe').count() == 1 and pg.locator('.v3dbox iframe').get_attribute('src') == 'eskiz_bax.php?id=%d&v=2' % A, '3D çatda açılmadı')
        bb = pg.locator('.v3dbox iframe').bounding_box(); ok(bb and bb['height'] > 300, '3D pəncərəsi kiçikdir: %s' % bb)
        pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'asist-3d.png'))
        a3.click(); pg.wait_for_timeout(200); ok(pg.locator('.v3dbox').count() == 0, '3D ikinci toxunuşda bağlanmadı')
        ctx.close(); br.close()
    ok(not errs, 'JS xətaları: %s' % errs[:3])
finally:
    env.close()
print('Asistent eskizlər: ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
sys.exit(1 if bad else 0)
