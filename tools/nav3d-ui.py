# 3D gəzinti: təkərlə kursor nöqtəsinə yaxınlaşma (nöqtə ekranda yerində qalır), sürüşdürmə rejimi (sol düymə yana çəkir), ←/→ və +/− düymələri, iki barmaqla sıxıb-açma, sıfırlama
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ 3D gəzinti:', m)
cam = "(()=>{const V=__skaf.V();return {p:V.cam.position.toArray(),t:V.ctl.target.toArray(),d:V.cam.position.distanceTo(V.ctl.target)}})()"
proj = "(([x,y,z])=>{const V=__skaf.V(),T=THREE,v=new T.Vector3(x,y,z).project(V.cam),r=V.r.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]})"
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for mobile in (False, True):
        ctx = br.new_context(viewport={'width': 400, 'height': 820}, has_touch=True, is_mobile=True) if mobile else br.new_context(viewport={'width': 1300, 'height': 900})
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
        pg.evaluate("document.querySelector('.tpl[data-kind=\"shopMarket\"]').click()"); pg.wait_for_timeout(900)
        pg.evaluate("closeSheets()"); pg.evaluate("setTab('3d')"); pg.wait_for_timeout(1200)
        tag = 'telefon' if mobile else 'kompüter'
        nav = pg.locator('.vnav'); ok(nav.is_visible(), tag + ': düymələr görünmür')
        bb = pg.evaluate("(()=>{const r=__skaf.V().r.domElement.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        if not mobile:
            # kursorun altındakı nöqtəyə yaxınlaş: həmin nöqtə ekranda yerində qalmalıdır
            px, py = bb[0] + bb[2] * 0.25, bb[1] + bb[3] * 0.4
            P = pg.evaluate("(([x,y])=>pt3DAt(x,y).toArray())", [px, py])
            c0 = pg.evaluate(cam); pg.mouse.move(px, py)
            for _ in range(4): pg.mouse.wheel(0, -200); pg.wait_for_timeout(60)
            pg.wait_for_timeout(400); c1 = pg.evaluate(cam)
            ok(c1['d'] < c0['d'] * 0.8, 'təkər yaxınlaşdırmadı %s → %s' % (c0['d'], c1['d']))
            s2 = pg.evaluate(proj, P); ok(abs(s2[0] - px) < 25 and abs(s2[1] - py) < 25, 'yaxınlaşma kursora deyil: nöqtə %s, kursor %s' % (s2, [px, py]))
            # sürüşdürmə rejimi: sol düymə ilə çəkəndə kamera fırlanmır, yana gedir
            pg.locator('#pan3dBtn').click(); pg.wait_for_timeout(200)
            ok(pg.evaluate("__skaf.V().ctl.mouseButtons.LEFT===THREE.MOUSE.PAN"), 'sürüşdürmə rejimi açılmadı')
            c0 = pg.evaluate(cam); cx, cy = bb[0] + bb[2] / 2, bb[1] + bb[3] / 2
            pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx - 150, cy, steps=8); pg.mouse.up(); pg.wait_for_timeout(500); c1 = pg.evaluate(cam)
            dp = [c1['p'][i] - c0['p'][i] for i in range(3)]; dt = [c1['t'][i] - c0['t'][i] for i in range(3)]
            ok(sum(abs(dp[i] - dt[i]) for i in range(3)) < 5 and sum(abs(x) for x in dp) > 50, 'sol düymə ilə yana çəkilmədi %s %s' % (dp, dt))
            pg.locator('#pan3dBtn').click(); pg.wait_for_timeout(200)
            ok(pg.evaluate("__skaf.V().ctl.mouseButtons.LEFT===THREE.MOUSE.ROTATE"), 'fırlatma rejiminə qayıtmadı')
        else:
            # iki barmaqla sıxıb-açma (CDP touch)
            cdp = ctx.new_cdp_session(pg); cx, cy = bb[0] + bb[2] / 2, bb[1] + bb[3] / 2
            c0 = pg.evaluate(cam)
            def tp(t, a, b): cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': a[0], 'y': a[1], 'id': 1}, {'x': b[0], 'y': b[1], 'id': 2}]})
            tp('touchStart', (cx - 40, cy), (cx + 40, cy))
            for k in range(1, 9): tp('touchMove', (cx - 40 - k * 12, cy), (cx + 40 + k * 12, cy)); pg.wait_for_timeout(20)
            tp('touchEnd', None, None); pg.wait_for_timeout(500); c1 = pg.evaluate(cam)
            ok(c1['d'] < c0['d'] * 0.7, 'iki barmaqla yaxınlaşmadı %s → %s' % (c0['d'], c1['d']))
            c0 = c1; tp('touchStart', (cx - 40, cy), (cx + 40, cy))
            for k in range(1, 9): tp('touchMove', (cx - 40 + k * 15, cy), (cx + 40 + k * 15, cy)); pg.wait_for_timeout(20)
            tp('touchEnd', None, None); pg.wait_for_timeout(500); c1 = pg.evaluate(cam)
            ok(abs(c1['d'] - c0['d']) < c0['d'] * 0.05 and abs(c1['t'][0] - c0['t'][0]) + abs(c1['t'][2] - c0['t'][2]) > 30, 'iki barmaqla yana çəkilmədi')
        # düymələr
        c0 = pg.evaluate(cam); pg.locator('[data-act="nav3d"][data-v="in"]').click(); pg.wait_for_timeout(300); c1 = pg.evaluate(cam)
        ok(c1['d'] < c0['d'] * 0.9, tag + ': + düyməsi işləmir')
        pg.locator('[data-act="nav3d"][data-v="out"]').click(); pg.wait_for_timeout(300)
        P = pg.evaluate("__skaf.V().ctl.target.toArray()"); s0 = pg.evaluate(proj, P)
        c0 = pg.evaluate(cam); pg.locator('[data-act="nav3d"][data-v="R"]').click(); pg.wait_for_timeout(300)
        s1 = pg.evaluate(proj, P); ok(s1[0] - s0[0] > 30, tag + ': → düyməsi mebeli sağa çəkmir (%s → %s)' % (s0, s1))
        pg.locator('[data-act="nav3d"][data-v="L"]').click(); pg.locator('[data-act="nav3d"][data-v="L"]').click(); pg.wait_for_timeout(300)
        s2 = pg.evaluate(proj, P); ok(s2[0] < s1[0] - 30, tag + ': ← düyməsi işləmir')
        pg.screenshot(path=SHOT + '/nav3d-' + ('m' if mobile else 'd') + '.png')
        pg.locator('.vnav [data-act="view-iso"]').click(); pg.wait_for_timeout(500)
        ctx.close()
    br.close()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('3D gəzinti testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
