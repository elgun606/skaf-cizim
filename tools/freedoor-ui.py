# Sərbəst konstruksiyada (TV divarı və s.) qapılar 3D-də açılır: 2 dəfə toxunanda, «Açıq» rejimində; yuxarı / aşağı açılan, şüşə, siyirmə fasadı
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ sərbəst qapılar 3D (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400); pg.click('.tpl[data-kind="tvSym"]'); pg.wait_for_timeout(800)
    pg.select_option('select[data-k="c.gen.dr.l.s"]', 'glass'); pg.wait_for_timeout(400)
    pg.select_option('select[data-k="c.gen.dr.b0.o"]', 'down'); pg.wait_for_timeout(400)
    pg.select_option('select[data-k="c.gen.dr.b1.s"]', 'alu'); pg.wait_for_timeout(400)
    pg.wait_for_timeout(1500)
    info = "(()=>{const V=__skaf.V();return V.dyn.filter(d=>d.k==='door'||d.k==='drawer').map(d=>({k:d.k,lift:!!d.lift,down:!!d.down,key:d.pkey||''}))})()"
    d = pg.evaluate(info)
    keys = pg.evaluate("__skaf.C().panels.filter(p=>p.hw==='door').length")
    ok(len([x for x in d if x['k'] == 'door']) == keys, '3D-də açılan qapı sayı %s ≠ %s' % (len(d), keys))
    ok(sum(1 for x in d if x['lift']) == 2, 'üst dolabın qapıları yuxarı açılmır: %s' % d)
    ok(sum(1 for x in d if x['down']) == 1, 'aşağı açılan qapı yoxdur: %s' % d)
    # «Açıq» rejimi — hamısı açılır
    pg.click('button[data-door="open"]'); pg.wait_for_timeout(1800)
    r = pg.evaluate("(()=>{const V=__skaf.V();return V.dyn.filter(d=>d.k==='door').map(d=>[Math.round(d.o.rotation.x*100)/100,Math.round(d.o.rotation.y*100)/100])})()")
    ok(all(abs(a) > 1 or abs(b) > 1 for a, b in r), 'Açıq rejimində bəzi qapılar açılmadı: %s' % r)
    pg.screenshot(path=SHOT + '/freedoor-open.png')
    pg.click('button[data-door="closed"]'); pg.wait_for_timeout(1800)
    r = pg.evaluate("(()=>{const V=__skaf.V();return V.dyn.filter(d=>d.k==='door').map(d=>Math.abs(d.o.rotation.x)+Math.abs(d.o.rotation.y))})()")
    ok(max(r) < 0.05, 'Bağlı rejimində qapılar bağlanmadı: %s' % max(r))
    # bir qapıya toxunmaq (dynToggle) — yalnız o açılır
    t = pg.evaluate("""(()=>{const V=__skaf.V();const d=V.dyn.find(q=>q.k==='door'&&!q.lift&&!q.down);let m=null;d.o.traverse(o=>{if(!m&&o.isMesh)m=o});dynToggle(m);return V.dyn.indexOf(d)})()""")
    pg.wait_for_timeout(1500)
    r = pg.evaluate("(()=>{const V=__skaf.V();return V.dyn.filter(d=>d.k==='door').map(d=>Math.abs(d.o.rotation.y)+Math.abs(d.o.rotation.x))})()")
    ok(sum(1 for x in r if x > 1) == 1, 'toxunanda bir qapı açılmalıdır: %s' % r)
    # siyirmə fasadı (sərbəst panel) önə çəkilir
    pg.evaluate("""(()=>{const c=__skaf.C(),q=c.panels.find(p=>p.name==='Tumba qapısı 3');q.hw='drawer';q.sl=400;c.gen.edited=true;mark3D();__skaf.renderAll();})()"""); pg.wait_for_timeout(1500)
    pg.click('button[data-door="open"]'); pg.wait_for_timeout(1800)
    z = pg.evaluate("(()=>{const V=__skaf.V();return V.dyn.filter(d=>d.k==='drawer').map(d=>d.o.position.z)})()")
    ok(len(z) >= 1 and all(v > 100 for v in z), 'siyirmə fasadı çəkilmədi: %s' % z)
    br.close()
ok(not errs, 'JS xətaları: ' + str(errs[:3]))
print('sərbəst qapılar 3D (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
