# Metal stelaj eskizi: ölçülər eskizin üstündə (eskizdən çıxmadan dəyişir); xanalarda tağ — boş xanaya toxunanda və ya barmaqla ∩ çəkəndə
import os, json, math
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ metal tağ (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for vw, vh, mob in ((400, 860, True), (1300, 950, False)):
        tag = '[%dpx] ' % vw
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=True, is_mobile=mob); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        cab = lambda: json.loads(pg.evaluate("JSON.stringify(__skaf.C())"))
        def scr(xmm, ymm):
            f = pg.evaluate("(()=>{const r=document.querySelector('#front svg').getBoundingClientRect(),f=__skaf.front(),c=__skaf.C(),off=Engine.freeFrontOff(Engine.build(c,__skaf.S()));return [r.left,r.top,f.k,f.ox,f.x0,f.oy,f.fh,off]})()")
            return f[0] + f[3] + (xmm - f[4]) * f[2], f[1] + f[5] + (f[6] - (ymm + f[7])) * f[2]
        def ev(kind, x, y, pid=7):
            pg.evaluate("([k,x,y,p])=>{const el=document.elementFromPoint(x,y)||document.body;el.dispatchEvent(new PointerEvent(k,{pointerType:'touch',pointerId:p,clientX:x,clientY:y,bubbles:true,cancelable:true,isPrimary:true}))}", [kind, x, y, pid])
        def view(): pg.evaluate("document.querySelector('#front').scrollIntoView({block:'center'})"); pg.wait_for_timeout(250)
        def path(pts):
            view(); P = [scr(*q) for q in pts]; ev('pointerdown', *P[0])
            for q in P[1:]: ev('pointermove', *q)
            ev('pointerup', *P[-1]); pg.wait_for_timeout(450)
        def tap(xmm, ymm):
            view(); x, y = scr(xmm, ymm); ev('pointerdown', x, y); ev('pointerup', x, y); pg.wait_for_timeout(350)
        pg.evaluate("(()=>{const S=__skaf.S(),P=__skaf.P();let c=Engine.loftSketchBlank(S,1800,1800,400);c=Engine.loftSketchApply(c,S,{o:'h',y:900}).cab;P.cabinets=[c];const u=__skaf.ui();u.cab=0;u.all=false;u.sketch=true;__skaf.renderAll()})()"); pg.wait_for_timeout(700)
        pg.evaluate("document.querySelector('[data-tab=olcu]').click()"); pg.wait_for_timeout(400)
        # --- ölçülər yuxarıda, eskiz açıq qalır
        ok(pg.locator('#lsDims #inq-gen-W').count() == 1 and pg.locator('#lsDims #inq-gen-H').count() == 1 and pg.locator('#lsDims #inq-gen-D').count() == 1, tag + 'eskizin üstündə ölçü sahələri yoxdur')
        ok(pg.evaluate("(()=>{const a=document.querySelector('#lsDims'),f=document.querySelector('#front');return !!(a.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING)})()"), tag + 'ölçülər eskizdən yuxarıda deyil')
        ys0 = cab()['gen']['ys']
        pg.fill('#inq-gen-W', '2000'); pg.dispatch_event('#inq-gen-W', 'change'); pg.wait_for_timeout(500)
        c = cab(); ok(c['gen']['W'] == 2000 and pg.locator('#front.sk').count() == 1, tag + 'en dəyişmədi və ya eskiz bağlandı: %s' % c['gen']['W'])
        ok(c['gen']['ys'] == ys0 and len(ys0) == 2, tag + 'en dəyişəndə rəflər itdi: %s' % c['gen']['ys'])
        pg.click('#lsDims .step[data-k="c.gen.H"] [data-act=inc]'); pg.wait_for_timeout(500)
        ok(cab()['gen']['H'] == 1810 and pg.locator('#front.sk').count() == 1, tag + 'hündürlük + düyməsi işləmədi')
        pg.fill('#inq-gen-D', '450'); pg.dispatch_event('#inq-gen-D', 'change'); pg.wait_for_timeout(500)
        ok(cab()['gen']['D'] == 450, tag + 'dərinlik dəyişmədi')
        ok(pg.evaluate("document.querySelector('#inq-gen-W').value") == '2000', tag + 'yenidən çəkiləndə sahədə köhnə ölçü qaldı')
        # --- boş xanaya toxun → Tağ
        cl = pg.evaluate("Engine.loftCellAt(__skaf.C(),1000,500)")
        tap(1000, (cl['y0'] + cl['y1']) / 2)
        ok(pg.locator('#skPop [data-act=lsAuto][data-v=arch]').count() == 1, tag + 'boş xanada «Tağ» düyməsi yoxdur')
        if pg.locator('#skPop [data-act=lsAuto][data-v=arch]').count(): pg.click('#skPop [data-act=lsAuto][data-v=arch]'); pg.wait_for_timeout(450)
        s = (cab()['gen'].get('segs') or [{}])[-1]
        ok(s.get('t') == 'a' and abs(s['x0'] - cl['x0']) <= 5 and abs(s['x1'] - cl['x1']) <= 5 and abs(s['y'] + s['h'] - cl['y1']) <= 5, tag + 'avtomatik tağ xananın enində / rəfin altında deyil: %s %s' % (s, cl))
        ok(pg.evaluate("Engine.build(__skaf.C(),__skaf.S()).parts.some(p=>/^Metal tağ/.test(p.name)&&p.metal&&p.metal.bent)"), tag + 'tağ metal hissə kimi qurulmadı')
        ok(pg.evaluate("JSON.stringify(Engine.cutList(__skaf.P(),__skaf.S()))").count('Metal tağ') >= 1, tag + 'tağ kəsim siyahısında yoxdur')
        # tağa toxun → hündürlüyü dəyiş, sil
        tap((s['x0'] + s['x1']) / 2, s['y'] + s['h'] - 3)
        ok(pg.locator('#skPop #lsVal').count() == 1 and 'Tağ' in pg.inner_text('#skPop'), tag + 'tağa toxunanda menyu açılmadı')
        if pg.locator('#skPop #lsVal').count():
            pg.fill('#lsVal', '300'); pg.click('#skPop [data-act=lsSet]'); pg.wait_for_timeout(450)
            s2 = cab()['gen']['segs'][-1]; ok(s2['h'] == 300 and s2['y'] + s2['h'] == s['y'] + s['h'], tag + 'tağın hündürlüyü dəyişmədi: %s' % s2)
            tap((s['x0'] + s['x1']) / 2, s2['y'] + 300 - 3)
            if pg.locator('#skPop [data-act=lsDel]').count(): pg.click('#skPop [data-act=lsDel]'); pg.wait_for_timeout(450)
            ok(not any(q['t'] == 'a' for q in cab()['gen'].get('segs') or []), tag + 'tağ silinmədi')
        # --- barmaqla ∩ çəkmək (yuxarı xanada)
        cu = pg.evaluate("Engine.loftCellAt(__skaf.C(),1000,1300)")
        x0, x1, yb, yt = cu['x0'] + 40, cu['x1'] - 40, cu['y0'] + 250, cu['y1'] - 40
        pts = [((x0 + x1) / 2 - (x1 - x0) / 2 * math.cos(math.pi * k / 16), yb + (yt - yb) * math.sin(math.pi * k / 16)) for k in range(17)]
        path(pts); s3 = (cab()['gen'].get('segs') or [{}])[-1]
        ok(s3.get('t') == 'a' and abs(s3['x0'] - cu['x0']) <= 5 and abs(s3['x1'] - cu['x1']) <= 5 and abs(s3['y'] + s3['h'] - cu['y1']) <= 5 and abs(s3['y'] - yb) <= 30, tag + 'əl ilə çəkilən tağ tanınmadı / yapışmadı: %s %s' % (s3, cu))
        # tağın içindən rəf keçə bilməz; aşağı xanada düz xətt rəf olur (tağ kimi tanınmır)
        n = len(cab()['gen']['ys']); path([(150 + 1700 * k / 8, (s3['y'] + s3['y'] + s3['h']) / 2) for k in range(9)])
        ok(len(cab()['gen']['ys']) == n and 'tağ' in pg.inner_text('#toast'), tag + 'rəf tağın içindən keçdi')
        path([(150 + 1700 * k / 8, 500) for k in range(9)])
        ok(len(cab()['gen']['ys']) == n + 1, tag + 'üfüqi xətt rəf olmadı (tağ kimi tanındı?)')
        pg.evaluate("document.querySelector('#front').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(os.environ.get('SHOT_DIR', '/tmp'), 'loftarch_%d.png' % vw))
        pg.close()
    br.close()
ok(not errs, 'JS xətaları: ' + str(errs[:3]))
print('metal tağ (brauzer): ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
