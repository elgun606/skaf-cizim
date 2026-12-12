# Yerində razılaşma: qiymət, endirim, avans, müqavilə (ERP şablonu), planşetdə imza — ERP-nin öz imza məntiqi (istehsal açılır), izləmə linki
import os, sys, json, io, base64, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from erp_env import Env
from PIL import Image, ImageDraw
bad = []
def ok(c, m):
    if not c: bad.append(m); print('■ ERP razılaşma:', m)
env = Env()
def api(q, data=None):
    h = {'X-Skaf-Key': env.KEY}; body = None
    if data is not None: body = json.dumps(data).encode(); h['Content-Type'] = 'application/json'
    try:
        with urllib.request.urlopen(urllib.request.Request(env.B + q, data=body, headers=h), timeout=30) as r: return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')
def rows(q): return [l.split('\t') for l in env.sql('USE axt; ' + q).strip().split('\n')[1:] if l]
im = Image.new('RGBA', (500, 180), (255, 255, 255, 0)); d = ImageDraw.Draw(im)
for i in range(0, 480, 7): d.line([(10 + i, 90 + (i % 60) - 30), (17 + i, 90 - (i % 50) + 25)], fill=(20, 20, 60, 255), width=4)
bf = io.BytesIO(); im.save(bf, 'PNG'); PNG = 'data:image/png;base64,' + base64.b64encode(bf.getvalue()).decode()
try:
    ids = {r[1]: int(r[0]) for r in rows("SELECT id, sifaris_id FROM sifarisler")}
    A = ids['1234']
    env.php("tk_ensure($conn); echo 'ok';")
    env.sql("USE axt; INSERT INTO sifaris_tapshiriq (sifaris_id, kateqoriya_id, sablon_id, ad, nov, usta_ids, rollar, sira, son, stansiya_id, status) VALUES (%d,1,0,'Laminant hesabat','laminant_hesabat','','',1,0,0,'gozleyir')" % A)
    api('?a=save', {'id': A, 'summary': {'cabinets': 2, 'list': ['Kupe şkaf 2400×2600×600', 'Komod 900×850×450']}})
    c, d0 = api('?a=deal&id=%d' % A)
    ok(c == 200 and d0['deal']['contract'] is None and 'izle.php?i=%d&k=' % A in d0['deal']['track'], 'ilkin vəziyyət: %s' % d0)
    # müqavilə hazırla
    c, r = api('?a=deal&id=%d' % A, {'total': 2000, 'endirim': 150, 'avans': 500, 'method': 'Nağd', 'eta': '2027-01-10', 'by': 'test'})
    D = r.get('deal') or {}
    ok(c == 200 and r['ok'] and D['total'] == 2000 and D['paid'] == 500 and D['left'] == 1500 and D['contract']['status'] == 'gonderildi', 'müqavilə hazırlanmadı: %s' % r)
    T = D['contract']['text']
    ok('2 000' in T or '2000' in T, 'müqavilədə məbləğ yoxdur')
    ok(('500' in T) and ('1 500' in T or '1500' in T), 'müqavilədə avans/qalıq yoxdur: ' + T[T.find('QİYMƏT'):T.find('QİYMƏT') + 120])
    ok('Kupe şkaf 2400×2600×600' in T and 'Endirim' in T, 'müqavilədə eskiz siyahısı / endirim yoxdur')
    ok('10.01.2027' in T or '2027' in T, 'müqavilədə hazır olma tarixi yoxdur')
    ok(rows("SELECT qiymet FROM sifarisler WHERE id=%d" % A)[0][0] in ('2000.00', '2000'), 'sifarişin qiyməti yazılmadı')
    p1 = rows("SELECT id, mebleg, method, qeyd FROM satis_odenisleri WHERE satis_type='sifaris' AND satis_id=%d AND deleted_at IS NULL" % A)
    ok(len(p1) == 1 and p1[0][1] == '500.00' and p1[0][2] == 'Nağd' and 'Şkaf Cızım' in p1[0][3], 'avans ödəniş kimi yazılmadı: %s' % p1)
    # təkrar: avans dəyişir, ikiləşmir
    c, r = api('?a=deal&id=%d' % A, {'total': 1950, 'endirim': 200, 'avans': 600, 'method': 'Kart'})
    p2 = rows("SELECT id, mebleg, method FROM satis_odenisleri WHERE satis_type='sifaris' AND satis_id=%d AND deleted_at IS NULL" % A)
    ok(r['ok'] and len(p2) == 1 and p2[0][0] == p1[0][0] and p2[0][1] == '600.00' and p2[0][2] == 'Kart' and r['deal']['left'] == 1350, 'təkrar göndərmə avansı ikiləşdirdi: %s' % p2)
    # avans 0 — ödəniş sətri silinir
    c, r = api('?a=deal&id=%d' % A, {'total': 1950, 'avans': 0})
    ok(r['ok'] and not rows("SELECT id FROM satis_odenisleri WHERE satis_type='sifaris' AND satis_id=%d AND deleted_at IS NULL" % A) and r['deal']['paid'] == 0, 'avans 0 olanda ödəniş qaldı')
    c, r = api('?a=deal&id=%d' % A, {'total': 1950, 'endirim': 200, 'avans': 600, 'method': 'Kart', 'eta': '2027-01-10'})
    # səhvlər
    c, r = api('?a=deal&id=%d' % A, {'total': 100, 'avans': 500}); ok(c == 409 and 'çox' in r['msg'], 'avans məbləğdən çox qəbul olundu')
    c, r = api('?a=deal&id=%d' % A, {'total': 0}); ok(c == 409, 'sıfır məbləğ qəbul olundu')
    c, r = api('?a=deal&id=999999'); ok(c == 404, 'olmayan sifariş')
    env.sql("USE axt; UPDATE sifarisler SET miqdar=3 WHERE sifaris_id='5678'")
    c, r = api('?a=deal&id=%d' % ids['5678'], {'total': 1000}); ok(c == 409 and 'miqdar' in r['msg'].lower(), 'miqdarı 3 olan sifarişə qiymət yazıldı')
    # imzadan əvvəl istehsal bağlıdır (ERP qaydası)
    env.php("tk_advance($conn, %d);" % A)
    ok(rows("SELECT status FROM sifaris_tapshiriq WHERE sifaris_id=%d" % A)[0][0] == 'gozleyir', 'imzasız sifarişdə iş əmri açıldı')
    # imza səhvləri
    c, r = api('?a=deal&id=%d' % A, {'do': 'sign', 'ad': 'Al', 'png': PNG}); ok(c == 409 and 'Ad' in r['msg'], 'qısa ad qəbul olundu')
    c, r = api('?a=deal&id=%d' % A, {'do': 'sign', 'ad': 'Leyla Həsənova', 'png': 'data:image/png;base64,AAAA'}); ok(c == 409, 'boş imza qəbul olundu')
    # imza
    c, r = api('?a=deal&id=%d' % A, {'do': 'sign', 'ad': 'Leyla Həsənova', 'png': PNG})
    ok(c == 200 and r['ok'] and r['deal']['contract']['status'] == 'imzalandi' and r['deal']['contract']['imza_ad'] == 'Leyla Həsənova', 'imza alınmadı: %s' % r)
    mrow = rows("SELECT status, ua, hash FROM sifaris_muqavile WHERE sifaris_id=%d" % A)[0]
    ok(mrow[0] == 'imzalandi' and 'Şkaf Cızım' in mrow[1] and len(mrow[2]) == 64, 'müqavilə sətri: %s' % mrow)
    ok(rows("SELECT status FROM sifaris_tapshiriq WHERE sifaris_id=%d" % A)[0][0] == 'aktiv', 'imzadan sonra istehsal (iş əmri) açılmadı')
    ok(rows("SELECT COUNT(*) FROM admin_notifications WHERE type='order_sign'")[0][0] == '1', 'admin bildirişi getmədi')
    # imzadan sonra dəyişiklik yoxdur
    c, r = api('?a=deal&id=%d' % A, {'total': 5000}); ok(c == 409 and 'imzalanıb' in r['msg'] and rows("SELECT qiymet FROM sifarisler WHERE id=%d" % A)[0][0] == '1950.00', 'imzadan sonra qiymət dəyişdi')
    c, r = api('?a=deal&id=%d' % A, {'do': 'sign', 'ad': 'Başqa Adam', 'png': PNG}); ok(c == 409 and 'artıq' in r['msg'], 'ikinci imza qəbul olundu')
    # izləmə səhifəsi açılır (token düzgündür)
    trk = r['deal']['track'].replace('https://', 'http://').split('/izle.php')[1]
    with urllib.request.urlopen(env.base + '/izle.php' + trk, timeout=30) as resp: html = resp.read().decode('utf-8', 'ignore')
    ok('1234' in html, 'izləmə linki açılmır')
finally:
    env.close()
print('ERP razılaşma: ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
sys.exit(1 if bad else 0)
