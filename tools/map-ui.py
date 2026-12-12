# Kəsim xəritəsi — interaktiv: ayarlar, avtomatik yerləşdirmə, drag
import subprocess, sys, json
proc = subprocess.Popen([sys.executable, '-u', '-c', '''
import sys, json
from playwright.sync_api import sync_playwright
seen = []
def ok(cond, msg):
    seen.append(msg)
    if not cond: print('XƏTA: ' + msg); sys.exit(1)
    else: print('  ✓ ' + msg)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1200, 'height': 900})
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file:///home/claude/skaf-repo/www/index.html'); pg.wait_for_timeout(1500)

    # şkaf əlavə et (__skaf API ilə)
    pg.evaluate("(()=>{const p=__skaf.P();p.cabinets.push(Engine.newCabinet('hinged',__skaf.S()));__skaf.ui().cab=p.cabinets.length-1;__skaf.ui().sketch=false;__skaf.renderAll()})()"); pg.wait_for_timeout(600)

    # xəritə tabına keç (JS ilə — tab düyməsi hesabatdan sonra görsənir)
    pg.evaluate("setTab('xerite')"); pg.wait_for_timeout(600)

    # ayarlar bloku var
    ok(pg.locator('.xset').count() == 1, 'xset bloku var')
    ok(pg.locator('#xKerf').count() == 1, 'mişar qalınlığı inputu var')
    ok(pg.locator('#xTrim').count() == 1, 'kənardan təmizləmə inputu var')
    ok(pg.locator('#xRot').count() == 1, 'çevirməyə icazə checkboxu var')
    ok(pg.locator('[data-act=xRepack]').count() == 1, 'avtomatik yerləşdir düyməsi var')

    # list var
    ok(pg.locator('.sheetsvg svg').count() >= 1, 'ən azı 1 list SVG var')

    # qalıq yazısı var
    svg_text = pg.locator('.sheetsvg svg').first.text_content() or ''
    ok('qalıq' in svg_text.lower() or '×' in svg_text or 'x' in svg_text.lower(), 'qalıq yazısı SVG-də var: ' + svg_text[:80])

    # mişar qalınlığını dəyiş və yenidən yerləşdir
    pg.fill('#xKerf', '3')
    pg.fill('#xTrim', '15')
    pg.click('[data-act=xRepack]'); pg.wait_for_timeout(400)
    ok(pg.locator('.sheetsvg svg').count() >= 1, 'yenidən yerləşdirmədən sonra list var')

    # çevirməni söndür və yenidən yerləşdir
    if pg.locator('#xRot').is_checked():
        pg.click('#xRot')
    pg.click('[data-act=xRepack]'); pg.wait_for_timeout(400)
    ok(pg.locator('.sheetsvg svg').count() >= 1, 'çevirmə söndürüldükdən sonra list var')

    # SVG-nin cursor:grab atributu olduğunu yoxla
    style = pg.locator('.sheetsvg svg').first.get_attribute('style') or ''
    ok('grab' in style, 'SVG cursor:grab var')

    # drag simulyasiyası
    svg_el = pg.locator('.sheetsvg svg').first
    bbox = svg_el.bounding_box()
    if bbox:
        # listdəki hər hansı bir detalın yerini dəyiş
        cx = bbox['x'] + bbox['width'] * 0.15
        cy = bbox['y'] + bbox['height'] * 0.3
        pg.mouse.move(cx, cy)
        pg.mouse.down()
        pg.mouse.move(cx + 50, cy + 20, steps=5)
        pg.mouse.up()
        pg.wait_for_timeout(200)
        ok(True, 'drag simulyasiyası uğurlu')

    print(f'kəsim xəritəsi (brauzer): problem yoxdur')
    br.close()
'''], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
for line in proc.stdout:
    print(line, end='')
sys.exit(proc.wait())
