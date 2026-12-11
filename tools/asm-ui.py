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
    br.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('yığım təlimatı (brauzer): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur') + ' (%d şkaf növü)' % len(r))
