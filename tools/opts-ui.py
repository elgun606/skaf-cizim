# Bütün modullarda standartdan kənar seçimlər: paneldəki hər seçim düyməsi (data-set c.*), açar (data-toggle c.*) və rəqəm sahəsinin min/max dəyəri
# ayrı-ayrılıqda sınanır; hər addımda: JS xətası, qurulma xətası, NaN / sıfır detal, yeni toqquşma, qiymət. Sonra standarta qaytarılır.
# İstifadə: python3 tools/opts-ui.py [hamısı | kind1,kind2]
import os, sys, json, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.environ.get('SHOT_DIR', '/tmp')
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ seçim:', m, flush=True)
CHECK = r"""(()=>{const E=Engine,S=__skaf.S(),c=__skaf.C(),out=[];if(!c)return ['şkaf yoxdur'];let b;
 try{b=E.build(c,S)}catch(e){return ['build xətası: '+e.message]}
 const fps=c.panels||[],fpOf=p=>p.fp&&fps.find(f=>f.id===p.fp),sk=p=>{if(p.rot||p.diag||p.hidden||p.leg||p.metal||p.mat==='back'||/arx(a|alı)|bütöv L/i.test(p.name)||p.deco||p.soft)return true;if(p.free){const f=fpOf(p);return!f||f.shape!=='rect'||+f.rot}return false};
 for(const p of b.parts){if(p.box&&['x','y','z','sx','sy','sz'].some(q=>!Number.isFinite(p.box[q])))out.push('NaN: '+p.name);
  if(!p.noCut&&!p.metal&&(!(p.L>0)||!(p.Wd>0)))out.push('sıfır detal: '+p.name+' '+p.L+'x'+p.Wd);}
 const P=b.parts.filter(p=>p.box&&!sk(p));
 for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].box,q=P[j].box;const o=['x','y','z'].map(z=>Math.min(a[z]+a['s'+z],q[z]+q['s'+z])-Math.max(a[z],q[z]));
  if(o.every(v=>v>5)&&!(/Petlə plankası/.test(P[i].name+P[j].name)&&/^Rəf/.test(P[i].name+'|'+P[j].name))&&!(/^Dayaq/.test(P[i].name)&&/^Dayaq/.test(P[j].name)))out.push('toqquşma: '+P[i].name+' × '+P[j].name);}
 try{const pj=E.normProject({name:'t',cabinets:[c]},S),cut=E.cutList(pj,S),cost=E.costing(pj,S,cut,E.nestAll?E.nestAll(cut,S):null);if(!(Number.isFinite(+cost.final)&&cost.final>0))out.push('qiymət: '+cost.final)}catch(e){out.push('hesab xətası: '+e.message)}
 return [...new Set(out)]})()"""
CTRL = r"""(()=>{const vis=e=>e.offsetParent!==null,keyOk=k=>/^c\./.test(k)&&!/^c\.(name|note|qty|facade|body|handle\.(c|fin))$/.test(k);
 const sets={};document.querySelectorAll('[data-set]').forEach(b=>{const k=b.dataset.set;if(!keyOk(k)||!vis(b))return;(sets[k]=sets[k]||{vals:[],cur:null});sets[k].vals.push(b.dataset.v);if(b.getAttribute('aria-pressed')==='true')sets[k].cur=b.dataset.v});
 const tg=[...new Set([...document.querySelectorAll('[data-toggle]')].filter(b=>vis(b)&&keyOk(b.dataset.toggle)).map(b=>b.dataset.toggle))];
 const nums=[...document.querySelectorAll('input[data-type=num][data-k]')].filter(i=>vis(i)&&keyOk(i.dataset.k)).map(i=>[i.dataset.k,i.value,i.dataset.min,i.dataset.max]);
 return {sets,tg,nums:[...new Map(nums.map(n=>[n[0],n])).values()]}})()"""
args = sys.argv[1] if len(sys.argv) > 1 else ''
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = br.new_page(viewport={'width': 1300, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("openTpl()"); pg.wait_for_timeout(300)
    allk = pg.evaluate("[...document.querySelectorAll('.tpl[data-kind]')].map(b=>b.dataset.kind)")
    if args and args != 'hamısı': kinds = args.split(',')
    elif args == 'hamısı': kinds = allk
    else:   # hər generatordan 3 şablon (əvvəl, orta, son) + bütün adi şkaflar
        by = pg.evaluate("ks=>{const S=__skaf.S(),o={};ks.forEach(k=>{const c=Engine.newCabinet(k,S),t=c.gen?c.gen.t:(/^kp/.test(k)?'kp':k);(o[t]=o[t]||[]).push(k)});return o}", allk)
        kinds = []
        for t, l in by.items(): kinds += list(dict.fromkeys([l[0], l[len(l) // 2], l[-1]]))
    print('şablon:', len(kinds), flush=True); T0 = time.time(); acts = 0
    def snap(k, what):
        global acts
        acts += 1; pg.wait_for_timeout(60); e0 = len(errs)
        r = pg.evaluate(CHECK); return [x for x in r if x not in base]
    for k in kinds:
        pg.evaluate("openTpl()"); pg.wait_for_timeout(200)
        if not pg.evaluate("k=>{const b=document.querySelector('.tpl[data-kind=\"'+k+'\"]');if(b)b.click();return !!b}", k): ok(False, k + ': şablon yoxdur'); continue
        pg.wait_for_timeout(600); pg.evaluate("closeSheets()"); pg.wait_for_timeout(150)
        pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        base = pg.evaluate(CHECK); ne0 = len(errs); nb = len(bad)
        tot = [0, 0, 0]
        panes = pg.evaluate("[...document.querySelectorAll('#cabArea .panes [data-act=pane]')].map(b=>b.dataset.v)") or ['']
        for pv in [p for p in panes if p not in ('room', 'sum')] or ['']:
            if pv: pg.evaluate("v=>{const b=document.querySelector('#cabArea .panes [data-act=pane][data-v=\"'+v+'\"]');if(b)b.click();document.querySelectorAll('details').forEach(d=>d.open=true)}", pv); pg.wait_for_timeout(150)
            def repane():
                if pv: pg.evaluate("v=>{const b=document.querySelector('#cabArea .panes [data-act=pane][data-v=\"'+v+'\"]');if(b&&b.getAttribute('aria-selected')!=='true')b.click()}", pv)
            ctl = pg.evaluate(CTRL); tot[0] += sum(len(g['vals']) for g in ctl['sets'].values()); tot[1] += len(ctl['tg']); tot[2] += len(ctl['nums'])
            def click(sel):
                repane(); return pg.evaluate("s=>{const b=[...document.querySelectorAll(s)].find(e=>e.offsetParent!==null)||document.querySelector(s);if(!b)return false;b.click();document.querySelectorAll('details').forEach(d=>d.open=true);return true}", sel)
            for key, g in ctl['sets'].items():
                vals = list(dict.fromkeys(g['vals']))
                if len(vals) > 12: vals = vals[:4] + vals[-2:]   # rəng nümunələri — bir neçəsi kifayətdir
                for v in vals:
                    if v == g['cur']: continue
                    if not click('[data-set="%s"][data-v="%s"]' % (key, v)): continue
                    n = len(errs); r = snap(k, key)
                    ok(not r, '%s: %s=%s → %s' % (k, key, v, r[:3]))
                    ok(len(errs) == n, '%s: %s=%s → JS xətası %s' % (k, key, v, errs[n:n + 2]))
                if g['cur'] is not None: click('[data-set="%s"][data-v="%s"]' % (key, g['cur']))
            for key in ctl['tg']:
                if not click('[data-toggle="%s"]' % key): continue
                n = len(errs); r = snap(k, key)
                ok(not r, '%s: %s dəyişdi → %s' % (k, key, r[:3])); ok(len(errs) == n, '%s: %s → JS xətası %s' % (k, key, errs[n:n + 2]))
                click('[data-toggle="%s"]' % key)
            for key, cur, mn, mx in ctl['nums']:
                for v in [mn, mx]:
                    if v in (None, '', 'undefined') or v == cur: continue
                    repane(); done = pg.evaluate("([k,v])=>{const i=[...document.querySelectorAll('input[data-type=num]')].find(e=>e.dataset.k===k);if(!i)return false;i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));document.querySelectorAll('details').forEach(d=>d.open=true);return true}", [key, v])
                    if not done: continue
                    n = len(errs); r = snap(k, key)
                    ok(not r, '%s: %s=%s → %s' % (k, key, v, r[:3])); ok(len(errs) == n, '%s: %s=%s → JS xətası %s' % (k, key, v, errs[n:n + 2]))
                pg.evaluate("([k,v])=>{const i=[...document.querySelectorAll('input[data-type=num]')].find(e=>e.dataset.k===k);if(!i)return;i.value=v;i.dispatchEvent(new Event('change',{bubbles:true}))}", [key, cur])
        print('  %s: %d seçim, %d açar, %d sahə%s' % (k, tot[0], tot[1], tot[2], '' if len(bad) == nb else ' — %d problem' % (len(bad) - nb)), flush=True)
    print('addım: %d, %.0f s' % (acts, time.time() - T0))
    br.close()
print('Seçimlər testi:', 'OK' if not bad else '%d problem' % len(bad)); raise SystemExit(1 if bad else 0)
