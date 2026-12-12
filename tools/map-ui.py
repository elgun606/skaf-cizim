# Kəsim xəritəsi — ERP-dəki «Lövhə üzərində bölmə» ilə eyni: ayarlar, avtomatik yerləşdirmə, sürüşdürmə (yapışma, toqquşma), çevirmə, qalıq
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad = []; errs = []
def ok(c, m):
    if not c: bad.append(m); print('■ kəsim xəritəsi (brauzer):', m)
# bütün lövhələrdə: parça işçi sahədədir, mişar qalınlığı qədər boşluq var, üst-üstə yoxdur
CHECK = """(()=>{const o=mapOpts(),out=[];__skaf.map().forEach(L=>{const t=o.trim,k=o.kerf,M=L.mat;L.boards.forEach((b,bi)=>{b.pieces.forEach((p,i)=>{
 if(p.x<t-1e-6||p.y<t-1e-6||p.x+p.w>M.L-t+1e-6||p.y+p.h>M.W-t+1e-6)out.push('kənardan çıxır '+M.name+' L'+(bi+1)+' №'+p.n);
 b.pieces.forEach((q,j)=>{if(j<=i)return;if(p.x<q.x+q.w+k-1e-6&&p.x+p.w+k>q.x+1e-6&&p.y<q.y+q.h+k-1e-6&&p.y+p.h+k>q.y+1e-6)out.push('üst-üstə '+M.name+' L'+(bi+1)+' №'+p.n+'/№'+q.n)})})})});return out})()"""
COUNT = "__skaf.map().reduce((a,L)=>a+L.boards.reduce((q,b)=>q+b.pieces.length,0),0)"
WANT = "(()=>{const A=calc();return A.cut.groups.reduce((a,g)=>a+g.rows.reduce((q,r)=>q+r.qty,0),0)-__skaf.map().reduce((a,L)=>a+L.over.length,0)})()"
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--allow-file-access-from-files'])
    for vw, vh, touch in ((1300, 950, False), (390, 844, True)):
        pg = br.new_page(viewport={'width': vw, 'height': vh}, has_touch=touch); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('file://' + ROOT + '/www/index.html'); pg.wait_for_timeout(1500)
        pg.evaluate("(()=>{localStorage.clear();const p=__skaf.P();p.cabinets.push(Engine.newCabinet('hinged',__skaf.S()));p.cabinets.push(Engine.newCabinet('drawers',__skaf.S()));__skaf.ui().cab=p.cabinets.length-1;__skaf.ui().sketch=false;__skaf.ui().mapOpts={};__skaf.renderAll()})()"); pg.wait_for_timeout(500)
        pg.evaluate("setTab('xerite')"); pg.wait_for_timeout(600)
        tag = '[%dpx] ' % vw
        for sel, nm in (('.xset', 'ayarlar bloku'), ('#xKerf', 'mişar qalınlığı'), ('#xTrim', 'kənardan təmizləmə'), ('#xYon', 'kəsmə istiqaməti'), ('#xRot', 'çevirməyə icazə'), ('#xTex', 'teksturalı material'), ('#xTexDir', 'damar istiqaməti'), ('[data-act=xRepack]', 'avtomatik yerləşdir')):
            ok(pg.locator(sel).count() == 1, tag + nm + ' yoxdur')
        ok(pg.locator('.xfig svg').count() >= 1, tag + 'lövhə çəkilmədi')
        ok(pg.evaluate(CHECK) == [], tag + 'avtomatik: %s' % pg.evaluate(CHECK)[:3])
        ok(pg.evaluate(COUNT) == pg.evaluate(WANT), tag + 'parça itib: %s / %s' % (pg.evaluate(COUNT), pg.evaluate(WANT)))
        ok(pg.locator('.xleg span').count() >= 1, tag + 'ölçü legendası yoxdur')
        ok(pg.locator('.xql').count() == pg.locator('.xfig svg').count(), tag + 'qalıq sətri hər lövhədə yoxdur')
        ok('qalıq' in (pg.locator('.xfig svg').last.text_content() or ''), tag + 'son lövhədə qalıq yazısı yoxdur')
        # asan kəsim: standartdır; 1-ci kəsik xətləri heç bir parçanın içindən keçmir
        ok(pg.locator('#xMode').count() == 1 and pg.input_value('#xMode') == 'easy', tag + 'kəsim üsulu seçimi yoxdur və ya standart «asan» deyil')
        ok(pg.locator('.xfig line.xcut').count() >= 1, tag + 'zolaq (1-ci kəsik) xətləri çəkilməyib')
        ok('zolaq' in pg.locator('.mhead').first.inner_text() and 'mişar ayarı' in pg.locator('.mhead').first.inner_text(), tag + 'başlıqda zolaq/mişar ayarı sayı yoxdur')
        XC = """(()=>{const out=[];__skaf.map().forEach(L=>L.boards.forEach((b,bi)=>(b.strips||[]).forEach(z=>{const v=z.y!==undefined,e=v?z.y+z.h:z.x+z.w;b.pieces.forEach(p=>{const a=v?p.y:p.x,l=v?p.h:p.w;if(a<e-1e-6&&a+l>e-mapOpts().kerf+1e-6)out.push(L.mat.name+' L'+(bi+1)+' №'+p.n)})})));return out})()"""
        ok(pg.evaluate(XC) == [], tag + '1-ci kəsik parçanı kəsir: %s' % pg.evaluate(XC)[:3])
        # sürüşdürmə: real siçan/toxunuş hadisələri ilə; yeni yer — parça sürüşdürüldü, yapışdı, toqquşmadı
        def piece_box(gi, bi, pi):
            return pg.evaluate("([g,b,i])=>{const e=document.querySelector('.xfig svg g[data-g=\"'+g+'\"][data-b=\"'+b+'\"][data-pi=\"'+i+'\"] rect');if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}", [gi, bi, pi])
        def drag(gi, bi, pi, dx, dy):
            x, y, w, h = piece_box(gi, bi, pi); cx, cy = x + w / 2, y + h / 2
            pg.evaluate("([x,y,dx,dy])=>{const s=document.elementFromPoint(x,y);const f=(k,X,Y)=>(k==='pointerdown'?s:document.elementFromPoint(X,Y)||s).dispatchEvent(new PointerEvent(k,{pointerId:3,pointerType:'mouse',clientX:X,clientY:Y,bubbles:true,cancelable:true,isPrimary:true,button:0}));f('pointerdown',x,y);for(let j=1;j<=8;j++)f('pointermove',x+dx*j/8,y+dy*j/8);f('pointerup',x+dx,y+dy)}", [cx, cy, dx, dy])
            pg.wait_for_timeout(250)
        # son lövhədəki ilk parçanı qalığa doğru sürüşdür
        gi = 0; bi = pg.evaluate("__skaf.map()[0].boards.length-1")
        P0 = pg.evaluate("JSON.stringify(__skaf.map()[0].boards[%d].pieces[0])" % bi)
        fr = pg.evaluate("(()=>{const L=__skaf.map()[0],b=L.boards[%d];return xFree(b,xCfg(L.mat))})()" % bi)
        if fr:
            f = max(fr, key=lambda r: r['w'] * r['h'])
            p0 = json.loads(P0); svgw = pg.evaluate("document.querySelector('.xfig[data-g=\"0\"][data-b=\"%d\"] svg').clientWidth" % bi); k = svgw / pg.evaluate("__skaf.map()[0].mat.L")
            # qalığın ortasına (parça sığırsa) — kənara/qonşuya yapışma ilə
            tx = f['x'] + max(0, (f['w'] - p0['w']) / 2); ty = f['y'] + max(0, (f['h'] - p0['h']) / 2)
            drag(0, bi, 0, (tx - p0['x']) * k, (ty - p0['y']) * k)
            P1 = json.loads(pg.evaluate("JSON.stringify(__skaf.map()[0].boards[%d].pieces.find(q=>q.n===%d&&q.k===%d))" % (bi, p0['n'], p0['k'])))
            fits = p0['w'] <= f['w'] and p0['h'] <= f['h']
            if fits: ok((P1['x'], P1['y']) != (p0['x'], p0['y']), tag + 'parça sürüşmədi: %s → %s' % (p0, P1))
            ok(pg.evaluate(CHECK) == [], tag + 'sürüşdürmədən sonra: %s' % pg.evaluate(CHECK)[:3])
            if fits: ok(pg.locator('.xman').count() == 1, tag + '«Əl ilə düzəliş edilib» nişanı yoxdur')
            if fits: ok(pg.locator('.xfig[data-g="0"] line.xcut').count() == 0, tag + 'əl ilə düzəlişdən sonra zolaq xətləri qalıb')
        # toqquşma: iki parçalı lövhədə birini o birinin üstünə at — yerinə qayıtmalıdır
        tb = pg.evaluate("(()=>{for(let g=0;g<__skaf.map().length;g++)for(let b=0;b<__skaf.map()[g].boards.length;b++)if(__skaf.map()[g].boards[b].pieces.length>=2)return [g,b];return null})()")
        if tb:
            g2, b2 = tb
            A = json.loads(pg.evaluate("JSON.stringify(__skaf.map()[%d].boards[%d].pieces[0])" % (g2, b2))); B = json.loads(pg.evaluate("JSON.stringify(__skaf.map()[%d].boards[%d].pieces[1])" % (g2, b2)))
            k2 = pg.evaluate("document.querySelector('.xfig[data-g=\"%d\"][data-b=\"%d\"] svg').clientWidth" % (g2, b2)) / pg.evaluate("__skaf.map()[%d].mat.L" % g2)
            drag(g2, b2, 0, (B['x'] + B['w'] / 2 - A['x'] - A['w'] / 2) * k2, (B['y'] + B['h'] / 2 - A['y'] - A['h'] / 2) * k2)
            A1 = json.loads(pg.evaluate("JSON.stringify(__skaf.map()[%d].boards[%d].pieces.find(q=>q.n===%d&&q.k===%d))" % (g2, b2, A['n'], A['k'])))
            ok((A1['x'], A1['y']) == (A['x'], A['y']), tag + 'üst-üstə atılan parça yerinə qayıtmadı: %s → %s' % (A, A1))
            ok(pg.evaluate(CHECK) == [], tag + 'toqquşmadan sonra: %s' % pg.evaluate(CHECK)[:3])
        # yapışma: real parçanı ayrıca lövhədə (400,400)-ə qoy, kənara 5 px yaxın burax — dəqiq kənar təmizləmə xəttinə yapışmalıdır
        RP = json.loads(pg.evaluate("(()=>{const L=__skaf.map()[0],all=L.boards.flatMap(b=>b.pieces),p=all.filter(q=>q.w!==q.h).sort((a,b)=>Math.max(a.w,a.h)-Math.max(b.w,b.h))[0]||all[0],rest=all.filter(q=>q!==p);p.x=400;p.y=400;L.boards=[{pieces:[p]}];rest.forEach(q=>{const c=xCfg(L.mat);for(const b of L.boards.slice(1)){const sp=xFindSpot(b,q.w,q.h,c);if(sp){q.x=sp.x;q.y=sp.y;b.pieces.push(q);return}}q.x=c.trim;q.y=c.trim;L.boards.push({pieces:[q]})});renderXerite();return JSON.stringify(p)})()")); pg.wait_for_timeout(200)
        kk = pg.evaluate("document.querySelector('.xfig[data-g=\"0\"][data-b=\"0\"] svg').clientWidth") / pg.evaluate("__skaf.map()[0].mat.L"); t = pg.evaluate("mapOpts().trim")
        drag(0, 0, 0, -(400 - t) * kk + 5, -(400 - t) * kk + 4)
        S1 = json.loads(pg.evaluate("JSON.stringify(__skaf.map()[0].boards[0].pieces[0])"))
        ok(abs(S1['x'] - t) < 0.01 and abs(S1['y'] - t) < 0.01, tag + 'kənara yapışmadı: %s (trim %s)' % (S1, t))
        ok(pg.evaluate(CHECK) == [] and pg.evaluate(COUNT) == pg.evaluate(WANT), tag + 'ayrı lövhədən sonra: %s' % pg.evaluate(CHECK)[:3])
        # iki klik — 90° çevir (çevirmə icazəlidirsə, material teksturasızdırsa və yer varsa)
        canr = pg.evaluate("(()=>{const L=__skaf.map()[0],c=xCfg(L.mat),p=L.boards[0].pieces[0];return c.rot&&p.w!==p.h&&p.x+p.h<=c.bw-c.trim&&p.y+p.w<=c.bh-c.trim})()")
        ok(canr, tag + 'çevirmə yoxlaması üçün çevrilə bilən parça tapılmadı')
        if canr:
            x, y, w, h = piece_box(0, 0, 0)
            pg.evaluate("([x,y])=>{const s=document.elementFromPoint(x,y);for(let n=0;n<2;n++){s.dispatchEvent(new PointerEvent('pointerdown',{pointerId:4,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0}));s.dispatchEvent(new PointerEvent('pointerup',{pointerId:4,clientX:x,clientY:y,bubbles:true}))}}", [x + w / 2, y + h / 2]); pg.wait_for_timeout(250)
            R = json.loads(pg.evaluate("JSON.stringify(__skaf.map()[0].boards[0].pieces[0])"))
            ok(R['w'] == S1['h'] and R['h'] == S1['w'] and R['r'] != S1['r'], tag + 'iki kliklə çevrilmədi: %s → %s' % (S1, R))
            ok(pg.evaluate(CHECK) == [], tag + 'çevirmədən sonra: %s' % pg.evaluate(CHECK)[:3])
        # saxlanma: parçanı sağ kənara sürüşdür (avtomatik heç vaxt ora qoymur), səhifəni yenilə — əl ilə yer qalır
        Q = json.loads(pg.evaluate("JSON.stringify(__skaf.map()[0].boards[0].pieces[0])")); bw = pg.evaluate("__skaf.map()[0].mat.L")
        drag(0, 0, 0, (bw - t - Q['w'] - Q['x']) * kk - 3, 0)
        Q2 = json.loads(pg.evaluate("JSON.stringify(__skaf.map()[0].boards[0].pieces[0])"))
        ok(abs(Q2['x'] - (bw - t - Q['w'])) < 0.01, tag + 'sağ kənara yapışmadı: %s' % Q2)
        # yenilə
        pg.evaluate("saveNow&&saveNow()"); pg.wait_for_timeout(300)
        pg.reload(); pg.wait_for_timeout(1500); pg.evaluate("setTab('xerite')"); pg.wait_for_timeout(500)
        HAS = "([x,y,w,h])=>__skaf.map().some(L=>L.boards.some(b=>b.pieces.some(p=>p.x===x&&p.y===y&&p.w===w&&p.h===h)))"
        ok(pg.evaluate(HAS, [Q2['x'], Q2['y'], Q2['w'], Q2['h']]), tag + 'yeniləmədən sonra əl ilə yer qalmadı: %s' % Q2)
        ok(pg.locator('.xman').count() == 1 and pg.evaluate(CHECK) == [] and pg.evaluate(COUNT) == pg.evaluate(WANT), tag + 'yeniləmədən sonra: %s' % pg.evaluate(CHECK)[:3])
        # yeni şkaf əlavə et (kəsim nömrələri sürüşür) — əl ilə qoyulan parça yerində qalır, yeni parçalar boş yerə düşür
        pg.evaluate("(()=>{const p=__skaf.P();p.cabinets.unshift(Engine.newCabinet('hinged',__skaf.S()));touchP(p);renderXerite()})()"); pg.wait_for_timeout(600)
        ok(pg.evaluate(HAS, [Q2['x'], Q2['y'], Q2['w'], Q2['h']]), tag + 'şkaf əlavə olunanda əl ilə yer itdi: %s' % Q2)
        ok(pg.evaluate(CHECK) == [] and pg.evaluate(COUNT) == pg.evaluate(WANT), tag + 'şkaf əlavə olunandan sonra: %s, %s/%s' % (pg.evaluate(CHECK)[:3], pg.evaluate(COUNT), pg.evaluate(WANT)))
        # uyğunlaşdırma: çevrilmiş saxlanmış parça tanınır; üst-üstə saxlanmış parçalar ayrılır, heç nə itmir
        SY = pg.evaluate("""(()=>{const L=__skaf.map()[0],g=calc().cut.groups[0],c=xCfg(L.mat),t=c.trim,out=[];
          const r=g.rows.find(r=>r.cL!==r.cW&&r.cW<=c.bw-2*t&&r.cL<=c.bh-2*t);
          const tot=g.rows.reduce((a,r)=>a+r.qty,0)-L.over.length,cnt=bs=>bs.reduce((a,b)=>a+b.pieces.length,0);
          if(c.rot&&r){const bs=xSync(L,[{pieces:[{n:999,k:0,x:t,y:t,w:r.cW,h:r.cL,r:0}]}],g);const q=bs[0].pieces[0];
            if(!(q.x===t&&q.y===t&&q.w===r.cW&&q.h===r.cL&&q.r===1&&q.n===r.no))out.push('çevrilmiş: '+JSON.stringify(q));if(cnt(bs)!==tot)out.push('say '+cnt(bs)+'/'+tot)}
          const r2=g.rows[0],bs2=xSync(L,[{pieces:[{n:1,k:0,x:t,y:t,w:r2.cL,h:r2.cW},{n:1,k:1,x:t,y:t,w:r2.cL,h:r2.cW}]}],g);
          bs2.forEach((b,bi)=>b.pieces.forEach((p,i)=>b.pieces.forEach((q,j)=>{if(j>i&&p.x<q.x+q.w+c.kerf-1e-6&&p.x+p.w+c.kerf>q.x+1e-6&&p.y<q.y+q.h+c.kerf-1e-6&&p.y+p.h+c.kerf>q.y+1e-6)out.push('üst-üstə L'+(bi+1))})));
          if(cnt(bs2)!==tot)out.push('say2 '+cnt(bs2)+'/'+tot);
          return out})()""")
        ok(SY == [], tag + 'uyğunlaşdırma: %s' % SY[:3])
        # istiqamət: «uzunluq» seçiləndə yenidən yerləşdirilir, üst-üstə yoxdur
        pg.once('dialog', lambda d: d.accept())
        pg.select_option('#xYon', 'uz'); pg.wait_for_timeout(1200)
        ok(pg.evaluate("mapOpts().yon") == 'uz' and pg.locator('.xman').count() == 0, tag + 'istiqamət dəyişəndə yenidən yerləşmədi')
        ok(pg.evaluate(CHECK) == [] and pg.evaluate(COUNT) == pg.evaluate(WANT), tag + 'uzunluq istiqaməti: %s' % pg.evaluate(CHECK)[:3])
        pg.select_option('#xYon', 'en'); pg.wait_for_timeout(1200)
        ok(pg.evaluate(CHECK) == [] and pg.evaluate(COUNT) == pg.evaluate(WANT), tag + 'eninə istiqamət: %s' % pg.evaluate(CHECK)[:3])
        # mişar/təmizləmə dəyişir — yeni dəyərlə yerləşir
        pg.fill('#xKerf', '6'); pg.locator('#xKerf').dispatch_event('change'); pg.wait_for_timeout(1000)
        pg.fill('#xTrim', '25'); pg.locator('#xTrim').dispatch_event('change'); pg.wait_for_timeout(1000)
        ok(pg.evaluate("mapOpts().kerf") == 6 and pg.evaluate("mapOpts().trim") == 25, tag + 'mişar/təmizləmə saxlanmadı')
        ok(pg.evaluate(CHECK) == [], tag + 'mişar 6, təmizləmə 25: %s' % pg.evaluate(CHECK)[:3])
        ok(pg.evaluate("xCfg({L:2800,W:2070,grain:true}).rot") is False and pg.evaluate("xCfg({L:2800,W:2070,grain:false}).rot") is True, tag + 'teksturalı materialda çevirmə qadağan deyil')
        pg.evaluate("saveNow()"); pg.wait_for_timeout(300); pg.reload(); pg.wait_for_timeout(1500); pg.evaluate("setTab('xerite')"); pg.wait_for_timeout(600)
        ok(pg.input_value('#xKerf') == '6' and pg.input_value('#xTrim') == '25' and pg.input_value('#xYon') == 'en', tag + 'yeniləmədən sonra xəritə ayarları qalmadı: %s %s %s' % (pg.input_value('#xKerf'), pg.input_value('#xTrim'), pg.input_value('#xYon')))
        pg.once('dialog', lambda d: d.accept())
        pg.select_option('#xMode', 'max'); pg.wait_for_timeout(1200)
        ok(pg.evaluate("mapOpts().mode") == 'max' and pg.locator('.xfig line.xcut').count() == 0 and 'zolaq' not in pg.locator('.mhead').first.inner_text(), tag + '«Maksimum qənaət»də zolaq xətləri qalıb')
        ok(pg.evaluate(CHECK) == [] and pg.evaluate(COUNT) == pg.evaluate(WANT), tag + 'maksimum qənaət: %s' % pg.evaluate(CHECK)[:3])
        pg.select_option('#xMode', 'easy'); pg.wait_for_timeout(1200)
        # tekstura: naxış çəkilir
        pg.check('#xTex'); pg.wait_for_timeout(300)
        ok(pg.locator('.xfig pattern').count() >= 1, tag + 'tekstura naxışı yoxdur')
        # çevirmə qadağan — heç bir parça çevrilmir
        pg.uncheck('#xRot'); pg.wait_for_timeout(1200)
        ok(pg.evaluate("__skaf.map().every(L=>L.boards.every(b=>b.pieces.every(p=>!p.r)))"), tag + 'çevirmə qadağandır, amma çevrilmiş parça var')
        ok(pg.evaluate(CHECK) == [], tag + 'çevirməsiz: %s' % pg.evaluate(CHECK)[:3])
        pg.close()
    br.close()
for e in errs: bad.append('JS xətası: ' + e); print('■ JS xətası:', e)
if bad: raise SystemExit(1)
print('kəsim xəritəsi (brauzer): problem yoxdur')
