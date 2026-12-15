# TV divarı: vitrin və penal «ayrıca» / «bitişik (ortaq yan)» — bitişikdə bir yan azalır, en dəyişmir, hissələr və qapılar üst-üstə düşmür
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ Bitişik yığım (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(500)
    pg.click('.tpl[data-kind="tvWall"]'); pg.wait_for_timeout(800)
    st = """(()=>{const c=__skaf.C(),S=__skaf.S(),b=Engine.build(c,S);const ps=c.panels;
      const sides=ps.filter(p=>p.orient==='side'&&/^(Vitrin|Penal)/.test(p.name));
      const fr=ps.filter(p=>/qapısı/.test(p.name)&&/^(Vitrin|Penal)/.test(p.name));
      // qapıların üfüqi kəsişməsi (eyni hündürlükdə)
      let ov=0;for(let i=0;i<fr.length;i++)for(let j=i+1;j<fr.length;j++){const a=fr[i],d=fr[j];const ax=(a.x||0),dx=(d.x||0);
        const hx=Math.min(ax+a.w/2,dx+d.w/2)-Math.max(ax-a.w/2,dx-d.w/2);const ay0=a.y||0,dy0=d.y||0;const hy=Math.min(ay0+a.h,dy0+d.h)-Math.max(ay0,dy0);if(hx>0.5&&hy>0.5)ov++;}
      const ins=ps.filter(p=>/^Penal (altı|üstü)/.test(p.name)).map(p=>[p.x,p.w]);
      const sh=ps.filter(p=>/ortaq yan/.test(p.name)).map(p=>p.x);
      return {W:b.W,share:!!c.gen.share,sides:sides.length,names:sides.map(p=>p.name),ov,ins,sh,fr:fr.map(p=>[p.name,p.x,p.w]),parts:b.parts?b.parts.length:0}})()"""
    a = pg.evaluate(st)
    ok(not a['share'] and a['sides'] == 4 and not a['sh'], 'standart ayrıca olmalıdır: %s' % a)
    ok(pg.locator('[data-set="c.gen.share"]').count() == 2, 'bitişik seçimi görünmür')
    pg.click('[data-set="c.gen.share"][data-v="1"]'); pg.wait_for_timeout(500)
    b = pg.evaluate(st)
    ok(b['share'] and b['sides'] == 3 and len(b['sh']) == 1, 'bitişikdə yan sayı 3 və 1 ortaq yan olmalıdır: %s' % b)
    ok(b['W'] == a['W'], 'ümumi en dəyişdi: %s → %s' % (a['W'], b['W']))
    ok(b['ov'] == 0 and a['ov'] == 0, 'qapılar üst-üstə düşür: %s / %s' % (a['ov'], b['ov']))
    # penal içi ortaq yandan başlamalıdır
    sx = b['sh'][0]; t = 18
    for x, w in b['ins']: ok(abs((x - w / 2) - (sx + t / 2)) < 0.6 or abs((x + w / 2) - (sx - t / 2)) < 0.6, 'penal içi ortaq yana dəymir: x=%s w=%s sh=%s' % (x, w, sx))
    pg.screenshot(path=SHOT + '/tvshare-1.png')
    pg.click('[data-set="c.gen.side"][data-v="L"]'); pg.wait_for_timeout(400)
    c = pg.evaluate(st); ok(c['sides'] == 3 and c['ov'] == 0 and c['W'] == a['W'], 'sol tərəfdə bitişik: %s' % c)
    pg.click('[data-set="c.gen.share"][data-v="0"]'); pg.wait_for_timeout(400)
    d = pg.evaluate(st); ok(d['sides'] == 4 and not d['sh'], 'ayrıcaya qayıtmadı: %s' % d)
    # bir hissə söndürüləndə seçim gizlənir
    pg.click('[data-toggle="c.gen.col"]'); pg.wait_for_timeout(400)
    ok(pg.locator('[data-set="c.gen.share"]').count() == 0, 'penal yoxkən seçim görünür')
    ok(not errs, 'JS xətaları: %s' % errs)
    br.close()
print('TV bitişik yığım: ' + ('OK' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
