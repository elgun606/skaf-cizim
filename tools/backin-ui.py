# Sərbəst / nümunə şkafı (TV divarı): laminat arxa seçiləndə içəridən — yanların arasına oturur, rəflər qısalır; «arxadan üstə» seçimi köhnə kimi
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ Laminat arxa (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(500)
    pg.click('.tpl[data-kind="tvWall"]'); pg.wait_for_timeout(800)
    st = """(()=>{const c=__skaf.C(),S=__skaf.S(),b=Engine.build(c,S);const g=n=>b.parts.find(p=>p.name===n)||{};
      const bx=p=>p.box?[p.box.x,p.box.y,p.box.z,p.box.sx,p.box.sy,p.box.sz].map(v=>Math.round(v*10)/10):null;
      const ps=b.parts.filter(p=>p.box&&!p.hidden&&!p.noCut);let ov=[];
      for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){const a=ps[i].box,d=ps[j].box;const o=['x','y','z'].map(k=>Math.min(a[k]+a['s'+k],d[k]+d['s'+k])-Math.max(a[k],d[k]));if(o.every(v=>v>0.6))ov.push(ps[i].name+' / '+ps[j].name)}
      return {back:c.back,backIn:c.backIn,W:b.W,D:b.D,pb:bx(g('Penal arxası')),ps:bx(g('Penal sağ yan')),pl:bx(g('Penal sol yan')),pr:bx(g('Penal rəfi 1')),tb:bx(g('Tumba arxası')),ta:bx(g('Tumba arakəsməsi 1')),pa:bx(g('Penal altı')),ov,
        opt:Engine.hasThickBack(c,S)}})()"""
    a0 = pg.evaluate(st)
    lam = pg.evaluate("(()=>{const m=__skaf.S().materials.find(m=>m.t>=16&&m.t<=19&&/ldsp/i.test(m.id));return m&&m.id})()")
    def openBack(nm):
        fid = pg.evaluate("n=>__skaf.C().panels.find(p=>p.name===n).id", nm)
        pg.evaluate("id=>__skaf.openPart('fp:'+id)", fid); pg.wait_for_timeout(500)
        tab = pg.locator('#shPart button:has-text("Material"):visible')
        if tab.count(): tab.first.click(); pg.wait_for_timeout(300)
        pg.evaluate("document.querySelectorAll('#shPart details.mpall').forEach(d=>d.open=true)")
    openBack('Penal arxası')
    ok(pg.locator('select[data-k="fp.mat"]:visible option:checked').inner_text().startswith('Arxa'), 'arxa panelin materialı «Arxa divar» göstərilmir')
    ok(pg.locator('[data-set="c.backIn"]:visible').count() == 0, 'DVP arxada «necə vurulsun» seçimi görünməməlidir')
    pg.select_option('select[data-k="fp.mat"]:visible', lam); pg.wait_for_timeout(600)
    openBack('Penal arxası')
    ok(pg.locator('[data-set="c.backIn"]:visible').count() == 2, 'laminat seçiləndə «necə vurulsun» seçimi görünmür')
    openBack('Tumba arxası'); pg.select_option('select[data-k="fp.mat"]:visible', lam); pg.wait_for_timeout(600)
    openBack('Penal arxası')
    b = pg.evaluate(st)
    ok(b['backIn'] is None, 'standart içəridən olmalıdır: %s' % b['backIn'])
    ok(b['W'] == a0['W'] and b['D'] <= a0['D'], 'ümumi ölçü dəyişdi: %s/%s → %s/%s' % (a0['W'], a0['D'], b['W'], b['D']))
    t = 18
    pb, psd, pl = b['pb'], b['ps'], b['pl']
    ok(abs(pb[0] - (pl[0] + pl[3])) < 1.1 and abs((pb[0] + pb[3]) - psd[0]) < 1.1, 'penal arxası yanların arasında deyil: %s %s %s' % (pb, pl, psd))
    ok(abs(pb[2] - psd[2]) < 0.6, 'arxa yanların arxa kənarı ilə bərabər olmalıdır: %s %s' % (pb, psd))
    ok(b['pr'][2] >= pb[2] + pb[5] - 0.5, 'rəf arxaya girir: %s %s' % (b['pr'], pb))
    
    ok(b['ta'][2] >= b['tb'][2] + b['tb'][5] - 0.5, 'tumba arakəsməsi arxaya girir: %s %s' % (b['ta'], b['tb']))
    ok(not b['ov'], 'detallar üst-üstə düşür: %s' % b['ov'][:6])
    pg.screenshot(path=SHOT + '/backin-1.png')
    pg.click('[data-set="c.backIn"][data-v="0"]:visible'); pg.wait_for_timeout(500)
    c = pg.evaluate(st)
    ok(c['backIn'] is False and c['pb'][3] > b['pb'][3] + 20, '«arxadan üstə» işləmir: %s' % c)
    pg.click('[data-set="c.backIn"][data-v="1"]:visible'); pg.wait_for_timeout(500)
    d = pg.evaluate(st); ok(d['pb'] == b['pb'], 'içəridən qayıtmadı: %s' % d['pb'])
    ok(not errs, 'JS xətaları: %s' % errs)
    br.close()
print('Laminat arxa içəridən: ' + ('OK' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
