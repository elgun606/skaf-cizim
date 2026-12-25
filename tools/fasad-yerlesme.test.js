// Fasadın yerləşməsi və dərinlik qaydası:
// 1) yazılan dərinlik qapı / siyirmə fasadı daxil ümumi dərinlikdir — fasad yazılan dərinliyin üstünə gəlmir;
// 2) qapı və siyirmə fasadı lövhələrin «arasına» və ya «üstünə» (ortaq arakəsmədə — yarım) seçilir: şkaf üzrə və ya fasadın öz kənarı üzrə,
//    kəsim ölçüləri seçimə görə dəyişir, heç nə bir-birinə girmir.
const fs = require('fs'), vm = require('vm');
const E = require('../www/js/engine.js'); const S = E.normSettings({});
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 40) console.log('■ fasad yerləşməsi:', m); } };
const kinds = [].concat(...E.PRESET_GROUPS.map(g => g.kinds || [])).filter((k, i, a) => a.indexOf(k) === i)
  .filter(k => { try { return !!E.normCabinet(E.newCabinet(k, S), S).gen; } catch (e) { return false; } });
const mk = (k, gen, ffit) => { let c = E.normCabinet(E.newCabinet(k, S), S); if (gen) { Object.assign(c.gen, gen); E.genSync(c); } if (ffit) c.ffit = ffit; c = E.normCabinet(c, S); return { c, b: E.build(c, S) }; };
const P = (b, re) => b.parts.filter(p => re.test(p.name));
const sz = (b, nm) => { const p = b.parts.find(q => q.name === nm); return p ? p.L + '×' + p.Wd : '-'; };

// ── 1) dərinlik qaydası: heç bir şablonda fasad yazılan dərinliyin üstünə əlavə olunmur
const PK = ['D', 'tpd', 'sd2', 'nd', 'pd', 'ud', 'kd'];
let units = 0;
kinds.forEach(k => { const { c, b } = mk(k), V = b.parts.filter(p => p.box && !p.hidden && !p.soft);
  const fr = V.filter(p => p.fhw === 'door' || p.fhw === 'drawer'), car = V.filter(p => !p.fhw && p.mat !== 'facade' && p.mat !== 'back' && !/qutu|Siyirmə (yan|ön|arx|dib)/i.test(p.name));
  fr.forEach(F => { const f = F.box, ns = car.filter(q => { const Q = q.box; return Q.z + Q.sz >= f.z - 3 && Q.z + Q.sz <= f.z + f.sz + 3 && Q.z < f.z - 50 && Math.min(Q.x + Q.sx, f.x + f.sx) - Math.max(Q.x, f.x) > -6 && Math.min(Q.y + Q.sy, f.y + f.sy) - Math.max(Q.y, f.y) > -6; });
    if (!ns.length) return; units++; const back = Math.min(...ns.map(q => q.box.z)), dep = f.z + f.sz - back, car0 = f.z - back;
    const hit = PK.filter(p => typeof c.gen[p] === 'number' && c.gen[p] > 100 && Math.abs(car0 - c.gen[p]) <= 1.5 && dep > c.gen[p] + 5);
    ok(!hit.length, k + ': ' + F.name + ' yazılan dərinliyin (' + hit.map(h => h + '=' + c.gen[h]).join(', ') + ') üstünə gəlir — cəmi ' + Math.round(dep)); }); });
// dəqiq hallar: yazılan rəqəm çöldən çölədir — divardan (arxa HDF daxil) fasadın önünə qədər
const tot = (b, side, front) => { const s = P(b, side)[0], f = P(b, front)[0], wall = Math.min(...b.parts.filter(p => p.box && !p.soft).map(p => p.box.z)); return s && f ? Math.round(f.box.z + f.box.sz - wall) : -1; };
[['truDesk', { tpd: 500 }, /^Penal sol yan$/, /^Penal qapısı/, 500, 'trümo penalı'],
 ['truDesk', { tpd: 420 }, /^Penal sol yan$/, /^Penal qapısı/, 420, 'trümo penalı'],
 ['truCabinets', { sd2: 250 }, /^Üst rəf \(sol\) sol yan$/, /^Üst rəf \(sol\) qapısı$/, 250, 'trümonun qapılı üst rəfi'],
 ['bedSet', { nd: 400 }, /^Tumba \(sol\) sol yanı$/, /^Tumba \(sol\)/, 400, 'yataq tumbası'],
].forEach(([k, g, s, f, want, nm]) => { if (!E.PRESETS[k]) return; const { b } = mk(k, g), t = tot(b, s, f); ok(t === want, nm + ' (' + k + '): yazılan ' + want + ', qapı ilə ' + t); });
// TV divarı, çamaşırxana, qarderob, mağaza: qapılı hissədə ümumi dərinlik yazılan qədərdir
kinds.forEach(k => { const { c, b } = mk(k), g = c.gen;
  const z0 = Math.min(...b.parts.filter(p => p.box && !p.rot && !p.fhw && p.mat !== 'back' && !/arx/i.test(p.name)).map(p => p.box.z));   // gövdənin arxası (laminat arxa qalınlığı qədər divardan aralı ola bilər)
  const chk = (key, fre) => { const F = b.parts.filter(p => p.box && (p.fhw === 'door' || p.fhw === 'drawer') && fre.test(p.name) && !p.rot); F.forEach(p => ok(p.box.z + p.box.sz - z0 <= g[key] + 0.6, k + ': ' + p.name + ' ' + Math.round(p.box.z + p.box.sz - z0) + ' > ' + key + '=' + g[key])); };
  if (g.t === 'tv' && g.v === 'sym') chk('ud', /^Üst dolab qapısı/); if (g.t === 'tv' && g.v !== 'sym' && g.kd) chk('kd', /^(Vitrin|Penal) qapısı/);
  if (g.t === 'lau' && g.ud) chk('ud', /^Üst dolab/); if (g.t === 'wic' || g.t === 'shop') chk('D', /^Arxa divar/); });

// ── 2) fasadın yerləşməsi: masa siyirməsi (istifadəçinin nümunəsi)
{ const base = mk('truDesk'), dr = 'Mərkəzi siyirmə';
  ok(sz(base.b, dr) === '1079×118', 'masa siyirməsi şablonda arasındadır: ' + sz(base.b, dr));
  const o = mk('truDesk', null, { s: 'over', b: 'over' });
  ok(sz(o.b, dr) === '1097×146.5' || sz(o.b, dr) === '1097×146', 'yanların və altın üstünə: siyirmə ' + sz(o.b, dr));
  ok(sz(o.b, 'Yan dayaq (sol)') === '732×462' && sz(o.b, 'Mərkəzi siyirmə: alt panel') === '1082×462', 'üstünə gələndə yan dayaq və alt panel fasadın arxasına qısalır: ' + sz(o.b, 'Yan dayaq (sol)') + ', ' + sz(o.b, 'Mərkəzi siyirmə: alt panel'));
  const f0 = P(base.b, /^Mərkəzi siyirmə$/)[0].box, f1 = P(o.b, /^Mərkəzi siyirmə$/)[0].box; ok(Math.abs(f0.z - f1.z) < 0.01 && Math.abs(f0.sz - f1.sz) < 0.01, 'fasadın müstəvisi yerində qalır');
  const ob = mk('truDesk', null, { b: 'over' }); ok(sz(ob.b, dr) === '1079×146.5' || sz(ob.b, dr) === '1079×146', 'yalnız altın üstünə: ' + sz(ob.b, dr));
  const ot = mk('truDesk', null, { t: 'over' }); ok(sz(ot.b, dr) === '1079×118' && (ot.b.warn || []).some(w => /Üstlük fasaddan önə çıxır/.test(w)), 'masanın üstlüyü önə çıxır — üstünə gələ bilməz, xəbərdarlıq olmalı');
  // fasadın öz kənarı: yalnız solda üstünə
  let c = E.normCabinet(E.newCabinet('truDesk', S), S); const fp = c.panels.find(p => p.name === dr); fp.ffit = { l: 'over' }; c = E.normCabinet(c, S);
  const b1 = E.build(c, S); ok(sz(b1, dr) === '1097.5×118' || sz(b1, dr) === '1097×118', 'fasadın öz seçimi (sol kənar üstünə): ' + sz(b1, dr));
  ok(sz(b1, 'Yan dayaq (sol)') === '732×462' && sz(b1, 'Masa: Yan dayaq (sağ)') === '732×480', 'yalnız sol yan qısalır');
  // fasadın öz seçimi şkafın seçimindən üstündür
  c.ffit = { s: 'over' }; c = E.normCabinet(c, S); c.panels.find(p => p.name === dr).ffit = { l: 'in' }; c = E.normCabinet(c, S);
  const b2 = E.build(c, S); ok(sz(b2, 'Yan dayaq (sol)') === '732×480' && sz(b2, 'Masa: Yan dayaq (sağ)') === '732×462', 'fasadın öz seçimi şkafın seçimindən üstün olmalı: ' + sz(b2, 'Yan dayaq (sol)') + ' / ' + sz(b2, 'Masa: Yan dayaq (sağ)'));
  // şablon yenidən qurulanda seçim qalır
  const r = E.regenKeep(c.panels, c.genBase, Object.assign({}, c.gen, { W: c.gen.W + 100 }), S); ok((r.panels.find(p => p.name === dr) || {}).ffit && r.panels.find(p => p.name === dr).ffit.l === 'in', 'ölçü dəyişəndə fasadın seçimi qalmalı');
  // normallaşma: səhv dəyər atılır, boş seçim saxlanmır
  let c3 = E.normCabinet(Object.assign(E.normCabinet(E.newCabinet('truDesk', S), S), { ffit: { s: 'x', t: 'in', q: 'over' } }), S); ok(JSON.stringify(c3.ffit) === '{"t":"in"}', 'şkaf seçimi normallaşması: ' + JSON.stringify(c3.ffit));
  c3 = E.normCabinet(Object.assign(c3, { ffit: {} }), S); ok(!('ffit' in c3), 'boş seçim saxlanmamalı');
  const sh = c3.panels.find(p => !p.hw); sh.ffit = { l: 'in' }; c3 = E.normCabinet(c3, S); ok(!c3.panels.find(p => p.id === sh.id).ffit, 'adi paneldə fasad seçimi olmamalı');
  // qapı «arasına»: petlə növü
  const pin = mk('truDesk', null, { s: 'in', m: 'in' }); ok(pin.b.hw.hingeKinds.inset > 0, 'arasına oturan qapıda vkladnoy petlə sayılmalı');
  // qapının «Qoyuluşu» (fp.fit) seçimi də petlə növünü dəyişir (kənar seçimi yoxdursa)
  { let c4 = E.normCabinet(E.newCabinet('truDesk', S), S); c4.panels.filter(p => p.hw === 'door').forEach(p => { p.fit = 'inset'; }); c4 = E.normCabinet(c4, S);
    const h4 = E.build(c4, S).hw.hingeKinds; ok(h4.inset > 0 && !h4.full, 'içəri qoyulan qapıda vkladnoy petlə: ' + JSON.stringify(h4));
    c4.panels.filter(p => p.hw === 'door').forEach(p => { p.fit = 'half'; }); c4 = E.normCabinet(c4, S); ok(E.build(c4, S).hw.hingeKinds.half > 0, 'yarım qoyulan qapıda yarım petlə'); }
}
// penal: qapı yanların üstündədir → arasına
{ const a = mk('truDesk'), i = mk('truDesk', null, { s: 'in', m: 'in', b: 'in' }), q = 'Penal qapısı (aşağı)';
  const w0 = +sz(a.b, q).split('×')[1], w1 = +sz(i.b, q).split('×')[1];
  ok(w0 === 417 && w1 === 381, 'penal qapısı arasına girəndə daralmalı: ' + sz(a.b, q) + ' → ' + sz(i.b, q));
  const sd = P(i.b, /^Penal sol yan$/)[0].box, dq = P(i.b, /^Penal qapısı \(aşağı\)$/)[0].box; ok(Math.abs(sd.z + sd.sz - (dq.z + dq.sz)) < 0.6, 'arasına: penal yanı fasadın önünə qədər uzanmalı');
  ok(Math.abs(dq.z + dq.sz - P(a.b, /^Penal qapısı \(aşağı\)$/)[0].box.z - P(a.b, /^Penal qapısı \(aşağı\)$/)[0].box.sz) < 0.01, 'arasına: penalın ümumi dərinliyi dəyişməməli'); }

// ── 3) bütün şablonlar × hər seçim: heç nə bir-birinə girmir, ölçülər düzgündür, fasad yerindədir
let variants = 0, changed = 0; const tplCh = new Set();
const coll = P0 => { let m = 0; const F = P0.filter(p => p.fhw); F.forEach(f => P0.forEach(q => { if (q === f || q.fhw || q.mat === 'back' || /arx/i.test(q.name) || q.rot || q.leg || q.metal) return; const a = f.box, c = q.box; const o = ['x', 'y', 'z'].map(z => Math.min(a[z] + a['s' + z], c[z] + c['s' + z]) - Math.max(a[z], c[z])); if (o.every(v => v > 0.6)) m++; })); return m; };
kinds.forEach(k => { const base = mk(k), b0 = base.b, V0 = b0.parts.filter(p => p.box && !p.hidden), c0 = coll(V0);
  [{ s: 'in' }, { s: 'over' }, { m: 'in' }, { m: 'over' }, { t: 'in' }, { t: 'over' }, { b: 'in' }, { b: 'over' }, { s: 'over', m: 'over', t: 'over', b: 'over' }, { s: 'in', m: 'in', t: 'in', b: 'in' }].forEach(ff => { variants++;
    let b; try { b = E.build(E.normCabinet(Object.assign(E.clone(base.c), { ffit: ff }), S), S); } catch (e) { ok(false, k + ' ' + JSON.stringify(ff) + ': xəta ' + e.message); return; }
    const V = b.parts.filter(p => p.box && !p.hidden), tag = k + ' ' + JSON.stringify(ff);
    ok(coll(V) <= c0, tag + ': fasad gövdəyə girir');
    V.forEach(p => { if (['x', 'y', 'z', 'sx', 'sy', 'sz'].some(q => !Number.isFinite(p.box[q]))) ok(false, tag + ': ' + p.name + ' NaN'); if (!p.noCut && !p.metal && !(p.L > 0 && p.Wd > 0)) ok(false, tag + ': ' + p.name + ' ölçü ' + p.L + '×' + p.Wd); });
    let d = 0; b.parts.forEach(p => { const q = b0.parts.find(x => x.key === p.key); if (!q) return; if (q.L !== p.L || q.Wd !== p.Wd) d++;
      if (p.fhw && q.box && p.box) { const ax = q.box.sz <= 40 ? 'z' : q.box.sx <= 40 ? 'x' : null;   // fasadın qalınlıq oxu (yan divarlarda fırlanıb)
        if (ax) ok(Math.abs(q.box[ax] - p.box[ax]) < 0.6 && Math.abs(q.box['s' + ax] - p.box['s' + ax]) < 0.6, tag + ': ' + p.name + ' fasadın müstəvisi dəyişdi'); } });
    if (d) { changed++; tplCh.add(k); } }); });
ok(tplCh.size >= 150, 'seçim çox az şablonda işləyir: ' + tplCh.size);

// ── 4) proqram (app.js): menyu düymələri və əmrlər
{ const src = fs.readFileSync(require('path').join(__dirname, '../www/js/app.js'), 'utf8').split('\n');
  const grab = name => { const i = src.findIndex(l => l.startsWith('function ' + name + '(')); let j = i + 1; while (j < src.length && !/^(async function |function |const |let |\/\/|\/\*)/.test(src[j])) j++; return src.slice(i, j).join('\n'); };
  let edits = [], cab = E.normCabinet(E.newCabinet('truDesk', S), S);
  const ctx = { E, S, C: () => cab, ui: {}, HP_OPTS: [['', 'Avto']], HO_OPTS: [['', 'Avto'], ['v', 'Şaquli'], ['h', 'Üfüqi']], toast: () => {}, glazeHTML: () => '', afterEdit: k => edits.push(k), fkSeg: () => '', fkOwnGap: () => '', esc: x => String(x), console, Object, String, Math, JSON };
  vm.createContext(ctx); vm.runInContext(grab('levelOf') + '\n' + grab('fpDoorHTML') + '\n' + grab('fpCmd'), ctx);
  ok(ctx.levelOf('c.ffit.s') === 'cons', 'şkaf seçimi menyunu yeniləməli');
  const fp = cab.panels.find(p => p.name === 'Mərkəzi siyirmə'), h = ctx.fpDoorHTML(fp);
  ok(/Fasad lövhələrə necə oturur/.test(h) && (h.match(/data-f="ff[lrtb]"/g) || []).length === 12 && !/undefined|NaN/.test(h), 'siyirmə fasadında kənar seçimləri olmalı');
  const door = cab.panels.find(p => p.hw === 'door'); ok((ctx.fpDoorHTML(door).match(/data-f="ff[lrtb]"/g) || []).length === 12, 'qapıda kənar seçimləri olmalı');
  ok(!/data-f="ff/.test(ctx.fpDoorHTML(cab.panels.find(p => !p.hw))), 'adi paneldə kənar seçimi olmamalı');
  const tap = (f, x) => ctx.fpCmd('fpDoor', { dataset: { f, x, v: fp.id } });
  tap('ffb', 'over'); tap('ffl', 'in'); ok(JSON.stringify(fp.ffit) === '{"b":"over","l":"in"}' && edits.length === 2, 'kənar seçimi yazılmalı: ' + JSON.stringify(fp.ffit));
  tap('ffb', ''); tap('ffl', ''); ok(!fp.ffit, '«Şkafa görə» seçimi silməli');
  ok(/aria-pressed="true">Şkafa görə/.test(ctx.fpDoorHTML(fp)), 'boş seçimdə «Şkafa görə» basılı görünməli');
  // tutacağın istiqaməti: şaquli / üfüqi, bütün qapılara
  const or = q => (E.build(cab, S).parts.find(p => p.key === 'fp:' + q.id) || {}).handle;
  ok(/data-f="ho"/.test(ctx.fpDoorHTML(door)) && /data-act="fpHAll"/.test(ctx.fpDoorHTML(door)), 'qapıda tutacaq istiqaməti seçimi olmalı');
  const tapD = (f, x) => ctx.fpCmd('fpDoor', { dataset: { f, x, v: door.id } });
  tapD('ho', 'h'); ok(door.ho === 'h' && or(door).orient === 'h', 'qapının tutacağı üfüqi olmalı');
  tapD('ho', 'v'); ok(or(door).orient === 'v', 'qapının tutacağı şaquli olmalı');
  tapD('ho', 'h'); ctx.fpCmd('fpHAll', { dataset: { v: door.id } });
  ok(cab.panels.filter(p => p.hw === 'door').every(p => p.ho === 'h' && or(p).orient === 'h'), 'bütün qapılara üfüqi tətbiq olunmalı');
  ctx.fpCmd('fpDoor', { dataset: { f: 'ho', x: 'v', v: fp.id } }); ok(or(fp).orient === 'v', 'siyirmənin tutacağı şaquli ola bilməli');
  tapD('ho', ''); ok(!door.ho, '«Avto» seçimi silməli'); }

console.log(bad ? 'fasad yerləşməsi: ' + bad + ' problem (' + n + ' yoxlama)' : `fasad yerləşməsi: problem yoxdur (${n} yoxlama; ${units} fasad dərinliyi, ${variants} seçim variantı, ${tplCh.size} şablonda ölçü dəyişir)`);
process.exit(bad ? 1 : 0);
