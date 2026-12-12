# Konstruksiya bölməsi: sahələr mövzu qruplarındadır, heç biri itməyib, açıq qrup redaktədən sonra açıq qalır, başlıqdakı qısa yazı yenilənir
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ konstruksiya (brauzer):', m)
# sahə → gözlənilən qrup ('' — qrupdan kənarda, həmişə görünür)
WHERE = {
    'c.name': '', 'c.qty': '',
    'c.doors.type': 'doors', 'c.drawerType': 'doors',
    'c.body': 'mat', 'c.facade': 'mat', 'c.back': 'mat',
    'c.top': 'body', 'c.bottom': 'body', 'c.antresol': 'body',
    'c.plinth.type': 'base', 'c.plinth.h': 'base',
    'c.backType': 'back',
    'c.wall.bh': 'wall', 'c.wall.lt': 'wall', 'c.elev': 'wall', 'c.trim.l': 'wall', 'c.trim.top': 'wall',
    'c.join': 'join',
}
GROUPS = ['doors', 'mat', 'body', 'base', 'back', 'wall', 'join']
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 390, 'height': 844}, has_touch=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("(()=>{localStorage.clear();const p=__skaf.P();p.cabinets.push(Engine.newCabinet('hinged',__skaf.S()));const u=__skaf.ui();u.cab=p.cabinets.length-1;u.sketch=false;u.pane='cons';delete u.consOpen;__skaf.renderAll()})()"); pg.wait_for_timeout(600)
    got = pg.evaluate("[...document.querySelectorAll('#consForm details.cg')].map(d=>d.dataset.cg)")
    ok(got == GROUPS, 'qruplar: %s' % got)
    ok(pg.evaluate("[...document.querySelectorAll('#consForm details.cg')].filter(d=>d.open).map(d=>d.dataset.cg)") == ['doors'], 'ilk açılışda yalnız «Qapı və siyirmə» açıq olmalıdır')
    for k, g in WHERE.items():
        w = pg.evaluate("(k)=>{const e=document.querySelector('#consForm [data-k=\"'+k+'\"],#consForm [data-set=\"'+k+'\"]');if(!e)return null;const d=e.closest('details.cg');return d?d.dataset.cg:''}", k)
        ok(w == g, '%s: qrup %r, gözlənilən %r' % (k, w, g))
    ok(pg.locator('#consForm [data-act=dupCab]').count() == 1 and pg.locator('#consForm [data-act=stdFromCab]').count() == 2, 'kopyala/sil və standart düymələri itib')
    ok(pg.evaluate("[...document.querySelectorAll('#consForm details.cg .cgv')].every(e=>e.textContent.trim().length>0)"), 'qrup başlığında qısa yazı boşdur')
    # qrupu aç, sahəni dəyiş (forma yenidən çəkilir) — qrup açıq qalır, başlıq yenilənir
    pg.locator('#consForm details.cg[data-cg=back] > summary').click(); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.querySelector('#consForm details.cg[data-cg=back]').open"), 'arxalıq qrupu açılmadı')
    pg.locator('#consForm [data-set="c.backType"][data-v=ldsp]').click(); pg.wait_for_timeout(400)
    ok(pg.evaluate("__skaf.C().backType") == 'ldsp', 'arxalıq LDSP olmadı')
    ok(pg.evaluate("document.querySelector('#consForm details.cg[data-cg=back]').open"), 'redaktədən sonra arxalıq qrupu bağlandı')
    ok(pg.evaluate("document.querySelector('#consForm details.cg[data-cg=back] .cgv').textContent") == 'LDSP', 'arxalıq başlığı yenilənmədi')
    pg.locator('#consForm details.cg[data-cg=base] > summary').click(); pg.wait_for_timeout(200)
    pg.locator('#consForm [data-set="c.plinth.type"][data-v=legs]').click(); pg.wait_for_timeout(400)
    ok('Ayaq' in pg.evaluate("document.querySelector('#consForm details.cg[data-cg=base] .cgv').textContent"), 'sokol başlığı yenilənmədi')
    ok(pg.locator('#consForm details.cg[data-cg=base] .legs').count() == 1, 'ayaq seçimi sokol qrupunda deyil')
    # qrupu bağla — bağlı qalır (yadda saxlanır), səhifə yenilənəndə də
    pg.locator('#consForm details.cg[data-cg=doors] > summary').click(); pg.wait_for_timeout(200)
    pg.evaluate("saveNow()"); pg.wait_for_timeout(300); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("(()=>{const u=__skaf.ui();u.pane='cons';__skaf.renderAll()})()"); pg.wait_for_timeout(500)
    ok(pg.evaluate("[...document.querySelectorAll('#consForm details.cg')].filter(d=>d.open).map(d=>d.dataset.cg).sort()") == ['back', 'base'], 'açıq/bağlı vəziyyət yadda qalmadı: %s' % pg.evaluate("[...document.querySelectorAll('#consForm details.cg')].filter(d=>d.open).map(d=>d.dataset.cg)"))
    # mətbəx alt modulu: «Mətbəx səthi» qrupu var, səth açarı onun içindədir
    pg.evaluate("(()=>{const p=__skaf.P();p.cabinets.push(Engine.newCabinet('base',__skaf.S()));__skaf.ui().cab=p.cabinets.length-1;__skaf.renderAll()})()"); pg.wait_for_timeout(500)
    ok(pg.evaluate("(()=>{const e=document.querySelector('#consForm [data-toggle=\"c.worktop.on\"]');return e&&e.closest('details.cg')?e.closest('details.cg').dataset.cg:null})()") == 'wt', 'mətbəx səthi öz qrupunda deyil')
    br.close()
for e in errs: bad.append('JS xətası: ' + e); print('■ JS xətası:', e)
if bad: raise SystemExit(1)
print('konstruksiya (brauzer): problem yoxdur')
