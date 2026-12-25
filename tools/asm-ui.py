# Yığım təlimatı PDF — brauzerdə: hər növ şkaf üçün səhifələr xətasız qurulur, detallar kəsim nömrəsi alır
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ yığım (brauzer):', m)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1400, 'height': 1000}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    r = json.loads(pg.evaluate("""(()=>{const S0=Engine.normSettings({}),out=[];const p=__skaf.P();
      p.cabinets=Object.keys(Engine.PRESETS).map(k=>Engine.normCabinet(Engine.newCabinet(k,S0),S0));
      p.cabinets.forEach((c,ci)=>{try{const doc=pdfDoc('Yığım');pAsmCabinet(doc,ci);const num=asmNumMap(ci),b=Engine.build(c,S0);
        const miss=b.parts.filter(q=>q.box&&!q.leg&&!q.noCut&&!q.metal&&q.group!=='metal'&&num(q)==null).map(q=>q.name);
        out.push({k:c.kind,pages:doc.pages.length,miss});}catch(e){out.push({k:c.kind,err:String(e)})}});return JSON.stringify(out)})()"""))
    for x in r:
        ok('err' not in x, 'xəta %s: %s' % (x['k'], x.get('err')))
        ok(x.get('pages', 0) >= 1, 'səhifə yoxdur: %s' % x['k'])
        ok(not x.get('miss'), 'nömrəsiz detal %s: %s' % (x['k'], x.get('miss')))
    # düymə ilə əsl PDF: yüklənən fayl
    pg.evaluate("(()=>{const p=__skaf.P(),S0=Engine.normSettings({});p.cabinets=[Engine.normCabinet(Engine.newCabinet('hinged',S0),S0)];})()")
    pg.click('[data-tab=kesim]'); pg.wait_for_timeout(600)
    with pg.expect_download(timeout=60000) as dl:
        pg.click('[data-act=pdfAsm]')
    f = dl.value.path(); data = open(f, 'rb').read()
    ok(data[:5] == b'%PDF-' and len(data) > 20000 and dl.value.suggested_filename.startswith('Yigim telimati'), 'PDF yüklənmədi: %s %d' % (dl.value.suggested_filename, len(data)))
    with pg.expect_download(timeout=60000) as dl2:
        pg.click('[data-act=pdfShop]')
    ok(open(dl2.value.path(), 'rb').read()[:5] == b'%PDF-', 'sex PDF-i pozuldu')
    # kəsim siyahısı (E görünüşü): deşmə ayrıca sütunda, kromka sözlə
    pg.click('[data-tab=olcu]'); pg.wait_for_timeout(300)
    pg.click('#cabChips [data-act=addCabSheet]'); pg.wait_for_timeout(300); pg.click('[data-act=tplGrp][data-v=wardrobe]'); pg.wait_for_timeout(300)
    pg.click('[data-act=addCab][data-kind=hinged]'); pg.wait_for_timeout(700)
    pg.click('[data-tab=kesim]'); pg.wait_for_timeout(800)
    ok(json.loads(pg.evaluate("JSON.stringify(edgeHuman([2,0,0.4,0]))")) == ['2 mm: 1 uzun', '0,4 mm: 1 qısa'], 'kromka mətni səhv')
    ok(json.loads(pg.evaluate("JSON.stringify(edgeHuman([2,2,2,2]))")) == ['2 mm: 2 uzun, 2 qısa'] and json.loads(pg.evaluate("JSON.stringify(edgeHuman([0,0,0,0]))")) == ['kromkasız'], 'kromka mətni səhv (2)')
    hd = pg.evaluate("[...document.querySelectorAll('.cutE')[0].querySelectorAll('thead th')].map(t=>t.textContent).join('|')")
    ok(hd == '№|Detal|Uzunluq|En|Say|Kromka|Deşmə və qeyd', 'başlıq səhv: ' + hd)
    nrows = pg.evaluate("document.querySelectorAll('.cutE tbody tr:not(.cabh):not(.drrow)').length")
    want = pg.evaluate("Engine.cutList(__skaf.P(),__skaf.S(),(__skaf.ui().cutView==='all'?false:__skaf.ui().cutView==='cab'?true:'mod')).groups.reduce((a,g)=>a+g.rows.length,0)")   # cədvəlin özü kimi: şkaflara bölünmüş və ya birləşmiş
    ok(nrows == want, 'sətir sayı %s ≠ %s' % (nrows, want))
    door = pg.evaluate("(()=>{const r=[...document.querySelectorAll('.cutE tbody tr.has-dr')].find(t=>/Qapı/.test(t.querySelector('td.nm b').textContent));return r?r.querySelector('td.dr').textContent:''})()")
    ok('Petlə Ø35' in door and 'altdan 100' in door and 'Tutacaq' in door and 'soldan' in door, 'qapının deşmə xanası səhv: ' + door[:120])
    ok(pg.evaluate("document.querySelectorAll('.cutE tr.drrow').length") == pg.evaluate("document.querySelectorAll('.cutE tr.has-dr').length"), 'telefon üçün deşmə sətri yoxdur')
    ok(pg.evaluate("getComputedStyle(document.querySelector('.cutE tr.drrow')).display") == 'none', 'kompüterdə telefon sətri görünür')
    pg.set_viewport_size({'width': 390, 'height': 900}); pg.wait_for_timeout(300)
    ok(pg.evaluate("getComputedStyle(document.querySelector('.cutE tr.drrow')).display") == 'table-row' and pg.evaluate("getComputedStyle(document.querySelector('.cutE td.dr')).display") == 'none', 'telefonda deşmə sətri görünmür')
    # kombi şkafı: balkon qrupu, bölmə redaktoru
    pg.set_viewport_size({'width': 1400, 'height': 1000}); pg.click('[data-tab=olcu]'); pg.wait_for_timeout(300)
    pg.click('#cabChips [data-act=addCabSheet]'); pg.wait_for_timeout(300); pg.click('[data-act=tplGrp][data-v=balcony]'); pg.wait_for_timeout(300)
    ok(pg.locator('[data-act=addCab][data-kind^=kombi]').count() == 3, 'balkon qrupunda 3 kombi şablonu yoxdur')
    pg.click('[data-act=addCab][data-kind=kombi3]'); pg.wait_for_timeout(700)
    pg.click('[data-act=pane][data-v=sec]'); pg.wait_for_timeout(300)
    pg.click('[data-act=secNext]'); pg.wait_for_timeout(300)
    ok(pg.locator('#secEd .kombibox').count() == 1 and pg.locator('#secEd [data-act=secPreset]').count() == 0, 'kombi bölməsinin redaktoru görünmür')
    pg.fill('#in-s-kombi-W', '520'); pg.dispatch_event('#in-s-kombi-W', 'change'); pg.wait_for_timeout(400)
    ok(pg.evaluate("__skaf.P().cabinets[__skaf.ui().cab].sections[1].kombi.W") == 520 and pg.evaluate("Engine.build(__skaf.P().cabinets[__skaf.ui().cab], Engine.normSettings({})).warn.some(w=>/bölmə dardır/.test(w))"), 'kombi eni dəyişmədi və ya xəbərdarlıq yoxdur')
    pg.click('[data-act=kombiSet][data-f=flue][data-v=back]'); pg.wait_for_timeout(300)
    ok(pg.evaluate("__skaf.P().cabinets[__skaf.ui().cab].sections[1].kombi.flue") == 'back', 'tüstü borusu seçimi işləmədi')
    pg.click('[data-act=kombiSet][data-f=below][data-v=drawers]'); pg.wait_for_timeout(300)
    ok(pg.locator('#in-s-kombi-bn').count() == 1 and pg.evaluate("Engine.build(__skaf.P().cabinets[__skaf.ui().cab], Engine.normSettings({})).secs[1].drawers.length") == 2, 'kombinin altına siyirmə qoyulmadı')
    pg.click('[data-act=kombiSet][data-f=below][data-v=shelves]'); pg.wait_for_timeout(300)
    ok(pg.evaluate("Engine.build(__skaf.P().cabinets[__skaf.ui().cab], Engine.normSettings({})).secs[1].shelves.length") == 2, 'kombinin altına rəf qoyulmadı')
    pg.click('[data-act=kombiTog]'); pg.wait_for_timeout(300)
    ok(pg.evaluate("__skaf.P().cabinets[__skaf.ui().cab].sections[1].kombi") is None and pg.locator('#secEd [data-act=secPreset]').count() > 0, 'kombi söndürülmədi')
    pg.click('[data-act=secPrev]'); pg.wait_for_timeout(300); pg.click('[data-act=kombiTog]'); pg.wait_for_timeout(300)
    ok(pg.evaluate("JSON.stringify(__skaf.P().cabinets[__skaf.ui().cab].sections.map(s=>!!s.kombi))") == '[true,false,false]', 'kombi başqa bölməyə keçmədi')
    br.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('yığım təlimatı (brauzer): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur') + ' (%d şkaf növü)' % len(r))
