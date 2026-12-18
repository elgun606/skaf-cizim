# Qalığın tekstura istiqaməti: teksturalı xəritədən anbara yazılanda istiqamət (↔ uzun / ↕ qısa tərəf) qeyd olunur,
# əl ilə əlavədə seçilir (50×60 — hansı tərəf boyunca), etiketdə və siyahıda görünür; kəsimdə damarlı parça
# qalığa damar istiqamətində qoyulur (↕ qalıqda 90° çevrilmiş), xəritədə qalıq lövhəsinin damar xətləri də elə çəkilir.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ Qalıq teksturası:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    # bütün materiallar teksturalı (damarlı)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400); pg.click('.tpl[data-kind="tvWall"]'); pg.wait_for_timeout(800)
    pg.evaluate("__skaf.S().materials.forEach(m=>m.grain=true)")
    pg.click('[data-tab="xerite"]'); pg.wait_for_timeout(1000)
    pg.locator('[data-act=qReg]').first.click(); pg.wait_for_timeout(400)
    if pg.locator('#dlg').is_visible(): pg.locator('#dlgIn .btn').first.click(); pg.wait_for_timeout(200)
    its = pg.evaluate("__skaf.qr.stock().items")
    ok(its and all(i.get('g') in ('L', 'W') for i in its), 'teksturalı xəritədən yazılan qalıqda istiqamət yoxdur')
    # damar lövhədə üfüqidir: eni hündürlüyündən böyük boş sahə 'L', əksi 'W'
    chk = pg.evaluate("""(()=>{const its=__skaf.qr.stock().items,P=__skaf.P().id;let bad=0;__skaf.map().forEach(l=>l.boards.forEach((b,bi)=>{}));
      return its.filter(i=>{const f=i.pos.split(':').map(Number),w=f[4],h=f[5];return (w>=h?'L':'W')!==i.g;}).map(i=>i.id+' '+i.pos+' '+i.g);})()""")
    ok(not chk, 'istiqamət səhv: ' + ', '.join(chk[:3]))
    lab = pg.evaluate("__skaf.qr.qlabel(__skaf.qr.stock().items[0]).note")
    ok('tekstura' in lab, 'etiketdə tekstura yazılmır: ' + lab)
    # əl ilə əlavə: 500×600, tekstura 500 boyunca → qısa tərəf (W)
    pg.locator('[data-act=qOpen]').first.click(); pg.wait_for_timeout(400)
    pg.locator('details.qbox summary', has_text='Əl ilə').click()
    ok(pg.locator('#qG').input_value() == 'a', 'teksturalı materialda standart istiqamət seçilməyib')
    ok('(standart)' in pg.locator('#qG option[value="a"]').inner_text(), '«(standart)» yazılmayıb')
    pg.fill('#qL', '500'); pg.fill('#qW', '600'); pg.wait_for_timeout(100)
    ok('500 mm' in pg.locator('#qG option[value="a"]').inner_text() and '600 mm' in pg.locator('#qG option[value="b"]').inner_text(), 'seçimdə ölçülər görünmür')
    ok(pg.locator('#qGp svg line').count() > 0, 'tekstura şəkli çəkilmir')
    pg.evaluate("window.print=()=>{}")
    n0 = len(its)
    pg.locator('[data-act=qAdd]').evaluate('e=>e.click()'); pg.wait_for_timeout(800)
    for b in ['Bağla', 'Ləğv']:
        pass
    it = pg.evaluate("__skaf.qr.stock().items.slice(-1)[0]")
    ok(it['L'] == 600 and it['W'] == 500 and it.get('g') == 'W', 'əl ilə əlavədə istiqamət səhv: %s' % json.dumps(it))
    mid = it['mat']; mid_id = it['id']
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    if pg.locator('#dlg').is_visible():
        pg.evaluate("document.querySelectorAll('#dlgIn .btn').forEach(b=>{if(/Bağla|Ləğv/.test(b.textContent))b.click()})"); pg.wait_for_timeout(300)
    if pg.locator('#dlg').is_visible():
        pg.evaluate("document.querySelectorAll('#dlgIn .btn').forEach(b=>{if(/Bağla|Ləğv/.test(b.textContent))b.click()})"); pg.wait_for_timeout(300)
    # yalnız ↕ qalıqlar: kəsimdə parçalar 90° çevrilmiş qoyulur, damar istiqaməti saxlanır
    pg.evaluate("(()=>{const Q=__skaf.qr.stock();Q.items.forEach(i=>{i.g='W';});})()")
    pg.evaluate("newProject()"); pg.wait_for_timeout(500); pg.click('.tpl[data-kind="vanFloat"]'); pg.wait_for_timeout(800)
    pg.click('[data-tab="xerite"]'); pg.wait_for_timeout(1000)
    r = pg.evaluate("""(()=>{const out={q:0,bad:[],okp:0};__skaf.map().forEach(l=>l.boards.forEach(b=>{const full=!b.q;if(b.q)out.q++;
      b.pieces.forEach(p=>{ if(b.q){ if(b.q.g!=='W')out.bad.push('qalıqda g yoxdur'); if(p.r!==1)out.bad.push('↕ qalıqda parça çevrilməyib '+p.n); else out.okp++; } else if(p.r)out.bad.push('tam listdə damarlı parça çevrilib '+p.n); });}));return out;})()""")
    ok(r['q'] > 0, '↕ qalıqlar kəsimdə istifadə olunmadı')
    ok(not r['bad'], '; '.join(r['bad'][:4]))
    ok(pg.locator('#xeriteWrap .xfig.xq pattern line[x1]').count() > 0 and pg.evaluate("[...document.querySelectorAll('#xeriteWrap .xfig.xq pattern line')].every(l=>l.getAttribute('y1')==='0')"), 'qalıq lövhəsində damar xətləri şaquli çəkilməyib')
    ok('↕' in pg.locator('#xeriteWrap .xqinfo').first.inner_text(), 'xəritə yazısında ↕ işarəsi yoxdur')
    # ERP sinxronu (istəyə görə): tekstura ERP-yə gedir və ERP-dən gəlir
    eu, ek = os.environ.get('ERP_URL'), os.environ.get('ERP_KEY')
    if eu and ek:
        pg.evaluate("(c=>localStorage.setItem('skaf.erp',JSON.stringify(c)))(%s)" % json.dumps({'url': eu, 'key': ek}))
        pg.evaluate("__skaf.qsync(true)"); pg.wait_for_timeout(500)
        srv = pg.evaluate("fetch(%s+'/skaf_api.php?a=stok',{headers:{'X-Skaf-Key':%s}}).then(r=>r.json())" % (json.dumps(eu), json.dumps(ek)))
        sid = {i['id']: i for i in srv['items']}
        ok(sid.get(mid_id, {}).get('g') == 'W', 'tekstura ERP-yə yazılmadı: %s' % sid.get(mid_id))
        pg.evaluate("fetch(%s+'/skaf_api.php?a=stok',{method:'POST',headers:{'X-Skaf-Key':%s,'Content-Type':'application/json'},body:JSON.stringify({items:[{id:%s,g:'L',upd:Date.now()+1000}]})}).then(r=>r.json())" % (json.dumps(eu), json.dumps(ek), json.dumps(mid_id)))
        pg.evaluate("__skaf.qsync(true)"); pg.wait_for_timeout(300)
        ok(pg.evaluate("__skaf.qr.stock().items.find(i=>i.id===%s).g" % json.dumps(mid_id)) == 'L', 'ERP-də dəyişən tekstura tətbiqə gəlmədi')
        print('ERP tekstura sinxronu yoxlandı')
    ok(not errs, 'JS səhvi: ' + '; '.join(errs[:3]))
    pg.screenshot(path=os.environ.get('SHOT_DIR', '/tmp') + '/qtex.png', full_page=False)
    br.close()
print('Qalıq teksturası (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
