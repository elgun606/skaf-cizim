# ERP ↔ Şkaf Cızım uçdan-uca: həqiqi PHP API + MariaDB, tətbiq brauzerdə (file://, Origin: null — kompüter proqramı kimi)
import json, os, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from erp_env import Env
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ ERP e2e:', m)
env = Env()
def api(q, data=None):
    h = {'X-Skaf-Key': env.KEY}; body = None
    if data is not None: body = json.dumps(data).encode(); h['Content-Type'] = 'application/json'
    with urllib.request.urlopen(urllib.request.Request(env.B + q, data=body, headers=h), timeout=20) as r: return json.loads(r.read())
try:
    oid = [o for o in api('?a=orders')['orders'] if o['code'] == '1234'][0]['id']
    api('?a=save', {'id': oid, 'olcu_tarix': '2026-12-12 15:00', 'olcu_usta': 'Fərid'})
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-webgl'])
        ctx = br.new_context(viewport={'width': 1400, 'height': 1000})
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        msgs = []; pg.on('dialog', lambda d: (msgs.append(d.message), d.accept()))
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        # bağlantı qurulmayıb → xəbərdarlıq
        pg.click('[data-act=openProjects]') if pg.locator('[data-act=openProjects]').count() else pg.evaluate("openSheet('#shProjects'); renderProjects()")
        pg.wait_for_timeout(300); pg.click('#projBody [data-act=erpOpen]'); pg.wait_for_timeout(300)
        ok('qurulmayıb' in pg.inner_text('#erpBody'), 'qurulmamış bağlantı göstərilmir')
        pg.fill('[data-erp=url]', env.base); pg.dispatch_event('[data-erp=url]', 'change')
        pg.fill('[data-erp=key]', 'yanlis-acar-123456789'); pg.dispatch_event('[data-erp=key]', 'change')
        pg.click('[data-act=erpPing]'); pg.wait_for_timeout(1200)
        ok('Açar səhvdir' in pg.inner_text('#erpBody'), 'səhv açar xətası göstərilmədi')
        pg.fill('[data-erp=key]', env.KEY); pg.dispatch_event('[data-erp=key]', 'change')
        pg.click('[data-act=erpPing]'); pg.wait_for_timeout(1500)
        txt = pg.inner_text('#erpBody')
        ok('1234' in txt and '5678' in txt and 'Leyla' in txt and 'Fərid' in txt and 'Ölçüyə gediləcək' in txt, 'sifariş siyahısı göstərilmədi: ' + txt[:300])
        ok('9999' not in txt, 'hazır məhsul ölçü siyahısındadır')
        # axtarış və filtr
        pg.fill('#erpQ', 'Sumq'); pg.click('[data-act=erpLoad]'); pg.wait_for_timeout(1000)
        ok('5678' in pg.inner_text('#erpBody') and '1234' not in pg.inner_text('#erpBody'), 'axtarış işləmir')
        pg.fill('#erpQ', ''); pg.click('[data-act=erpF][data-v=all]'); pg.wait_for_timeout(1000)
        ok('9999' in pg.inner_text('#erpBody'), 'bütün sifarişlər filtri işləmir')
        pg.click('[data-act=erpF][data-v=olcu]'); pg.wait_for_timeout(1000)
        # ölçüyə başla
        n0 = pg.evaluate("[...document.querySelectorAll('#erpBody .erpo')].length")
        pg.click('#erpBody [data-act=erpOrder][data-id="%d"]' % oid); pg.wait_for_timeout(1500)
        p = json.loads(pg.evaluate("JSON.stringify(__skaf.P())"))
        ok(p.get('erp', {}).get('id') == oid and p['erp']['code'] == '1234' and p['customer']['name'] == 'Leyla Həsənova' and p['customer']['phone'].endswith('4567') and p['customer']['address'] == 'Bakı, Yasamal' and p['measureDate'] == '2026-12-12', 'layihə sifarişdən düzgün yaranmadı: %s' % {k: p.get(k) for k in ('erp', 'customer', 'measureDate')})
        ok(api('?a=order&id=%d' % oid)['order']['olcu_status'] == 'olculur', 'ERP-də status «ölçülür» olmadı')
        # şkaf əlavə et (şablon pəncərəsi açılıb)
        pg.click('[data-act=tplGrp][data-v=wardrobe]'); pg.wait_for_timeout(300); pg.click('[data-act=addCab][data-kind=hinged]'); pg.wait_for_timeout(800)
        # göndər
        pg.click('[data-tab=kesim]'); pg.wait_for_timeout(800)
        ok(pg.locator('[data-act=erpSend]').count() >= 1, 'kəsimdə «ERP-yə göndər» düyməsi yoxdur')
        pg.click('[data-act=erpSend]'); pg.wait_for_timeout(15000)
        o = api('?a=order&id=%d' % oid)['order']
        ok(o['olcu_status'] == 'hazir' and o['rev'] == 1 and o['project'] and len(o['project']['cabinets']) == 1 and o['project']['erp']['id'] == oid, 'ERP-də layihə yoxdur: %s' % {k: o.get(k) for k in ('olcu_status', 'rev')})
        ok(sorted(f['kind'] for f in o['files']) == ['asm', 'offer', 'shop'], 'PDF-lər ERP-yə getmədi: %s' % o['files'])
        summ = json.loads(env.sql("SELECT summary FROM axt.skaf_olcu WHERE sifaris_id=%d" % oid).split('\n')[1])
        ok(summ['cabinets'] == 1 and summ['parts'] > 5 and len(summ['list']) == 1 and '×' in summ['list'][0] and float(summ['area'].replace(',', '.')) > 1 and summ['sheets'] >= 1, 'xülasə səhv: %s' % summ)
        q = float(env.sql("SELECT qiymet FROM axt.skaf_olcu WHERE sifaris_id=%d" % oid).split('\n')[1])
        ok(q > 100, 'qiymət getmədi: %s' % q)
        p2 = json.loads(pg.evaluate("JSON.stringify(__skaf.P())")); ok(p2['erp']['rev'] == 1 and p2['erp']['sent'], 'tətbiqdə göndərmə qeyd olunmadı')
        # başqa cihaz: təmiz brauzer, eyni sifarişi açır → ERP-dəki eskiz yüklənir
        ctx2 = br.new_context(viewport={'width': 1400, 'height': 1000}); pg2 = ctx2.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e))); pg2.route('**/fonts.g*/**', lambda r: r.abort())
        pg2.goto('file://' + ROOT + '/www/index.html'); pg2.wait_for_timeout(1200)
        pg2.evaluate("localStorage.setItem('skaf.erp', JSON.stringify({url: %s, key: %s}))" % (json.dumps(env.base), json.dumps(env.KEY)))
        pg2.goto('about:blank'); pg2.goto('file://' + ROOT + '/www/index.html#erp=%d' % oid); pg2.wait_for_timeout(2500)
        q2 = json.loads(pg2.evaluate("JSON.stringify(__skaf.P())"))
        ok(q2.get('erp', {}).get('id') == oid and len(q2['cabinets']) == 1 and q2['cabinets'][0]['kind'] == 'hinged', '#erp= linki ilə eskiz yüklənmədi: %s' % {k: q2.get(k) for k in ('erp',)})
        ok('#erp' not in pg2.url, 'link hash-i qaldı')
        # 2-ci cihaz dəyişib göndərir → 1-ci cihaz açanda yeni versiyanı təklif edir (təsdiq → yüklənir)
        pg2.evaluate("(()=>{const p=__skaf.P();p.cabinets[0].W=1800;})()"); pg2.click('[data-tab=kesim]'); pg2.wait_for_timeout(800); pg2.click('[data-act=erpSend]'); pg2.wait_for_timeout(15000)
        ok(api('?a=order&id=%d' % oid)['order']['rev'] == 2, '2-ci cihazın göndərməsi yazılmadı')
        pg.evaluate("location.hash = 'erp=%d'" % oid); pg.wait_for_timeout(2500)
        ok(pg.evaluate("__skaf.P().cabinets[0].W") == 1800 and pg.evaluate("__skaf.P().erp.rev") == 2, 'yeni versiya 1-ci cihaza yüklənmədi')
        # kəsim hesabatı: tətbiqdən ERP-nin hesabat formatında
        pg.click('[data-tab=kesim]'); pg.wait_for_timeout(800)
        ok(pg.locator('[data-act=erpHes]').count() >= 1, 'kəsimdə «Kəsimə göndər (hesabat)» düyməsi yoxdur')
        exp1 = pg.evaluate("(()=>{let n=0;calc().cut.groups.forEach(g=>{if(!/^mdf/.test(g.mat.id))g.rows.forEach(r=>n+=r.qty)});return n})()")
        # hesabatdan əvvəl say: eyni şkafdan 3 ədəd → parçalar 3 dəfə
        pg.locator('[data-act=erpHes]').first.click(); pg.wait_for_timeout(500)
        ok(pg.is_visible('#shHes') and pg.locator('#hesBody [data-act=hesQ]').count() >= 2, 'say pəncərəsi açılmadı')
        pg.screenshot(path='/tmp/hes.png'); pg.locator('#hesBody [data-act=hesQ][data-d="1"]').first.click(); pg.wait_for_timeout(300)
        pg.fill('#hesQ0', '3'); pg.dispatch_event('#hesQ0', 'change'); pg.wait_for_timeout(400)
        ok(pg.evaluate("__skaf.P().cabinets[0].qty") == 3 and pg.inner_text('#hesNL') == str(3 * exp1), 'say tətbiq olunmadı: %s %s' % (pg.evaluate("__skaf.P().cabinets[0].qty"), pg.inner_text('#hesNL')))
        ok('3 şkaf' in pg.inner_text('#pSub'), 'başlıqda 3 şkaf görünmür: ' + pg.inner_text('#pSub'))
        exp = {'laminant': 3 * exp1}
        pg.click('#hesBody [data-act=erpHesGo]'); pg.wait_for_timeout(6000)
        rows = [l.split('\t') for l in env.sql("USE axt; SELECT h.data_json, b.slug FROM hesabatlar h JOIN hesabat_bolmeleri b ON b.id=h.bolme_id WHERE h.sifaris_id=%d" % oid).strip().split('\n')[1:] if l]
        ok(len(rows) >= 1 and rows[0][1] == 'laminant', 'kəsim hesabatı ERP-yə yazılmadı: %s' % msgs[-2:])
        if rows:
            it = json.loads(rows[0][0].replace('\\\\', '\\'))
            ok(all(set(x) >= {'laminant_ad', 'en', 'uzunluq', 'miqdar', 'band', 'lovhe_en'} for x in it), 'hesabat formatı səhv')
            if exp: ok(sum(x['miqdar'] for x in it) == exp['laminant'], 'parça sayı tətbiqdəki kimi deyil: %s vs %s' % (sum(x['miqdar'] for x in it), exp))
        ok(any('Laminant hesabatı göndərildi' in m for m in msgs), 'nəticə mesajı göstərilmədi: %s' % msgs[-1:])
        pg.locator('[data-act=erpHes]').first.click(); pg.wait_for_timeout(400); pg.click('#hesBody [data-act=erpHesGo]'); pg.wait_for_timeout(5000)
        ok(any('yeniləndi' in m for m in msgs) and len(env.sql("USE axt; SELECT id FROM hesabatlar WHERE sifaris_id=%d" % oid).strip().split('\n')) - 1 == len(rows), 'təkrar göndərmə hesabatı ikiləşdirdi')
        # bağlantını sil
        pg.evaluate("openSheet('#shCust'); renderCust()"); pg.click('#custTabs [data-v=shop]'); pg.wait_for_timeout(300)
        ok(pg.locator('#custForm [data-act=erpSend]').count() == 1, 'müştəri pəncərəsində ERP bloku yoxdur')
        pg.click('#custTabs [data-v=ord]'); pg.click('#custForm [data-act=erpUnlink]'); pg.wait_for_timeout(300)
        ok(pg.evaluate("__skaf.P().erp") is None, 'bağlantı silinmədi')
        br.close()
finally:
    env.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('ERP e2e: ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
sys.exit(1 if bad else 0)
