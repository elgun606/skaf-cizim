# AI ilə şkaf qur — brauzerdə, AI xidməti saxta cavabla əvəz olunur (internetsiz, pulsuz)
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
    ok(pg.locator('#shAi:not([hidden]) #aiTxt').count() == 1, 'AI vərəqəsi açılmadı')
    # bazadan tap (AI-siz)
    pg.fill('#aiTxt', '2400×2600×600 kupe, asılqan, siyirmə və rəflər'); pg.click('[data-act=aiMatch]'); pg.wait_for_timeout(500)
    ok(pg.locator('#aiBody [data-act=aiCand]').count() >= 1 and 'Kupe' in pg.inner_text('#aiBody .aicands'), 'bazadan namizəd göstərilmədi')
    na = len(seen); pg.click('#aiBody [data-act=aiCand][data-i="0"]'); pg.wait_for_timeout(500)
    cb = json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets[__skaf.ui().cab])"))
    ok(cb['kind'] == 'kupe' and cb['W'] == 2400 and cb['H'] == 2600 and len(seen) == na and pg.evaluate("__skaf.P().cabinets.length") == n0 + 1, 'bazadan şkaf əlavə olunmadı və ya AI çağırıldı')
    pg.click('[data-act=aiUndo]'); pg.wait_for_timeout(300); ok(pg.evaluate("__skaf.P().cabinets.length") == n0, 'bazadan əlavəni geri al işləmədi')
    # açarsız — xəta
    pg.fill('#aiTxt', 'Pəncərənin altında 1800 en şkaf'); pg.click('[data-act=aiRun][data-v=new]'); pg.wait_for_timeout(400)
    ok('API açarını' in pg.inner_text('#aiBody .aistat'), 'açarsız xəta yoxdur')
    pg.fill('[data-ait=key]', 'sk-ant-test'); pg.dispatch_event('[data-ait=key]', 'change'); pg.wait_for_timeout(200)
    pg.click('[data-act=aiRun][data-v=new]'); pg.wait_for_timeout(1200)
    ok(pg.evaluate("__skaf.P().cabinets.length") == n0 + 1, 'şkaf əlavə olunmadı')
    c = json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets[__skaf.ui().cab])"))
    ok(c['W'] == 1800 and c['H'] == 850 and len(c['sections']) == 3 and c['sections'][1]['doors'] == 0, 'şkaf səhv quruldu: %s' % [c['W'], c['H'], len(c['sections'])])
    ok('Pəncərə altı şkaf quruldu' in pg.inner_text('#aiBody'), 'qeyd göstərilmədi')
    ok('Bazadan ən yaxın şablon' in json.dumps(seen[-1][3]['messages'], ensure_ascii=False), 'AI-yə bazadan şablon göndərilmədi')
    ok(seen and seen[-1][1] == 'sk-ant-test' and seen[-1][2] == 'true' and seen[-1][3]['model'] == 'claude-sonnet-5-5' and 'Yeni şkaf' in json.dumps(seen[-1][3]['messages'], ensure_ascii=False) and 'cabinets' in seen[-1][3]['system'], 'Anthropic sorğusu səhv')
    # dəyişiklik: id və yer saxlanır
    cid = c['id']; mode['reply'] = EDIT
    pg.fill('#aiTxt', 'hündürlüyü 900 et'); pg.click('[data-act=aiRun][data-v=edit]'); pg.wait_for_timeout(1200)
    c2 = json.loads(pg.evaluate("JSON.stringify(__skaf.P().cabinets[__skaf.ui().cab])"))
    ok(c2['id'] == cid and c2['H'] == 900 and pg.evaluate("__skaf.P().cabinets.length") == n0 + 1, 'şkaf dəyişdirilmədi və ya yeni şkaf yarandı')
    ok('"W":1800' in json.dumps(seen[-1][3]['messages'], ensure_ascii=False).replace(' ', '').replace('\\', ''), 'mövcud şkaf AI-yə göndərilmədi')
    pg.click('[data-act=aiUndo]'); pg.wait_for_timeout(400)
    ok(pg.evaluate("__skaf.P().cabinets[__skaf.ui().cab].H") == 850, 'geri al işləmədi')
    # 401
    mode['status'] = 401; pg.click('[data-act=aiRun][data-v=new]'); pg.wait_for_timeout(800)
    ok('API açarı səhvdir' in pg.inner_text('#aiBody .aistat'), '401 xətası göstərilmədi'); mode['status'] = 200; mode['reply'] = REPLY
    # şəkil əlavə et → sorğuda image
    import base64, tempfile
    png = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
    f = tempfile.NamedTemporaryFile(suffix='.png', delete=False); f.write(png); f.close()
    pg.set_input_files('#aiImgIn', f.name); pg.wait_for_timeout(500)
    ok(pg.locator('#aiBody .aiimg img').count() == 1, 'şəkil önizləməsi yoxdur')
    pg.click('[data-act=aiRun][data-v=new]'); pg.wait_for_timeout(1200)
    ok(any(q.get('type') == 'image' for q in seen[-1][3]['messages'][0]['content']), 'şəkil sorğuya qoşulmadı')
    # OpenAI
    pg.evaluate("document.querySelector('#aiBody details').open=true")
    pg.click('[data-act=aiTProv][data-v=openai]'); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('#aiBody details').open=true")
    pg.fill('[data-ait=key]', 'sk-oa'); pg.dispatch_event('[data-ait=key]', 'change'); pg.wait_for_timeout(200)
    pg.click('[data-act=aiRun][data-v=new]'); pg.wait_for_timeout(600)
    ok('Model adını' in pg.inner_text('#aiBody .aistat'), 'OpenAI modelsiz xəta yoxdur')
    pg.evaluate("document.querySelector('#aiBody details').open=true")
    pg.fill('[data-ait=model]', 'test-model'); pg.dispatch_event('[data-ait=model]', 'change'); pg.wait_for_timeout(200)
    n1 = pg.evaluate("__skaf.P().cabinets.length")
    pg.click('[data-act=aiRun][data-v=new]'); pg.wait_for_timeout(1200)
    ok(pg.evaluate("__skaf.P().cabinets.length") == n1 + 1 and seen[-1][0] == 'o' and seen[-1][1] == 'Bearer sk-oa' and seen[-1][2] == 'test-model', 'OpenAI ilə qurulmadı')
    # zibil cavab — proqram pozulmur
    mode['reply'] = 'salam'
    pg.evaluate("document.querySelector('#aiBody details').open=true")
    pg.click('[data-act=aiTProv][data-v=anthropic]'); pg.wait_for_timeout(200)
    n2 = pg.evaluate("__skaf.P().cabinets.length"); pg.click('[data-act=aiRun][data-v=new]'); pg.wait_for_timeout(1000)
    ok(pg.evaluate("__skaf.P().cabinets.length") == n2 and 'Alınmadı' in pg.inner_text('#aiBody'), 'zibil cavab qəbul olundu')
    br.close()
ok(not errs, 'JS xətası: ' + '; '.join(errs[:3]))
print('AI ilə şkaf (brauzer): ' + (str(len(bad)) + ' problem' if bad else 'problem yoxdur'))
