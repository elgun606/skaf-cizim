# Penala siyirmə: TV divarı, simmetrik TV divarı, moydadır, trümo, çamaşırxana — panelde «Altında siyirmə» düyməsi, basanda siyirmələr qurulur, hündürlük dəyişir, toqquşma yoxdur
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ penal siyirmə:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    ovl = "(()=>{const P=Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.box&&!p.hidden&&!p.soft&&!p.leg&&p.mat!=='back'&&!/arxa/i.test(p.name));let n=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){if(!/siyirmə|ara panel/.test(P[i].name+P[j].name))continue;const a=P[i].box,q=P[j].box;if(Math.min(a.x+a.sx,q.x+q.sx)-Math.max(a.x,q.x)>1&&Math.min(a.y+a.sy,q.y+q.sy)-Math.max(a.y,q.y)>1&&Math.min(a.z+a.sz,q.z+q.sz)-Math.max(a.z,q.z)>1)n.push(P[i].name+' × '+P[j].name)}return n})()"
    ndr = "(()=>(__skaf.C().panels||[]).filter(f=>f.hw==='drawer'&&/^(Penal|Sol dolab|Sağ dolab): siyirmə/.test(f.name)).length)()"
    for k, per in [('tvWall', 1), ('tvSym', 2), ('vanTallL', 1), ('truTallMirror', 1), ('lauSideL', 1)]:
        pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
        pg.evaluate("k=>document.querySelector('.tpl[data-kind=\"'+k+'\"]').click()", k); pg.wait_for_timeout(800)
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
        pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
        ok(pg.evaluate(ndr) == 0, '%s: standartda siyirmə olmamalıdır' % k)
        if k == 'lauSideL':   # bu şablonda penal yoxdur — əvvəlcə açılır
            t = pg.locator('[data-set="c.gen.tall"][data-v="R"]'); ok(t.count() == 1, 'çamaşırxana: penal düyməsi yoxdur')
            if t.count(): t.first.scroll_into_view_if_needed(); t.first.click(); pg.wait_for_timeout(900)
            pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
            q = pg.locator('[data-set="c.gen.tdo"][data-v="none"]'); ok(q.count() == 1, 'çamaşırxana: penal qapısı seçimi yoxdur')
        b = pg.locator('[data-set="c.gen.pdn"][data-v="2"]')
        ok(b.count() == 1, '%s: «Altında siyirmə» düyməsi yoxdur (%d)' % (k, b.count()))
        if not b.count(): continue
        ok(pg.locator('[data-set="c.gen.pdn"][data-v="0"]').first.inner_text().find('standart') >= 0, '%s: 0 — «standart» yazılmayıb' % k)
        b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(900)
        ok(pg.evaluate("__skaf.C().gen.pdn") == 2, '%s: pdn seçilmədi' % k)
        ok(pg.evaluate(ndr) == 2 * per, '%s: siyirmə sayı %d ≠ %d' % (k, pg.evaluate(ndr), 2 * per))
        h = pg.locator('#in-c-gen-pdh')
        ok(h.count() == 1, '%s: siyirmə hündürlüyü sahəsi yoxdur' % k)
        if h.count():
            h.first.scroll_into_view_if_needed(); h.first.fill('260'); h.first.press('Enter'); pg.wait_for_timeout(900)
            fh = pg.evaluate("(()=>{const f=(__skaf.C().panels||[]).find(f=>f.hw==='drawer'&&/: siyirmə/.test(f.name)&&/^(Penal|Sol dolab)/.test(f.name));return f?f.h:0})()")
            ok(abs(fh - 257) < 2, '%s: hündürlük tətbiq olunmadı (%s)' % (k, fh))
        o = pg.evaluate(ovl); ok(not o, '%s: toqquşma %s' % (k, o[:3]))
        ok('siyirmə' in pg.evaluate("JSON.stringify(Engine.cutList({cabinets:[__skaf.C()]},__skaf.S()).groups.map(g=>g.rows.map(r=>r.name)))"), '%s: kəsim siyahısında siyirmə yoxdur' % k)
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(300)
        pg.screenshot(path=SHOT + '/pendrw-' + k + '.png')
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('Penal siyirmə testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
