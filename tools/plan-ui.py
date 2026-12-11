# Otaq planı — brauzerdə: əllə çəkmə, rəqəmlə uzunluq (klaviatura və istiqamət düymələri), yazıya toxunub düzəliş, küncü sürüşdürmə
# İşə salmaq: python3 tools/plan-ui.py  (playwright + chrome lazımdır)
import os, sys, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ otaq (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1400, 'height': 1000}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.click('[data-act=pane][data-v=room]'); pg.wait_for_timeout(300)
    pg.click('[data-act=layout][data-v=plan]'); pg.wait_for_timeout(500)
    ok(pg.evaluate("__skaf.P().plan.on") is True, 'ölçülmüş otaq açılmadı')
    pg.click('[data-act=planDraw]'); pg.wait_for_timeout(300); pg.locator('#planSvg').scroll_into_view_if_needed()
    def scr(wx, wz):
        r = pg.evaluate("(()=>{const el=document.getElementById('planSvg'),b=el.getBoundingClientRect(),t=el._tf;return [b.left,b.top,t.ox,t.pad,t.k,t.x0,t.z0]})()")
        return r[0] + r[2] + (wx - r[5]) * r[4], r[1] + r[3] + (wz - r[6]) * r[4]
    x, y = scr(0, 0); pg.mouse.click(x, y); pg.wait_for_timeout(150)
    x, y = scr(2000, 40); pg.mouse.move(x, y); pg.keyboard.type('3300'); pg.wait_for_timeout(100)
    ok('3300▌' in pg.inner_text('#planSvg'), 'yazılan rəqəm planda görünmür')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
    x, y = scr(3330, 1500); pg.mouse.move(x, y); pg.keyboard.type('2500'); pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
    pg.fill('#pdLen', '3300'); pg.click('[data-act=planDir][data-v="180"]'); pg.wait_for_timeout(250)
    ok(pg.evaluate("JSON.stringify(__skaf.ui().pdraw.pts)") == '[[0,0],[3300,0],[3300,2500],[0,2500]]', 'rəqəmlə qoyulan nöqtələr səhv: ' + pg.evaluate("JSON.stringify(__skaf.ui().pdraw.pts)"))
    # çəkərkən seqmentin yazısına toxunub düzəliş: sonrakı nöqtələr sürüşür
    pg.locator('#planSvg text[data-edit="S:0"]').dispatch_event('pointerdown'); pg.wait_for_timeout(150)
    pg.keyboard.press('Control+a'); pg.keyboard.type('3500'); pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
    ok(pg.evaluate("JSON.stringify(__skaf.ui().pdraw.pts)") == '[[0,0],[3500,0],[3500,2500],[200,2500]]', 'çəkərkən uzunluq düzəlişi səhv: ' + pg.evaluate("JSON.stringify(__skaf.ui().pdraw.pts)"))
    # çəkərkən küncün bucağına toxunub dəyiş: sonrakı nöqtələr fırlanır, uzunluqlar dəyişmir
    pg.locator('#planSvg [data-edit="C:1"]').dispatch_event('pointerdown'); pg.wait_for_timeout(150)
    ok(pg.locator('.pinl').count() == 1, 'çəkərkən bucağa toxunanda qutu açılmadı')
    pg.keyboard.press('Control+a'); pg.keyboard.type('120'); pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
    P2 = json.loads(pg.evaluate("JSON.stringify(__skaf.ui().pdraw.pts)"))
    import math
    def angb(a, b, c):
        u = (a[0]-b[0], a[1]-b[1]); v = (c[0]-b[0], c[1]-b[1]); return math.degrees(math.acos((u[0]*v[0]+u[1]*v[1]) / (math.hypot(*u)*math.hypot(*v))))
    ok(abs(angb(P2[0], P2[1], P2[2]) - 120) < 0.5 and abs(math.hypot(P2[2][0]-P2[1][0], P2[2][1]-P2[1][1]) - 2500) < 2, 'çəkərkən bucaq düzəlişi səhv: %s' % P2)
    pg.locator('#planSvg [data-edit="C:1"]').dispatch_event('pointerdown'); pg.wait_for_timeout(150)
    pg.keyboard.press('Control+a'); pg.keyboard.type('90'); pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
    ok(json.loads(pg.evaluate("JSON.stringify(__skaf.ui().pdraw.pts)")) == [[0,0],[3500,0],[3500,2500],[200,2500]], 'bucaq 90-a qaytarılanda nöqtələr yerinə qayıtmadı: ' + pg.evaluate("JSON.stringify(__skaf.ui().pdraw.pts)"))
    pg.click('[data-act=planUndo]'); pg.wait_for_timeout(200)
    pg.fill('#pdLen', '3500'); pg.press('#pdLen', 'Enter'); pg.wait_for_timeout(250)   # Enter: əvvəlki istiqamət (↓) — səhv olsa da sınayırıq
    pg.click('[data-act=planUndo]'); pg.wait_for_timeout(200)
    pg.fill('#pdLen', '3500'); pg.click('[data-act=planDir][data-v="180"]'); pg.wait_for_timeout(250)
    # uzun divar yazılanda iş sahəsi böyüyür; tam ekran
    vb0 = json.loads(pg.evaluate("JSON.stringify(__skaf.ui().pdraw.vb)"))
    pg.evaluate("document.activeElement && document.activeElement.blur()"); pg.keyboard.type('15000'); pg.wait_for_timeout(200)
    vb1 = json.loads(pg.evaluate("JSON.stringify(__skaf.ui().pdraw.vb)"))
    ok(vb1['x1'] - vb1['x0'] > 15000 and vb1['z1'] - vb1['z0'] > 15000, 'uzun divar üçün iş sahəsi böyümədi: %s → %s' % (vb0, vb1))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    h0 = pg.evaluate("document.getElementById('planSvg').getBoundingClientRect().height")
    pg.click('[data-act=planFS]'); pg.wait_for_timeout(300)
    fs = pg.evaluate("(()=>{const w=document.getElementById('planWrap'),r=w.getBoundingClientRect();return [w.classList.contains('pfs'), Math.round(r.width), Math.round(r.height), document.getElementById('planSvg').getBoundingClientRect().height]})()")
    ok(fs[0] and fs[1] >= 1390 and fs[2] >= 990 and fs[3] > h0, 'tam ekran işləmədi: %s (əvvəl %s)' % (fs, h0))
    ok(pg.locator('#pdLen').is_visible(), 'tam ekranda uzunluq sahəsi görünmür')
    pg.click('[data-act=planFS]'); pg.wait_for_timeout(300)
    ok(not pg.evaluate("document.getElementById('planWrap').classList.contains('pfs')"), 'tam ekrandan çıxmadı')
    pg.click('[data-act=planDrawClose]'); pg.wait_for_timeout(400)
    W = pg.evaluate("JSON.stringify(__skaf.P().plan.walls.map(w=>[w.L,w.ang]))")
    ok(W == '[[3500,90],[2500,90],[3500,90],[2500,90]]', 'çəkilmiş otaq səhv: ' + W)
    # plandakı yazıya toxunub divarın uzunluğunu və bucağı dəyiş
    pg.locator('#planSvg text[data-edit="L:1"]').dispatch_event('pointerdown'); pg.wait_for_timeout(150)
    ok(pg.locator('.pinl').count() == 1 and pg.evaluate("document.activeElement.classList.contains('pinl')"), 'yazıya toxunanda düzəliş qutusu açılmadı')
    pg.keyboard.press('Control+a'); pg.keyboard.type('2600'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    ok(pg.evaluate("__skaf.P().plan.walls[1].L") == 2600, 'divarın uzunluğu yazıdan dəyişmədi')
    pg.locator('#planSvg [data-edit="A:0"]').dispatch_event('pointerdown'); pg.wait_for_timeout(150)
    pg.keyboard.press('Control+a'); pg.keyboard.type('91,5'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    ok(pg.evaluate("__skaf.P().plan.walls[0].ang") == 91.5, 'bucaq yazıdan dəyişmədi')
    pg.locator('#planSvg text[data-edit="L:2"]').dispatch_event('pointerdown'); pg.wait_for_timeout(150); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    ok(pg.evaluate("__skaf.P().plan.walls[2].L") == 3500 and pg.locator('.pinl').count() == 0, 'Escape düzəlişi ləğv etmədi')
    # küncü sürüşdür
    c = pg.locator('#planSvg circle[data-corner="2"]'); b = c.bounding_box(); before = pg.evaluate("JSON.stringify(__skaf.P().plan.walls)")
    pg.mouse.move(b['x'] + 9, b['y'] + 9); pg.mouse.down(); pg.mouse.move(b['x'] + 50, b['y'] + 40, steps=5); pg.mouse.up(); pg.wait_for_timeout(400)
    ok(pg.evaluate("JSON.stringify(__skaf.P().plan.walls)") != before, 'küncü sürüşdürmək divarları dəyişmədi')
    # sürüşdürmə: pəncərə divar boyu və başqa divara, şkaf sırada və başqa divara
    pg.evaluate("()=>{const p=__skaf.P(); p.cabinets.length=0; p.plan = Engine.normPlan({on:true});}")
    pg.click('.pwname[data-v="0"]'); pg.wait_for_timeout(200)
    pg.click('#cabChips [data-act=addCabSheet]'); pg.wait_for_timeout(300); pg.click('[data-act=addCab][data-kind=base]'); pg.wait_for_timeout(400)
    for k in ['baseDrawers', 'sink']:
        pg.click('#cabChips [data-act=addCabSheet]'); pg.wait_for_timeout(300); pg.click('[data-act=addCab][data-kind=%s]' % k); pg.wait_for_timeout(400)
    pg.click('[data-act=pane][data-v=room]'); pg.wait_for_timeout(300)
    pg.click('[data-act=planAdd][data-v=window]'); pg.wait_for_timeout(300); pg.locator('#planSvg').scroll_into_view_if_needed()
    def drag(a, b):
        x, y = scr(*a); pg.mouse.move(x, y); pg.mouse.down(); x2, y2 = scr(*b); pg.mouse.move(x2, y2, steps=8); pg.mouse.up(); pg.wait_for_timeout(450)
    L0 = pg.evaluate("__skaf.P().plan.walls[0].L"); wx = pg.evaluate("__skaf.P().plan.objs[0].x"); ww = pg.evaluate("__skaf.P().plan.objs[0].W")
    drag((wx + ww / 2, -55), (wx + ww / 2 - 300, -55))
    ok(abs(pg.evaluate("__skaf.P().plan.objs[0].x") - (wx - 300)) <= 20 and pg.evaluate("__skaf.P().plan.objs[0].w") == 0, 'pəncərə divar boyu sürüşmədi')
    st = lambda: json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets.map(c=>[c.kind,c.pw,c.pgap]))"))
    drag((300, 300), (300 + 2300, 300))
    s1 = st(); ok([k for k, _, _ in s1] == ['baseDrawers', 'sink', 'base'] and s1[2][2] > 0, 'şkaf sırada yerini dəyişmədi: ' + str(s1))
    # ortadakı (sink) sola sürüşdürülür — arxadakı şkaf yerində qalmalıdır
    R0 = json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets.map((c,i)=>i))"))
    before = pg.evaluate("(()=>{const p=__skaf.P();return p.cabinets.map(c=>c.pgap)})()")
    ok(pg.evaluate("__skaf.P().plan.walls[0].L") == L0, 'sürüşdürmə divarı dəyişdi')
    # bir hərəkətdə irəli-geri: başlanğıc vəziyyətə qayıtmalıdır (qonşuların boşluğu yığılıb pozulmamalıdır)
    s0 = st(); x, y = scr(300, 300); pg.mouse.move(x, y); pg.mouse.down()
    for tx in [900, 1500, 2100, 2700, 1500, 900, 300]:
        x2, y2 = scr(tx, 300); pg.mouse.move(x2, y2, steps=4)
    pg.mouse.up(); pg.wait_for_timeout(450)
    ok(st() == s0, 'irəli-geri sürüşdürəndən sonra sıra/boşluq pozuldu: %s → %s' % (s0, st()))
    br.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('otaq planı (brauzer): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
sys.exit(1 if bad else 0)
