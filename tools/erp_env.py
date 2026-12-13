# Müvəqqəti ERP mühiti (MariaDB + php -S) testlər üçün: köhnə "sifarisler" cədvəlinin minimal surəti.
import os, time, shutil, subprocess, tempfile, uuid, socket
ERP = os.environ.get('ERP', '/home/claude/axcaerp')
def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p
class Env:
    def __init__(self):
        tmp = tempfile.mkdtemp(prefix='erpt_'); sock = os.path.join(tmp, 'my.sock'); data = os.path.join(tmp, 'data')
        subprocess.run(['mariadb-install-db', '--no-defaults', '--datadir=' + data, '--auth-root-authentication-method=normal', '--user=root'], check=True, capture_output=True)
        db = subprocess.Popen(['mariadbd', '--no-defaults', '--datadir=' + data, '--socket=' + sock, '--skip-networking', '--user=root'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(60):
            if os.path.exists(sock): break
            time.sleep(0.5)
        def sql(q, sock=sock):
            r = subprocess.run(['mariadb', '--no-defaults', '-S', sock, '-uroot', '-e', q], capture_output=True, text=True)
            if r.returncode: print(r.stderr)
            return r.stdout
        sql("""CREATE DATABASE axt CHARACTER SET utf8mb4; CREATE USER 'axt'@'localhost' IDENTIFIED BY 'pw'; GRANT ALL ON axt.* TO 'axt'@'localhost';
        USE axt;
        CREATE TABLE sifarisler (id INT AUTO_INCREMENT PRIMARY KEY, sifaris_id VARCHAR(20), musteri_adi VARCHAR(100), telefon VARCHAR(30), unvan VARCHAR(200), tarix DATE,
         custom_product_name VARCHAR(200), aciqlama TEXT, status_slug VARCHAR(40), order_type VARCHAR(20), en DECIMAL(10,2), derinlik DECIMAL(10,2), hundurluk DECIMAL(10,2),
         qiymet DECIMAL(12,2), miqdar INT DEFAULT 1, satis DECIMAL(12,2) DEFAULT 0, arxiv TINYINT DEFAULT 0, deleted_at DATETIME NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE satis_odenisleri (id INT AUTO_INCREMENT PRIMARY KEY, satis_type VARCHAR(20), satis_id INT, pay_dt DATETIME, mebleg DECIMAL(12,2), method VARCHAR(40), qeyd VARCHAR(255), deleted_at DATETIME NULL);
        CREATE TABLE admin_notifications (id INT AUTO_INCREMENT PRIMARY KEY, type VARCHAR(40), title VARCHAR(200), body TEXT, link VARCHAR(255), to_user_id INT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE hesabat_bolmeleri (id INT AUTO_INCREMENT PRIMARY KEY, ad VARCHAR(80), slug VARCHAR(40), aktiv TINYINT DEFAULT 1);
        INSERT INTO hesabat_bolmeleri (ad, slug) VALUES ('Laminant','laminant'),('MDF','mdf');
        CREATE TABLE hesabatlar (id INT AUTO_INCREMENT PRIMARY KEY, sifaris_id INT, bolme_id INT, user_id INT, data_json MEDIUMTEXT, qeyd TEXT, yaradildi_at DATETIME DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE laminant_kesim_baslik (id INT AUTO_INCREMENT PRIMARY KEY, sifaris_id INT, usta_id INT, qeyd TEXT, hesabat_id INT);
        CREATE TABLE laminant_kesim_detallar (id INT AUTO_INCREMENT PRIMARY KEY, baslik_id INT, laminant_novu VARCHAR(120), en_mm INT, uzun_mm INT, miqdar INT, kenar_band INT, qeyd TEXT, status VARCHAR(20));
        CREATE TABLE mdf_kesim_baslik (id INT AUTO_INCREMENT PRIMARY KEY, sifaris_id INT, usta_id INT, qeyd TEXT, hesabat_id INT);
        CREATE TABLE mdf_kesim_detallar (id INT AUTO_INCREMENT PRIMARY KEY, baslik_id INT, mdf_novu VARCHAR(120), en_mm INT, uzun_mm INT, miqdar INT, kenar_band INT, qeyd TEXT, status VARCHAR(20));
        CREATE TABLE materiallar (id INT AUTO_INCREMENT PRIMARY KEY, ad VARCHAR(120));
        INSERT INTO materiallar (ad) VALUES ('LDSP Ağ'),('MDF fasad (boyalı)');
        CREATE TABLE order_statuses (id INT AUTO_INCREMENT PRIMARY KEY, slug VARCHAR(40), title VARCHAR(80), bg VARCHAR(10));
        INSERT INTO order_statuses (slug,title,bg) VALUES ('yeni','Yeni iş','#ffcc00');
        INSERT INTO sifarisler (sifaris_id,musteri_adi,telefon,unvan,tarix,custom_product_name,aciqlama,status_slug,order_type,en,derinlik,hundurluk,qiymet)
         VALUES ('1234','Leyla Həsənova','+994501234567','Bakı, Yasamal','2026-12-10','Kupe şkaf','yataq otağı','yeni','custom',2400,600,2600,0),
                ('5678','Rauf','+994551112233','Sumqayıt','2026-12-11','Mətbəx','','yeni','custom',3000,600,900,0),
                ('9999','Hazır məhsul alan','','','2026-12-11','Stul','','yeni','ready',0,0,0,50),
                ('7777','Silinmiş','','','2026-12-11','x','','yeni','custom',0,0,0,0);
        UPDATE sifarisler SET deleted_at=NOW() WHERE sifaris_id='7777';""")
        self.KEY = KEY = 'test-' + uuid.uuid4().hex
        cfg = os.path.join(ERP, 'config.local.php'); had = os.path.exists(cfg)
        if had: shutil.copy(cfg, cfg + '.bak_test')
        open(cfg, 'w').write("<?php return ['DB_HOST'=>'localhost','DB_USER'=>'axt','DB_PASS'=>'pw','DB_NAME'=>'axt','DB_PORT'=>3306,'SKAF_API_KEY'=>'%s'];" % (KEY,))
        port = free_port()
        ini = os.path.join(tmp, 'php.ini'); self.sess = os.path.join(tmp, 'sess'); os.makedirs(self.sess, exist_ok=True)
        open(ini, 'w').write("mysqli.default_socket=%s\nupload_max_filesize=20M\npost_max_size=25M\nsession.save_path=%s\n" % (sock, self.sess))
        web = subprocess.Popen(['php', '-c', ini, '-S', '127.0.0.1:%d' % port, '-t', ERP], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(1.2)
        self.B = B = 'http://127.0.0.1:%d/skaf_api.php' % port
        self.sql, self.cfg, self.had, self.web, self.db, self.tmp, self.sock = sql, cfg, had, web, db, tmp, sock
        self.base = 'http://127.0.0.1:%d' % port
        self.ini = ini
    def php(self, code):
        # ERP kodunu CLI-da işlətmək (db.php + kitabxanalar)
        f = os.path.join(self.tmp, 'cli.php'); open(f, 'w').write("<?php chdir(%r); require %r; require_once %r; require_once %r; require_once %r; require_once %r;\n" % (ERP, ERP + '/db.php', ERP + '/inc/dash_lib.php', ERP + '/inc/orders_lib.php', ERP + '/inc/tasks_lib.php', ERP + '/inc/skaf_lib.php') + code)
        r = subprocess.run(['php', '-c', self.ini, f], capture_output=True, text=True, cwd=ERP)
        return r.stdout + r.stderr
    def login(self, uid=1, rol='admin'):
        # ERP-yə daxil olmuş istifadəçinin sessiyası (brauzerə PHPSESSID cookie kimi verilir)
        sid = uuid.uuid4().hex
        open(os.path.join(self.sess, 'sess_' + sid), 'w').write('user_id|i:%d;rol|s:%d:"%s";created_at|i:%d;' % (uid, len(rol), rol, int(time.time())))
        return sid
    def close(self):
        self.web.terminate(); self.db.terminate()
        if self.had: shutil.move(self.cfg + '.bak_test', self.cfg)
        elif os.path.exists(self.cfg): os.remove(self.cfg)
        shutil.rmtree(os.path.join(ERP, 'uploads', 'skaf'), ignore_errors=True)
        time.sleep(1); shutil.rmtree(self.tmp, ignore_errors=True)
