# Mətbəx qurucusu (brauzer): vərəqə, otaq ölçüləri, forma, maneələr, ilkin baxış, «Mətbəxi qur», yaddaş, əvəzetmə
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ mətbəx qurucusu (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1280, 1000, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("(()=>{const p=__skaf.P();p.cabinets=[];p.plan=null;__skaf.renderAll()})()"); pg.wait_for_timeout(300)
        P = lambda: json.loads(pg.evaluate("JSON.stringify({n:__skaf.P().cabinets.length,plan:__skaf.P().plan,kis:__skaf.P().cabinets.filter(c=>c.kis).length,isl:__skaf.P().cabinets.filter(c=>c.kis&&c.pw<0).length})"))
        # giriş
        pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
        ok(pg.locator('#tplGrid [data-act=kitOpen]').count() == 1, tag + 'şablon vərəqəsində «Mətbəx qurucusu» yoxdur')
        pg.click('#tplGrid [data-act=kitOpen]'); pg.wait_for_timeout(500)
        pg.evaluate("__skaf.ui().kitOpen = { room: 1, app: 1, pts: 1, size: 1, look: 1, vars: 1 }; renderKit()"); pg.wait_for_timeout(300)   # bütün addımlar açıq
        ok(pg.locator('#shKit:not([hidden])').count() == 1 and pg.locator('#shTpl:not([hidden])').count() == 0, tag + 'mətbəx vərəqəsi açılmadı')
        # plansız: otaq ölçüləri
        ok(pg.locator('#kitBody [data-kit="room.A"]').count() == 1, tag + 'plan yoxdursa otaq ölçüləri soruşulmur')
        ok(pg.locator('#kitBody .kitsvg:not(.kvar .kitsvg)').count() == 1 and pg.locator('#kitBody [data-kact=apply]:not([disabled])').count() == 1, tag + 'düz mətbəxin ilkin baxışı yoxdur')
        pg.fill('#kitBody [data-kit="room.A"]', '3600'); pg.locator('#kitBody [data-kit="room.A"]').dispatch_event('change'); pg.wait_for_timeout(300)
        pg.click('#kitBody [data-kit="o.shape"][data-v=L]'); pg.wait_for_timeout(400)
        ok(pg.locator('#kitBody .kitsvg:not(.kvar .kitsvg)').count() == 2, tag + 'L-də iki divarın baxışı olmalıdır: %s' % pg.locator('#kitBody .kitsvg:not(.kvar .kitsvg)').count())
        ok('K' in pg.inner_text('#kitBody .kitprev'), tag + 'ilkin baxışda künc modulu yoxdur')
        # maneə: kolon küncdə → künc modulu qoyulmur
        pg.click('#kitBody [data-kact=objAdd][data-v=column]'); pg.wait_for_timeout(400)
        ok(pg.locator('#kitBody .kitobj').count() == 1, tag + 'kolon əlavə olunmadı')
        ok('künc modulu qoyulmadı' in pg.inner_text('#kitBody'), tag + 'küncdəki kolon üçün kor künc məlumatı yoxdur')
        # kolonu divarın ortasına çək → modullar kəsilir
        pg.fill('#kitBody [data-kit="obj.0.xl"]', '1500'); pg.locator('#kitBody [data-kit="obj.0.xl"]').dispatch_event('change'); pg.wait_for_timeout(400)
        ok('ətrafında kəsilir' in pg.inner_text('#kitBody') and 'künc modulu qoyulmadı' not in pg.inner_text('#kitBody'), tag + 'kolon yeri dəyişəndə ilkin baxış yenilənmədi')
        pg.click('#kitBody [data-kact=objAdd][data-v=beam]'); pg.wait_for_timeout(300)
        ok(pg.locator('#kitBody .kitobj').count() == 2 and pg.locator('#kitBody [data-kit="obj.1.y"]').count() == 1, tag + 'riger əlavə olunmadı (hündürlük sahəsi ilə)')
        # avadanlıq
        pg.click('#kitBody [data-kit="o.dw"][data-v="600"]'); pg.wait_for_timeout(300)
        ok(pg.evaluate("__skaf.ui().kit.o.dw") == 600 and 'Q' in pg.inner_text('#kitBody .kitprev'), tag + 'qabyuyan seçimi işləmədi')
        pg.click('#kitBody [data-kit="o.fridge.type"][data-v=free]'); pg.wait_for_timeout(300)
        ok(pg.evaluate("__skaf.ui().kit.o.fridge.type") == 'free' and pg.input_value('#kitBody [data-kit="o.fridge.W"]') == '600' and pg.input_value('#kitBody [data-kit="o.fridge.gL"]') == '30', tag + 'sərbəst soyuducunun standart ölçü/boşluqları gəlmədi')
        # soyuducu ölçüləri və boşluqlar əl ilə; kənarları — açıq
        for k, v in (('W', '700'), ('H', '1900'), ('gL', '40'), ('gT', '80')):
            pg.fill('#kitBody [data-kit="o.fridge.%s"]' % k, v); pg.locator('#kitBody [data-kit="o.fridge.%s"]' % k).dispatch_event('change'); pg.wait_for_timeout(250)
        f = pg.evaluate("__skaf.ui().kit.o.fridge"); ok(f['W'] == 700 and f['H'] == 1900 and f['gL'] == 40 and f['gT'] == 80, tag + 'soyuducu ölçüləri yazılmadı: %s' % f)
        pg.click('#kitBody [data-kit="o.fridge.box"][data-v=open]'); pg.wait_for_timeout(300)
        ok(pg.locator('#kitBody [data-kit="o.fridge.to"]').count() == 0, tag + 'açıq soyuducuda «hara qədər» seçimi görünür')
        # aspirator divar, mikrodalğalı üst modulda, duxovka penalda
        pg.click('#kitBody [data-kit="o.hood.type"][data-v=chimney]'); pg.wait_for_timeout(250)
        pg.click('#kitBody [data-kit="o.hood.W"][data-v="900"]'); pg.wait_for_timeout(250)
        pg.click('#kitBody [data-kit="o.mw.place"][data-v=upper]'); pg.wait_for_timeout(250)
        pg.click('#kitBody [data-kit="o.oven.place"][data-v=tall]'); pg.wait_for_timeout(250)
        ok(pg.locator('#kitBody [data-kit="o.mw.H"]').count() == 1 and pg.locator('#kitBody [data-kit="o.oven.H"]').count() == 1, tag + 'duxovka / mikrodalğalı ölçü sahələri yoxdur')
        ok(pg.locator('#kitBody .kitprev .kic[data-r=mwUpper]').count() > 0 and pg.locator('#kitBody .kitprev .kic[data-r=ovenTall]').count() > 0, tag + 'ilkin baxışda mikrodalğalı / duxovka penalı yoxdur')
        pg.click('#kitBody [data-kit="o.hob.gas"][data-v=false]'); pg.wait_for_timeout(250)
        ok(pg.input_value('#kitBody [data-kit="o.hood.clr"]') == '600', tag + 'elektrik plitədə aspirator hündürlüyü 600 olmadı: ' + pg.input_value('#kitBody [data-kit="o.hood.clr"]'))
        ok(pg.locator('#kitBody .kittri').count() == 1, tag + 'iş üçbucağı göstərilmir')
        # rənglər: fasad (alt / üst), korpus, səth, avadanlıq
        for path, v in (('o.col.fac', 'ldsp-walnut'), ('o.col.facU', 'ldsp-grey'), ('o.col.body', 'ldsp-anthr'), ('o.col.wt', '#3a3b3d'), ('o.col.app', 'black')):
            if v.startswith('ldsp'):   # laminat — kataloqdan («Dəyiş»): pəncərə açılır, rəng seçilir
                ok(pg.locator('#kitBody [data-act=decOpen][data-k="%s"]' % path).count() == 1, tag + 'kataloq düyməsi yoxdur: %s' % path)
                pg.evaluate("([k,v])=>{const b=document.createElement('button');b.dataset.act='kitDec';b.dataset.k=k;b.dataset.v=v;document.body.appendChild(b);b.click();b.remove()}", [path, v]); pg.wait_for_timeout(300); continue
            loc = pg.locator('#kitBody [data-kit="%s"][data-v="%s"]' % (path, v)); ok(loc.count() == 1, tag + 'rəng seçimi yoxdur: %s=%s' % (path, v))
            if loc.count(): loc.scroll_into_view_if_needed(); loc.click(); pg.wait_for_timeout(200)
        # sokol / dekor panel / doldurucu: açarlar və sokolun girintisi
        ok(pg.locator('#kitBody [data-kit="o.extra.sokl"]').count() == 1 and pg.locator('#kitBody [data-kit="o.extra.panel"]').count() == 1 and pg.locator('#kitBody [data-kit="o.extra.fill"]').count() == 1, tag + 'sokol / panel / doldurucu seçimləri yoxdur')
        pg.fill('#kitBody [data-kit="o.extra.sb"]', '60'); pg.locator('#kitBody [data-kit="o.extra.sb"]').dispatch_event('change'); pg.wait_for_timeout(250)
        ok(pg.evaluate("__skaf.ui().kit.o.extra.sb") == 60, tag + 'sokolun girintisi yazılmadı')
        cl = pg.evaluate("__skaf.ui().kit.o.col"); ok(cl == {'fac': 'ldsp-walnut', 'facU': 'ldsp-grey', 'facT': '', 'body': 'ldsp-anthr', 'wt': '#3a3b3d', 'app': 'black'}, tag + 'rənglər yazılmadı: %s' % cl)
        ok(pg.get_attribute('#kitBody [data-kit="o.col.app"][data-v=black]', 'aria-pressed') == 'true', tag + 'avadanlıq rəngi seçilmiş görünmür')
        # yaddaş: vərəqəni bağlayıb açanda seçimlər qalır
        pg.evaluate("closeSheets()"); pg.evaluate("saveNow()"); pg.wait_for_timeout(200); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("(()=>{const p=__skaf.P();p.cabinets=[];p.plan=null;__skaf.renderAll();(__skaf.ui().kitOpen = { room: 1, app: 1, pts: 1, size: 1, look: 1, vars: 1 }, openKit())})()"); pg.wait_for_timeout(500)
        ok(pg.evaluate("__skaf.ui().kit.o.shape") == 'L' and pg.evaluate("__skaf.ui().kit.objs.length") == 2 and pg.input_value('#kitBody [data-kit="room.A"]') == '3600', tag + 'qurucunun seçimləri yadda qalmadı')
        # qur
        pg.click('#kitBody [data-kact=apply]'); pg.wait_for_timeout(1500)
        st = P()
        ok(st['plan'] and st['plan']['on'] and st['kis'] >= 10 and st['n'] == st['kis'], tag + 'mətbəx qurulmadı: %s' % {k: st[k] for k in ('n', 'kis')})
        ok(st['plan'] and len([q for q in st['plan']['objs'] if q['t'] in ('column', 'beam')]) == 2, tag + 'kolon/riger plana yazılmadı')
        ok(pg.evaluate("__skaf.ui().tab") == '3d' and pg.evaluate("__skaf.ui().scope") == 'all' and pg.locator('#shKit:not([hidden])').count() == 0, tag + 'qurandan sonra 3D-də bütün mətbəx açılmadı')
        ok(pg.evaluate("__skaf.P().cabinets.some(c=>(c.obst||[]).some(q=>q.type==='column'))"), tag + 'kolon qarşısındakı modul kəsilmədi')
        ok(pg.evaluate("__skaf.P().cabinets.some(c=>c.appl==='fridge'&&c.W===806&&c.H===1900)") and pg.evaluate("__skaf.P().cabinets.some(c=>c.appl==='dw'&&c.W===600)"), tag + 'soyuducu (700+40+30+2×18 — sütun eni hər rejimdə eyni) / qabyuyan yeri yoxdur')
        ok(pg.evaluate("__skaf.P().cabinets.some(c=>/mikrodalğalı\\)/.test(c.name))") and pg.evaluate("__skaf.P().cabinets.some(c=>/^Duxovka penalı/.test(c.name))") and not pg.evaluate("__skaf.P().cabinets.some(c=>/^Aspirator modulu/.test(c.name))"), tag + 'mikrodalğalı modulu / duxovka penalı yoxdur və ya divar aspiratorunun üstünə modul qoyulub')
        ok(pg.evaluate("(()=>{const cs=__skaf.P().cabinets.filter(c=>c.kis);return cs.filter(c=>!(c.elev>0)).every(c=>c.facade==='ldsp-walnut')&&cs.filter(c=>c.elev>0&&!/^Soyuducu/.test(c.name)).every(c=>c.facade==='ldsp-grey')&&cs.every(c=>c.body==='ldsp-anthr')&&cs.filter(c=>c.worktop&&c.worktop.on).every(c=>c.worktop.col==='#3a3b3d')})()"), tag + 'seçilən rənglər mətbəxə tətbiq olunmadı')
        ok(pg.evaluate("['ldsp-walnut','ldsp-grey','ldsp-anthr'].every(id=>__skaf.S().materials.some(m=>m.id===id))"), tag + 'seçilən laminat materiallara düşmədi')
        kt = pg.evaluate("__skaf.P().cabinets.flatMap(c=>(c.kapp||[]).map(q=>q.t+(q.col==='black'||q.t==='hob'||q.t==='sink'||q.t==='led'?'':'!')))")
        ok(all(t in kt for t in ('fridge', 'dw', 'sink', 'hob', 'oven', 'mw')) and not any(t.endswith('!') for t in kt), tag + 'avadanlıq mebeldə görünmür / rəngi qara deyil: %s' % kt)
        ok(pg.evaluate("JSON.stringify(__skaf.P().kplinth)") == '{"sb":60,"mat":"facade"}', tag + 'layihəyə sokol yazılmadı: ' + str(pg.evaluate("JSON.stringify(__skaf.P().kplinth)")))
        ok(pg.evaluate("Engine.cutList(__skaf.P(),__skaf.S(),false).groups.some(g=>g.rows.some(r=>r.name==='Sokol (mətbəx)'))"), tag + 'kəsimdə mətbəx sokolu yoxdur')
        # Konstruksiyada dekor yan panel seçimi
        pg.evaluate("(()=>{const p=__skaf.P(),u=__skaf.ui();u.cab=p.cabinets.findIndex(c=>c.kis&&!c.elev&&c.kind==='base');u.pane='cons';u.consOpen={wall:true,trim:true,base:true};u.sketch=false;setTab('olcu');__skaf.renderAll()})()"); pg.wait_for_timeout(500)
        sp = pg.locator('#consForm [data-set="c.sidePanel"][data-v=both]'); ok(sp.count() == 1, tag + 'Konstruksiyada dekor yan panel seçimi yoxdur')
        if sp.count(): sp.scroll_into_view_if_needed(); sp.click(); pg.wait_for_timeout(400); ok(pg.evaluate("__skaf.C().sidePanel") == 'both' and pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.filter(p=>/^Dekor yan panel/.test(p.name)).length") == 2, tag + 'yan panel seçilmədi')
        # kəsimdə mətbəx səthi: divar boyu bir parça, list planı; ayarlarda qiymətlər
        pg.evaluate("setTab('kesim')"); pg.wait_for_timeout(900)
        nr = pg.evaluate("(()=>{const w=Engine.worktopPlan(__skaf.P(),__skaf.S());return w?w.runs.length:0})()")
        ok(nr >= 2 and pg.locator('#kesimWrap .wthead').count() == 1 and pg.locator('#kesimWrap .wtrun > svg').count() == nr and pg.locator('#kesimWrap .wthead ~ .mbars .mbar').count() >= 1, tag + 'kəsimdə mətbəx səthi göstərilmir (sıra %s)' % nr)
        ok('Mətbəx səthi (list)' in pg.evaluate("JSON.stringify(Engine.costing(__skaf.P(),__skaf.S(),Engine.cutList(__skaf.P(),__skaf.S(),false),Engine.nestAll(Engine.cutList(__skaf.P(),__skaf.S(),false),__skaf.S())).hwl)"), tag + 'hesabda səth listləri yoxdur')
        pg.evaluate("renderSettings()"); pg.wait_for_timeout(300)
        ok(pg.locator('[data-set="set.worktop.bill"]').count() == 2 and pg.locator('#in-set-worktop-cut').count() == 1 and pg.locator('#in-set-worktop-stock-1').count() == 1, tag + 'ayarlarda səth qiymətləri yoxdur')
        pg.evaluate("setTab('3d')"); pg.wait_for_timeout(300)
        ok(len(pg.evaluate("Engine.computeLayout(__skaf.P(),__skaf.S()).warn")) == 0, tag + 'planda toqquşma var: %s' % pg.evaluate("Engine.computeLayout(__skaf.P(),__skaf.S()).warn"))
        # plan var: divar seçimi, maneə planda dəyişir, ikinci dəfə — əvəz olunur
        pg.evaluate("(__skaf.ui().kitOpen = { room: 1, app: 1, pts: 1, size: 1, look: 1, vars: 1 }, openKit())"); pg.wait_for_timeout(500)
        ok(pg.locator('#kitBody [data-kit="room.A"]').count() == 0 and pg.locator('#kitBody [data-kit="o.walls.0"]').count() == 4, tag + 'plan varkən divar seçimi göstərilmir')
        pg.fill('#kitBody [data-kit="obj.0.D"]', '150'); pg.locator('#kitBody [data-kit="obj.0.D"]').dispatch_event('change'); pg.wait_for_timeout(400)
        ok([q for q in P()['plan']['objs'] if q['t'] == 'column'][0]['D'] == 150, tag + 'maneə dəyişəndə plan yenilənmədi')
        n1 = P()['n']
        pg.click('#kitBody [data-kact=apply]'); pg.wait_for_timeout(1500)
        want = pg.evaluate("(()=>{const pl=Engine.kitchenPlan(__skaf.P(),__skaf.S(),__skaf.ui().kit.o);return pl.mods.filter(m=>m.role!=='hoodFree').length+pl.island.length})()")
        ok(P()['n'] == want and P()['kis'] == want, tag + 'ikinci dəfə quranda köhnələr qaldı / dublikat: %s şkaf, plan %s modul' % (P()['n'], want))
        # ada: böyük otaqda
        pg.evaluate("(()=>{const p=__skaf.P();p.plan=Engine.kitchenRoom(4800,4400,2700);p.cabinets=[];__skaf.ui().kit.o.shape='line';__skaf.renderAll();(__skaf.ui().kitOpen = { room: 1, app: 1, pts: 1, size: 1, look: 1, vars: 1 }, openKit())})()"); pg.wait_for_timeout(500)
        pg.click('#kitBody [data-kit="o.island.on"]'); pg.wait_for_timeout(400)
        ok(pg.locator('#kitBody [data-kit="o.island.L"]').count() == 1, tag + 'ada seçimləri çıxmadı')
        pg.click('#kitBody [data-kact=apply]'); pg.wait_for_timeout(1500)
        ok(P()['isl'] >= 2, tag + 'ada modulları yaranmadı: %s' % P()['isl'])
        pg.close()
    br.close()
for e in errs: bad.append('JS xətası: ' + e); print('■ JS xətası:', e)
if bad: raise SystemExit(1)
print('mətbəx qurucusu (brauzer): problem yoxdur')
