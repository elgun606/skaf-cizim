# ERP kəsim hesabatı (tətbiqdən): hesabat.php ilə eyni format, tapşırıq axını, təkrar göndərmə, əl ilə hesabat və kəsim qorunması
import os, sys, json, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from erp_env import Env
bad = []
def ok(c, m):
    if not c: bad.append(m); print('■ ERP hesabat:', m)
env = Env()
def api(q, data=None):
    h = {'X-Skaf-Key': env.KEY}; body = None
    if data is not None: body = json.dumps(data).encode(); h['Content-Type'] = 'application/json'
    try:
        with urllib.request.urlopen(urllib.request.Request(env.B + q, data=body, headers=h), timeout=30) as r: return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')
def rows(q): return [l.split('\t') for l in env.sql('USE axt; ' + q).strip().split('\n')[1:] if l]
LAM = [{'mad': 'LDSP Ağ', 'en': 597, 'uz': 2600, 'mq': 2, 'q': 'Yan panel · kromka 2mm U', 'b': {'u1': True, 'u2': False, 'q1': True, 'q2': False}},
       {'mad': 'DVP (HDF) 3 mm', 'en': 964, 'uz': 2382, 'mq': 1, 'q': 'Arxa', 'b': {}},
       {'mad': 'LDSP Ağ', 'en': 0, 'uz': 10, 'mq': 1},   # səhv sətirlər atılmalıdır
       {'mad': 'LDSP Ağ', 'en': 300, 'uz': 300, 'mq': 1000}]
MDF = [{'mad': 'MDF fasad (boyalı)', 'en': 497, 'uz': 2317, 'mq': 2, 'q': 'Qapı'}]
try:
    out = env.php("tk_ensure($conn); echo 'ok';"); ok('ok' in out, 'tk_ensure işləmədi: ' + out[:300])
    ids = {r[1]: int(r[0]) for r in rows("SELECT id, sifaris_id FROM sifarisler")}
    A, Bo = ids['1234'], ids['5678']
    # A: tapşırıq yoxdur
    c, d = api('?a=hesabat', {'id': A, 'items': {'laminant': LAM, 'mdf': MDF}, 'board': {'laminant': [2750, 1830], 'mdf': [2800, 2070]}, 'by': 'test'})
    ok(c == 200 and d['all_ok'] and d['result']['laminant']['rows'] == 2 and d['result']['laminant']['parts'] == 3 and d['result']['mdf']['parts'] == 2 and d['result']['laminant']['task'] == 'yox', 'hesabat göndərilmədi: %s' % d)
    h = rows("SELECT h.id, b.slug, h.data_json, h.qeyd FROM hesabatlar h JOIN hesabat_bolmeleri b ON b.id=h.bolme_id WHERE h.sifaris_id=%d ORDER BY h.id" % A)
    ok(len(h) == 2 and h[0][1] == 'laminant' and h[1][1] == 'mdf' and 'Şkaf Cızım' in h[0][3], 'hesabatlar sətirləri səhv: %s' % [x[:2] for x in h])
    it = json.loads(h[0][2])
    ok(list(it[0].keys()) == ['laminant_id', 'laminant_ad', 'en', 'uzunluq', 'miqdar', 'qeyd', 'lovhe_en', 'lovhe_uz', 'band'], 'laminant formatı hesabat.php ilə eyni deyil: %s' % list(it[0].keys()))
    ok(it[0]['laminant_id'] == 1 and it[0]['laminant_ad'] == 'LDSP Ağ' and it[0]['en'] == 597 and it[0]['uzunluq'] == 2600 and it[0]['miqdar'] == 2 and it[0]['lovhe_en'] == 2750 and it[0]['lovhe_uz'] == 1830 and it[0]['band'] == {'q1': True, 'q2': False, 'u1': True, 'u2': False}, 'laminant dəyərləri səhv: %s' % it[0])
    ok(len(it) == 2, 'hədddən kənar sətirlər atılmadı: %d' % len(it))
    ok(it[1]['laminant_id'] == 0 and it[1]['band'] == {'q1': False, 'q2': False, 'u1': False, 'u2': False}, 'tanınmayan material / bandsız sətir səhv')
    im = json.loads(h[1][2]); ok(list(im[0].keys()) == ['mdf_id', 'mdf_ad', 'en', 'uzunluq', 'miqdar', 'qeyd', 'lovhe_en', 'lovhe_uz'] and im[0]['mdf_id'] == 2, 'MDF formatı səhv: %s' % im[0])
    # kesim.php-dəki import qaydası ilə band kodu (100 + qısa*10 + uzun)
    enc = env.php("$it = json_decode(" + repr(json.dumps(it[0])).replace('\\\\', '\\') + ", true); $raw=$it['band']; $q=(!empty($raw['q1'])?1:0)+(!empty($raw['q2'])?1:0); $u=(!empty($raw['u1'])?1:0)+(!empty($raw['u2'])?1:0); echo 100+$q*10+$u;")
    ok(enc.strip().endswith('111'), 'band kodu kəsim ekranının gözlədiyi kimi deyil: ' + enc[-50:])
    # təkrar göndərmə (kəsim başlamayıb) → yenilənir, təkrar sətir yaranmır
    LAM2 = LAM[:1] + [{'mad': 'LDSP Ağ', 'en': 400, 'uz': 800, 'mq': 4, 'q': 'Rəf ' + 'ə' * 300, 'b': {'u1': True}}]
    c, d = api('?a=hesabat', {'id': A, 'items': {'laminant': LAM2}, 'board': {'laminant': [2750, 1830]}})
    h2 = rows("SELECT h.id, h.data_json FROM hesabatlar h JOIN hesabat_bolmeleri b ON b.id=h.bolme_id WHERE h.sifaris_id=%d AND b.slug='laminant'" % A)
    ok(d['result']['laminant']['ok'] and 'yeniləndi' in d['result']['laminant']['msg'] and len(h2) == 1 and int(h2[0][0]) == int(h[0][0]) and json.loads(h2[0][1])[1]['miqdar'] == 4 and len(json.loads(h2[0][1])[1]['qeyd']) == 200, 'təkrar göndərmə yenilənmədi: %s' % d)
    # kəsim başlayıb (kəsim ekranı hesabatı götürüb) → dəyişdirilmir
    env.sql("USE axt; INSERT INTO laminant_kesim_baslik (sifaris_id, usta_id, qeyd, hesabat_id) VALUES (%d, 1, '', %s)" % (A, h2[0][0]))
    c, d = api('?a=hesabat', {'id': A, 'items': {'laminant': LAM}, 'board': {'laminant': [2750, 1830]}})
    ok(not d['all_ok'] and not d['result']['laminant']['ok'] and 'kəsim artıq başlayıb' in d['result']['laminant']['msg'], 'kəsim başlayandan sonra hesabat dəyişdi: %s' % d)
    # əl ilə hesabat verilmiş sifariş → toxunulmur
    env.sql("USE axt; INSERT INTO hesabatlar (sifaris_id, bolme_id, user_id, data_json, qeyd) VALUES (%d, 1, 5, '[]', 'usta')" % Bo)
    c, d = api('?a=hesabat', {'id': Bo, 'items': {'laminant': LAM}})
    ok(not d['result']['laminant']['ok'] and 'əl ilə' in d['result']['laminant']['msg'] and len(rows("SELECT id FROM hesabatlar WHERE sifaris_id=%d" % Bo)) == 1, 'əl ilə hesabat olan sifarişə təkrar yazıldı: %s' % d)
    # tapşırıq axını: yeni sifariş, hesabat tapşırığı aktiv → bitir, status kəsimə keçir
    env.sql("USE axt; INSERT INTO sifarisler (sifaris_id, musteri_adi, order_type, status_slug) VALUES ('4444','Test','custom','laminant_hesabat')")
    C = int(rows("SELECT id FROM sifarisler WHERE sifaris_id='4444'")[0][0])
    env.sql("USE axt; INSERT INTO sifaris_tapshiriq (sifaris_id, kateqoriya_id, sablon_id, ad, nov, usta_ids, rollar, sira, son, stansiya_id, status) VALUES (%d,1,0,'Laminant hesabat','laminant_hesabat','','',1,0,0,'aktiv'),(%d,1,0,'Laminant kəsim','laminant_kesim','','',2,0,0,'gozleyir'),(%d,1,0,'MDF hesabat','mdf_hesabat','','',3,0,0,'gozleyir')" % (C, C, C))
    c, d = api('?a=hesabat', {'id': C, 'items': {'laminant': LAM, 'mdf': MDF}})
    t = {r[0]: r[1] for r in rows("SELECT nov, status FROM sifaris_tapshiriq WHERE sifaris_id=%d" % C)}
    ok(d['result']['laminant']['task'] == 'bitirildi' and t['laminant_hesabat'] == 'bitdi', 'laminant hesabat tapşırığı bitmədi: %s %s' % (d['result'].get('laminant'), t))
    ok(t['laminant_kesim'] == 'aktiv', 'kəsim tapşırığı açılmadı: %s' % t)
    ok(d['result']['mdf']['task'] == 'gozleyir' and t['mdf_hesabat'] == 'gozleyir', 'sırası çatmayan MDF tapşırığı bitirildi: %s' % d['result'].get('mdf'))
    # sırası çatanda: hesabat.php-dəki «Təsdiqlə» = sk_hes_finish_task
    env.sql("USE axt; UPDATE sifaris_tapshiriq SET status='aktiv' WHERE sifaris_id=%d AND nov='mdf_hesabat'" % C)
    r = env.php("echo sk_hes_finish_task($conn, %d, 'mdf', 1);" % C)
    ok(r.strip().endswith('bitirildi') and rows("SELECT status FROM sifaris_tapshiriq WHERE sifaris_id=%d AND nov='mdf_hesabat'" % C)[0][0] == 'bitdi', 'MDF təsdiqi işləmədi: ' + r[-200:])
    ok(rows("SELECT MIN(tesdiq) FROM skaf_hesabat WHERE sifaris_id=%d" % C)[0][0] == '1', 'təsdiq qeyd olunmadı')
    st = env.php("$s = sk_hes_state($conn, %d, 'laminant'); echo json_encode($s);" % C); s = json.loads(st[st.index('{'):])
    ok(len(s['app']) == 1 and s['manual'] == 0 and not s['kesim'] and s['app'][0]['n'] == 3, 'hesabat vəziyyəti səhv: %s' % s)
    # boş / səhv sorğular
    c, d = api('?a=hesabat', {'id': A, 'items': {}}); ok(c == 400, 'boş hesabat qəbul olundu')
    c, d = api('?a=hesabat', {'id': 999999, 'items': {'laminant': LAM}}); ok(c == 404, 'olmayan sifarişə hesabat yazıldı')
    c, d = api('?a=hesabat', {'id': C, 'items': {'laminant': [{'mad': 'x', 'en': -1, 'uz': 5, 'mq': 0}]}}); ok(not d['result']['laminant']['ok'], 'yalnız səhv sətirli hesabat qəbul olundu')
finally:
    env.close()
print('ERP hesabat: ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
sys.exit(1 if bad else 0)
