# AI render: Claude (ERP serveri üzərindən) 3D şəklə baxıb prompt yazır, sonra şəkil xidməti (OpenAI) həmin promptla çəkir.
# Anthropic və OpenAI saxta serverlərlə əvəz olunur. İşlətmək: ERP=/yol/axcaerp CHROME=... python3 tools/ai_claude_test.py
import os, sys, json, base64, threading, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from erp_env import free_port
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ AI Claude prompt:', m)
CL = 'Photorealistic interior photo of the same sliding-door wardrobe, exact same camera angle, two doors, oak fronts, white carcass, chrome handles, natural daylight.'
seen = []; mode = {'fail': False}; IMG = {'b': b''}
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('content-length', 0))); h = {k.lower(): v for k, v in self.headers.items()}
        if self.path.startswith('/v2beta/'):
            seen.append({'path': self.path, 'h': h, 'raw': b})
            self.send_response(200); self.send_header('content-type', 'image/jpeg'); self.end_headers(); self.wfile.write(IMG['b']); return
        seen.append({'path': self.path, 'h': h, 'b': json.loads(b or b'{}')})
        if self.path == '/v1/images/edits':
            self.send_response(200); self.send_header('content-type', 'application/json'); self.end_headers(); self.wfile.write(json.dumps({'data': [{'b64_json': base64.b64encode(IMG['b']).decode()}]}).encode()); return
        if mode['fail']: self.send_response(500); self.end_headers(); self.wfile.write(b'{"type":"error","error":{"message":"down"}}'); return
        out = json.dumps({'model': 'claude-opus-5-5', 'stop_reason': 'end_turn', 'content': [{'type': 'thinking', 'thinking': ''}, {'type': 'text', 'text': CL}]}).encode()
        self.send_response(200); self.send_header('content-type', 'application/json'); self.end_headers(); self.wfile.write(out)
mp = free_port(); srv = ThreadingHTTPServer(('127.0.0.1', mp), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
os.environ['AXCA_AI_API_KEY'] = 'sk-ant-test'; os.environ['AXCA_AI_API_BASE'] = 'http://127.0.0.1:%d' % mp
os.environ['AXCA_OPENAI_API_KEY'] = 'sk-oa-server'; os.environ['AXCA_OPENAI_API_BASE'] = 'http://127.0.0.1:%d' % mp
os.environ['AXCA_STABILITY_API_KEY'] = 'sk-st-server'; os.environ['AXCA_STABILITY_API_BASE'] = 'http://127.0.0.1:%d' % mp
from erp_env import Env
env = Env()
def api(q, body):
    req = urllib.request.Request(env.B + q, data=json.dumps(body).encode(), headers={'X-Skaf-Key': env.KEY, 'Content-Type': 'application/json'})
    try: r = urllib.request.urlopen(req, timeout=30); return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')
try:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
        ctx = br.new_context(viewport={'width': 900, 'height': 1200}); pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.g*/**', lambda r: r.abort())
        oa = []
        def openai(r):
            oa.append(json.loads(r.request.post_data or '{}'))
            r.fulfill(status=200, content_type='application/json', body=json.dumps({'data': [{'b64_json': JPG}]}))
        pg.route('https://api.openai.com/**', openai)
        pg.add_init_script("localStorage.setItem('skaf.erp', JSON.stringify({url: %s, key: %s})); localStorage.setItem('skaf.ai', JSON.stringify({prov:'openai', key:'sk-o', extra:'evening light'}))" % (json.dumps(env.base), json.dumps(env.KEY)))
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        DU = pg.evaluate("(()=>{const c=document.createElement('canvas');c.width=1600;c.height=1000;const g=c.getContext('2d');for(let i=0;i<400;i++){g.fillStyle='hsl('+i*7+',60%,50%)';g.fillRect(Math.random()*1600,Math.random()*1000,90,60)}return c.toDataURL('image/jpeg',0.9)})()")
        JPG = DU.split(',')[1]; IMG['b'] = base64.b64decode(JPG)
        # --- API birbaşa
        st, j = api('?a=aiprompt', {'image': JPG, 'ctx': 'Furniture (1): kupe 2400x2600x600', 'extra': 'warm', 'prov': 'openai'})
        ok(st == 200 and j.get('ok') and j.get('prompt') == CL, 'API prompt qaytarmadı: %s %s' % (st, j))
        q = seen[-1] if seen else {'h': {}, 'b': {}}; b = q['b']
        ok(q.get('path') == '/v1/messages' and q['h'].get('x-api-key') == 'sk-ant-test' and 'server-side-fallback' in q['h'].get('anthropic-beta', ''), 'Anthropic başlıqları: %s' % q.get('h'))
        ok(b.get('model') == 'claude-opus-5-5' and b.get('fallbacks') == 'default' and 'thinking' not in b and 'temperature' not in b, 'sorğu parametrləri: %s' % {k: v for k, v in b.items() if k != 'messages'})
        c0 = (b.get('messages') or [{}])[0].get('content') or [{}, {}]
        ok(c0[0].get('type') == 'image' and c0[0]['source']['media_type'] == 'image/jpeg' and c0[0]['source']['data'] == JPG, 'şəkil Claude-a getmədi')
        ok('kupe 2400x2600x600' in c0[1].get('text', '') and 'warm' in c0[1].get('text', ''), 'layihə məlumatı getmədi')
        st, j = api('?a=aiprompt', {'image': 'abc', 'ctx': ''}); ok(st == 502 and not j.get('ok'), 'boş şəkil qəbul edildi')
        req = urllib.request.Request(env.B + '?a=aiprompt', data=b'{}', headers={'X-Skaf-Key': 'yanlis', 'Content-Type': 'application/json'})
        try: urllib.request.urlopen(req, timeout=10); ok(False, 'açarsız sorğu keçdi')
        except urllib.error.HTTPError as e: ok(e.code == 401, 'açarsız sorğu kodu %s' % e.code)
        # --- açarı serverdə olan şəkil xidməti (OpenAI / Stability)
        req = urllib.request.Request(env.B + '?a=aiinfo', headers={'X-Skaf-Key': env.KEY}); inf = json.loads(urllib.request.urlopen(req, timeout=10).read())
        ok(inf == {'ok': True, 'claude': True, 'openai': True, 'stability': True}, 'aiinfo: %s' % inf)
        ok('sk-oa-server' not in json.dumps(inf), 'aiinfo açarı göstərir')
        st, j = api('?a=airender', {'prov': 'openai', 'image': JPG, 'prompt': 'photo of a wardrobe', 'model': 'm-1'})
        q = seen[-1]; ok(st == 200 and j.get('ok') and base64.b64decode(j.get('image', '')) == IMG['b'], 'airender openai: %s %s' % (st, str(j)[:200]))
        ok(q['path'] == '/v1/images/edits' and q['h'].get('authorization') == 'Bearer sk-oa-server' and q['b'].get('model') == 'm-1' and q['b']['images'][0]['image_url'].startswith('data:image/jpeg;base64,'), 'OpenAI sorğusu: %s' % {k: v for k, v in q['b'].items() if k != 'images'})
        st, j = api('?a=airender', {'prov': 'stability', 'image': JPG, 'prompt': 'photo of a wardrobe', 'strength': 0.8})
        q = seen[-1]; ok(st == 200 and j.get('ok') and base64.b64decode(j.get('image', '')) == IMG['b'], 'airender stability: %s %s' % (st, str(j)[:200]))
        ok(q['path'] == '/v2beta/stable-image/control/structure' and q['h'].get('authorization') == 'Bearer sk-st-server' and b'control_strength' in q['raw'] and b'0.8' in q['raw'] and b'photo of a wardrobe' in q['raw'], 'Stability sorğusu')
        st, j = api('?a=airender', {'prov': 'openai', 'image': JPG, 'prompt': ''}); ok(st == 502 and not j.get('ok'), 'boş prompt qəbul edildi')
        # --- tətbiqdə: Claude promptu OpenAI-yə gedir
        pg.evaluate("(()=>{const p=__skaf.P();p.cabinets.push(Engine.newCabinet('kupe', __skaf.S()));__skaf.renderAll()})()"); pg.wait_for_timeout(400)
        pg.evaluate("(u)=>{__skaf.V().gallery={items:[{view:'pt',name:'Ön',url:u,ai:null}],W:1600,H:1000,N:64,secs:30};closeSheets();openSheet('#shGal');renderGallery()}", DU); pg.wait_for_timeout(300)
        n0 = len(seen); pg.click('#galBody [data-act=galAi]'); pg.wait_for_function("__skaf.V().gallery.items[0].ai && __skaf.V().gallery.items[0].ai!=='busy'", timeout=30000); pg.wait_for_timeout(300)
        ok(len(seen) == n0 + 1, 'tətbiq Claude-a müraciət etmədi')
        sent = (seen[-1]['b'].get('messages') or [{}])[0].get('content') or [{}, {}]
        ok(sent[0].get('source', {}).get('media_type') == 'image/jpeg' and len(sent[0]['source']['data']) > 1000, 'tətbiq şəkli göndərmədi')
        tx = sent[1].get('text', ''); ok('Furniture (' in tx and 'evening light' in tx and 'Turn this 3D visualization' in tx, 'tətbiqin konteksti: %s' % tx[:300])
        ok(oa and oa[-1].get('prompt') == CL, 'OpenAI-yə Claude promptu getmədi: %s' % (oa[-1].get('prompt', '')[:120] if oa else None))
        ok(pg.locator('#galBody details.aiprm summary').inner_text().strip().endswith('Claude'), 'promptun mənbəyi göstərilmir')
        # --- Claude işləməsə şablonla davam
        mode['fail'] = True; pg.click('#galBody [data-act=galAi]'); pg.wait_for_function("__skaf.V().gallery.items[0].ai && __skaf.V().gallery.items[0].ai!=='busy'", timeout=30000)
        ok(oa[-1].get('prompt', '').startswith('Turn this 3D visualization') and pg.evaluate("__skaf.V().gallery.items[0].pby") == 'şablon', 'Claude xətasında şablona keçmədi')
        mode['fail'] = False
        # --- «Sadə şablon» seçilibsə Claude çağırılmır
        pg.locator('#galBody details:not(.aiprm)').evaluate('d=>d.open=true'); pg.click('#galBody [data-act=aiCl][data-v="0"]'); pg.wait_for_timeout(200)
        ok(pg.evaluate("JSON.parse(localStorage.getItem('skaf.ai')).claude") is False, 'seçim saxlanmadı')
        n1 = len(seen); pg.click('#galBody [data-act=galAi]'); pg.wait_for_function("__skaf.V().gallery.items[0].ai && __skaf.V().gallery.items[0].ai!=='busy'", timeout=30000)
        ok(len(seen) == n1 and oa[-1].get('prompt', '').startswith('Turn this'), 'sadə şablonda Claude çağırıldı')
        # --- açar ERP serverində: cihazda açar yoxdur, şəkil ERP üzərindən çəkilir
        pg.evaluate("localStorage.setItem('skaf.ai', JSON.stringify({prov:'openai', key:'', claude:true, src:'erp'})); renderGallery()"); pg.wait_for_timeout(800)
        pg.locator('#galBody details:not(.aiprm)').evaluate('d=>d.open=true')
        ok('Serverdə OpenAI açarı var' in pg.locator('#galBody details:not(.aiprm)').inner_text(), 'server açarı göstərilmir')
        ok(pg.locator('#galBody [data-ai=key]').count() == 0, 'ERP rejimində cihaz açarı xanası görünür')
        n2, o2 = len(seen), len(oa); pg.evaluate("__skaf.V().gallery.items[0].ai=null"); pg.click('#galBody [data-act=galAi]')
        pg.wait_for_function("__skaf.V().gallery.items[0].ai && __skaf.V().gallery.items[0].ai!=='busy'", timeout=30000)
        paths = [x['path'] for x in seen[n2:]]
        ok(paths == ['/v1/messages', '/v1/images/edits'] and len(oa) == o2, 'ERP rejimi: %s, birbaşa OpenAI: %d' % (paths, len(oa) - o2))
        ok(seen[-1]['b'].get('prompt') == CL, 'ERP OpenAI-yə Claude promptunu vermədi')
        ok(pg.evaluate("__skaf.V().gallery.items[0].ai").startswith('data:image/jpeg;base64,'), 'ERP şəkli göstərilmədi')
        shot = os.environ.get('SHOT_DIR')
        if shot:
            pg.locator('#galBody details:not(.aiprm)').evaluate('d=>d.open=true'); pg.click('#galBody [data-act=aiCl][data-v="1"]'); pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(shot, 'ai-claude.png'), full_page=False)
        br.close()
finally:
    env.close(); srv.shutdown()
ok(not errs, 'JS xətaları: %s' % errs[:3])
print('AI Claude prompt testi:', 'OK' if not bad else '%d problem' % len(bad)); sys.exit(1 if bad else 0)
