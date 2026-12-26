# Mətbəx modulunun sürətli qurulması (brauzer): modula toxun → qapı sayı, petlə/dəstək tərəfi, rəf, aksesuar, boş yerə uzatmaq
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ modulun qurulması (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, touch in ((1400, 1000, False), (400, 860, True)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        # L mətbəx, sonra A divarında ikinci üst modul silinir (boşluq qalır — qonşular yerində)
        pg.evaluate("""(()=>{const S=__skaf.S();let p=Engine.normProject({cabinets:[],plan:Engine.kitchenRoom(3600,3000,2700)},S);const r=Engine.kitchenApply(p,S,{shape:'L',walls:[0,1]});p=r.project;
          const ups=p.cabinets.map((c,i)=>[c,i]).filter(([c])=>c.krole==='wall'&&c.pw===0);const [c1,i1]=ups[0],[c2]=ups[1];c2.pgap+=Engine.build(c1,S).Wtot;p.cabinets.splice(i1,1);
          const P=__skaf.P();P.cabinets=p.cabinets;P.plan=p.plan;P.kit=p.kit;__skaf.ui().all=false;__skaf.ui().cab=P.cabinets.indexOf(P.cabinets.find(c=>c.id===c2.id));__skaf.renderAll()})()"""); pg.wait_for_timeout(1500)
        L = lambda: json.loads(pg.evaluate("JSON.stringify(Engine.computePlanLayout(__skaf.P(),__skaf.S()).items.map(x=>[__skaf.P().cabinets[x.i].id,Math.round(x.s),Math.round(x.W)]))"))
        cab = lambda: json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets[__skaf.ui().cab])"))
        ok(pg.locator('#kqBox').count() == 1, tag + '«Modulun qurulması» paneli yoxdur')
        ok(pg.locator('#kqBox [data-act=kqGrow][data-v=L]:not([disabled])').count() == 1 and '+565 mm' in pg.inner_text('#kqBox'), tag + 'solda 565 mm boşluq göstərilmir: ' + pg.inner_text('#kqBox')[-300:])
        ok(pg.locator('#kqBox [data-act=kqGrow][data-v=R][disabled]').count() == 1, tag + 'sağda boş yer yoxdur, amma düymə aktivdir')
        if vw > 1000: pg.evaluate("document.getElementById('kqBox').scrollIntoView()"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'kq_panel.png'))
        before = {i: (s, w) for i, s, w in L()}; me = cab()['id']; W0 = cab()['W']
        pg.click('#kqBox [data-act=kqGrow][data-v=L]'); pg.wait_for_timeout(1200)
        after = {i: (s, w) for i, s, w in L()}
        ok(cab()['W'] == W0 + 565, tag + 'modul uzanmadı: %s → %s' % (W0, cab()['W']))
        ok(all(after[k] == v for k, v in before.items() if k != me), tag + 'qonşu modullar yerindən tərpəndi')
        ok(after[me][0] == before[me][0] - 565, tag + 'modul sola uzanmadı (sol kənarı yerində qaldı)')
        ok(pg.evaluate("Engine.computePlanLayout(__skaf.P(),__skaf.S()).warn.length") == 0, tag + 'uzananda xəbərdarlıq: ' + str(pg.evaluate("Engine.computePlanLayout(__skaf.P(),__skaf.S()).warn")))
        ok(pg.locator('#kqBox [data-act=kqGrow][data-v=L][disabled]').count() == 1, tag + 'uzandıqdan sonra solda yenə boş yer göstərilir')
        # geri al — köhnə en
        pg.evaluate("__skaf.undo ? __skaf.undo() : null"); pg.wait_for_timeout(300)
        # qapılar: lift → 2 qapı → 1 qapı, petlə sağa
        pg.click('#kqBox [data-act=kq][data-k=door][data-v="2"]'); pg.wait_for_timeout(700)
        c = cab(); ok(not c.get('klift') and c['sections'][0]['doors'] == 2, tag + '2 qapı seçilmədi')
        pg.click('#kqBox [data-act=kq][data-k=door][data-v="1"]'); pg.wait_for_timeout(700)
        ok(pg.locator('#kqBox [data-k=hinge]').count() == 2, tag + 'bir qapıda petlə / dəstək seçimi yoxdur')
        h0 = pg.evaluate("Engine.build(__skaf.P().cabinets[__skaf.ui().cab],__skaf.S()).doorsInfo[0].hinge"); other = 'R' if h0 == 'L' else 'L'
        pg.click('#kqBox [data-k=hinge][data-v=%s]' % other); pg.wait_for_timeout(700)
        d = json.loads(pg.evaluate("JSON.stringify(Engine.build(__skaf.P().cabinets[__skaf.ui().cab],__skaf.S()).doorsInfo.map(d=>[d.hinge,d.handle&&d.handle.x,d.x,d.w]))"))
        ok(d[0][0] == other, tag + 'petlə tərəfi dəyişmədi: %s' % d)
        ok(pg.locator('#kqBox [data-k=hinge][data-v=%s][aria-pressed=true]' % other).count() == 1, tag + 'seçilmiş tərəf işarələnmədi')
        # rəf sayı
        sh0 = cab()['sections'][0]['shelves']; pg.click('#kqBox [data-k=shelves][aria-label="Rəf artır"]'); pg.wait_for_timeout(700)
        ok(cab()['sections'][0]['shelves'] == sh0 + 1 and pg.inner_text('#kqBox [data-out=kqSh]') == str(sh0 + 1), tag + 'rəf artmadı')
        # aksesuar — qiymətə düşür
        pg.click('#kqBox [data-k=acc][data-v=dryer]'); pg.wait_for_timeout(700)
        ok(cab().get('kacc', {}).get('dryer') == 1, tag + 'qabquruducu əlavə olmadı')
        ok('Qabquruducu' in pg.evaluate("JSON.stringify(calc())"), tag + 'qabquruducu qiymət siyahısına düşmür')
        pg.click('#kqBox [data-k=acc][data-v=dryer]'); pg.wait_for_timeout(700); ok('dryer' not in (cab().get('kacc') or {}), tag + 'aksesuar silinmədi')
        # açıq rəf və geri
        pg.click('#kqBox [data-k=door][data-v=open]'); pg.wait_for_timeout(700)
        ok(pg.evaluate("Engine.build(__skaf.P().cabinets[__skaf.ui().cab],__skaf.S()).doorsInfo.length") == 0 and cab()['name'] == 'Açıq rəf (üst)', tag + 'açıq rəf olmadı')
        pg.click('#kqBox [data-k=door][data-v=lift]'); pg.wait_for_timeout(700); ok(cab().get('klift') == 'HK', tag + 'lift qayıtmadı')
        # alt modul: siyirmələr
        pg.evaluate("(()=>{const u=__skaf.ui();u.cab=__skaf.P().cabinets.findIndex(c=>c.krole==='base');u.sec=0;__skaf.renderAll()})()"); pg.wait_for_timeout(1000)
        pg.click('#kqBox [data-k=door][data-v=drw]'); pg.wait_for_timeout(700)
        ok(cab()['krole'] == 'drawers' and pg.locator('#kqBox [data-k=drN]').count() == 4, tag + 'siyirmələrə keçmədi')
        pg.click('#kqBox [data-k=drN][data-v="4"]'); pg.wait_for_timeout(700); ok(cab()['sections'][0]['drawers'] == 4, tag + 'siyirmə sayı dəyişmədi')
        ok(pg.locator('#kqBox [data-k=acc][data-v=cutlery]').count() == 1 and pg.locator('#kqBox [data-k=acc][data-v=dryer]').count() == 0, tag + 'alt modulda aksesuarlar səhvdir')
        # künc modulu: panellərin birləşməsi, qapı açılışı, iç küncdə planka
        pg.evaluate("(()=>{const S=__skaf.S();const P=__skaf.P();const c=Engine.normCabinet(Engine.newCabinet('cornerBase',S),S);P.cabinets.push(c);const u=__skaf.ui();u.all=false;u.cab=P.cabinets.length-1;u.sec=0;__skaf.renderAll()})()"); pg.wait_for_timeout(1200)
        K = lambda: json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets[__skaf.ui().cab].corner)"))
        ok(pg.locator('[data-set="c.corner.joint"]').count() == 3 and 'A qanadı uzun (sağ tərəf)' in pg.inner_text('body'), tag + 'künc modulunda birləşmə seçimi yoxdur')
        pg.click('[data-set="c.corner.joint"][data-v=cnc]'); pg.wait_for_timeout(700)
        ok(K()['joint'] == 'cnc' and pg.evaluate("Engine.build(__skaf.P().cabinets[__skaf.ui().cab],__skaf.S()).parts.filter(p=>/bütöv L/.test(p.name)).length") >= 2, tag + 'CNC bütöv L seçilmədi')
        pg.click('[data-set="c.corner.joint"][data-v=B]'); pg.wait_for_timeout(700); ok(K()['joint'] == 'B', tag + 'B uzun seçilmədi')
        pg.click('[data-set="c.corner.dmode"][data-v=sep]'); pg.wait_for_timeout(700)
        ok(K()['fold'] is False and pg.locator('[data-set="c.corner.cplank"]').count() == 4, tag + 'ayrı qapılara keçmədi / planka seçimi yoxdur')
        pg.click('[data-set="c.corner.cplank"][data-v="70"]'); pg.wait_for_timeout(700)
        ok(K()['cplank'] == 70 and pg.evaluate("Engine.build(__skaf.P().cabinets[__skaf.ui().cab],__skaf.S()).parts.filter(p=>/Künc planka/.test(p.name)).length") == 2, tag + 'künc planka qoyulmadı')
        # hər qapının petlə tərəfi: dəyişəndə petlə plankası da yerini dəyişir
        pg.click('[data-set="c.corner.cplank"][data-v="0"]'); pg.wait_for_timeout(700)
        bq = "Engine.build(__skaf.P().cabinets[__skaf.ui().cab],__skaf.S()).parts.filter(p=>p.hingeBoard).map(p=>p.name).sort().join('|')"
        ok(pg.locator('#cabArea [data-act=hgSet], [data-act=hgSet]').count() >= 4, tag + 'qapıların petlə tərəfi seçimi yoxdur')
        hg = lambda w, d: (pg.evaluate("([w, d]) => { const c = __skaf.P().cabinets[__skaf.ui().cab], z = Engine.cornerHinges(c, __skaf.S()).list.find(q => q.key === w + 0), v = z.def === 'L' ? 'R' : 'L', s = d === 'c' ? (z.n > 1 ? z.def : v) : (z.n > 1 ? v : z.def), b = [...document.querySelectorAll(`[data-act=hgSet][data-k=\"${w}0\"][data-v=${s}]`)].find(q => q.offsetParent); b.click(); }", [w, d]), pg.wait_for_timeout(700))
        hs = lambda w: pg.evaluate("w => Engine.build(__skaf.P().cabinets[__skaf.ui().cab], __skaf.S()).parts.find(p => p.group === 'door' && p.wing === w && p.wingIdx === 0).hside", w)
        hg('A', 'c'); hg('B', 'o')
        ok(hs('A') == 'c' and hs('B') == 'o' and 'Petlə plankası (A qanadı)' in pg.evaluate(bq), tag + 'A küncdən: planka A qanadında olmalıdır (%s)' % pg.evaluate(bq))
        hg('A', 'o'); hg('B', 'c')
        ok(hs('A') == 'o' and hs('B') == 'c' and 'Petlə plankası (B qanadı)' in pg.evaluate(bq), tag + 'B küncdən: planka B qanadına keçməlidir (%s)' % pg.evaluate(bq))
        pg.click('[data-set="c.corner.dmode"][data-v=fold]'); pg.wait_for_timeout(700)
        ok(K()['fold'] is True and pg.locator('[data-set="c.corner.cplank"]').count() == 0, tag + 'qatlanan qapıya qayıtmadı')
        if vw < 1000: pg.evaluate("setTab('3d')"); pg.wait_for_timeout(1500)
        pg.evaluate("__skaf.ui().door='hidden'; applyMode(true)"); pg.wait_for_timeout(300)
        ok(pg.evaluate("__skaf.V().dyn.filter(d=>d.k==='door').length") >= 2 and pg.evaluate("__skaf.V().dyn.filter(d=>d.k==='door').every(d=>!d.o.visible)"), tag + 'künc qapıları «Qapısız»da gizlənmir')
        pg.evaluate("__skaf.ui().door='closed'; applyMode(true)")
        if vw < 1000: pg.evaluate("setTab('olcu')"); pg.wait_for_timeout(800)
        # 3D-də modula toxunanda panel açılır
        pg.evaluate("(()=>{const u=__skaf.ui();u.all=true;__skaf.renderAll()})()"); pg.wait_for_timeout(1500)
        pg.close()
    br.close()
ok(not errs, 'səhifə xətaları: %s' % errs[:3])
if bad: print('modulun qurulması (brauzer): %d problem' % len(bad)); raise SystemExit(1)
print('modulun qurulması (brauzer): problem yoxdur')
