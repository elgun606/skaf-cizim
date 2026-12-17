# Kəsimdə əvvəl anbardakı qalıqlar: başqa sifarişin qalıqları xəritədə «♻ Qalıq» lövhəsi olur, parçalar oraya sığır,
# qalanı tam listlərə; hər detal bir dəfə; «✓ Kəsildi» qalığı anbardan çıxarır (bu sifarişdə qalır, başqasına getmir);
# seçim (standart: açıq) bağlananda yalnız tam listlər; əl ilə düzəliş, etiketlər, PDF.
# ERP_URL və ERP_KEY verilsə: anbar ERP ilə sinxron (skaf_api.php?a=stok) da yoxlanır.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ Əvvəl qalıqlar:', m)
CHECK = """(()=>{const L=__skaf.map(),A=__skaf.calc(),out={q:0,full:0,err:[]};
 L.forEach((l,gi)=>{const g=A.cut.groups[gi],over=new Set(l.over.map(o=>o.no)),cnt={};
  l.boards.forEach(b=>{const bw=b.q?b.q.L:l.mat.L,bh=b.q?b.q.W:l.mat.W; if(b.q)out.q++;else out.full++;
   b.pieces.forEach((p,i)=>{(cnt[p.n]=cnt[p.n]||[]).push(p.k); if(p.x<-0.01||p.y<-0.01||p.x+p.w>bw+0.01||p.y+p.h>bh+0.01)out.err.push('sərhəddən çıxır '+p.n);
    b.pieces.forEach((o,j)=>{if(j>i&&p.x<o.x+o.w-0.01&&p.x+p.w>o.x+0.01&&p.y<o.y+o.h-0.01&&p.y+p.h>o.y+0.01)out.err.push('üst-üstə '+p.n+'/'+o.n);});});});
  g.rows.forEach(r=>{if(over.has(r.no))return;const ks=(cnt[r.no]||[]).slice().sort((a,b)=>a-b);
   if(ks.length!==r.qty)out.err.push('№'+r.no+' say '+ks.length+'/'+r.qty); else if(ks.some((k,i)=>k!==i))out.err.push('№'+r.no+' k təkrarlanır '+ks);});});
 return out;})()"""
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}, accept_downloads=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    # 1) birinci sifariş: qalıqlar anbara
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400); pg.click('.tpl[data-kind="tvWall"]'); pg.wait_for_timeout(800)
    pg.click('[data-tab="xerite"]'); pg.wait_for_timeout(1000)
    ok(pg.locator('#xQf').input_value() == '1', 'standart seçim «əvvəl qalıqlardan kəs» deyil')
    ok('(standart)' in pg.locator('#xQf option[value="1"]').inner_text(), 'seçimdə «(standart)» yazılmayıb')
    pg.locator('[data-act=qReg]').first.click(); pg.wait_for_timeout(400)
    if pg.locator('#dlg').is_visible(): pg.locator('#dlgIn .btn').first.click(); pg.wait_for_timeout(200)
    pid1 = pg.evaluate("__skaf.P().id"); n1 = pg.evaluate("__skaf.qr.stock().items.length")
    ok(n1 > 0, 'birinci sifarişin qalıqları anbara yazılmadı')
    ok(pg.evaluate(CHECK)['q'] == 0, 'sifariş öz qalığından istifadə edir')
    # 2) ikinci sifariş: parçalar əvvəl qalıqlara
    pg.evaluate("newProject()"); pg.wait_for_timeout(500); pg.click('.tpl[data-kind="vanFloat"]'); pg.wait_for_timeout(800)
    pg.click('[data-tab="xerite"]'); pg.wait_for_timeout(1000)
    r = pg.evaluate(CHECK)
    ok(r['q'] > 0, 'ikinci sifariş anbardakı qalıqlardan istifadə etmədi')
    ok(not r['err'], 'xəritə səhvi: ' + '; '.join(r['err'][:4]))
    ok(pg.locator('#xeriteWrap .xfig.xq').count() == r['q'], 'qalıq lövhəsi ekranda yaşıl görünmür')
    ok('Qalıq Q-' in pg.locator('#xeriteWrap').inner_text() and pg.locator('#xeriteWrap .xqinfo').count() > 0, 'xəritədə «Anbardan qalıq istifadə olunur» yazısı yoxdur')
    ids = pg.evaluate("__skaf.map().flatMap(l=>l.boards.filter(b=>b.q).map(b=>b.q.id))")
    ok(all(pg.evaluate("(id=>{const i=__skaf.qr.stock().items.find(x=>x.id===id);return !!i&&i.pid!==__skaf.P().id&&!i.used})('%s')" % i) for i in ids), 'xəritədəki qalıq anbarda yoxdur və ya istifadə olunub')
    full_on = r['full']
    labs = pg.evaluate("__skaf.qr.cutLabels().map(x=>x.sheet)")
    ok(any(s.startswith('Qalıq Q-') for s in labs), 'etiketdə «Qalıq Q-…» yazılmır')
    pages = pg.evaluate("__skaf.mapPages().then(a=>a.length)")
    ok(pages >= 1, 'xəritə PDF yaranmadı')
    # seçim bağlı: yalnız tam listlər
    pg.select_option('#xQf', '0'); pg.wait_for_timeout(700)
    r0 = pg.evaluate(CHECK)
    ok(r0['q'] == 0 and not r0['err'], 'seçim bağlı olanda qalıq lövhəsi qaldı')
    ok(full_on <= r0['full'], 'qalıqlarla tam list sayı artıb: %d > %d' % (full_on, r0['full']))
    pg.select_option('#xQf', '1'); pg.wait_for_timeout(700)
    ok(pg.evaluate(CHECK)['q'] == r['q'], 'seçim açılanda qalıqlar qayıtmadı')
    # «Kəsildi»: anbardan çıxır, bu sifarişdə qalır
    while pg.locator('#xeriteWrap [data-act=qMapUse]').count():
        pg.locator('#xeriteWrap [data-act=qMapUse]').first.evaluate('e=>e.click()'); pg.wait_for_timeout(500)
    st = pg.evaluate("(ids=>ids.map(id=>__skaf.qr.stock().items.find(x=>x.id===id)))(%s)" % json.dumps(ids))
    ok(all(i.get('used') and i.get('usedBy') == pg.evaluate("__skaf.P().id") for i in st), '«Kəsildi» qalığı anbardan çıxarmadı')
    ok(pg.evaluate(CHECK)['q'] == r['q'], 'çıxarılan qalıq bu sifarişin xəritəsindən itdi')
    ok(pg.locator('#xeriteWrap .xqok').count() > 0, '«anbardan çıxarılıb» yazısı yoxdur')
    # əl ilə düzəliş: qalıq lövhəsindəki parça sürüşdürülür, sonra ölçü dəyişir — qalıq lövhəsi qalır
    pg.evaluate("(()=>{const L=__skaf.map();const l=L.find(x=>x.boards.some(b=>b.q));l.manual=true;localStorage.setItem('skaf.map.'+__skaf.P().id,JSON.stringify({[l.mat.id]:l.boards}));})()")
    pg.evaluate("(()=>{const c=__skaf.C();if(c.gen){c.gen.W=(+c.gen.W||900)+20;}else{c.W+=20;}__skaf.regen&&__skaf.regen(true);})()"); pg.wait_for_timeout(600)
    pg.evaluate("__skaf.renderAll()"); pg.click('[data-tab="xerite"]'); pg.wait_for_timeout(800)
    r2 = pg.evaluate(CHECK)
    ok(not r2['err'], 'əl ilə düzəlişdən sonra xəritə səhvi: ' + '; '.join(r2['err'][:4]))
    ok(r2['q'] > 0, 'əl ilə düzəlişdən sonra qalıq lövhəsi itdi')
    # 3) üçüncü sifariş: başqa sifarişə çıxarılmış qalıq istifadə olunmur
    pg.evaluate("newProject()"); pg.wait_for_timeout(500); pg.click('.tpl[data-kind="vanFloat"]'); pg.wait_for_timeout(800)
    pg.click('[data-tab="xerite"]'); pg.wait_for_timeout(800)
    ids3 = pg.evaluate("__skaf.map().flatMap(l=>l.boards.filter(b=>b.q).map(b=>b.q.id))")
    ok(not (set(ids3) & set(ids)), 'başqa sifarişdə istifadə olunan qalıq yenidən verildi: ' + ','.join(set(ids3) & set(ids)))
    ok(not pg.evaluate(CHECK)['err'], 'üçüncü sifarişin xəritəsi səhvdir')
    # anbar pəncərəsi: ayarlarda da seçim
    pg.locator('[data-act=qOpen]').first.click(); pg.wait_for_timeout(400)
    ok(pg.locator('#qFirst').count() == 1 and pg.locator('#qFirst').input_value() == '1', 'anbar ayarlarında «əvvəl qalıqlar» seçimi yoxdur')
    pg.locator('#dlgIn .btn.pri', has_text='Bağla').evaluate('e=>e.click()'); pg.wait_for_timeout(200)
    # 4) ERP sinxronu (istəyə görə)
    eu, ek = os.environ.get('ERP_URL'), os.environ.get('ERP_KEY')
    if eu and ek:
        pg.evaluate("(c=>localStorage.setItem('skaf.erp',JSON.stringify(c)))(%s)" % json.dumps({'url': eu, 'key': ek}))
        erpk = pg.evaluate("Object.keys(localStorage).find(k=>/erp/i.test(k))")
        pg.evaluate("(async()=>{})()")
        ch = pg.evaluate("__skaf.qsync(true)"); pg.wait_for_timeout(500)
        srv = pg.evaluate("fetch(%s+'/skaf_api.php?a=stok',{headers:{'X-Skaf-Key':%s}}).then(r=>r.json())" % (json.dumps(eu), json.dumps(ek)))
        sid = {i['id']: i for i in srv['items']}
        loc = pg.evaluate("__skaf.qr.stock().items")
        ok(all(i['id'] in sid for i in loc if i.get('kind') != 'detal'), 'yerli qalıqlar ERP-yə yazılmadı')
        ok(all(bool(sid[i]['used']) and sid[i]['usedBy'] for i in ids), 'istifadə olunan qalıq ERP-də çıxarılmayıb')
        ok(any(i.get('kind') == 'detal' for i in loc) == any(i['kind'] == 'detal' for i in srv['items']), 'ERP-dəki hazır detallar tətbiqə gəlmədi')
        # ERP-də dəyişiklik → tətbiqə gəlir
        q0 = [i for i in loc if i.get('kind') != 'detal' and not i.get('used')][0]['id']
        pg.evaluate("fetch(%s+'/skaf_api.php?a=stok',{method:'POST',headers:{'X-Skaf-Key':%s,'Content-Type':'application/json'},body:JSON.stringify({items:[{id:%s,used:'2026-12-18',upd:Date.now()+1000}]})}).then(r=>r.json())" % (json.dumps(eu), json.dumps(ek), json.dumps(q0)))
        pg.evaluate("__skaf.qsync(true)"); pg.wait_for_timeout(300)
        ok(pg.evaluate("!!__skaf.qr.stock().items.find(i=>i.id===%s).used" % json.dumps(q0)), 'ERP-də istifadə olunan qalıq tətbiqdə çıxmadı')
        print('ERP sinxronu yoxlandı:', len(srv['items']), 'sətir')
    ok(not errs, 'JS səhvi: ' + '; '.join(errs[:3]))
    pg.screenshot(path=os.environ.get('SHOT_DIR', '/tmp') + '/qfirst.png', full_page=False)
    br.close()
print('Əvvəl qalıqlar (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
