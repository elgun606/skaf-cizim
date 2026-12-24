# ERP (Axça) ↔ Şkaf Cızım API testi: müvəqqəti MariaDB + php -S, köhnə "sifarisler" cədvəlinin minimal surəti.
# İşlətmək: ERP=/yol/axcaerp python3 tools/erp_api_test.py   (mariadb-server və php-mysqli lazımdır)
import os, sys, json, time, shutil, subprocess, tempfile, urllib.request, urllib.error, urllib.parse, uuid, socket
ERP = os.environ.get('ERP', '/home/claude/axcaerp')
bad = []
def ok(c, m):
    if not c: bad.append(m); print('■ ERP API:', m)
def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p
tmp = tempfile.mkdtemp(prefix='erpt_'); sock = os.path.join(tmp, 'my.sock'); data = os.path.join(tmp, 'data')
subprocess.run(['mariadb-install-db', '--no-defaults', '--datadir=' + data, '--auth-root-authentication-method=normal', '--user=root'], check=True, capture_output=True)
db = subprocess.Popen(['mariadbd', '--no-defaults', '--datadir=' + data, '--socket=' + sock, '--skip-networking', '--user=root'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for _ in range(60):
    if os.path.exists(sock): break
    time.sleep(0.5)
def sql(q):
    r = subprocess.run(['mariadb', '--no-defaults', '-S', sock, '-uroot', '-e', q], capture_output=True, text=True)
    if r.returncode: print(r.stderr)
    return r.stdout
sql("""CREATE DATABASE axt CHARACTER SET utf8mb4; CREATE USER 'axt'@'localhost' IDENTIFIED BY 'pw'; GRANT ALL ON axt.* TO 'axt'@'localhost';
USE axt;
CREATE TABLE sifarisler (id INT AUTO_INCREMENT PRIMARY KEY, sifaris_id VARCHAR(20), musteri_adi VARCHAR(100), telefon VARCHAR(30), unvan VARCHAR(200), tarix DATE,
 custom_product_name VARCHAR(200), aciqlama TEXT, status_slug VARCHAR(40), order_type VARCHAR(20), en DECIMAL(10,2), derinlik DECIMAL(10,2), hundurluk DECIMAL(10,2),
 qiymet DECIMAL(12,2), miqdar INT DEFAULT 1, arxiv TINYINT DEFAULT 0, deleted_at DATETIME NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE order_statuses (id INT AUTO_INCREMENT PRIMARY KEY, slug VARCHAR(40), title VARCHAR(80), bg VARCHAR(10));
INSERT INTO order_statuses (slug,title,bg) VALUES ('yeni','Yeni iş','#ffcc00');
INSERT INTO sifarisler (sifaris_id,musteri_adi,telefon,unvan,tarix,custom_product_name,aciqlama,status_slug,order_type,en,derinlik,hundurluk,qiymet)
 VALUES ('1234','Leyla Həsənova','+994501234567','Bakı, Yasamal','2026-12-10','Kupe şkaf','yataq otağı','yeni','custom',2400,600,2600,0),
        ('5678','Rauf','+994551112233','Sumqayıt','2026-12-11','Mətbəx','','yeni','custom',3000,600,900,0),
        ('9999','Hazır məhsul alan','','','2026-12-11','Stul','','yeni','ready',0,0,0,50),
        ('7777','Silinmiş','','','2026-12-11','x','','yeni','custom',0,0,0,0);
UPDATE sifarisler SET deleted_at=NOW() WHERE sifaris_id='7777';""")
KEY = 'test-' + uuid.uuid4().hex
cfg = os.path.join(ERP, 'config.local.php'); had = os.path.exists(cfg)
if had: shutil.copy(cfg, cfg + '.bak_test')
open(cfg, 'w').write("<?php return ['DB_HOST'=>'localhost','DB_USER'=>'axt','DB_PASS'=>'pw','DB_NAME'=>'axt','DB_PORT'=>3306,'SKAF_API_KEY'=>'%s'];" % (KEY,))
port = free_port()
ini = os.path.join(tmp, 'php.ini'); open(ini, 'w').write("mysqli.default_socket=%s\nupload_max_filesize=20M\npost_max_size=25M\n" % sock)
web = subprocess.Popen(['php', '-c', ini, '-S', '127.0.0.1:%d' % port, '-t', ERP], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.2)
B = 'http://127.0.0.1:%d/skaf_api.php' % port
def req(path, key=KEY, data=None, method=None, headers=None, raw=False):
    h = dict(headers or {}); 
    if key is not None: h['X-Skaf-Key'] = key
    body = None
    if isinstance(data, dict): body = json.dumps(data).encode(); h['Content-Type'] = 'application/json'
    elif isinstance(data, bytes): body = data
    r = urllib.request.Request(B + path, data=body, headers=h, method=method or ('POST' if body is not None else 'GET'))
    try:
        with urllib.request.urlopen(r, timeout=20) as resp: txt = resp.read(); code = resp.status; hd = dict(resp.headers)
    except urllib.error.HTTPError as e: txt = e.read(); code = e.code; hd = dict(e.headers)
    if raw: return code, txt, hd
    try: return code, json.loads(txt or b'{}'), hd
    except Exception: return code, {'_raw': txt[:300]}, hd
def multipart(fields, fname, content):
    bnd = uuid.uuid4().hex; parts = []
    for k, v in fields.items(): parts.append(('--%s\r\nContent-Disposition: form-data; name="%s"\r\n\r\n%s\r\n' % (bnd, k, v)).encode())
    parts.append(('--%s\r\nContent-Disposition: form-data; name="file"; filename="%s"\r\nContent-Type: application/pdf\r\n\r\n' % (bnd, fname)).encode() + content + b'\r\n')
    parts.append(('--%s--\r\n' % bnd).encode())
    return b''.join(parts), {'Content-Type': 'multipart/form-data; boundary=' + bnd}
try:
    c, d, _ = req('?a=ping', key=None); ok(c == 401 and not d.get('ok'), 'açarsız giriş olmamalıdır')
    c, d, _ = req('?a=ping', key='səhv'.encode('utf-8').decode('latin-1')); ok(c == 401, 'səhv açar qəbul olundu')
    c, d, _ = req('?a=ping'); ok(c == 200 and d.get('ok') and 'gozleyir' in d.get('statuses', {}), 'ping işləmir: %s %s' % (c, d))
    c, d, _ = req('?a=orders'); codes = [o['code'] for o in d.get('orders', [])]
    ok(c == 200 and set(codes) == {'1234', '5678'}, 'ölçü siyahısı səhv (hazır/silinmiş düşməməlidir): %s' % codes)
    o1 = [o for o in d['orders'] if o['code'] == '1234'][0]
    ok(o1['musteri'] == 'Leyla Həsənova' and o1['telefon'].endswith('4567') and o1['olcu_status'] == 'gozleyir' and o1['status'] == 'Yeni iş' and o1['en'] == 2400, 'sifariş sahələri səhv: %s' % o1)
    ids = {o['code']: o['id'] for o in req('?a=orders&f=all')[1]['orders']}
    c, d, _ = req('?a=stat&ids=%d,%d,0,x' % (ids['1234'], ids['5678'])); st = {o['code']: o for o in d.get('orders', [])}
    ok(c == 200 and set(st) == {'1234', '5678'} and st['1234']['status'] and st['1234']['slug'] and 'qiymet' not in st['1234'], 'stat: %s %s' % (c, d))
    c, d, _ = req('?a=stat&ids='); ok(c == 200 and d.get('orders') == [], 'boş stat: %s' % d)
    c, d, _ = req('?a=stat&ids=%d' % ids['1234'], key=None); ok(c == 401, 'stat açarsız oxundu')
    c, d, _ = req('?a=orders&f=all'); ok({'1234', '5678', '9999'} <= {o['code'] for o in d['orders']} and '7777' not in {o['code'] for o in d['orders']}, 'hamısı siyahısı səhv')
    c, d, _ = req('?a=orders&f=all&q=' + urllib.parse.quote('Sumq')); ok([o['code'] for o in d['orders']] == ['5678'], 'axtarış işləmir')
    c, d, _ = req("?a=orders&f=all&q=" + urllib.parse.quote("' OR 1=1 -- ")); ok(c == 200 and d['orders'] == [], 'axtarışda SQL inyeksiyası')
    c, d, _ = req("?a=orders&f=all&q=" + urllib.parse.quote("%' OR '1'='1")); ok(c == 200 and d['orders'] == [], 'axtarışda SQL inyeksiyası (2)')
    oid = o1['id']
    c, d, _ = req('?a=order&id=%d' % oid); ok(c == 200 and d['order']['project'] is None and d['order']['files'] == [], 'boş sifariş detalı səhv')
    c, d, _ = req('?a=order&id=999999'); ok(c == 404, 'olmayan sifariş 404 deyil')
    c, d, _ = req('?a=order&id=0'); ok(c == 404, 'id=0 404 deyil')
    proj = {'id': 'p1', 'customer': {'name': 'Leyla'}, 'cabinets': [{'name': 'Kupe', 'W': 2400}], 'erp': {'id': oid}}
    c, d, _ = req('?a=save', data={'id': oid, 'project': proj, 'summary': {'cabinets': 1, 'parts': 42, 'area': '12,5', 'sheets': 3, 'list': ['Kupe 2400×2600×600']}, 'qiymet': 1850.5, 'olcu_status': 'olculur', 'olcu_tarix': '2026-12-12 15:30', 'by': 'planşet'})
    ok(c == 200 and d.get('ok') and d.get('rev') == 1 and d.get('olcu_status') == 'olculur', 'yadda saxlama səhv: %s %s' % (c, d))
    c, d, _ = req('?a=order&id=%d' % oid); od = d['order']
    ok(od['project'] == proj and od['olcu_status'] == 'olculur' and od['olcu_tarix'].startswith('2026-12-12 15:30') and od['rev'] == 1 and 'planşet' in od['updated_by'], 'yazılan geri oxunmadı: %s' % {k: od[k] for k in ('olcu_status', 'olcu_tarix', 'rev', 'updated_by')})
    c, d, _ = req('?a=save', data={'id': oid, 'olcu_status': 'hazir'}); ok(d.get('rev') == 1 and d.get('olcu_status') == 'hazir', 'yalnız status dəyişəndə rev artmamalı')
    c, d, _ = req('?a=order&id=%d' % oid); ok(d['order']['project'] == proj, 'status dəyişəndə layihə itdi')
    c, d, _ = req('?a=save', data={'id': oid, 'olcu_status': 'yalan'}); c2, d2, _ = req('?a=order&id=%d' % oid); ok(d2['order']['olcu_status'] == 'hazir', 'naməlum status yazıldı')
    c, d, _ = req('?a=orders'); ok('1234' not in [o['code'] for o in d['orders']], 'hazır olan ölçü siyahısında qalıb')
    c, d, _ = req('?a=save', data={'id': 999999, 'olcu_status': 'hazir'}); ok(c == 404, 'olmayan sifarişə yazıldı')
    c, d, _ = req('?a=save', data=b'{bozuq', headers={'Content-Type': 'application/json'}); ok(c == 400, 'bozuq JSON qəbul olundu')
    c, d, _ = req('?a=save', data={'id': oid, 'project': 'mətn'}); ok(c == 400, 'layihə obyekt deyil — qəbul olundu')
    # PDF
    pdf = b'%PDF-1.4\n' + b'x' * 5000 + b'\n%%EOF'
    body, h = multipart({'id': oid, 'kind': 'shop'}, 'Kesim.pdf', pdf); c, d, _ = req('?a=file', data=body, headers=h); ok(c == 200 and d.get('ok') and d.get('file_id'), 'PDF yüklənmədi: %s' % d)
    body, h = multipart({'id': oid, 'kind': 'shop'}, 'x.pdf', b'<?php echo 1;'); c, d, _ = req('?a=file', data=body, headers=h); ok(c == 400 and 'PDF' in d.get('msg', ''), 'PDF olmayan fayl qəbul olundu')
    body, h = multipart({'id': oid, 'kind': 'hack'}, 'x.pdf', pdf); c, d, _ = req('?a=file', data=body, headers=h); ok(c == 400, 'naməlum növ qəbul olundu')
    for i in range(5): body, h = multipart({'id': oid, 'kind': 'asm'}, 'Yigim.pdf', pdf); req('?a=file', data=body, headers=h)
    c, d, _ = req('?a=order&id=%d' % oid); ok(sorted(f['kind'] for f in d['order']['files']) == ['asm', 'shop'], 'fayl siyahısı səhv: %s' % d['order']['files'])
    ok(int(sql("SELECT COUNT(*) FROM axt.skaf_fayllar WHERE novu='asm'").split()[-1]) == 3, 'köhnə PDF-lər silinmədi (3 qalmalı)')
    files = [f for f in os.listdir(os.path.join(ERP, 'uploads', 'skaf')) if f.startswith('%d_' % oid)]
    ok(len(files) == 4 and os.path.exists(os.path.join(ERP, 'uploads', 'skaf', '.htaccess')), 'diskdəki fayllar səhv: %s' % files)
    # CORS
    c, d, hd = req('?a=ping', headers={'Origin': 'https://skaf-sex.web.app'}); ok(hd.get('Access-Control-Allow-Origin') == 'https://skaf-sex.web.app', 'CORS icazəsi yoxdur')
    c, d, hd = req('?a=ping', headers={'Origin': 'https://pis-sayt.com'}); ok('Access-Control-Allow-Origin' not in hd, 'yad sayta CORS icazəsi verildi')
    c, txt, hd = req('?a=ping', key=None, method='OPTIONS', headers={'Origin': 'https://skaf-sex.web.app'}, raw=True); ok(c == 204 and 'X-Skaf-Key' in hd.get('Access-Control-Allow-Headers', ''), 'OPTIONS cavabı səhv: %s' % c)
    # açar yoxdursa
    open(cfg, 'w').write("<?php return ['DB_HOST'=>'localhost','DB_USER'=>'axt','DB_PASS'=>'pw','DB_NAME'=>'axt','DB_PORT'=>3306,'SKAF_API_KEY'=>'qisa'];")
    c, d, _ = req('?a=ping', key='qisa'); ok(c == 401, 'qısa (zəif) açar qəbul olundu')
finally:
    web.terminate(); db.terminate()
    if had: shutil.move(cfg + '.bak_test', cfg)
    else: os.remove(cfg)
    shutil.rmtree(os.path.join(ERP, 'uploads', 'skaf'), ignore_errors=True)
    time.sleep(1); shutil.rmtree(tmp, ignore_errors=True)
print('ERP API: ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
sys.exit(1 if bad else 0)
