# Layihələr ERP serverində: cihaz A yaradır/dəyişir/silir → cihaz B görür; ayarlar da; köhnə yazı yenisini əzmir
import os, sys, json, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from erp_env import Env
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ ERP bulud:', m)
env = Env()
def api(q, body=None):
    req = urllib.request.Request(env.B + q, data=json.dumps(body).encode() if body is not None else None, headers={'X-Skaf-Key': env.KEY, 'Content-Type': 'application/json'})
    try: return json.loads(urllib.request.urlopen(req).read())
    except urllib.error.HTTPError as e: return json.loads(e.read())
try:
    # API: qayda — daha yeni «updated» qalib gəlir
    r = api('?a=cloud', {'docs': [{'id': 'p_test1', 'updated': 2000, 'data': {'id': 'test1', 'name': 'B'}}]}); ok(r.get('saved') == ['p_test1'], 'yazılmadı: %s' % r)
    r = api('?a=cloud', {'docs': [{'id': 'p_test1', 'updated': 1000, 'data': {'id': 'test1', 'name': 'köhnə'}}]}); ok(r.get('older') == ['p_test1'], 'köhnə yazı rədd olunmadı: %s' % r)
    r = api('?a=cloud', {'docs': [{'id': '../x', 'updated': 1, 'data': {}}]}); ok(r.get('bad') == ['../x'], 'səhv ad qəbul olundu: %s' % r)
    l = api('?a=cloud&since=0'); ok([d['id'] for d in l['docs']] == ['p_test1'] and l['docs'][0]['data']['name'] == 'B', 'siyahı: %s' % l)
    seq = l['seq']; ok(api('?a=cloud&since=%d' % (seq + 10000000))['docs'] == [], 'since işləmir')
    req = urllib.request.Request(env.B + '?a=cloud&since=0', headers={'X-Skaf-Key': 'yanlis-acar-1234567890'})
    try: urllib.request.urlopen(req); ok(False, 'açarsız oxundu')
    except urllib.error.HTTPError as e: ok(e.code == 401, 'açarsız: %s' % e.code)
    api('?a=cloud', {'docs': [{'id': 'p_test1', 'updated': 3000, 'deleted': True}]})
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        def dev(name):
            ctx = br.new_context(viewport={'width': 1100, 'height': 900}); pg = ctx.new_page()
            pg.on('pageerror', lambda e: errs.append(name + ': ' + str(e))); pg.on('dialog', lambda d: d.accept())
            pg.route('**/fonts.g*/**', lambda r: r.abort())
            pg.add_init_script("Object.defineProperty(window,'K',{get:()=>window.__skafCloud})")
            pg.add_init_script("if(!localStorage.getItem('skaf.erp'))localStorage.setItem('skaf.erp', JSON.stringify({url: %s, key: %s}))" % (json.dumps(env.base), json.dumps(env.KEY)))
            pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(2500)
            return ctx, pg
        A_ctx, A = dev('A')
        ok(A.evaluate("K.Cloud.state") == 'erp', 'A: ERP buluduna qoşulmadı: %s' % A.evaluate("K.Cloud.state"))
        ok(A.get_attribute('#sync', 'data-s') == 'erp', 'A: işarə yaşıl deyil')
        # A: nümunə layihə serverə getmir; yeni layihə gedir
        ok(not any(d['id'].startswith('p_') and not d['deleted'] for d in api('?a=cloud&since=0')['docs']), 'nümunə layihə serverə yazıldı')
        pid = A.evaluate("""(()=>{const p=Engine.normProject({name:'Sevda xanım — mətbəx',cabinets:[Engine.newCabinet('kupe',__skaf.S(),'Kupe A')]},__skaf.S());K.projects.set(p.id,p);__skaf.ui().cur=p.id;K.touchP(p);__skaf.renderAll();return p.id})()""")
        A.wait_for_timeout(2500)
        docs = {d['id']: d for d in api('?a=cloud&since=0')['docs']}
        ok(('p_' + pid) in docs and docs['p_' + pid]['data']['name'] == 'Sevda xanım — mətbəx', 'A-nın layihəsi serverə yazılmadı')
        # B: ilk açılışda görür
        B_ctx, B = dev('B')
        names = B.evaluate("K.live().map(p=>p.name)")
        ok('Sevda xanım — mətbəx' in names, 'B layihəni görmür: %s' % names)
        ok(B.evaluate("K.projects.get(%s).cabinets[0].name" % json.dumps(pid)) == 'Kupe A', 'B-də şkaf yoxdur')
        # B-nin öz (köhnə) layihəsi də yuxarı gedir: əvvəlcədən yerli layihə ilə açılan cihaz
        # B dəyişir → A növbəti yoxlamada görür
        B.evaluate("(()=>{const p=K.projects.get(%s);p.cabinets[0].name='Kupe B dəyişdi';K.touchP(p)})()" % json.dumps(pid)); B.wait_for_timeout(2500)
        A.evaluate("K.pull()"); A.wait_for_timeout(1500)
        ok(A.evaluate("K.projects.get(%s).cabinets[0].name" % json.dumps(pid)) == 'Kupe B dəyişdi', 'A B-nin dəyişikliyini görmədi')
        # ayarlar: A-da dəyişən qiymət B-yə keçir
        A.evaluate("(()=>{__skaf.S().edge.pThick=7.77;K.touchS()})()"); A.wait_for_timeout(2500)
        B.evaluate("K.pull()"); B.wait_for_timeout(1500)
        ok(B.evaluate("__skaf.S().edge.pThick") == 7.77, 'ayarlar B-yə keçmədi: %s' % B.evaluate("__skaf.S().edge.pThick"))
        # silmə
        A.evaluate("(()=>{const p=K.projects.get(%s);p.deleted=true;K.touchP(p)})()" % json.dumps(pid)); A.wait_for_timeout(2500)
        B.evaluate("K.pull()"); B.wait_for_timeout(1500)
        ok('Sevda xanım — mətbəx' not in B.evaluate("K.live().map(p=>p.name)"), 'silinən layihə B-də qaldı')
        # internet kəsiləndə: dəyişiklik cihazda qalır, qayıdanda gedir
        A.context.set_offline(True)
        pid2 = A.evaluate("""(()=>{const p=Engine.normProject({name:'Oflayn layihə',cabinets:[]},__skaf.S());K.projects.set(p.id,p);K.touchP(p);return p.id})()""")
        A.wait_for_timeout(2500)
        ok(A.evaluate("K.Cloud.state") == 'error', 'oflayn vəziyyət göstərilmir: %s' % A.evaluate("K.Cloud.state"))
        A.context.set_offline(False); A.evaluate("window.dispatchEvent(new Event('online'))"); A.wait_for_timeout(9000)
        ok(('p_' + pid2) in {d['id'] for d in api('?a=cloud&since=0')['docs']}, 'internet qayıdanda layihə getmədi')
        # ERP-siz cihaz: yerli rejim
        C_ctx = br.new_context(); C = C_ctx.new_page(); C.add_init_script("Object.defineProperty(window,'K',{get:()=>window.__skafCloud})"); C.route('**/fonts.g*/**', lambda r: r.abort()); C.goto('file://' + ROOT + '/www/index.html'); C.wait_for_timeout(1500)
        ok(C.evaluate("K.Cloud.state") == 'local', 'ERP-siz cihaz: %s' % C.evaluate("K.Cloud.state"))
        # C ERP ünvanını yazanda qoşulur və layihələri görür
        C.evaluate("localStorage.setItem('skaf.erp', JSON.stringify({url: %s, key: %s})); K.init()" % (json.dumps(env.base), json.dumps(env.KEY))); C.wait_for_timeout(2500)
        ok(C.evaluate("K.Cloud.state") == 'erp' and 'Oflayn layihə' in C.evaluate("K.live().map(p=>p.name)"), 'C qoşulmadı: %s' % C.evaluate("[K.Cloud.state, K.live().map(p=>p.name)]"))
        br.close()
finally:
    env.close()
ok(not [e for e in errs], 'JS xətaları: %s' % errs[:3])
print('ERP bulud: ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
