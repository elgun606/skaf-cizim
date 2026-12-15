# Bütün modullar bir layihədə: «Bütün şkaflar» material/tutacaq hamısına (dəhliz, qarderob, kupe, moydadır, TV, masa, loft da), sərbəst modulda ad və say
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ bütün modullar:', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1280, 'height': 1000}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("(()=>{const p=__skaf.P();p.cabinets=[];p.plan=null;__skaf.renderAll()})()"); pg.wait_for_timeout(300)
    kinds = pg.evaluate("Engine.PRESET_GROUPS.filter(g=>g.id!=='custom').map(g=>g.kinds[0])")
    for k in kinds:
        pg.evaluate("openTpl()"); pg.wait_for_timeout(200)
        pg.evaluate("k=>{const g=Engine.PRESET_GROUPS.find(g=>g.kinds.includes(k));const n=document.querySelector('.tplnav [data-v=\"'+g.id+'\"]');if(n)n.click()}", k); pg.wait_for_timeout(200)
        pg.evaluate("k=>document.querySelector('.tpl[data-kind=\"'+k+'\"]').click()", k); pg.wait_for_timeout(500)
    ok(pg.evaluate("__skaf.P().cabinets.length") == len(kinds), 'modullar əlavə olunmadı: %s' % pg.evaluate("__skaf.P().cabinets.map(c=>c.kind)"))
    pg.evaluate("closeSheets()"); pg.click("[data-tab=olcu]"); pg.wait_for_timeout(300); pg.evaluate("allOn()"); pg.wait_for_timeout(400)
    # fasad / korpus — kataloqdan, hamısına
    pg.locator('.allbox .allmat [data-act=decOpen][data-k=facade]').click(); pg.wait_for_timeout(400)
    d = pg.locator('#decModal .decor').nth(5); did = d.get_attribute('data-v'); d.click(); pg.wait_for_timeout(600)
    r = json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets.map(c=>[c.kind,c.facade]))"))
    ok(all(x[1] == did for x in r), 'fasad hamısına tətbiq olunmadı: %s' % [x for x in r if x[1] != did])
    fp = json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets.map(c=>{const b=Engine.build(c,__skaf.S());return [c.kind,b.mats.facade.id]}))"))
    ok(all(x[1] == did for x in fp), 'fasad detalları köhnə rəngdə: %s' % [x for x in fp if x[1] != did])
    # tutacaq — qapısı/siyirməsi olan hər modula
    pg.select_option('.allbox select[data-all=handle]', 'knob-30'); pg.wait_for_timeout(600)
    hl = json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets.map(c=>{const b=Engine.build(c,__skaf.S());const has=b.parts.some(p=>p.fhw==='door'||p.fhw==='drawer');return [c.kind,has,Engine.normHandle(c.handle).id]}))"))
    ok(all(x[2] == 'knob-30' for x in hl if x[1]), 'tutacaq bəzi modullara tətbiq olunmadı: %s' % [x for x in hl if x[1] and x[2] != 'knob-30'])
    ok(any(x[1] and x[0].startswith(('wr', 'hall', 'tv')) for x in hl), 'sərbəst modulda qapı tapılmadı (test zəifdir)')
    hw = pg.evaluate("Object.keys(Engine.cutList(__skaf.P(),__skaf.S()).hw.handleList)")
    ok(hw == ['knob-30|' + pg.evaluate("Engine.normHandle(__skaf.P().cabinets.find(c=>c.kind.startsWith('wr')).handle).fin")] or all(h.startswith('knob-30') for h in hw), 'hesabda köhnə tutacaq qalıb: %s' % hw)
    # sərbəst modul (dəhliz): ad və say
    i = pg.evaluate("__skaf.P().cabinets.findIndex(c=>c.kind.startsWith('hall'))")
    pg.evaluate("i=>{const u=__skaf.ui();u.all=false;u.cab=i;__skaf.renderAll()}", i); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelectorAll('[data-pane]').forEach(x=>x.hidden=false);document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(200)
    nm = pg.locator('#consForm #in-c-name'); ok(nm.count() == 1, 'dəhliz modulunda «Adı» yoxdur')
    if nm.count():
        nm.fill('Dəhliz — test'); nm.dispatch_event('change'); pg.wait_for_timeout(300)
        ok(pg.evaluate("__skaf.C().name") == 'Dəhliz — test', 'ad yazılmadı')
    st = pg.locator('#consForm .step[data-k="c.qty"] [data-act=inc]'); ok(st.count() == 1, 'dəhliz modulunda «Neçə ədəd» yoxdur')
    if st.count():
        st.click(); pg.wait_for_timeout(400)
        ok(pg.evaluate("__skaf.C().qty") == 2, 'say artmadı')
        ok(pg.evaluate("__skaf.C().gen && __skaf.C().gen.t") == 'hall', 'say dəyişəndə şablon itdi')
    ok(not errs, 'JS xətaları: %s' % errs[:3])
    br.close()
print('Bütün modullar: ' + ('problem yoxdur' if not bad else '%d problem' % len(bad)))
raise SystemExit(1 if bad else 0)
