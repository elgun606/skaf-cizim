# Hər şablonda ölçü / parametr sahələrini dəyişib yoxlayır: kəsim siyahısı (proqramın göstərdiyi) layihənin indiki detalları ilə eynidir?
# Sahə dəyişəndə detallar dəyişmirsə — «təsirsiz sahə» kimi qeyd olunur. İstifadə: python3 tools/cutsync-ui.py [kind1,kind2 | hamısı]
import os, sys, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
arg = sys.argv[1] if len(sys.argv) > 1 else 'hamısı'
bad = []; noeff = []; errs = []
SIG = """(()=>{const p=__skaf.P(),S=__skaf.S(),m=__skaf.cutMode();
  const sig=cut=>{const a=[];cut.groups.forEach(g=>g.rows.forEach(r=>{for(let i=0;i<r.qty;i++)a.push(g.mat.id+':'+Math.round(r.cL)+'x'+Math.round(r.cW))}));return a.sort().join(',')};
  const app=__skaf.calc().cut, fresh=Engine.cutList(p,S,m);
  const b=Engine.build(__skaf.C(),S), bs=b.parts.map(q=>q.name+':'+Math.round(q.L)+'x'+Math.round(q.Wd)).sort().join(',');
  return {app:sig(app), fresh:sig(fresh), bs, n:fresh.total}})()"""
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(400)
    kinds = pg.evaluate("[...document.querySelectorAll('.tpl[data-kind]')].map(e=>e.dataset.kind)")
    kinds = list(dict.fromkeys(kinds))
    if arg != 'hamısı': kinds = [k for k in kinds if k in arg.split(',')]
    pg.keyboard.press('Escape')
    nf = 0
    for ki, kind in enumerate(kinds):
        pg.evaluate("(()=>{const p=__skaf.P();p.cabinets.length=0;__skaf.renderAll()})()"); pg.wait_for_timeout(100)
        pg.evaluate("openTpl()"); pg.wait_for_timeout(250)
        loc = pg.locator('.tpl[data-kind="%s"]' % kind)
        if loc.count() == 0: continue
        loc.first.evaluate('e=>e.click()'); pg.wait_for_timeout(500)
        if pg.locator('#dlg').is_visible(): pg.locator('#dlgIn .btn.pri').first.evaluate('e=>e.click()'); pg.wait_for_timeout(300)
        # ölçü və parametr sahələri (c.* — şkafın özü)
        ks = pg.evaluate("[...document.querySelectorAll('#cabArea .step[data-k^=\"c.\"]')].map(e=>e.dataset.k)")
        ks = list(dict.fromkeys(ks))[:10]
        s0 = pg.evaluate(SIG)
        if s0['app'] != s0['fresh']: bad.append('%s: açılışda kəsim köhnədir' % kind)
        for k in ks:
            st = pg.locator('#cabArea .step[data-k="%s"]' % k)
            if st.count() == 0: continue
            v0 = pg.evaluate("k=>{const e=document.querySelector('#cabArea .step[data-k=\"'+k+'\"] input');return e?e.value:null}", k)
            btn = st.first.locator('[data-act=inc]')
            if btn.is_disabled(): btn = st.first.locator('[data-act=dec]')
            btn.evaluate('e=>e.click()'); pg.wait_for_timeout(220)
            if pg.locator('#dlg').is_visible(): pg.locator('#dlgIn .btn.pri').first.evaluate('e=>e.click()'); pg.wait_for_timeout(250)
            s1 = pg.evaluate(SIG); nf += 1
            v1 = pg.evaluate("k=>{const e=document.querySelector('#cabArea .step[data-k=\"'+k+'\"] input');return e?e.value:null}", k)
            if s1['app'] != s1['fresh']: bad.append('%s: «%s» dəyişəndə kəsim yenilənmədi' % (kind, k))
            if v1 != v0 and s1['bs'] == s0['bs'] and s1['fresh'] == s0['fresh']: noeff.append('%s: %s %s→%s' % (kind, k, v0, v1))
            s0 = s1
        # Kəsim bölməsində göstərilən detal sayı
        pg.click('[data-tab="kesim"]'); pg.wait_for_timeout(250)
        shown = pg.evaluate("(()=>{const k=document.querySelector('#tabKesim .kpi b, .kpi b');return k?k.textContent:''})()")
        if shown and str(s0['n']) != shown.strip(): bad.append('%s: Kəsimdə %s detal, olmalı %d' % (kind, shown, s0['n']))
        pg.click('[data-tab="olcu"]'); pg.wait_for_timeout(150)
        if ki % 25 == 24: print('... %d / %d şablon' % (ki + 1, len(kinds)), flush=True)
    br.close()
print('Yoxlanan: %d şablon, %d sahə dəyişikliyi' % (len(kinds), nf))
for b in bad: print('■ ' + b)
print('Təsirsiz sahələr (%d):' % len(noeff)); [print('  · ' + x) for x in noeff[:80]]
if errs: print('JS səhvi:', errs[:3])
print('Kəsim sinxron (brauzer): ' + ('problem yoxdur' if not bad and not errs else '%d problem' % (len(bad) + len(errs))))
