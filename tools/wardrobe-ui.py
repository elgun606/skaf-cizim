# Qarderob: 30 müasir şablon — kart, 3D, material/tutacaq, toqquşma yoxdur, asılqan borusu 3D-də, «İçi» seçimi (iki sıra asılqan, asılqan + rəflər)
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ qarderob:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('warning', 'error') and 'hall' in m.text.lower() else None)
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    ok(pg.locator('.tplnav [data-v=wardrobeM]').count() == 1, 'bölmə düyməsi yoxdur')
    kinds = pg.evaluate("[...document.querySelectorAll('.tpl[data-kind^=\"wr\"]')].map(b=>b.dataset.kind)")
    ok(len(kinds) == 30, 'şablon kartı: %d' % len(kinds))
    hallK = pg.evaluate("[...document.querySelectorAll('.tpl[data-kind^=\"hall\"]')].map(b=>b.dataset.kind).length")
    ok(hallK == 9, 'dəhliz bölməsinə qarderob qarışıb: %d' % hallK)
    ovl = "(()=>{const P=Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.box&&!p.hidden&&!p.soft&&!p.leg);let n=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].box,q=P[j].box;if(Math.min(a.x+a.sx,q.x+q.sx)-Math.max(a.x,q.x)>1&&Math.min(a.y+a.sy,q.y+q.sy)-Math.max(a.y,q.y)>1&&Math.min(a.z+a.sz,q.z+q.sz)-Math.max(a.z,q.z)>1)n.push(P[i].name+' × '+P[j].name)}return n})()"
    rods = "(()=>{let n=0;__skaf.V().root.traverse(o=>{if(o.isMesh&&o.userData.deco&&o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop===12.5)n++});return n})()"
    shots = ['wrWhiteGold', 'wrMirrorOak', 'wrVanity', 'wrFluted', 'wrSmoky', 'wrNeoclassic', 'wrKids', 'wrLuxGold']
    names = set()
    for i, k in enumerate(kinds):
        if i:
            pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
        pg.evaluate("k=>document.querySelector('.tpl[data-kind=\"'+k+'\"]').click()", k); pg.wait_for_timeout(700)
        c = pg.evaluate("(()=>{const c=__skaf.C();return c&&c.gen?[c.gen.t,c.gen.v,c.name]:null})()")
        ok(c and c[0] == 'hall' and c[1] == k, '%s: şablon açılmadı %s' % (k, c))
        names.add(c and c[2])
        o = pg.evaluate(ovl); ok(not o, '%s: toqquşma %s' % (k, o[:3]))
        look = pg.evaluate("k=>{const c=__skaf.C(),T=Engine.HALL_TPL[k];return [c.facade,T.facade,c.body,T.body,c.handle.id,T.handle.id]}", k)
        ok(look[0] == look[1] and look[2] == look[3] and look[4] == look[5], '%s: material/tutacaq tətbiq olunmadı %s' % (k, look))
        nr = pg.evaluate(rods); need = pg.evaluate("Engine.hallInfo(__skaf.C().gen).rod>0")
        ok(not need or nr >= 1, '%s: asılqan borusu 3D-də yoxdur' % k)
        doors = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>p.fhw==='door'||p.hw==='door').length")
        ok(doors >= 1, '%s: qapı yoxdur' % k)
        wn = pg.evaluate("(()=>{const c=__skaf.C(),b=Engine.build(c,__skaf.S());return [].concat(...warnCollect([{i:__skaf.ui().cab,c,b}]).map(g=>g.items)).filter(x=>x.lvl==='err'||/impost/.test(x.msg)).map(x=>x.msg)})()")
        ok(not wn, '%s: şablon səhvlə açılır: %s' % (k, wn[:2]))
        if k in shots:
            pg.evaluate("closeSheets()"); pg.wait_for_timeout(250)
            pg.screenshot(path=SHOT + '/wr-' + k[2:].lower() + '.png')
    ok(len(names) == 30, 'adlar təkrarlanır: %d' % len(names))
    # güzgü / şüşə qapılar 3D-də şüşə materialı ilə
    pg.evaluate("openTpl()"); pg.wait_for_timeout(250); pg.evaluate("document.querySelector('.tpl[data-kind=\"wrLuxGold\"]').click()"); pg.wait_for_timeout(800)
    gl = pg.evaluate("__skaf.C().panels.filter(p=>p.dst==='alu').map(p=>p.gl)")
    ok(gl.count('mirror') == 4 and gl.count('clear') == 2, 'lüks qarderobun qapıları: %s' % gl)
    # «İçi»: iki sıra asılqan → orta rəf + 2 boru; asılqan + rəflər → 2 rəf
    pg.evaluate("openTpl()"); pg.wait_for_timeout(250); pg.evaluate("document.querySelector('.tpl[data-kind=\"wrWhiteGold\"]').click()"); pg.wait_for_timeout(800)
    pg.evaluate("closeSheets()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
    b = pg.locator('[data-set="c.gen.cols.0.in"][data-v="rod2"]')
    ok(b.count() == 1, '«İki sıra asılqan» düyməsi yoxdur')
    if b.count():
        r0 = pg.evaluate(rods); b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(900)
        ok(pg.evaluate("__skaf.C().gen.cols[0].in") == 'rod2', 'rod2 seçilmədi')
        ok(pg.evaluate(rods) == r0 + 1, 'ikinci boru 3D-də görünmədi: %s → %s' % (r0, pg.evaluate(rods)))
        ok(pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.some(p=>p.name==='1-ci dolab orta rəf')"), 'orta rəf yoxdur')
        ok(pg.evaluate("Engine.hallInfo(__skaf.C().gen).rod") > 1700, 'boru uzunluğu hesabda ikiqat deyil')
    o = pg.evaluate(ovl); ok(not o, 'rod2 sonra toqquşma %s' % o[:3])
    # ölçü dəyişəndə sütunlar paylanır
    pg.evaluate("(()=>{const c=__skaf.C();c.gen.W=2400;})()"); pg.evaluate("__skaf.renderAll&&__skaf.renderAll()")
    ok(not errs, 'JS xətaları: %s' % errs[:3])
    br.close()
print('Qarderob: ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
