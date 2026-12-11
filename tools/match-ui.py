# Təsvirdən şkaf — brauzerdə: bazadan namizədlər, kartla əlavə, geri al; heç bir xarici sorğu getməməlidir
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []; seen = []
def ok(c, m):
    if not c: bad.append(m); print('■ AI (brauzer):', m)
REPLY = {'note': 'Pəncərə altı şkaf quruldu', 'cabinets': [{'name': 'Pəncərə altı', 'kind': 'open', 'W': 1800, 'H': 850, 'D': 400, 'doors': {'type': 'hinged', 'count': 0}, 'sections': [{'w': 500, 'doors': 1, 'shelves': 1}, {'w': 700, 'doors': 0, 'shelves': 0}, {'w': 0, 'doors': 1, 'shelves': 1}]}]}
EDIT = {'note': 'Hündürlük 900 edildi', 'cabinets': [{'name': 'Pəncərə altı', 'kind': 'open', 'W': 1800, 'H': 900, 'D': 400, 'sections': [{'w': 0, 'shelves': 2}]}]}
mode = {'status': 200, 'reply': REPLY}
def anthropic(route):
    req = route.request; h = req.headers; body = json.loads(req.post_data or '{}'); seen.append(('a', h.get('x-api-key'), h.get('anthropic-dangerous-direct-browser-access'), body))
    if mode['status'] != 200: return route.fulfill(status=mode['status'], content_type='application/json', body=json.dumps({'error': {'message': 'invalid x-api-key'}}), headers={'access-control-allow-origin': '*'})
    route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps({'content': [{'type': 'text', 'text': 'Budur:\n```json\n' + json.dumps(mode['reply'], ensure_ascii=False) + '\n```'}]}))
def openai(route):
    req = route.request; body = json.loads(req.post_data or '{}'); seen.append(('o', req.headers.get('authorization'), body.get('model'), body))
    route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps({'choices': [{'message': {'content': json.dumps(mode['reply'], ensure_ascii=False)}}]}))
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1400, 'height': 1000}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.route('https://api.anthropic.com/**', anthropic); pg.route('https://api.openai.com/**', openai)
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    n0 = pg.evaluate("__skaf.P().cabinets.length")
    pg.click('#cabChips [data-act=aiOpen]'); pg.wait_for_timeout(300)
    ok(pg.locator('#shAi:not([hidden]) #aiTxt').count() == 1 and pg.locator('#aiBody [data-ait], #aiBody [data-act=aiRun], #aiImgIn').count() == 0, 'vərəqə açılmadı və ya AI hissələri qalıb')
    # bazadan tap (AI-siz)
    pg.fill('#aiTxt', '2400×2600×600 kupe, asılqan, siyirmə və rəflər'); pg.click('[data-act=aiMatch]'); pg.wait_for_timeout(500)
    ok(pg.locator('#aiBody [data-act=aiCand]').count() >= 1 and 'Kupe' in pg.inner_text('#aiBody .aicands'), 'bazadan namizəd göstərilmədi')
    na = len(seen); pg.click('#aiBody [data-act=aiCand][data-i="0"]'); pg.wait_for_timeout(500)
    cb = json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets[__skaf.ui().cab])"))
    ok(cb['kind'] == 'kupe' and cb['W'] == 2400 and cb['H'] == 2600 and len(seen) == na and pg.evaluate("__skaf.P().cabinets.length") == n0 + 1, 'bazadan şkaf əlavə olunmadı və ya AI çağırıldı')
    pg.click('[data-act=aiUndo]'); pg.wait_for_timeout(300); ok(pg.evaluate("__skaf.P().cabinets.length") == n0, 'bazadan əlavəni geri al işləmədi')
    br.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
ok(not seen, 'xarici AI xidmətinə sorğu getdi')
print('təsvirdən şkaf (brauzer): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
