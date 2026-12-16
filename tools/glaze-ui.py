# Qapıya güzgü (çöldə / içəridə) və pəncərə (şüşə / güzgü) — brauzer: qapı redaktoru, 3D, Qapılar rejimi, sərbəst panel qapısı
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ güzgü/şüşə (brauzer):', m)
G4 = """(k=>{const V=__skaf.V();V.scene.updateMatrixWorld(true);const r={m:0,fr:0,z:[]};V.scene.traverse(o=>{if(!o.isMesh||o.userData.pkey!==k)return;const p=o.geometry&&o.geometry.parameters;
  if(p&&p.depth===4){r.m++;const w=new THREE.Vector3();o.getWorldPosition(w);r.z.push(Math.round(w.z));}else if(o.geometry&&o.geometry.attributes&&o.geometry.attributes.position)r.fr++;});return JSON.stringify(r)})"""
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1400, 1000, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("(()=>{const S=__skaf.S();__skaf.P().cabinets=[Engine.newCabinet('hinged',S)];__skaf.ui().cab=0;__skaf.renderAll()})()"); pg.wait_for_timeout(500)
        pg.evaluate("setTab('3d')"); pg.wait_for_timeout(2500)
        key = pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.find(p=>p.group==='door').key")
        mod = lambda: json.loads(pg.evaluate("JSON.stringify((__skaf.C().mods||{})['%s']||{})" % key))
        g3 = lambda: json.loads(pg.evaluate(G4 + "('%s')" % key))
        pg.evaluate("openPart('%s')" % key); pg.wait_for_timeout(800)
        ok(pg.locator('#partBody [data-act=ptab][data-v="Güzgü/şüşə"]').count() == 1, tag + 'qapı redaktorunda «Güzgü/şüşə» bölməsi yoxdur')
        pg.locator('#partBody [data-act=ptab][data-v="Güzgü/şüşə"]').click(); pg.wait_for_timeout(300)
        def click(sel):
            b = pg.locator(sel); ok(b.count() >= 1, tag + 'düymə yoxdur: ' + sel)
            if b.count(): b.first.scroll_into_view_if_needed(); b.first.click(); pg.wait_for_timeout(900)
        ok(pg.locator('#partBody [data-set="pm.gz"]').count() == 3 and pg.locator('#partBody [data-set="pm.gz"][data-v=""][aria-pressed=true]').count() == 1, tag + '«Güzgü / şüşə» seçimi yoxdur və ya standart «Yoxdur» seçilməyib')
        click('#partBody [data-set="pm.gz"][data-v="mir"]')
        ok(mod().get('gz') == 'mir', tag + 'güzgü seçilmədi')
        ok(pg.locator('#partBody [data-set="pm.gzs"][data-v="out"][aria-pressed=true]').count() == 1, tag + 'standart «Çöldə» seçilməyib')
        r = g3(); ok(r['m'] == 1, tag + '3D-də güzgü yoxdur: ' + str(r))
        zo = r['z'][0] if r['z'] else 0
        click('#partBody [data-set="pm.gzs"][data-v="in"]')
        r = g3(); ok(mod().get('gzs') == 'in' and r['m'] == 1 and r['z'] and r['z'][0] < zo - 10, tag + 'içəridə güzgü 3D-də arxaya keçmədi: ' + str(r) + ' ' + str(zo))
        ok(pg.locator('#partBody [data-set="pm.gzm"][data-v="60"][aria-pressed=true]').count() == 1, tag + 'içəridə standart 60 mm seçilməyib')
        inp = pg.locator('#in-pm-gzm'); ok(inp.count() == 1, tag + 'öz ölçü sahəsi yoxdur')
        if inp.count(): inp.scroll_into_view_if_needed(); inp.fill('80'); inp.press('Enter'); pg.wait_for_timeout(900)
        ok(mod().get('gzm') == 80, tag + 'öz ölçü yazılmadı: ' + str(mod()))
        click('#partBody [data-set="pm.gzt"][data-v="bronze"]'); ok(mod().get('gzt') == 'bronze', tag + 'güzgünün tonu')
        click('#partBody [data-set="pm.gzs"][data-v="out"]'); ok('gzm' not in mod(), tag + 'yer dəyişəndə boşluq standarta qayıtmadı')
        # pəncərə
        click('#partBody [data-set="pm.gz"][data-v="win"]')
        r = g3(); ok(mod().get('gz') == 'win' and r['m'] == 1 and r['fr'] >= 4, tag + 'pəncərə 3D: ' + str(r))
        ok(pg.locator('#partBody [data-set="pm.gzf"][data-v="70"][aria-pressed=true]').count() == 1, tag + 'standart çərçivə 70 seçilməyib')
        click('#partBody [data-set="pm.gzn"][data-v="2"]'); r = g3(); ok(r['m'] == 2 and r['fr'] >= 5, tag + 'iki pəncərə 3D: ' + str(r))
        click('#partBody [data-set="pm.gzg"][data-v="mirror"]'); ok(mod().get('gzg') == 'mirror', tag + 'pəncərəyə güzgü seçilmədi')
        ok(pg.evaluate("Engine.cutList(__skaf.P(),__skaf.S()).orders.filter(o=>o.kind==='win'&&o.glass==='mirror').length") == 2, tag + 'sifarişdə 2 güzgü yoxdur')
        ok('pəncərə' in pg.inner_text('#partBody').lower(), tag + 'ölçü məlumatı yoxdur')
        if vw > 1000: pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'glaze_win.png'))
        click('#partBody [data-set="pm.gz"][data-v=""]'); ok(not any(k.startswith('gz') for k in mod()), tag + '«Yoxdur» seçəndə qalıq qaldı: ' + str(mod()))
        r = g3(); ok(r['m'] == 0, tag + 'güzgü/şüşə 3D-dən silinmədi')
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(300)
        # Qapılar rejimi: toplu
        pg.evaluate("openDoors('cab')"); pg.wait_for_timeout(600)
        b = pg.locator('[data-act=drB][data-v="gz:mirIn"]'); ok(b.count() == 1, tag + 'Qapılar rejimində güzgü seçimi yoxdur')
        if b.count():
            pg.evaluate("document.querySelector('.drbulk').open=true"); b.scroll_into_view_if_needed(); b.click(); pg.wait_for_timeout(800)
            L = json.loads(pg.evaluate("JSON.stringify(Engine.doorCheck(__skaf.P(),__skaf.S()))"))
            ok(L and all(d['glaze'] and d['glaze']['t'] == 'mir' and d['glaze']['side'] == 'in' for d in L if d['key']), tag + 'toplu güzgü hamısına düşmədi')
            ok(all(d['lvl'] != 'err' for d in L), tag + 'içəridə güzgüdə səhv: ' + str([i['msg'] for d in L for i in d['issues']][:3]))
            pg.evaluate("document.querySelector('.drbulk').open=true"); pg.locator('[data-act=drB][data-v="gz:win"]').click(); pg.wait_for_timeout(800)
            L = json.loads(pg.evaluate("JSON.stringify(Engine.doorCheck(__skaf.P(),__skaf.S()))"))
            ok(all(d['glaze'] and d['glaze']['t'] == 'win' for d in L if d['key']), tag + 'toplu pəncərə düşmədi')
            ok('pəncərə' in pg.inner_text('#doorsBody'), tag + 'qrup təsvirində pəncərə yazılmayıb')
        pg.evaluate("closeSheets()"); pg.wait_for_timeout(300)
        # sərbəst panel qapısı
        pg.evaluate("""(()=>{const S=__skaf.S();const c=Engine.normCabinet({kind:'free',name:'Panel',panels:[Engine.fpanel({name:'Qapı',shape:'rect',w:450,h:1200,orient:'front',hw:'door',hinge:'L',fac:true,y:100})]},S);__skaf.P().cabinets=[c];__skaf.ui().cab=0;__skaf.renderAll()})()"""); pg.wait_for_timeout(1200)
        fid = pg.evaluate("__skaf.C().panels[0].id")
        pg.evaluate("openPart('fp:%s')" % fid); pg.wait_for_timeout(800)
        t = pg.locator('#partBody [data-act=ptab][data-v="Güzgü/şüşə"]'); ok(t.count() == 1, tag + 'sərbəst qapıda «Güzgü/şüşə» bölməsi yoxdur')
        if t.count(): t.click(); pg.wait_for_timeout(300)
        click('[data-act=fpDoor][data-f=gz][data-x=mir]')
        ok(pg.evaluate("__skaf.C().panels[0].gz") == 'mir', tag + 'sərbəst panel qapısına güzgü düşmədi')
        click('[data-act=fpDoor][data-f=gz][data-x=win]'); click('[data-act=fpDoor][data-f=gzn][data-x="2"]')
        ok(pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.find(p=>p.fhw==='door').wins.length") == 2, tag + 'sərbəst panel qapısında 2 pəncərə yoxdur')
        r = json.loads(pg.evaluate(G4 + "('fp:%s')" % fid)); ok(r['m'] == 2, tag + 'sərbəst qapı 3D şüşə: ' + str(r))
        pg.close()
    br.close()
ok(not errs, 'JS xətaları: ' + str(errs[:3]))
print('güzgü/şüşə (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
